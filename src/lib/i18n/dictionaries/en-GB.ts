import type { Messages } from './ko'

/** British English (PRD 4.6): favour -our / -ise spellings throughout. */
export const enGB: Messages = {
  'app.title': 'Draw With Me',
  'app.tagline': 'Drawing time for two-year-olds',

  // ── Session setup (S0) — flows §2 · §9.3 ──────────
  'session.setup.heading': 'How long shall we play?',
  'session.setup.guardianNote': 'A grown-up chooses on this screen',
  'session.setup.preset.5': '5 min',
  'session.setup.preset.10': '10 min',
  'session.setup.preset.15': '15 min',
  'session.setup.preset.20': '20 min',
  'session.setup.preset.30': '30 min',
  'session.setup.preset.default': 'Usual',
  'session.setup.custom.open': 'Choose your own',
  'session.setup.custom.unit': 'min',
  'session.setup.custom.less': 'Less time',
  'session.setup.custom.more': 'More time',
  'session.setup.start': 'Start!',
  'session.setup.start.hold': 'Press and hold to start',

  // ── Timer bar (L1) — flows §4 · §9.3 ──────────────
  'timer.remaining': 'Time left',
  'timer.unit.minutes': 'min',
  'timer.nearEnd.notice': 'A little more time to play',
  'timer.wrapUp.three': 'Three',
  'timer.wrapUp.two': 'Two',
  'timer.wrapUp.one': 'One',
  'timer.wrapUp.farewell': 'Bye!',

  // ── Pause · resume (L2) — flows §5 · §9.2 ─────────
  'timer.pause.hold': 'Press and hold for a break',
  'timer.resume.hold': 'Press and hold to play again',
  'timer.paused.heading': 'Taking a break',
  'timer.paused.body': 'You can carry on playing when a grown-up starts it again',

  // ── S1, shared by all three boards — flows §6.1 · §9.3 ──
  'subject.heading': 'What would you like to draw?',
  'subject.guardianNote': 'A grown-up can write what your child says',
  'subject.mode.pick': 'Pick one',
  'subject.mode.say': 'Say it',

  // ── Theme board (S1a) — name pairs, this locale first ──
  'subject.dinosaur.name': 'Dinosaur',
  'subject.dinosaur.nameAlt': '공룡',
  'subject.cat.name': 'Cat',
  'subject.cat.nameAlt': '고양이',
  'subject.dog.name': 'Dog',
  'subject.dog.nameAlt': '강아지',
  'subject.fish.name': 'Fish',
  'subject.fish.nameAlt': '물고기',
  'subject.car.name': 'Car',
  'subject.car.nameAlt': '자동차',
  'subject.butterfly.name': 'Butterfly',
  'subject.butterfly.nameAlt': '나비',
  'subject.apple.name': 'Apple',
  'subject.apple.nameAlt': '사과',
  'subject.flower.name': 'Flower',
  'subject.flower.nameAlt': '꽃',

  // ── Temporary development screens ─────────────────
  'dev.variations.pending': 'The variations board arrives in the next step',

  'dev.probe.heading': 'Pencil input check',
  'dev.probe.hint': 'Draw in this box with an Apple Pencil or a finger.',
  'dev.probe.waiting': 'No input yet',
  'dev.probe.pointerType': 'Input',
  'dev.probe.pressure': 'Pressure',
  'dev.probe.tilt': 'Tilt',

  'settings.language': 'Language',
}
