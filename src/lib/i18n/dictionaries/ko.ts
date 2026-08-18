/**
 * Korean is the source of truth for the message shape. Every other dictionary
 * is typed against `Messages`, so a missing key is a compile error.
 */
export const ko = {
  'app.title': '그려봐',
  'app.tagline': '두 살 아이와 함께 그리는 시간',

  'setup.status.heading': '개발 환경 준비 완료',
  'setup.status.body':
    '아직 기능은 없어요. 디자인 가이드라인을 먼저 잡고, 테스트를 앞세워 하나씩 붙여 나갑니다.',

  'setup.probe.heading': '펜슬 입력 확인',
  'setup.probe.hint': '이 칸에 애플펜슬이나 손가락으로 그어 보세요.',
  'setup.probe.waiting': '아직 입력이 없어요',
  'setup.probe.pointerType': '입력 방식',
  'setup.probe.pressure': '필압',
  'setup.probe.tilt': '기울기',

  'settings.language': '언어',
} as const

export type Messages = Record<keyof typeof ko, string>
export type MessageKey = keyof typeof ko
