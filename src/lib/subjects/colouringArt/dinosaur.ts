import type { ColouringArt } from '../colouring'

/**
 * 공룡 — 색칠 레이어 (play-loop §9.2, 도안 계약 8·9항).
 *
 * 자리표시자 품질이다. The tracing layer's four sweeps leave an open silhouette —
 * a back, an underside and two legs — and these three areas are the paper inside
 * it, drawn a little wider than the lines so a fill runs a few units past the
 * outline (요구 4). That overshoot is the whole visual identity of "관대한
 * 마스킹" (§6.5): the colour goes slightly outside the lines the way it does with
 * a real crayon, whatever the child's hand did.
 *
 *   head  — 머리·목: the head at the right and the throat under it.
 *   back  — 몸통 등쪽: the length of the back, tail to shoulder.
 *   belly — 배·다리쪽: the underside, down to where the legs leave the body.
 *
 * 기본색은 없다 (요구 5). No area names a colour, because an area with a right
 * colour makes every other colour a wrong one (PRD 4.7).
 *
 * 여백은 영역이 아니다 (요구 7) — everything outside these three is bare paper,
 * and a mark there stays a mark (§6.5).
 */
export const DINOSAUR_COLOURING: ColouringArt = {
  theme: 'dinosaur',
  regions: [
    {
      slug: 'head',
      d:
        'M 995 285 C 1010 170 1105 88 1200 128' +
        ' C 1292 168 1300 335 1272 442' +
        ' C 1244 548 1070 556 1016 474' +
        ' C 976 410 978 348 995 285 Z',
    },
    {
      slug: 'back',
      d:
        'M 175 300 C 380 258 590 200 820 140' +
        ' C 905 118 960 155 966 235' +
        ' C 972 310 905 350 800 378' +
        ' C 610 425 400 440 250 424' +
        ' C 180 415 145 330 175 300 Z',
    },
    {
      slug: 'belly',
      d:
        'M 250 405 C 415 445 645 435 815 385' +
        ' C 890 362 960 408 968 476' +
        ' C 976 548 890 616 780 638' +
        ' C 600 668 400 656 292 614' +
        ' C 232 587 212 478 250 405 Z',
    },
  ],
}
