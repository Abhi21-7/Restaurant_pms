import type { z } from 'zod';
import type { ReservationStatus } from '../models/constants';
import { counterRepository } from '../repositories/counter.repository';
import {
  reservationRepository,
  type ReservationDTO,
} from '../repositories/reservation.repository';
import { restaurantRepository, type RestaurantDTO } from '../repositories/restaurant.repository';
import { tableRepository, type TableDTO } from '../repositories/table.repository';
import { tableSlotRepository } from '../repositories/tableSlot.repository';
import type {
  availabilityQuerySchema,
  publicReservationSchema,
  reassignReservationSchema,
  reservationListQuerySchema,
  staffReservationSchema,
} from '../validators/reservation.schema';
import { HttpError } from '../utils/httpError';
import {
  addMinutesToTime,
  istDateString,
  istMinutesNow,
  minutesToTime,
  timeToMinutes,
} from '../utils/datetime';
import { formatSequence } from '../utils/numbering';

export type AvailabilityQuery = z.infer<typeof availabilityQuerySchema>;
export type PublicReservationData = z.infer<typeof publicReservationSchema>;
export type StaffReservationData = z.infer<typeof staffReservationSchema>;
export type ReservationListQuery = z.infer<typeof reservationListQuerySchema>;
export type ReassignReservationData = z.infer<typeof reassignReservationSchema>;

export interface AvailabilitySlot {
  time: string;
  available: boolean;
}

export interface AvailabilityResult {
  date: string;
  partySize: number;
  durationMinutes: number;
  slots: AvailabilitySlot[];
}

export interface ReservationSummary {
  id: string;
  reservationNo: string;
  tableId: string;
  tableNo: number;
  section: string;
  customerName: string;
  phone: string;
  date: string;
  startTime: string;
  endTime: string;
  partySize: number;
  status: ReservationStatus;
  notes?: string;
  createdAt: Date;
}

function isDuplicateKey(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: number }).code === 11000
  );
}

function toSummary(
  reservation: ReservationDTO,
  table: TableDTO | undefined,
): ReservationSummary {
  return {
    id: reservation.id,
    reservationNo: reservation.reservationNo,
    tableId: reservation.tableId,
    tableNo: table?.number ?? 0,
    section: table?.section ?? '',
    customerName: reservation.customerName,
    phone: reservation.phone,
    date: reservation.date,
    startTime: reservation.startTime,
    endTime: reservation.endTime,
    partySize: reservation.partySize,
    status: reservation.status,
    ...(reservation.notes ? { notes: reservation.notes } : {}),
    createdAt: reservation.createdAt,
  };
}

async function resolveRestaurant(restaurantId?: string): Promise<RestaurantDTO> {
  if (restaurantId) {
    const restaurant = await restaurantRepository.findByRestaurantId(restaurantId);
    if (restaurant) return restaurant;
  } else {
    const restaurants = await restaurantRepository.list();
    if (restaurants[0]) return restaurants[0];
  }
  throw new HttpError(404, 'Restaurant not found', 'RESTAURANT_NOT_FOUND');
}

function reservationSlots(
  restaurant: RestaurantDTO,
  startTime: string,
): string[] {
  const start = timeToMinutes(startTime);
  const end = start + restaurant.reservationMinutes;
  const slots: string[] = [];
  for (let minutes = start; minutes < end; minutes += restaurant.slotMinutes) {
    slots.push(minutesToTime(minutes));
  }
  return slots;
}

function validateStartTime(
  restaurant: RestaurantDTO,
  date: string,
  startTime: string,
): void {
  if (date < istDateString()) {
    throw new HttpError(422, 'Date cannot be in the past', 'INVALID_DATE');
  }

  const open = timeToMinutes(restaurant.openTime);
  const close = timeToMinutes(restaurant.closeTime);
  const start = timeToMinutes(startTime);
  if (
    start < open ||
    start + restaurant.reservationMinutes > close ||
    (start - open) % restaurant.slotMinutes !== 0
  ) {
    throw new HttpError(
      422,
      'Selected time is outside booking hours',
      'INVALID_TIME',
    );
  }

  if (date === istDateString() && start <= istMinutesNow()) {
    throw new HttpError(422, 'Selected time has passed', 'INVALID_TIME');
  }
}

function eligibleTables(
  tables: TableDTO[],
  partySize: number,
  preferredTableId?: string,
): TableDTO[] {
  return tables
    .filter(
      (table) =>
        table.active &&
        table.capacity >= partySize &&
        (!preferredTableId || table.id === preferredTableId),
    )
    .sort(
      (left, right) => left.capacity - right.capacity || left.number - right.number,
    );
}

export async function getAvailability(
  query: AvailabilityQuery,
): Promise<AvailabilityResult> {
  const restaurant = await resolveRestaurant();
  if (query.date < istDateString()) {
    throw new HttpError(422, 'Date cannot be in the past', 'INVALID_DATE');
  }

  const tables = eligibleTables(
    await tableRepository.listByRestaurant(
      String(restaurant.restaurantId),
    ),
    query.partySize,
  );
  const tableSlots = await tableSlotRepository.listByDate(
    String(restaurant.restaurantId),
    query.date,
  );
  const occupied = new Set(
    tableSlots.map((slot) => `${slot.tableId}:${slot.slot}`),
  );

  const open = timeToMinutes(restaurant.openTime);
  const close = timeToMinutes(restaurant.closeTime);
  const now = istMinutesNow();
  const slots: AvailabilitySlot[] = [];

  for (
    let start = open;
    start + restaurant.reservationMinutes <= close;
    start += restaurant.slotMinutes
  ) {
    if (query.date === istDateString() && start <= now) continue;

    const requiredSlots = reservationSlots(restaurant, minutesToTime(start));
    const available = tables.some((table) =>
      requiredSlots.every(
        (slot) => !occupied.has(`${table.id}:${slot}`),
      ),
    );
    slots.push({ time: minutesToTime(start), available });
  }

  return {
    date: query.date,
    partySize: query.partySize,
    durationMinutes: restaurant.reservationMinutes,
    slots,
  };
}

async function bookReservation(
  restaurant: RestaurantDTO,
  input: PublicReservationData | StaffReservationData,
  preferredTableId?: string,
): Promise<ReservationSummary> {
  const restaurantId = String(restaurant.restaurantId);
  validateStartTime(restaurant, input.date, input.startTime);

  const tables = eligibleTables(
    await tableRepository.listByRestaurant(restaurantId),
    input.partySize,
    preferredTableId,
  );
  if (tables.length === 0) {
    throw new HttpError(
      409,
      'Table not available for this party size',
      'SLOT_UNAVAILABLE',
    );
  }

  const slots = reservationSlots(restaurant, input.startTime);
  const endTime = addMinutesToTime(input.startTime, restaurant.reservationMinutes);
  const seq = await counterRepository.next(restaurantId, 'reservation');
  const reservationNo = formatSequence('RES', seq);

  for (const table of tables) {
    const created = await reservationRepository.create({
      restaurantId,
      reservationNo,
      tableId: table.id,
      customerName: input.name,
      phone: input.phone,
      date: input.date,
      startTime: input.startTime,
      endTime,
      partySize: input.partySize,
      status: 'CONFIRMED',
      notes: input.notes,
    });

    try {
      await tableSlotRepository.createMany(
        slots.map((slot) => ({
          restaurantId,
          tableId: table.id,
          date: input.date,
          slot,
          reservationId: created.id,
        })),
      );
      return toSummary(created, table);
    } catch (error) {
      await tableSlotRepository.deleteByReservationId(restaurantId, created.id);
      await reservationRepository.deleteById(created.id);
      if (isDuplicateKey(error)) continue;
      throw error;
    }
  }

  throw new HttpError(409, 'Slot not available', 'SLOT_UNAVAILABLE');
}

export async function createPublicReservation(
  input: PublicReservationData,
): Promise<ReservationSummary> {
  const restaurant = await resolveRestaurant();
  return bookReservation(restaurant, input);
}

export async function createStaffReservation(
  restaurantId: string,
  input: StaffReservationData,
): Promise<ReservationSummary> {
  const restaurant = await resolveRestaurant(restaurantId);
  return bookReservation(restaurant, input, input.tableId);
}

export async function listReservations(
  restaurantId: string,
  query: ReservationListQuery,
): Promise<ReservationSummary[]> {
  const reservations = await reservationRepository.listByRestaurant(
    restaurantId,
    query.date ? { date: query.date } : {},
  );
  const tables = await tableRepository.findByIds(
    restaurantId,
    reservations.map((reservation) => reservation.tableId),
  );
  const tableById = new Map(tables.map((table) => [table.id, table]));
  return reservations.map((reservation) =>
    toSummary(reservation, tableById.get(reservation.tableId)),
  );
}

export async function updateReservationStatus(
  restaurantId: string,
  reservationId: string,
  status: ReservationStatus,
): Promise<ReservationSummary> {
  const reservation = await reservationRepository.findById(reservationId);
  if (!reservation || reservation.restaurantId !== restaurantId) {
    throw new HttpError(404, 'Reservation not found', 'RESERVATION_NOT_FOUND');
  }

  const updated = await reservationRepository.update(reservation.id, { status });
  if (!updated) {
    throw new HttpError(404, 'Reservation not found', 'RESERVATION_NOT_FOUND');
  }

  if (['CANCELLED', 'NO_SHOW', 'COMPLETED'].includes(status)) {
    await tableSlotRepository.deleteByReservationId(restaurantId, reservation.id);
  }

  const table = (
    await tableRepository.findByIds(restaurantId, [updated.tableId])
  )[0];
  return toSummary(updated, table);
}

export async function reassignReservation(
  restaurantId: string,
  reservationId: string,
  tableId: string,
): Promise<ReservationSummary> {
  const reservation = await reservationRepository.findById(reservationId);
  if (!reservation || reservation.restaurantId !== restaurantId) {
    throw new HttpError(404, 'Reservation not found', 'RESERVATION_NOT_FOUND');
  }
  if (!['PENDING', 'CONFIRMED'].includes(reservation.status)) {
    throw new HttpError(
      409,
      'Only pending or confirmed reservations can be reassigned',
      'RESERVATION_LOCKED',
    );
  }
  if (String(reservation.tableId) === tableId) {
    const table = (
      await tableRepository.findByIds(restaurantId, [tableId])
    )[0];
    return toSummary(reservation, table);
  }

  const table = (
    await tableRepository.findByIds(restaurantId, [tableId])
  )[0];
  if (!table || !table.active) {
    throw new HttpError(404, 'Table not found', 'TABLE_NOT_FOUND');
  }
  if (table.capacity < reservation.partySize) {
    throw new HttpError(
      422,
      'Table capacity is too small for this party',
      'INVALID_TABLE',
    );
  }

  const restaurant = await resolveRestaurant(restaurantId);
  const slots = reservationSlots(restaurant, reservation.startTime);

  try {
    await tableSlotRepository.createMany(
      slots.map((slot) => ({
        restaurantId,
        tableId: table.id,
        date: reservation.date,
        slot,
        reservationId: reservation.id,
      })),
    );
  } catch (error) {
    await tableSlotRepository.deleteByReservationIdAndTable(
      restaurantId,
      reservation.id,
      table.id,
    );
    if (isDuplicateKey(error)) {
      throw new HttpError(409, 'Slot not available', 'SLOT_UNAVAILABLE');
    }
    throw error;
  }

  await tableSlotRepository.deleteByReservationIdAndTable(
    restaurantId,
    reservation.id,
    reservation.tableId,
  );
  const updated = await reservationRepository.update(reservation.id, {
    tableId: table.id,
  });
  if (!updated) {
    throw new HttpError(404, 'Reservation not found', 'RESERVATION_NOT_FOUND');
  }

  return toSummary(updated, table);
}
