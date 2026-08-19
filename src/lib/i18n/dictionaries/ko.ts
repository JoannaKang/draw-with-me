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

  // ── 개발용 임시 화면 (다음 단계에서 실제 화면으로 교체) ──
  'dev.session.running': '세션 진행 중 — 다음 단계에서 놀이 화면이 생겨요',
  'dev.session.remaining': '남은 시간',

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
