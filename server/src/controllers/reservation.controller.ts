import type { RequestHandler } from 'express';
import {
  createStaffReservation,
  listReservations,
  reassignReservation,
  updateReservationStatus,
} from '../services/reservation.service';
import { ok } from '../utils/apiResponse';
import { idParamsSchema } from '../validators/common';
import {
  reassignReservationSchema,
  reservationListQuerySchema,
  reservationStatusSchema,
  staffReservationSchema,
} from '../validators/reservation.schema';

export const list: RequestHandler = async (req, res) => {
  const query = reservationListQuerySchema.parse(req.query);
  const reservations = await listReservations(req.user!.restaurantId, query);
  return ok(res, reservations);
};

export const create: RequestHandler = async (req, res) => {
  const input = staffReservationSchema.parse(req.body);
  const reservation = await createStaffReservation(
    req.user!.restaurantId,
    input,
  );
  return ok(res, reservation, 201);
};

export const updateStatus: RequestHandler = async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  const { status } = reservationStatusSchema.parse(req.body);
  const reservation = await updateReservationStatus(
    req.user!.restaurantId,
    id,
    status,
  );
  return ok(res, reservation);
};

export const reassign: RequestHandler = async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  const { tableId } = reassignReservationSchema.parse(req.body);
  const reservation = await reassignReservation(
    req.user!.restaurantId,
    id,
    tableId,
  );
  return ok(res, reservation);
};
