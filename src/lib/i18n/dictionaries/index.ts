import type { Locale } from '../locales'
import { enGB } from './en-GB'
import { ko, type Messages } from './ko'

export const dictionaries: Record<Locale, Messages> = {
  ko,
  'en-GB': enGB,
}

export type { MessageKey, Messages } from './ko'
