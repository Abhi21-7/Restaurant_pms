import { useQuery } from '@tanstack/react-query'
import {
  CalendarDays,
  ClipboardList,
  Inbox,
  IndianRupee,
  LayoutGrid,
  type LucideIcon,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { apiFetch } from '@/lib/api'
import { cn } from '@/lib/utils'

interface StatCard {
  label: string
  value: string
  hint: string
  icon: LucideIcon
  tone: string
}

const stats: StatCard[] = [
  {
    label: 'Open orders',
    value: '—',
    hint: 'No orders yet',
    icon: ClipboardList,
    tone: 'text-status-new',
  },
  {
    label: 'Tables occupied',
    value: '—',
    hint: 'No tables in service',
    icon: LayoutGrid,
    tone: 'text-status-ready',
  },
  {
    label: 'Reservations today',
    value: '—',
    hint: 'No bookings today',
    icon: CalendarDays,
    tone: 'text-status-preparing',
  },
  {
    label: 'Revenue today',
    value: '—',
    hint: 'Awaiting first bill',
    icon: IndianRupee,
    tone: 'text-gold',
  },
]

function HealthBadge() {
  const healthQuery = useQuery({
    queryKey: ['health'],
    queryFn: () => apiFetch<{ status: string }>('/api/health'),
  })

  if (healthQuery.isLoading) {
    return <Skeleton className="h-6 w-32 rounded-full" />
  }

  if (healthQuery.isError) {
    return <Badge variant="destructive">API offline</Badge>
  }

  return (
    <Badge variant="outline" className="border-status-ready/30 bg-status-ready/10 text-status-ready">
      <span className="size-1.5 rounded-full bg-status-ready" />
      API connected
    </Badge>
  )
}

export function Dashboard() {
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
            A quiet snapshot of the restaurant floor, kitchen and billing.
          </p>
        </div>
        <HealthBadge />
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

      <Card className="border border-dashed border-border bg-card/60 ring-0">
        <CardHeader className="items-center text-center">
          <div className="mb-2 flex size-12 items-center justify-center rounded-full bg-muted">
            <Inbox className="size-5 text-muted-foreground" strokeWidth={1.5} />
          </div>
          <CardTitle>No service data yet</CardTitle>
          <CardDescription className="max-w-md">
            Orders, reservations and revenue will appear here once the demo restaurant is seeded
            and the service modules are connected.
          </CardDescription>
        </CardHeader>
        <CardContent className="pb-2">
          <div className="mx-auto flex max-w-md flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">
            <span className="rounded-full border border-border px-2.5 py-1">Menu</span>
            <span className="rounded-full border border-border px-2.5 py-1">Tables</span>
            <span className="rounded-full border border-border px-2.5 py-1">Reservations</span>
            <span className="rounded-full border border-border px-2.5 py-1">Kitchen</span>
            <span className="rounded-full border border-border px-2.5 py-1">Billing</span>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
