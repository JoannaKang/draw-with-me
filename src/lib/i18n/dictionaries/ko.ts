/**
 * Korean is the source of truth for the message shape. Every other dictionary
 * is typed against `Messages`, so a missing key is a compile error.
 */
export const ko = {
  'app.title': '그려봐',
  'app.tagline': '두 살 아이와 함께 그리는 시간',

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
  'timer.wrapUp.farewell': '안녕!',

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

  // ── 테마판 (S1a) — 이름 쌍 (flows §9.1 · 결정 015) ──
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

  // ── 개발용 임시 화면 (다음 단계에서 실제 화면으로 교체) ──
  'dev.variations.pending': '변주판은 다음 단계에서 생겨요',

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
