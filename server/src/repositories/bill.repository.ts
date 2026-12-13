import { Bill, type BillDoc } from '../models/bill.model';
import { toDTO, type WithId } from './mapper';

export type BillDTO = WithId<BillDoc>;
export type CreateBillInput = Omit<
  BillDoc,
  'restaurantId' | 'orderId' | 'createdAt' | 'updatedAt'
> & { restaurantId: string; orderId: string };
export type UpdateBillInput = Partial<
  Omit<BillDoc, 'restaurantId' | 'createdAt' | 'updatedAt'>
>;

export interface BillFilters {
  date?: string;
  fromDate?: string;
  toDate?: string;
  skip?: number;
  limit?: number;
}

function buildFilter(restaurantId: string, filters: BillFilters = {}) {
  const filter: Record<string, unknown> = { restaurantId };
  if (filters.date) {
    filter.issuedOn = filters.date;
  } else if (filters.fromDate || filters.toDate) {
    filter.issuedOn = {
      ...(filters.fromDate ? { $gte: filters.fromDate } : {}),
      ...(filters.toDate ? { $lte: filters.toDate } : {}),
    };
  }
  return filter;
}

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

  async listByRestaurant(
    restaurantId: string,
    filters: BillFilters = {},
  ): Promise<BillDTO[]> {
    let query = Bill.find(buildFilter(restaurantId, filters)).sort({
      createdAt: -1,
    });
    if (filters.skip !== undefined) query = query.skip(filters.skip);
    if (filters.limit !== undefined) query = query.limit(filters.limit);
    const docs = await query;
    return docs.map((doc) => toDTO<BillDoc>(doc));
  },

  async countByRestaurant(
    restaurantId: string,
    filters: BillFilters = {},
  ): Promise<number> {
    return Bill.countDocuments(buildFilter(restaurantId, filters));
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
