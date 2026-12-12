import { model, models, Schema, type Model, type Types } from 'mongoose';
import { DATE_RE, TIME_RE, integerField, objectIdRef, restaurantIdField } from './common';
import { RESERVATION_STATUSES, type ReservationStatus } from './constants';

export interface ReservationDoc {
  restaurantId: Types.ObjectId;
  reservationNo: string;
  tableId: Types.ObjectId;
  customerName: string;
  phone: string;
  date: string;
  startTime: string;
  endTime: string;
  partySize: number;
  status: ReservationStatus;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const reservationSchema = new Schema<ReservationDoc>(
  {
    restaurantId: restaurantIdField(),
    reservationNo: { type: String, required: true, trim: true },
    tableId: objectIdRef('Table'),
    customerName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    date: { type: String, required: true, match: DATE_RE },
    startTime: { type: String, required: true, match: TIME_RE },
    endTime: { type: String, required: true, match: TIME_RE },
    partySize: integerField({ min: 1 }),
    status: {
      type: String,
      enum: RESERVATION_STATUSES,
      default: 'CONFIRMED',
      required: true,
    },
    notes: { type: String, trim: true },
  },
  { timestamps: true },
);

reservationSchema.index({ restaurantId: 1, reservationNo: 1 }, { unique: true });
reservationSchema.index({ restaurantId: 1, date: 1, status: 1 });
reservationSchema.index({ restaurantId: 1, tableId: 1, date: 1 });

export const Reservation: Model<ReservationDoc> =
  (models.Reservation as Model<ReservationDoc> | undefined) ??
  model<ReservationDoc>('Reservation', reservationSchema);
