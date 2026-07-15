// Due dates are calendar dates (yyyy-MM-dd) with no time or timezone.
// Never feed them to `new Date(string)` directly: that parses as UTC midnight,
// which shifts the displayed day for anyone west of Greenwich.

export function parseDateOnly(value: string): Date {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function formatDueDate(value: string): string {
  return parseDateOnly(value).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

/** Today as a yyyy-MM-dd string in the user's local timezone. */
export function todayDateOnly(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

export function isOverdue(dueDate: string | null, isCompleted: boolean): boolean {
  if (dueDate === null || isCompleted) {
    return false
  }
  return dueDate < todayDateOnly()
}

export function isDueToday(dueDate: string | null, isCompleted: boolean): boolean {
  if (dueDate === null || isCompleted) {
    return false
  }
  return dueDate === todayDateOnly()
}
