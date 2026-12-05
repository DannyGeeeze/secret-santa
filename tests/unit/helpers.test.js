// Unit tests for the app's small helpers. Run with:  npm test
import { describe, expect, it } from 'vitest'
import { avatarColor, firstName, initials, money, shortDate } from '../../src/lib/format'
import { cleanWish, MAX_WISH_LENGTH } from '../../src/lib/wishlist'
import { formatCode, normalizeCode } from '../../src/lib/groups'

describe('format', () => {
  it('shows dates as "Dec 24", whatever the time zone, and nothing when unset', () => {
    expect(shortDate('2026-12-24')).toBe('Dec 24')
    expect(shortDate('2027-01-01')).toBe('Jan 1')
    expect(shortDate(undefined)).toBe('')
    expect(shortDate('')).toBe('')
  })

  it('makes initials from names and emails', () => {
    expect(initials('Sam Rivera')).toBe('SR')
    expect(initials('Priya')).toBe('P')
    expect(initials('jordan.lee@example.com')).toBe('JL')
    expect(initials('')).toBe('?')
    expect(initials(null)).toBe('?')
  })

  it('takes the first name', () => {
    expect(firstName('  Sam   Rivera ')).toBe('Sam')
    expect(firstName('')).toBe('')
  })

  it('formats money with commas', () => {
    expect(money(50)).toBe('$50')
    expect(money(1500)).toBe('$1,500')
    expect(money(0)).toBe('$0')
  })

  it('gives everyone a steady avatar color', () => {
    expect(avatarColor('sam')).toBe(avatarColor('sam'))
    expect(avatarColor(undefined)).toMatch(/^#/)
  })
})

describe('join codes', () => {
  it('cleans up whatever people type', () => {
    expect(normalizeCode(' k7q-2mx ')).toBe('K7Q2MX')
    expect(normalizeCode('K7Q2MXEXTRA')).toBe('K7Q2MX')
    expect(normalizeCode(null)).toBe('')
  })

  it('shows codes as ABC-123', () => {
    expect(formatCode('K7Q2MX')).toBe('K7Q-2MX')
    expect(formatCode('K7')).toBe('K7')
  })
})

describe('wish list items', () => {
  it('trims spaces and caps the length', () => {
    expect(cleanWish('  wool   socks \n')).toBe('wool socks')
    expect(cleanWish('x'.repeat(500))).toHaveLength(MAX_WISH_LENGTH)
  })
})
