import { model, models, Schema, type Model, type Types } from 'mongoose';
import { objectIdRef, restaurantIdField } from './common';
import { ORDER_STATUSES, ORDER_TYPES, type OrderStatus, type OrderType } from './constants';

export interface OrderDoc {
  restaurantId: Types.ObjectId;
  orderNo: string;
  type: OrderType;
  tableId?: Types.ObjectId;
  customerName?: string;
  phone?: string;
  status: OrderStatus;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const orderSchema = new Schema<OrderDoc>(
  {
    restaurantId: restaurantIdField(),
    orderNo: { type: String, required: true, trim: true },
    type: { type: String, enum: ORDER_TYPES, default: 'DINE_IN', required: true },
    tableId: objectIdRef('Table', false),
    customerName: { type: String, trim: true },
    phone: { type: String, trim: true },
    status: { type: String, enum: ORDER_STATUSES, default: 'OPEN', required: true },
    notes: { type: String, trim: true },
  },
  { timestamps: true },
);

orderSchema.index({ restaurantId: 1, orderNo: 1 }, { unique: true });
orderSchema.index({ restaurantId: 1, status: 1 });
orderSchema.index({ restaurantId: 1, tableId: 1, status: 1 });

export const Order: Model<OrderDoc> =
  (models.Order as Model<OrderDoc> | undefined) ?? model<OrderDoc>('Order', orderSchema);
