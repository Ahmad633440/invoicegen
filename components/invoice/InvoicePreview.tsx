import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { PDFViewer, pdf } from '@react-pdf/renderer'
import { InvoicePDF, type InvoiceData } from '@/lib/pdf/invoice-template'

type Props = {
  open: boolean
  onClose: () => void
  data: InvoiceData
  saveNotice?: {
    message: string
    signInRequired?: boolean
    invoiceId?: string
  } | null
}

export default function InvoicePreview({ open, onClose, data, saveNotice }: Props) {
  const [isPdfBusy, setIsPdfBusy] = useState(false)

  useEffect(() => {
    if (!open) return

    const mobileViewport = window.matchMedia('(max-width: 639px)')
    const root = document.documentElement
    const body = document.body
    const originalRootOverflowX = root.style.overflowX
    const originalBodyOverflowX = body.style.overflowX

    function syncHorizontalOverflow() {
      const overflow = mobileViewport.matches ? 'hidden' : ''
      root.style.overflowX = overflow || originalRootOverflowX
      body.style.overflowX = overflow || originalBodyOverflowX
    }

    syncHorizontalOverflow()
    mobileViewport.addEventListener('change', syncHorizontalOverflow)

    return () => {
      mobileViewport.removeEventListener('change', syncHorizontalOverflow)
      root.style.overflowX = originalRootOverflowX
      body.style.overflowX = originalBodyOverflowX
    }
  }, [open])

  async function generatePdfBlob(data: InvoiceData) {
    setIsPdfBusy(true)
    try {
      return await pdf(<InvoicePDF data={data} />).toBlob()
    } finally {
      setIsPdfBusy(false)
    }
  }

  async function handleDownloadPDF() {
    const blob = await generatePdfBlob(data)
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `invoice-${data.invoiceNumber || 'invoice'}.pdf`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 10000)
  }

  async function handlePrintPDF() {
    const blob = await generatePdfBlob(data)
    const url = URL.createObjectURL(blob)
    window.open(url, '_blank')
    setTimeout(() => URL.revokeObjectURL(url), 10000)
  }

  if (!open) return null

  return (
   <div
  className="fixed inset-0 z-[100] flex items-center justify-center overflow-x-hidden overflow-y-auto bg-[color:var(--popover)]/60 p-1 backdrop-blur-sm sm:p-4"
  role="dialog"
  aria-modal="true"
  aria-label="Invoice preview"
>
  <Card className="flex max-h-[calc(100dvh-1rem)] w-full max-w-6xl min-w-0 flex-col overflow-hidden p-0 shadow-[0_32px_80px_rgba(15,23,42,0.18)] sm:h-[calc(100dvh-2rem)]">
    {/* Header: Mobile-tightened, desktop unchanged */}
    <div className="z-10 flex min-w-0 shrink-0 flex-col gap-2.5 border-b border-[color:var(--border)] bg-[color:var(--card)] px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-6 sm:py-4">
      <div className="min-w-0">
        <h2 className="truncate text-lg font-semibold sm:text-2xl">Invoice Preview</h2>
        <p className="break-words text-xs text-[color:var(--muted-foreground)] sm:text-sm">
          Preview the final A4 invoice before downloading or printing.
        </p>
      </div>
      <div className="grid w-full min-w-0 grid-cols-3 gap-1.5 sm:flex sm:w-auto sm:shrink-0 sm:gap-2">
        <Button type="button" variant="outline" size="sm" className="min-w-0 px-2 max-sm:shrink max-sm:px-1 max-sm:text-[11px] sm:px-4 sm:py-2" onClick={onClose}>
          Close
        </Button>
        <Button
          type="button"
          size="sm"
          className="min-w-0 px-2 max-sm:shrink max-sm:px-1 max-sm:text-[11px] sm:px-4 sm:py-2"
          onClick={handleDownloadPDF}
          disabled={isPdfBusy}
        >
          {isPdfBusy ? 'Wait...' : 'Download'}
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="min-w-0 px-2 max-sm:shrink max-sm:px-1 max-sm:text-[11px] sm:px-4 sm:py-2"
          onClick={handlePrintPDF}
          disabled={isPdfBusy}
        >
          Print
        </Button>
      </div>
    </div>

    {/* Body */}
    <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-x-hidden overflow-y-auto p-3 sm:p-6">
      {saveNotice ? (
        <div
          role={saveNotice.signInRequired ? 'alert' : 'status'}
          className="mb-3 min-w-0 shrink-0 rounded-xl border border-[color:var(--border)] bg-[color:var(--secondary)] px-3.5 py-2.5 text-xs sm:mb-4 sm:px-4 sm:py-3 sm:text-sm"
        >
          <p className="break-words">{saveNotice.message}</p>
          {saveNotice.signInRequired ? (
            <Link
              href="/signin?redirect=/invoice"
              className="mt-1 inline-block font-medium text-[color:var(--primary)] hover:underline"
            >
              Sign in to save this invoice
            </Link>
          ) : null}
          {saveNotice.invoiceId ? (
            <Link
              href={`/invoices/${saveNotice.invoiceId}`}
              className="mt-1 inline-block font-medium text-[color:var(--primary)] hover:underline"
            >
              View saved invoice
            </Link>
          ) : null}
        </div>
      ) : null}

      {/* Mobile invoice preview uses HTML instead of the PDF iframe to avoid its narrow-screen scaling issue. */}
      <div className="min-w-0 flex-1 overflow-hidden rounded-xl border border-[color:var(--border)] bg-white text-slate-900 shadow-sm sm:hidden">
        <div className="min-w-0 space-y-4 p-3">
          <div className="flex min-w-0 items-start justify-between gap-2 border-b border-slate-200 pb-3">
            {data.logo ? (
              <Image
                src={data.logo}
                alt="Invoice logo"
                width={80}
                height={48}
                unoptimized
                className="max-h-12 max-w-20 shrink-0 object-contain"
              />
            ) : (
              <div className="h-10 w-16 shrink-0 rounded border border-dashed border-slate-300" />
            )}
            <div className="min-w-0 text-right">
              <h3 className="break-words text-sm font-semibold uppercase">
                {data.invoiceTitle || 'Invoice'}
              </h3>
              <p className="break-all text-xs text-slate-500">
                #{data.invoiceNumber || '0001'}
              </p>
            </div>
          </div>

          <div className="grid min-w-0 grid-cols-2 gap-3 text-xs">
            <div className="min-w-0 space-y-2">
              <div>
                <p className="font-medium uppercase text-slate-500">Bill to</p>
                <p className="break-words">{data.billTo || data.formFor || '—'}</p>
              </div>
              {data.shipTo ? (
                <div>
                  <p className="font-medium uppercase text-slate-500">Ship to</p>
                  <p className="break-words">{data.shipTo}</p>
                </div>
              ) : null}
            </div>
            <div className="min-w-0 space-y-2 text-right">
              <div>
                <p className="font-medium uppercase text-slate-500">Date</p>
                <p className="break-words">{data.date || '—'}</p>
              </div>
              {data.dueDate ? (
                <div>
                  <p className="font-medium uppercase text-slate-500">Due date</p>
                  <p className="break-words">{data.dueDate}</p>
                </div>
              ) : null}
              {data.paymentTerms ? (
                <p className="break-words text-slate-600">{data.paymentTerms}</p>
              ) : null}
              {data.poNumber ? (
                <p className="break-words text-slate-600">PO: {data.poNumber}</p>
              ) : null}
            </div>
          </div>

          {data.formFor ? (
            <p className="break-words text-xs text-slate-600">For: {data.formFor}</p>
          ) : null}

          <div className="min-w-0 text-xs">
            <div className="flex min-w-0 justify-between gap-2 bg-slate-900 px-2 py-2 font-medium text-white">
              <span>Item</span>
              <span className="shrink-0">Amount</span>
            </div>
            {data.items.map((item, index) => (
              <div
                key={`${item.description}-${index}`}
                className="min-w-0 border-b border-slate-200 px-2 py-2"
              >
                <div className="flex min-w-0 items-start justify-between gap-2">
                  <span className="min-w-0 flex-1 break-words">
                    {item.description || 'Item'}
                  </span>
                  <span className="max-w-[45%] shrink-0 break-all text-right">
                    {data.currency || 'PKR'} {item.amount.toFixed(2)}
                  </span>
                </div>
                <p className="mt-1 break-words text-[10px] text-slate-500">
                  Qty: {item.quantity} · Rate: {data.currency || 'PKR'} {item.rate.toFixed(2)}
                </p>
              </div>
            ))}
          </div>

          <div className="ml-auto w-full max-w-52 space-y-1.5 text-xs">
            <div className="flex min-w-0 justify-between gap-2">
              <span className="text-slate-500">Subtotal</span>
              <span className="break-all text-right">{data.currency || 'PKR'} {data.subtotal.toFixed(2)}</span>
            </div>
            {data.discount ? (
              <div className="flex min-w-0 justify-between gap-2">
                <span className="text-slate-500">Discount</span>
                <span className="break-all text-right">-{data.currency || 'PKR'} {data.discount.toFixed(2)}</span>
              </div>
            ) : null}
            {data.tax ? (
              <div className="flex min-w-0 justify-between gap-2">
                <span className="text-slate-500">Tax</span>
                <span className="break-all text-right">{data.currency || 'PKR'} {data.tax.toFixed(2)}</span>
              </div>
            ) : null}
            {data.shipping ? (
              <div className="flex min-w-0 justify-between gap-2">
                <span className="text-slate-500">Shipping</span>
                <span className="break-all text-right">{data.currency || 'PKR'} {data.shipping.toFixed(2)}</span>
              </div>
            ) : null}
            {data.advance ? (
              <div className="flex min-w-0 justify-between gap-2">
                <span className="text-slate-500">Advance paid</span>
                <span className="break-all text-right">-{data.currency || 'PKR'} {data.advance.toFixed(2)}</span>
              </div>
            ) : null}
            <div className="flex min-w-0 justify-between gap-2 border-t border-slate-300 pt-2 font-semibold">
              <span>Balance due</span>
              <span className="break-all text-right">{data.currency || 'PKR'} {data.balanceDue.toFixed(2)}</span>
            </div>
          </div>

          {data.notes || data.terms ? (
            <div className="grid min-w-0 grid-cols-2 gap-3 border-t border-slate-200 pt-3 text-xs">
              {data.notes ? (
                <div className="min-w-0">
                  <p className="font-medium uppercase text-slate-500">Notes</p>
                  <p className="break-words">{data.notes}</p>
                </div>
              ) : null}
              {data.terms ? (
                <div className="min-w-0">
                  <p className="font-medium uppercase text-slate-500">Terms</p>
                  <p className="break-words">{data.terms}</p>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      {/* Desktop / Tablet (>= 640px): Original PDFViewer preserved */}
      <div className="hidden min-h-0 flex-1 flex-col overflow-hidden rounded-[28px] border border-[color:var(--border)] bg-[color:var(--secondary)] p-3 shadow-[0_18px_60px_rgba(15,23,42,0.12)] sm:flex">
        <PDFViewer
          className="h-full w-full flex-1 rounded-[20px] border-0"
          style={{
            width: '100%',
            height: '100%',
          }}
        >
          <InvoicePDF data={data} />
        </PDFViewer>
      </div>
    </div>
  </Card>
</div>
  )
}
