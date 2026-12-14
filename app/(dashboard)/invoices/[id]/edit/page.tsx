import { notFound, redirect } from 'next/navigation'
import InvoiceEditor from '@/components/invoice/invoice-editor'
import { getCurrentUserRecord } from '@/lib/auth/current-user'
import { invoiceRecordToData } from '@/lib/invoices/data'
import { findInvoiceForUser } from '@/lib/invoices/queries'

export const dynamic = 'force-dynamic'

export default async function EditInvoicePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const [{ id }, user] = await Promise.all([params, getCurrentUserRecord()])
  if (!user) {
    redirect(`/signin?redirect=${encodeURIComponent(`/invoices/${id}/edit`)}`)
  }

  const invoice = await findInvoiceForUser(id, user.id)
  if (!invoice) notFound()

  return <InvoiceEditor key={invoice.id} initialData={invoiceRecordToData(invoice)} />
}
