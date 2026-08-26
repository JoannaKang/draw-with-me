/**
 * 장면 배경을 그리는 손 — 여섯 장면이 나눠 쓰는 도형 만들기 (scene-reveal §6.3 · §6.6).
 *
 * **시안 라운드에서 그대로 옮겨 왔다.** 좌표를 손으로 적는 대신 함수로 두는 이유는 셋이다:
 *
 *   ① 같은 소재가 여러 장면에 선다 — 구름은 공룡·탈것·자연 셋에 있고, 세 장면의 구름이
 *      서로 다른 손으로 그려지면 한 앱으로 읽히지 않는다 (§6.6의 그림체 일관성).
 *   ② 배경 요소는 **자리와 크기만 다르다.** 값을 인자로 받으면 장면 파일이 구성만 적는다.
 *   ③ 시안의 판정(오너 승인)이 이 궤적에 붙어 있다. 손으로 옮겨 적으면 그 판정이 흐려진다.
 *
 * 규칙은 전부 이 파일 밖에서 온다: 굵기는 `widths.ts`, 얼굴 금지는 N12(배경 요소는
 * 눈코입을 갖지 않는다), 요소당 획 상한 여덟은 N13, 반복 셋은 N7.
 *
 * 좌표는 **무대 좌표**(1900 × 1000)이고 소수점 한 자리로 끊는다 — 그보다 잘게 적으면
 * 자산 파일이 읽히지 않고, 화면에서 보이지도 않는다.
 */

const round = (n: number) => Math.round(n * 10) / 10
const P = (...xs: number[]) => xs.map(round).join(' ')
const rad = (deg: number) => (deg * Math.PI) / 180

/* ── 밑감 ── */

/** 원 — 획 전용. 두 반원 호를 이어 붙인다. */
export function circle(cx: number, cy: number, r: number): string {
  return `M ${P(cx - r, cy)} A ${P(r, r)} 0 1 0 ${P(cx + r, cy)} A ${P(r, r)} 0 1 0 ${P(cx - r, cy)} Z`
}

/** 기운 타원 — 회전을 좌표에 구워 넣는다(변환 없음). */
export function ellipse(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  deg = 0,
  n = 48,
): string {
  const a = rad(deg)
  const ca = Math.cos(a)
  const sa = Math.sin(a)
  let d = ''
  for (let i = 0; i <= n; i += 1) {
    const t = (2 * Math.PI * i) / n
    const x = rx * Math.cos(t)
    const y = ry * Math.sin(t)
    const px = cx + x * ca - y * sa
    const py = cy + x * sa + y * ca
    d += i === 0 ? `M ${P(px, py)}` : ` L ${P(px, py)}`
  }
  return `${d} Z`
}

/**
 * 물결진 닫힌 덩어리 — 구름 방울·수관·연기·덤불의 밑감. 한 획.
 *
 * 정원이 아니라 볼록한 마디가 도는 모양이라 손으로 그린 것으로 읽힌다 (톤앤매너 3장:
 * "완벽한 원과 직선을 쓰지 않는다").
 */
export function puff(
  cx: number,
  cy: number,
  r: number,
  n = 7,
  bulge = 1.26,
  phase = 0,
  sy = 1,
): string {
  const pts: Array<readonly [number, number]> = []
  for (let k = 0; k < n; k += 1) {
    const a = (2 * Math.PI * k) / n - Math.PI / 2 + phase
    pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a) * sy])
  }
  let d = `M ${P(pts[0][0], pts[0][1])}`
  for (let k = 0; k < n; k += 1) {
    const p = pts[k]
    const q = pts[(k + 1) % n]
    const mx = (p[0] + q[0]) / 2 - cx
    const my = (p[1] + q[1]) / 2 - cy
    const ml = Math.hypot(mx, my) || 1
    d += ` Q ${P(cx + (mx / ml) * r * bulge, cy + (my / ml) * r * bulge * sy)} ${P(q[0], q[1])}`
  }
  return `${d} Z`
}

/** 뭉게구름 윤곽 — 한 획, 바닥이 평평하다. */
function cloudBase(x: number, y: number, w: number): string {
  const h = w * 0.5
  return (
    `M ${P(x, y)}` +
    ` C ${P(x - h * 0.28, y)} ${P(x - h * 0.34, y - h * 0.62)} ${P(x + w * 0.08, y - h * 0.66)}` +
    ` C ${P(x + w * 0.07, y - h * 1.02)} ${P(x + w * 0.3, y - h * 1.16)} ${P(x + w * 0.41, y - h * 0.84)}` +
    ` C ${P(x + w * 0.5, y - h * 1.28)} ${P(x + w * 0.8, y - h * 1.2)} ${P(x + w * 0.83, y - h * 0.7)}` +
    ` C ${P(x + w * 1.08, y - h * 0.66)} ${P(x + w * 1.07, y)} ${P(x + w * 0.86, y)} Z`
  )
}

/** 물결선 — 지평선·수평선·바닥 물결. 무대 밖으로 40단위 넘어간다 (§6.1 L5). */
export function wavyLine(y: number, amp: number, wave: number, x0 = -40, x1 = 1940): string {
  let d = `M ${P(x0, y)}`
  for (let x = x0; x < x1; x += wave) {
    d +=
      ` Q ${P(x + wave * 0.25, y - amp)} ${P(x + wave * 0.5, y)}` +
      ` Q ${P(x + wave * 0.75, y + amp)} ${P(x + wave, y)}`
  }
  return d
}

/** 둥근 별 — 한 획. 안쪽 지름이 굵기를 넉넉히 넘도록 `inner`를 크게 잡는다. */
export function star(
  cx: number,
  cy: number,
  r: number,
  arms = 5,
  inner = 0.58,
  rot = -Math.PI / 2,
): string {
  const pts: Array<readonly [number, number]> = []
  for (let k = 0; k < arms * 2; k += 1) {
    const a = (Math.PI * k) / arms + rot
    const rr = k % 2 === 0 ? r : r * inner
    pts.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)])
  }
  let d = `M ${P(pts[0][0], pts[0][1])}`
  for (let k = 1; k <= arms * 2; k += 1) {
    const p = pts[k % (arms * 2)]
    const q = pts[(k - 1) % (arms * 2)]
    d += ` Q ${P((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)} ${P(p[0], p[1])}`
  }
  return `${d} Z`
}

/* ── 하늘 ── */

/** 해 — 톱니 원반 + 뻗는 살. 얼굴은 없다 (N12). */
export function sunRays(cx: number, cy: number, r: number, n = 7): readonly string[] {
  const disc = puff(cx, cy, r, 12, 1.14, 0)
  const rays: string[] = []
  for (let i = 0; i < n; i += 1) {
    const a = rad((360 * i) / n - 90 + 12)
    const c = Math.cos(a)
    const s = Math.sin(a)
    rays.push(
      `M ${P(cx + c * r * 1.3, cy + s * r * 1.3)} L ${P(cx + c * r * 1.72, cy + s * r * 1.72)}`,
    )
  }
  return [disc, ...rays]
}

/** 구름 — 뭉게 윤곽 + 아래쪽 결 하나. */
export function cloud(x: number, y: number, w: number): readonly string[] {
  const h = w * 0.5
  return [
    cloudBase(x, y, w),
    `M ${P(x + w * 0.18, y - h * 0.3)} C ${P(x + w * 0.34, y - h * 0.46)} ${P(x + w * 0.56, y - h * 0.44)} ${P(x + w * 0.7, y - h * 0.28)}`,
  ]
}

/** 새 — 갈매기 한 획. 얼굴 없음. */
export function bird(x: number, y: number, w: number): string {
  return (
    `M ${P(x - w / 2, y)} C ${P(x - w * 0.32, y - w * 0.3)} ${P(x - w * 0.14, y - w * 0.28)} ${P(x, y - w * 0.06)}` +
    ` C ${P(x + w * 0.14, y - w * 0.28)} ${P(x + w * 0.32, y - w * 0.3)} ${P(x + w / 2, y)}`
  )
}

/* ── 땅의 물건 ── */

/** 집 — 벽·지붕 + 처마선 + 문 + 문 X자 + 창 + 창 십자. 레퍼런스 헛간의 문법. */
export function house(
  cx: number,
  baseY: number,
  w: number,
  wallH: number,
  roofH: number,
): readonly string[] {
  const l = cx - w / 2
  const r = cx + w / 2
  const wt = baseY - wallH
  const rt = wt - roofH
  const body = `M ${P(l, baseY)} L ${P(l, wt)} L ${P(l - w * 0.1, wt)} L ${P(cx, rt)} L ${P(r + w * 0.1, wt)} L ${P(r, wt)} L ${P(r, baseY)} Z`
  const eave = `M ${P(l, wt)} L ${P(r, wt)}`
  const dw = w * 0.3
  const dh = wallH * 0.62
  const dl = cx - dw / 2
  const dr = cx + dw / 2
  const dt = baseY - dh
  const door = `M ${P(dl, baseY)} L ${P(dl, dt)} L ${P(dr, dt)} L ${P(dr, baseY)}`
  const doorX = `M ${P(dl, baseY)} L ${P(dr, dt)} M ${P(dr, baseY)} L ${P(dl, dt)}`
  const ww = w * 0.2
  const wy = wt + wallH * 0.2
  const wl = l + w * 0.1
  const win = `M ${P(wl, wy)} L ${P(wl + ww, wy)} L ${P(wl + ww, wy + ww)} L ${P(wl, wy + ww)} Z`
  const winX = `M ${P(wl + ww / 2, wy)} L ${P(wl + ww / 2, wy + ww)} M ${P(wl, wy + ww / 2)} L ${P(wl + ww, wy + ww / 2)}`
  const gable = `M ${P(cx, rt + roofH * 0.3)} L ${P(cx, wt)}`
  return [body, eave, door, doorX, win, winX, gable]
}

/** 나무 — 수관 + 안쪽 결 둘 + 줄기 + 가지 둘. */
export function tree(x: number, baseY: number, cr: number, trunkH: number): readonly string[] {
  const cy = baseY - trunkH - cr * 0.5
  return [
    puff(x, cy, cr, 9, 1.18, 0.3),
    `M ${P(x - cr * 0.56, cy - cr * 0.3)} C ${P(x - cr * 0.3, cy - cr * 0.06)} ${P(x - cr * 0.18, cy + cr * 0.14)} ${P(x - cr * 0.14, cy + cr * 0.36)}`,
    `M ${P(x + cr * 0.58, cy - cr * 0.16)} C ${P(x + cr * 0.34, cy + cr * 0.06)} ${P(x + cr * 0.24, cy + cr * 0.18)} ${P(x + cr * 0.2, cy + cr * 0.4)}`,
    `M ${P(x, baseY)} L ${P(x, cy + cr * 0.55)}`,
    `M ${P(x, cy + cr * 0.95)} L ${P(x - cr * 0.34, cy + cr * 0.62)}`,
    `M ${P(x, cy + cr * 1.16)} L ${P(x + cr * 0.34, cy + cr * 0.84)}`,
  ]
}

/** 야자수 — 줄기 + 잎 셋 + 줄기 마디 둘. */
export function palm(
  x: number,
  baseY: number,
  h: number,
  lean = 0,
  len = 0.5,
): readonly string[] {
  const topX = x + lean * h
  const topY = baseY - h
  const L = h * len
  const tx = (t: number) => x + (topX - x) * t * t
  const ty = (t: number) => baseY - h * t
  const trunk = `M ${P(x, baseY)} C ${P(x + (topX - x) * 0.1, baseY - h * 0.44)} ${P(topX - (topX - x) * 0.24, topY + h * 0.34)} ${P(topX, topY)}`
  const leaf = (dx: number, dy: number) => {
    const ex = topX + dx
    const ey = topY + dy
    const mx = (topX + ex) / 2
    const my = (topY + ey) / 2
    let nx = -(ey - topY)
    let ny = ex - topX
    const nl = Math.hypot(nx, ny) || 1
    const bl = L * 0.42
    nx = (nx / nl) * bl
    ny = (ny / nl) * bl
    return `M ${P(topX, topY)} Q ${P(mx + nx, my + ny)} ${P(ex, ey)} Q ${P(mx - nx, my - ny)} ${P(topX, topY)} Z`
  }
  const knots = [0.3, 0.58].map((t) => {
    const kx = tx(t)
    const ky = ty(t)
    return `M ${P(kx - h * 0.05, ky)} Q ${P(kx, ky - h * 0.035)} ${P(kx + h * 0.05, ky)}`
  })
  return [trunk, leaf(-L * 0.98, L * 0.3), leaf(L * 0.04, -L * 0.78), leaf(L * 0.98, L * 0.3), ...knots]
}

/** 덤불 — 돔 + 안쪽 갈래 둘. */
export function bush(cx: number, baseY: number, w: number, h: number): readonly string[] {
  const l = cx - w / 2
  const r = cx + w / 2
  const dome =
    `M ${P(l, baseY)}` +
    ` C ${P(l, baseY - h * 0.74)} ${P(cx - w * 0.34, baseY - h * 1.08)} ${P(cx - w * 0.16, baseY - h * 0.88)}` +
    ` C ${P(cx - w * 0.1, baseY - h * 1.26)} ${P(cx + w * 0.14, baseY - h * 1.24)} ${P(cx + w * 0.18, baseY - h * 0.84)}` +
    ` C ${P(cx + w * 0.34, baseY - h * 1.04)} ${P(r, baseY - h * 0.74)} ${P(r, baseY)} Z`
  return [
    dome,
    `M ${P(cx - w * 0.24, baseY)} C ${P(cx - w * 0.26, baseY - h * 0.5)} ${P(cx - w * 0.18, baseY - h * 0.62)} ${P(cx - w * 0.12, baseY - h * 0.7)}`,
    `M ${P(cx + w * 0.22, baseY)} C ${P(cx + w * 0.24, baseY - h * 0.48)} ${P(cx + w * 0.16, baseY - h * 0.6)} ${P(cx + w * 0.1, baseY - h * 0.68)}`,
  ]
}

/** 바위 — 돔 + 금 하나. */
export function rock(cx: number, baseY: number, w: number, h: number): readonly string[] {
  return [
    `M ${P(cx - w / 2, baseY)} C ${P(cx - w * 0.46, baseY - h * 0.8)} ${P(cx - w * 0.16, baseY - h)} ${P(cx + w * 0.06, baseY - h * 0.92)}` +
      ` C ${P(cx + w * 0.32, baseY - h * 0.84)} ${P(cx + w / 2, baseY - h * 0.46)} ${P(cx + w / 2, baseY)} Z`,
    `M ${P(cx - w * 0.18, baseY)} L ${P(cx - w * 0.04, baseY - h * 0.44)} L ${P(cx + w * 0.16, baseY - h * 0.5)}`,
  ]
}

/** 작은 꽃 — 줄기 + 꽃잎 고리 + 꽃심. 얼굴 없음 (N12 · 결정 069). */
export function flower(x: number, baseY: number, h: number, r: number): readonly string[] {
  const cy = baseY - h
  return [
    `M ${P(x, baseY)} C ${P(x - r * 0.3, baseY - h * 0.4)} ${P(x + r * 0.3, baseY - h * 0.7)} ${P(x, cy)}`,
    puff(x, cy, r, 5, 1.5, 0),
    circle(x, cy, r * 0.34),
  ]
}

/** 새싹 — 줄기 + 잎 둘 + 잎맥 둘. */
export function sprout(x: number, baseY: number, h: number, L: number): readonly string[] {
  const topY = baseY - h
  const out = [
    `M ${P(x, baseY)} C ${P(x - h * 0.1, baseY - h * 0.4)} ${P(x + h * 0.1, baseY - h * 0.7)} ${P(x, topY)}`,
  ]
  for (const s of [-1, 1]) {
    const ex = x + s * L * 0.92
    const ey = topY - L * 0.34
    const mx = (x + ex) / 2
    const my = (topY + ey) / 2
    let nx = -(ey - topY)
    let ny = ex - x
    const nl = Math.hypot(nx, ny) || 1
    const bl = L * 0.44
    nx = (nx / nl) * bl
    ny = (ny / nl) * bl
    out.push(`M ${P(x, topY)} Q ${P(mx + nx, my + ny)} ${P(ex, ey)} Q ${P(mx - nx, my - ny)} ${P(x, topY)} Z`)
    out.push(`M ${P(x, topY)} Q ${P(mx, my)} ${P(ex, ey)}`)
  }
  return out
}

/** 언덕 — 한 획. 원경 대형이라 N9의 예외를 받는다. */
export function hill(cx: number, baseY: number, w: number, h: number): string {
  return `M ${P(cx - w / 2, baseY)} C ${P(cx - w * 0.3, baseY - h * 1.1)} ${P(cx + w * 0.3, baseY - h * 1.1)} ${P(cx + w / 2, baseY)}`
}

/** 도시 능선 — 계단 + 세로 가름 둘 + 창 넷. */
export function skyline(
  x0: number,
  x1: number,
  baseY: number,
  tops: readonly number[],
): readonly string[] {
  const n = tops.length
  const w = (x1 - x0) / n
  let d = `M ${P(x0, baseY)}`
  for (let i = 0; i < n; i += 1) {
    const t = baseY - tops[i]
    d += ` L ${P(x0 + i * w, t)} L ${P(x0 + (i + 1) * w, t)}`
  }
  d += ` L ${P(x1, baseY)}`
  const divs = [1, 2]
    .filter((i) => i < n)
    .map(
      (i) =>
        `M ${P(x0 + i * w, baseY)} L ${P(x0 + i * w, baseY - Math.min(tops[i - 1], tops[i]) * 0.84)}`,
    )
  const wins: string[] = []
  for (let i = 0; i < n; i += 1) {
    for (const t of [0.34, 0.62]) {
      const wy = baseY - tops[i] * t
      const s = w * 0.22
      wins.push(
        `M ${P(x0 + i * w + w / 2 - s / 2, wy)} L ${P(x0 + i * w + w / 2 + s / 2, wy)} L ${P(x0 + i * w + w / 2 + s / 2, wy + s)} L ${P(x0 + i * w + w / 2 - s / 2, wy + s)} Z`,
      )
    }
  }
  return [d, ...divs, ...wins.slice(0, 4)]
}

/** 신호등 — 기둥 + 통 + 등 셋. 얼굴 없음. */
export function trafficLight(x: number, baseY: number, h: number, bw: number): readonly string[] {
  const bt = baseY - h
  const bh = bw * 2.4
  return [
    `M ${P(x, baseY)} L ${P(x, bt + bh)}`,
    `M ${P(x - bw / 2, bt + bh)} L ${P(x - bw / 2, bt)} L ${P(x + bw / 2, bt)} L ${P(x + bw / 2, bt + bh)} Z`,
    circle(x, bt + bh * 0.2, bw * 0.26),
    circle(x, bt + bh * 0.5, bw * 0.26),
    circle(x, bt + bh * 0.8, bw * 0.26),
  ]
}

/** 나비 — 날개 둘 + 몸 + 더듬이 둘 + 날개 무늬 둘. 얼굴 없음. */
export function butterfly(cx: number, cy: number, w: number, h: number): readonly string[] {
  const wing = (s: number) =>
    `M ${P(cx, cy - h * 0.3)}` +
    ` C ${P(cx + s * w * 0.26, cy - h * 0.66)} ${P(cx + s * w * 0.5, cy - h * 0.46)} ${P(cx + s * w * 0.46, cy - h * 0.1)}` +
    ` C ${P(cx + s * w * 0.43, cy + h * 0.14)} ${P(cx + s * w * 0.22, cy + h * 0.16)} ${P(cx + s * w * 0.11, cy + h * 0.04)}` +
    ` C ${P(cx + s * w * 0.3, cy + h * 0.26)} ${P(cx + s * w * 0.26, cy + h * 0.56)} ${P(cx + s * w * 0.06, cy + h * 0.5)}` +
    ` C ${P(cx + s * w * 0.02, cy + h * 0.4)} ${P(cx, cy + h * 0.2)} ${P(cx, cy + h * 0.06)} Z`
  const body = `M ${P(cx, cy - h * 0.34)} C ${P(cx - w * 0.03, cy - h * 0.08)} ${P(cx - w * 0.03, cy + h * 0.16)} ${P(cx, cy + h * 0.4)}`
  const ant = (s: number) =>
    `M ${P(cx, cy - h * 0.34)} C ${P(cx + s * w * 0.08, cy - h * 0.52)} ${P(cx + s * w * 0.16, cy - h * 0.58)} ${P(cx + s * w * 0.22, cy - h * 0.62)}`
  const vein = (s: number) =>
    `M ${P(cx + s * w * 0.07, cy - h * 0.14)} C ${P(cx + s * w * 0.22, cy - h * 0.34)} ${P(cx + s * w * 0.36, cy - h * 0.32)} ${P(cx + s * w * 0.41, cy - h * 0.18)}`
  return [wing(-1), wing(1), body, ant(-1), ant(1), vein(-1), vein(1)]
}

/* ── 화산 (§6.5 V1~V7) ── */

/** 화산 — 능선 + 등줄 둘. 밑동은 지평선이 받는다. */
export function volcano(cx: number, baseY: number, w: number, h: number): readonly string[] {
  const l = cx - w / 2
  const r = cx + w / 2
  const topY = baseY - h
  const cl = cx - w * 0.21
  const cr = cx + w * 0.21
  const ridge =
    `M ${P(l, baseY)} C ${P(l + w * 0.13, baseY - h * 0.42)} ${P(cl - w * 0.09, topY + h * 0.24)} ${P(cl, topY - h * 0.04)}` +
    ` C ${P(cx - w * 0.13, topY + h * 0.26)} ${P(cx + w * 0.13, topY + h * 0.26)} ${P(cr, topY - h * 0.04)}` +
    ` C ${P(cr + w * 0.09, topY + h * 0.24)} ${P(r - w * 0.13, baseY - h * 0.42)} ${P(r, baseY)}`
  const flankL = `M ${P(cl - w * 0.05, topY + h * 0.18)} C ${P(cx - w * 0.22, baseY - h * 0.56)} ${P(cx - w * 0.27, baseY - h * 0.4)} ${P(cx - w * 0.31, baseY - h * 0.22)}`
  const flankR = `M ${P(cr + w * 0.05, topY + h * 0.18)} C ${P(cx + w * 0.23, baseY - h * 0.54)} ${P(cx + w * 0.29, baseY - h * 0.38)} ${P(cx + w * 0.33, baseY - h * 0.2)}`
  return [ridge, flankL, flankR]
}

/** 튀어 오르는 용암 방울 셋 — **위·옆으로만** (V2 · V3). 뾰족한 파편이 아니다. */
export function lava(cx: number, topY: number, w: number, h: number): readonly string[] {
  return (
    [
      [-0.3, 0.22, 0.07],
      [-0.02, 0.34, 0.085],
      [0.28, 0.18, 0.06],
    ] as const
  ).map(([dx, dy, rr]) => puff(cx + w * dx, topY - h * dy, w * rr, 6, 1.24, 0.4))
}

/** 분출 — 위로 솟는 둥근 덩어리 두 겹 (V3). */
export function smoke(cx: number, baseY: number, w: number, h: number): readonly string[] {
  const lobe = (sw: number, sh: number, oy: number) => {
    const x = cx
    const y = baseY - oy
    return (
      `M ${P(x - sw * 0.22, y)}` +
      ` C ${P(x - sw * 0.38, y - sh * 0.08)} ${P(x - sw * 0.42, y - sh * 0.26)} ${P(x - sw * 0.26, y - sh * 0.34)}` +
      ` C ${P(x - sw * 0.48, y - sh * 0.42)} ${P(x - sw * 0.44, y - sh * 0.68)} ${P(x - sw * 0.22, y - sh * 0.68)}` +
      ` C ${P(x - sw * 0.3, y - sh * 0.94)} ${P(x + sw * 0.0, y - sh * 1.1)} ${P(x + sw * 0.14, y - sh * 0.92)}` +
      ` C ${P(x + sw * 0.38, y - sh * 1.0)} ${P(x + sw * 0.52, y - sh * 0.74)} ${P(x + sw * 0.34, y - sh * 0.6)}` +
      ` C ${P(x + sw * 0.52, y - sh * 0.48)} ${P(x + sw * 0.46, y - sh * 0.22)} ${P(x + sw * 0.24, y - sh * 0.2)}` +
      ` C ${P(x + sw * 0.28, y - sh * 0.06)} ${P(x + sw * 0.16, y)} ${P(x + sw * 0.04, y)} Z`
    )
  }
  return [lobe(w, h, 0), lobe(w * 0.52, h * 0.46, h * 0.16)]
}

/* ── 바다 ── */

/** 작은 물고기 — 몸 + 꼬리 + 아가미. 얼굴 없음 (N12). */
export function minnow(x: number, y: number, w: number, dir = 1): readonly string[] {
  const h = w * 0.58
  return [
    `M ${P(x + dir * w * 0.5, y)} C ${P(x + dir * w * 0.28, y - h * 0.62)} ${P(x - dir * w * 0.06, y - h * 0.58)} ${P(x - dir * w * 0.24, y)}` +
      ` C ${P(x - dir * w * 0.06, y + h * 0.58)} ${P(x + dir * w * 0.28, y + h * 0.62)} ${P(x + dir * w * 0.5, y)} Z`,
    `M ${P(x - dir * w * 0.24, y)} C ${P(x - dir * w * 0.44, y - h * 0.4)} ${P(x - dir * w * 0.56, y - h * 0.56)} ${P(x - dir * w * 0.6, y - h * 0.64)}` +
      ` C ${P(x - dir * w * 0.68, y - h * 0.2)} ${P(x - dir * w * 0.68, y + h * 0.2)} ${P(x - dir * w * 0.6, y + h * 0.64)}` +
      ` C ${P(x - dir * w * 0.56, y + h * 0.56)} ${P(x - dir * w * 0.44, y + h * 0.4)} ${P(x - dir * w * 0.24, y)} Z`,
    `M ${P(x + dir * w * 0.2, y - h * 0.42)} C ${P(x + dir * w * 0.08, y - h * 0.1)} ${P(x + dir * w * 0.08, y + h * 0.1)} ${P(x + dir * w * 0.2, y + h * 0.42)}`,
  ]
}

/** 가는 해초 — 밑동에서 갈라지는 한 획 + 곁가지 하나. */
export function weedThin(x: number, baseY: number, h: number, spread: number): readonly string[] {
  const k = baseY - h * 0.28
  const strand = (s: number) => {
    let d = ` M ${P(x, k)}`
    const n = 2
    const top = baseY - h
    for (let i = 0; i < n; i += 1) {
      const y0 = k + ((top - k) * i) / n
      const y1 = k + ((top - k) * (i + 1)) / n
      const bx = x + s * spread * ((i + 1) / n)
      d += ` C ${P(bx + (i % 2 ? -1 : 1) * spread * 0.4, y0 + (y1 - y0) * 0.4)} ${P(bx + (i % 2 ? 1 : -1) * spread * 0.2, y1 - (y1 - y0) * 0.4)} ${P(bx, y1)}`
    }
    return d
  }
  return [
    `M ${P(x, baseY)} L ${P(x, k)}${strand(-1)}${strand(1)}`,
    `M ${P(x, k + h * 0.14)} C ${P(x + spread * 0.5, k + h * 0.04)} ${P(x + spread * 0.8, k - h * 0.16)} ${P(x + spread * 0.72, k - h * 0.34)}`,
  ]
}

/** 넓은 잎 해초 — 잎 둘 + 잎맥 둘. */
export function weedBroad(x: number, baseY: number, h: number, w: number): readonly string[] {
  const out: string[] = []
  for (const [s, sc] of [
    [-1, 0.82],
    [1, 1],
  ] as const) {
    const ex = x + s * w * 0.5
    const ey = baseY - h * sc
    const mx = (x + ex) / 2
    const my = (baseY + ey) / 2
    let nx = -(ey - baseY)
    let ny = ex - x
    const nl = Math.hypot(nx, ny) || 1
    const bl = h * 0.34
    nx = (nx / nl) * bl
    ny = (ny / nl) * bl
    out.push(`M ${P(x, baseY)} Q ${P(mx + nx, my + ny)} ${P(ex, ey)} Q ${P(mx - nx, my - ny)} ${P(x, baseY)} Z`)
    out.push(`M ${P(x, baseY)} Q ${P(mx, my)} ${P(ex, ey)}`)
  }
  return out
}

/** 불가사리 — 윤곽 + 안쪽 별 + 가운데 고리. */
export function starfish(cx: number, cy: number, r: number): readonly string[] {
  return [star(cx, cy, r, 5, 0.58), star(cx, cy, r * 0.56, 5, 0.58), circle(cx, cy, r * 0.16)]
}

/** 거품 — 원 + 반짝임 호. */
export function bubble(cx: number, cy: number, r: number): readonly string[] {
  return [
    circle(cx, cy, r),
    `M ${P(cx - r * 0.48, cy - r * 0.2)} Q ${P(cx - r * 0.44, cy - r * 0.56)} ${P(cx - r * 0.08, cy - r * 0.62)}`,
  ]
}

/* ── 우주 ── */

/** 고리 달린 행성 — 원 + 고리 + 표면 띠 둘. */
export function ringedPlanet(
  cx: number,
  cy: number,
  r: number,
  rx: number,
  ry: number,
  deg: number,
): readonly string[] {
  return [
    circle(cx, cy, r),
    ellipse(cx, cy, rx, ry, deg),
    `M ${P(cx - r * 0.84, cy - r * 0.36)} C ${P(cx - r * 0.3, cy - r * 0.6)} ${P(cx + r * 0.3, cy - r * 0.52)} ${P(cx + r * 0.86, cy - r * 0.28)}`,
    `M ${P(cx - r * 0.8, cy + r * 0.46)} C ${P(cx - r * 0.28, cy + r * 0.24)} ${P(cx + r * 0.3, cy + r * 0.28)} ${P(cx + r * 0.78, cy + r * 0.5)}`,
  ]
}

/** 작은 행성 — 원 + 분화구 둘. */
export function smallPlanet(cx: number, cy: number, r: number): readonly string[] {
  return [
    circle(cx, cy, r),
    circle(cx - r * 0.3, cy - r * 0.22, r * 0.22),
    circle(cx + r * 0.28, cy + r * 0.3, r * 0.16),
  ]
}

/** 초승달 — 뿔 + 분화구 셋. 얼굴 없음 (N12 — 웃는 달을 그리지 않는다). */
export function moon(cx: number, cy: number, r: number): readonly string[] {
  return [
    `M ${P(cx + r * 0.44, cy - r * 0.9)} C ${P(cx - r * 0.8, cy - r * 0.82)} ${P(cx - r * 0.8, cy + r * 0.82)} ${P(cx + r * 0.44, cy + r * 0.9)}` +
      ` C ${P(cx - r * 0.06, cy + r * 0.56)} ${P(cx - r * 0.06, cy - r * 0.56)} ${P(cx + r * 0.44, cy - r * 0.9)} Z`,
    circle(cx - r * 0.42, cy + r * 0.02, r * 0.14),
    circle(cx - r * 0.28, cy + r * 0.38, r * 0.085),
    circle(cx - r * 0.22, cy - r * 0.4, r * 0.065),
  ]
}

/** 나선 은하 — 팔 둘 + 중심. */
export function galaxy(cx: number, cy: number, r: number): readonly string[] {
  const arm = (ph: number) => {
    let d = ''
    const n = 60
    for (let i = 0; i <= n; i += 1) {
      const t = i / n
      const a = ph + t * 1.15 * 2 * Math.PI
      const rr = r * (0.16 + 0.84 * t)
      const x = cx + rr * Math.cos(a)
      const y = cy + rr * Math.sin(a) * 0.72
      d += i === 0 ? `M ${P(x, y)}` : ` L ${P(x, y)}`
    }
    return d
  }
  return [arm(0), arm(Math.PI), circle(cx, cy, r * 0.16)]
}

/** 반짝이 — 네 갈래 한 획. */
export function sparkle(cx: number, cy: number, r: number): string {
  return (
    `M ${P(cx, cy - r)} Q ${P(cx + r * 0.16, cy - r * 0.16)} ${P(cx + r, cy)}` +
    ` Q ${P(cx + r * 0.16, cy + r * 0.16)} ${P(cx, cy + r)}` +
    ` Q ${P(cx - r * 0.16, cy + r * 0.16)} ${P(cx - r, cy)}` +
    ` Q ${P(cx - r * 0.16, cy - r * 0.16)} ${P(cx, cy - r)} Z`
  )
}

/** 유성 — 머리 + 꼬리 셋. 위·옆으로 흐른다 (V2). */
export function comet(
  cx: number,
  cy: number,
  r: number,
  len: number,
  deg: number,
): readonly string[] {
  const a = rad(deg)
  const c = Math.cos(a)
  const s = Math.sin(a)
  const streak = (off: number, k: number) =>
    `M ${P(cx - c * r * 1.6 - s * off, cy - s * r * 1.6 + c * off)} L ${P(cx - c * len * k - s * off * 1.6, cy - s * len * k + c * off * 1.6)}`
  return [circle(cx, cy, r), streak(0, 1), streak(-r * 1.15, 0.72), streak(r * 1.15, 0.72)]
}

/** 무지개 — 동심 호 여럿. 색이 없으므로 띠의 수만 남는다 (Q1). */
export function rainbow(
  cx: number,
  cy: number,
  rOuter: number,
  gap: number,
  n = 3,
  a0 = 180,
  a1 = 360,
): readonly string[] {
  return Array.from({ length: n }, (_, i) => {
    const r = rOuter - i * gap
    const p = (deg: number) => [cx + r * Math.cos(rad(deg)), cy + r * Math.sin(rad(deg))] as const
    const [x0, y0] = p(a0)
    const [x1, y1] = p(a1)
    return `M ${P(x0, y0)} A ${P(r, r)} 0 0 1 ${P(x1, y1)}`
  })
}
