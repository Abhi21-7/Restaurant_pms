import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { homePathForRole, useAuth } from '@/components/auth/AuthProvider'
import { buttonVariants } from '@/components/ui/button'

export function NotFound() {
  const { user } = useAuth()
  const destination = user ? homePathForRole(user.role) : '/login'
  const label =
    user?.role === 'WAITER'
      ? 'Back to orders'
      : user?.role === 'KITCHEN'
        ? 'Back to kitchen'
        : user?.role === 'CASHIER'
          ? 'Back to billing'
          : 'Back to dashboard'

  return (
    <div className="flex min-h-[55vh] flex-col items-center justify-center text-center">
      <p className="text-[11px] font-semibold tracking-[0.18em] text-gold uppercase">404</p>
      <h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight">Page not found</h1>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">
        The page you are looking for does not exist or has moved.
      </p>
      <Link to={destination} className={buttonVariants({ className: 'mt-6' })}>
        <ArrowLeft className="size-4" strokeWidth={1.5} />
        {label}
      </Link>
    </div>
  )
}
