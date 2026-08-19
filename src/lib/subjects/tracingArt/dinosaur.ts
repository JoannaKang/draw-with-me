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
    { d: 'M 190 345 C 430 325 670 275 850 215 C 990 168 1110 115 1180 175 C 1250 235 1245 330 1225 390' },
    { d: 'M 300 545 C 470 625 680 590 840 530 C 920 500 995 490 1020 450' },
    { d: 'M 480 588 C 462 665 430 780 405 858' },
    { d: 'M 810 540 C 826 625 868 780 885 858' },
  ],
}
