import { Payment, type PaymentDoc } from '../models/payment.model';
import { toDTO, type WithId } from './mapper';

export type PaymentDTO = WithId<PaymentDoc>;
export type CreatePaymentInput = Omit<
  PaymentDoc,
  'restaurantId' | 'billId' | 'createdAt' | 'updatedAt'
> & { restaurantId: string; billId: string };

export const paymentRepository = {
  async create(input: CreatePaymentInput): Promise<PaymentDTO> {
    const doc = await Payment.create(input as unknown as PaymentDoc);
    return toDTO<PaymentDoc>(doc);
  },

  async findById(id: string): Promise<PaymentDTO | null> {
    const doc = await Payment.findById(id);
    return doc ? toDTO<PaymentDoc>(doc) : null;
  },

  async findByReceiptNo(
    restaurantId: string,
    receiptNo: string,
  ): Promise<PaymentDTO | null> {
    const doc = await Payment.findOne({ restaurantId, receiptNo });
    return doc ? toDTO<PaymentDoc>(doc) : null;
  },

  async listByBill(restaurantId: string, billId: string): Promise<PaymentDTO[]> {
    const docs = await Payment.find({ restaurantId, billId }).sort({ paidAt: 1 });
    return docs.map((doc) => toDTO<PaymentDoc>(doc));
  },

  async listByBillIds(
    restaurantId: string,
    billIds: string[],
  ): Promise<PaymentDTO[]> {
    if (billIds.length === 0) return [];
    const docs = await Payment.find({
      restaurantId,
      billId: { $in: billIds },
    }).sort({ paidAt: 1 });
    return docs.map((doc) => toDTO<PaymentDoc>(doc));
  },

  async listByRestaurant(restaurantId: string): Promise<PaymentDTO[]> {
    const docs = await Payment.find({ restaurantId }).sort({ paidAt: -1 });
    return docs.map((doc) => toDTO<PaymentDoc>(doc));
  },
};
