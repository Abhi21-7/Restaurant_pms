import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ExternalLink, LayoutGrid, Pencil, Plus, Printer } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { useAuth } from '@/components/auth/AuthProvider'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { createTable, getTables, updateTable, type TableInput } from '@/lib/restaurant'
import type { RestaurantTable } from '@/lib/types'

interface TableFormProps {
  table?: RestaurantTable
  onClose: () => void
}

function TableForm({ table, onClose }: TableFormProps) {
  const queryClient = useQueryClient()
  const [number, setNumber] = useState(table?.number ?? 1)
  const [capacity, setCapacity] = useState(table?.capacity ?? 2)
  const [section, setSection] = useState(table?.section ?? 'Indoor')
  const [active, setActive] = useState(table?.active ?? true)
  const [error, setError] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: (input: TableInput) =>
      table ? updateTable(table.id, input) : createTable(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['tables'] })
      onClose()
    },
  })

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    if (!Number.isFinite(number) || number < 1) {
      setError('Enter a valid table number')
      return
    }
    if (!Number.isFinite(capacity) || capacity < 1) {
      setError('Enter a valid seat count')
      return
    }
    if (!section.trim()) {
      setError('Enter a section')
      return
    }
    mutation.mutate(
      {
        number,
        capacity,
        section: section.trim(),
        active,
      },
      {
        onError: (mutationError) => {
          setError(
            mutationError instanceof Error ? mutationError.message : 'Unable to save table',
          )
        },
      },
    )
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="table-number">Table number</Label>
          <Input
            id="table-number"
            type="number"
            min={1}
            value={number}
            onChange={(event) => setNumber(Number(event.target.value))}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="table-capacity">Seats</Label>
          <Input
            id="table-capacity"
            type="number"
            min={1}
            max={30}
            value={capacity}
            onChange={(event) => setCapacity(Number(event.target.value))}
            required
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="table-section">Section</Label>
        <Input
          id="table-section"
          value={section}
          onChange={(event) => setSection(event.target.value)}
          placeholder="Indoor"
          required
        />
      </div>

      <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3 py-3">
        <div>
          <Label htmlFor="table-active">Active</Label>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Inactive tables cannot receive QR orders.
          </p>
        </div>
        <Switch id="table-active" checked={active} onCheckedChange={setActive} />
      </div>

      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      <div className="flex justify-end gap-2 pt-1">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? 'Saving' : 'Save table'}
        </Button>
      </div>
    </form>
  )
}

export function TablesPage() {
  const { user } = useAuth()
  const canManage = user?.role === 'ADMIN'
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingTable, setEditingTable] = useState<RestaurantTable | null>(null)

  const tablesQuery = useQuery({
    queryKey: ['tables'],
    queryFn: getTables,
  })

  const tables = tablesQuery.data ?? []
  const activeTables = tables.filter((table) => table.active)

  function openNew() {
    setEditingTable(null)
    setDialogOpen(true)
  }

  function openEdit(table: RestaurantTable) {
    setEditingTable(table)
    setDialogOpen(true)
  }

  return (
    <div className="space-y-6">
      <div className="print-hide flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.18em] text-gold uppercase">
            Floor
          </p>
          <h1 className="mt-1 font-heading text-3xl font-semibold tracking-tight md:text-4xl">
            Tables
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Seating, sections and the QR codes guests scan to order.
          </p>
        </div>
        {canManage ? (
          <Button size="lg" onClick={openNew}>
            <Plus className="size-4" strokeWidth={1.5} />
            Add table
          </Button>
        ) : null}
      </div>

      <Card className="print-card">
        <CardHeader className="no-print">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>QR codes</CardTitle>
              <CardDescription>
                Three codes per row when printed. Each code opens the guest ordering page.
              </CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="size-4" strokeWidth={1.5} />
              Print QR codes
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {tablesQuery.isLoading ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="h-44 w-full" />
              ))}
            </div>
          ) : tablesQuery.isError ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <div className="flex size-12 items-center justify-center rounded-full bg-muted">
                <LayoutGrid className="size-5 text-muted-foreground" strokeWidth={1.5} />
              </div>
              <p className="mt-3 font-heading text-lg">QR codes unavailable</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Could not load tables for the guest links.
              </p>
              <Button
                className="mt-4"
                variant="outline"
                onClick={() => void tablesQuery.refetch()}
              >
                Try again
              </Button>
            </div>
          ) : activeTables.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <div className="flex size-12 items-center justify-center rounded-full bg-muted">
                <LayoutGrid className="size-5 text-muted-foreground" strokeWidth={1.5} />
              </div>
              <p className="mt-3 font-heading text-lg">No active tables</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Add a table to generate its guest QR code.
              </p>
            </div>
          ) : (
            <div className="print-sheet grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {activeTables.map((table) => (
                <div
                  key={table.id}
                  className="qr-card flex flex-col items-center rounded-xl border border-border bg-card px-3 py-4 text-center"
                >
                  <p className="font-heading text-lg font-semibold">Table {table.number}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {table.section} · {table.capacity} seats
                  </p>
                  <div className="mt-3 rounded-lg bg-white p-2">
                    <QRCodeSVG
                      value={`${window.location.origin}/t/${table.qrToken}`}
                      size={112}
                      level="M"
                      fgColor="#1f2a28"
                      bgColor="#ffffff"
                    />
                  </div>
                  <p className="mt-2 text-[10px] text-muted-foreground">Scan to view menu & order</p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="print-hide overflow-hidden">
        <CardHeader>
          <CardTitle>Floor list</CardTitle>
          <CardDescription>{tables.length} tables configured.</CardDescription>
        </CardHeader>
        <CardContent className="px-0">
          {tablesQuery.isLoading ? (
            <div className="space-y-2 px-4">
              {Array.from({ length: 6 }).map((_, index) => (
                <Skeleton key={index} className="h-11 w-full" />
              ))}
            </div>
          ) : tablesQuery.isError ? (
            <p className="px-4 py-10 text-center text-sm text-muted-foreground">
              Could not load tables. Please refresh.
            </p>
          ) : tables.length === 0 ? (
            <div className="flex flex-col items-center px-4 py-10 text-center">
              <LayoutGrid className="size-5 text-muted-foreground" strokeWidth={1.5} />
              <p className="mt-2 font-heading text-lg">No tables yet</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Add the first table to start taking QR orders.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Table</TableHead>
                  <TableHead>Section</TableHead>
                  <TableHead className="text-right">Seats</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Guest link</TableHead>
                  <TableHead className="pr-4 text-right">Edit</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tables.map((table) => (
                  <TableRow key={table.id}>
                    <TableCell className="pl-4 font-medium">Table {table.number}</TableCell>
                    <TableCell className="text-muted-foreground">{table.section}</TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {table.capacity}
                    </TableCell>
                    <TableCell>
                      {table.active ? (
                        <Badge
                          variant="outline"
                          className="border-status-ready/30 bg-status-ready/10 text-status-ready"
                        >
                          Active
                        </Badge>
                      ) : (
                        <Badge variant="secondary">Inactive</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <a
                        href={`/t/${table.qrToken}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline"
                      >
                        Open menu
                        <ExternalLink className="size-3.5" strokeWidth={1.5} />
                      </a>
                    </TableCell>
                    <TableCell className="pr-4 text-right">
                      {canManage ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEdit(table)}
                          aria-label={`Edit table ${table.number}`}
                        >
                          <Pencil className="size-3.5" strokeWidth={1.5} />
                          Edit
                        </Button>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open)
          if (!open) setEditingTable(null)
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingTable ? 'Edit table' : 'New table'}</DialogTitle>
            <DialogDescription>
              A QR token is generated automatically for every table.
            </DialogDescription>
          </DialogHeader>
          <TableForm
            key={editingTable?.id ?? 'new'}
            table={editingTable ?? undefined}
            onClose={() => setDialogOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  )
}
