import type { ColouringArt } from '../colouring'

/**
 * 공룡 — 색칠 레이어 (play-loop §9.2, 도안 계약 8·9항).
 *
 * The tracing layer's four sweeps leave an open silhouette — a back, an
 * underside and two legs — and these three areas are the paper inside it, drawn
 * a little wider than the lines so a fill runs a few units past the outline
 * (요구 4). That overshoot is the whole visual identity of "관대한 마스킹"
 * (§6.5): the colour goes slightly outside the lines the way it does with a real
 * crayon, whatever the child's hand did.
 *
 *   head  — 머리·목: the head at the right and the throat under it.
 *   back  — 몸통 등쪽: the length of the back, tail to shoulder.
 *   belly — 배·다리: the underside, and both legs down to the feet.
 *
 * 결정 043이 자산 라운드로 미룬 실루엣 정합이 여기서 끝났다. 세 칸은 서로 맞닿아 —
 * 등의 아랫변과 배의 윗변이 겹치고, 배의 오른쪽이 머리 아래로 들어간다 — 도안 안에
 * 칠할 수 없는 틈이 없다. 다리도 배 칸의 두 갈래로 들어왔다: 아이가 그은 획인데
 * 칠할 수 없는 자리는 두 살에게 고장이다 (§2.1).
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
        'M 1065 285 C 1065 188 1132 110 1215 110' +
        ' C 1298 110 1365 188 1365 285' +
        ' C 1365 382 1298 460 1215 460' +
        ' C 1132 460 1065 382 1065 285 Z',
    },
    {
      slug: 'back',
      d:
        'M 150 390 C 175 255 450 265 700 205' +
        ' C 850 168 990 120 1090 130' +
        ' C 1165 140 1190 250 1130 330' +
        ' C 1040 455 620 495 350 480' +
        ' C 205 474 138 450 150 390 Z',
    },
    {
      slug: 'belly',
      d:
        'M 225 420 C 430 455 720 462 1010 390' +
        ' C 1075 470 1060 545 1005 585' +
        ' C 985 645 950 700 930 760' +
        ' C 925 830 922 880 918 918' +
        ' C 872 935 830 928 818 908' +
        ' C 795 830 780 760 762 700' +
        ' C 660 700 560 690 500 668' +
        ' C 480 730 455 800 432 872' +
        ' C 388 890 350 878 344 852' +
        ' C 368 780 395 720 420 668' +
        ' C 330 620 250 530 230 450 Z',
    },
  ],
}
