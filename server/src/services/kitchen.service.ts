import type { z } from 'zod';
import { orderRepository } from '../repositories/order.repository';
import {
  orderItemRepository,
  type OrderItemDTO,
} from '../repositories/orderItem.repository';
import { tableRepository } from '../repositories/table.repository';
import type { orderItemStatusSchema } from '../validators/order.schema';
import { HttpError } from '../utils/httpError';
import type { OrderItemStatus } from '../models/constants';

export type OrderItemStatusData = z.infer<typeof orderItemStatusSchema>;

export interface KitchenGroup {
  orderId: string;
  orderNo: string;
  type: string;
  customerName?: string;
  phone?: string;
  createdAt: Date;
  table?: {
    id: string;
    number: number;
    section: string;
  };
  items: OrderItemDTO[];
}

const KITCHEN_STATUSES: OrderItemStatus[] = ['NEW', 'PREPARING', 'READY'];

const NEXT_STATUS: Partial<Record<OrderItemStatus, OrderItemStatus>> = {
  NEW: 'PREPARING',
  PREPARING: 'READY',
  READY: 'SERVED',
};

export async function listKitchenItems(
  restaurantId: string,
): Promise<KitchenGroup[]> {
  const items = await orderItemRepository.listByStatuses(
    restaurantId,
    KITCHEN_STATUSES,
  );
  if (items.length === 0) return [];

  const orderIds = [...new Set(items.map((item) => item.orderId))];
  const orders = await orderRepository.findByIds(restaurantId, orderIds);
  const tables = await tableRepository.findByIds(
    restaurantId,
    orders
      .map((order) => order.tableId)
      .filter((tableId): tableId is string => Boolean(tableId)),
  );

  const orderById = new Map(
    orders
      .filter((order) => order.status === 'OPEN')
      .map((order) => [order.id, order]),
  );
  const tableById = new Map(tables.map((table) => [table.id, table]));

  const grouped = new Map<string, KitchenGroup>();
  for (const item of items) {
    const order = orderById.get(item.orderId);
    if (!order) continue;

    let group = grouped.get(order.id);
    if (!group) {
      const table = order.tableId ? tableById.get(order.tableId) : undefined;
      group = {
        orderId: order.id,
        orderNo: order.orderNo,
        type: order.type,
        ...(order.customerName ? { customerName: order.customerName } : {}),
        ...(order.phone ? { phone: order.phone } : {}),
        createdAt: order.createdAt,
        ...(table
          ? {
              table: {
                id: table.id,
                number: table.number,
                section: table.section,
              },
            }
          : {}),
        items: [],
      };
      grouped.set(order.id, group);
    }
    group.items.push(item);
  }

  return [...grouped.values()].sort(
    (left, right) => left.createdAt.getTime() - right.createdAt.getTime(),
  );
}

export async function updateOrderItemStatus(
  restaurantId: string,
  itemId: string,
  input: OrderItemStatusData,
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

  const expected = NEXT_STATUS[item.status];
  if (expected !== input.status) {
    throw new HttpError(
      409,
      `Cannot move item from ${item.status} to ${input.status}`,
      'INVALID_ITEM_TRANSITION',
    );
  }

  const updated = await orderItemRepository.updateStatus(item.id, input.status);
  if (!updated) {
    throw new HttpError(404, 'Order item not found', 'ORDER_ITEM_NOT_FOUND');
  }
  return updated;
}
