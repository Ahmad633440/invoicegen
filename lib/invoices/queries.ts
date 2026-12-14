import { db } from '@/lib/db'

export function findInvoiceForUser(invoiceId: string, userId: string) {
  return db.invoice.findFirst({
    where: { id: invoiceId, userId },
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
}
