import { Table, type TableDoc } from '../models/table.model';
import { toDTO, type WithId } from './mapper';

export type TableDTO = WithId<TableDoc>;
export type CreateTableInput = Omit<TableDoc, 'restaurantId' | 'createdAt' | 'updatedAt'> & {
  restaurantId: string;
};
export type UpdateTableInput = Partial<
  Omit<TableDoc, 'restaurantId' | 'createdAt' | 'updatedAt'>
>;

export const tableRepository = {
  async create(input: CreateTableInput): Promise<TableDTO> {
    const doc = await Table.create(input as unknown as TableDoc);
    return toDTO<TableDoc>(doc);
  },

  async findById(id: string): Promise<TableDTO | null> {
    const doc = await Table.findById(id);
    return doc ? toDTO<TableDoc>(doc) : null;
  },

  async findByIds(restaurantId: string, ids: string[]): Promise<TableDTO[]> {
    if (ids.length === 0) return [];
    const docs = await Table.find({ restaurantId, _id: { $in: ids } });
    return docs.map((doc) => toDTO<TableDoc>(doc));
  },

  async findByNumber(restaurantId: string, number: number): Promise<TableDTO | null> {
    const doc = await Table.findOne({ restaurantId, number });
    return doc ? toDTO<TableDoc>(doc) : null;
  },

  async findByQrToken(restaurantId: string, qrToken: string): Promise<TableDTO | null> {
    const doc = await Table.findOne({ restaurantId, qrToken });
    return doc ? toDTO<TableDoc>(doc) : null;
  },

  async findByQrTokenAnyRestaurant(qrToken: string): Promise<TableDTO | null> {
    const doc = await Table.findOne({ qrToken, active: true });
    return doc ? toDTO<TableDoc>(doc) : null;
  },

  async listByRestaurant(restaurantId: string): Promise<TableDTO[]> {
    const docs = await Table.find({ restaurantId }).sort({ number: 1 });
    return docs.map((doc) => toDTO<TableDoc>(doc));
  },

  async update(id: string, input: UpdateTableInput): Promise<TableDTO | null> {
    const doc = await Table.findByIdAndUpdate(
      id,
      { $set: input },
      { returnDocument: 'after', runValidators: true },
    );
    return doc ? toDTO<TableDoc>(doc) : null;
  },

  async deleteById(id: string): Promise<boolean> {
    const result = await Table.deleteOne({ _id: id });
    return result.deletedCount > 0;
  },
};
