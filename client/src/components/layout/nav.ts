import {
  CalendarDays,
  ChefHat,
  ClipboardList,
  LayoutDashboard,
  LayoutGrid,
  ReceiptText,
  UtensilsCrossed,
  type LucideIcon,
} from 'lucide-react'
import type { UserRole } from '@/lib/types'

export interface NavItem {
  label: string
  to: string
  icon: LucideIcon
  end?: boolean
  roles: UserRole[]
}

export const navItems: NavItem[] = [
  {
    label: 'Dashboard',
    to: '/',
    icon: LayoutDashboard,
    end: true,
    roles: ['ADMIN', 'WAITER'],
  },
  {
    label: 'Orders',
    to: '/orders',
    icon: ClipboardList,
    roles: ['ADMIN', 'WAITER'],
  },
  {
    label: 'Tables',
    to: '/tables',
    icon: LayoutGrid,
    roles: ['ADMIN', 'WAITER'],
  },
  {
    label: 'Reservations',
    to: '/reservations',
    icon: CalendarDays,
    roles: ['ADMIN', 'WAITER'],
  },
  {
    label: 'Kitchen',
    to: '/kitchen',
    icon: ChefHat,
    roles: ['ADMIN', 'KITCHEN'],
  },
  {
    label: 'Menu',
    to: '/menu',
    icon: UtensilsCrossed,
    roles: ['ADMIN'],
  },
  {
    label: 'Billing',
    to: '/billing',
    icon: ReceiptText,
    roles: ['ADMIN', 'CASHIER'],
  },
]

export function pageTitle(pathname: string): string {
  const match = [...navItems]
    .sort((a, b) => b.to.length - a.to.length)
    .find((item) =>
      item.to === '/'
        ? pathname === '/'
        : pathname === item.to || pathname.startsWith(`${item.to}/`),
    )

  return match?.label ?? 'Restaurant PMS'
}
