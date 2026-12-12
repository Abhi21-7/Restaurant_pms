import { Customer, type CustomerDoc } from '../models/customer.model';
import { toDTO, type WithId } from './mapper';

export type CustomerDTO = WithId<CustomerDoc>;
export type CreateCustomerInput = Omit<CustomerDoc, 'restaurantId' | 'createdAt' | 'updatedAt'> & {
  restaurantId: string;
};
export type UpdateCustomerInput = Partial<
  Omit<CustomerDoc, 'restaurantId' | 'createdAt' | 'updatedAt'>
>;

export const customerRepository = {
  async create(input: CreateCustomerInput): Promise<CustomerDTO> {
    const doc = await Customer.create(input as unknown as CustomerDoc);
    return toDTO<CustomerDoc>(doc);
  },

  async findById(id: string): Promise<CustomerDTO | null> {
    const doc = await Customer.findById(id);
    return doc ? toDTO<CustomerDoc>(doc) : null;
  },

  async findByPhone(restaurantId: string, phone: string): Promise<CustomerDTO | null> {
    const doc = await Customer.findOne({ restaurantId, phone });
    return doc ? toDTO<CustomerDoc>(doc) : null;
  },

  async listByRestaurant(restaurantId: string, search?: string): Promise<CustomerDTO[]> {
    const query: Record<string, unknown> = { restaurantId };
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
      ];
    }
    const docs = await Customer.find(query).sort({ name: 1 });
    return docs.map((doc) => toDTO<CustomerDoc>(doc));
  },

  async update(id: string, input: UpdateCustomerInput): Promise<CustomerDTO | null> {
    const doc = await Customer.findByIdAndUpdate(
      id,
      { $set: input },
      { returnDocument: 'after', runValidators: true },
    );
    return doc ? toDTO<CustomerDoc>(doc) : null;
  },

  async deleteById(id: string): Promise<boolean> {
    const result = await Customer.deleteOne({ _id: id });
    return result.deletedCount > 0;
  },
};
