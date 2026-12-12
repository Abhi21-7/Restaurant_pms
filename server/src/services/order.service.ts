import type { z } from 'zod';
import type { CreateOrderInput } from '../repositories/order.repository';
import { menuItemRepository } from '../repositories/menuItem.repository';
import {
  orderItemRepository,
  type OrderItemDTO,
  type CreateOrderItemInput,
} from '../repositories/orderItem.repository';
import { orderRepository, type OrderDTO } from '../repositories/order.repository';
import { tableRepository, type TableDTO } from '../repositories/table.repository';
import { counterRepository } from '../repositories/counter.repository';
import { HttpError } from '../utils/httpError';
import { compact } from '../utils/compact';
import { formatSequence } from '../utils/numbering';
import type {
  addOrderItemsSchema,
  createOrderSchema,
  orderListQuerySchema,
  updateOrderItemSchema,
} from '../validators/order.schema';

export type CreateOrderData = z.infer<typeof createOrderSchema>;
export type AddOrderItemsData = z.infer<typeof addOrderItemsSchema>;
export type UpdateOrderItemData = z.infer<typeof updateOrderItemSchema>;
export type OrderListQuery = z.infer<typeof orderListQuerySchema>;

export interface OrderTotals {
  subtotalPaise: number;
  itemCount: number;
}

export interface OrderDetail {
  id: string;
  orderNo: string;
  type: string;
  status: string;
  tableId?: string;
  table?: {
    id: string;
    number: number;
    section: string;
    capacity: number;
  };
  customerName?: string;
  phone?: string;
  notes?: string;
  createdAt: Date;
  items: OrderItemDTO[];
  totals: OrderTotals;
}

export interface OrderSummary {
  id: string;
  orderNo: string;
  type: string;
  status: string;
  tableId?: string;
  table?: {
    id: string;
    number: number;
    section: string;
  };
  customerName?: string;
  phone?: string;
  createdAt: Date;
  totals: OrderTotals;
}

function sumItems(items: OrderItemDTO[]): OrderTotals {
  let subtotalPaise = 0;
  let itemCount = 0;

  for (const item of items) {
    if (item.status === 'CANCELLED') continue;
    subtotalPaise += item.pricePaiseSnapshot * item.quantity;
    itemCount += item.quantity;
  }

  return { subtotalPaise, itemCount };
}

function tableSummary(table: TableDTO) {
  return {
    id: table.id,
    number: table.number,
    section: table.section,
    capacity: table.capacity,
  };
}

async function toDetail(order: OrderDTO): Promise<OrderDetail> {
  const items = await orderItemRepository.listByOrder(order.restaurantId, order.id);
  let table: TableDTO | null = null;
  if (order.tableId) {
    table = await tableRepository.findById(order.tableId);
  }

  return {
    id: order.id,
    orderNo: order.orderNo,
    type: order.type,
    status: order.status,
    ...(order.tableId ? { tableId: order.tableId } : {}),
    ...(table ? { table: tableSummary(table) } : {}),
    ...(order.customerName ? { customerName: order.customerName } : {}),
    ...(order.phone ? { phone: order.phone } : {}),
    ...(order.notes ? { notes: order.notes } : {}),
    createdAt: order.createdAt,
    items,
    totals: sumItems(items),
  };
}

async function buildLines(
  restaurantId: string,
  orderId: string,
  round: number,
  lines: { menuItemId: string; quantity: number; notes?: string }[],
): Promise<CreateOrderItemInput[]> {
  const menuItems = await menuItemRepository.findByIds(
    restaurantId,
    lines.map((line) => line.menuItemId),
  );
  const menuById = new Map(menuItems.map((item) => [item.id, item]));

  return lines.map((line) => {
    const menuItem = menuById.get(line.menuItemId);
    if (!menuItem || !menuItem.available) {
      throw new HttpError(
        422,
        'One or more items are unavailable',
        'ITEM_UNAVAILABLE',
      );
    }

    return {
      restaurantId,
      orderId,
      menuItemId: menuItem.id,
      nameSnapshot: menuItem.name,
      pricePaiseSnapshot: menuItem.pricePaise,
      quantity: line.quantity,
      notes: line.notes,
      round,
      status: 'NEW' as const,
    };
  });
}

export async function getOrderSummaries(
  restaurantId: string,
  orders: OrderDTO[],
): Promise<OrderSummary[]> {
  if (orders.length === 0) return [];

  const [items, tables] = await Promise.all([
    orderItemRepository.listByOrderIds(
      restaurantId,
      orders.map((order) => order.id),
    ),
    tableRepository.findByIds(
      restaurantId,
      orders
        .map((order) => order.tableId)
        .filter((tableId): tableId is string => Boolean(tableId)),
    ),
  ]);

  const itemsByOrder = new Map<string, OrderItemDTO[]>();
  for (const item of items) {
    const bucket = itemsByOrder.get(item.orderId) ?? [];
    bucket.push(item);
    itemsByOrder.set(item.orderId, bucket);
  }
  const tableById = new Map(tables.map((table) => [table.id, table]));

  return orders.map((order) => {
    const table = order.tableId ? tableById.get(order.tableId) : undefined;
    return {
      id: order.id,
      orderNo: order.orderNo,
      type: order.type,
      status: order.status,
      ...(order.tableId ? { tableId: order.tableId } : {}),
      ...(table
        ? {
            table: {
              id: table.id,
              number: table.number,
              section: table.section,
            },
          }
        : {}),
      ...(order.customerName ? { customerName: order.customerName } : {}),
      ...(order.phone ? { phone: order.phone } : {}),
      createdAt: order.createdAt,
      totals: sumItems(itemsByOrder.get(order.id) ?? []),
    };
  });
}

export async function listOrders(
  restaurantId: string,
  filters: OrderListQuery,
): Promise<OrderSummary[]> {
  const orders = await orderRepository.listByRestaurant(restaurantId, {
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.type ? { type: filters.type } : {}),
  });
  return getOrderSummaries(restaurantId, orders);
}

export async function getOrderDetail(
  restaurantId: string,
  orderId: string,
): Promise<OrderDetail> {
  const order = await orderRepository.findById(orderId);
  if (!order || order.restaurantId !== restaurantId) {
    throw new HttpError(404, 'Order not found', 'ORDER_NOT_FOUND');
  }
  return toDetail(order);
}

export async function createOrder(
  restaurantId: string,
  input: CreateOrderData,
): Promise<OrderDetail> {
  if (input.type === 'DINE_IN') {
    const table = await tableRepository.findById(input.tableId);
    if (!table || table.restaurantId !== restaurantId || !table.active) {
      throw new HttpError(404, 'Table not found', 'TABLE_NOT_FOUND');
    }

    const existing = await orderRepository.findOpenDineInByTable(
      restaurantId,
      table.id,
    );
    if (existing) {
      throw new HttpError(
        409,
        'Table already has an open order',
        'TABLE_OCCUPIED',
      );
    }
  }

  const seq = await counterRepository.next(restaurantId, 'order');
  const orderInput: CreateOrderInput = compact({
    restaurantId,
    orderNo: formatSequence('ORD', seq),
    type: input.type,
    ...(input.type === 'DINE_IN' ? { tableId: input.tableId } : {}),
    customerName: input.customerName || undefined,
    phone: input.phone || undefined,
    notes: input.notes || undefined,
    status: 'OPEN' as const,
  }) as CreateOrderInput;

  const order = await orderRepository.create(orderInput);

  try {
    if (input.items && input.items.length > 0) {
      const lines = await buildLines(restaurantId, order.id, 1, input.items);
      await orderItemRepository.createMany(lines);
    }
    return await toDetail(order);
  } catch (error) {
    await orderItemRepository.deleteByOrderId(restaurantId, order.id);
    await orderRepository.deleteById(order.id);
    throw error;
  }
}

export async function addOrderItems(
  restaurantId: string,
  orderId: string,
  input: AddOrderItemsData,
): Promise<OrderDetail> {
  const order = await orderRepository.findById(orderId);
  if (!order || order.restaurantId !== restaurantId) {
    throw new HttpError(404, 'Order not found', 'ORDER_NOT_FOUND');
  }
  if (order.status !== 'OPEN') {
    throw new HttpError(409, 'Order is not open', 'ORDER_NOT_OPEN');
  }

  const existingItems = await orderItemRepository.listByOrder(restaurantId, order.id);
  const round =
    existingItems.reduce((max, item) => Math.max(max, item.round), 0) + 1;
  const lines = await buildLines(restaurantId, order.id, round, input.items);
  await orderItemRepository.createMany(lines);

  return toDetail(order);
}

export async function updateOrderItem(
  restaurantId: string,
  itemId: string,
  input: UpdateOrderItemData,
): Promise<OrderItemDTO> {
  const item = await orderItemRepository.findById(itemId);
  if (!item || item.restaurantId !== restaurantId) {
    throw new HttpError(404, 'Order item not found', 'ORDER_ITEM_NOT_FOUND');
  }

  const order = await orderRepository.findById(item.orderId);
  if (!order || order.restaurantId !== restaurantId) {
    throw new HttpError(404, 'Order not found', 'ORDER_NOT_FOUND');
  }
  if (order.status !== 'OPEN') {
    throw new HttpError(409, 'Order is not open', 'ORDER_NOT_OPEN');
  }
  if (item.status !== 'NEW') {
    throw new HttpError(
      409,
      'Only new items can be edited or cancelled',
      'ITEM_LOCKED',
    );
  }

  const updated = await orderItemRepository.update(item.id, {
    ...(input.status === 'CANCELLED' ? { status: 'CANCELLED' as const } : {}),
    ...(input.notes !== undefined
      ? { notes: input.notes.length > 0 ? input.notes : undefined }
      : {}),
  });

  if (!updated) {
    throw new HttpError(404, 'Order item not found', 'ORDER_ITEM_NOT_FOUND');
  }

  return updated;
}
