'use client'

import { Navbar } from '@/components/navbar'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import Link from 'next/link'
import { useMemo, useRef, useState } from 'react'
import InvoicePreview from '@/components/invoice/InvoicePreview'
import { type InvoiceData } from '@/lib/pdf/invoice-template'
import { saveInvoiceAction } from '@/actions/invoices'
import {
  invoiceDataFingerprint,
  normalizeInvoiceData,
} from '@/lib/invoices/data'
import {
  formatInvoiceMoney,
  formatInvoiceValue,
  roundInvoiceValue,
} from '@/lib/invoices/format'

type LineItem = {
  id: string
  description: string
  quantity: number
  rate: number
}

const DEFAULT_ITEM: LineItem = {
  id: crypto.randomUUID(),
  description: '',
  quantity: 1,
  rate: 0,
}

type Props = {
  initialData?: InvoiceData
}

const InvoicePage = ({ initialData }: Props) => {
  const [invoiceTitle, setInvoiceTitle] = useState(initialData?.invoiceTitle ?? 'Invoice')
  const [invoiceNumber, setInvoiceNumber] = useState(initialData?.invoiceNumber ?? '')
  const [formFor, setFormFor] = useState(initialData?.formFor ?? '')
  const [date, setDate] = useState(initialData?.date ?? '')
  const [paymentTerms, setPaymentTerms] = useState(initialData?.paymentTerms ?? '')
  const [dueDate, setDueDate] = useState(initialData?.dueDate ?? '')
  const [poNumber, setPoNumber] = useState(initialData?.poNumber ?? '')
  const [billTo, setBillTo] = useState(initialData?.billTo ?? '')
  const [shipTo, setShipTo] = useState(initialData?.shipTo ?? '')
  const [notes, setNotes] = useState(initialData?.notes ?? '')
  const [terms, setTerms] = useState(initialData?.terms ?? '')
  const [lineItems, setLineItems] = useState<LineItem[]>(
    initialData?.items.map(item => ({
      ...item,
      quantity: roundInvoiceValue(item.quantity),
      rate: roundInvoiceValue(item.rate),
      id: crypto.randomUUID(),
    })) ?? [{ ...DEFAULT_ITEM, id: crypto.randomUUID() }],
  )
  const [logoPreview, setLogoPreview] = useState<string | null>(initialData?.logo ?? null)
  const [logoError, setLogoError] = useState<string | null>(null)
  const [advance, setAdvance] = useState(
    roundInvoiceValue(initialData?.advance ?? 0),
  )
  const [isSaving, setIsSaving] = useState(false)
  const [saveNotice, setSaveNotice] = useState<{
    message: string
    signInRequired?: boolean
    invoiceId?: string
  } | null>(null)

  const invoiceItems = useMemo(
    () =>
      lineItems.map(item => {
        const quantity = roundInvoiceValue(item.quantity)
        const rate = roundInvoiceValue(item.rate)

        return {
          description: item.description || 'Item',
          quantity,
          rate,
          amount: roundInvoiceValue(quantity * rate),
        }
      }),
    [lineItems],
  )

  const subtotal = useMemo(
    () =>
      roundInvoiceValue(
        invoiceItems.reduce((sum, item) => sum + item.amount, 0),
      ),
    [invoiceItems],
  )

  const roundedAdvance = roundInvoiceValue(advance)
  const balanceDue = roundInvoiceValue(
    Math.max(
      subtotal +
        roundInvoiceValue(initialData?.tax ?? 0) +
        roundInvoiceValue(initialData?.shipping ?? 0) -
        roundInvoiceValue(initialData?.discount ?? 0) -
        roundedAdvance,
      0,
    ),
  )

  const [previewOpen, setPreviewOpen] = useState(false)

  const invoiceData = useMemo<InvoiceData>(() => ({
    invoiceTitle: invoiceTitle || 'Invoice',
    invoiceNumber: invoiceNumber || '0001',
    logo: logoPreview || undefined,
    formFor,
    date,
    paymentTerms,
    dueDate,
    poNumber,
    billTo: billTo || formFor,
    shipTo,
    notes,
    terms,
    currency: 'PKR',
    tax: roundInvoiceValue(initialData?.tax ?? 0),
    discount: roundInvoiceValue(initialData?.discount ?? 0),
    shipping: roundInvoiceValue(initialData?.shipping ?? 0),
    items: invoiceItems,
    subtotal,
    advance: roundedAdvance,
    balanceDue,
  }), [
    initialData,
    invoiceTitle,
    invoiceNumber,
    date,
    paymentTerms,
    dueDate,
    poNumber,
    billTo,
    formFor,
    shipTo,
    notes,
    terms,
    subtotal,
    roundedAdvance,
    balanceDue,
    invoiceItems,
    logoPreview,
  ])
  const lastSavedFingerprint = useRef(invoiceDataFingerprint(initialData))

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    if (file.size > 700 * 1024) {
      setLogoError('Logo must be 700KB or smaller.')
      setLogoPreview(null)
      return
    }

    setLogoError(null)
    const reader = new FileReader()
    reader.onload = () => {
      setLogoPreview(reader.result as string)
    }
    reader.readAsDataURL(file)
  }

  const updateLineItem = (id: string, values: Partial<LineItem>) => {
    setLineItems(current =>
      current.map(item => (item.id === id ? { ...item, ...values } : item)),
    )
  }

  const addLineItem = () => {
    setLineItems(current => [...current, { ...DEFAULT_ITEM, id: crypto.randomUUID() }])
  }

  const removeLineItem = (id: string) => {
    setLineItems(current => current.filter(item => item.id !== id))
  }

  const handleProceed = async () => {
    if (isSaving) return

    const normalizedData = normalizeInvoiceData(invoiceData)
    const fingerprint = invoiceDataFingerprint(normalizedData)
    if (!normalizedData || !fingerprint) {
      setSaveNotice({
        message: 'Please check the invoice fields and try again.',
      })
      setPreviewOpen(true)
      return
    }

    if (fingerprint !== lastSavedFingerprint.current) {
      setIsSaving(true)
      setSaveNotice(null)
      try {
        const result = await saveInvoiceAction(normalizedData)
        if (result.success) {
          lastSavedFingerprint.current = fingerprint
          setSaveNotice({
            message: 'Invoice saved to your history.',
            invoiceId: result.id,
          })
        } else {
          setSaveNotice({
            message: result.message,
            signInRequired: result.signInRequired,
          })
        }
      } catch (error) {
        setSaveNotice({
          message:
            error instanceof Error
              ? `Unable to save invoice: ${error.message}`
              : 'Unable to save invoice. Please try again.',
        })
      } finally {
        setIsSaving(false)
        setPreviewOpen(true)
      }
      return
    }

    setSaveNotice(null)
    setPreviewOpen(true)
  }

  return (
    <div className="min-h-screen bg-[color:var(--background)] text-[color:var(--foreground)]">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl px-3 py-6 sm:px-8 sm:py-8">
        <div className="space-y-6">
          {initialData ? (
            <Card className="flex flex-col gap-2 border-[color:var(--border)] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
              <p className="text-sm text-[color:var(--muted-foreground)]">
                You are editing a copy. The saved original stays unchanged; any changes you generate are saved as a new invoice.
              </p>
              <Link
                href="/invoices"
                className="shrink-0 text-sm font-medium text-[color:var(--primary)] hover:underline"
              >
                Back to history
              </Link>
            </Card>
          ) : null}
          <Card className="border-[color:var(--border)] p-4 sm:p-6">
            <div className="grid gap-6 lg:grid-cols-[1.4fr_0.6fr] lg:items-end">
              <div className="space-y-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <Label htmlFor="invoiceTitle">Invoice heading</Label>
                    <Input
                      id="invoiceTitle"
                      value={invoiceTitle}
                      onChange={event => setInvoiceTitle(event.target.value)}
                      placeholder="Invoice"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <Label htmlFor="invoiceNumber">Invoice no.</Label>
                    <Input
                      id="invoiceNumber"
                      value={invoiceNumber}
                      onChange={event => setInvoiceNumber(event.target.value)}
                      placeholder="#00123"
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="formFor">Who is this invoice for?</Label>
                  <Input
                    id="formFor"
                    value={formFor}
                    onChange={event => setFormFor(event.target.value)}
                    placeholder="Client, project, or purpose"
                  />
                </div>
              </div>

              <div className="space-y-3 rounded-3xl border border-[color:var(--border)] bg-[color:var(--card)] p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <Label htmlFor="logoUpload">Logo</Label>
                    <p className="text-sm text-[color:var(--muted-foreground)]">Upload PNG/JPG, max 700KB</p>
                  </div>
                  <input
                    id="logoUpload"
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="w-full min-w-0 cursor-pointer rounded-2xl border border-[color:var(--border)] bg-[color:var(--card)] px-3 py-2 text-sm text-[color:var(--foreground)] shadow-sm transition hover:border-[color:var(--ring)] sm:max-w-[220px]"
                  />
                </div>
                <div className="mt-2 min-h-[96px] overflow-hidden rounded-3xl border border-dashed border-[color:var(--border)] bg-[color:var(--card)] p-3 text-center">
                  {logoPreview ? (
                    <img src={logoPreview} alt="Logo preview" className="mx-auto h-24 object-contain" />
                  ) : (
                    <p className="text-sm text-[color:var(--muted-foreground)]">No logo uploaded yet</p>
                  )}
                </div>
                {logoError ? <p className="text-sm text-rose-600">{logoError}</p> : null}
              </div>
            </div>
          </Card>

          <Card className="border-[color:var(--border)] p-4 sm:p-6">
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="date">Date</Label>
                    <Input id="date" type="date" value={date} onChange={event => setDate(event.target.value)} />
                  </div>
                  <div>
                    <Label htmlFor="paymentTerms">Payment Terms</Label>
                    <Input
                      id="paymentTerms"
                      value={paymentTerms}
                      onChange={event => setPaymentTerms(event.target.value)}
                      placeholder="e.g. Net 30"
                    />
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="dueDate">Due Date</Label>
                    <Input id="dueDate" type="date" value={dueDate} onChange={event => setDueDate(event.target.value)} />
                  </div>
                  <div>
                    <Label htmlFor="poNumber">PO Number</Label>
                    <Input id="poNumber" value={poNumber} onChange={event => setPoNumber(event.target.value)} placeholder="PO-" />
                  </div>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="billTo">Bill To</Label>
                  <textarea
                    id="billTo"
                    value={billTo}
                    onChange={event => setBillTo(event.target.value)}
                    rows={5}
                    className="w-full min-w-0 max-w-full resize-y rounded-2xl border border-[color:var(--border)] bg-[color:var(--card)] px-3 py-2 text-sm [overflow-wrap:anywhere] shadow-sm transition focus:border-[color:var(--ring)] focus:ring-2 focus:ring-[color:var(--ring)]/10"
                    placeholder="Client name, address, email"
                  />
                </div>
                <div>
                  <Label htmlFor="shipTo">Ship To</Label>
                  <textarea
                    id="shipTo"
                    value={shipTo}
                    onChange={event => setShipTo(event.target.value)}
                    rows={5}
                    className="w-full min-w-0 max-w-full resize-y rounded-2xl border border-[color:var(--border)] bg-[color:var(--card)] px-3 py-2 text-sm [overflow-wrap:anywhere] shadow-sm transition focus:border-[color:var(--ring)] focus:ring-2 focus:ring-[color:var(--ring)]/10"
                    placeholder="Shipping address or contact"
                  />
                </div>
              </div>
            </div>
          </Card>

          <Card className="border-[color:var(--border)] p-4 sm:p-6">
            <div className="flex items-center justify-between gap-4 border-b border-[color:var(--border)] pb-4">
              <div>
                <h2 className="text-lg font-semibold">Items</h2>
                <p className="text-sm text-[color:var(--muted-foreground)]">Add invoice line items and amounts.</p>
              </div>
              <Button type="button" variant="outline" onClick={addLineItem}>
                + Add line
              </Button>
            </div>
            <div className="mt-6 overflow-hidden rounded-3xl border border-[color:var(--border)] bg-[color:var(--card)]">
              <div className="hidden grid-cols-[3fr_1fr_1fr_1fr_auto] gap-4 border-b border-[color:var(--border)] px-4 py-3 text-sm font-medium uppercase tracking-[0.12em] text-[color:var(--muted-foreground)] md:grid">
                <div>Item</div>
                <div>Quantity</div>
                <div>Rate</div>
                <div>Amount (PKR)</div>
                <div className="sr-only">Remove</div>
              </div>
              <div className="space-y-3 p-4">
                {lineItems.map((item, index) => (
                  <div key={item.id} className="grid min-w-0 grid-cols-2 items-end gap-3 rounded-3xl bg-[color:var(--card)] p-3 shadow-sm md:grid-cols-[3fr_1fr_1fr_1fr_auto] md:gap-4 md:p-4">
                    <div className="col-span-2 min-w-0 md:col-span-1">
                      <Label htmlFor={`description-${item.id}`} className="mb-1 block text-xs text-[color:var(--muted-foreground)] md:hidden">
                        Item
                      </Label>
                      <Input
                        id={`description-${item.id}`}
                        value={item.description}
                        onChange={event => updateLineItem(item.id, { description: event.target.value })}
                        placeholder={`Description ${index + 1}`}
                      />
                    </div>
                    <div className="min-w-0">
                      <Label htmlFor={`quantity-${item.id}`} className="mb-1 block text-xs text-[color:var(--muted-foreground)] md:hidden">
                        Quantity
                      </Label>
                      <Input
                        id={`quantity-${item.id}`}
                        type="number"
                        min={1}
                        step={0.1}
                        value={item.quantity}
                        onChange={event => updateLineItem(item.id, { quantity: Number(event.target.value) || 1 })}
                        onBlur={event => updateLineItem(item.id, { quantity: roundInvoiceValue(Number(event.target.value) || 1) })}
                      />
                    </div>
                    <div className="min-w-0">
                      <Label htmlFor={`rate-${item.id}`} className="mb-1 block text-xs text-[color:var(--muted-foreground)] md:hidden">
                        Rate
                      </Label>
                      <Input
                        id={`rate-${item.id}`}
                        type="number"
                        min={0}
                        step={0.1}
                        value={item.rate}
                        onChange={event => updateLineItem(item.id, { rate: Number(event.target.value) || 0 })}
                        onBlur={event => updateLineItem(item.id, { rate: roundInvoiceValue(Number(event.target.value) || 0) })}
                      />
                    </div>
                    <div className="col-span-2 min-w-0 md:col-span-1">
                      <Label htmlFor={`amount-${item.id}`} className="mb-1 block text-xs text-[color:var(--muted-foreground)] md:hidden">
                        Amount (PKR)
                      </Label>
                      <Input
                        id={`amount-${item.id}`}
                        value={formatInvoiceValue(invoiceItems[index].amount)}
                        readOnly
                      />
                    </div>
                    <div className="col-span-2 flex justify-end md:col-span-1 md:block">
                      {lineItems.length > 1 ? (
                        <Button type="button" variant="destructive" onClick={() => removeLineItem(item.id)}>
                          ×
                        </Button>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Card>

          <Card className="border-[color:var(--border)] p-4 sm:p-6">
            <div className="grid gap-6 lg:grid-cols-[1.4fr_0.6fr]">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="notes">Notes</Label>
                  <textarea
                    id="notes"
                    value={notes}
                    onChange={event => setNotes(event.target.value)}
                    rows={5}
                    className="w-full min-w-0 max-w-full resize-y rounded-2xl border border-[color:var(--border)] bg-[color:var(--card)] px-3 py-2 text-sm [overflow-wrap:anywhere] shadow-sm transition focus:border-[color:var(--ring)] focus:ring-2 focus:ring-[color:var(--ring)]/10"
                    placeholder="Add any notes for the invoice here"
                  />
                </div>
                <div>
                  <Label htmlFor="terms">Terms</Label>
                  <textarea
                    id="terms"
                    value={terms}
                    onChange={event => setTerms(event.target.value)}
                    rows={5}
                    className="w-full min-w-0 max-w-full resize-y rounded-2xl border border-[color:var(--border)] bg-[color:var(--card)] px-3 py-2 text-sm [overflow-wrap:anywhere] shadow-sm transition focus:border-[color:var(--ring)] focus:ring-2 focus:ring-[color:var(--ring)]/10"
                    placeholder="Payment terms, delivery terms, or special conditions"
                  />
                </div>
              </div>
              <div className="min-w-0 rounded-3xl border border-[color:var(--border)] bg-[color:var(--card)] p-4 sm:p-5">
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3 text-sm text-[color:var(--muted-foreground)]">
                    <span>Subtotal</span>
                    <span className="min-w-0 break-all text-right">{formatInvoiceMoney(subtotal)}</span>
                  </div>
                  <div className="flex flex-col gap-2 text-sm text-[color:var(--muted-foreground)] sm:flex-row sm:items-center sm:justify-between">
                    <Label htmlFor="advance">Advance</Label>
                    <Input
                      id="advance"
                      type="number"
                      min={0}
                      step={0.1}
                      value={advance}
                      onChange={event => setAdvance(Number(event.target.value))}
                      onBlur={event => setAdvance(roundInvoiceValue(Number(event.target.value) || 0))}
                      className="w-full sm:max-w-[140px]"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-3 border-t border-[color:var(--border)] pt-4 text-base font-semibold">
                    <span>Balance</span>
                    <span className="min-w-0 break-all text-right">{formatInvoiceMoney(balanceDue)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3 text-sm text-[color:var(--muted-foreground)]">
                    <span>Balance Due</span>
                    <span className="min-w-0 break-all text-right">{formatInvoiceMoney(balanceDue)}</span>
                  </div>
                  <Button type="button" className="w-full" onClick={handleProceed} disabled={isSaving}>
                    {isSaving ? 'Saving…' : 'Proceed'}
                  </Button>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </main>

      <InvoicePreview
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        data={invoiceData}
        saveNotice={saveNotice}
      />

    </div>
  )
}

export default InvoicePage