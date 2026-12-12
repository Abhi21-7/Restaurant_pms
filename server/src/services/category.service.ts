import type { z } from 'zod';
import { categoryRepository, type CategoryDTO } from '../repositories/category.repository';
import type {
  createCategorySchema,
  updateCategorySchema,
} from '../validators/category.schema';
import { HttpError } from '../utils/httpError';

export type CreateCategoryData = z.infer<typeof createCategorySchema>;
export type UpdateCategoryData = z.infer<typeof updateCategorySchema>;

export function listCategories(
  restaurantId: string,
  includeInactive = false,
): Promise<CategoryDTO[]> {
  return categoryRepository.listByRestaurant(restaurantId, includeInactive);
}

export function createCategory(
  restaurantId: string,
  input: CreateCategoryData,
): Promise<CategoryDTO> {
  return categoryRepository.create({
    ...input,
    description: input.description || undefined,
    restaurantId,
  });
}

export async function updateCategory(
  restaurantId: string,
  id: string,
  input: UpdateCategoryData,
): Promise<CategoryDTO> {
  const existing = await categoryRepository.findById(id);

  if (!existing || String(existing.restaurantId) !== restaurantId) {
    throw new HttpError(404, 'Category not found', 'CATEGORY_NOT_FOUND');
  }

  const updated = await categoryRepository.update(id, {
    ...input,
    description: input.description === undefined ? undefined : input.description || undefined,
  });

  if (!updated) {
    throw new HttpError(404, 'Category not found', 'CATEGORY_NOT_FOUND');
  }

  return updated;
}
