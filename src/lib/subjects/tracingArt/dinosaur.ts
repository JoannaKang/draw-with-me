import type { TracingArt } from '../tracing'

/**
 * 공룡 — 따라 그리기 레이어 (play-loop §9.1, 도안 계약 free-prompt §6.1).
 *
 * Four open trajectories, no closed shape anywhere: a two-year-old is between
 * Lowenfeld's disordered and controlled scribble (PRD 2장), so the drawing is
 * built out of the sweeps an arm makes, not the shapes a wrist makes.
 *
 *   0 등 (anchor) — the tail tip, up over the back, up the neck, to the head.
 *                   One 1200-unit sweep, the longest and best line on the page,
 *                   which is why the arrow goes here (§5.4).
 *   1 배·목 아래  — the underside: a bowl beneath the belly that climbs the
 *                   chest and runs out along the throat, ending short of the
 *                   back line so the head reads as open, not as a mouth full
 *                   of teeth (theme-variations §2.5 S1 — 무표정).
 *   2 뒷다리       — one straight-ish sweep down from the rump. A ∪-shaped
 *                   pair would bend twice (계약 2항) and put its own two lines
 *                   closer than 2W (계약 5항), so each leg is a single stroke.
 *   3 앞다리       — the same single sweep down from the chest.
 *
 * There is no face. Every feature small enough to draw an eye or a smile with
 * is below the contract's minimum stroke length, and detail of that size is
 * banned from this layer anyway (계약 6항) — the face, if a variation wants
 * one, belongs to the colouring layer.
 *
 * Array order is the order the completion animation joins the strokes up in,
 * and nothing else: any stroke can be drawn at any time (§5.5 · 요구 6).
 */
export const DINOSAUR_TRACING: TracingArt = {
  theme: 'dinosaur',
  anchor: 0,
  strokes: [
    { d: 'M 440 345 C 680 325 920 275 1100 215 C 1240 168 1360 115 1430 175 C 1500 235 1495 330 1475 390' },
    { d: 'M 550 545 C 720 625 930 590 1090 530 C 1170 500 1245 490 1270 450' },
    { d: 'M 730 588 C 712 665 680 780 655 858' },
    { d: 'M 1060 540 C 1076 625 1118 780 1135 858' },
  ],
}
