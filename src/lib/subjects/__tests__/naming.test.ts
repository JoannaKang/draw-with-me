import { describe, expect, it } from 'vitest'

import { ko } from '@/lib/i18n/dictionaries/ko'
import { subjectNameStem } from '../naming'

/**
 * 공개 순간의 이름표가 어느 키를 읽는가 (scratch-loop §6.4).
 *
 * **신규 키 0개**가 이 절의 규격이라, 여기서 하는 일은 고르는 것뿐이다 — 변주가 있으면
 * 그 변주의 이름, 없으면 테마 이름.
 */
describe('subjectNameStem (scratch-loop §6.4)', () => {
  it('reads the theme name when no variation came with the paper', () => {
    expect(subjectNameStem('dinosaur', null)).toBe('subject.dinosaur')
    expect(subjectNameStem('dinosaur')).toBe('subject.dinosaur')
  })

  it('reads the theme name for the plain card — plain is the theme itself (§6.7 P4)', () => {
    expect(subjectNameStem('dinosaur', 'plain')).toBe('subject.dinosaur')
  })

  it('reads the variation name when the paper came from a variation card', () => {
    expect(subjectNameStem('dinosaur', 'football')).toBe('variation.dinosaur.football')
  })

  it('takes the i18n stem itself as well as the slug', () => {
    expect(subjectNameStem('cat', 'variation.cat.hat')).toBe('variation.cat.hat')
  })

  it('falls back to the theme rather than throwing on a slug it does not know', () => {
    expect(subjectNameStem('cat', 'variation.dinosaur.football')).toBe('subject.cat')
    expect(subjectNameStem('cat', 'nonsense')).toBe('subject.cat')
  })

  it('lands on a pair that the dictionary actually has (§6.4 — 신규 키 0개)', () => {
    const stem = subjectNameStem('dinosaur', 'football')
    expect(ko[`${stem}.name`]).toBe('축구하는 공룡')
    expect(ko[`${stem}.nameAlt`]).toBe('Dinosaur playing football')
  })
})
