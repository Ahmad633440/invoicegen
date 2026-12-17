export function roundInvoiceValue(value: number): number {
  return Number(value.toFixed(1))
}

export function formatInvoiceValue(value: number): string {
  return roundInvoiceValue(value).toFixed(1)
}

export function formatInvoiceMoney(value: number): string {
  return `PKR ${formatInvoiceValue(value)}`
}
