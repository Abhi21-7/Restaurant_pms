export type ToastVariant = 'error' | 'info'

export interface ToastItem {
  id: number
  message: string
  variant: ToastVariant
}

type Listener = (toasts: ToastItem[]) => void

const listeners = new Set<Listener>()
let toasts: ToastItem[] = []
let nextId = 1

function emit() {
  for (const listener of listeners) {
    listener(toasts)
  }
}

export function dismissToast(id: number) {
  toasts = toasts.filter((toast) => toast.id !== id)
  emit()
}

export function notify(message: string, variant: ToastVariant = 'info') {
  const id = nextId++
  toasts = [...toasts.slice(-3), { id, message, variant }]
  emit()
  window.setTimeout(() => dismissToast(id), 4500)
  return id
}

export function notifyError(message: string) {
  return notify(message, 'error')
}

export function subscribeToasts(listener: Listener) {
  listeners.add(listener)
  listener(toasts)
  return () => {
    listeners.delete(listener)
  }
}

export function getToasts() {
  return toasts
}
