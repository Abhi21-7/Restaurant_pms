import type { z } from 'zod';
import { billRepository } from '../repositories/bill.repository';
import type { BillDTO } from '../repositories/bill.repository';
import { counterRepository } from '../repositories/counter.repository';
import { orderRepository, type OrderDTO } from '../repositories/order.repository';
import { orderItemRepository, type OrderItemDTO } from '../repositories/orderItem.repository';
import { paymentRepository, type PaymentDTO } from '../repositories/payment.repository';
import { restaurantRepository } from '../repositories/restaurant.repository';
import { tableRepository, type TableDTO } from '../repositories/table.repository';
import type {
  billListQuerySchema,
  createBillSchema,
  createPaymentSchema,
} from '../validators/billing.schema';
import { HttpError } from '../utils/httpError';
import { percentOf } from '../utils/money';
import { istDateString } from '../utils/datetime';
import { formatSequence } from '../utils/numbering';

export type CreateBillData = z.infer<typeof createBillSchema>;
export type CreatePaymentData = z.infer<typeof createPaymentSchema>;
export type BillListQuery = z.infer<typeof billListQuerySchema>;

export interface BillSummary {
  id: string;
  invoiceNo: string;
  orderId: string;
  orderNo: string;
  type: string;
  tableNo?: number;
  customerName?: string;
  phone?: string;
  subtotalPaise: number;
  discountPaise: number;
  servicePaise: number;
  taxPaise: number;
  totalPaise: number;
  paidPaise: number;
  duePaise: number;
  paymentStatus: 'UNPAID' | 'PARTIAL' | 'PAID';
  issuedOn: string;
  createdAt: Date;
}

export interface BillDetail extends BillSummary {
  items: OrderItemDTO[];
  payments: PaymentDTO[];
  order: {
    id: string;
    orderNo: string;
    status: string;
    notes?: string;
    createdAt: Date;
  };
  table?: {
    id: string;
    number: number;
    section: string;
  };
}

export interface BillListResult {
  items: BillSummary[];
  page: number;
  pageSize: number;
  total: number;
}

function paymentStatus(
  paidPaise: number,
  totalPaise: number,
): 'UNPAID' | 'PARTIAL' | 'PAID' {
  if (paidPaise <= 0) return 'UNPAID';
  if (paidPaise >= totalPaise) return 'PAID';
  return 'PARTIAL';
}

function toSummary(
  bill: BillDTO,
  order: OrderDTO | undefined,
  table: TableDTO | undefined,
  paidPaise: number,
): BillSummary {
  return {
    id: bill.id,
    invoiceNo: bill.invoiceNo,
    orderId: bill.orderId,
    orderNo: order?.orderNo ?? '',
    type: order?.type ?? 'DINE_IN',
    ...(table ? { tableNo: table.number } : {}),
    ...(order?.customerName ? { customerName: order.customerName } : {}),
    ...(order?.phone ? { phone: order.phone } : {}),
    subtotalPaise: bill.subtotalPaise,
    discountPaise: bill.discountPaise,
    servicePaise: bill.servicePaise,
    taxPaise: bill.taxPaise,
    totalPaise: bill.totalPaise,
    paidPaise,
    duePaise: Math.max(0, bill.totalPaise - paidPaise),
    paymentStatus: paymentStatus(paidPaise, bill.totalPaise),
    issuedOn: bill.issuedOn,
    createdAt: bill.createdAt,
  };
}

function sumPayments(payments: PaymentDTO[]): number {
  return payments.reduce((sum, payment) => sum + payment.amountPaise, 0);
}

async function buildDetail(bill: BillDTO): Promise<BillDetail> {
  const [order, items, payments] = await Promise.all([
    orderRepository.findById(bill.orderId),
    orderItemRepository.listByOrder(bill.restaurantId, bill.orderId),
    paymentRepository.listByBill(bill.restaurantId, bill.id),
  ]);
  const table = order?.tableId
    ? (await tableRepository.findByIds(bill.restaurantId, [order.tableId]))[0]
    : undefined;
  const paidPaise = sumPayments(payments);
  const summary = toSummary(bill, order ?? undefined, table, paidPaise);

  return {
    ...summary,
    items,
    payments,
    order: {
      id: order?.id ?? bill.orderId,
      orderNo: order?.orderNo ?? '',
      status: order?.status ?? 'BILLED',
      ...(order?.notes ? { notes: order.notes } : {}),
      createdAt: order?.createdAt ?? bill.createdAt,
    },
    ...(table
      ? {
          table: {
            id: table.id,
            number: table.number,
            section: table.section,
          },
        }
      : {}),
  };
}

export async function createBill(
  restaurantId: string,
  orderId: string,
  input: CreateBillData,
): Promise<BillDetail> {
  const order = await orderRepository.findById(orderId);
  if (!order || order.restaurantId !== restaurantId) {
    throw new HttpError(404, 'Order not found', 'ORDER_NOT_FOUND');
  }

  const existing = await billRepository.findByOrderId(restaurantId, order.id);
  if (existing) {
    throw new HttpError(409, 'Bill already exists for this order', 'BILL_EXISTS');
  }
  if (order.status !== 'OPEN') {
    throw new HttpError(409, 'Order is not open', 'ORDER_NOT_OPEN');
  }

  const items = await orderItemRepository.listByOrder(restaurantId, order.id);
  const subtotalPaise = items.reduce(
    (sum, item) =>
      item.status === 'CANCELLED'
        ? sum
        : sum + item.pricePaiseSnapshot * item.quantity,
    0,
  );
  if (subtotalPaise === 0) {
    throw new HttpError(422, 'Order has no billable items', 'EMPTY_ORDER');
  }

  const discountPaise = input.discountPaise ?? 0;
  if (discountPaise > subtotalPaise) {
    throw new HttpError(
      422,
      'Discount cannot exceed the subtotal',
      'INVALID_DISCOUNT',
    );
  }

  const settings = await restaurantRepository.findByRestaurantId(restaurantId);
  if (!settings) {
    throw new HttpError(404, 'Restaurant not found', 'RESTAURANT_NOT_FOUND');
  }

  const taxablePaise = subtotalPaise - discountPaise;
  const servicePaise = percentOf(taxablePaise, settings.serviceChargePercent);
  const taxPaise = percentOf(taxablePaise + servicePaise, settings.taxPercent);
  const totalPaise = taxablePaise + servicePaise + taxPaise;

  const updated = await orderRepository.update(order.id, { status: 'BILLED' });
  if (!updated) {
    throw new HttpError(404, 'Order not found', 'ORDER_NOT_FOUND');
  }

  try {
    const seq = await counterRepository.next(restaurantId, 'invoice');
    const bill = await billRepository.create({
      restaurantId,
      orderId: order.id,
      invoiceNo: formatSequence('INV', seq),
      subtotalPaise,
      discountPaise,
      servicePaise,
      taxPaise,
      totalPaise,
      issuedOn: istDateString(),
    });
    return await buildDetail(bill);
  } catch (error) {
    await orderRepository.update(order.id, { status: 'OPEN' });
    throw error;
  }
}

export async function getBill(
  restaurantId: string,
  billId: string,
): Promise<BillDetail> {
  const bill = await billRepository.findById(billId);
  if (!bill || bill.restaurantId !== restaurantId) {
    throw new HttpError(404, 'Bill not found', 'BILL_NOT_FOUND');
  }
  return buildDetail(bill);
}

export async function getBillByOrder(
  restaurantId: string,
  orderId: string,
): Promise<BillDetail> {
  const bill = await billRepository.findByOrderId(restaurantId, orderId);
  if (!bill) {
    throw new HttpError(404, 'Bill not found', 'BILL_NOT_FOUND');
  }
  return buildDetail(bill);
}

export async function listBills(
  restaurantId: string,
  query: BillListQuery,
): Promise<BillListResult> {
  const filters = {
    ...(query.date ? { date: query.date } : {}),
    skip: (query.page - 1) * query.pageSize,
    limit: query.pageSize,
  };
  const [bills, total] = await Promise.all([
    billRepository.listByRestaurant(restaurantId, filters),
    billRepository.countByRestaurant(
      restaurantId,
      query.date ? { date: query.date } : {},
    ),
  ]);

  if (bills.length === 0) {
    return { items: [], page: query.page, pageSize: query.pageSize, total };
  }

  const orders = await orderRepository.findByIds(
    restaurantId,
    bills.map((bill) => bill.orderId),
  );
  const orderById = new Map(orders.map((order) => [order.id, order]));
  const tables = await tableRepository.findByIds(
    restaurantId,
    orders
      .map((order) => order.tableId)
      .filter((tableId): tableId is string => Boolean(tableId)),
  );
  const tableById = new Map(tables.map((table) => [table.id, table]));
  const payments = await paymentRepository.listByBillIds(
    restaurantId,
    bills.map((bill) => bill.id),
  );
  const paidByBill = new Map<string, number>();
  for (const payment of payments) {
    paidByBill.set(
      payment.billId,
      (paidByBill.get(payment.billId) ?? 0) + payment.amountPaise,
    );
  }

  return {
    items: bills.map((bill) => {
      const order = orderById.get(bill.orderId);
      const table = order?.tableId ? tableById.get(order.tableId) : undefined;
      return toSummary(bill, order, table, paidByBill.get(bill.id) ?? 0);
    }),
    page: query.page,
    pageSize: query.pageSize,
    total,
  };
}

export async function addPayment(
  restaurantId: string,
  billId: string,
  input: CreatePaymentData,
): Promise<BillDetail> {
  const bill = await billRepository.findById(billId);
  if (!bill || bill.restaurantId !== restaurantId) {
    throw new HttpError(404, 'Bill not found', 'BILL_NOT_FOUND');
  }

  const existingPayments = await paymentRepository.listByBill(
    restaurantId,
    bill.id,
  );
  const paidPaise = sumPayments(existingPayments);
  const duePaise = bill.totalPaise - paidPaise;
  if (duePaise <= 0) {
    throw new HttpError(409, 'Bill is already paid', 'ALREADY_PAID');
  }
  if (input.amountPaise > duePaise) {
    throw new HttpError(
      422,
      'Payment exceeds the amount due',
      'AMOUNT_EXCEEDS_DUE',
    );
  }

  const seq = await counterRepository.next(restaurantId, 'receipt');
  await paymentRepository.create({
    restaurantId,
    billId: bill.id,
    amountPaise: input.amountPaise,
    mode: input.mode,
    paidAt: new Date(),
    receiptNo: formatSequence('RCPT', seq),
  });

  if (paidPaise + input.amountPaise >= bill.totalPaise) {
    await orderRepository.update(bill.orderId, { status: 'PAID' });
  }

  return buildDetail(bill);
}
