import { OrderItem, type OrderItemDoc } from '../models/orderItem.model';
import type { OrderItemStatus } from '../models/constants';
import { toDTO, type WithId } from './mapper';

export type OrderItemDTO = WithId<OrderItemDoc>;
export type CreateOrderItemInput = Omit<
  OrderItemDoc,
  'restaurantId' | 'orderId' | 'menuItemId' | 'createdAt' | 'updatedAt'
> & { restaurantId: string; orderId: string; menuItemId: string };
export type UpdateOrderItemInput = Partial<
  Omit<OrderItemDoc, 'restaurantId' | 'orderId' | 'menuItemId' | 'createdAt' | 'updatedAt'>
> & { orderId?: string; menuItemId?: string };

export const orderItemRepository = {
  async createMany(inputs: CreateOrderItemInput[]): Promise<OrderItemDTO[]> {
    if (inputs.length === 0) return [];
    const docs = await OrderItem.insertMany(inputs as unknown as OrderItemDoc[], {
      ordered: true,
    });
    return docs.map((doc) => toDTO<OrderItemDoc>(doc));
  },

  async findById(id: string): Promise<OrderItemDTO | null> {
    const doc = await OrderItem.findById(id);
    return doc ? toDTO<OrderItemDoc>(doc) : null;
  },

  async listByOrder(restaurantId: string, orderId: string): Promise<OrderItemDTO[]> {
    const docs = await OrderItem.find({ restaurantId, orderId }).sort({
      round: 1,
      createdAt: 1,
    });
    return docs.map((doc) => toDTO<OrderItemDoc>(doc));
  },

  async listByOrderIds(
    restaurantId: string,
    orderIds: string[],
  ): Promise<OrderItemDTO[]> {
    if (orderIds.length === 0) return [];
    const docs = await OrderItem.find({
      restaurantId,
      orderId: { $in: orderIds },
    }).sort({ createdAt: 1 });
    return docs.map((doc) => toDTO<OrderItemDoc>(doc));
  },

  async listByStatuses(
    restaurantId: string,
    statuses: OrderItemStatus[],
  ): Promise<OrderItemDTO[]> {
    if (statuses.length === 0) return [];
    const docs = await OrderItem.find({
      restaurantId,
      status: { $in: statuses },
    }).sort({ createdAt: 1 });
    return docs.map((doc) => toDTO<OrderItemDoc>(doc));
  },

  async update(
    id: string,
    input: UpdateOrderItemInput,
  ): Promise<OrderItemDTO | null> {
    const doc = await OrderItem.findByIdAndUpdate(
      id,
      { $set: input },
      { returnDocument: 'after', runValidators: true },
    );
    return doc ? toDTO<OrderItemDoc>(doc) : null;
  },

  async updateStatus(
    id: string,
    status: OrderItemStatus,
  ): Promise<OrderItemDTO | null> {
    return this.update(id, { status });
  },

  async deleteByOrderId(restaurantId: string, orderId: string): Promise<number> {
    const result = await OrderItem.deleteMany({ restaurantId, orderId });
    return result.deletedCount;
  },
};
