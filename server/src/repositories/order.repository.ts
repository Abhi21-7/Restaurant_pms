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

    const docs = await Order.find(query).sort({ createdAt: -1 });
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
