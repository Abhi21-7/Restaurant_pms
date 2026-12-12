import { model, models, Schema, type Model, type Types } from 'mongoose';
import { restaurantIdField } from './common';

export interface CustomerDoc {
  restaurantId: Types.ObjectId;
  name: string;
  phone: string;
  email?: string;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const customerSchema = new Schema<CustomerDoc>(
  {
    restaurantId: restaurantIdField(),
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true },
    notes: { type: String, trim: true },
  },
  { timestamps: true },
);

customerSchema.index({ restaurantId: 1, phone: 1 });

export const Customer: Model<CustomerDoc> =
  (models.Customer as Model<CustomerDoc> | undefined) ??
  model<CustomerDoc>('Customer', customerSchema);
