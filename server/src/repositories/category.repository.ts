import { Category, type CategoryDoc } from '../models/category.model';
import { toDTO, type WithId } from './mapper';

export type CategoryDTO = WithId<CategoryDoc>;
export type CreateCategoryInput = Omit<
  CategoryDoc,
  'restaurantId' | 'sortOrder' | 'active' | 'createdAt' | 'updatedAt'
> & { restaurantId: string; sortOrder?: number; active?: boolean };
export type UpdateCategoryInput = Partial<
  Omit<CategoryDoc, 'restaurantId' | 'createdAt' | 'updatedAt'>
>;

export const categoryRepository = {
  async create(input: CreateCategoryInput): Promise<CategoryDTO> {
    const doc = await Category.create(input as unknown as CategoryDoc);
    return toDTO<CategoryDoc>(doc);
  },

  async findById(id: string): Promise<CategoryDTO | null> {
    const doc = await Category.findById(id);
    return doc ? toDTO<CategoryDoc>(doc) : null;
  },

  async listByRestaurant(restaurantId: string, includeInactive = false): Promise<CategoryDTO[]> {
    const filter = includeInactive ? { restaurantId } : { restaurantId, active: true };
    const docs = await Category.find(filter).sort({ sortOrder: 1, name: 1 });
    return docs.map((doc) => toDTO<CategoryDoc>(doc));
  },

  async update(id: string, input: UpdateCategoryInput): Promise<CategoryDTO | null> {
    const doc = await Category.findByIdAndUpdate(
      id,
      { $set: input },
      { returnDocument: 'after', runValidators: true },
    );
    return doc ? toDTO<CategoryDoc>(doc) : null;
  },

  async deleteById(id: string): Promise<boolean> {
    const result = await Category.deleteOne({ _id: id });
    return result.deletedCount > 0;
  },
};
