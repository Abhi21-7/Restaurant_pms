import { useState, type FormEvent } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { CalendarDays, CheckCircle2, Clock, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { formatDate } from '@/lib/format'
import { createPublicReservation, getAvailability } from '@/lib/restaurant'
import type { ReservationSummary } from '@/lib/types'
import { cn } from '@/lib/utils'

function todayIst(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
}

export function BookPage() {
  const [date, setDate] = useState(todayIst())
  const [partySize, setPartySize] = useState(2)
  const [startTime, setStartTime] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [confirmed, setConfirmed] = useState<ReservationSummary | null>(null)

  const availabilityQuery = useQuery({
    queryKey: ['public-availability', date, partySize],
    queryFn: () => getAvailability(date, partySize),
    enabled: Boolean(date) && partySize > 0,
  })

  const mutation = useMutation({
    mutationFn: () =>
      createPublicReservation({
        date,
        startTime,
        partySize,
        name: name.trim(),
        phone: phone.trim(),
        notes: notes.trim() || undefined,
      }),
    onSuccess: (reservation) => {
      setConfirmed(reservation)
      setError(null)
    },
    onError: (mutationError) => {
      setError(mutationError instanceof Error ? mutationError.message : 'Unable to reserve')
    },
  })

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    if (!date) {
      setError('Choose a date')
      return
    }
    if (!Number.isInteger(partySize) || partySize < 1 || partySize > 30) {
      setError('Choose between 1 and 30 guests')
      return
    }
    if (!startTime) {
      setError('Choose a time')
      return
    }
    if (!name.trim()) {
      setError('Enter your name')
      return
    }
    if (phone.trim().length < 6) {
      setError('Enter a valid phone number')
      return
    }
    mutation.mutate()
  }

  if (confirmed) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-background px-4 py-10">
        <Card className="w-full max-w-lg">
          <CardHeader className="items-center text-center">
            <div className="mb-2 flex size-12 items-center justify-center rounded-full bg-status-ready/10">
              <CheckCircle2 className="size-6 text-status-ready" strokeWidth={1.5} />
            </div>
            <CardTitle className="text-2xl">Table reserved</CardTitle>
            <CardDescription>
              We look forward to hosting you, {confirmed.customerName}.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-xl border border-border bg-muted/30 p-4">
              <p className="text-[11px] font-semibold tracking-[0.16em] text-gold uppercase">
                {confirmed.reservationNo}
              </p>
              <p className="mt-1 font-heading text-2xl">
                {formatDate(confirmed.date, 'long')}
              </p>
              <div className="mt-3 flex flex-wrap gap-4 text-sm text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <Clock className="size-3.5" strokeWidth={1.5} />
                  {confirmed.startTime} – {confirmed.endTime}
                </span>
                <span className="flex items-center gap-1.5">
                  <Users className="size-3.5" strokeWidth={1.5} />
                  {confirmed.partySize} guests
                </span>
                <span className="flex items-center gap-1.5">
                  <CalendarDays className="size-3.5" strokeWidth={1.5} />
                  Table {confirmed.tableNo}
                </span>
              </div>
            </div>
            <p className="text-center text-xs text-muted-foreground">
              Please arrive a few minutes early. Call the restaurant if your plans change.
            </p>
            <Button
              variant="outline"
              className="w-full"
              onClick={() => {
                setConfirmed(null)
                setStartTime('')
                setNotes('')
              }}
            >
              Book another table
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-svh bg-background px-4 py-8 sm:py-14">
      <div className="mx-auto max-w-3xl">
        <div className="text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-[11px] text-muted-foreground">
            <span className="size-1.5 rounded-full bg-gold" />
            Hotel dining
          </span>
          <h1 className="mt-4 font-heading text-3xl font-semibold tracking-tight sm:text-5xl">
            Reserve a table
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Choose a 30-minute seating, share a few details and we&apos;ll keep the table ready.
          </p>
        </div>

        <Card className="mt-8">
          <CardContent className="pt-6">
            <form className="space-y-6" onSubmit={handleSubmit}>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="book-date">Date</Label>
                  <Input
                    id="book-date"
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
                  <Label htmlFor="book-party">Guests</Label>
                  <Input
                    id="book-party"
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
                  <Label>Available times</Label>
                  <span className="text-[11px] text-muted-foreground">
                    {availabilityQuery.data
                      ? `${availabilityQuery.data.durationMinutes} minute seating`
                      : 'Loading slots'}
                  </span>
                </div>

                {availabilityQuery.isLoading ? (
                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                    {Array.from({ length: 12 }).map((_, index) => (
                      <Skeleton key={index} className="h-9 w-full" />
                    ))}
                  </div>
                ) : availabilityQuery.isError ? (
                  <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                    Could not load availability. Try another date.
                  </p>
                ) : (availabilityQuery.data?.slots ?? []).length === 0 ? (
                  <p className="rounded-lg border border-dashed border-border px-3 py-6 text-center text-sm text-muted-foreground">
                    No slots left for this day. Try tomorrow.
                  </p>
                ) : (
                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                    {(availabilityQuery.data?.slots ?? []).map((slot) => (
                      <button
                        key={slot.time}
                        type="button"
                        disabled={!slot.available}
                        onClick={() => setStartTime(slot.time)}
                        className={cn(
                          'rounded-lg border px-2 py-2 text-sm font-medium transition-colors',
                          startTime === slot.time
                            ? 'border-primary bg-primary text-primary-foreground'
                            : slot.available
                              ? 'border-border bg-card hover:border-primary/40'
                              : 'cursor-not-allowed border-border/60 bg-muted/40 text-muted-foreground line-through',
                        )}
                      >
                        {slot.time}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="book-name">Your name</Label>
                  <Input
                    id="book-name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Full name"
                    autoComplete="name"
                    maxLength={80}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="book-phone">Phone</Label>
                  <Input
                    id="book-phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    placeholder="Mobile number"
                    minLength={6}
                    maxLength={20}
                    pattern="[0-9+()\- ]{6,20}"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="book-notes">Notes</Label>
                <Textarea
                  id="book-notes"
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  rows={2}
                  placeholder="Birthday, window seat, allergies"
                />
              </div>

              {error ? <p className="text-sm text-destructive">{error}</p> : null}

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-muted-foreground">
                  {startTime
                    ? `${partySize} guests · ${formatDate(date)} at ${startTime}`
                    : 'Select a time to continue'}
                </p>
                <Button type="submit" size="lg" disabled={mutation.isPending || !startTime}>
                  {mutation.isPending ? 'Reserving' : 'Reserve table'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
