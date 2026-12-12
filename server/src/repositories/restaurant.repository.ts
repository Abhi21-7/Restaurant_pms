import { Restaurant, type RestaurantDoc } from '../models/restaurant.model';
import { toDTO, type WithId } from './mapper';

export type RestaurantDTO = WithId<RestaurantDoc>;
export type CreateRestaurantInput = Omit<
  RestaurantDoc,
  'restaurantId' | 'createdAt' | 'updatedAt'
> & { restaurantId?: string };
export type UpdateRestaurantInput = Partial<
  Omit<RestaurantDoc, 'restaurantId' | 'createdAt' | 'updatedAt'>
>;

export const restaurantRepository = {
  async create(input: CreateRestaurantInput): Promise<RestaurantDTO> {
    const doc = await Restaurant.create(input as unknown as RestaurantDoc);
    return toDTO<RestaurantDoc>(doc);
  },

  async findById(id: string): Promise<RestaurantDTO | null> {
    const doc = await Restaurant.findById(id);
    return doc ? toDTO<RestaurantDoc>(doc) : null;
  },

  async findByRestaurantId(restaurantId: string): Promise<RestaurantDTO | null> {
    const doc = await Restaurant.findOne({ restaurantId });
    return doc ? toDTO<RestaurantDoc>(doc) : null;
  },

  async list(): Promise<RestaurantDTO[]> {
    const docs = await Restaurant.find().sort({ createdAt: 1 });
    return docs.map((doc) => toDTO<RestaurantDoc>(doc));
  },

  async update(id: string, input: UpdateRestaurantInput): Promise<RestaurantDTO | null> {
    const doc = await Restaurant.findByIdAndUpdate(
      id,
      { $set: input },
      { returnDocument: 'after', runValidators: true },
    );
    return doc ? toDTO<RestaurantDoc>(doc) : null;
  },

  async deleteById(id: string): Promise<boolean> {
    const result = await Restaurant.deleteOne({ _id: id });
    return result.deletedCount > 0;
  },
};
