import type { QueryFilter } from 'mongoose';
import { MenuItem, type MenuItemDoc } from '../models/menuItem.model';
import { toDTO, type WithId } from './mapper';

export type MenuItemDTO = WithId<MenuItemDoc>;
export type CreateMenuItemInput = Omit<
  MenuItemDoc,
  'restaurantId' | 'categoryId' | 'createdAt' | 'updatedAt'
> & { restaurantId: string; categoryId: string };
export type UpdateMenuItemInput = Partial<
  Omit<MenuItemDoc, 'restaurantId' | 'categoryId' | 'createdAt' | 'updatedAt'>
> & { categoryId?: string };

export interface MenuItemFilters {
  categoryId?: string;
  available?: boolean;
  search?: string;
}

export const menuItemRepository = {
  async create(input: CreateMenuItemInput): Promise<MenuItemDTO> {
    const doc = await MenuItem.create(input as unknown as MenuItemDoc);
    return toDTO<MenuItemDoc>(doc);
  },

  async findById(id: string): Promise<MenuItemDTO | null> {
    const doc = await MenuItem.findById(id);
    return doc ? toDTO<MenuItemDoc>(doc) : null;
  },

  async findByIds(restaurantId: string, ids: string[]): Promise<MenuItemDTO[]> {
    if (ids.length === 0) return [];
    const docs = await MenuItem.find({ restaurantId, _id: { $in: ids } });
    return docs.map((doc) => toDTO<MenuItemDoc>(doc));
  },

  async listByRestaurant(
    restaurantId: string,
    filters: MenuItemFilters = {},
  ): Promise<MenuItemDTO[]> {
    const query: QueryFilter<MenuItemDoc> = { restaurantId };
    if (filters.categoryId) query.categoryId = filters.categoryId;
    if (filters.available !== undefined) query.available = filters.available;
    if (filters.search) query.name = { $regex: filters.search, $options: 'i' };

    const docs = await MenuItem.find(query).sort({ name: 1 });
    return docs.map((doc) => toDTO<MenuItemDoc>(doc));
  },

  async update(id: string, input: UpdateMenuItemInput): Promise<MenuItemDTO | null> {
    const doc = await MenuItem.findByIdAndUpdate(
      id,
      { $set: input },
      { returnDocument: 'after', runValidators: true },
    );
    return doc ? toDTO<MenuItemDoc>(doc) : null;
  },

  async deleteById(id: string): Promise<boolean> {
    const result = await MenuItem.deleteOne({ _id: id });
    return result.deletedCount > 0;
  },
};
