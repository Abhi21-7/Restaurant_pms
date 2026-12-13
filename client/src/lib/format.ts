import { isValid, parseISO } from 'date-fns'

const IST = 'Asia/Kolkata'

export function formatMoney(paise: number): string {
  const rupees = paise / 100
  return `Rs. ${new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: Number.isInteger(rupees) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(rupees)}`
}

function toDate(value: string | Date): Date {
  return typeof value === 'string' ? parseISO(value) : value
}

export function formatDate(value: string | Date, style: 'short' | 'long' = 'short'): string {
  const date = toDate(value)
  if (!isValid(date)) return '—'

  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: IST,
    ...(style === 'long' ? { weekday: 'long' as const } : {}),
  }).format(date)
}

export function formatDay(value: string | Date): string {
  const date = toDate(value)
  if (!isValid(date)) return '—'

  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    timeZone: IST,
  }).format(date)
}

export function formatTime(value: string | Date): string {
  const date = toDate(value)
  if (!isValid(date)) return '—'

  return new Intl.DateTimeFormat('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: IST,
  }).format(date)
}

export function formatDateTime(value: string | Date): string {
  const date = toDate(value)
  if (!isValid(date)) return '—'

  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: IST,
  }).format(date)
}

export function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')
}

export function roleLabel(role: string): string {
  switch (role) {
    case 'ADMIN':
      return 'Administrator'
    case 'WAITER':
      return 'Waiter'
    case 'KITCHEN':
      return 'Kitchen'
    case 'CASHIER':
      return 'Cashier'
    default:
      return role
  }
}
