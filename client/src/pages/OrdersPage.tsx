import { useMemo, useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ChefHat,
  ClipboardList,
  Minus,
  Plus,
  Receipt,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/components/auth/AuthProvider'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import {
  addOrderItems,
  createBill,
  createOrder,
  getCategories,
  getMenuItems,
  getOrder,
  getOrders,
  getTableOverview,
  updateOrderItem,
  type OrderLineInput,
} from '@/lib/restaurant'
import { formatMoney, formatTime } from '@/lib/format'
import type {
  MenuItem,
  OrderDetail,
  OrderItem,
  OrderSummary,
  TableOverview,
} from '@/lib/types'
import { cn } from '@/lib/utils'

type ComposerMode = 'dine-in' | 'takeaway' | 'add'

interface OrderComposerProps {
  mode: ComposerMode
  table?: TableOverview
  order?: OrderDetail
  onClose: () => void
  onDone: () => void
}

function OrderComposer({ mode, table, order, onClose, onDone }: OrderComposerProps) {
  const queryClient = useQueryClient()
  const [cart, setCart] = useState<Record<string, number>>({})
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState<string>('all')
  const [customerName, setCustomerName] = useState('')
  const [phone, setPhone] = useState('')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState<string | null>(null)

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: getCategories,
  })
  const itemsQuery = useQuery({
    queryKey: ['menu-items', 'available'],
    queryFn: () => getMenuItems({ available: true }),
  })

  const categories = categoriesQuery.data ?? []
  const items = itemsQuery.data ?? []
  const menuById = new Map(items.map((item) => [item.id, item]))

  const visibleItems = items.filter((item) => {
    if (categoryId !== 'all' && item.categoryId !== categoryId) return false
    if (search.trim() && !item.name.toLowerCase().includes(search.trim().toLowerCase())) {
      return false
    }
    return true
  })

  const lines: OrderLineInput[] = Object.entries(cart)
    .filter(([, quantity]) => quantity > 0)
    .map(([menuItemId, quantity]) => ({ menuItemId, quantity }))

  const clientTotal = lines.reduce((sum, line) => {
    const item = menuById.get(line.menuItemId)
    return item ? sum + item.pricePaise * line.quantity : sum
  }, 0)

  const mutation = useMutation({
    mutationFn: async () => {
      if (mode === 'add' && order) {
        return addOrderItems(order.id, lines)
      }
      if (mode === 'takeaway') {
        return createOrder({
          type: 'TAKEAWAY',
          customerName: customerName.trim(),
          phone: phone.trim(),
          notes: notes.trim() || undefined,
          items: lines,
        })
      }
      if (!table) throw new Error('Select a table first')
      return createOrder({
        type: 'DINE_IN',
        tableId: table.id,
        customerName: customerName.trim() || undefined,
        phone: phone.trim() || undefined,
        notes: notes.trim() || undefined,
        items: lines,
      })
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['table-overview'] })
      void queryClient.invalidateQueries({ queryKey: ['orders'] })
      void queryClient.invalidateQueries({ queryKey: ['order'] })
      void queryClient.invalidateQueries({ queryKey: ['kitchen'] })
      onDone()
    },
    onError: (mutationError) => {
      setError(mutationError instanceof Error ? mutationError.message : 'Unable to save order')
    },
  })

  function changeQuantity(item: MenuItem, delta: number) {
    setCart((current) => {
      const next = Math.max(0, Math.min(10, (current[item.id] ?? 0) + delta))
      return { ...current, [item.id]: next }
    })
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    if (lines.length === 0) {
      setError('Add at least one item')
      return
    }
    if (mode === 'takeaway' && (!customerName.trim() || !phone.trim())) {
      setError('Name and phone are required for takeaway')
      return
    }
    mutation.mutate()
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-3">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground"
                strokeWidth={1.5}
              />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search the menu"
                className="pl-8"
              />
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setSearch('')
                setCategoryId('all')
              }}
            >
              Clear
            </Button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setCategoryId('all')}
              className={cn(
                'rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                categoryId === 'all'
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-card text-muted-foreground hover:text-foreground',
              )}
            >
              All
            </button>
            {categories.map((category) => (
              <button
                key={category.id}
                type="button"
                onClick={() => setCategoryId(category.id)}
                className={cn(
                  'rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                  categoryId === category.id
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-card text-muted-foreground hover:text-foreground',
                )}
              >
                {category.name}
              </button>
            ))}
          </div>

          <div className="max-h-[340px] space-y-2 overflow-y-auto pr-1">
            {itemsQuery.isLoading ? (
              Array.from({ length: 5 }).map((_, index) => (
                <Skeleton key={index} className="h-16 w-full" />
              ))
            ) : itemsQuery.isError ? (
              <div className="py-8 text-center">
                <p className="text-sm text-muted-foreground">Could not load the menu.</p>
                <Button
                  className="mt-3"
                  size="sm"
                  variant="outline"
                  onClick={() => void itemsQuery.refetch()}
                >
                  Try again
                </Button>
              </div>
            ) : visibleItems.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No available items match this view.
              </p>
            ) : (
              visibleItems.map((item) => {
                const quantity = cart[item.id] ?? 0
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            'size-1.5 rounded-full',
                            item.isVeg ? 'bg-status-ready' : 'bg-status-cancelled',
                          )}
                        />
                        <p className="truncate text-sm font-medium">{item.name}</p>
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {formatMoney(item.pricePaise)} · {item.prepTimeMin} min
                      </p>
                    </div>
                    {quantity === 0 ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => changeQuantity(item, 1)}
                      >
                        <Plus className="size-3.5" strokeWidth={1.5} />
                        Add
                      </Button>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="outline"
                          onClick={() => changeQuantity(item, -1)}
                          aria-label={`Remove one ${item.name}`}
                        >
                          <Minus className="size-3.5" strokeWidth={1.5} />
                        </Button>
                        <span className="w-5 text-center text-sm font-medium">{quantity}</span>
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="outline"
                          onClick={() => changeQuantity(item, 1)}
                          aria-label={`Add one ${item.name}`}
                        >
                          <Plus className="size-3.5" strokeWidth={1.5} />
                        </Button>
                      </div>
                    )}
                  </div>
                )
              })
            )}
          </div>
        </div>

        <div className="flex flex-col rounded-xl border border-border bg-muted/20 p-4">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.16em] text-gold uppercase">
              {mode === 'add' ? 'Add a round' : 'New order'}
            </p>
            <p className="mt-1 font-heading text-xl">
              {mode === 'takeaway'
                ? 'Takeaway'
                : table
                  ? `Table ${table.number}`
                  : order?.orderNo ?? 'Order'}
            </p>
            {mode === 'add' && order ? (
              <p className="mt-1 text-xs text-muted-foreground">{order.orderNo}</p>
            ) : null}
          </div>

          {mode === 'takeaway' || mode === 'dine-in' ? (
            <div className="mt-4 space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="order-name">
                  Guest name {mode === 'takeaway' ? <span className="text-destructive">*</span> : null}
                </Label>
                <Input
                  id="order-name"
                  value={customerName}
                  onChange={(event) => setCustomerName(event.target.value)}
                  placeholder="Optional for dine-in"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="order-phone">
                  Phone {mode === 'takeaway' ? <span className="text-destructive">*</span> : null}
                </Label>
                <Input
                  id="order-phone"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="Phone number"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="order-notes">Notes</Label>
                <Textarea
                  id="order-notes"
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Allergies, preferences"
                  rows={2}
                />
              </div>
            </div>
          ) : null}

          <Separator className="my-4" />

          <div className="flex-1 space-y-2">
            {lines.length === 0 ? (
              <p className="text-sm text-muted-foreground">No items added yet.</p>
            ) : (
              lines.map((line) => {
                const item = menuById.get(line.menuItemId)
                if (!item) return null
                return (
                  <div key={line.menuItemId} className="flex items-start justify-between gap-3 text-sm">
                    <span className="min-w-0">
                      <span className="block truncate">{item.name}</span>
                      <span className="text-xs text-muted-foreground">× {line.quantity}</span>
                    </span>
                    <span className="shrink-0 font-medium">
                      {formatMoney(item.pricePaise * line.quantity)}
                    </span>
                  </div>
                )
              })
            )}
          </div>

          <Separator className="my-4" />
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Estimated subtotal</span>
            <span className="font-heading text-xl font-semibold">{formatMoney(clientTotal)}</span>
          </div>
          <p className="mt-1 text-[11px] text-muted-foreground">
            Final prices and taxes are calculated on the server.
          </p>

          {error ? <p className="mt-3 text-sm text-destructive">{error}</p> : null}

          <div className="mt-4 flex gap-2">
            <Button type="button" variant="outline" className="flex-1" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" className="flex-1" disabled={mutation.isPending}>
              {mutation.isPending ? 'Saving' : mode === 'add' ? 'Send round' : 'Create order'}
            </Button>
          </div>
        </div>
      </div>
    </form>
  )
}

function statusBadge(item: OrderItem) {
  const styles: Record<string, string> = {
    NEW: 'border-status-new/30 bg-status-new/10 text-status-new',
    PREPARING: 'border-status-preparing/30 bg-status-preparing/10 text-status-preparing',
    READY: 'border-status-ready/30 bg-status-ready/10 text-status-ready',
    SERVED: 'border-status-served/30 bg-status-served/10 text-status-served',
    CANCELLED: 'border-status-cancelled/30 bg-status-cancelled/10 text-status-cancelled',
  }
  return (
    <Badge variant="outline" className={styles[item.status]}>
      {item.status.toLowerCase()}
    </Badge>
  )
}

interface OrderDetailDialogProps {
  orderId: string
  canBill: boolean
  onClose: () => void
  onAddItems: (order: OrderDetail) => void
}

function OrderDetailDialog({ orderId, canBill, onClose, onAddItems }: OrderDetailDialogProps) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)
  const orderQuery = useQuery({
    queryKey: ['order', orderId],
    queryFn: () => getOrder(orderId),
  })
  const order = orderQuery.data

  const cancelMutation = useMutation({
    mutationFn: (itemId: string) => updateOrderItem(itemId, { status: 'CANCELLED' }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['order', orderId] })
      void queryClient.invalidateQueries({ queryKey: ['table-overview'] })
      void queryClient.invalidateQueries({ queryKey: ['orders'] })
      void queryClient.invalidateQueries({ queryKey: ['kitchen'] })
    },
    onError: (mutationError) => {
      setError(mutationError instanceof Error ? mutationError.message : 'Unable to cancel item')
    },
  })

  const billMutation = useMutation({
    mutationFn: () => createBill(orderId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['order', orderId] })
      void queryClient.invalidateQueries({ queryKey: ['orders'] })
      void queryClient.invalidateQueries({ queryKey: ['table-overview'] })
      void queryClient.invalidateQueries({ queryKey: ['bills'] })
      void queryClient.invalidateQueries({ queryKey: ['kitchen'] })
      navigate('/billing')
    },
    onError: (mutationError) => {
      setError(mutationError instanceof Error ? mutationError.message : 'Unable to create bill')
    },
  })

  const rounds = useMemo(() => {
    const grouped = new Map<number, OrderItem[]>()
    for (const item of order?.items ?? []) {
      const bucket = grouped.get(item.round) ?? []
      bucket.push(item)
      grouped.set(item.round, bucket)
    }
    return [...grouped.entries()].sort(([left], [right]) => left - right)
  }, [order])

  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {order?.orderNo ?? 'Order'}
            {order ? (
              <Badge variant="secondary" className="font-normal">
                {order.status.toLowerCase()}
              </Badge>
            ) : null}
          </DialogTitle>
          <DialogDescription>
            {order
              ? order.type === 'TAKEAWAY'
                ? `${order.customerName ?? 'Takeaway'} · ${order.phone ?? ''}`
                : `Table ${order.table?.number ?? '—'} · ${formatTime(order.createdAt)}`
              : 'Loading order'}
          </DialogDescription>
        </DialogHeader>

        {orderQuery.isLoading ? (
          <Skeleton className="h-56 w-full" />
        ) : orderQuery.isError || !order ? (
          <p className="py-8 text-center text-sm text-destructive">Could not load this order.</p>
        ) : (
          <div className="space-y-4">
            <div className="max-h-[330px] space-y-4 overflow-y-auto pr-1">
              {rounds.map(([round, items]) => (
                <div key={round}>
                  <p className="mb-2 text-[11px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
                    Round {round}
                  </p>
                  <div className="space-y-2">
                    {items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-start justify-between gap-3 rounded-lg border border-border px-3 py-2.5"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-medium">
                              {item.quantity} × {item.nameSnapshot}
                            </p>
                            {statusBadge(item)}
                          </div>
                          {item.notes ? (
                            <p className="mt-1 text-xs text-muted-foreground">{item.notes}</p>
                          ) : null}
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="text-sm font-medium">
                            {formatMoney(item.pricePaiseSnapshot * item.quantity)}
                          </span>
                          {order.status === 'OPEN' && item.status === 'NEW' ? (
                            <Button
                              size="icon-sm"
                              variant="ghost"
                              onClick={() => cancelMutation.mutate(item.id)}
                              aria-label={`Cancel ${item.nameSnapshot}`}
                            >
                              <X className="size-3.5" strokeWidth={1.5} />
                            </Button>
                          ) : null}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-lg bg-muted/40 px-4 py-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Subtotal</span>
                <span className="font-heading text-xl font-semibold">
                  {formatMoney(order.totals.subtotalPaise)}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-muted-foreground">
                {order.totals.itemCount} items · tax and service charge added at billing
              </p>
            </div>

            {error ? <p className="text-sm text-destructive">{error}</p> : null}

            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="outline" onClick={onClose}>
                Close
              </Button>
              {order.status === 'OPEN' ? (
                <>
                  <Button variant="outline" onClick={() => onAddItems(order)}>
                    <Plus className="size-4" strokeWidth={1.5} />
                    Add round
                  </Button>
                  {canBill ? (
                    <Button onClick={() => billMutation.mutate()} disabled={billMutation.isPending}>
                      <Receipt className="size-4" strokeWidth={1.5} />
                      {billMutation.isPending ? 'Creating' : 'Create bill'}
                    </Button>
                  ) : null}
                </>
              ) : null}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

export function OrdersPage() {
  const { user } = useAuth()
  const [composer, setComposer] = useState<{
    mode: ComposerMode
    table?: TableOverview
    order?: OrderDetail
  } | null>(null)
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null)

  const tablesQuery = useQuery({
    queryKey: ['table-overview'],
    queryFn: getTableOverview,
    refetchInterval: 15000,
  })
  const openOrdersQuery = useQuery({
    queryKey: ['orders', 'OPEN'],
    queryFn: () => getOrders({ status: 'OPEN' }),
    refetchInterval: 15000,
  })

  const tables = tablesQuery.data ?? []
  const takeawayOrders = (openOrdersQuery.data ?? []).filter(
    (order: OrderSummary) => order.type === 'TAKEAWAY',
  )

  const sections = [...new Set(tables.map((table) => table.section))]

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.18em] text-gold uppercase">
            Service
          </p>
          <h1 className="mt-1 font-heading text-3xl font-semibold tracking-tight md:text-4xl">
            Orders
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Open a table, add rounds and keep the floor moving.
          </p>
        </div>
        <Button size="lg" onClick={() => setComposer({ mode: 'takeaway' })}>
          <ShoppingBag className="size-4" strokeWidth={1.5} />
          New takeaway
        </Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <Card>
          <CardHeader>
            <CardTitle>Floor</CardTitle>
            <CardDescription>Live table status for today&apos;s service.</CardDescription>
          </CardHeader>
          <CardContent>
            {tablesQuery.isLoading ? (
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 6 }).map((_, index) => (
                  <Skeleton key={index} className="h-28 w-full" />
                ))}
              </div>
            ) : tablesQuery.isError ? (
              <div className="flex flex-col items-center py-12 text-center">
                <ClipboardList className="size-6 text-muted-foreground" strokeWidth={1.5} />
                <p className="mt-3 font-heading text-lg">Floor unavailable</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Check the connection and reload the floor.
                </p>
                <Button
                  className="mt-4"
                  variant="outline"
                  onClick={() => void tablesQuery.refetch()}
                >
                  Try again
                </Button>
              </div>
            ) : tables.length === 0 ? (
              <div className="flex flex-col items-center py-12 text-center">
                <ClipboardList className="size-6 text-muted-foreground" strokeWidth={1.5} />
                <p className="mt-3 font-heading text-lg">No tables configured</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Add tables before taking dine-in orders.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {sections.map((section) => (
                  <div key={section}>
                    <p className="mb-2 text-[11px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
                      {section}
                    </p>
                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                      {tables
                        .filter((table) => table.section === section)
                        .map((table) => {
                          const tone =
                            table.status === 'OCCUPIED'
                              ? 'border-status-preparing/30 bg-status-preparing/5'
                              : table.status === 'RESERVED'
                                ? 'border-status-new/30 bg-status-new/5'
                                : 'border-border bg-card'
                          return (
                            <button
                              key={table.id}
                              type="button"
                              disabled={!table.active}
                              onClick={() => {
                                if (table.openOrder) {
                                  setSelectedOrderId(table.openOrder.id)
                                } else {
                                  setComposer({ mode: 'dine-in', table })
                                }
                              }}
                              className={cn(
                                'rounded-xl border p-3 text-left transition-colors hover:border-primary/40 disabled:cursor-not-allowed disabled:hover:border-border',
                                tone,
                                !table.active && 'opacity-50',
                              )}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <p className="font-heading text-lg font-semibold">
                                    Table {table.number}
                                  </p>
                                  <p className="text-xs text-muted-foreground">
                                    {table.capacity} seats
                                  </p>
                                </div>
                                <Badge
                                  variant="outline"
                                  className={cn(
                                    table.status === 'OCCUPIED' &&
                                      'border-status-preparing/30 bg-status-preparing/10 text-status-preparing',
                                    table.status === 'RESERVED' &&
                                      'border-status-new/30 bg-status-new/10 text-status-new',
                                    table.status === 'FREE' &&
                                      'border-status-ready/30 bg-status-ready/10 text-status-ready',
                                  )}
                                >
                                  {table.status.toLowerCase()}
                                </Badge>
                              </div>
                              {table.openOrder ? (
                                <div className="mt-3 flex items-center justify-between border-t border-border/70 pt-2 text-xs">
                                  <span className="text-muted-foreground">
                                    {table.openOrder.itemCount} items
                                  </span>
                                  <span className="font-medium">
                                    {formatMoney(table.openOrder.totalPaise)}
                                  </span>
                                </div>
                              ) : table.reservation ? (
                                <p className="mt-3 truncate border-t border-border/70 pt-2 text-xs text-muted-foreground">
                                  {table.reservation.customerName} · {table.reservation.startTime}
                                </p>
                              ) : (
                                <p className="mt-3 border-t border-border/70 pt-2 text-xs text-primary">
                                  Tap to start an order
                                </p>
                              )}
                            </button>
                          )
                        })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Open tabs</CardTitle>
            <CardDescription>Dine-in and takeaway orders in progress.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {openOrdersQuery.isLoading ? (
              Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="h-16 w-full" />
              ))
            ) : openOrdersQuery.isError ? (
              <div className="py-6 text-center">
                <ChefHat className="mx-auto size-5 text-muted-foreground" strokeWidth={1.5} />
                <p className="mt-2 text-sm text-muted-foreground">Could not load open tabs.</p>
                <Button
                  className="mt-3"
                  size="sm"
                  variant="outline"
                  onClick={() => void openOrdersQuery.refetch()}
                >
                  Try again
                </Button>
              </div>
            ) : (openOrdersQuery.data ?? []).length === 0 ? (
              <div className="py-6 text-center">
                <ChefHat className="mx-auto size-5 text-muted-foreground" strokeWidth={1.5} />
                <p className="mt-2 text-sm text-muted-foreground">No open tabs.</p>
              </div>
            ) : (
              (openOrdersQuery.data ?? []).map((order) => (
                <button
                  key={order.id}
                  type="button"
                  onClick={() => setSelectedOrderId(order.id)}
                  className="w-full rounded-lg border border-border px-3 py-2.5 text-left transition-colors hover:border-primary/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium">{order.orderNo}</span>
                    <span className="text-sm">{formatMoney(order.totals.subtotalPaise)}</span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {order.type === 'TAKEAWAY'
                      ? `Takeaway · ${order.customerName ?? ''}`
                      : `Table ${order.table?.number ?? '—'}`}
                    {' · '}
                    {order.totals.itemCount} items
                  </p>
                </button>
              ))
            )}
            {takeawayOrders.length > 0 ? (
              <p className="pt-1 text-[11px] text-muted-foreground">
                {takeawayOrders.length} takeaway tabs waiting.
              </p>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <Dialog
        open={Boolean(composer)}
        onOpenChange={(open) => {
          if (!open) setComposer(null)
        }}
      >
        <DialogContent className="sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>
              {composer?.mode === 'add'
                ? 'Add another round'
                : composer?.mode === 'takeaway'
                  ? 'New takeaway order'
                  : `Start order · Table ${composer?.table?.number ?? ''}`}
            </DialogTitle>
            <DialogDescription>
              Choose dishes, review the estimated subtotal and send to the kitchen.
            </DialogDescription>
          </DialogHeader>
          {composer ? (
            <OrderComposer
              key={`${composer.mode}-${composer.table?.id ?? composer.order?.id ?? 'new'}`}
              mode={composer.mode}
              table={composer.table}
              order={composer.order}
              onClose={() => setComposer(null)}
              onDone={() => setComposer(null)}
            />
          ) : null}
        </DialogContent>
      </Dialog>

      {selectedOrderId ? (
        <OrderDetailDialog
          orderId={selectedOrderId}
          canBill={user?.role === 'ADMIN'}
          onClose={() => setSelectedOrderId(null)}
          onAddItems={(order) => {
            setSelectedOrderId(null)
            setComposer({ mode: 'add', order })
          }}
        />
      ) : null}
    </div>
  )
}
