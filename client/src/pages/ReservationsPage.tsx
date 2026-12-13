import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CalendarDays, Clock, MoveRight, Plus, Users } from 'lucide-react'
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
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import {
  createStaffReservation,
  getAvailability,
  getReservations,
  getTables,
  reassignReservation,
  updateReservationStatus,
} from '@/lib/restaurant'
import { formatDate } from '@/lib/format'
import type { ReservationStatus, ReservationSummary } from '@/lib/types'
import { cn } from '@/lib/utils'

function todayIst(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
}

function statusTone(status: ReservationStatus): string {
  switch (status) {
    case 'CONFIRMED':
      return 'border-status-ready/30 bg-status-ready/10 text-status-ready'
    case 'PENDING':
      return 'border-status-new/30 bg-status-new/10 text-status-new'
    case 'SEATED':
      return 'border-status-preparing/30 bg-status-preparing/10 text-status-preparing'
    case 'COMPLETED':
      return 'border-status-served/30 bg-status-served/10 text-status-served'
    default:
      return 'border-status-cancelled/30 bg-status-cancelled/10 text-status-cancelled'
  }
}

interface ReservationFormProps {
  onClose: () => void
  onCreated: () => void
}

function ReservationForm({ onClose, onCreated }: ReservationFormProps) {
  const queryClient = useQueryClient()
  const [date, setDate] = useState(todayIst())
  const [partySize, setPartySize] = useState(2)
  const [startTime, setStartTime] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState<string | null>(null)

  const availabilityQuery = useQuery({
    queryKey: ['availability', date, partySize],
    queryFn: () => getAvailability(date, partySize),
    enabled: Boolean(date) && partySize > 0,
  })

  const mutation = useMutation({
    mutationFn: () =>
      createStaffReservation({
        date,
        startTime,
        partySize,
        name: name.trim(),
        phone: phone.trim(),
        notes: notes.trim() || undefined,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['reservations'] })
      void queryClient.invalidateQueries({ queryKey: ['table-overview'] })
      void queryClient.invalidateQueries({ queryKey: ['availability'] })
      onCreated()
    },
    onError: (mutationError) => {
      setError(mutationError instanceof Error ? mutationError.message : 'Unable to book table')
    },
  })

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    if (!startTime) {
      setError('Choose an available time')
      return
    }
    if (!name.trim()) {
      setError('Enter the guest name')
      return
    }
    if (phone.trim().length < 6) {
      setError('Enter a valid phone number')
      return
    }
    mutation.mutate()
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="reservation-date">Date</Label>
          <Input
            id="reservation-date"
            type="date"
            min={todayIst()}
            value={date}
            onChange={(event) => {
              setDate(event.target.value)
              setStartTime('')
            }}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="reservation-party">Guests</Label>
          <Input
            id="reservation-party"
            type="number"
            min={1}
            max={30}
            value={partySize}
            onChange={(event) => {
              setPartySize(Number(event.target.value))
              setStartTime('')
            }}
            required
          />
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Available slots</Label>
          <span className="text-[11px] text-muted-foreground">
            {availabilityQuery.data
              ? `${availabilityQuery.data.durationMinutes} min seating`
              : '30-minute grid'}
          </span>
        </div>
        {availabilityQuery.isLoading ? (
          <div className="grid grid-cols-4 gap-1.5">
            {Array.from({ length: 8 }).map((_, index) => (
              <Skeleton key={index} className="h-8 w-full" />
            ))}
          </div>
        ) : availabilityQuery.isError ? (
          <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            Could not load availability.
          </p>
        ) : (availabilityQuery.data?.slots ?? []).length === 0 ? (
          <p className="rounded-lg border border-dashed border-border px-3 py-4 text-center text-sm text-muted-foreground">
            No more slots for this date. Try another day.
          </p>
        ) : (
          <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6">
            {(availabilityQuery.data?.slots ?? []).map((slot) => (
              <button
                key={slot.time}
                type="button"
                disabled={!slot.available}
                onClick={() => setStartTime(slot.time)}
                className={cn(
                  'rounded-md border px-2 py-1.5 text-xs font-medium transition-colors',
                  startTime === slot.time
                    ? 'border-primary bg-primary text-primary-foreground'
                    : slot.available
                      ? 'border-border bg-card text-foreground hover:border-primary/40'
                      : 'cursor-not-allowed border-border/60 bg-muted/40 text-muted-foreground line-through',
                )}
              >
                {slot.time}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="reservation-name">Guest name</Label>
          <Input
            id="reservation-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            autoComplete="name"
            maxLength={80}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="reservation-phone">Phone</Label>
          <Input
            id="reservation-phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            minLength={6}
            maxLength={20}
            pattern="[0-9+()\- ]{6,20}"
            required
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="reservation-notes">Notes</Label>
        <Textarea
          id="reservation-notes"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          rows={2}
          placeholder="Occasion, seating preference"
        />
      </div>

      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? 'Booking' : 'Confirm reservation'}
        </Button>
      </div>
    </form>
  )
}

function MoveTableDialog({
  reservation,
  onClose,
}: {
  reservation: ReservationSummary
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const [tableId, setTableId] = useState(reservation.tableId)
  const [error, setError] = useState<string | null>(null)
  const tablesQuery = useQuery({ queryKey: ['tables'], queryFn: getTables })
  const tables = (tablesQuery.data ?? []).filter(
    (table) => table.active && table.capacity >= reservation.partySize,
  )

  const mutation = useMutation({
    mutationFn: () => reassignReservation(reservation.id, tableId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['reservations'] })
      void queryClient.invalidateQueries({ queryKey: ['table-overview'] })
      onClose()
    },
    onError: (mutationError) => {
      setError(mutationError instanceof Error ? mutationError.message : 'Unable to move table')
    },
  })

  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Move reservation</DialogTitle>
          <DialogDescription>
            {reservation.customerName} · {reservation.startTime} · {reservation.partySize} guests
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Table</Label>
            {tablesQuery.isLoading ? (
              <Skeleton className="h-20 w-full" />
            ) : tablesQuery.isError ? (
              <div className="rounded-lg border border-dashed border-border px-3 py-4 text-center">
                <p className="text-sm text-muted-foreground">Could not load tables.</p>
                <Button
                  className="mt-2"
                  size="sm"
                  variant="outline"
                  onClick={() => void tablesQuery.refetch()}
                >
                  Try again
                </Button>
              </div>
            ) : tables.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No active table is large enough for this party.
              </p>
            ) : (
              <div className="grid max-h-56 grid-cols-3 gap-2 overflow-y-auto">
                {tables.map((table) => (
                  <button
                    key={table.id}
                    type="button"
                    onClick={() => setTableId(table.id)}
                    className={cn(
                      'rounded-lg border px-3 py-2 text-left text-sm',
                      tableId === table.id
                        ? 'border-primary bg-primary/5'
                        : 'border-border hover:border-primary/40',
                    )}
                  >
                    <span className="block font-medium">Table {table.number}</span>
                    <span className="text-xs text-muted-foreground">
                      {table.capacity} seats · {table.section}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              onClick={() => mutation.mutate()}
              disabled={mutation.isPending || tableId === reservation.tableId}
            >
              Move table
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export function ReservationsPage() {
  const queryClient = useQueryClient()
  const [date, setDate] = useState(todayIst())
  const [createOpen, setCreateOpen] = useState(false)
  const [moving, setMoving] = useState<ReservationSummary | null>(null)
  const [error, setError] = useState<string | null>(null)

  const reservationsQuery = useQuery({
    queryKey: ['reservations', date],
    queryFn: () => getReservations(date),
    refetchInterval: 30000,
  })

  const statusMutation = useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string
      status: 'SEATED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW'
    }) => updateReservationStatus(id, status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['reservations'] })
      void queryClient.invalidateQueries({ queryKey: ['table-overview'] })
      setError(null)
    },
    onError: (mutationError) => {
      setError(mutationError instanceof Error ? mutationError.message : 'Unable to update')
    },
  })

  const reservations = reservationsQuery.data ?? []
  const active = reservations.filter((reservation) =>
    ['PENDING', 'CONFIRMED', 'SEATED'].includes(reservation.status),
  )
  const covers = active.reduce((sum, reservation) => sum + reservation.partySize, 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.18em] text-gold uppercase">
            Front desk
          </p>
          <h1 className="mt-1 font-heading text-3xl font-semibold tracking-tight md:text-4xl">
            Reservations
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            30-minute slots, best-fit tables and the day&apos;s guest book.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            className="w-auto"
          />
          <Button size="lg" onClick={() => setCreateOpen(true)}>
            <Plus className="size-4" strokeWidth={1.5} />
            New reservation
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent>
            <p className="text-sm text-muted-foreground">Bookings</p>
            <p className="mt-2 font-heading text-3xl font-semibold">{reservations.length}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {formatDate(date, 'long')}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <p className="text-sm text-muted-foreground">Active covers</p>
            <p className="mt-2 font-heading text-3xl font-semibold">{covers}</p>
            <p className="mt-1 text-xs text-muted-foreground">Pending, confirmed and seated</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <p className="text-sm text-muted-foreground">Seated now</p>
            <p className="mt-2 font-heading text-3xl font-semibold">
              {reservations.filter((reservation) => reservation.status === 'SEATED').length}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Tables currently in service</p>
          </CardContent>
        </Card>
      </div>

      {error ? (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Guest book</CardTitle>
          <CardDescription>Ordered by start time for the selected day.</CardDescription>
        </CardHeader>
        <CardContent>
          {reservationsQuery.isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, index) => (
                <Skeleton key={index} className="h-20 w-full" />
              ))}
            </div>
          ) : reservationsQuery.isError ? (
            <p className="py-10 text-center text-sm text-destructive">
              Could not load reservations.
            </p>
          ) : reservations.length === 0 ? (
            <div className="flex flex-col items-center py-12 text-center">
              <CalendarDays className="size-6 text-muted-foreground" strokeWidth={1.5} />
              <p className="mt-3 font-heading text-lg">No reservations</p>
              <p className="mt-1 text-sm text-muted-foreground">
                The guest book is empty for this date.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {reservations.map((reservation) => {
                const canSeat = ['PENDING', 'CONFIRMED'].includes(reservation.status)
                const canMove = ['PENDING', 'CONFIRMED'].includes(reservation.status)
                const canComplete = reservation.status === 'SEATED'
                return (
                  <div
                    key={reservation.id}
                    className="rounded-lg border border-border p-3 transition-colors hover:border-primary/30"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex gap-3">
                        <div className="flex min-w-16 flex-col items-center justify-center rounded-lg bg-muted/50 px-2 py-1.5">
                          <span className="font-heading text-lg font-semibold">
                            {reservation.startTime}
                          </span>
                          <span className="text-[10px] text-muted-foreground">
                            to {reservation.endTime}
                          </span>
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold">{reservation.customerName}</p>
                            <Badge variant="outline" className={statusTone(reservation.status)}>
                              {reservation.status.toLowerCase().replace('_', ' ')}
                            </Badge>
                          </div>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {reservation.reservationNo} · {reservation.phone}
                          </p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Users className="size-3" strokeWidth={1.5} />
                              {reservation.partySize} guests
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="size-3" strokeWidth={1.5} />
                              Table {reservation.tableNo} · {reservation.section}
                            </span>
                          </div>
                          {reservation.notes ? (
                            <p className="mt-1.5 text-xs text-muted-foreground">
                              {reservation.notes}
                            </p>
                          ) : null}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5 sm:justify-end">
                        {canSeat ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              statusMutation.mutate({ id: reservation.id, status: 'SEATED' })
                            }
                            disabled={statusMutation.isPending}
                          >
                            Seat
                          </Button>
                        ) : null}
                        {canComplete ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              statusMutation.mutate({ id: reservation.id, status: 'COMPLETED' })
                            }
                            disabled={statusMutation.isPending}
                          >
                            Complete
                          </Button>
                        ) : null}
                        {canMove ? (
                          <Button size="sm" variant="outline" onClick={() => setMoving(reservation)}>
                            <MoveRight className="size-3.5" strokeWidth={1.5} />
                            Move
                          </Button>
                        ) : null}
                        {['PENDING', 'CONFIRMED', 'SEATED'].includes(reservation.status) ? (
                          <>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() =>
                                statusMutation.mutate({
                                  id: reservation.id,
                                  status: 'NO_SHOW',
                                })
                              }
                              disabled={statusMutation.isPending}
                            >
                              No-show
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-destructive hover:text-destructive"
                              onClick={() =>
                                statusMutation.mutate({
                                  id: reservation.id,
                                  status: 'CANCELLED',
                                })
                              }
                              disabled={statusMutation.isPending}
                            >
                              Cancel
                            </Button>
                          </>
                        ) : null}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>New reservation</DialogTitle>
            <DialogDescription>
              Pick a 30-minute slot. The best-fit table is assigned automatically.
            </DialogDescription>
          </DialogHeader>
          <ReservationForm
            onClose={() => setCreateOpen(false)}
            onCreated={() => setCreateOpen(false)}
          />
        </DialogContent>
      </Dialog>

      {moving ? (
        <MoveTableDialog reservation={moving} onClose={() => setMoving(null)} />
      ) : null}
    </div>
  )
}
