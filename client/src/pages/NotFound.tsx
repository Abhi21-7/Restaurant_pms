import { Link } from 'react-router-dom'
import { buttonVariants } from '@/components/ui/button'

export function NotFound() {
  return (
    <div className="flex min-h-[55vh] flex-col items-center justify-center text-center">
      <p className="text-[11px] font-semibold tracking-[0.18em] text-gold uppercase">404</p>
      <h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight">Page not found</h1>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">
        The page you are looking for does not exist or has not been built yet.
      </p>
      <Link to="/" className={buttonVariants({ className: 'mt-6' })}>
        Back to dashboard
      </Link>
    </div>
  )
}
