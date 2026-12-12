import type { Model } from 'mongoose';
import { Bill } from './bill.model';
import { Category } from './category.model';
import { Counter } from './counter.model';
import { Customer } from './customer.model';
import { MenuItem } from './menuItem.model';
import { Order } from './order.model';
import { OrderItem } from './orderItem.model';
import { Payment } from './payment.model';
import { Reservation } from './reservation.model';
import { Restaurant } from './restaurant.model';
import { TableSlot } from './tableSlot.model';
import { Table } from './table.model';
import { User } from './user.model';

export const models: Model<unknown>[] = [
  Restaurant,
  User,
  Category,
  MenuItem,
  Table,
  Customer,
  Reservation,
  TableSlot,
  Order,
  OrderItem,
  Bill,
  Payment,
  Counter,
] as unknown as Model<unknown>[];

export async function initModels(): Promise<void> {
  await Promise.all(models.map((model) => model.init()));
}

export {
  Bill,
  Category,
  Counter,
  Customer,
  MenuItem,
  Order,
  OrderItem,
  Payment,
  Reservation,
  Restaurant,
  Table,
  TableSlot,
  User,
};
