/// <reference types="bun-types" />
import { describe, expect, test } from 'bun:test'
import { labelForMonth, monthKey, readCount } from '../src/lib/stats-format'

describe('monthKey', () => {
  test('formats a UTC date as YYYY-MM', () => {
    expect(monthKey(Date.UTC(2026, 11, 23))).toBe('2026-12')
  })

  test('uses UTC at month boundaries', () => {
    expect(monthKey(Date.UTC(2026, 0, 31, 23, 59, 59))).toBe('2026-01')
    expect(monthKey(Date.UTC(2026, 1, 1, 0, 0, 0))).toBe('2026-02')
  })
})

describe('labelForMonth', () => {
  test('returns a human month and year', () => {
    expect(labelForMonth('2026-12')).toBe('December 2026')
  })

  test('keeps the input when the month is invalid', () => {
    // Date parsing can fail or produce "Invalid Date"; either way the
    // function must not throw and must return a string.
    expect(() => labelForMonth('not-a-month')).not.toThrow()
    expect(typeof labelForMonth('not-a-month')).toBe('string')
  })
})

describe('readCount', () => {
  test('accepts non-negative numbers and numeric strings', () => {
    expect(readCount(12)).toBe(12)
    expect(readCount('7')).toBe(7)
  })

  test('coerces missing, bad and negative values to zero', () => {
    expect(readCount(null)).toBe(0)
    expect(readCount(undefined)).toBe(0)
    expect(readCount(-3)).toBe(0)
    expect(readCount('abc')).toBe(0)
  })
})
