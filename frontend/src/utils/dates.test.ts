import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { formatDueDate, isDueToday, isOverdue, parseDateOnly, todayDateOnly } from './dates'

describe('parseDateOnly', () => {
  it('parses as a local date, not UTC midnight', () => {
    const date = parseDateOnly('2026-07-20')

    // In any timezone west of UTC, `new Date('2026-07-20')` would report the 19th.
    expect(date.getFullYear()).toBe(2026)
    expect(date.getMonth()).toBe(6)
    expect(date.getDate()).toBe(20)
  })
})

describe('formatDueDate', () => {
  it('renders the same calendar day that was stored', () => {
    expect(formatDueDate('2026-01-01')).toContain('1')
    expect(formatDueDate('2026-01-01')).toContain('2026')
  })
})

describe('due date status', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 6, 14, 23, 30)) // July 14, 2026, late evening local
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('todayDateOnly uses the local calendar day', () => {
    expect(todayDateOnly()).toBe('2026-07-14')
  })

  it('a task due yesterday is overdue', () => {
    expect(isOverdue('2026-07-13', false)).toBe(true)
  })

  it('a task due today is not overdue, it is due today', () => {
    expect(isOverdue('2026-07-14', false)).toBe(false)
    expect(isDueToday('2026-07-14', false)).toBe(true)
  })

  it('a task due tomorrow is neither', () => {
    expect(isOverdue('2026-07-15', false)).toBe(false)
    expect(isDueToday('2026-07-15', false)).toBe(false)
  })

  it('completed tasks are never flagged', () => {
    expect(isOverdue('2020-01-01', true)).toBe(false)
    expect(isDueToday(todayDateOnly(), true)).toBe(false)
  })

  it('tasks without a due date are never flagged', () => {
    expect(isOverdue(null, false)).toBe(false)
    expect(isDueToday(null, false)).toBe(false)
  })
})
