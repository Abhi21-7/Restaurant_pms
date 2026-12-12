import { Bill, type BillDoc } from '../models/bill.model';
import { toDTO, type WithId } from './mapper';

export type BillDTO = WithId<BillDoc>;
export type CreateBillInput = Omit<BillDoc, 'restaurantId' | 'createdAt' | 'updatedAt'> & {
  restaurantId: string;
};
export type UpdateBillInput = Partial<
  Omit<BillDoc, 'restaurantId' | 'createdAt' | 'updatedAt'>
>;

export const billRepository = {
  async create(input: CreateBillInput): Promise<BillDTO> {
    const doc = await Bill.create(input as unknown as BillDoc);
    return toDTO<BillDoc>(doc);
  },

  async findById(id: string): Promise<BillDTO | null> {
    const doc = await Bill.findById(id);
    return doc ? toDTO<BillDoc>(doc) : null;
  },

  async findByOrderId(restaurantId: string, orderId: string): Promise<BillDTO | null> {
    const doc = await Bill.findOne({ restaurantId, orderId });
    return doc ? toDTO<BillDoc>(doc) : null;
  },

  async findByInvoiceNo(
    restaurantId: string,
    invoiceNo: string,
  ): Promise<BillDTO | null> {
    const doc = await Bill.findOne({ restaurantId, invoiceNo });
    return doc ? toDTO<BillDoc>(doc) : null;
  },

  async listByRestaurant(restaurantId: string): Promise<BillDTO[]> {
    const docs = await Bill.find({ restaurantId }).sort({ createdAt: -1 });
    return docs.map((doc) => toDTO<BillDoc>(doc));
  },

  async update(id: string, input: UpdateBillInput): Promise<BillDTO | null> {
    const doc = await Bill.findByIdAndUpdate(
      id,
      { $set: input },
      { returnDocument: 'after', runValidators: true },
    );
    return doc ? toDTO<BillDoc>(doc) : null;
  },
};
