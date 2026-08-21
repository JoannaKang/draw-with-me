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
        'M 1315 285 C 1315 188 1382 110 1465 110' +
        ' C 1548 110 1615 188 1615 285' +
        ' C 1615 382 1548 460 1465 460' +
        ' C 1382 460 1315 382 1315 285 Z',
    },
    {
      slug: 'back',
      d:
        'M 400 390 C 425 255 700 265 950 205' +
        ' C 1100 168 1240 120 1340 130' +
        ' C 1415 140 1440 250 1380 330' +
        ' C 1290 455 870 495 600 480' +
        ' C 455 474 388 450 400 390 Z',
    },
    {
      slug: 'belly',
      d:
        'M 475 420 C 680 455 970 462 1260 390' +
        ' C 1325 470 1310 545 1255 585' +
        ' C 1235 645 1200 700 1180 760' +
        ' C 1175 830 1172 880 1168 918' +
        ' C 1122 935 1080 928 1068 908' +
        ' C 1045 830 1030 760 1012 700' +
        ' C 910 700 810 690 750 668' +
        ' C 730 730 705 800 682 872' +
        ' C 638 890 600 878 594 852' +
        ' C 618 780 645 720 670 668' +
        ' C 580 620 500 530 480 450 Z',
    },
  ],
}
