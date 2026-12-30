export function localDateString(date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function isValidDateRange(startDate: string, endDate: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(startDate) &&
    /^\d{4}-\d{2}-\d{2}$/.test(endDate) &&
    !Number.isNaN(Date.parse(`${startDate}T00:00:00Z`)) &&
    !Number.isNaN(Date.parse(`${endDate}T00:00:00Z`)) &&
    endDate >= startDate
}
