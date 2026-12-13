import { useQuery } from '@tanstack/react-query'
import { format, parseISO } from 'date-fns'
import {
  CalendarDays,
  ChefHat,
  ClipboardList,
  IndianRupee,
  LayoutGrid,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { getDashboard } from '@/lib/restaurant'
import { formatMoney } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { DashboardData } from '@/lib/types'

interface StatCard {
  label: string
  value: string
  hint: string
  icon: LucideIcon
  tone: string
}

function buildStats(data: DashboardData): StatCard[] {
  return [
    {
      label: 'Revenue today',
      value: formatMoney(data.stats.todaySalesPaise),
      hint: `${data.stats.todayBillCount} paid invoices`,
      icon: IndianRupee,
      tone: 'text-gold',
    },
    {
      label: 'Open orders',
      value: String(data.stats.openOrders),
      hint: `${data.stats.kitchenPending} items in the kitchen`,
      icon: ClipboardList,
      tone: 'text-status-new',
    },
    {
      label: 'Tables occupied',
      value: `${data.stats.occupiedTables}/${data.stats.totalTables}`,
      hint: `${data.stats.todayReservations} reservations today`,
      icon: LayoutGrid,
      tone: 'text-status-ready',
    },
    {
      label: 'Average bill',
      value: formatMoney(data.stats.averageBillPaise),
      hint: `${formatMoney(data.stats.monthSalesPaise)} this month`,
      icon: TrendingUp,
      tone: 'text-status-preparing',
    },
  ]
}

export function Dashboard() {
  const dashboardQuery = useQuery({
    queryKey: ['dashboard'],
    queryFn: getDashboard,
    refetchInterval: 30000,
  })

  const data = dashboardQuery.data

  if (dashboardQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-16 w-64" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-32 w-full" />
          ))}
        </div>
        <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
          <Skeleton className="h-80 w-full" />
          <Skeleton className="h-80 w-full" />
        </div>
      </div>
    )
  }

  if (dashboardQuery.isError || !data) {
    return (
      <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-6 py-10 text-center">
        <p className="font-heading text-xl">Dashboard unavailable</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Refresh the page or sign in again to load service data.
        </p>
      </div>
    )
  }

  const stats = buildStats(data)
  const maxTopRevenue = Math.max(1, ...data.topItems.map((item) => item.revenuePaise))

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.18em] text-gold uppercase">
            Overview
          </p>
          <h1 className="mt-1 font-heading text-3xl font-semibold tracking-tight md:text-4xl">
            Today&apos;s service
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {format(parseISO(data.today), 'EEEE, d MMMM yyyy')} · a quiet snapshot of the floor,
            kitchen and billing.
          </p>
        </div>
        <Badge variant="outline" className="w-fit border-status-ready/30 bg-status-ready/10 text-status-ready">
          <span className="size-1.5 rounded-full bg-status-ready" />
          Live service
        </Badge>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, hint, icon: Icon, tone }) => (
          <Card key={label}>
            <CardContent>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">{label}</p>
                  <p className="mt-2 font-heading text-3xl font-semibold tracking-tight">{value}</p>
                </div>
                <span
                  className={cn(
                    'flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted',
                    tone,
                  )}
                >
                  <Icon className="size-4" strokeWidth={1.5} />
                </span>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">{hint}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Sales · last 14 days</CardTitle>
            <CardDescription>Paid invoices by service date.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.sales} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#1f3d36" stopOpacity={0.22} />
                      <stop offset="100%" stopColor="#1f3d36" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#e7e2d8" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 10, fill: '#6b7773' }}
                    tickFormatter={(value: string) => format(parseISO(value), 'd MMM')}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 10, fill: '#6b7773' }}
                    tickFormatter={(value: number) => `${Math.round(value / 100)}`}
                    width={44}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 10,
                      border: '1px solid #e7e2d8',
                      fontSize: 12,
                    }}
                    labelFormatter={(value) =>
                      typeof value === 'string' ? format(parseISO(value), 'd MMM yyyy') : value
                    }
                    formatter={(value) => [formatMoney(Number(value)), 'Sales']}
                  />
                  <Area
                    type="monotone"
                    dataKey="salesPaise"
                    stroke="#1f3d36"
                    strokeWidth={2}
                    fill="url(#salesFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Payment mix</CardTitle>
              <CardDescription>Today&apos;s collected payments.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {data.paymentModes.length === 0 ? (
                <p className="py-4 text-center text-sm text-muted-foreground">
                  No payments collected yet.
                </p>
              ) : (
                data.paymentModes.map((mode) => {
                  const totalPaid = data.paymentModes.reduce(
                    (sum, entry) => sum + entry.amountPaise,
                    0,
                  )
                  const percent = totalPaid === 0 ? 0 : (mode.amountPaise / totalPaid) * 100
                  return (
                    <div key={mode.mode}>
                      <div className="flex items-center justify-between text-sm">
                        <span className="capitalize">{mode.mode.toLowerCase()}</span>
                        <span className="font-medium">{formatMoney(mode.amountPaise)}</span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-primary"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  )
                })
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Top dishes</CardTitle>
              <CardDescription>By revenue over the last 14 days.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {data.topItems.length === 0 ? (
                <p className="py-4 text-center text-sm text-muted-foreground">
                  No paid dishes yet.
                </p>
              ) : (
                data.topItems.map((item) => (
                  <div key={item.name}>
                    <div className="flex items-center justify-between text-sm">
                      <span className="truncate pr-2">{item.name}</span>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {item.quantity} · {formatMoney(item.revenuePaise)}
                      </span>
                    </div>
                    <div className="mt-1 h-1 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-gold"
                        style={{ width: `${(item.revenuePaise / maxTopRevenue) * 100}%` }}
                      />
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent orders</CardTitle>
          <CardDescription>The latest eight tabs across dine-in and takeaway.</CardDescription>
        </CardHeader>
        <CardContent>
          {data.recentOrders.length === 0 ? (
            <div className="flex flex-col items-center py-10 text-center">
              <ChefHat className="size-6 text-muted-foreground" strokeWidth={1.5} />
              <p className="mt-3 font-heading text-lg">No orders yet</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Walk-in and QR orders will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {data.recentOrders.map((order) => (
                <div
                  key={order.id}
                  className="flex flex-col gap-2 rounded-lg border border-border px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex size-9 items-center justify-center rounded-lg bg-muted">
                      {order.type === 'TAKEAWAY' ? (
                        <ClipboardList className="size-4 text-muted-foreground" strokeWidth={1.5} />
                      ) : (
                        <LayoutGrid className="size-4 text-muted-foreground" strokeWidth={1.5} />
                      )}
                    </span>
                    <div>
                      <p className="text-sm font-medium">{order.orderNo}</p>
                      <p className="text-xs text-muted-foreground">
                        {order.type === 'TAKEAWAY'
                          ? `Takeaway · ${order.customerName ?? ''}`
                          : `Table ${order.table?.number ?? '—'}`}
                        {' · '}
                        {format(new Date(order.createdAt), 'h:mm a')}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 pl-12 sm:pl-0">
                    <Badge variant="secondary">{order.status.toLowerCase()}</Badge>
                    <span className="text-sm font-medium">
                      {formatMoney(order.totals.subtotalPaise)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
        <span className="rounded-full border border-border px-2.5 py-1">
          {data.stats.kitchenPending} kitchen items
        </span>
        <span className="rounded-full border border-border px-2.5 py-1">
          {data.stats.todayReservations} reservations
        </span>
        <span className="flex items-center gap-1 rounded-full border border-border px-2.5 py-1">
          <CalendarDays className="size-3" strokeWidth={1.5} />
          {format(parseISO(data.today), 'd MMM')}
        </span>
      </div>
    </div>
  )
}
