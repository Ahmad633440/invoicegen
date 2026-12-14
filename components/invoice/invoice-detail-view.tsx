'use client'

import Link from 'next/link'
import dynamic from 'next/dynamic'
import { DownloadInvoiceButton } from '@/components/invoice/download-invoice-button'
import { Card } from '@/components/ui/card'
import { InvoicePDF, type InvoiceData } from '@/lib/pdf/invoice-template'

const PDFViewer = dynamic(
  () => import('@react-pdf/renderer').then(module => module.PDFViewer),
  {
    ssr: false,
    loading: () => (
      <div className="grid h-[78vh] place-items-center text-sm text-[color:var(--muted-foreground)]">
        Preparing invoice preview…
      </div>
    ),
  },
)

type Props = {
  invoiceId: string
  data: InvoiceData
}

export function InvoiceDetailView({ invoiceId, data }: Props) {
  return (
    <main className="mx-auto max-w-7xl px-6 py-8 sm:px-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/invoices"
            className="text-sm font-medium text-[color:var(--primary)] hover:underline"
          >
            ← Invoice history
          </Link>
          <h1 className="mt-3 text-2xl font-semibold">
            {data.invoiceTitle || 'Invoice'} {data.invoiceNumber ? `#${data.invoiceNumber}` : ''}
          </h1>
          <p className="mt-1 text-sm text-[color:var(--muted-foreground)]">
            This saved invoice stays unchanged. Editing it creates a separate copy.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href={`/invoices/${invoiceId}/edit`}
            className="inline-flex h-9 items-center justify-center rounded-lg border border-[color:var(--border)] bg-[color:var(--card)] px-4 text-sm font-medium text-[color:var(--foreground)] transition hover:bg-[color:var(--secondary)]"
          >
            Edit as new invoice
          </Link>
          <DownloadInvoiceButton data={data} />
        </div>
      </div>
      <Card className="p-3 sm:p-5">
        <PDFViewer style={{ width: '100%', height: '78vh' }}>
          <InvoicePDF data={data} />
        </PDFViewer>
      </Card>
    </main>
  )
}
