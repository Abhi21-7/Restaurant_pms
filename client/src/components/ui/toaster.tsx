import { useSyncExternalStore } from 'react'
import { AlertCircle, Info, X } from 'lucide-react'
import {
  dismissToast,
  getToasts,
  subscribeToasts,
  type ToastVariant,
} from '@/lib/toast'
import { cn } from '@/lib/utils'

const tone: Record<ToastVariant, { icon: typeof Info; className: string }> = {
  error: {
    icon: AlertCircle,
    className: 'border-destructive/30 text-destructive',
  },
  info: {
    icon: Info,
    className: 'border-status-new/30 text-status-new',
  },
}

export function Toaster() {
  const toasts = useSyncExternalStore(subscribeToasts, getToasts, getToasts)

  if (toasts.length === 0) return null

  return (
    <div
      className="pointer-events-none fixed inset-x-4 top-4 z-[100] flex flex-col items-stretch gap-2 sm:inset-x-auto sm:right-4 sm:w-full sm:max-w-sm"
      aria-live="polite"
      aria-atomic="false"
    >
      {toasts.map((toast) => {
        const { icon: Icon, className } = tone[toast.variant]

        return (
          <div
            key={toast.id}
            role={toast.variant === 'error' ? 'alert' : 'status'}
            className={cn(
              'pointer-events-auto flex items-start gap-3 rounded-xl border bg-card px-3.5 py-3 text-sm',
              className,
            )}
          >
            <Icon className="mt-0.5 size-4 shrink-0" strokeWidth={1.5} />
            <p className="min-w-0 flex-1 leading-relaxed text-foreground">{toast.message}</p>
            <button
              type="button"
              className="-mr-1 -mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
            >
              <X className="size-3.5" strokeWidth={1.5} />
            </button>
          </div>
        )
      })}
    </div>
  )
}
