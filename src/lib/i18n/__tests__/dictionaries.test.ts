import { describe, expect, it } from 'vitest'

import { dictionaries } from '../dictionaries'
import { LOCALES } from '../locales'

const koKeys = Object.keys(dictionaries.ko).sort()

describe('dictionaries', () => {
  it.each(LOCALES)('%s has exactly the same keys as ko', (locale) => {
    expect(Object.keys(dictionaries[locale]).sort()).toEqual(koKeys)
  })

  it.each(LOCALES)('%s has no empty strings', (locale) => {
    const blank = Object.entries(dictionaries[locale])
      .filter(([, value]) => value.trim() === '')
      .map(([key]) => key)
    expect(blank).toEqual([])
  })
})
