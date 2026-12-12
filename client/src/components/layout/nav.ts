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

export interface NavItem {
  label: string
  to: string
  icon: LucideIcon
  end?: boolean
}

export const navItems: NavItem[] = [
  { label: 'Dashboard', to: '/', icon: LayoutDashboard, end: true },
  { label: 'Orders', to: '/orders', icon: ClipboardList },
  { label: 'Tables', to: '/tables', icon: LayoutGrid },
  { label: 'Reservations', to: '/reservations', icon: CalendarDays },
  { label: 'Kitchen', to: '/kitchen', icon: ChefHat },
  { label: 'Menu', to: '/menu', icon: UtensilsCrossed },
  { label: 'Billing', to: '/billing', icon: ReceiptText },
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
