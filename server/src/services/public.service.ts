import type { z } from 'zod';
import type { OrderItemDTO } from '../repositories/orderItem.repository';
import { categoryRepository } from '../repositories/category.repository';
import { counterRepository } from '../repositories/counter.repository';
import {
  menuItemRepository,
  type MenuItemDTO,
} from '../repositories/menuItem.repository';
import { orderItemRepository } from '../repositories/orderItem.repository';
import { orderRepository } from '../repositories/order.repository';
import { restaurantRepository } from '../repositories/restaurant.repository';
import { tableRepository, type TableDTO } from '../repositories/table.repository';
import { HttpError } from '../utils/httpError';
import { formatSequence } from '../utils/numbering';
import type { placeOrderSchema } from '../validators/public.schema';

export type PlaceOrderData = z.infer<typeof placeOrderSchema>;

export interface PublicMenuItem {
  id: string;
  name: string;
  description?: string;
  pricePaise: number;
  isVeg: boolean;
  prepTimeMin: number;
  imageUrl?: string;
}

export interface PublicMenuCategory {
  id: string;
  name: string;
  items: PublicMenuItem[];
}

export interface PublicMenu {
  restaurant: {
    name: string;
    openTime: string;
    closeTime: string;
  };
  table: {
    id: string;
    number: number;
    section: string;
    capacity: number;
  };
  categories: PublicMenuCategory[];
}

export interface CurrentOrder {
  orderNo: string;
  status: string;
  createdAt: Date;
  items: OrderItemDTO[];
}

async function resolveTable(token: string): Promise<TableDTO> {
  const table = await tableRepository.findByQrTokenAnyRestaurant(token);

  if (!table) {
    throw new HttpError(404, 'Table not found or inactive', 'TABLE_NOT_FOUND');
  }

  return table;
}

function toPublicItem(item: MenuItemDTO): PublicMenuItem {
  return {
    id: item.id,
    name: item.name,
    ...(item.description ? { description: item.description } : {}),
    pricePaise: item.pricePaise,
    isVeg: item.isVeg,
    prepTimeMin: item.prepTimeMin,
    ...(item.imageUrl ? { imageUrl: item.imageUrl } : {}),
  };
}

export async function getPublicMenu(token: string): Promise<PublicMenu> {
  const table = await resolveTable(token);
  const restaurantId = String(table.restaurantId);

  const [restaurant, categories, items] = await Promise.all([
    restaurantRepository.findById(restaurantId),
    categoryRepository.listByRestaurant(restaurantId),
    menuItemRepository.listByRestaurant(restaurantId, { available: true }),
  ]);

  if (!restaurant) {
    throw new HttpError(404, 'Restaurant not found', 'RESTAURANT_NOT_FOUND');
  }

  const itemsByCategory = new Map<string, PublicMenuItem[]>();
  const activeCategoryIds = new Set(categories.map((category) => category.id));

  for (const item of items) {
    const categoryId = String(item.categoryId);
    if (!activeCategoryIds.has(categoryId)) continue;

    const bucket = itemsByCategory.get(categoryId) ?? [];
    bucket.push(toPublicItem(item));
    itemsByCategory.set(categoryId, bucket);
  }

  return {
    restaurant: {
      name: restaurant.name,
      openTime: restaurant.openTime,
      closeTime: restaurant.closeTime,
    },
    table: {
      id: table.id,
      number: table.number,
      section: table.section,
      capacity: table.capacity,
    },
    categories: categories
      .map((category) => ({
        id: category.id,
        name: category.name,
        items: itemsByCategory.get(category.id) ?? [],
      }))
      .filter((category) => category.items.length > 0),
  };
}

export async function getCurrentOrder(token: string): Promise<CurrentOrder | null> {
  const table = await resolveTable(token);
  const restaurantId = String(table.restaurantId);
  const order = await orderRepository.findOpenDineInByTable(restaurantId, table.id);

  if (!order) return null;

  const items = await orderItemRepository.listByOrder(restaurantId, order.id);

  return {
    orderNo: order.orderNo,
    status: order.status,
    createdAt: order.createdAt,
    items,
  };
}

export async function placeOrder(
  token: string,
  input: PlaceOrderData,
): Promise<{
  orderNo: string;
  status: string;
  round: number;
  items: OrderItemDTO[];
}> {
  const table = await resolveTable(token);
  const restaurantId = String(table.restaurantId);

  const aggregated = new Map<string, { quantity: number; notes?: string }>();

  for (const line of input.items) {
    const existing = aggregated.get(line.menuItemId);

    if (existing) {
      const quantity = existing.quantity + line.quantity;
      if (quantity > 10) {
        throw new HttpError(
          422,
          'Maximum quantity per item is 10',
          'INVALID_QUANTITY',
        );
      }
      existing.quantity = quantity;
      existing.notes ??= line.notes;
    } else {
      aggregated.set(line.menuItemId, {
        quantity: line.quantity,
        notes: line.notes,
      });
    }
  }

  const menuItems = await menuItemRepository.findByIds(restaurantId, [
    ...aggregated.keys(),
  ]);
  const menuById = new Map(menuItems.map((item) => [item.id, item]));

  for (const menuItemId of aggregated.keys()) {
    const menuItem = menuById.get(menuItemId);
    if (!menuItem || !menuItem.available) {
      throw new HttpError(
        422,
        'One or more items are unavailable',
        'ITEM_UNAVAILABLE',
      );
    }
  }

  let order = await orderRepository.findOpenDineInByTable(restaurantId, table.id);
  let orderCreated = false;

  if (!order) {
    const seq = await counterRepository.next(restaurantId, 'order');
    order = await orderRepository.create({
      restaurantId,
      orderNo: formatSequence('ORD', seq),
      type: 'DINE_IN',
      tableId: table.id,
      customerName: input.customerName || undefined,
      status: 'OPEN',
    });
    orderCreated = true;
  }

  try {
    const existingItems = await orderItemRepository.listByOrder(
      restaurantId,
      order.id,
    );
    const round =
      existingItems.reduce((max, item) => Math.max(max, item.round), 0) + 1;

    const lines = [...aggregated.entries()].map(([menuItemId, line]) => {
      const menuItem = menuById.get(menuItemId)!;
      return {
        restaurantId,
        orderId: order!.id,
        menuItemId,
        nameSnapshot: menuItem.name,
        pricePaiseSnapshot: menuItem.pricePaise,
        quantity: line.quantity,
        notes: line.notes,
        round,
        status: 'NEW' as const,
      };
    });

    const items = await orderItemRepository.createMany(lines);

    return {
      orderNo: order.orderNo,
      status: order.status,
      round,
      items,
    };
  } catch (error) {
    if (orderCreated) {
      await orderRepository.deleteById(order.id);
    }
    throw error;
  }
}
