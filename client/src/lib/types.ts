export type UserRole = 'ADMIN' | 'WAITER' | 'KITCHEN' | 'CASHIER'

export interface AuthUser {
  id: string
  restaurantId: string
  name: string
  email: string
  role: UserRole
  active: boolean
  createdAt: string
  updatedAt: string
}

export interface Category {
  id: string
  restaurantId: string
  name: string
  description?: string
  sortOrder: number
  active: boolean
  createdAt: string
  updatedAt: string
}

export interface MenuItem {
  id: string
  restaurantId: string
  categoryId: string
  name: string
  description?: string
  pricePaise: number
  isVeg: boolean
  available: boolean
  prepTimeMin: number
  imageUrl?: string
  createdAt: string
  updatedAt: string
}

export interface RestaurantTable {
  id: string
  restaurantId: string
  number: number
  capacity: number
  section: string
  active: boolean
  qrToken: string
  createdAt: string
  updatedAt: string
}

export type OrderItemStatus = 'NEW' | 'PREPARING' | 'READY' | 'SERVED' | 'CANCELLED'

export interface PublicMenuItem {
  id: string
  name: string
  description?: string
  pricePaise: number
  isVeg: boolean
  prepTimeMin: number
  imageUrl?: string
}

export interface PublicMenuCategory {
  id: string
  name: string
  items: PublicMenuItem[]
}

export interface PublicMenu {
  restaurant: {
    name: string
    openTime: string
    closeTime: string
  }
  table: {
    id: string
    number: number
    section: string
    capacity: number
  }
  categories: PublicMenuCategory[]
}

export interface OrderItem {
  id: string
  restaurantId: string
  orderId: string
  menuItemId: string
  nameSnapshot: string
  pricePaiseSnapshot: number
  quantity: number
  notes?: string
  round: number
  status: OrderItemStatus
  createdAt: string
  updatedAt: string
}

export interface CurrentOrder {
  orderNo: string
  status: string
  createdAt: string
  items: OrderItem[]
}

export type OrderStatus = 'OPEN' | 'BILLED' | 'PAID'
export type OrderType = 'DINE_IN' | 'TAKEAWAY'
export type PaymentMode = 'CASH' | 'CARD' | 'UPI'
export type ReservationStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'SEATED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'NO_SHOW'

export interface OrderTotals {
  subtotalPaise: number
  itemCount: number
}

export interface OrderTableRef {
  id: string
  number: number
  section: string
  capacity?: number
}

export interface OrderSummary {
  id: string
  orderNo: string
  type: OrderType
  status: OrderStatus
  tableId?: string
  table?: OrderTableRef
  customerName?: string
  phone?: string
  createdAt: string
  totals: OrderTotals
}

export interface OrderDetail extends OrderSummary {
  notes?: string
  items: OrderItem[]
}

export interface TableOverview {
  id: string
  number: number
  capacity: number
  section: string
  active: boolean
  qrToken: string
  status: 'FREE' | 'RESERVED' | 'OCCUPIED'
  openOrder: {
    id: string
    orderNo: string
    totalPaise: number
    itemCount: number
    createdAt: string
  } | null
  reservation: {
    id: string
    reservationNo: string
    customerName: string
    startTime: string
    endTime: string
    partySize: number
    status: string
  } | null
}

export interface KitchenGroup {
  orderId: string
  orderNo: string
  type: OrderType
  customerName?: string
  phone?: string
  createdAt: string
  table?: OrderTableRef
  items: OrderItem[]
}

export interface BillSummary {
  id: string
  invoiceNo: string
  orderId: string
  orderNo: string
  type: OrderType
  tableNo?: number
  customerName?: string
  phone?: string
  subtotalPaise: number
  discountPaise: number
  servicePaise: number
  taxPaise: number
  totalPaise: number
  paidPaise: number
  duePaise: number
  paymentStatus: 'UNPAID' | 'PARTIAL' | 'PAID'
  issuedOn: string
  createdAt: string
}

export interface Payment {
  id: string
  billId: string
  amountPaise: number
  mode: PaymentMode
  paidAt: string
  receiptNo: string
}

export interface BillDetail extends BillSummary {
  items: OrderItem[]
  payments: Payment[]
  order: {
    id: string
    orderNo: string
    status: OrderStatus
    notes?: string
    createdAt: string
  }
  table?: OrderTableRef
}

export interface BillListResult {
  items: BillSummary[]
  page: number
  pageSize: number
  total: number
}

export interface ReservationSummary {
  id: string
  reservationNo: string
  tableId: string
  tableNo: number
  section: string
  customerName: string
  phone: string
  date: string
  startTime: string
  endTime: string
  partySize: number
  status: ReservationStatus
  notes?: string
  createdAt: string
}

export interface AvailabilitySlot {
  time: string
  available: boolean
}

export interface AvailabilityResult {
  date: string
  partySize: number
  durationMinutes: number
  slots: AvailabilitySlot[]
}

export interface DashboardData {
  today: string
  stats: {
    todaySalesPaise: number
    todayBillCount: number
    monthSalesPaise: number
    openOrders: number
    kitchenPending: number
    occupiedTables: number
    totalTables: number
    todayReservations: number
    averageBillPaise: number
  }
  sales: { date: string; salesPaise: number }[]
  paymentModes: { mode: string; amountPaise: number }[]
  topItems: { name: string; quantity: number; revenuePaise: number }[]
  recentOrders: OrderSummary[]
}
