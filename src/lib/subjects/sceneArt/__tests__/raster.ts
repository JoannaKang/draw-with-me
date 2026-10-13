import type { SceneArt } from '..'
import { SCENE_WIDTHS } from '..'
import { silhouetteArtOf } from '@/lib/subjects/silhouette'
import { STAGE_VIEWBOX } from '@/lib/subjects/tracing'

/**
 * 장면 계약을 재는 자 — **잉크를 실제로 찍어 보고 센다** (scene-reveal §6.9).
 *
 * 실루엣 계약은 형상 하나를 폴리곤으로 걸어 재면 끝났다(`silhouetteArt/__tests__/geometry`).
 * 장면은 다르다: N10(열린 자리 35% · 최대 덩어리 15%)이 묻는 것은 **선을 다 그리고 남은
 * 종이**이고, 그것은 굵기·겹침·주인공 잘라내기를 전부 반영한 뒤에야 나온다. 그래서 여기는
 * 좌표 대신 **래스터**를 쓴다 — 시안 라운드의 검증기(`validate2.mjs`)가 캔버스로 하던
 * 계산을 그대로 옮긴 것이고, 옮기면서 브라우저 의존만 걷어냈다.
 *
 * **1/4 축척**(1픽셀 = 무대 4단위, 475 × 250)인 것도 시안 그대로다. 열린 자리의 비율을
 * 소수점 한 자리로 읽는 데는 이 해상도로 충분하고, 여섯 장면을 한 테스트에서 다 찍어도
 * 수백 밀리초에 끝난다.
 *
 * `centreline.ts`의 `samplePath`를 쓰지 않는 이유: 그쪽은 `M`·`C`만 읽는다. 장면 도형은
 * 원(`A`)·물결선(`Q`)·계단(`L`)을 쓰므로 여기 파서가 따로 있다.
 */

export type Pt = { readonly x: number; readonly y: number }

/** 1픽셀이 무대 몇 단위인가의 역수 — 시안과 같은 1/4 축척. */
export const SCALE = 0.25
export const GRID_WIDTH = Math.round(STAGE_VIEWBOX.width * SCALE)
export const GRID_HEIGHT = Math.round(STAGE_VIEWBOX.height * SCALE)
const CELLS = GRID_WIDTH * GRID_HEIGHT

export type Mask = Uint8Array

export const blankMask = (): Mask => new Uint8Array(CELLS)

/* ── path → 폴리라인 ── */

const NUMBERS = /-?\d*\.?\d+(?:e[-+]?\d+)?/gi

/** 큰 호를 잘게 나눈다 — 원 하나가 지름 300이라도 이 정도면 픽셀 격자보다 곱다. */
const arcSteps = (radius: number, sweep: number) =>
  Math.max(8, Math.ceil((Math.abs(sweep) * Math.max(radius, 1)) / 12))

const curveSteps = (points: readonly Pt[]) => {
  let hull = 0
  for (let i = 1; i < points.length; i += 1) {
    hull += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y)
  }
  return Math.min(256, Math.max(8, Math.ceil(hull / 6)))
}

const cubicAt = (p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): Pt => {
  const u = 1 - t
  const a = u * u * u
  const b = 3 * u * u * t
  const c = 3 * u * t * t
  const d = t * t * t
  return {
    x: a * p0.x + b * p1.x + c * p2.x + d * p3.x,
    y: a * p0.y + b * p1.y + c * p2.y + d * p3.y,
  }
}

const quadAt = (p0: Pt, p1: Pt, p2: Pt, t: number): Pt => {
  const u = 1 - t
  return {
    x: u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x,
    y: u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y,
  }
}

/** SVG 타원 호를 중심 매개변수로 풀어 점열로 (W3C 부록 F.6.5 그대로). */
function arcPoints(
  from: Pt,
  rx: number,
  ry: number,
  rotation: number,
  largeArc: boolean,
  sweepFlag: boolean,
  to: Pt,
): Pt[] {
  if (rx === 0 || ry === 0) return [to]
  const phi = (rotation * Math.PI) / 180
  const cos = Math.cos(phi)
  const sin = Math.sin(phi)
  const dx = (from.x - to.x) / 2
  const dy = (from.y - to.y) / 2
  const x1 = cos * dx + sin * dy
  const y1 = -sin * dx + cos * dy

  let ax = Math.abs(rx)
  let ay = Math.abs(ry)
  const check = (x1 * x1) / (ax * ax) + (y1 * y1) / (ay * ay)
  if (check > 1) {
    ax *= Math.sqrt(check)
    ay *= Math.sqrt(check)
  }

  const numerator = ax * ax * ay * ay - ax * ax * y1 * y1 - ay * ay * x1 * x1
  const denominator = ax * ax * y1 * y1 + ay * ay * x1 * x1
  const factor =
    (largeArc === sweepFlag ? -1 : 1) * Math.sqrt(Math.max(0, numerator) / (denominator || 1))
  const cx1 = (factor * (ax * y1)) / ay
  const cy1 = (factor * -(ay * x1)) / ax
  const cx = cos * cx1 - sin * cy1 + (from.x + to.x) / 2
  const cy = sin * cx1 + cos * cy1 + (from.y + to.y) / 2

  const angleOf = (ux: number, uy: number) => Math.atan2(uy, ux)
  const start = angleOf((x1 - cx1) / ax, (y1 - cy1) / ay)
  const end = angleOf((-x1 - cx1) / ax, (-y1 - cy1) / ay)
  let sweep = end - start
  if (!sweepFlag && sweep > 0) sweep -= 2 * Math.PI
  if (sweepFlag && sweep < 0) sweep += 2 * Math.PI

  const steps = arcSteps(Math.max(ax, ay), sweep)
  const out: Pt[] = []
  for (let i = 1; i <= steps; i += 1) {
    const angle = start + (sweep * i) / steps
    const px = ax * Math.cos(angle)
    const py = ay * Math.sin(angle)
    out.push({ x: cos * px - sin * py + cx, y: sin * px + cos * py + cy })
  }
  return out
}

/**
 * path d → 하위 경로마다 하나씩의 폴리라인.
 *
 * 하위 경로를 갈라 두지 않으면 `M`으로 건너뛴 자리에 없는 선이 그어진다 — 해의 살
 * 일곱이 한 덩어리로 이어져 버린다.
 */
export function polylinesOf(d: string): Pt[][] {
  const out: Pt[][] = []
  let current: Pt[] = []
  let at: Pt = { x: 0, y: 0 }
  let start: Pt = { x: 0, y: 0 }

  const push = (point: Pt) => {
    current.push(point)
    at = point
  }
  const close = () => {
    if (current.length > 1) out.push(current)
    current = []
  }

  for (const [, command, rest] of d.matchAll(/([MLCQAZ])([^MLCQAZ]*)/g)) {
    const args = (rest.match(NUMBERS) ?? []).map(Number)

    if (command === 'M') {
      close()
      at = { x: args[0], y: args[1] }
      start = at
      current = [at]
      for (let i = 2; i + 1 < args.length; i += 2) push({ x: args[i], y: args[i + 1] })
      continue
    }
    if (command === 'Z') {
      if (current.length > 0) current.push(start)
      close()
      at = start
      continue
    }
    if (command === 'L') {
      for (let i = 0; i + 1 < args.length; i += 2) push({ x: args[i], y: args[i + 1] })
      continue
    }
    if (command === 'C') {
      for (let i = 0; i + 5 < args.length; i += 6) {
        const p1 = { x: args[i], y: args[i + 1] }
        const p2 = { x: args[i + 2], y: args[i + 3] }
        const p3 = { x: args[i + 4], y: args[i + 5] }
        const steps = curveSteps([at, p1, p2, p3])
        for (let k = 1; k <= steps; k += 1) current.push(cubicAt(at, p1, p2, p3, k / steps))
        at = p3
      }
      continue
    }
    if (command === 'Q') {
      for (let i = 0; i + 3 < args.length; i += 4) {
        const p1 = { x: args[i], y: args[i + 1] }
        const p2 = { x: args[i + 2], y: args[i + 3] }
        const steps = curveSteps([at, p1, p2])
        for (let k = 1; k <= steps; k += 1) current.push(quadAt(at, p1, p2, k / steps))
        at = p2
      }
      continue
    }
    // 'A'
    for (let i = 0; i + 6 < args.length; i += 7) {
      const to = { x: args[i + 5], y: args[i + 6] }
      for (const point of arcPoints(
        at,
        args[i],
        args[i + 1],
        args[i + 2],
        args[i + 3] !== 0,
        args[i + 4] !== 0,
        to,
      )) {
        current.push(point)
      }
      at = to
    }
  }
  close()
  return out
}

/** 변환(주인공 배치)을 점열에 먹인다 — 자산 로컬 → 무대 좌표. */
export const placed = (points: readonly Pt[], scale: number, tx: number, ty: number): Pt[] =>
  points.map((point) => ({ x: point.x * scale + tx, y: point.y * scale + ty }))

/* ── 찍기 ── */

/** 둥근 캡·둥근 이음 — 화면의 규약과 같다. 점을 따라 원반을 찍으면 저절로 그렇게 된다. */
function stampDisc(mask: Mask, x: number, y: number, radius: number) {
  const px = x * SCALE
  const py = y * SCALE
  const pr = Math.max(radius * SCALE, 0.5)
  const x0 = Math.max(0, Math.floor(px - pr))
  const x1 = Math.min(GRID_WIDTH - 1, Math.ceil(px + pr))
  const y0 = Math.max(0, Math.floor(py - pr))
  const y1 = Math.min(GRID_HEIGHT - 1, Math.ceil(py + pr))
  for (let gy = y0; gy <= y1; gy += 1) {
    for (let gx = x0; gx <= x1; gx += 1) {
      const dx = gx + 0.5 - px
      const dy = gy + 0.5 - py
      if (dx * dx + dy * dy <= pr * pr) mask[gy * GRID_WIDTH + gx] = 1
    }
  }
}

/** 폴리라인 하나를 굵기 `width`(무대 단위)로 찍는다. */
export function strokePolyline(mask: Mask, points: readonly Pt[], width: number) {
  const radius = width / 2
  if (points.length === 1) {
    stampDisc(mask, points[0].x, points[0].y, radius)
    return
  }
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1]
    const b = points[i]
    const span = Math.hypot(b.x - a.x, b.y - a.y)
    const steps = Math.max(1, Math.ceil(span / 2))
    for (let k = 0; k <= steps; k += 1) {
      stampDisc(mask, a.x + ((b.x - a.x) * k) / steps, a.y + ((b.y - a.y) * k) / steps, radius)
    }
  }
}

/** 닫힌 폴리곤을 채운다 — 짝수-홀수 규칙의 스캔라인. */
export function fillPolygon(mask: Mask, points: readonly Pt[]) {
  fillEvenOdd(mask, [points])
}

/**
 * 여러 서브패스를 **한 도형으로** 짝수-홀수 채움 — `fill-rule: evenodd`와 같은 답 (결정 076).
 *
 * 눈의 반사광은 같은 path의 둘째 서브패스가 뚫는 구멍이다. 서브패스마다 따로 채우면 구멍이
 * 메워지므로, 모든 서브패스의 변을 한 스캔라인에 모아 센다.
 */
export function fillEvenOdd(mask: Mask, polygons: readonly (readonly Pt[])[]) {
  const shapes = polygons.filter((points) => points.length >= 3)
  if (shapes.length === 0) return
  for (let gy = 0; gy < GRID_HEIGHT; gy += 1) {
    const y = (gy + 0.5) / SCALE
    const crossings: number[] = []
    for (const points of shapes) {
      for (let i = 0; i < points.length; i += 1) {
        const a = points[i]
        const b = points[(i + 1) % points.length]
        if (a.y > y !== b.y > y) {
          crossings.push(a.x + ((y - a.y) * (b.x - a.x)) / (b.y - a.y))
        }
      }
    }
    crossings.sort((one, other) => one - other)
    for (let i = 0; i + 1 < crossings.length; i += 2) {
      const x0 = Math.max(0, Math.ceil(crossings[i] * SCALE - 0.5))
      const x1 = Math.min(GRID_WIDTH - 1, Math.floor(crossings[i + 1] * SCALE - 0.5))
      for (let gx = x0; gx <= x1; gx += 1) mask[gy * GRID_WIDTH + gx] = 1
    }
  }
}

/* ── 세기 ── */

export const countSet = (mask: Mask): number => {
  let n = 0
  for (let i = 0; i < mask.length; i += 1) if (mask[i]) n += 1
  return n
}

/**
 * 잉크가 없는 자리의 비율과, 그중 **가장 큰 한 덩어리**의 비율 (N10).
 *
 * 두 수를 함께 재는 이유가 규칙 그 자체다: 잘게 흩어진 빈 자리 35%는 팔 전체를 크게
 * 움직이는 시기의 아이에게 칠할 자리가 아니다. 한 덩어리가 15%는 되어야 하늘이 하늘로,
 * 땅이 땅으로 열린다.
 */
export function openSpace(ink: Mask): { readonly open: number; readonly biggest: number } {
  const seen = new Uint8Array(ink.length)
  let open = 0
  let biggest = 0

  for (let i = 0; i < ink.length; i += 1) {
    if (ink[i]) continue
    open += 1
    if (seen[i]) continue

    let size = 0
    const stack = [i]
    seen[i] = 1
    while (stack.length > 0) {
      const at = stack.pop() as number
      size += 1
      const x = at % GRID_WIDTH
      const y = (at / GRID_WIDTH) | 0
      const neighbours = [
        x > 0 ? at - 1 : -1,
        x < GRID_WIDTH - 1 ? at + 1 : -1,
        y > 0 ? at - GRID_WIDTH : -1,
        y < GRID_HEIGHT - 1 ? at + GRID_WIDTH : -1,
      ]
      for (const next of neighbours) {
        if (next < 0 || ink[next] || seen[next]) continue
        seen[next] = 1
        stack.push(next)
      }
    }
    if (size > biggest) biggest = size
  }

  return { open: open / CELLS, biggest: biggest / CELLS }
}

/** 폴리곤의 면적 — 신발끈 공식. 되돌아오는 점을 전제하지 않는다. */
export function areaOf(points: readonly Pt[]): number {
  let sum = 0
  for (let i = 0; i < points.length; i += 1) {
    const a = points[i]
    const b = points[(i + 1) % points.length]
    sum += a.x * b.y - b.x * a.y
  }
  return Math.abs(sum) / 2
}

export function boxOf(points: readonly Pt[]) {
  const xs = points.map((point) => point.x)
  const ys = points.map((point) => point.y)
  return {
    minX: Math.min(...xs),
    maxX: Math.max(...xs),
    minY: Math.min(...ys),
    maxY: Math.max(...ys),
    width: Math.max(...xs) - Math.min(...xs),
    height: Math.max(...ys) - Math.min(...ys),
  }
}

/* ── 장면 한 장을 무대에 올려 놓기 ── */

/** 주인공 잘라내기의 여유 — 배경 선이 경계에 닿아 보이지 않을 만큼만 (§6.3 N17). */
const CUT_MARGIN = 6

/** 무대 위에 놓인 주인공 형상 — 판정 C의 기준이자 N3·N5의 자다. */
export function heroPolygon(scene: SceneArt): Pt[] {
  const art = silhouetteArtOf(scene.theme, scene.variationKey)
  const [outline] = polylinesOf(art.silhouette)
  return placed(outline, scene.hero.scale, scene.hero.tx, scene.hero.ty)
}

/**
 * 종이 위의 잉크 전부 — 주인공 + 배경, 겹침 규칙까지 반영해서.
 *
 * 순서가 규칙이다 (§6.1 L1 · §6.3 N17): `near`가 아닌 배경은 주인공 형상에서 **끊기고**,
 * `near`만 주인공 위로 지나간다. 끊지 않고 재면 열린 자리가 실제보다 좁게 나온다 —
 * 주인공 뒤에 숨은 선까지 세게 되기 때문이다.
 */
export function inkOf(scene: SceneArt): Mask {
  const art = silhouetteArtOf(scene.theme, scene.variationKey)
  const { scale, tx, ty } = scene.hero
  const local = (d: string) => polylinesOf(d).map((line) => placed(line, scale, tx, ty))

  const hero = blankMask()
  for (const line of local(art.outlines[0])) {
    strokePolyline(hero, line, SCENE_WIDTHS.heroEdge)
  }
  for (const d of art.outlines.slice(1)) {
    for (const line of local(d)) strokePolyline(hero, line, SCENE_WIDTHS.heroDetail)
  }
  for (const stroke of scene.hero.extraStrokes ?? []) {
    for (const line of local(stroke.d)) strokePolyline(hero, line, stroke.width)
  }
  for (const d of art.fills ?? []) fillEvenOdd(hero, local(d))
  for (const dot of [...(art.dots ?? []), ...(scene.hero.extraDots ?? [])]) {
    const [centre] = placed([{ x: dot.cx, y: dot.cy }], scale, tx, ty)
    strokePolyline(hero, [centre], dot.r * 2 * scale)
  }

  /* 배경을 끊어 낼 자리 — 주인공 형상 + 그 안의 획들을 조금 부풀린 것. */
  const cut = blankMask()
  const [silhouette] = local(art.silhouette)
  fillPolygon(cut, silhouette)
  strokePolyline(cut, silhouette, SCENE_WIDTHS.heroEdge + CUT_MARGIN)

  const ink = blankMask()
  for (let i = 0; i < ink.length; i += 1) ink[i] = hero[i]

  for (const one of scene.background) {
    const layer = blankMask()
    for (const stroke of one.strokes) {
      for (const line of polylinesOf(stroke.d)) strokePolyline(layer, line, stroke.width)
    }
    for (let i = 0; i < ink.length; i += 1) {
      if (layer[i] && (one.layer === 'near' || !cut[i])) ink[i] = 1
    }
  }

  return ink
}
