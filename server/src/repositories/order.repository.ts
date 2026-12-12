import type { QueryFilter } from 'mongoose';
import { Order, type OrderDoc } from '../models/order.model';
import type { OrderStatus, OrderType } from '../models/constants';
import { toDTO, type WithId } from './mapper';

export type OrderDTO = WithId<OrderDoc>;
export type CreateOrderInput = Omit<
  OrderDoc,
  'restaurantId' | 'tableId' | 'createdAt' | 'updatedAt'
> & { restaurantId: string; tableId?: string };
export type UpdateOrderInput = Partial<
  Omit<OrderDoc, 'restaurantId' | 'tableId' | 'createdAt' | 'updatedAt'>
> & { tableId?: string };

export interface OrderFilters {
  status?: OrderStatus;
  type?: OrderType;
  tableId?: string;
  limit?: number;
}

export const orderRepository = {
  async create(input: CreateOrderInput): Promise<OrderDTO> {
    const doc = await Order.create(input as unknown as OrderDoc);
    return toDTO<OrderDoc>(doc);
  },

  async findById(id: string): Promise<OrderDTO | null> {
    const doc = await Order.findById(id);
    return doc ? toDTO<OrderDoc>(doc) : null;
  },

  async findByIds(restaurantId: string, ids: string[]): Promise<OrderDTO[]> {
    if (ids.length === 0) return [];
    const docs = await Order.find({ restaurantId, _id: { $in: ids } });
    return docs.map((doc) => toDTO<OrderDoc>(doc));
  },

  async countByStatus(restaurantId: string, status: OrderStatus): Promise<number> {
    return Order.countDocuments({ restaurantId, status });
  },

  async findByNo(restaurantId: string, orderNo: string): Promise<OrderDTO | null> {
    const doc = await Order.findOne({ restaurantId, orderNo });
    return doc ? toDTO<OrderDoc>(doc) : null;
  },

  async findOpenDineInByTable(
    restaurantId: string,
    tableId: string,
  ): Promise<OrderDTO | null> {
    const doc = await Order.findOne({
      restaurantId,
      tableId,
      type: 'DINE_IN',
      status: 'OPEN',
    });
    return doc ? toDTO<OrderDoc>(doc) : null;
  },

  async listByRestaurant(
    restaurantId: string,
    filters: OrderFilters = {},
  ): Promise<OrderDTO[]> {
    const query: QueryFilter<OrderDoc> = { restaurantId };
    if (filters.status) query.status = filters.status;
    if (filters.type) query.type = filters.type;
    if (filters.tableId) query.tableId = filters.tableId;

    let request = Order.find(query).sort({ createdAt: -1 });
    if (filters.limit !== undefined) request = request.limit(filters.limit);
    const docs = await request;
    return docs.map((doc) => toDTO<OrderDoc>(doc));
  },

  async update(id: string, input: UpdateOrderInput): Promise<OrderDTO | null> {
    const doc = await Order.findByIdAndUpdate(
      id,
      { $set: input },
      { returnDocument: 'after', runValidators: true },
    );
    return doc ? toDTO<OrderDoc>(doc) : null;
  },

  async deleteById(id: string): Promise<boolean> {
    const result = await Order.deleteOne({ _id: id });
    return result.deletedCount > 0;
  },
};
