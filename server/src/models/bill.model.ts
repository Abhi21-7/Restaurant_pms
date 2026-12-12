import { model, models, Schema, type Model, type Types } from 'mongoose';
import { DATE_RE, objectIdRef, paiseField, restaurantIdField } from './common';

export interface BillDoc {
  restaurantId: Types.ObjectId;
  orderId: Types.ObjectId;
  invoiceNo: string;
  subtotalPaise: number;
  discountPaise: number;
  servicePaise: number;
  taxPaise: number;
  totalPaise: number;
  issuedOn: string;
  createdAt: Date;
  updatedAt: Date;
}

const billSchema = new Schema<BillDoc>(
  {
    restaurantId: restaurantIdField(),
    orderId: objectIdRef('Order'),
    invoiceNo: { type: String, required: true, trim: true },
    subtotalPaise: paiseField(),
    discountPaise: paiseField({ defaultValue: 0 }),
    servicePaise: paiseField({ defaultValue: 0 }),
    taxPaise: paiseField({ defaultValue: 0 }),
    totalPaise: paiseField(),
    issuedOn: { type: String, required: true, match: DATE_RE },
  },
  { timestamps: true },
);

billSchema.index({ restaurantId: 1, invoiceNo: 1 }, { unique: true });
billSchema.index({ restaurantId: 1, orderId: 1 });

export const Bill: Model<BillDoc> =
  (models.Bill as Model<BillDoc> | undefined) ?? model<BillDoc>('Bill', billSchema);
