/**
 * Korean is the source of truth for the message shape. Every other dictionary
 * is typed against `Messages`, so a missing key is a compile error.
 */
export const ko = {
  'app.title': '그려봐',

  // ── 세션 설정 (S0) — flows §2 · §9.2 ──────────────
  'session.setup.heading': '얼마나 놀까요?',
  'session.setup.guardianNote': '이 화면은 어른이 정해요',
  'session.setup.preset.5': '5분',
  'session.setup.preset.10': '10분',
  'session.setup.preset.15': '15분',
  'session.setup.preset.20': '20분',
  'session.setup.preset.30': '30분',
  'session.setup.preset.default': '기본',
  'session.setup.custom.open': '직접 정하기',
  'session.setup.custom.unit': '분',
  'session.setup.custom.less': '줄이기',
  'session.setup.custom.more': '늘리기',
  'session.setup.start': '시작!',
  'session.setup.start.hold': '길게 눌러 시작',

  // ── 타이머 바 (L1) — flows §4 · §9.2 ──────────────
  'timer.remaining': '남은 시간',
  'timer.unit.minutes': '분',
  'timer.nearEnd.notice': '조금만 더 놀 수 있어요',
  'timer.wrapUp.three': '셋',
  'timer.wrapUp.two': '둘',
  'timer.wrapUp.one': '하나',

  // ── 일시정지 · 재개 (L2) — flows §5 · §9.2 ─────────
  'timer.pause.hold': '길게 눌러 잠깐 멈추기',
  'timer.resume.hold': '길게 눌러 다시 놀기',
  'timer.paused.heading': '잠깐 쉬는 중',
  'timer.paused.body': '어른이 다시 시작해 주면 이어서 놀 수 있어요',

  // ── S1 공통 — 세 판이 나눠 쓰는 질문 (flows §6.1 · §9.2) ──
  'subject.heading': '뭐 그리고 싶어?',
  'subject.guardianNote': '아이가 말하면 어른이 적어 주세요',
  'subject.mode.pick': '고르기',
  'subject.mode.say': '말하기',

  // ── 카테고리판 (S1a) · 도안판 (S1b) — flows §9.2 ────
  'subject.showAll': '모두 보기',

  // ── 카테고리판 (S1a) — 이름 쌍 (scratch-loop §12.6 · 결정 015) ──
  // 무리 이름은 카드가 부르고 개체 이름은 이름표가 부른다 (§8.6). 우주는 아트가
  // 오는 날 여섯 번째 칸으로 서고(§8.5), 이름은 같은 한 줄이 그때 그대로 읽는다.
  'category.dinosaur.name': '공룡',
  'category.dinosaur.nameAlt': 'Dinosaurs',
  'category.animal.name': '동물',
  'category.animal.nameAlt': 'Animals',
  'category.vehicle.name': '탈것',
  'category.vehicle.nameAlt': 'Vehicles',
  'category.nature.name': '자연',
  'category.nature.nameAlt': 'Nature',
  'category.sea.name': '바다',
  'category.sea.nameAlt': 'Sea',
  'category.space.name': '우주',
  'category.space.nameAlt': 'Space',

  // ── 도안판 (S1b) 머리 — 전 카테고리 공통 한 줄 (§12.6 개정 · 결정 060) ──
  // 카테고리 이름은 방금 고른 카드가 이미 말했다. 되풀이하지 않고, 이름이 아니라
  // 질문이므로 병기하지 않는다.
  'category.question': '뭐 그릴까?',

  // ── 소재 이름 쌍 — 도안 카드와 이름표가 함께 읽는다 (flows §9.1 · 결정 015) ──
  'subject.dinosaur.name': '공룡',
  'subject.dinosaur.nameAlt': 'Dinosaur',
  'subject.cat.name': '고양이',
  'subject.cat.nameAlt': 'Cat',
  'subject.dog.name': '강아지',
  'subject.dog.nameAlt': 'Dog',
  'subject.fish.name': '물고기',
  'subject.fish.nameAlt': 'Fish',
  'subject.car.name': '자동차',
  'subject.car.nameAlt': 'Car',
  'subject.butterfly.name': '나비',
  'subject.butterfly.nameAlt': 'Butterfly',
  'subject.apple.name': '사과',
  'subject.apple.nameAlt': 'Apple',
  'subject.flower.name': '꽃',
  'subject.flower.nameAlt': 'Flower',
  'subject.elephant.name': '코끼리',
  'subject.elephant.nameAlt': 'Elephant',
  'subject.rocket.name': '로켓',
  'subject.rocket.nameAlt': 'Rocket',

  // ── 공룡 도안 이름 (이름표) — scratch-loop §8.6 · §12.6 · 결정 060·061 ──
  // 대표는 개칭된 기존 실작(긴 목 = 브라키오의 R1 근거), 셋은 새 종 도안이다.
  // 무리 이름 "공룡"은 S1a 카드가 계속 부른다 — 개체 이름은 이름표가.
  //
  // **상한(ko 8자) 안에 들어가는 종은 정식 명칭 그대로 쓴다** (오너 확정). 축약 정책
  // 자체는 그대로다 — 상한을 넘는 이름만 줄이고, 넷 다 상한 안이라 넷 다 정식이다.
  'variation.dinosaur.brachiosaurus.name': '브라키오사우루스',
  'variation.dinosaur.brachiosaurus.nameAlt': 'Brachiosaurus',
  'variation.dinosaur.stegosaurus.name': '스테고사우루스',
  'variation.dinosaur.stegosaurus.nameAlt': 'Stegosaurus',
  'variation.dinosaur.pteranodon.name': '프테라노돈',
  'variation.dinosaur.pteranodon.nameAlt': 'Pteranodon',
  'variation.dinosaur.triceratops.name': '트리케라톱스',
  'variation.dinosaur.triceratops.nameAlt': 'Triceratops',

  // ── 변주 이름 (S1b 카드) — theme-variations §3 · §5 ──
  'variation.dinosaur.football.name': '축구하는 공룡',
  'variation.dinosaur.football.nameAlt': 'Dinosaur playing football',
  'variation.dinosaur.swim.name': '수영하는 공룡',
  'variation.dinosaur.swim.nameAlt': 'Swimming dinosaur',
  'variation.dinosaur.fire.name': '불 뿜는 공룡',
  'variation.dinosaur.fire.nameAlt': 'Fire-breathing dinosaur',
  'variation.dinosaur.cake.name': '케이크 든 공룡',
  'variation.dinosaur.cake.nameAlt': 'Dinosaur with a cake',

  'variation.cat.spaceSuit.name': '우주복 입은 고양이',
  'variation.cat.spaceSuit.nameAlt': 'Cat in a spacesuit',
  'variation.cat.hat.name': '모자 쓴 고양이',
  'variation.cat.hat.nameAlt': 'Cat in a hat',
  'variation.cat.nap.name': '낮잠 자는 고양이',
  'variation.cat.nap.nameAlt': 'Sleeping cat',
  'variation.cat.umbrella.name': '우산 쓴 고양이',
  'variation.cat.umbrella.nameAlt': 'Cat with an umbrella',

  'variation.dog.ball.name': '공 물고 오는 강아지',
  'variation.dog.ball.nameAlt': 'Dog with a ball',
  'variation.dog.bath.name': '목욕하는 강아지',
  'variation.dog.bath.nameAlt': 'Dog in the bath',
  'variation.dog.party.name': '생일 모자 쓴 강아지',
  'variation.dog.party.nameAlt': 'Dog in a party hat',
  'variation.dog.snow.name': '눈밭의 강아지',
  'variation.dog.snow.nameAlt': 'Dog in the snow',

  'variation.fish.crown.name': '왕관 쓴 물고기',
  'variation.fish.crown.nameAlt': 'Fish with a crown',
  'variation.fish.hat.name': '모자 쓴 물고기',
  'variation.fish.hat.nameAlt': 'Fish in a hat',
  'variation.fish.rainbow.name': '무지개 물고기',
  'variation.fish.rainbow.nameAlt': 'Rainbow fish',
  'variation.fish.sky.name': '하늘 나는 물고기',
  'variation.fish.sky.nameAlt': 'Flying fish',

  'variation.car.fireEngine.name': '소방차',
  'variation.car.fireEngine.nameAlt': 'Fire engine',
  'variation.car.iceCream.name': '아이스크림 차',
  'variation.car.iceCream.nameAlt': 'Ice cream van',
  'variation.car.stars.name': '별 붙인 자동차',
  'variation.car.stars.nameAlt': 'Car covered in stars',
  'variation.car.sky.name': '하늘 나는 자동차',
  'variation.car.sky.nameAlt': 'Flying car',

  'variation.butterfly.rainbow.name': '무지개 나비',
  'variation.butterfly.rainbow.nameAlt': 'Rainbow butterfly',
  'variation.butterfly.flower.name': '꽃 위의 나비',
  'variation.butterfly.flower.nameAlt': 'Butterfly on a flower',
  'variation.butterfly.sparkle.name': '반짝이 나비',
  'variation.butterfly.sparkle.nameAlt': 'Sparkly butterfly',
  'variation.butterfly.crown.name': '왕관 쓴 나비',
  'variation.butterfly.crown.nameAlt': 'Butterfly with a crown',

  'variation.apple.smile.name': '웃는 사과',
  'variation.apple.smile.nameAlt': 'Smiling apple',
  'variation.apple.hat.name': '모자 쓴 사과',
  'variation.apple.hat.nameAlt': 'Apple in a hat',
  'variation.apple.friend.name': '친구 있는 사과',
  'variation.apple.friend.nameAlt': 'Apple with a little friend',
  'variation.apple.branch.name': '나무에 달린 사과',
  'variation.apple.branch.nameAlt': 'Apple on a branch',

  'variation.flower.sunflower.name': '해바라기',
  'variation.flower.sunflower.nameAlt': 'Sunflower',
  'variation.flower.pot.name': '화분에 심은 꽃',
  'variation.flower.pot.nameAlt': 'Flower in a pot',
  'variation.flower.watering.name': '물 주는 꽃',
  'variation.flower.watering.nameAlt': 'Flower being watered',
  'variation.flower.butterfly.name': '나비가 앉은 꽃',
  'variation.flower.butterfly.nameAlt': 'Flower with a butterfly',

  // ── 따라 그리기 (S3) — play-loop §10.3 ─────────────
  'trace.start': '여기부터!',
  'trace.toPaint': '색칠하기',

  // ── 색칠 (S4) — play-loop §10.3 ────────────────────
  'paint.comeAlive': '움직여 봐!',

  // ── 색 이름 (S4 팔레트 · 결정 015의 name/nameAlt 쌍) ─
  'colour.red.name': '빨강',
  'colour.red.nameAlt': 'Red',
  'colour.orange.name': '주황',
  'colour.orange.nameAlt': 'Orange',
  'colour.yellow.name': '노랑',
  'colour.yellow.nameAlt': 'Yellow',
  'colour.green.name': '초록',
  'colour.green.nameAlt': 'Green',
  'colour.blue.name': '파랑',
  'colour.blue.nameAlt': 'Blue',
  'colour.purple.name': '보라',
  'colour.purple.nameAlt': 'Purple',
  'colour.pink.name': '분홍',
  'colour.pink.nameAlt': 'Pink',
  'colour.brown.name': '갈색',
  'colour.brown.nameAlt': 'Brown',

  // ── 살아나는 그림 (S5) — play-loop §10.3 ────────────
  'alive.heading': '살아났다!',
  'alive.again': '또 그리기',

  // ── 보호자 코너 (S5) — scratch-loop §7.4 · §12.1 ────
  // 아이 영역에는 고르는 판으로 가는 문이 없다 (§8.2): 매 바퀴 고르게 되면 자동
  // 추천이 뒤집힌다. 이 열쇠는 보호자 스트립 코너에, S5에서만 선다.
  'guardian.pickBoard': '고르는 판',

  // ── 마무리 · 오늘의 활동 (S6) — flows §7 · §9.2 ─────
  'session.end.heading': '오늘은 여기까지!',
  'session.end.body': '그린 그림은 잘 넣어 뒀어요',
  'summary.heading': '오늘의 그리기',
  'summary.duration': '함께한 시간',
  'summary.paused': '잠깐 멈춤',
  'summary.drawings': '그린 그림',
  'summary.unit.minutes': '분',
  'summary.unit.times': '번',
  'summary.unit.count': '개',
  'summary.again': '한 번 더 정하기',

  // ── 개발용 임시 화면 ─────────────────────────────
  'dev.probe.heading': '펜슬 입력 확인',
  'dev.probe.hint': '이 칸에 애플펜슬이나 손가락으로 그어 보세요.',
  'dev.probe.waiting': '아직 입력이 없어요',
  'dev.probe.pointerType': '입력 방식',
  'dev.probe.pressure': '필압',
  'dev.probe.tilt': '기울기',

  'settings.language': '언어',
} as const

export type Messages = Record<keyof typeof ko, string>
export type MessageKey = keyof typeof ko
