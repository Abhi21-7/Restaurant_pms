import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  ArrowRight,
  IndianRupee,
  Printer,
  ReceiptText,
  Wallet,
} from 'lucide-react'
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
import {
  createBill,
  getBill,
  getBills,
  getOrders,
  addPayment,
} from '@/lib/restaurant'
import { formatDate, formatDateTime, formatMoney } from '@/lib/format'
import type { BillDetail, OrderSummary, PaymentMode } from '@/lib/types'

const paymentModes: { value: PaymentMode; label: string }[] = [
  { value: 'CASH', label: 'Cash' },
  { value: 'CARD', label: 'Card' },
  { value: 'UPI', label: 'UPI' },
]

function todayIst(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    switch (character) {
      case '&':
        return '&amp;'
      case '<':
        return '&lt;'
      case '>':
        return '&gt;'
      case '"':
        return '&quot;'
      default:
        return '&#39;'
    }
  })
}

function printBill(bill: BillDetail) {
  const rows = bill.items
    .filter((item) => item.status !== 'CANCELLED')
    .map(
      (item) => `<tr>
        <td>${escapeHtml(item.nameSnapshot)}</td>
        <td class="right">${item.quantity}</td>
        <td class="right">${escapeHtml(formatMoney(item.pricePaiseSnapshot))}</td>
        <td class="right">${escapeHtml(formatMoney(item.pricePaiseSnapshot * item.quantity))}</td>
      </tr>`,
    )
    .join('')

  const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>${escapeHtml(bill.invoiceNo)}</title>
<style>
  body { font-family: Inter, Arial, sans-serif; color: #1f2a28; margin: 32px; }
  h1 { font-family: Georgia, serif; font-size: 28px; margin: 0; }
  .muted { color: #6b7773; font-size: 12px; }
  .head { display: flex; justify-content: space-between; gap: 24px; border-bottom: 1px solid #e7e2d8; padding-bottom: 16px; }
  table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 13px; }
  th, td { padding: 8px 6px; border-bottom: 1px solid #e7e2d8; text-align: left; }
  .right { text-align: right; }
  .totals { width: 280px; margin-left: auto; margin-top: 16px; font-size: 13px; }
  .totals div { display: flex; justify-content: space-between; padding: 4px 0; }
  .totals .grand { border-top: 1px solid #1f2a28; margin-top: 6px; padding-top: 8px; font-weight: 700; font-size: 16px; }
  .foot { margin-top: 32px; font-size: 12px; color: #6b7773; }
</style>
</head>
<body>
  <div class="head">
    <div>
      <h1>Restaurant</h1>
      <p class="muted">Hotel dining · GST invoice</p>
    </div>
    <div class="muted">
      <p><strong>${escapeHtml(bill.invoiceNo)}</strong></p>
      <p>${escapeHtml(bill.orderNo)}</p>
      <p>${escapeHtml(formatDateTime(bill.createdAt))}</p>
      <p>${bill.tableNo ? `Table ${bill.tableNo}` : escapeHtml(bill.customerName ?? 'Takeaway')}</p>
    </div>
  </div>
  <table>
    <thead>
      <tr><th>Item</th><th class="right">Qty</th><th class="right">Rate</th><th class="right">Amount</th></tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>
  <div class="totals">
    <div><span>Subtotal</span><span>${escapeHtml(formatMoney(bill.subtotalPaise))}</span></div>
    <div><span>Discount</span><span>− ${escapeHtml(formatMoney(bill.discountPaise))}</span></div>
    <div><span>Service charge</span><span>${escapeHtml(formatMoney(bill.servicePaise))}</span></div>
    <div><span>Tax</span><span>${escapeHtml(formatMoney(bill.taxPaise))}</span></div>
    <div class="grand"><span>Total</span><span>${escapeHtml(formatMoney(bill.totalPaise))}</span></div>
    <div><span>Paid</span><span>${escapeHtml(formatMoney(bill.paidPaise))}</span></div>
    <div><span>Due</span><span>${escapeHtml(formatMoney(bill.duePaise))}</span></div>
  </div>
  <p class="foot">Thank you for dining with us. This is a computer generated invoice.</p>
  <script>window.onload = () => { window.print(); }</script>
</body>
</html>`

  const win = window.open('', '_blank', 'width=900,height=700')
  if (!win) return
  win.document.open()
  win.document.write(html)
  win.document.close()
}

function paymentBadge(status: BillDetail['paymentStatus']) {
  if (status === 'PAID') {
    return 'border-status-ready/30 bg-status-ready/10 text-status-ready'
  }
  if (status === 'PARTIAL') {
    return 'border-status-preparing/30 bg-status-preparing/10 text-status-preparing'
  }
  return 'border-status-cancelled/30 bg-status-cancelled/10 text-status-cancelled'
}

function PaymentForm({ bill }: { bill: BillDetail }) {
  const queryClient = useQueryClient()
  const [amount, setAmount] = useState((bill.duePaise / 100).toFixed(2))
  const [mode, setMode] = useState<PaymentMode>('CASH')
  const [error, setError] = useState<string | null>(null)
  const amountValue = Number(amount)
  const due = bill.duePaise / 100
  const amountValid = Number.isFinite(amountValue) && amountValue > 0 && amountValue <= due

  const mutation = useMutation({
    mutationFn: () =>
      addPayment(bill.id, {
        amountPaise: Math.round(amountValue * 100),
        mode,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['bill', bill.id] })
      void queryClient.invalidateQueries({ queryKey: ['bills'] })
      void queryClient.invalidateQueries({ queryKey: ['orders'] })
      void queryClient.invalidateQueries({ queryKey: ['table-overview'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      setError(null)
    },
    onError: (mutationError) => {
      setError(mutationError instanceof Error ? mutationError.message : 'Unable to record payment')
    },
  })

  if (bill.duePaise <= 0) {
    return (
      <div className="rounded-lg border border-status-ready/30 bg-status-ready/10 px-4 py-3 text-sm text-status-ready">
        This invoice is fully paid.
      </div>
    )
  }

  return (
    <div className="space-y-3 rounded-lg border border-border bg-muted/20 p-3">
      <p className="text-sm font-medium">Record payment</p>
      <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
        <div className="space-y-1.5">
          <Label htmlFor="payment-amount">Amount (Rs.)</Label>
          <Input
            id="payment-amount"
            type="number"
            min={0.01}
            max={due}
            step="0.01"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            aria-invalid={!amountValid}
          />
        </div>
        <div className="space-y-1.5">
          <Label>Mode</Label>
          <div className="flex gap-1.5">
            {paymentModes.map((option) => (
              <Button
                key={option.value}
                type="button"
                size="sm"
                variant={mode === option.value ? 'default' : 'outline'}
                onClick={() => setMode(option.value)}
              >
                {option.label}
              </Button>
            ))}
          </div>
        </div>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <div className="flex justify-end">
        <Button
          onClick={() => mutation.mutate()}
          disabled={mutation.isPending || !amountValid}
        >
          <Wallet className="size-4" strokeWidth={1.5} />
          {mutation.isPending ? 'Saving' : 'Add payment'}
        </Button>
      </div>
    </div>
  )
}

function BillDetailDialog({ billId, onClose }: { billId: string; onClose: () => void }) {
  const billQuery = useQuery({
    queryKey: ['bill', billId],
    queryFn: () => getBill(billId),
  })
  const bill = billQuery.data

  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center gap-2">
            {bill?.invoiceNo ?? 'Invoice'}
            {bill ? (
              <Badge variant="outline" className={paymentBadge(bill.paymentStatus)}>
                {bill.paymentStatus.toLowerCase()}
              </Badge>
            ) : null}
          </DialogTitle>
          <DialogDescription>
            {bill
              ? `${bill.orderNo} · ${bill.tableNo ? `Table ${bill.tableNo}` : bill.customerName ?? 'Takeaway'} · ${formatDate(bill.issuedOn)}`
              : 'Loading invoice'}
          </DialogDescription>
        </DialogHeader>

        {billQuery.isLoading ? (
          <Skeleton className="h-72 w-full" />
        ) : billQuery.isError || !bill ? (
          <p className="py-8 text-center text-sm text-destructive">Could not load this invoice.</p>
        ) : (
          <div className="space-y-4">
            <div className="max-h-[300px] overflow-y-auto rounded-lg border border-border">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 text-left text-xs text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2 font-medium">Item</th>
                    <th className="px-2 py-2 text-right font-medium">Qty</th>
                    <th className="px-3 py-2 text-right font-medium">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {bill.items
                    .filter((item) => item.status !== 'CANCELLED')
                    .map((item) => (
                      <tr key={item.id} className="border-t border-border/70">
                        <td className="px-3 py-2">{item.nameSnapshot}</td>
                        <td className="px-2 py-2 text-right text-muted-foreground">
                          {item.quantity}
                        </td>
                        <td className="px-3 py-2 text-right">
                          {formatMoney(item.pricePaiseSnapshot * item.quantity)}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-1.5 rounded-lg bg-muted/30 px-4 py-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{formatMoney(bill.subtotalPaise)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Discount</span>
                <span>− {formatMoney(bill.discountPaise)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Service charge</span>
                <span>{formatMoney(bill.servicePaise)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Tax</span>
                <span>{formatMoney(bill.taxPaise)}</span>
              </div>
              <Separator className="my-1.5" />
              <div className="flex justify-between font-heading text-lg font-semibold">
                <span>Total</span>
                <span>{formatMoney(bill.totalPaise)}</span>
              </div>
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Paid {formatMoney(bill.paidPaise)}</span>
                <span>Due {formatMoney(bill.duePaise)}</span>
              </div>
            </div>

            {bill.payments.length > 0 ? (
              <div>
                <p className="text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                  Payments
                </p>
                <div className="mt-1.5 space-y-1">
                  {bill.payments.map((payment) => (
                    <div
                      key={payment.id}
                      className="flex justify-between rounded-md border border-border/70 px-3 py-1.5 text-xs"
                    >
                      <span>
                        {payment.receiptNo} · {payment.mode}
                      </span>
                      <span className="font-medium">{formatMoney(payment.amountPaise)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            <PaymentForm key={`${bill.id}-${bill.duePaise}`} bill={bill} />

            <div className="flex justify-between gap-2">
              <Button variant="outline" onClick={() => printBill(bill)}>
                <Printer className="size-4" strokeWidth={1.5} />
                Print
              </Button>
              <Button variant="outline" onClick={onClose}>
                Close
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

function BillFromOrderDialog({
  order,
  onClose,
  onCreated,
}: {
  order: OrderSummary
  onClose: () => void
  onCreated: (billId: string) => void
}) {
  const queryClient = useQueryClient()
  const [discount, setDiscount] = useState('0')
  const [error, setError] = useState<string | null>(null)
  const discountValue = Number(discount)
  const discountValid =
    Number.isFinite(discountValue) &&
    discountValue >= 0 &&
    discountValue <= order.totals.subtotalPaise / 100
  const mutation = useMutation({
    mutationFn: () => createBill(order.id, Math.round(discountValue * 100)),
    onSuccess: (bill) => {
      void queryClient.invalidateQueries({ queryKey: ['bills'] })
      void queryClient.invalidateQueries({ queryKey: ['orders'] })
      void queryClient.invalidateQueries({ queryKey: ['table-overview'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      onCreated(bill.id)
    },
    onError: (mutationError) => {
      setError(mutationError instanceof Error ? mutationError.message : 'Unable to create bill')
    },
  })

  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Create invoice</DialogTitle>
          <DialogDescription>
            {order.orderNo} · {order.table ? `Table ${order.table.number}` : order.customerName}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="rounded-lg bg-muted/40 px-4 py-3">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="font-medium">{formatMoney(order.totals.subtotalPaise)}</span>
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Service charge and tax are calculated from restaurant settings.
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bill-discount">Discount (Rs.)</Label>
            <Input
              id="bill-discount"
              type="number"
              min={0}
              max={order.totals.subtotalPaise / 100}
              step="0.01"
              value={discount}
              onChange={(event) => setDiscount(event.target.value)}
              aria-invalid={!discountValid}
            />
          </div>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              onClick={() => mutation.mutate()}
              disabled={mutation.isPending || !discountValid}
            >
              <ReceiptText className="size-4" strokeWidth={1.5} />
              {mutation.isPending ? 'Creating' : 'Create invoice'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export function BillingPage() {
  const [date, setDate] = useState(todayIst())
  const [page, setPage] = useState(1)
  const [selectedBillId, setSelectedBillId] = useState<string | null>(null)
  const [billingOrder, setBillingOrder] = useState<OrderSummary | null>(null)

  const billsQuery = useQuery({
    queryKey: ['bills', date, page],
    queryFn: () => getBills({ date, page, pageSize: 15 }),
  })
  const tabsQuery = useQuery({
    queryKey: ['orders', 'OPEN'],
    queryFn: () => getOrders({ status: 'OPEN' }),
    refetchInterval: 15000,
  })

  const bills = billsQuery.data?.items ?? []
  const total = billsQuery.data?.total ?? 0
  const pageCount = Math.max(1, Math.ceil(total / 15))
  const openTabs = tabsQuery.data ?? []
  const dayTotal = bills.reduce((sum, bill) => sum + bill.totalPaise, 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.18em] text-gold uppercase">
            Billing
          </p>
          <h1 className="mt-1 font-heading text-3xl font-semibold tracking-tight md:text-4xl">
            Invoices & payments
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Close open tabs, record payments and print guest invoices.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Label htmlFor="billing-date" className="text-xs text-muted-foreground">
            Service date
          </Label>
          <Input
            id="billing-date"
            type="date"
            value={date}
            onChange={(event) => {
              setDate(event.target.value)
              setPage(1)
            }}
            className="w-auto"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent>
            <p className="text-sm text-muted-foreground">Invoices</p>
            <p className="mt-2 font-heading text-3xl font-semibold">{total}</p>
            <p className="mt-1 text-xs text-muted-foreground">Issued on {formatDate(date)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <p className="text-sm text-muted-foreground">Billed on date</p>
            <p className="mt-2 font-heading text-3xl font-semibold">{formatMoney(dayTotal)}</p>
            <p className="mt-1 text-xs text-muted-foreground">Across this page of invoices</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <p className="text-sm text-muted-foreground">Open tabs</p>
            <p className="mt-2 font-heading text-3xl font-semibold">{openTabs.length}</p>
            <p className="mt-1 text-xs text-muted-foreground">Waiting to be billed</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
        <Card>
          <CardHeader>
            <CardTitle>Invoices</CardTitle>
            <CardDescription>Newest first. Open an invoice to collect payment.</CardDescription>
          </CardHeader>
          <CardContent>
            {billsQuery.isLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 6 }).map((_, index) => (
                  <Skeleton key={index} className="h-14 w-full" />
                ))}
              </div>
            ) : billsQuery.isError ? (
              <div className="flex flex-col items-center py-12 text-center">
                <ReceiptText className="size-6 text-muted-foreground" strokeWidth={1.5} />
                <p className="mt-3 font-heading text-lg">Invoices unavailable</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Check the connection and try again.
                </p>
                <Button
                  className="mt-4"
                  variant="outline"
                  onClick={() => void billsQuery.refetch()}
                >
                  Try again
                </Button>
              </div>
            ) : bills.length === 0 ? (
              <div className="flex flex-col items-center py-12 text-center">
                <ReceiptText className="size-6 text-muted-foreground" strokeWidth={1.5} />
                <p className="mt-3 font-heading text-lg">No invoices yet</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Create a bill from an open tab to see it here.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {bills.map((bill) => (
                  <button
                    key={bill.id}
                    type="button"
                    onClick={() => setSelectedBillId(bill.id)}
                    className="flex w-full flex-col gap-2 rounded-lg border border-border px-3 py-3 text-left transition-colors hover:border-primary/40 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium">{bill.invoiceNo}</span>
                        <Badge variant="outline" className={paymentBadge(bill.paymentStatus)}>
                          {bill.paymentStatus.toLowerCase()}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {bill.orderNo} ·{' '}
                        {bill.tableNo ? `Table ${bill.tableNo}` : bill.customerName ?? 'Takeaway'} ·{' '}
                        {formatDate(bill.issuedOn)}
                      </p>
                    </div>
                    <div className="text-left sm:text-right">
                      <p className="font-heading text-lg font-semibold">
                        {formatMoney(bill.totalPaise)}
                      </p>
                      {bill.duePaise > 0 ? (
                        <p className="text-xs text-status-cancelled">
                          Due {formatMoney(bill.duePaise)}
                        </p>
                      ) : (
                        <p className="text-xs text-status-ready">Paid</p>
                      )}
                    </div>
                  </button>
                ))}

                <div className="flex items-center justify-between pt-2">
                  <p className="text-xs text-muted-foreground">
                    Page {page} of {pageCount}
                  </p>
                  <div className="flex gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={page <= 1}
                      onClick={() => setPage((current) => Math.max(1, current - 1))}
                    >
                      <ArrowLeft className="size-3.5" strokeWidth={1.5} />
                      Previous
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={page >= pageCount}
                      onClick={() => setPage((current) => current + 1)}
                    >
                      Next
                      <ArrowRight className="size-3.5" strokeWidth={1.5} />
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Open tabs</CardTitle>
            <CardDescription>Generate an invoice for an open order.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {tabsQuery.isLoading ? (
              Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="h-20 w-full" />
              ))
            ) : tabsQuery.isError ? (
              <div className="py-8 text-center">
                <IndianRupee className="mx-auto size-5 text-muted-foreground" strokeWidth={1.5} />
                <p className="mt-2 text-sm text-muted-foreground">Could not load open tabs.</p>
                <Button
                  className="mt-3"
                  size="sm"
                  variant="outline"
                  onClick={() => void tabsQuery.refetch()}
                >
                  Try again
                </Button>
              </div>
            ) : openTabs.length === 0 ? (
              <div className="py-8 text-center">
                <IndianRupee className="mx-auto size-5 text-muted-foreground" strokeWidth={1.5} />
                <p className="mt-2 text-sm text-muted-foreground">No open tabs.</p>
              </div>
            ) : (
              openTabs.map((order) => (
                <div key={order.id} className="rounded-lg border border-border p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-medium">{order.orderNo}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {order.table ? `Table ${order.table.number}` : order.customerName}
                      </p>
                    </div>
                    <span className="text-sm font-medium">
                      {formatMoney(order.totals.subtotalPaise)}
                    </span>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="mt-2 w-full"
                    onClick={() => setBillingOrder(order)}
                  >
                    <ReceiptText className="size-3.5" strokeWidth={1.5} />
                    Create invoice
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {selectedBillId ? (
        <BillDetailDialog billId={selectedBillId} onClose={() => setSelectedBillId(null)} />
      ) : null}

      {billingOrder ? (
        <BillFromOrderDialog
          order={billingOrder}
          onClose={() => setBillingOrder(null)}
          onCreated={(billId) => {
            setBillingOrder(null)
            setSelectedBillId(billId)
          }}
        />
      ) : null}
    </div>
  )
}
