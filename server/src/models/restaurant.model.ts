import { model, models, Schema, type Model, type Types } from 'mongoose';
import { TIME_RE, integerField, restaurantIdField } from './common';

export interface RestaurantDoc {
  restaurantId: Types.ObjectId;
  name: string;
  taxPercent: number;
  serviceChargePercent: number;
  openTime: string;
  closeTime: string;
  slotMinutes: number;
  reservationMinutes: number;
  createdAt: Date;
  updatedAt: Date;
}

const restaurantSchema = new Schema<RestaurantDoc>(
  {
    restaurantId: restaurantIdField(),
    name: { type: String, required: true, trim: true },
    taxPercent: { type: Number, default: 0, min: 0, max: 100 },
    serviceChargePercent: { type: Number, default: 0, min: 0, max: 100 },
    openTime: { type: String, default: '11:00', match: TIME_RE },
    closeTime: { type: String, default: '23:00', match: TIME_RE },
    slotMinutes: integerField({ defaultValue: 30, min: 5 }),
    reservationMinutes: integerField({ defaultValue: 90, min: 15 }),
  },
  { timestamps: true },
);

restaurantSchema.pre('validate', function () {
  if (!this.restaurantId) {
    this.restaurantId = this._id as Types.ObjectId;
  }
});

export const Restaurant: Model<RestaurantDoc> =
  (models.Restaurant as Model<RestaurantDoc> | undefined) ??
  model<RestaurantDoc>('Restaurant', restaurantSchema);
