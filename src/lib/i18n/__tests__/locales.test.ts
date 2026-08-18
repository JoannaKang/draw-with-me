import { describe, expect, it } from 'vitest'

import { DEFAULT_LOCALE, isLocale, resolveLocale } from '../locales'

describe('resolveLocale', () => {
  it('matches Korean device languages', () => {
    expect(resolveLocale(['ko-KR', 'en-US'])).toBe('ko')
  })

  it('maps any English variant onto en-GB', () => {
    expect(resolveLocale(['en-US'])).toBe('en-GB')
    expect(resolveLocale(['EN'])).toBe('en-GB')
  })

  it('honours the order the device gives', () => {
    expect(resolveLocale(['en-AU', 'ko'])).toBe('en-GB')
  })

  it('falls back to the default when nothing is supported', () => {
    expect(resolveLocale(['fr-FR'])).toBe(DEFAULT_LOCALE)
    expect(resolveLocale([])).toBe(DEFAULT_LOCALE)
  })
})

describe('isLocale', () => {
  it('accepts supported tags only', () => {
    expect(isLocale('ko')).toBe(true)
    expect(isLocale('en-GB')).toBe(true)
    expect(isLocale('en-US')).toBe(false)
    expect(isLocale(null)).toBe(false)
  })
})
