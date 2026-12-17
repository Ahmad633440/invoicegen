import type { InvoiceData } from '@/lib/pdf/invoice-template'
import { roundInvoiceValue } from '@/lib/invoices/format'

export type NormalizedInvoiceData = {
  invoiceTitle: string
  invoiceNumber: string
  logo?: string
  formFor: string
  date: string
  paymentTerms: string
  dueDate: string
  poNumber: string
  billTo: string
  shipTo: string
  items: InvoiceData['items']
  subtotal: number
  tax: number
  discount: number
  shipping: number
  advance: number
  balanceDue: number
  notes: string
  terms: string
  currency: string
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readString(value: unknown): string | null {
  return typeof value === 'string' ? value : null
}

function readAmount(value: unknown, fallback = 0): number | null {
  if (value === undefined) return fallback
  return typeof value === 'number' && Number.isFinite(value)
    ? roundInvoiceValue(value)
    : null
}

function validDate(value: string): boolean {
  if (!value) return true
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = new Date(`${value}T00:00:00.000Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

export function normalizeInvoiceData(value: unknown): NormalizedInvoiceData | null {
  if (!isRecord(value) || !Array.isArray(value.items) || value.items.length > 100) {
    return null
  }

  const invoiceTitle = readString(value.invoiceTitle)
  const invoiceNumber = readString(value.invoiceNumber)
  const formFor = readString(value.formFor)
  const date = readString(value.date)
  const paymentTerms = readString(value.paymentTerms)
  const dueDate = readString(value.dueDate)
  const poNumber = readString(value.poNumber)
  const billTo = readString(value.billTo)
  const shipTo = readString(value.shipTo)
  const notes = readString(value.notes)
  const terms = readString(value.terms)

  if (
    invoiceTitle === null ||
    invoiceNumber === null ||
    formFor === null ||
    date === null ||
    paymentTerms === null ||
    dueDate === null ||
    poNumber === null ||
    billTo === null ||
    shipTo === null ||
    notes === null ||
    terms === null ||
    !validDate(date) ||
    !validDate(dueDate)
  ) {
    return null
  }

  const logo = value.logo
  if (
    logo !== undefined &&
    (typeof logo !== 'string' ||
      !logo.startsWith('data:image/') ||
      logo.length > 1_000_000)
  ) {
    return null
  }

  const items: InvoiceData['items'] = []
  for (const rawItem of value.items) {
    if (!isRecord(rawItem)) return null
    const description = readString(rawItem.description)
    const quantity = readAmount(rawItem.quantity)
    const rate = readAmount(rawItem.rate)

    if (
      description === null ||
      quantity === null ||
      rate === null ||
      quantity <= 0 ||
      rate < 0
    ) {
      return null
    }

    const amount = roundInvoiceValue(quantity * rate)
    if (!Number.isFinite(amount)) return null

    items.push({
      description,
      quantity,
      rate,
      amount,
    })
  }

  if (items.length === 0) return null

  const tax = readAmount(value.tax)
  const discount = readAmount(value.discount)
  const shipping = readAmount(value.shipping)
  const advance = readAmount(value.advance)

  if (
    tax === null ||
    discount === null ||
    shipping === null ||
    advance === null ||
    tax < 0 ||
    discount < 0 ||
    shipping < 0 ||
    advance < 0
  ) {
    return null
  }

  const subtotal = roundInvoiceValue(
    items.reduce((total, item) => total + item.amount, 0),
  )
  const balanceDue = roundInvoiceValue(
    Math.max(subtotal + tax + shipping - discount - advance, 0),
  )
  if (!Number.isFinite(subtotal) || !Number.isFinite(balanceDue)) return null

  return {
    invoiceTitle,
    invoiceNumber: invoiceNumber || '0001',
    ...(typeof logo === 'string' ? { logo } : {}),
    formFor,
    date,
    paymentTerms,
    dueDate,
    poNumber,
    billTo,
    shipTo,
    items,
    subtotal,
    tax,
    discount,
    shipping,
    advance,
    balanceDue,
    notes,
    terms,
    currency: 'PKR',
  }
}

type DecimalValue = number | { toString(): string }

type InvoiceRecordForData = {
  data: unknown
  invoiceNumber: string
  title: string | null
  invoiceFor: string | null
  date: Date
  dueDate: Date | null
  paymentTerms: string | null
  poNumber: string | null
  billTo: string | null
  shipTo: string | null
  notes: string | null
  terms: string | null
  advance: DecimalValue
  client: { name: string }
  items: Array<{
    description: string
    quantity: DecimalValue
    rate: DecimalValue
    amount: DecimalValue
  }>
}

export function invoiceRecordToData(record: InvoiceRecordForData): NormalizedInvoiceData {
  const snapshot = normalizeInvoiceData(record.data)
  if (snapshot) return snapshot

  const items = record.items.map(item => ({
    description: item.description,
    quantity: Number(item.quantity),
    rate: Number(item.rate),
    amount: Number(item.amount),
  }))

  const fallback = normalizeInvoiceData({
    invoiceTitle: record.title || 'Invoice',
    invoiceNumber: record.invoiceNumber,
    formFor: record.invoiceFor || '',
    date: record.date.toISOString().slice(0, 10),
    paymentTerms: record.paymentTerms || '',
    dueDate: record.dueDate?.toISOString().slice(0, 10) || '',
    poNumber: record.poNumber || '',
    billTo: record.billTo || record.client.name,
    shipTo: record.shipTo || '',
    notes: record.notes || '',
    terms: record.terms || '',
    items: items.length > 0 ? items : [{ description: 'Item', quantity: 1, rate: 0, amount: 0 }],
    advance: Number(record.advance),
    currency: 'PKR',
  })

  if (!fallback) {
    throw new Error('Stored invoice has invalid data and cannot be displayed.')
  }

  return fallback
}

export function invoiceDataFingerprint(value: unknown): string | null {
  const normalized = normalizeInvoiceData(value)
  return normalized ? JSON.stringify(normalized) : null
}
