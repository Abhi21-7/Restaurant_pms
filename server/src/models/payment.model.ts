import { model, models, Schema, type Model, type Types } from 'mongoose';
import { objectIdRef, paiseField, restaurantIdField } from './common';
import { PAYMENT_MODES, type PaymentMode } from './constants';

export interface PaymentDoc {
  restaurantId: Types.ObjectId;
  billId: Types.ObjectId;
  amountPaise: number;
  mode: PaymentMode;
  paidAt: Date;
  receiptNo: string;
  createdAt: Date;
  updatedAt: Date;
}

const paymentSchema = new Schema<PaymentDoc>(
  {
    restaurantId: restaurantIdField(),
    billId: objectIdRef('Bill'),
    amountPaise: paiseField(),
    mode: { type: String, enum: PAYMENT_MODES, required: true },
    paidAt: { type: Date, default: Date.now, required: true },
    receiptNo: { type: String, required: true, trim: true },
  },
  { timestamps: true },
);

paymentSchema.index({ restaurantId: 1, receiptNo: 1 }, { unique: true });
paymentSchema.index({ restaurantId: 1, billId: 1 });

export const Payment: Model<PaymentDoc> =
  (models.Payment as Model<PaymentDoc> | undefined) ??
  model<PaymentDoc>('Payment', paymentSchema);
