export const USER_ROLES = ['ADMIN', 'WAITER', 'KITCHEN', 'CASHIER'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const ORDER_TYPES = ['DINE_IN', 'TAKEAWAY'] as const;
export type OrderType = (typeof ORDER_TYPES)[number];

export const ORDER_STATUSES = ['OPEN', 'BILLED', 'PAID'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_ITEM_STATUSES = [
  'NEW',
  'PREPARING',
  'READY',
  'SERVED',
  'CANCELLED',
] as const;
export type OrderItemStatus = (typeof ORDER_ITEM_STATUSES)[number];

export const RESERVATION_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'SEATED',
  'COMPLETED',
  'CANCELLED',
  'NO_SHOW',
] as const;
export type ReservationStatus = (typeof RESERVATION_STATUSES)[number];

export const PAYMENT_MODES = ['CASH', 'CARD', 'UPI'] as const;
export type PaymentMode = (typeof PAYMENT_MODES)[number];

export const COUNTER_KEYS = ['order', 'reservation', 'invoice', 'receipt'] as const;
export type CounterKey = (typeof COUNTER_KEYS)[number];
