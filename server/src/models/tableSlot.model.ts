import { model, models, Schema, type Model, type Types } from 'mongoose';
import { DATE_RE, TIME_RE, objectIdRef, restaurantIdField } from './common';

export interface TableSlotDoc {
  restaurantId: Types.ObjectId;
  tableId: Types.ObjectId;
  date: string;
  slot: string;
  reservationId?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const tableSlotSchema = new Schema<TableSlotDoc>(
  {
    restaurantId: restaurantIdField(),
    tableId: objectIdRef('Table'),
    date: { type: String, required: true, match: DATE_RE },
    slot: { type: String, required: true, match: TIME_RE },
    reservationId: { type: Schema.Types.ObjectId, ref: 'Reservation' },
  },
  { timestamps: true },
);

tableSlotSchema.index(
  { restaurantId: 1, tableId: 1, date: 1, slot: 1 },
  { unique: true },
);
tableSlotSchema.index({ restaurantId: 1, date: 1 });
tableSlotSchema.index({ restaurantId: 1, reservationId: 1 });

export const TableSlot: Model<TableSlotDoc> =
  (models.TableSlot as Model<TableSlotDoc> | undefined) ??
  model<TableSlotDoc>('TableSlot', tableSlotSchema);
