import { model, models, Schema, type Model, type Types } from 'mongoose';
import { integerField, restaurantIdField } from './common';

export interface TableDoc {
  restaurantId: Types.ObjectId;
  number: number;
  capacity: number;
  section: string;
  active: boolean;
  qrToken: string;
  createdAt: Date;
  updatedAt: Date;
}

const tableSchema = new Schema<TableDoc>(
  {
    restaurantId: restaurantIdField(),
    number: integerField({ min: 1 }),
    capacity: integerField({ defaultValue: 2, min: 1 }),
    section: { type: String, default: 'Main', trim: true },
    active: { type: Boolean, default: true },
    qrToken: { type: String, required: true, trim: true },
  },
  { timestamps: true },
);

tableSchema.index({ restaurantId: 1, number: 1 }, { unique: true });
tableSchema.index({ restaurantId: 1, qrToken: 1 }, { unique: true });

export const Table: Model<TableDoc> =
  (models.Table as Model<TableDoc> | undefined) ?? model<TableDoc>('Table', tableSchema);
