import { TableSlot, type TableSlotDoc } from '../models/tableSlot.model';
import { toDTO, type WithId } from './mapper';

export type TableSlotDTO = WithId<TableSlotDoc>;
export type CreateTableSlotInput = Omit<
  TableSlotDoc,
  'restaurantId' | 'tableId' | 'reservationId' | 'createdAt' | 'updatedAt'
> & { restaurantId: string; tableId: string; reservationId?: string };

export const tableSlotRepository = {
  async createMany(inputs: CreateTableSlotInput[]): Promise<TableSlotDTO[]> {
    const docs = await TableSlot.insertMany(inputs as unknown as TableSlotDoc[], {
      ordered: true,
    });
    return docs.map((doc) => toDTO<TableSlotDoc>(doc));
  },

  async findById(id: string): Promise<TableSlotDTO | null> {
    const doc = await TableSlot.findById(id);
    return doc ? toDTO<TableSlotDoc>(doc) : null;
  },

  async findConflict(
    restaurantId: string,
    tableId: string,
    date: string,
    slot: string,
  ): Promise<TableSlotDTO | null> {
    const doc = await TableSlot.findOne({ restaurantId, tableId, date, slot });
    return doc ? toDTO<TableSlotDoc>(doc) : null;
  },

  async listByTableAndDate(
    restaurantId: string,
    tableId: string,
    date: string,
  ): Promise<TableSlotDTO[]> {
    const docs = await TableSlot.find({ restaurantId, tableId, date }).sort({ slot: 1 });
    return docs.map((doc) => toDTO<TableSlotDoc>(doc));
  },

  async listByDate(restaurantId: string, date: string): Promise<TableSlotDTO[]> {
    const docs = await TableSlot.find({ restaurantId, date }).sort({ tableId: 1, slot: 1 });
    return docs.map((doc) => toDTO<TableSlotDoc>(doc));
  },

  async deleteByReservationId(
    restaurantId: string,
    reservationId: string,
  ): Promise<number> {
    const result = await TableSlot.deleteMany({ restaurantId, reservationId });
    return result.deletedCount;
  },

  async deleteByReservationIdAndTable(
    restaurantId: string,
    reservationId: string,
    tableId: string,
  ): Promise<number> {
    const result = await TableSlot.deleteMany({
      restaurantId,
      reservationId,
      tableId,
    });
    return result.deletedCount;
  },

  async deleteByTableAndDate(
    restaurantId: string,
    tableId: string,
    date: string,
  ): Promise<number> {
    const result = await TableSlot.deleteMany({ restaurantId, tableId, date });
    return result.deletedCount;
  },

  async deleteById(id: string): Promise<boolean> {
    const result = await TableSlot.deleteOne({ _id: id });
    return result.deletedCount > 0;
  },
};
