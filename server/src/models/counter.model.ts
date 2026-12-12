import { model, models, Schema, type Model, type Types } from 'mongoose';
import { integerField, restaurantIdField } from './common';
import { COUNTER_KEYS, type CounterKey } from './constants';

export interface CounterDoc {
  restaurantId: Types.ObjectId;
  key: CounterKey;
  seq: number;
  createdAt: Date;
  updatedAt: Date;
}

const counterSchema = new Schema<CounterDoc>(
  {
    restaurantId: restaurantIdField(),
    key: { type: String, enum: COUNTER_KEYS, required: true },
    seq: integerField({ defaultValue: 0, min: 0 }),
  },
  { timestamps: true },
);

counterSchema.index({ restaurantId: 1, key: 1 }, { unique: true });

export const Counter: Model<CounterDoc> =
  (models.Counter as Model<CounterDoc> | undefined) ??
  model<CounterDoc>('Counter', counterSchema);
