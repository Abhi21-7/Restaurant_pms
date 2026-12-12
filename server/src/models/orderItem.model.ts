import { model, models, Schema, type Model, type Types } from 'mongoose';
import { integerField, objectIdRef, paiseField, restaurantIdField } from './common';
import { ORDER_ITEM_STATUSES, type OrderItemStatus } from './constants';

export interface OrderItemDoc {
  restaurantId: Types.ObjectId;
  orderId: Types.ObjectId;
  menuItemId: Types.ObjectId;
  nameSnapshot: string;
  pricePaiseSnapshot: number;
  quantity: number;
  notes?: string;
  round: number;
  status: OrderItemStatus;
  createdAt: Date;
  updatedAt: Date;
}

const orderItemSchema = new Schema<OrderItemDoc>(
  {
    restaurantId: restaurantIdField(),
    orderId: objectIdRef('Order'),
    menuItemId: objectIdRef('MenuItem'),
    nameSnapshot: { type: String, required: true, trim: true },
    pricePaiseSnapshot: paiseField(),
    quantity: integerField({ min: 1 }),
    notes: { type: String, trim: true },
    round: integerField({ defaultValue: 1, min: 1 }),
    status: {
      type: String,
      enum: ORDER_ITEM_STATUSES,
      default: 'NEW',
      required: true,
    },
  },
  { timestamps: true },
);

orderItemSchema.index({ restaurantId: 1, orderId: 1 });
orderItemSchema.index({ restaurantId: 1, status: 1 });

export const OrderItem: Model<OrderItemDoc> =
  (models.OrderItem as Model<OrderItemDoc> | undefined) ??
  model<OrderItemDoc>('OrderItem', orderItemSchema);
