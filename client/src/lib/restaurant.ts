import { apiFetch } from './api'
import type {
  AuthUser,
  AvailabilityResult,
  BillDetail,
  BillListResult,
  Category,
  CurrentOrder,
  DashboardData,
  KitchenGroup,
  MenuItem,
  OrderDetail,
  OrderItem,
  OrderStatus,
  OrderSummary,
  OrderType,
  PaymentMode,
  PublicMenu,
  ReservationSummary,
  RestaurantTable,
  TableOverview,
} from './types'

export interface CategoryInput {
  name: string
  description?: string
  sortOrder?: number
  active?: boolean
}

export interface MenuItemInput {
  categoryId: string
  name: string
  description?: string
  pricePaise: number
  isVeg: boolean
  available: boolean
  prepTimeMin: number
  imageUrl?: string
}

export interface TableInput {
  number: number
  capacity: number
  section: string
  active?: boolean
}

export interface PublicOrderPayload {
  customerName?: string
  items: { menuItemId: string; quantity: number; notes?: string }[]
}

export interface PlacedOrder {
  orderNo: string
  status: string
  round: number
  items: CurrentOrder['items']
}

export function getMe(): Promise<AuthUser> {
  return apiFetch<AuthUser>('/api/auth/me')
}

export function login(email: string, password: string): Promise<{ user: AuthUser }> {
  return apiFetch<{ user: AuthUser }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
}

export function logout(): Promise<{ success: boolean }> {
  return apiFetch<{ success: boolean }>('/api/auth/logout', { method: 'POST' })
}

export function getCategories(): Promise<Category[]> {
  return apiFetch<Category[]>('/api/categories')
}

export function createCategory(input: CategoryInput): Promise<Category> {
  return apiFetch<Category>('/api/categories', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export function updateCategory(id: string, input: Partial<CategoryInput>): Promise<Category> {
  return apiFetch<Category>(`/api/categories/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}

export function getMenuItems(params: {
  categoryId?: string
  search?: string
  available?: boolean
} = {}): Promise<MenuItem[]> {
  const query = new URLSearchParams()
  if (params.categoryId) query.set('categoryId', params.categoryId)
  if (params.search) query.set('search', params.search)
  if (params.available !== undefined) query.set('available', String(params.available))

  const suffix = query.toString()
  return apiFetch<MenuItem[]>(`/api/menu-items${suffix ? `?${suffix}` : ''}`)
}

export function createMenuItem(input: MenuItemInput): Promise<MenuItem> {
  return apiFetch<MenuItem>('/api/menu-items', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export function updateMenuItem(id: string, input: Partial<MenuItemInput>): Promise<MenuItem> {
  return apiFetch<MenuItem>(`/api/menu-items/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}

export function getTables(): Promise<RestaurantTable[]> {
  return apiFetch<RestaurantTable[]>('/api/tables')
}

export function createTable(input: TableInput): Promise<RestaurantTable> {
  return apiFetch<RestaurantTable>('/api/tables', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export function updateTable(id: string, input: Partial<TableInput>): Promise<RestaurantTable> {
  return apiFetch<RestaurantTable>(`/api/tables/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}

export function getPublicMenu(token: string): Promise<PublicMenu> {
  return apiFetch<PublicMenu>(`/api/public/table/${token}`)
}

export function getPublicOrder(token: string): Promise<CurrentOrder | null> {
  return apiFetch<CurrentOrder | null>(`/api/public/table/${token}/order`)
}

export function placePublicOrder(token: string, input: PublicOrderPayload): Promise<PlacedOrder> {
  return apiFetch<PlacedOrder>(`/api/public/table/${token}/orders`, {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export interface OrderLineInput {
  menuItemId: string
  quantity: number
  notes?: string
}

export type CreateOrderPayload =
  | {
      type: 'DINE_IN'
      tableId: string
      customerName?: string
      phone?: string
      notes?: string
      items?: OrderLineInput[]
    }
  | {
      type: 'TAKEAWAY'
      customerName: string
      phone: string
      notes?: string
      items?: OrderLineInput[]
    }

export interface StaffReservationInput {
  date: string
  startTime: string
  partySize: number
  name: string
  phone: string
  notes?: string
  tableId?: string
}

export interface PublicReservationInput {
  date: string
  startTime: string
  partySize: number
  name: string
  phone: string
  notes?: string
}

export function getTableOverview(): Promise<TableOverview[]> {
  return apiFetch<TableOverview[]>('/api/tables/overview')
}

export function getOrders(params: { status?: OrderStatus; type?: OrderType } = {}): Promise<
  OrderSummary[]
> {
  const query = new URLSearchParams()
  if (params.status) query.set('status', params.status)
  if (params.type) query.set('type', params.type)
  const suffix = query.toString()
  return apiFetch<OrderSummary[]>(`/api/orders${suffix ? `?${suffix}` : ''}`)
}

export function getOrder(id: string): Promise<OrderDetail> {
  return apiFetch<OrderDetail>(`/api/orders/${id}`)
}

export function createOrder(input: CreateOrderPayload): Promise<OrderDetail> {
  return apiFetch<OrderDetail>('/api/orders', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export function addOrderItems(
  orderId: string,
  items: OrderLineInput[],
): Promise<OrderDetail> {
  return apiFetch<OrderDetail>(`/api/orders/${orderId}/items`, {
    method: 'POST',
    body: JSON.stringify({ items }),
  })
}

export function updateOrderItem(
  itemId: string,
  input: { notes?: string; status?: 'CANCELLED' },
): Promise<OrderItem> {
  return apiFetch<OrderItem>(`/api/order-items/${itemId}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}

export function updateOrderItemStatus(
  itemId: string,
  status: 'PREPARING' | 'READY' | 'SERVED',
): Promise<OrderItem> {
  return apiFetch<OrderItem>(`/api/order-items/${itemId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })
}

export function getKitchenItems(): Promise<KitchenGroup[]> {
  return apiFetch<KitchenGroup[]>('/api/kitchen/items')
}

export function getBills(params: { date?: string; page?: number; pageSize?: number } = {}): Promise<
  BillListResult
> {
  const query = new URLSearchParams()
  if (params.date) query.set('date', params.date)
  if (params.page) query.set('page', String(params.page))
  if (params.pageSize) query.set('pageSize', String(params.pageSize))
  const suffix = query.toString()
  return apiFetch<BillListResult>(`/api/bills${suffix ? `?${suffix}` : ''}`)
}

export function getBill(id: string): Promise<BillDetail> {
  return apiFetch<BillDetail>(`/api/bills/${id}`)
}

export function getBillByOrder(orderId: string): Promise<BillDetail> {
  return apiFetch<BillDetail>(`/api/bills/by-order/${orderId}`)
}

export function createBill(
  orderId: string,
  discountPaise = 0,
): Promise<BillDetail> {
  return apiFetch<BillDetail>(`/api/orders/${orderId}/bill`, {
    method: 'POST',
    body: JSON.stringify({ discountPaise }),
  })
}

export function addPayment(
  billId: string,
  input: { amountPaise: number; mode: PaymentMode },
): Promise<BillDetail> {
  return apiFetch<BillDetail>(`/api/bills/${billId}/payments`, {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export function getReservations(date?: string): Promise<ReservationSummary[]> {
  const suffix = date ? `?date=${encodeURIComponent(date)}` : ''
  return apiFetch<ReservationSummary[]>(`/api/reservations${suffix}`)
}

export function createStaffReservation(
  input: StaffReservationInput,
): Promise<ReservationSummary> {
  return apiFetch<ReservationSummary>('/api/reservations', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export function updateReservationStatus(
  id: string,
  status: 'SEATED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW',
): Promise<ReservationSummary> {
  return apiFetch<ReservationSummary>(`/api/reservations/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })
}

export function reassignReservation(
  id: string,
  tableId: string,
): Promise<ReservationSummary> {
  return apiFetch<ReservationSummary>(`/api/reservations/${id}/table`, {
    method: 'PATCH',
    body: JSON.stringify({ tableId }),
  })
}

export function getAvailability(date: string, partySize: number): Promise<AvailabilityResult> {
  const query = new URLSearchParams({
    date,
    partySize: String(partySize),
  })
  return apiFetch<AvailabilityResult>(`/api/public/availability?${query.toString()}`)
}

export function createPublicReservation(
  input: PublicReservationInput,
): Promise<ReservationSummary> {
  return apiFetch<ReservationSummary>('/api/public/reservations', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export function getDashboard(): Promise<DashboardData> {
  return apiFetch<DashboardData>('/api/dashboard')
}
