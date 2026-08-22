import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { dictionaries } from '../dictionaries'
import {
  CRAYON_COLOURS,
  crayonNameAltKey,
  crayonNameKey,
} from '@/lib/paint/palette'
import { PRESET_MINUTES } from '@/lib/session/durations'
import { CATEGORIES, CATEGORY_SLUGS, designsOf } from '@/lib/subjects/categories'
import { THEMES } from '@/lib/subjects/themes'
import { VARIATIONS } from '@/lib/subjects/variations'

/**
 * 죽은 키 0 — 사전에만 있고 화면에는 없는 문구를 남기지 않는다 (CLAUDE.md 규칙 3).
 *
 * 사전은 화면의 목록이지 창고가 아니다. 지워진 화면의 문구가 남아 있으면 다음 사람이
 * 그것을 "아직 어딘가 쓰이는 말"로 읽고, 두 언어를 나란히 고쳐 나가는 비용이 계속 붙는다.
 *
 * 키가 살아 있다는 것은 둘 중 하나다:
 *
 *   ① 소스 어딘가에 **그 문자열 그대로** 적혀 있다 (`t('subject.heading')`)
 *   ② 카탈로그를 도는 **템플릿**이 그것을 만들어 낸다 (`` t(`category.${slug}.name`) ``)
 *
 * ②는 값의 출처가 카탈로그(테마·카테고리·도안·프리셋)라 여기서 같은 카탈로그를 돌아
 * 그대로 만들어 본다 — 문자열을 정규식으로 뭉뚱그리면 `subject.*.question` 같은 죽은
 * 가지도 `${stem}.name` 패턴에 걸려 살아 있는 것처럼 보인다.
 */

const SRC = join(import.meta.dirname, '../../../')
const SKIP = new Set(['dictionaries'])

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry)
    if (statSync(path).isDirectory()) return SKIP.has(entry) ? [] : sources(path)
    return /\.tsx?$/.test(entry) ? [path] : []
  })
}

/** ① 소스에 그대로 적힌 키 — 따옴표 안의 점 있는 낱말 전부를 후보로 본다. */
function literalKeys(): Set<string> {
  const found = new Set<string>()

  for (const path of sources(SRC)) {
    const text = readFileSync(path, 'utf8')
    for (const [, key] of text.matchAll(/['"]([a-z][A-Za-z0-9]*(?:\.[A-Za-z0-9]+)+)['"]/g)) {
      found.add(key!)
    }
  }

  return found
}

/** ② 카탈로그를 도는 템플릿이 만들어 내는 키. */
function templateKeys(): Set<string> {
  const found = new Set<string>()
  const pair = (stem: string) => {
    found.add(`${stem}.name`)
    found.add(`${stem}.nameAlt`)
  }

  /* S1a 카테고리 카드 — 우주는 아직 칸이 서지 않지만 같은 한 줄이 만든다 (§8.5). */
  for (const slug of CATEGORY_SLUGS) pair(`category.${slug}`)

  /* 이름표·S1b 카드 — 이름 줄기는 도안이 들고 있다 (`naming.ts`). */
  for (const category of CATEGORIES) {
    for (const design of designsOf(category)) pair(design.key)
  }
  /* 줄기를 모르는 종이에 답하는 자리 (`subjectNameStem`의 폴백). */
  for (const theme of THEMES) {
    pair(`subject.${theme.slug}`)
    for (const variation of VARIATIONS[theme.slug]) pair(variation.key)
  }

  /* 색 이름 — 키를 만드는 자리가 `palette.ts`의 두 함수다 (play-loop §10.3). */
  for (const colour of CRAYON_COLOURS) {
    found.add(crayonNameKey(colour))
    found.add(crayonNameAltKey(colour))
  }

  for (const preset of PRESET_MINUTES) found.add(`session.setup.preset.${preset}`)
  for (const beat of ['one', 'two', 'three']) found.add(`timer.wrapUp.${beat}`)

  return found
}

describe('dictionaries — 죽은 키', () => {
  it('사전의 모든 키에 화면 쪽 렌더 경로가 있다', () => {
    const alive = new Set([...literalKeys(), ...templateKeys()])
    const dead = Object.keys(dictionaries.ko).filter((key) => !alive.has(key))

    expect(dead).toEqual([])
  })
})
