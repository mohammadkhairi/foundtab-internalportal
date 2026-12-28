/** Convert cents integer to display string with comma separator: 150000 → "1,500.00" */
export function centsToRm(cents: number | null | undefined): string {
  if (cents == null) return '0.00'
  return (cents / 100).toLocaleString('en-MY', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}
