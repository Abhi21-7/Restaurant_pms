export function formatMoney(paise: number): string {
  const rupees = paise / 100
  return `Rs. ${new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: Number.isInteger(rupees) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(rupees)}`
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
