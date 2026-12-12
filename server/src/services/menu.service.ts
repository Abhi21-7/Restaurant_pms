import type { z } from 'zod';
import { categoryRepository } from '../repositories/category.repository';
import {
  menuItemRepository,
  type MenuItemDTO,
  type MenuItemFilters,
} from '../repositories/menuItem.repository';
import type {
  createMenuItemSchema,
  updateMenuItemSchema,
} from '../validators/menuItem.schema';
import { HttpError } from '../utils/httpError';

export type CreateMenuItemData = z.infer<typeof createMenuItemSchema>;
export type UpdateMenuItemData = z.infer<typeof updateMenuItemSchema>;

async function assertCategory(restaurantId: string, categoryId: string): Promise<void> {
  const category = await categoryRepository.findById(categoryId);

  if (!category || String(category.restaurantId) !== restaurantId) {
    throw new HttpError(404, 'Category not found', 'CATEGORY_NOT_FOUND');
  }
}

export function listMenuItems(
  restaurantId: string,
  filters: MenuItemFilters = {},
): Promise<MenuItemDTO[]> {
  return menuItemRepository.listByRestaurant(restaurantId, filters);
}

export async function createMenuItem(
  restaurantId: string,
  input: CreateMenuItemData,
): Promise<MenuItemDTO> {
  await assertCategory(restaurantId, input.categoryId);

  return menuItemRepository.create({
    ...input,
    description: input.description || undefined,
    imageUrl: input.imageUrl || undefined,
    restaurantId,
  });
}

export async function updateMenuItem(
  restaurantId: string,
  id: string,
  input: UpdateMenuItemData,
): Promise<MenuItemDTO> {
  const existing = await menuItemRepository.findById(id);

  if (!existing || String(existing.restaurantId) !== restaurantId) {
    throw new HttpError(404, 'Menu item not found', 'MENU_ITEM_NOT_FOUND');
  }

  if (input.categoryId) {
    await assertCategory(restaurantId, input.categoryId);
  }

  const updated = await menuItemRepository.update(id, {
    ...input,
    description: input.description === undefined ? undefined : input.description || undefined,
    imageUrl: input.imageUrl === undefined ? undefined : input.imageUrl || undefined,
  });

  if (!updated) {
    throw new HttpError(404, 'Menu item not found', 'MENU_ITEM_NOT_FOUND');
  }

  return updated;
}
