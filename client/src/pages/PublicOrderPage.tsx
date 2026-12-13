import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import {
  ArrowLeft,
  ArrowRight,
  ChefHat,
  Loader2,
  Minus,
  Plus,
  ReceiptText,
  RefreshCw,
} from 'lucide-react'
import { useParams } from 'react-router-dom'
import { VegMark } from '@/components/VegMark'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { formatMoney } from '@/lib/format'
import {
  getPublicMenu,
  getPublicOrder,
  placePublicOrder,
  type PlacedOrder,
  type PublicOrderPayload,
} from '@/lib/restaurant'
import type { OrderItemStatus, PublicMenuItem } from '@/lib/types'

interface CartLine {
  quantity: number
  notes: string
}

const statusStyles: Record<OrderItemStatus, string> = {
  NEW: 'border-status-new/30 bg-status-new/10 text-status-new',
  PREPARING: 'border-status-preparing/30 bg-status-preparing/10 text-status-preparing',
  READY: 'border-status-ready/30 bg-status-ready/10 text-status-ready',
  SERVED: 'border-status-served/30 bg-status-served/10 text-status-served',
  CANCELLED: 'border-status-cancelled/30 bg-status-cancelled/10 text-status-cancelled',
}

function PublicShellSkeleton() {
  return (
    <div className="mx-auto min-h-svh w-full max-w-2xl px-4 py-6">
      <Skeleton className="h-6 w-40" />
      <Skeleton className="mt-2 h-9 w-52" />
      <div className="mt-6 flex gap-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-8 w-24 rounded-full" />
        ))}
      </div>
      <div className="mt-6 space-y-3">
        {Array.from({ length: 5 }).map((_, index) => (
          <Skeleton key={index} className="h-24 w-full" />
        ))}
      </div>
    </div>
  )
}

export function PublicOrderPage() {
  const { token } = useParams<{ token: string }>()
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [vegOnly, setVegOnly] = useState(false)
  const [cart, setCart] = useState<Record<string, CartLine>>({})
  const [cartOpen, setCartOpen] = useState(false)
  const [customerName, setCustomerName] = useState('')
  const [ordering, setOrdering] = useState(false)
  const [placedOrder, setPlacedOrder] = useState<PlacedOrder | null>(null)

  const menuQuery = useQuery({
    queryKey: ['public-menu', token],
    queryFn: () => getPublicMenu(token!),
    enabled: Boolean(token),
  })

  const orderQuery = useQuery({
    queryKey: ['public-order', token],
    queryFn: () => getPublicOrder(token!),
    enabled: Boolean(token),
    refetchInterval: 5000,
  })

  const placeMutation = useMutation({
    mutationFn: (payload: PublicOrderPayload) => placePublicOrder(token!, payload),
    onSuccess: (result) => {
      setPlacedOrder(result)
      setCart({})
      setCartOpen(false)
      setCustomerName('')
      setOrdering(false)
      void orderQuery.refetch()
    },
  })

  const menu = menuQuery.data
  const activeOrder = orderQuery.data ?? placedOrder
  const showStatus = Boolean(activeOrder) && !ordering

  const allItems = menu?.categories.flatMap((category) => category.items) ?? []
  const itemById = new Map(allItems.map((item) => [item.id, item]))
  const cartLines = Object.entries(cart)
    .map(([id, line]) => ({ item: itemById.get(id), ...line }))
    .filter((line): line is CartLine & { item: PublicMenuItem } => Boolean(line.item))
  const cartCount = cartLines.reduce((total, line) => total + line.quantity, 0)
  const subtotal = cartLines.reduce(
    (total, line) => total + line.item.pricePaise * line.quantity,
    0,
  )

  function addItem(item: PublicMenuItem) {
    setCart((current) => ({
      ...current,
      [item.id]: {
        quantity: Math.min(10, (current[item.id]?.quantity ?? 0) + 1),
        notes: current[item.id]?.notes ?? '',
      },
    }))
  }

  function decrementItem(id: string) {
    setCart((current) => {
      const existing = current[id]
      if (!existing) return current

      if (existing.quantity <= 1) {
        const next = { ...current }
        delete next[id]
        return next
      }

      return {
        ...current,
        [id]: { ...existing, quantity: existing.quantity - 1 },
      }
    })
  }

  function setNotes(id: string, notes: string) {
    setCart((current) =>
      current[id] ? { ...current, [id]: { ...current[id], notes } } : current,
    )
  }

  function handleSendOrder() {
    if (cartLines.length === 0) return

    placeMutation.mutate({
      customerName: customerName.trim() || undefined,
      items: cartLines.map((line) => ({
        menuItemId: line.item.id,
        quantity: line.quantity,
        notes: line.notes.trim() || undefined,
      })),
    })
  }

  if (!token) {
    return (
      <div className="flex min-h-svh items-center justify-center px-6 text-center">
        <p className="text-sm text-muted-foreground">This table link is not valid.</p>
      </div>
    )
  }

  if (menuQuery.isLoading) {
    return <PublicShellSkeleton />
  }

  if (menuQuery.isError || !menu) {
    const message =
      menuQuery.error instanceof Error ? menuQuery.error.message : 'Unable to load this menu'
    return (
      <div className="flex min-h-svh flex-col items-center justify-center px-6 text-center">
        <div className="flex size-12 items-center justify-center rounded-full bg-muted">
          <ReceiptText className="size-5 text-muted-foreground" strokeWidth={1.5} />
        </div>
        <h1 className="mt-4 font-heading text-2xl">Menu unavailable</h1>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">{message}</p>
        <Button className="mt-5" variant="outline" onClick={() => void menuQuery.refetch()}>
          <RefreshCw className="size-4" strokeWidth={1.5} />
          Try again
        </Button>
      </div>
    )
  }

  const categories = menu.categories
    .map((category) => ({
      ...category,
      items: category.items.filter((item) => !vegOnly || item.isVeg),
    }))
    .filter(
      (category) =>
        category.items.length > 0 &&
        (selectedCategory === 'all' || category.id === selectedCategory),
    )

  const orderTotal =
    activeOrder?.items.reduce(
      (total, item) => total + item.pricePaiseSnapshot * item.quantity,
      0,
    ) ?? 0

  return (
    <div className="min-h-svh bg-background">
      <header className="sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-2xl items-center gap-3 px-4 pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[10px] font-semibold tracking-[0.18em] text-gold uppercase">
              {menu.restaurant.name}
            </p>
            <p className="truncate font-heading text-xl leading-tight">
              Table {menu.table.number}
              <span className="ml-2 font-sans text-xs font-normal text-muted-foreground">
                {menu.table.section}
              </span>
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5">
            <Label htmlFor="veg-only" className="text-xs">
              Veg
            </Label>
            <Switch
              id="veg-only"
              size="sm"
              checked={vegOnly}
              onCheckedChange={setVegOnly}
            />
          </div>
        </div>
      </header>

      {showStatus ? (
        <main className="mx-auto w-full max-w-2xl px-4 py-5">
          <div className="rounded-xl border border-border bg-card p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-semibold tracking-[0.18em] text-gold uppercase">
                  Order placed
                </p>
                <h1 className="mt-1 font-heading text-2xl font-semibold tracking-tight">
                  {activeOrder?.orderNo}
                </h1>
              </div>
              <Badge variant="secondary">{activeOrder?.status}</Badge>
            </div>
            <p className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
              <span className="size-1.5 animate-pulse rounded-full bg-status-ready" />
              Kitchen updates every 5 seconds
            </p>
          </div>

          <div className="mt-4 overflow-hidden rounded-xl border border-border bg-card">
            {activeOrder?.items.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-3 border-b border-border px-4 py-3 last:border-b-0"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium">
                    <span className="mr-1.5 text-muted-foreground">{item.quantity}×</span>
                    {item.nameSnapshot}
                  </p>
                  {item.notes ? (
                    <p className="mt-0.5 text-xs text-muted-foreground">{item.notes}</p>
                  ) : null}
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Round {item.round} · {formatMoney(item.pricePaiseSnapshot * item.quantity)}
                  </p>
                </div>
                <Badge
                  variant="outline"
                  className={statusStyles[item.status]}
                >
                  {item.status}
                </Badge>
              </div>
            ))}
          </div>

          <div className="mt-4 flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3">
            <span className="text-sm text-muted-foreground">Order total</span>
            <span className="font-heading text-lg font-semibold">{formatMoney(orderTotal)}</span>
          </div>

          <div className="mt-4 flex flex-col gap-2">
            <Button
              size="lg"
              variant="outline"
              onClick={() => {
                setOrdering(true)
                setPlacedOrder(null)
              }}
            >
              <ArrowLeft className="size-4" strokeWidth={1.5} />
              Add more items
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              Ask a waiter for the bill when you are ready.
            </p>
          </div>
        </main>
      ) : (
        <main className="mx-auto w-full max-w-2xl px-4 py-5 pb-32">
          {orderQuery.isError ? (
            <div className="mb-4 flex flex-col gap-2 rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive sm:flex-row sm:items-center sm:justify-between">
              <span>Could not check your open order.</span>
              <Button
                size="sm"
                variant="outline"
                onClick={() => void orderQuery.refetch()}
              >
                <RefreshCw className="size-3.5" strokeWidth={1.5} />
                Retry
              </Button>
            </div>
          ) : null}

          {activeOrder ? (
            <button
              type="button"
              onClick={() => setOrdering(false)}
              className="mb-4 flex w-full items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 text-left"
            >
              <span className="flex items-center gap-2 text-sm">
                <ChefHat className="size-4 text-status-preparing" strokeWidth={1.5} />
                View your open order
              </span>
              <span className="flex items-center gap-1 text-sm font-medium text-primary">
                {activeOrder.orderNo}
                <ArrowRight className="size-3.5" strokeWidth={1.5} />
              </span>
            </button>
          ) : null}

          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
                selectedCategory === 'all'
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-card text-muted-foreground hover:text-foreground'
              }`}
            >
              All
            </button>
            {menu.categories.map((category) => (
              <button
                key={category.id}
                type="button"
                onClick={() => setSelectedCategory(category.id)}
                className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
                  selectedCategory === category.id
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-card text-muted-foreground hover:text-foreground'
                }`}
              >
                {category.name}
              </button>
            ))}
          </div>

          {categories.length === 0 ? (
            <div className="mt-10 rounded-xl border border-dashed border-border bg-card/60 px-6 py-12 text-center">
              <p className="font-heading text-lg">
                {vegOnly || selectedCategory !== 'all'
                  ? 'Nothing matches that filter'
                  : 'Menu is being updated'}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {vegOnly || selectedCategory !== 'all'
                  ? 'Turn off the veg filter or choose another category.'
                  : 'Please ask a waiter for today’s specials.'}
              </p>
            </div>
          ) : (
            <div className="mt-5 space-y-6">
              {categories.map((category) => (
                <section key={category.id}>
                  <h2 className="mb-2 px-1 font-heading text-lg font-semibold">
                    {category.name}
                  </h2>
                  <div className="overflow-hidden rounded-xl border border-border bg-card">
                    {category.items.map((item) => {
                      const quantity = cart[item.id]?.quantity ?? 0

                      return (
                        <div
                          key={item.id}
                          className="flex items-start justify-between gap-3 border-b border-border px-4 py-3.5 last:border-b-0"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <VegMark isVeg={item.isVeg} />
                              <p className="truncate text-sm font-medium">{item.name}</p>
                            </div>
                            {item.description ? (
                              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                                {item.description}
                              </p>
                            ) : null}
                            <p className="mt-1.5 text-sm font-medium">
                              {formatMoney(item.pricePaise)}
                              <span className="ml-2 text-[11px] font-normal text-muted-foreground">
                                {item.prepTimeMin} min
                              </span>
                            </p>
                          </div>

                          {quantity === 0 ? (
                            <Button
                              variant="outline"
                              size="sm"
                              className="mt-1 shrink-0"
                              onClick={() => addItem(item)}
                            >
                              <Plus className="size-3.5" strokeWidth={1.5} />
                              Add
                            </Button>
                          ) : (
                            <div className="mt-1 flex shrink-0 items-center gap-1">
                              <Button
                                variant="outline"
                                size="icon-sm"
                                onClick={() => decrementItem(item.id)}
                                aria-label={`Remove one ${item.name}`}
                              >
                                <Minus className="size-3.5" strokeWidth={1.5} />
                              </Button>
                              <span className="w-6 text-center text-sm font-medium">
                                {quantity}
                              </span>
                              <Button
                                variant="outline"
                                size="icon-sm"
                                onClick={() => addItem(item)}
                                aria-label={`Add one ${item.name}`}
                              >
                                <Plus className="size-3.5" strokeWidth={1.5} />
                              </Button>
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}
        </main>
      )}

      {!showStatus && cartCount > 0 ? (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 p-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] backdrop-blur">
          <div className="mx-auto flex w-full max-w-2xl items-center justify-between gap-3">
            <div>
              <p className="text-xs text-muted-foreground">
                {cartCount} item{cartCount === 1 ? '' : 's'}
              </p>
              <p className="font-heading text-lg font-semibold">{formatMoney(subtotal)}</p>
            </div>
            <Button size="lg" onClick={() => setCartOpen(true)}>
              Review order
              <ArrowRight className="size-4" strokeWidth={1.5} />
            </Button>
          </div>
        </div>
      ) : null}

      <Dialog open={cartOpen} onOpenChange={setCartOpen}>
        <DialogContent className="top-auto bottom-0 max-h-[90svh] max-w-none translate-y-0 rounded-b-none rounded-t-2xl pb-[calc(env(safe-area-inset-bottom)+1rem)] sm:top-1/2 sm:bottom-auto sm:max-w-md sm:-translate-y-1/2 sm:rounded-xl">
          <DialogHeader>
            <DialogTitle>Review order</DialogTitle>
            <DialogDescription>
              Table {menu.table.number} · sent straight to the kitchen.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="guest-name">Your name (optional)</Label>
              <Input
                id="guest-name"
                value={customerName}
                onChange={(event) => setCustomerName(event.target.value)}
                placeholder="Guest name"
                autoComplete="name"
                maxLength={80}
              />
            </div>

            <div className="space-y-2">
              {cartLines.map((line) => (
                <div key={line.item.id} className="rounded-lg border border-border p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{line.item.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatMoney(line.item.pricePaise)} each
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        variant="outline"
                        size="icon-xs"
                        onClick={() => decrementItem(line.item.id)}
                        aria-label={`Remove one ${line.item.name}`}
                      >
                        <Minus className="size-3" strokeWidth={1.5} />
                      </Button>
                      <span className="w-5 text-center text-sm">{line.quantity}</span>
                      <Button
                        variant="outline"
                        size="icon-xs"
                        onClick={() => addItem(line.item)}
                        aria-label={`Add one ${line.item.name}`}
                      >
                        <Plus className="size-3" strokeWidth={1.5} />
                      </Button>
                    </div>
                  </div>
                  <Textarea
                    value={line.notes}
                    onChange={(event) => setNotes(line.item.id, event.target.value)}
                    placeholder="Notes for the kitchen (optional)"
                    rows={1}
                    maxLength={200}
                    className="mt-2 min-h-8 text-xs"
                  />
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between border-t border-border pt-3">
              <span className="text-sm text-muted-foreground">Subtotal</span>
              <span className="font-heading text-lg font-semibold">{formatMoney(subtotal)}</span>
            </div>

            {placeMutation.isError ? (
              <p className="rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                {placeMutation.error instanceof Error
                  ? placeMutation.error.message
                  : 'Unable to send order'}
              </p>
            ) : null}

            <Button
              size="lg"
              className="w-full"
              disabled={placeMutation.isPending || cartLines.length === 0}
              onClick={handleSendOrder}
            >
              {placeMutation.isPending ? (
                <Loader2 className="size-4 animate-spin" strokeWidth={1.5} />
              ) : null}
              {placeMutation.isPending ? 'Sending' : 'Send order'}
            </Button>
            <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
              Quantities are limited to 10 per dish. The kitchen confirms prices from the menu.
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
