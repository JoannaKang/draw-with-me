import { describe, expect, it } from 'vitest'

import { hasOwnSilhouette, silhouetteArtFor, silhouetteArtOf } from '../silhouette'
import { DINOSAUR_SPECIES, SILHOUETTES } from '../silhouetteArt'
import { THEMES } from '../themes'

/**
 * 도안 → 실루엣 (scratch-loop §7.3 자산 게이트 · §10.1).
 *
 * 실루엣은 이제 **테마가 아니라 도안**의 것이다: 스테고와 브라키오는 같은 공룡 테마
 * 안의 서로 다른 그림이고, 종이가 어느 실루엣으로 오려지는지는 (테마, 변주키) 쌍이
 * 정한다. 해석은 여기 한 곳에서만 일어난다 — 화면마다 제 나름의 규칙을 두면 SF가
 * 오려낸 그림과 S5에 오른 그림이 갈라진다.
 */

describe('silhouetteArtOf — 도안이 자기 실루엣을 든다 (§10.1)', () => {
  it('plain 도안은 테마 실루엣이다', () => {
    for (const theme of THEMES) {
      expect(silhouetteArtOf(theme.slug, 'plain')).toBe(SILHOUETTES[theme.slug])
      expect(silhouetteArtOf(theme.slug, null)).toBe(SILHOUETTES[theme.slug])
      expect(silhouetteArtOf(theme.slug)).toBe(SILHOUETTES[theme.slug])
    }
  })

  it('공룡 종 셋은 자기 실루엣을 든다 (결정 061)', () => {
    expect(silhouetteArtOf('dinosaur', 'stegosaurus')).toBe(DINOSAUR_SPECIES.stegosaurus)
    expect(silhouetteArtOf('dinosaur', 'pteranodon')).toBe(DINOSAUR_SPECIES.pteranodon)
    expect(silhouetteArtOf('dinosaur', 'triceratops')).toBe(DINOSAUR_SPECIES.triceratops)
  })

  it('종 slug는 자기 테마에서만 통한다 — 고양이는 스테고가 되지 않는다', () => {
    expect(silhouetteArtOf('cat', 'stegosaurus')).toBe(SILHOUETTES.cat)
  })

  it('모르는 도안에는 테마 실루엣으로 답한다 — 빈 종이를 내지 않는다 (무실패)', () => {
    expect(silhouetteArtOf('dinosaur', 'football')).toBe(SILHOUETTES.dinosaur)
    expect(silhouetteArtOf('cat', '그런 도안은 없다')).toBe(SILHOUETTES.cat)
  })

  it('테마만 묻는 옛 자리도 그대로 답한다', () => {
    expect(silhouetteArtFor('cat')).toBe(SILHOUETTES.cat)
  })
})

describe('hasOwnSilhouette — 재생 목록의 자산 게이트 (§7.3 · 결정 059)', () => {
  it('plain 여덟은 전부 자기 실루엣을 가졌다', () => {
    for (const theme of THEMES) {
      expect(hasOwnSilhouette(theme.slug, 'plain')).toBe(true)
      expect(hasOwnSilhouette(theme.slug, null)).toBe(true)
    }
  })

  it('공룡 종 셋도 가졌다', () => {
    expect(hasOwnSilhouette('dinosaur', 'stegosaurus')).toBe(true)
    expect(hasOwnSilhouette('dinosaur', 'pteranodon')).toBe(true)
    expect(hasOwnSilhouette('dinosaur', 'triceratops')).toBe(true)
  })

  it('소품 변주는 아직 못 가졌다 — 테마 실루엣을 빌리지 않는다 (결정 059)', () => {
    expect(hasOwnSilhouette('dinosaur', 'football')).toBe(false)
    expect(hasOwnSilhouette('cat', 'hat')).toBe(false)
    expect(hasOwnSilhouette('flower', 'pot')).toBe(false)
  })
})
