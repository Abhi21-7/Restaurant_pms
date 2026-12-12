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
