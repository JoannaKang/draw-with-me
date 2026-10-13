import type { ReactNode } from 'react'

import { SCENE_WIDTHS, type SceneArt } from '@/lib/subjects/sceneArt'
import { silhouetteArtOf } from '@/lib/subjects/silhouette'
import { STAGE_VIEWBOX } from '@/lib/subjects/tracing'

/**
 * 장면 선화 한 장 — 잉크 하나, 색 없음 (scene-reveal §6.7 Q1~Q3 · §6.3 N16).
 *
 * **세 자리가 이 겹을 함께 쓴다**: 긁기 화면(SR) · S5 살아나기 · `/dev/art/scene` 검수대.
 * 선이 세 곳에서 따로 그려지면 검수한 그림과 아이가 보는 그림이 갈리고, 그때부터 굵기
 * 위계(N16)는 자산이 아니라 화면의 것이 된다.
 *
 * 두 규약이 여기 있다 (`scene.ts` 머리 주석):
 *
 *   · **주인공** — 자산은 `silhouetteArt`의 것 그대로이고 자리와 크기만 장면이 정한다.
 *     굵기를 배율로 나누는 것이 전부다: 변환이 굵기에도 걸리므로, 나눠 두지 않으면
 *     축소한 주인공의 선이 함께 가늘어져 배경과 위계가 뒤집힌다.
 *   · **배경** — 좌표는 무대 좌표 그대로다. `near`가 아닌 레이어는 주인공 형상에서
 *     끊긴다 (N17) — 주인공 안으로 배경 선이 이어지면 아이의 색이 나뉘어 보인다.
 *
 * 겹 순서는 고정이다 (L1): ground → far → mid → **hero** → near.
 */

/** 잘라내기 마스크의 부풀림 — 배경 선이 경계에 닿아 보이지 않을 만큼만 (N17). */
const CUT_MARGIN = 6

/** 마스크는 무대 밖까지 덮는다 — 지평선의 블리드가 마스크 밖에서 되살아나지 않도록. */
const MASK_BLEED = 60

type Elements = SceneArt['background']

function Group({ testId, elements }: { testId: string; elements: Elements }) {
  return (
    <g data-testid={testId}>
      {elements.map((one) => (
        <g key={one.name} data-element={one.name} data-layer={one.layer}>
          {one.strokes.map((stroke, index) => (
            <path key={index} d={stroke.d} strokeWidth={stroke.width} />
          ))}
        </g>
      ))}
    </g>
  )
}

const behindOf = (scene: SceneArt) => scene.background.filter((one) => one.layer !== 'near')
const nearOf = (scene: SceneArt) => scene.background.filter((one) => one.layer === 'near')

/** 주인공 선화 — 경계 한 획 + 정체성 획 + 장면 전용 추가 획 + 채운 점. */
export function SceneHero({ scene }: { scene: SceneArt }) {
  const art = silhouetteArtOf(scene.theme, scene.variationKey)
  const { scale, tx, ty } = scene.hero
  const [edge, ...identity] = art.outlines

  return (
    <g data-testid="scene-hero" transform={`translate(${tx} ${ty}) scale(${scale})`}>
      <path d={edge} strokeWidth={SCENE_WIDTHS.heroEdge / scale} />
      {[
        ...identity.map((d) => ({ d, width: SCENE_WIDTHS.heroDetail })),
        ...(scene.hero.extraStrokes ?? []),
      ].map((stroke) => (
        <path key={stroke.d} d={stroke.d} strokeWidth={stroke.width / scale} />
      ))}
      <g fill="var(--color-outline-ink)" stroke="none">
        {/* 채운 경로가 점보다 먼저 (결정 076) — 자산 로컬 좌표 그대로, 반사광 구멍은 짝수-홀수. */}
        {(art.fills ?? []).map((d, index) => (
          <path key={`fill-${index}`} d={d} fillRule="evenodd" />
        ))}
        {[...(art.dots ?? []), ...(scene.hero.extraDots ?? [])].map((dot, index) => (
          <circle key={index} cx={dot.cx} cy={dot.cy} r={dot.r} />
        ))}
      </g>
    </g>
  )
}

/** 주인공을 검게 메운 마스크 조각 — 이 자리에서 배경 선이 끊긴다 (N17). */
function HeroCut({ scene }: { scene: SceneArt }) {
  const art = silhouetteArtOf(scene.theme, scene.variationKey)
  const { scale, tx, ty } = scene.hero

  return (
    <g
      transform={`translate(${tx} ${ty}) scale(${scale})`}
      fill="#000"
      stroke="#000"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={art.silhouette} strokeWidth={(SCENE_WIDTHS.heroEdge + CUT_MARGIN) / scale} />
      {[
        ...art.outlines.slice(1).map((d) => ({ d, width: SCENE_WIDTHS.heroDetail })),
        ...(scene.hero.extraStrokes ?? []),
      ].map((stroke) => (
        <path
          key={stroke.d}
          d={stroke.d}
          fill="none"
          strokeWidth={(stroke.width + CUT_MARGIN) / scale}
        />
      ))}
    </g>
  )
}

/**
 * 주인공 뒤의 배경 — 바탕 · 원경 · 중경 (§6.1).
 *
 * 주인공이 무대에 없을 때도(S5 — 주인공이 일어나 걸어 나간다) **끊긴 자리는 그대로**다:
 * 배경은 처음부터 주인공 뒤로 지나가도록 그려진 그림이고, 주인공이 자리를 뜬다고 해서
 * 뒤에 없던 선이 생기지는 않는다.
 */
export function SceneBehind({
  scene,
  cutId,
  cut = true,
}: {
  scene: SceneArt
  /** 주인공 잘라내기 마스크의 id — 한 화면에 장면이 둘 있어도 섞이지 않게. */
  cutId: string
  /** 주인공에서 끊는가 (N17). 주인공을 아예 그리지 않는 검수 화면에서만 끈다. */
  cut?: boolean
}) {
  return (
    <>
      {cut ? (
        <defs>
          <mask
            id={cutId}
            maskUnits="userSpaceOnUse"
            x={-MASK_BLEED}
            y={-MASK_BLEED}
            width={STAGE_VIEWBOX.width + 2 * MASK_BLEED}
            height={STAGE_VIEWBOX.height + 2 * MASK_BLEED}
          >
            <rect
              x={-MASK_BLEED}
              y={-MASK_BLEED}
              width={STAGE_VIEWBOX.width + 2 * MASK_BLEED}
              height={STAGE_VIEWBOX.height + 2 * MASK_BLEED}
              fill="#fff"
            />
            <HeroCut scene={scene} />
          </mask>
        </defs>
      ) : null}

      <g {...(cut ? { mask: `url(#${cutId})` } : {})}>
        <Group testId="scene-behind" elements={behindOf(scene)} />
      </g>
    </>
  )
}

/** 근경은 주인공 **앞**이다 (D2 · N15) — 발밑의 풀과 바위가 그림을 앉힌다. */
export function SceneNear({ scene }: { scene: SceneArt }) {
  return <Group testId="scene-near" elements={nearOf(scene)} />
}

/**
 * 잉크 한 색 (Q2 — `--color-outline-ink`).
 *
 * 결정 058이 "여섯 크레용 위에서 대비 3:1"을 확인한 바로 그 토큰이고, 장면이 아이의 여섯
 * 색 위에 얹히므로 그 검증이 그대로 필요했다. 끝 모양은 둥글다 — 각진 끝은 손으로 그은
 * 선으로 보이지 않는다 (§4.2).
 */
export function SceneInk({ children }: { children: ReactNode }) {
  return (
    <g fill="none" stroke="var(--color-outline-ink)" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </g>
  )
}

/** 장면 한 장 전부 — 잉크 한 색의 선과 점만 (Q1·Q2). */
export function SceneLines({
  scene,
  cutId,
  hero = true,
  cut = hero,
}: {
  scene: SceneArt
  cutId: string
  /** 주인공을 함께 그리는가 — S5에서는 주인공이 따로 일어나므로 끈다 (§8). */
  hero?: boolean
  /** 배경을 주인공 형상에서 끊는가 (N17). 기본은 주인공을 그리는지와 같다. */
  cut?: boolean
}) {
  return (
    <SceneInk>
      <SceneBehind scene={scene} cutId={cutId} cut={cut} />
      {hero ? <SceneHero scene={scene} /> : null}
      <SceneNear scene={scene} />
    </SceneInk>
  )
}
