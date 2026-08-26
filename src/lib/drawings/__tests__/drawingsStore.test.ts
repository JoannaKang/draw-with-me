import { beforeEach, describe, expect, it, vi } from 'vitest'

import { drawingsStore } from '../drawingsStore'
import type { PaintedArtwork } from '@/components/play/PaintingBoard'
import type { ScratchArtwork } from '@/components/play/FillingBoard'
import type { TracedArtwork } from '@/components/play/TracingSurface'
import { colouringArtFor, tracingArtFor } from '@/lib/subjects/artRegistry'
import { silhouetteArtFor } from '@/lib/subjects/silhouette'

const T0 = 1_700_000_000_000

/** S3이 남긴 종이 한 장 — 궤적 하나가 있는 상태. */
function traced(): TracedArtwork {
  return { art: tracingArtFor('cat'), trails: ['M 100 100 L 200 200'], strokes: [] }
}

/** S4까지 간 종이 — 세 겹이 함께 있다. */
function painted(): PaintedArtwork {
  return { colouring: colouringArtFor('cat'), traced: traced(), fills: [], marks: [] }
}

beforeEach(() => {
  vi.spyOn(Date, 'now').mockReturnValue(T0)
  drawingsStore.beginSession()
})

describe('drawingsStore — 세션의 빈 서랍 (play-loop §8.3)', () => {
  it('서버에는 언제나 빈 서랍이다 — 그린 것은 이 기기 안에만 있다', () => {
    drawingsStore.open('cat', 'plain', 'walk')

    expect(drawingsStore.getServerSnapshot()).toEqual([])
  })

  it('스냅샷은 읽는 사이에 흔들리지 않는다', () => {
    expect(drawingsStore.getSnapshot()).toBe(drawingsStore.getSnapshot())
  })

  it('새 세션이 시작되면 서랍이 비고, 보는 쪽이 그 사실을 안다', () => {
    drawingsStore.open('cat', 'plain', 'walk')
    const listener = vi.fn()
    drawingsStore.subscribe(listener)

    drawingsStore.beginSession()

    expect(drawingsStore.getSnapshot()).toEqual([])
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('이미 비어 있으면 조용하다 — 두 번 불려도 같은 서랍이다 (StrictMode)', () => {
    const listener = vi.fn()
    drawingsStore.subscribe(listener)
    const before = drawingsStore.getSnapshot()

    drawingsStore.beginSession()

    expect(drawingsStore.getSnapshot()).toBe(before)
    expect(listener).not.toHaveBeenCalled()
  })

  it('구독을 끊은 쪽에는 더 알리지 않는다', () => {
    const listener = vi.fn()
    const unsubscribe = drawingsStore.subscribe(listener)

    unsubscribe()
    drawingsStore.open('cat', 'plain', 'walk')

    expect(listener).not.toHaveBeenCalled()
  })
})

describe('drawingsStore — 종이가 놓인다 (§8.3 생성 시점 · D-58)', () => {
  it('종이 한 장이 레코드 하나다 — 소재도 동작도 그대로 담긴다', () => {
    const id = drawingsStore.open('dinosaur', 'swim', 'swim')

    const records = drawingsStore.getSnapshot()
    expect(records).toHaveLength(1)
    expect(records[0]).toEqual({
      id,
      theme: 'dinosaur',
      variationKey: 'swim',
      /* 변주가 프리셋을 자체 지정하므로 테마 slug만으로는 복원할 수 없다 (결정 025). */
      motion: 'swim',
      /* 따라 그리기 종이다 — 서수가 아니라 이름이다 (scene-reveal §2.3). */
      mode: 'tracing',
      stage: 'tracing',
      sceneSlug: null,
      traced: null,
      painted: null,
      scratch: null,
      revealedAt: null,
      createdAt: T0,
      updatedAt: T0,
    })
  })

  it('종이를 펼 때마다 하나씩 늘고, 서로 다른 id를 받는다', () => {
    const first = drawingsStore.open('cat', 'plain', 'walk')
    const second = drawingsStore.open('fish', 'plain', 'swim')

    expect(drawingsStore.getSnapshot()).toHaveLength(2)
    expect(second).not.toBe(first)
  })

  it('종이가 놓이면 보는 쪽이 곧바로 안다', () => {
    const listener = vi.fn()
    drawingsStore.subscribe(listener)

    drawingsStore.open('cat', 'plain', 'walk')

    expect(listener).toHaveBeenCalledTimes(1)
  })
})

describe('drawingsStore — 진행이 담긴다 (§8.3 갱신 시점)', () => {
  it('그린 것과 칠한 것이 단계와 함께 들어온다', () => {
    const id = drawingsStore.open('cat', 'plain', 'walk')
    const paper = traced()

    drawingsStore.update(id, { stage: 'colouring', traced: paper })

    const record = drawingsStore.getSnapshot()[0]!
    expect(record.stage).toBe('colouring')
    expect(record.traced).toBe(paper)
    expect(record.painted).toBeNull()
  })

  it('갱신은 스냅샷을 새 배열로 갈아 끼운다 — 다른 레코드는 그대로다', () => {
    const first = drawingsStore.open('cat', 'plain', 'walk')
    drawingsStore.open('fish', 'plain', 'swim')
    const before = drawingsStore.getSnapshot()

    drawingsStore.update(first, { traced: traced() })

    const after = drawingsStore.getSnapshot()
    expect(after).not.toBe(before)
    expect(after[1]).toBe(before[1])
  })

  it('갱신 시각만 움직인다 — 놓인 시각은 그대로', () => {
    const id = drawingsStore.open('cat', 'plain', 'walk')
    vi.spyOn(Date, 'now').mockReturnValue(T0 + 60_000)

    drawingsStore.update(id, { stage: 'alive', painted: painted() })

    const record = drawingsStore.getSnapshot()[0]!
    expect(record.createdAt).toBe(T0)
    expect(record.updatedAt).toBe(T0 + 60_000)
  })

  it('바뀐 것이 없으면 조용하다 — 스냅샷도 같은 객체다', () => {
    const id = drawingsStore.open('cat', 'plain', 'walk')
    const paper = traced()
    drawingsStore.update(id, { stage: 'colouring', traced: paper })
    const before = drawingsStore.getSnapshot()
    const listener = vi.fn()
    drawingsStore.subscribe(listener)

    drawingsStore.update(id, { stage: 'colouring', traced: paper })

    expect(drawingsStore.getSnapshot()).toBe(before)
    expect(listener).not.toHaveBeenCalled()
  })

  it('없는 id는 조용한 no-op이다 — 실패 상태를 만들지 않는다', () => {
    drawingsStore.open('cat', 'plain', 'walk')
    const before = drawingsStore.getSnapshot()
    const listener = vi.fn()
    drawingsStore.subscribe(listener)

    drawingsStore.update('그런 종이는 없다', { stage: 'alive', painted: painted() })

    expect(drawingsStore.getSnapshot()).toBe(before)
    expect(listener).not.toHaveBeenCalled()
  })

  it('단계는 되돌아가지 않는다 — 늦게 온 옛 신호가 종이를 되감지 않는다', () => {
    const id = drawingsStore.open('cat', 'plain', 'walk')
    drawingsStore.update(id, { stage: 'alive', painted: painted() })
    const before = drawingsStore.getSnapshot()

    drawingsStore.update(id, { stage: 'tracing' })

    expect(drawingsStore.getSnapshot()).toBe(before)
    expect(drawingsStore.getSnapshot()[0]!.stage).toBe('alive')
  })

  it('되돌아가는 단계와 함께 온 자료는 그래도 담긴다 (만료 직전의 마지막 궤적)', () => {
    const id = drawingsStore.open('cat', 'plain', 'walk')
    drawingsStore.update(id, { stage: 'colouring' })
    const paper = traced()

    drawingsStore.update(id, { stage: 'tracing', traced: paper })

    const record = drawingsStore.getSnapshot()[0]!
    expect(record.stage).toBe('colouring')
    expect(record.traced).toBe(paper)
  })
})

describe('drawingsStore — 단계 1의 종이 (scratch-loop §11.1 · §11.2)', () => {
  /** 겹 ① 아이의 채움 + 겹 ② 소재. 안팎을 구분해 담지 않는다 (§11.1). */
  function scratch(revealed = false): ScratchArtwork {
    return {
      theme: 'cat',
      variationKey: 'hat',
      silhouette: silhouetteArtFor('cat'),
      marks: [{ d: 'M 100 100 L 400 400', colour: 'red', width: 160 }],
      revealed,
    }
  }

  it('빈 종이 한 장으로 열린다 — 단계와 국면이 함께 담긴다', () => {
    const id = drawingsStore.openScratch('cat', 'hat', 'walk')

    expect(drawingsStore.getSnapshot()[0]).toEqual({
      id,
      theme: 'cat',
      variationKey: 'hat',
      motion: 'walk',
      mode: 'silhouette',
      stage: 'filling',
      sceneSlug: null,
      traced: null,
      painted: null,
      scratch: null,
      revealedAt: null,
      createdAt: T0,
      updatedAt: T0,
    })
  })

  it('칠한 것이 그대로 들어온다 — 두 단계의 종이가 한 서랍에 있다', () => {
    const id = drawingsStore.openScratch('cat', 'hat', 'walk')
    drawingsStore.open('dinosaur', 'plain', 'run')
    const paper = scratch()

    drawingsStore.update(id, { scratch: paper })

    const records = drawingsStore.getSnapshot()
    expect(records[0]!.scratch).toBe(paper)
    expect(records[0]!.mode).toBe('silhouette')
    /* 따라 그리기 종이는 자기 겹을 그대로 쓴다 — 스키마가 서로를 밀어내지 않는다. */
    expect(records[1]!.mode).toBe('tracing')
    expect(records[1]!.scratch).toBeNull()
  })

  it('공개한 시각을 한 번 찍는다 — 갤러리는 구분하되 판정하지 않는다 (§11.2)', () => {
    const id = drawingsStore.openScratch('cat', 'hat', 'walk')
    drawingsStore.update(id, { scratch: scratch() })
    expect(drawingsStore.getSnapshot()[0]!.revealedAt).toBeNull()

    vi.spyOn(Date, 'now').mockReturnValue(T0 + 30_000)
    drawingsStore.update(id, { scratch: scratch(true) })
    vi.spyOn(Date, 'now').mockReturnValue(T0 + 90_000)
    drawingsStore.update(id, { stage: 'alive', scratch: scratch(true) })

    const record = drawingsStore.getSnapshot()[0]!
    expect(record.revealedAt).toBe(T0 + 30_000)
    expect(record.stage).toBe('alive')
  })

  it('국면은 앞으로만 간다 — 살아난 종이는 칠하기로 되감기지 않는다', () => {
    const id = drawingsStore.openScratch('cat', 'hat', 'walk')
    drawingsStore.update(id, { stage: 'alive', scratch: scratch(true) })

    drawingsStore.update(id, { stage: 'filling' })

    expect(drawingsStore.getSnapshot()[0]!.stage).toBe('alive')
  })
})

/**
 * 긁기 종이 — `mode: 'scene'` (scene-reveal §2.3).
 *
 * 획 필드는 채움 종이와 **완전히 같은 모양**이고(좌표열·색·굵기·순서), 뜻만 갈린다 —
 * 해석을 정하는 것은 `mode`다. 신설 필드는 `sceneSlug` 하나뿐: 장면 자산은 좌표를 잔뜩
 * 든 객체라 서랍에 그대로 남길 수 없고, 갤러리(SY)가 다시 열 때 필요한 것은 **어느
 * 장면이었는가** 하나다.
 */
describe('drawingsStore — 긁기 종이 (scene-reveal §2.3)', () => {
  it('장면 종이는 이름과 장면 슬러그를 함께 든다', () => {
    const id = drawingsStore.openScene('dinosaur', 'plain', 'run', 'dinosaur/plain')

    expect(drawingsStore.getSnapshot()[0]).toEqual({
      id,
      theme: 'dinosaur',
      variationKey: 'plain',
      motion: 'run',
      mode: 'scene',
      stage: 'filling',
      sceneSlug: 'dinosaur/plain',
      traced: null,
      painted: null,
      scratch: null,
      revealedAt: null,
      createdAt: T0,
      updatedAt: T0,
    })
  })

  it('획 레코드는 채움 종이와 같은 자리에 담긴다 — 뜻만 갈린다', () => {
    const id = drawingsStore.openScene('cat', 'plain', 'walk', 'cat/plain')
    const paper: ScratchArtwork = {
      theme: 'cat',
      variationKey: 'plain',
      silhouette: silhouetteArtFor('cat'),
      marks: [{ d: 'M 100 100 L 400 400', colour: 'blue', width: 160 }],
      revealed: true,
    }

    vi.spyOn(Date, 'now').mockReturnValue(T0 + 20_000)
    drawingsStore.update(id, { scratch: paper })

    const record = drawingsStore.getSnapshot()[0]!
    expect(record.scratch).toBe(paper)
    expect(record.mode).toBe('scene')
    /* `revealedAt`은 뜻이 좁아졌다 — 주인공 마무리가 끝난 시각이다 (§2.3). */
    expect(record.revealedAt).toBe(T0 + 20_000)
  })
})
