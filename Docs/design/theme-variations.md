# 테마 × 변주 콘텐츠 카탈로그 (초안)

> 결정 023에 따라 타일은 소재 확정이 아니라 **테마 선택**이 되었다. 테마를 탭하면 "어떤 공룡을
> 그리고 싶어?"라는 좁혀진 질문과 함께 **추천 변주**가 제시된다. 이 문서는 그 변주의 **콘텐츠 목록
> 초안**과, 각 변주가 만족해야 할 제작 규칙을 정한다.
>
> 화면 구조·인터랙션은 [flows/session-setup-and-subject.md §6](./flows/session-setup-and-subject.md),
> 도안 계약 11항은 [flows/free-prompt.md §6.1](./flows/free-prompt.md)에 있다.
>
> **이 문서는 색·폰트·px 값을 정하지 않는다.** 소품의 "색"을 말할 때도 그것은 어떤 형태가
> 색칠 레이어에 존재하는가를 뜻하지, 어떤 색인가를 뜻하지 않는다 — 색은 ui 소관이다.

---

## 1. 이 카탈로그가 서 있는 전제

| 전제 | 출처 |
|---|---|
| 추천 변주는 전부 **번들 내 사전 제작 정적 SVG**다. 서버 호출도, 대기도, 네트워크 실패 경로도 없다 | 결정 023 CTO 아키텍처 지침 · 결정 010의 확장 |
| 그래서 도안 계약 검증은 **런타임이 아니라 제작 시점**에 사람이 건다 | flows/session-setup-and-subject.md §6.7 |
| 한 테마의 **따라 그리기 레이어는 변주들 사이에서 동일하다** — 의외성은 색칠 레이어에만 있다 | 도안 계약 7항 (PRD 4.1) |
| 변주 이름은 전부 `[꾸밈] + [소재]` 구조다 — 이름 자체가 자유 입력으로 건너가는 프롬프트 예시가 된다 | PRD 1.2 · flows/free-prompt.md §3.4 |
| 자유 입력(SX) 생성물은 이 카탈로그와 무관하며, 계약 검증과 프리셋 상속 규칙을 그대로 따른다 | flows/free-prompt.md §6 |

**PRD 4.1의 "30종 이상"이 여기서 달성된다.** 테마 8 + 변주 32 = **자산 40종**. 테마를 늘려서가 아니라 각 테마가 변주를 갖는 구조로 채운다. 첫 배포의 콘텐츠 게이트는 테마당 plain + 변주 3장(= 32종)이다.

---

## 2. 변주 제작 규칙

각 변주는 아래를 **전부** 만족해야 카탈로그에 오른다. 하나라도 어긋나면 자산을 고치거나 변주를 교체한다.

### 2.1 따라 그리기 레이어 — 손대지 않는다

| # | 규칙 | 근거 |
|---|---|---|
| T1 | 변주의 따라 그리기 레이어는 **테마 기본 도안과 같다.** 새 획을 추가하지 않는다 | 도안 계약 1·7항, PRD 4.1 난이도 불변 |
| T2 | 따라서 획 수 3~5, 한 획 안의 방향 전환 1회 이하, 최소 획 길이(짧은 변의 25%), 인접 획 간격(가이드 굵기 2배)은 **테마 기본 도안에서 이미 검증된 값을 그대로 물려받는다** | 도안 계약 1~5항 |
| T3 | 검수 문장: **"축구하는 공룡"과 "공룡"의 따라 그리기 레이어를 나란히 놓았을 때 구분되지 않아야 한다** | flows/free-prompt.md §6.3 |

### 2.2 색칠 레이어 — 여기에만 의외성이 있다

| # | 규칙 | 근거 |
|---|---|---|
| C1 | 소품은 **카드당 최대 2개** | 도안 계약 8항(색칠 영역 3~6개)을 넘지 않기 위해 |
| C2 | 색칠 영역 총합 = 기본 도안 영역 + 소품 영역 ≤ **6개**, 최소 3개 | 도안 계약 8항 |
| C3 | 소품 한 개의 색칠 영역은 아이 탭 타깃 규격에 준한다(화면 짧은 변의 20%) | 도안 계약 9항, PRD 4.3 |
| C4 | 소품은 **몸통을 가리지 않는다.** 아이가 칠할 가장 큰 면은 언제나 소재 자신이다 | PRD 4.7 — 살아나는 것은 아이가 칠한 그 소재다 |

### 2.3 카드 그림 (변주판 미리보기)

| # | 규칙 | 근거 |
|---|---|---|
| P1 | 카드 그림은 **색칠 레이어까지 합친 미리보기**다 | 따라 그리기 레이어만 쓰면 네 장이 전부 똑같아 보인다(T1) |
| P2 | 소품은 **선으로 또렷하게, 카드 면적의 1/3 이상** | 작은 뱃지 변별은 2세에게 정밀 과제다(PRD 2장 손-눈 협응) |
| P3 | 색은 **한 톤만 옅게.** 카드가 완성된 색칠 예시로 보이면 안 된다 | PRD 4.7("아이가 칠한 그대로"), PRD 2장 평가/피드백 민감성 — 정답 그림을 만들지 않는다 |
| P4 | plain 카드의 그림은 **테마 타일의 그림과 같다** | "내가 방금 가리킨 그거"라는 식별(flows §6.7) |

### 2.4 동작 프리셋

| # | 규칙 | 근거 |
|---|---|---|
| M1 | 변주마다 프리셋을 **하나 지정한다.** 테마 기본을 반드시 상속하지는 않는다 — 수영하는 공룡은 `swim`이다 | PRD 4.7의 상속 규칙은 형상을 예측할 수 없는 **생성물**을 위한 것이고, 사람이 만든 자산에는 적용할 이유가 없다 |
| M2 | 프리셋은 **`walk` / `run` / `swim` / `fly` / `bounce` 5종을 벗어나지 않는다** | 결정 014의 "5종 커버로 애니메이션 엔진이 완결된다"는 논리를 32종에서도 유지 |
| M3 | SX 생성물은 M1의 예외다 — PRD 4.7대로 **기본 소재의 동작을 따른다** | flows/free-prompt.md 도안 계약 10항 |

### 2.5 안전

| # | 규칙 | 근거 |
|---|---|---|
| S1 | 이빨·발톱·으르렁 표정·추격·부서짐을 그리지 않는다. 얼굴이 있는 소재는 **웃거나 무표정**이다 | 도안 계약 11항, PRD 4.5 공포 소재 제외 |
| S2 | 불·물·바람 같은 요소는 **동글한 방울 서너 개**로 표현하고 **위 또는 옆을 향한다.** 아래로 덮치는 방향을 그리지 않는다 | 위와 같음 |
| S3 | 소방차에는 **불을 그리지 않는다.** 차만 그린다 | 위와 같음 |
| S4 | 밤·어둠을 소재로 쓰지 않는다 | 2세 정서 안전 여유분 |

> **"불 뿜는 공룡"에 대해**: 결정 023 본문이 오너 예시로 명시했지만, 결정 014는 공포 소재 배제를 첫 셋의 원칙으로 삼았고 계약 11항도 무서운 형상을 금지한다. S2 규칙(동글한 불꽃 세 방울, 위를 향함) + S1 규칙(웃는 얼굴, 이빨 없음)을 적용하면 **생일 초에 가까운 인상**이 되어 계약 안에 들어온다고 판단해 포함시켰다. 최종 판단은 오너 확인 사항이다(flows §12 질문 3).

---

## 3. 카탈로그 — 8테마 × 4변주

각 표의 4행이 **변주 풀**이고, 한 세션에 노출되는 것은 그중 3개다(flows §6.8 회전 규칙). plain 카드는 표에 없다 — 언제나 첫 자리에 따로 붙는다.

**읽는 법**: `slug`는 i18n 키와 자산 파일명의 마디다. "소품"은 색칠 레이어에만 존재한다. "영역"은 색칠 영역 총합 예상치(기본 + 소품, 계약 8항의 3~6개 안).

### 3.1 공룡 · Dinosaur — 기본 `run`

| slug | ko | en-GB | 소품 (색칠 레이어) | 프리셋 | 영역 |
|---|---|---|---|---|---|
| `football` | 축구하는 공룡 | Dinosaur playing football | 축구공, 머리띠 | `run` | 5 |
| `swim` | 수영하는 공룡 | Swimming dinosaur | 물결 띠, 튜브 | `swim` | 5 |
| `fire` | 불 뿜는 공룡 | Fire-breathing dinosaur | 동글한 불꽃 세 방울 (§2.5 S2) | `run` | 4 |
| `cake` | 케이크 든 공룡 | Dinosaur with a cake | 케이크, 고깔모자 | `bounce` | 5 |

### 3.2 고양이 · Cat — 기본 `walk`

| slug | ko | en-GB | 소품 | 프리셋 | 영역 |
|---|---|---|---|---|---|
| `spaceSuit` | 우주복 입은 고양이 | Cat in a spacesuit | 헬멧, 별 | `fly` | 5 |
| `hat` | 모자 쓴 고양이 | Cat in a hat | 모자, 나비넥타이 | `walk` | 5 |
| `nap` | 낮잠 자는 고양이 | Sleeping cat | 이불, 베개 | `bounce` (숨쉬듯) | 5 |
| `umbrella` | 우산 쓴 고양이 | Cat with an umbrella | 우산, 빗방울 | `walk` | 5 |

> `spaceSuit`은 PRD 1.2·4.1이 직접 예로 든 조합("우주복 입은 고양이")이다.

### 3.3 강아지 · Dog — 기본 `walk`

| slug | ko | en-GB | 소품 | 프리셋 | 영역 |
|---|---|---|---|---|---|
| `ball` | 공 물고 오는 강아지 | Dog with a ball | 공, 목줄 | `run` | 5 |
| `bath` | 목욕하는 강아지 | Dog in the bath | 거품 방울, 오리 인형 | `bounce` | 5 |
| `party` | 생일 모자 쓴 강아지 | Dog in a party hat | 고깔모자, 풍선 | `bounce` | 5 |
| `snow` | 눈밭의 강아지 | Dog in the snow | 목도리, 눈송이 | `walk` | 5 |

### 3.4 물고기 · Fish — 기본 `swim`

| slug | ko | en-GB | 소품 | 프리셋 | 영역 |
|---|---|---|---|---|---|
| `crown` | 왕관 쓴 물고기 | Fish with a crown | 왕관, 물방울 | `swim` | 5 |
| `hat` | 모자 쓴 물고기 | Fish in a hat | 모자 | `swim` | 4 |
| `rainbow` | 무지개 물고기 | Rainbow fish | 큰 비늘 띠 (색칠 영역 분할) | `swim` | 6 |
| `sky` | 하늘 나는 물고기 | Flying fish | 날개, 구름 | `fly` | 5 |

> `rainbow`는 소품을 붙이는 대신 **몸통을 큰 띠로 나눠 색칠 영역을 늘린 변주**다. 색칠 자체가 재미가 되는 유형이 카탈로그에 하나는 있어야 한다(PRD 4.3·4.6 색 인지·색 이름 학습). 띠는 계약 9항의 최소 크기를 지키도록 3~4개까지만 나눈다.

### 3.5 자동차 · Car — 기본 `run`

| slug | ko | en-GB | 소품 | 프리셋 | 영역 |
|---|---|---|---|---|---|
| `fireEngine` | 소방차 | Fire engine | 사다리, 경광등 (불은 그리지 않는다, §2.5 S3) | `run` | 5 |
| `iceCream` | 아이스크림 차 | Ice cream van | 아이스크림 콘, 차양 | `run` | 5 |
| `stars` | 별 붙인 자동차 | Car covered in stars | 큰 별 두 개 | `run` | 4 |
| `sky` | 하늘 나는 자동차 | Flying car | 날개, 구름 | `fly` | 5 |

### 3.6 나비 · Butterfly — 기본 `fly`

| slug | ko | en-GB | 소품 | 프리셋 | 영역 |
|---|---|---|---|---|---|
| `rainbow` | 무지개 나비 | Rainbow butterfly | 날개 색 영역 분할 | `fly` | 6 |
| `flower` | 꽃 위의 나비 | Butterfly on a flower | 꽃 | `fly` | 5 |
| `sparkle` | 반짝이 나비 | Sparkly butterfly | 큰 별 두 개 | `fly` | 4 |
| `crown` | 왕관 쓴 나비 | Butterfly with a crown | 왕관 | `fly` | 4 |

> 나비는 네 변주가 전부 `fly`다. 억지로 다른 프리셋을 붙이면(걷는 나비) 물활론적 사고에 오히려 어긋난다(PRD 2장) — 프리셋 다양성은 카탈로그 전체에서 확보하면 충분하다(§4).

### 3.7 사과 · Apple — 기본 `bounce`

| slug | ko | en-GB | 소품 | 프리셋 | 영역 |
|---|---|---|---|---|---|
| `smile` | 웃는 사과 | Smiling apple | 눈, 웃는 입 | `bounce` | 4 |
| `hat` | 모자 쓴 사과 | Apple in a hat | 모자 | `bounce` | 4 |
| `friend` | 친구 있는 사과 | Apple with a little friend | 동글한 애벌레 (다리·더듬이 없이) | `bounce` | 4 |
| `branch` | 나무에 달린 사과 | Apple on a branch | 가지, 잎 | `bounce` (흔들) | 5 |

### 3.8 꽃 · Flower — 기본 `bounce`

| slug | ko | en-GB | 소품 | 프리셋 | 영역 |
|---|---|---|---|---|---|
| `sunflower` | 해바라기 | Sunflower | 씨앗 가운데 원 | `bounce` | 4 |
| `pot` | 화분에 심은 꽃 | Flower in a pot | 화분 | `bounce` | 4 |
| `watering` | 물 주는 꽃 | Flower being watered | 물뿌리개, 물방울 | `bounce` | 5 |
| `butterfly` | 나비가 앉은 꽃 | Flower with a butterfly | 나비 | `bounce` | 5 |

---

## 4. 프리셋 커버리지 점검 (결정 014의 5종 논리 유지 확인)

| 프리셋 | 테마 기본 | 변주에서 |
|---|---|---|
| `walk` | 고양이, 강아지 | 고양이 `hat`·`umbrella`, 강아지 `snow` |
| `run` | 공룡, 자동차 | 공룡 `football`·`fire`, 강아지 `ball`, 자동차 `fireEngine`·`iceCream`·`stars` |
| `swim` | 물고기 | 공룡 `swim`, 물고기 `crown`·`hat`·`rainbow` |
| `fly` | 나비 | 고양이 `spaceSuit`, 물고기 `sky`, 자동차 `sky`, 나비 4종 |
| `bounce` | 사과, 꽃 | 공룡 `cake`, 고양이 `nap`, 강아지 `bath`·`party`, 사과 4종, 꽃 4종 |

**5종 전부 커버, 6종째는 없다.** 자산이 8종에서 40종으로 늘어도 애니메이션 엔진이 만들어야 할 프리셋 수는 그대로 5개다 — 결정 014가 8종 셋을 고를 때 세운 논리가 변주 구조에서도 성립한다.

---

## 5. i18n 키 (ko 기준 · 변주 이름 32쌍)

컨벤션은 결정 015(`*.name` / `*.nameAlt` 쌍)와 결정 020(의미 기반 네임스페이스)을 따른다. `variation`은 화면 ID가 아니라 의미 이름이다. 테마별 질문 키(`subject.<theme>.question`)는 [flows/session-setup-and-subject.md §9.6](./flows/session-setup-and-subject.md)에 있다.

```ts
// ── 변주 이름 (S1b 카드) ──────────────────────────
'variation.dinosaur.football.name':    '축구하는 공룡',
'variation.dinosaur.football.nameAlt': 'Dinosaur playing football',
'variation.dinosaur.swim.name':        '수영하는 공룡',
'variation.dinosaur.swim.nameAlt':     'Swimming dinosaur',
'variation.dinosaur.fire.name':        '불 뿜는 공룡',
'variation.dinosaur.fire.nameAlt':     'Fire-breathing dinosaur',
'variation.dinosaur.cake.name':        '케이크 든 공룡',
'variation.dinosaur.cake.nameAlt':     'Dinosaur with a cake',

'variation.cat.spaceSuit.name':        '우주복 입은 고양이',
'variation.cat.spaceSuit.nameAlt':     'Cat in a spacesuit',
'variation.cat.hat.name':              '모자 쓴 고양이',
'variation.cat.hat.nameAlt':           'Cat in a hat',
'variation.cat.nap.name':              '낮잠 자는 고양이',
'variation.cat.nap.nameAlt':           'Sleeping cat',
'variation.cat.umbrella.name':         '우산 쓴 고양이',
'variation.cat.umbrella.nameAlt':      'Cat with an umbrella',

'variation.dog.ball.name':             '공 물고 오는 강아지',
'variation.dog.ball.nameAlt':          'Dog with a ball',
'variation.dog.bath.name':             '목욕하는 강아지',
'variation.dog.bath.nameAlt':          'Dog in the bath',
'variation.dog.party.name':            '생일 모자 쓴 강아지',
'variation.dog.party.nameAlt':         'Dog in a party hat',
'variation.dog.snow.name':             '눈밭의 강아지',
'variation.dog.snow.nameAlt':          'Dog in the snow',

'variation.fish.crown.name':           '왕관 쓴 물고기',
'variation.fish.crown.nameAlt':        'Fish with a crown',
'variation.fish.hat.name':             '모자 쓴 물고기',
'variation.fish.hat.nameAlt':          'Fish in a hat',
'variation.fish.rainbow.name':         '무지개 물고기',
'variation.fish.rainbow.nameAlt':      'Rainbow fish',
'variation.fish.sky.name':             '하늘 나는 물고기',
'variation.fish.sky.nameAlt':          'Flying fish',

'variation.car.fireEngine.name':       '소방차',
'variation.car.fireEngine.nameAlt':    'Fire engine',
'variation.car.iceCream.name':         '아이스크림 차',
'variation.car.iceCream.nameAlt':      'Ice cream van',
'variation.car.stars.name':            '별 붙인 자동차',
'variation.car.stars.nameAlt':         'Car covered in stars',
'variation.car.sky.name':              '하늘 나는 자동차',
'variation.car.sky.nameAlt':           'Flying car',

'variation.butterfly.rainbow.name':    '무지개 나비',
'variation.butterfly.rainbow.nameAlt': 'Rainbow butterfly',
'variation.butterfly.flower.name':     '꽃 위의 나비',
'variation.butterfly.flower.nameAlt':  'Butterfly on a flower',
'variation.butterfly.sparkle.name':    '반짝이 나비',
'variation.butterfly.sparkle.nameAlt': 'Sparkly butterfly',
'variation.butterfly.crown.name':      '왕관 쓴 나비',
'variation.butterfly.crown.nameAlt':   'Butterfly with a crown',

'variation.apple.smile.name':          '웃는 사과',
'variation.apple.smile.nameAlt':       'Smiling apple',
'variation.apple.hat.name':            '모자 쓴 사과',
'variation.apple.hat.nameAlt':         'Apple in a hat',
'variation.apple.friend.name':         '친구 있는 사과',
'variation.apple.friend.nameAlt':      'Apple with a little friend',
'variation.apple.branch.name':         '나무에 달린 사과',
'variation.apple.branch.nameAlt':      'Apple on a branch',

'variation.flower.sunflower.name':     '해바라기',
'variation.flower.sunflower.nameAlt':  'Sunflower',
'variation.flower.pot.name':           '화분에 심은 꽃',
'variation.flower.pot.nameAlt':        'Flower in a pot',
'variation.flower.watering.name':      '물 주는 꽃',
'variation.flower.watering.nameAlt':   'Flower being watered',
'variation.flower.butterfly.name':     '나비가 앉은 꽃',
'variation.flower.butterfly.nameAlt':  'Flower with a butterfly',
```

**en-GB 사전에서는 `name`/`nameAlt`가 뒤집힌다** — `name`은 언제나 현재 로케일 이름, `nameAlt`는 반대 언어 이름이다(결정 015 / D-11).

### 5.1 문구 점검

- **금지어 점검**(flows §8.2): 틀렸어요 · 다시 · 아니에요 · 안 돼요 · 실패 · 오류 · 주의 · 경고 · 잘못 · 남은 횟수 · 부족 · 초과 · 아직 · 못 했어요 · 정확히 · 벗어났어요 — **32개 이름 어디에도 없다.** en-GB의 *wrong, error, failed, invalid, try again, not allowed, warning, incorrect, oops* 역시 없다.
- **영국식 철자**(CLAUDE.md 규칙 3): 이 목록에 미/영 철자가 갈리는 낱말이 없다. `football`은 영국식 용법 그대로다(축구 = football, soccer 아님).
- **단수 무관사 규칙의 예외**(flows §8.3): 소재 단독 이름은 무관사지만(`Dinosaur`), 변주 이름은 **짧은 명사구**라 관사가 자연스럽게 들어간다(`Cat in a hat`). 명명이 아니라 묘사이므로 규칙과 충돌하지 않는다.
- **길이**: en-GB 이름은 전부 **4단어 이내**(가장 긴 것이 `Apple with a little friend` — 5단어라 카드에서 두 줄이 된다. ui가 실기기 폭에서 넘치면 `Apple and a friend`로 줄인다).
- 변주 이름은 카드에서 **줄바꿈 병기**(결정 015 / D-10), 최대 두 줄.

---

## 6. 남은 질문

1. **"불 뿜는 공룡"** — §2.5 단서 참조. 오너 확인 사항.
2. **첫 배포 물량** — 테마당 변주 4(회전 있음) vs 3(회전 무동작). 어느 쪽이든 설계는 성립한다(flows §6.8).
3. **`rainbow` 유형의 색칠 영역 분할** — 물고기·나비의 무지개 변주는 소품이 아니라 몸통 분할로 만든다. 계약 9항(최소 크기 20%)을 실기기 해상도에서 지킬 수 있는지는 ui 확인이 필요하다.
