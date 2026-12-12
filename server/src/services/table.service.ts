import { randomBytes } from 'node:crypto';
import type { z } from 'zod';
import { orderRepository } from '../repositories/order.repository';
import { reservationRepository } from '../repositories/reservation.repository';
import { tableRepository, type TableDTO } from '../repositories/table.repository';
import type {
  createTableSchema,
  updateTableSchema,
} from '../validators/table.schema';
import { HttpError } from '../utils/httpError';
import { istDateString } from '../utils/datetime';
import { getOrderSummaries } from './order.service';

export type CreateTableData = z.infer<typeof createTableSchema>;
export type UpdateTableData = z.infer<typeof updateTableSchema>;

export interface TableOverview {
  id: string;
  number: number;
  capacity: number;
  section: string;
  active: boolean;
  qrToken: string;
  status: 'FREE' | 'RESERVED' | 'OCCUPIED';
  openOrder: {
    id: string;
    orderNo: string;
    totalPaise: number;
    itemCount: number;
    createdAt: Date;
  } | null;
  reservation: {
    id: string;
    reservationNo: string;
    customerName: string;
    startTime: string;
    endTime: string;
    partySize: number;
    status: string;
  } | null;
}

export function listTables(restaurantId: string): Promise<TableDTO[]> {
  return tableRepository.listByRestaurant(restaurantId);
}

export async function getTablesOverview(
  restaurantId: string,
): Promise<TableOverview[]> {
  const today = istDateString();
  const [tables, openOrders, reservations] = await Promise.all([
    tableRepository.listByRestaurant(restaurantId),
    orderRepository.listByRestaurant(restaurantId, {
      status: 'OPEN',
      type: 'DINE_IN',
    }),
    reservationRepository.listByRestaurant(restaurantId, { date: today }),
  ]);

  const summaries = await getOrderSummaries(restaurantId, openOrders);
  const orderByTable = new Map(
    summaries
      .filter((order) => order.tableId)
      .map((order) => [order.tableId!, order]),
  );

  const activeReservations = reservations
    .filter((reservation) =>
      ['PENDING', 'CONFIRMED', 'SEATED'].includes(reservation.status),
    )
    .sort((left, right) => left.startTime.localeCompare(right.startTime));
  const reservationByTable = new Map<string, (typeof activeReservations)[number]>();
  for (const reservation of activeReservations) {
    if (!reservationByTable.has(reservation.tableId)) {
      reservationByTable.set(reservation.tableId, reservation);
    }
  }

  return tables.map((table) => {
    const openOrder = orderByTable.get(table.id);
    const reservation = reservationByTable.get(table.id);
    const status = openOrder
      ? 'OCCUPIED'
      : reservation
        ? reservation.status === 'SEATED'
          ? 'OCCUPIED'
          : 'RESERVED'
        : 'FREE';

    return {
      id: table.id,
      number: table.number,
      capacity: table.capacity,
      section: table.section,
      active: table.active,
      qrToken: table.qrToken,
      status,
      openOrder: openOrder
        ? {
            id: openOrder.id,
            orderNo: openOrder.orderNo,
            totalPaise: openOrder.totals.subtotalPaise,
            itemCount: openOrder.totals.itemCount,
            createdAt: openOrder.createdAt,
          }
        : null,
      reservation: reservation
        ? {
            id: reservation.id,
            reservationNo: reservation.reservationNo,
            customerName: reservation.customerName,
            startTime: reservation.startTime,
            endTime: reservation.endTime,
            partySize: reservation.partySize,
            status: reservation.status,
          }
        : null,
    };
  });
}

export function createTable(restaurantId: string, input: CreateTableData): Promise<TableDTO> {
  return tableRepository.create({
    ...input,
    active: input.active ?? true,
    qrToken: randomBytes(18).toString('base64url'),
    restaurantId,
  });
}

export async function updateTable(
  restaurantId: string,
  id: string,
  input: UpdateTableData,
): Promise<TableDTO> {
  const existing = await tableRepository.findById(id);

  if (!existing || String(existing.restaurantId) !== restaurantId) {
    throw new HttpError(404, 'Table not found', 'TABLE_NOT_FOUND');
  }

  const updated = await tableRepository.update(id, input);

  if (!updated) {
    throw new HttpError(404, 'Table not found', 'TABLE_NOT_FOUND');
  }

  return updated;
}
