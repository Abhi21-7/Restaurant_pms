import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { formatDistanceToNowStrict } from 'date-fns'
import { ChefHat, Clock, RefreshCw } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { getKitchenItems, updateOrderItemStatus } from '@/lib/restaurant'
import type { KitchenGroup, OrderItem, OrderItemStatus } from '@/lib/types'
import { cn } from '@/lib/utils'

const columns: {
  status: Extract<OrderItemStatus, 'NEW' | 'PREPARING' | 'READY'>
  title: string
  action: 'PREPARING' | 'READY' | 'SERVED'
  actionLabel: string
  tone: string
}[] = [
  {
    status: 'NEW',
    title: 'New',
    action: 'PREPARING',
    actionLabel: 'Start',
    tone: 'border-status-new/30 bg-status-new/5',
  },
  {
    status: 'PREPARING',
    title: 'Preparing',
    action: 'READY',
    actionLabel: 'Mark ready',
    tone: 'border-status-preparing/30 bg-status-preparing/5',
  },
  {
    status: 'READY',
    title: 'Ready',
    action: 'SERVED',
    actionLabel: 'Mark served',
    tone: 'border-status-ready/30 bg-status-ready/5',
  },
]

function elapsed(value: string): string {
  return `${formatDistanceToNowStrict(new Date(value))} ago`
}

function itemsForStatus(group: KitchenGroup, status: OrderItemStatus): OrderItem[] {
  return group.items.filter((item) => item.status === status)
}

export function KitchenPage() {
  const queryClient = useQueryClient()
  const [pendingId, setPendingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const kitchenQuery = useQuery({
    queryKey: ['kitchen'],
    queryFn: getKitchenItems,
    refetchInterval: 10000,
  })

  const mutation = useMutation({
    mutationFn: ({ itemId, status }: { itemId: string; status: 'PREPARING' | 'READY' | 'SERVED' }) =>
      updateOrderItemStatus(itemId, status),
    onMutate: ({ itemId }) => {
      setPendingId(itemId)
      setError(null)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['kitchen'] })
      void queryClient.invalidateQueries({ queryKey: ['orders'] })
      void queryClient.invalidateQueries({ queryKey: ['table-overview'] })
    },
    onError: (mutationError) => {
      setError(mutationError instanceof Error ? mutationError.message : 'Unable to update item')
    },
    onSettled: () => setPendingId(null),
  })

  const groups = kitchenQuery.data ?? []
  const totals = {
    new: groups.reduce((sum, group) => sum + itemsForStatus(group, 'NEW').length, 0),
    preparing: groups.reduce(
      (sum, group) => sum + itemsForStatus(group, 'PREPARING').length,
      0,
    ),
    ready: groups.reduce((sum, group) => sum + itemsForStatus(group, 'READY').length, 0),
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.18em] text-gold uppercase">
            Kitchen
          </p>
          <h1 className="mt-1 font-heading text-3xl font-semibold tracking-tight md:text-4xl">
            Kitchen display
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            New, preparing and ready dishes across every open order.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Auto refresh · 10s</span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void kitchenQuery.refetch()}
            disabled={kitchenQuery.isFetching}
          >
            <RefreshCw
              className={cn('size-3.5', kitchenQuery.isFetching && 'animate-spin')}
              strokeWidth={1.5}
            />
            Refresh
          </Button>
        </div>
      </div>

      {error ? (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      ) : null}

      {kitchenQuery.isLoading ? (
        <div className="grid gap-4 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-72 w-full" />
          ))}
        </div>
      ) : kitchenQuery.isError ? (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-6 py-10 text-center">
          <ChefHat className="mx-auto size-6 text-destructive" strokeWidth={1.5} />
          <p className="mt-3 font-heading text-lg">Kitchen display unavailable</p>
          <p className="mt-1 text-sm text-muted-foreground">
            The kitchen queue could not be loaded.
          </p>
          <Button
            className="mt-4"
            variant="outline"
            onClick={() => void kitchenQuery.refetch()}
          >
            <RefreshCw className="size-4" strokeWidth={1.5} />
            Try again
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          {columns.map((column) => {
            const groupItems = groups
              .map((group) => ({ group, items: itemsForStatus(group, column.status) }))
              .filter((entry) => entry.items.length > 0)
            const count = totals[column.status.toLowerCase() as 'new' | 'preparing' | 'ready']

            return (
              <div
                key={column.status}
                className={cn('rounded-xl border bg-card p-3', column.tone)}
              >
                <div className="flex items-center justify-between px-1 pb-3">
                  <div className="flex items-center gap-2">
                    <h2 className="font-heading text-lg font-semibold">{column.title}</h2>
                    <Badge variant="secondary">{count}</Badge>
                  </div>
                  <span className="text-[11px] text-muted-foreground uppercase">
                    {column.actionLabel}
                  </span>
                </div>

                <div className="space-y-3">
                  {groupItems.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-border/80 bg-background/60 px-3 py-10 text-center">
                      <ChefHat
                        className="mx-auto size-5 text-muted-foreground"
                        strokeWidth={1.5}
                      />
                      <p className="mt-2 text-sm text-muted-foreground">
                        Nothing in {column.title.toLowerCase()}.
                      </p>
                    </div>
                  ) : (
                    groupItems.map(({ group, items }) => (
                      <div
                        key={group.orderId}
                        className="rounded-lg border border-border bg-card p-3"
                      >
                        <div className="flex items-start justify-between gap-2 border-b border-border/70 pb-2">
                          <div>
                            <p className="text-sm font-semibold">{group.orderNo}</p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              {group.type === 'TAKEAWAY'
                                ? `Takeaway · ${group.customerName ?? ''}`
                                : `Table ${group.table?.number ?? '—'} · ${group.table?.section ?? ''}`}
                            </p>
                          </div>
                          <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                            <Clock className="size-3" strokeWidth={1.5} />
                            {elapsed(group.createdAt)}
                          </span>
                        </div>

                        <div className="mt-2 space-y-2">
                          {items.map((item) => (
                            <div key={item.id} className="space-y-1.5">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="text-sm font-medium">
                                    {item.quantity} × {item.nameSnapshot}
                                  </p>
                                  {item.notes ? (
                                    <p className="text-xs text-status-preparing">{item.notes}</p>
                                  ) : null}
                                  <p className="text-[11px] text-muted-foreground">
                                    {elapsed(item.createdAt)}
                                  </p>
                                </div>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  disabled={pendingId === item.id}
                                  onClick={() =>
                                    mutation.mutate({ itemId: item.id, status: column.action })
                                  }
                                >
                                  {pendingId === item.id ? 'Saving' : column.actionLabel}
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Service rhythm</CardTitle>
          <CardDescription>
            Items move from new to preparing, ready and served. The guest page and waiter order
            panel reflect the same status.
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  )
}
