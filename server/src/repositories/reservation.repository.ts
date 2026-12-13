import type { QueryFilter } from 'mongoose';
import { Reservation, type ReservationDoc } from '../models/reservation.model';
import type { ReservationStatus } from '../models/constants';
import { toDTO, type WithId } from './mapper';

export type ReservationDTO = WithId<ReservationDoc>;
export type CreateReservationInput = Omit<
  ReservationDoc,
  'restaurantId' | 'tableId' | 'createdAt' | 'updatedAt'
> & { restaurantId: string; tableId: string };
export type UpdateReservationInput = Partial<
  Omit<ReservationDoc, 'restaurantId' | 'tableId' | 'createdAt' | 'updatedAt'>
> & { tableId?: string };

export interface ReservationFilters {
  date?: string;
  status?: ReservationStatus;
  tableId?: string;
}

export const reservationRepository = {
  async create(input: CreateReservationInput): Promise<ReservationDTO> {
    const doc = await Reservation.create(input as unknown as ReservationDoc);
    return toDTO<ReservationDoc>(doc);
  },

  async findById(id: string): Promise<ReservationDTO | null> {
    const doc = await Reservation.findById(id);
    return doc ? toDTO<ReservationDoc>(doc) : null;
  },

  async findByNo(
    restaurantId: string,
    reservationNo: string,
  ): Promise<ReservationDTO | null> {
    const doc = await Reservation.findOne({ restaurantId, reservationNo });
    return doc ? toDTO<ReservationDoc>(doc) : null;
  },

  async listByRestaurant(
    restaurantId: string,
    filters: ReservationFilters = {},
  ): Promise<ReservationDTO[]> {
    const query: QueryFilter<ReservationDoc> = { restaurantId };
    if (filters.date) query.date = filters.date;
    if (filters.status) query.status = filters.status;
    if (filters.tableId) query.tableId = filters.tableId;

    const docs = await Reservation.find(query).sort({ date: 1, startTime: 1 });
    return docs.map((doc) => toDTO<ReservationDoc>(doc));
  },

  async update(
    id: string,
    input: UpdateReservationInput,
  ): Promise<ReservationDTO | null> {
    const doc = await Reservation.findByIdAndUpdate(
      id,
      { $set: input },
      { returnDocument: 'after', runValidators: true },
    );
    return doc ? toDTO<ReservationDoc>(doc) : null;
  },

  async deleteById(id: string): Promise<boolean> {
    const result = await Reservation.deleteOne({ _id: id });
    return result.deletedCount > 0;
  },
};
