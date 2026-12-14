import { notFound, redirect } from 'next/navigation'
import { InvoiceDetailView } from '@/components/invoice/invoice-detail-view'
import { Navbar } from '@/components/navbar'
import { getCurrentUserRecord } from '@/lib/auth/current-user'
import { invoiceRecordToData } from '@/lib/invoices/data'
import { findInvoiceForUser } from '@/lib/invoices/queries'

export const dynamic = 'force-dynamic'

export default async function InvoiceDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const [{ id }, user] = await Promise.all([params, getCurrentUserRecord()])
  if (!user) redirect(`/signin?redirect=${encodeURIComponent(`/invoices/${id}`)}`)

  const invoice = await findInvoiceForUser(id, user.id)
  if (!invoice) notFound()

  return (
    <div className="min-h-screen bg-[color:var(--background)] text-[color:var(--foreground)]">
      <Navbar />
      <InvoiceDetailView invoiceId={invoice.id} data={invoiceRecordToData(invoice)} />
    </div>
  )
}
