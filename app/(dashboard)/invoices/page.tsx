import Link from 'next/link'
import { redirect } from 'next/navigation'
import { DownloadInvoiceButton } from '@/components/invoice/download-invoice-button'
import { Navbar } from '@/components/navbar'
import { Card } from '@/components/ui/card'
import { getCurrentUserRecord } from '@/lib/auth/current-user'
import { db } from '@/lib/db'
import { invoiceRecordToData } from '@/lib/invoices/data'
import { formatInvoiceMoney } from '@/lib/invoices/format'

export const dynamic = 'force-dynamic'

function formatDate(date: Date) {
  return new Intl.DateTimeFormat('en', {
    dateStyle: 'medium',
  }).format(date)
}

export default async function InvoiceHistoryPage() {
  const user = await getCurrentUserRecord()
  if (!user) redirect('/signin?redirect=/invoices')

  const invoices = await db.invoice.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'desc' },
    include: {
      client: { select: { name: true } },
      items: {
        select: {
          description: true,
          quantity: true,
          rate: true,
          amount: true,
        },
      },
    },
  })

  return (
    <div className="min-h-screen bg-[color:var(--background)] text-[color:var(--foreground)]">
      <Navbar />
      <main className="mx-auto max-w-7xl px-6 py-10 sm:px-8">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.18em] text-[color:var(--primary)]">
              Your workspace
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight">Invoice history</h1>
            <p className="mt-2 text-[color:var(--muted-foreground)]">
              Your saved invoices, with the newest first.
            </p>
          </div>
          <Link
            href="/invoice"
            className="inline-flex h-10 items-center justify-center rounded-full bg-[color:var(--primary)] px-5 text-sm font-medium text-[color:var(--primary-foreground)] transition hover:opacity-90"
          >
            Create invoice
          </Link>
        </div>

        {invoices.length === 0 ? (
          <Card className="space-y-3 p-8 text-center">
            <h2 className="text-xl font-semibold">No saved invoices yet</h2>
            <p className="text-sm text-[color:var(--muted-foreground)]">
              Your invoices will appear here after you generate them.
            </p>
          </Card>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {invoices.map(invoice => {
              const data = invoiceRecordToData(invoice)
              return (
                <Card key={invoice.id} className="flex flex-col gap-5 p-6">
                  <div className="min-w-0">
                    <Link
                      href={`/invoices/${invoice.id}`}
                      className="block truncate text-lg font-semibold transition hover:text-[color:var(--primary)]"
                    >
                      {data.invoiceTitle || 'Invoice'} {data.invoiceNumber ? `#${data.invoiceNumber}` : ''}
                    </Link>
                    <p className="mt-1 truncate text-sm text-[color:var(--muted-foreground)]">
                      {data.billTo || invoice.client.name}
                    </p>
                  </div>
                  <dl className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <dt className="text-[color:var(--muted-foreground)]">Created</dt>
                      <dd className="mt-1 font-medium">{formatDate(invoice.createdAt)}</dd>
                    </div>
                    <div>
                      <dt className="text-[color:var(--muted-foreground)]">Invoice date</dt>
                      <dd className="mt-1 font-medium">
                        {data.date ? formatDate(new Date(`${data.date}T00:00:00`)) : 'Not set'}
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-[color:var(--muted-foreground)]">Balance due</dt>
                      <dd className="mt-1 font-semibold">
                        {formatInvoiceMoney(data.balanceDue)}
                      </dd>
                    </div>
                  </dl>
                  <div className="mt-auto flex items-center justify-between gap-3 border-t border-[color:var(--border)] pt-4">
                    <Link
                      href={`/invoices/${invoice.id}`}
                      className="text-sm font-medium text-[color:var(--primary)] hover:underline"
                    >
                      View invoice
                    </Link>
                    <DownloadInvoiceButton data={data} />
                  </div>
                </Card>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}
