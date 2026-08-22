import { describe, expect, it } from 'vitest'

import { ko } from '@/lib/i18n/dictionaries/ko'
import { subjectNameStem } from '../naming'

/**
 * 공개 순간의 이름표가 어느 키를 읽는가 (scratch-loop §6.4 · §8.6).
 *
 * 하는 일은 고르는 것뿐이다 — 종이가 가리키는 도안을 카탈로그에서 찾고, 그 도안이
 * 이미 들고 있는 이름 줄기를 내어 준다.
 */
describe('subjectNameStem (scratch-loop §6.4)', () => {
  it('reads the theme name when no variation came with the paper', () => {
    expect(subjectNameStem('cat', null)).toBe('subject.cat')
    expect(subjectNameStem('cat')).toBe('subject.cat')
  })

  it('reads the theme name for the plain card — plain is the theme itself (§6.7 P4)', () => {
    expect(subjectNameStem('flower', 'plain')).toBe('subject.flower')
  })

  /**
   * 대표 공룡만 예외다 (결정 060 — 오너 확답).
   *
   * 기존 긴 목 실작을 「브라키오사우루스」로 부른다: 그림과 이름이 정확히 일치하고,
   * 종 셋과 나란히 설 때 개체 이름이 있어야 이름표가 어휘 노출 장치로 돈다 (§6.4).
   * 무리 이름 "공룡"(`subject.dinosaur`)은 S1a 카드가 계속 부른다.
   */
  it('calls the lead dinosaur by its own name (§8.6 · 결정 060)', () => {
    expect(subjectNameStem('dinosaur', 'plain')).toBe('variation.dinosaur.brachiosaurus')
    expect(subjectNameStem('dinosaur', null)).toBe('variation.dinosaur.brachiosaurus')
  })

  it('reads the species name for the three dinosaur designs (결정 061)', () => {
    expect(subjectNameStem('dinosaur', 'stegosaurus')).toBe(
      'variation.dinosaur.stegosaurus',
    )
    expect(subjectNameStem('dinosaur', 'pteranodon')).toBe('variation.dinosaur.pteranodon')
    expect(subjectNameStem('dinosaur', 'triceratops')).toBe(
      'variation.dinosaur.triceratops',
    )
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
    /* 종 slug도 자기 테마 밖에서는 통하지 않는다 — 고양이는 스테고가 되지 않는다. */
    expect(subjectNameStem('cat', 'stegosaurus')).toBe('subject.cat')
  })

  it('lands on a pair that the dictionary actually has (§6.4)', () => {
    const stem = subjectNameStem('dinosaur', 'football')
    expect(ko[`${stem}.name`]).toBe('축구하는 공룡')
    expect(ko[`${stem}.nameAlt`]).toBe('Dinosaur playing football')

    const species = subjectNameStem('dinosaur', 'stegosaurus')
    expect(ko[`${species}.name`]).toBe('스테고사우루스')
    expect(ko[`${species}.nameAlt`]).toBe('Stegosaurus')
  })
})
