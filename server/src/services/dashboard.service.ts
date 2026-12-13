import { billRepository, type BillDTO } from '../repositories/bill.repository';
import { orderRepository } from '../repositories/order.repository';
import { orderItemRepository } from '../repositories/orderItem.repository';
import { paymentRepository } from '../repositories/payment.repository';
import { reservationRepository } from '../repositories/reservation.repository';
import { tableRepository } from '../repositories/table.repository';
import { getOrderSummaries, type OrderSummary } from './order.service';
import { addDays, istDateString, lastDateStrings } from '../utils/datetime';

export interface DashboardPaymentMode {
  mode: string;
  amountPaise: number;
}

export interface DashboardTopItem {
  name: string;
  quantity: number;
  revenuePaise: number;
}

export interface DashboardData {
  today: string;
  stats: {
    todaySalesPaise: number;
    todayBillCount: number;
    monthSalesPaise: number;
    openOrders: number;
    kitchenPending: number;
    occupiedTables: number;
    totalTables: number;
    todayReservations: number;
    averageBillPaise: number;
  };
  sales: { date: string; salesPaise: number }[];
  paymentModes: DashboardPaymentMode[];
  topItems: DashboardTopItem[];
  recentOrders: OrderSummary[];
}

function sumBills(bills: BillDTO[]): number {
  return bills.reduce((sum, bill) => sum + bill.totalPaise, 0);
}

function activeReservationCount(
  reservations: { status: string }[],
): number {
  return reservations.filter((reservation) =>
    ['PENDING', 'CONFIRMED', 'SEATED'].includes(reservation.status),
  ).length;
}

export async function getDashboard(restaurantId: string): Promise<DashboardData> {
  const today = istDateString();
  const monthStart = `${today.slice(0, 7)}-01`;
  const seriesStart = addDays(today, -13);

  const [todayBills, seriesBills, monthBills, openOrders, recentOrderDocs, tables, reservations, kitchenItems] =
    await Promise.all([
      billRepository.listByRestaurant(restaurantId, { date: today }),
      billRepository.listByRestaurant(restaurantId, {
        fromDate: seriesStart,
        toDate: today,
      }),
      billRepository.listByRestaurant(restaurantId, {
        fromDate: monthStart,
        toDate: today,
      }),
      orderRepository.listByRestaurant(restaurantId, { status: 'OPEN' }),
      orderRepository.listByRestaurant(restaurantId, { limit: 8 }),
      tableRepository.listByRestaurant(restaurantId),
      reservationRepository.listByRestaurant(restaurantId, { date: today }),
      orderItemRepository.listByStatuses(restaurantId, ['NEW', 'PREPARING']),
    ]);

  const rangeOrderIds = [
    ...new Set([...seriesBills, ...monthBills].map((bill) => bill.orderId)),
  ];
  const rangeOrders = await orderRepository.findByIds(
    restaurantId,
    rangeOrderIds,
  );
  const orderStatusById = new Map(
    rangeOrders.map((order) => [order.id, order.status]),
  );

  const paidSeriesBills = seriesBills.filter(
    (bill) => orderStatusById.get(bill.orderId) === 'PAID',
  );
  const paidTodayBills = todayBills.filter(
    (bill) => orderStatusById.get(bill.orderId) === 'PAID',
  );
  const paidMonthBills = monthBills.filter(
    (bill) => orderStatusById.get(bill.orderId) === 'PAID',
  );

  const salesByDate = new Map<string, number>();
  for (const bill of paidSeriesBills) {
    salesByDate.set(
      bill.issuedOn,
      (salesByDate.get(bill.issuedOn) ?? 0) + bill.totalPaise,
    );
  }

  const todayPayments = await paymentRepository.listByBillIds(
    restaurantId,
    paidTodayBills.map((bill) => bill.id),
  );
  const paymentByMode = new Map<string, number>();
  for (const payment of todayPayments) {
    paymentByMode.set(
      payment.mode,
      (paymentByMode.get(payment.mode) ?? 0) + payment.amountPaise,
    );
  }

  const paidOrderIds = [
    ...new Set(
      paidSeriesBills
        .map((bill) => bill.orderId)
        .filter((orderId) => orderStatusById.get(orderId) === 'PAID'),
    ),
  ];
  const paidItems = await orderItemRepository.listByOrderIds(
    restaurantId,
    paidOrderIds,
  );
  const itemMap = new Map<
    string,
    { name: string; quantity: number; revenuePaise: number }
  >();
  for (const item of paidItems) {
    if (item.status === 'CANCELLED') continue;
    const entry = itemMap.get(item.menuItemId) ?? {
      name: item.nameSnapshot,
      quantity: 0,
      revenuePaise: 0,
    };
    entry.quantity += item.quantity;
    entry.revenuePaise += item.pricePaiseSnapshot * item.quantity;
    itemMap.set(item.menuItemId, entry);
  }

  const recentOrders = await getOrderSummaries(restaurantId, recentOrderDocs);
  const openDineInTableIds = new Set(
    openOrders
      .filter((order) => order.type === 'DINE_IN' && order.tableId)
      .map((order) => order.tableId!),
  );
  const todaySalesPaise = sumBills(paidTodayBills);

  return {
    today,
    stats: {
      todaySalesPaise,
      todayBillCount: paidTodayBills.length,
      monthSalesPaise: sumBills(paidMonthBills),
      openOrders: openOrders.length,
      kitchenPending: kitchenItems.length,
      occupiedTables: openDineInTableIds.size,
      totalTables: tables.filter((table) => table.active).length,
      todayReservations: activeReservationCount(reservations),
      averageBillPaise:
        paidTodayBills.length === 0
          ? 0
          : Math.round(todaySalesPaise / paidTodayBills.length),
    },
    sales: lastDateStrings(14, today).map((date) => ({
      date,
      salesPaise: salesByDate.get(date) ?? 0,
    })),
    paymentModes: [...paymentByMode.entries()]
      .map(([mode, amountPaise]) => ({ mode, amountPaise }))
      .sort((left, right) => right.amountPaise - left.amountPaise),
    topItems: [...itemMap.values()]
      .sort((left, right) => right.revenuePaise - left.revenuePaise)
      .slice(0, 5),
    recentOrders,
  };
}
