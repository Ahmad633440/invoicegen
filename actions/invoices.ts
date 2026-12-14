'use server'

import { revalidatePath } from 'next/cache'
import { Prisma } from '@/lib/generated/prisma/client'
import { getCurrentUserRecord } from '@/lib/auth/current-user'
import { db } from '@/lib/db'
import { normalizeInvoiceData } from '@/lib/invoices/data'

export type SaveInvoiceResult =
  | { success: true; id: string }
  | { success: false; message: string; signInRequired?: boolean }

export async function saveInvoiceAction(value: unknown): Promise<SaveInvoiceResult> {
  const user = await getCurrentUserRecord()
  if (!user) {
    return {
      success: false,
      message: 'Sign in to save invoices to your history.',
      signInRequired: true,
    }
  }

  const invoiceData = normalizeInvoiceData(value)
  if (!invoiceData) {
    return { success: false, message: 'Invoice details are invalid. Please review them and try again.' }
  }

  const invoiceDate = invoiceData.date
    ? new Date(`${invoiceData.date}T00:00:00.000Z`)
    : new Date()
  const dueDate = invoiceData.dueDate
    ? new Date(`${invoiceData.dueDate}T00:00:00.000Z`)
    : null

  if (
    Number.isNaN(invoiceDate.getTime()) ||
    (dueDate !== null && Number.isNaN(dueDate.getTime()))
  ) {
    return { success: false, message: 'Enter valid invoice and due dates before saving.' }
  }

  const clientName =
    invoiceData.billTo.split(/\r?\n/, 1)[0]?.trim() ||
    invoiceData.formFor.trim() ||
    'Invoice client'

  const savedInvoice = await db.invoice.create({
    data: {
      user: { connect: { id: user.id } },
      client: {
        create: {
          name: clientName,
          user: { connect: { id: user.id } },
        },
      },
      invoiceNumber: invoiceData.invoiceNumber,
      title: invoiceData.invoiceTitle,
      invoiceFor: invoiceData.formFor,
      date: invoiceDate,
      dueDate,
      paymentTerms: invoiceData.paymentTerms || null,
      poNumber: invoiceData.poNumber || null,
      billTo: invoiceData.billTo || null,
      shipTo: invoiceData.shipTo || null,
      notes: invoiceData.notes || null,
      terms: invoiceData.terms || null,
      advance: new Prisma.Decimal(invoiceData.advance),
      data: invoiceData,
      items: {
        create: invoiceData.items.map(item => ({
          description: item.description,
          quantity: new Prisma.Decimal(item.quantity),
          rate: new Prisma.Decimal(item.rate),
          amount: new Prisma.Decimal(item.amount),
        })),
      },
    },
    select: { id: true },
  })

  revalidatePath('/invoices')
  return { success: true, id: savedInvoice.id }
}
