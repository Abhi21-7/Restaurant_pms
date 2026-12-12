import { apiFetch } from './api'
import type {
  AuthUser,
  Category,
  CurrentOrder,
  MenuItem,
  PublicMenu,
  RestaurantTable,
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
