import { cookies } from 'next/headers'
import Link from 'next/link'
import { Card } from '@/components/ui/card'
import { Navbar } from '@/components/navbar'
import InvoiceEditor from '@/components/invoice/invoice-editor'
import { auth } from '@/lib/auth/server'

export const dynamic = 'force-dynamic'

export default async function InvoicePage() {
  const [{ data: session, error }, cookieStore] = await Promise.all([
    auth.getSession(),
    cookies(),
  ])

  if (error) {
    throw new Error(`Unable to verify your session: ${error.message}`)
  }

  const visits = Number.parseInt(
    cookieStore.get('invoice_free_visits')?.value ?? '0',
    10,
  )

  if (!session?.user && Number.isSafeInteger(visits) && visits >= 3) {
    return (
      <div className="min-h-screen bg-[color:var(--background)] text-[color:var(--foreground)]">
        <Navbar />
        <main className="mx-auto flex max-w-3xl justify-center px-6 py-16 sm:px-8">
          <Card className="w-full space-y-5 border-[color:var(--border)] p-8 text-center">
            <h1 className="text-2xl font-semibold">Enjoying Invoice Gen?</h1>
            <p className="text-[color:var(--muted-foreground)]">
              You’ve used your 3 free invoices. Sign in or create an account to
              keep using the invoice generator.
            </p>
            <div className="flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                href="/signin?redirect=/invoice"
                className="rounded-full bg-[color:var(--primary)] px-5 py-2.5 text-sm font-medium text-[color:var(--primary-foreground)]"
              >
                Sign in
              </Link>
              <Link
                href="/signup?redirect=/invoice"
                className="rounded-full border border-[color:var(--border)] px-5 py-2.5 text-sm font-medium"
              >
                Create account
              </Link>
            </div>
          </Card>
        </main>
      </div>
    )
  }

  return <InvoiceEditor />
}
