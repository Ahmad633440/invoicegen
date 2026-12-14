'use client'

import { useState } from 'react'
import { pdf } from '@react-pdf/renderer'
import { Button } from '@/components/ui/button'
import { InvoicePDF, type InvoiceData } from '@/lib/pdf/invoice-template'

type Props = {
  data: InvoiceData
  className?: string
}

export function DownloadInvoiceButton({ data, className }: Props) {
  const [isBusy, setIsBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleDownload() {
    setIsBusy(true)
    setError(null)

    try {
      const blob = await pdf(<InvoicePDF data={data} />).toBlob()
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      const safeNumber = data.invoiceNumber.replace(/[^\w.-]+/g, '-') || 'invoice'
      link.href = url
      link.download = `invoice-${safeNumber}.pdf`
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
    } catch (downloadError) {
      setError(
        downloadError instanceof Error
          ? downloadError.message
          : 'Unable to prepare the invoice PDF.',
      )
    } finally {
      setIsBusy(false)
    }
  }

  return (
    <div>
      <Button
        type="button"
        variant="outline"
        className={className}
        onClick={handleDownload}
        disabled={isBusy}
      >
        {isBusy ? 'Preparing…' : 'Download PDF'}
      </Button>
      {error ? <p role="alert" className="mt-2 text-sm text-rose-600">{error}</p> : null}
    </div>
  )
}
