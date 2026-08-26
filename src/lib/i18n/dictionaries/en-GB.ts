import type { Messages } from './ko'

/** British English (PRD 4.6): favour -our / -ise spellings throughout. */
export const enGB: Messages = {
  'app.title': 'Draw With Me',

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

  // ── Category board (S1a) · design board (S1b) — flows §9.3 ──
  'subject.showAll': 'See them all',

  // ── Category board (S1a) — name pairs, this locale first ──
  'category.dinosaur.name': 'Dinosaurs',
  'category.dinosaur.nameAlt': '공룡',
  'category.animal.name': 'Animals',
  'category.animal.nameAlt': '동물',
  'category.vehicle.name': 'Vehicles',
  'category.vehicle.nameAlt': '탈것',
  'category.nature.name': 'Nature',
  'category.nature.nameAlt': '자연',
  'category.sea.name': 'Sea',
  'category.sea.nameAlt': '바다',
  'category.space.name': 'Space',
  'category.space.nameAlt': '우주',

  // ── Design board (S1b) heading — one line for every category ──
  'category.question': 'What shall we draw?',

  // ── Subject name pairs — design cards and name tags alike ──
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
  'subject.elephant.name': 'Elephant',
  'subject.elephant.nameAlt': '코끼리',
  'subject.rocket.name': 'Rocket',
  'subject.rocket.nameAlt': '로켓',

  // ── Dinosaur design names (name tape) — scratch-loop §8.6 · §12.6, decisions 060·061.
  //    The lead is the existing artwork renamed (a long neck is exactly how a
  //    Brachiosaurus is known); the other three are the new species designs.
  'variation.dinosaur.brachiosaurus.name': 'Brachiosaurus',
  'variation.dinosaur.brachiosaurus.nameAlt': '브라키오사우루스',
  'variation.dinosaur.stegosaurus.name': 'Stegosaurus',
  'variation.dinosaur.stegosaurus.nameAlt': '스테고사우루스',
  'variation.dinosaur.pteranodon.name': 'Pteranodon',
  'variation.dinosaur.pteranodon.nameAlt': '프테라노돈',
  'variation.dinosaur.triceratops.name': 'Triceratops',
  'variation.dinosaur.triceratops.nameAlt': '트리케라톱스',

  // ── Variation names (S1b cards) — theme-variations §3 · §5.
  //    The pair is flipped here: `name` is always this locale's (decision 015).
  'variation.dinosaur.football.name': 'Dinosaur playing football',
  'variation.dinosaur.football.nameAlt': '축구하는 공룡',
  'variation.dinosaur.swim.name': 'Swimming dinosaur',
  'variation.dinosaur.swim.nameAlt': '수영하는 공룡',
  'variation.dinosaur.fire.name': 'Fire-breathing dinosaur',
  'variation.dinosaur.fire.nameAlt': '불 뿜는 공룡',
  'variation.dinosaur.cake.name': 'Dinosaur with a cake',
  'variation.dinosaur.cake.nameAlt': '케이크 든 공룡',

  'variation.cat.spaceSuit.name': 'Cat in a spacesuit',
  'variation.cat.spaceSuit.nameAlt': '우주복 입은 고양이',
  'variation.cat.hat.name': 'Cat in a hat',
  'variation.cat.hat.nameAlt': '모자 쓴 고양이',
  'variation.cat.nap.name': 'Sleeping cat',
  'variation.cat.nap.nameAlt': '낮잠 자는 고양이',
  'variation.cat.umbrella.name': 'Cat with an umbrella',
  'variation.cat.umbrella.nameAlt': '우산 쓴 고양이',

  'variation.dog.ball.name': 'Dog with a ball',
  'variation.dog.ball.nameAlt': '공 물고 오는 강아지',
  'variation.dog.bath.name': 'Dog in the bath',
  'variation.dog.bath.nameAlt': '목욕하는 강아지',
  'variation.dog.party.name': 'Dog in a party hat',
  'variation.dog.party.nameAlt': '생일 모자 쓴 강아지',
  'variation.dog.snow.name': 'Dog in the snow',
  'variation.dog.snow.nameAlt': '눈밭의 강아지',

  'variation.fish.crown.name': 'Fish with a crown',
  'variation.fish.crown.nameAlt': '왕관 쓴 물고기',
  'variation.fish.hat.name': 'Fish in a hat',
  'variation.fish.hat.nameAlt': '모자 쓴 물고기',
  'variation.fish.rainbow.name': 'Rainbow fish',
  'variation.fish.rainbow.nameAlt': '무지개 물고기',
  'variation.fish.sky.name': 'Flying fish',
  'variation.fish.sky.nameAlt': '하늘 나는 물고기',

  'variation.car.fireEngine.name': 'Fire engine',
  'variation.car.fireEngine.nameAlt': '소방차',
  'variation.car.iceCream.name': 'Ice cream van',
  'variation.car.iceCream.nameAlt': '아이스크림 차',
  'variation.car.stars.name': 'Car covered in stars',
  'variation.car.stars.nameAlt': '별 붙인 자동차',
  'variation.car.sky.name': 'Flying car',
  'variation.car.sky.nameAlt': '하늘 나는 자동차',

  'variation.butterfly.rainbow.name': 'Rainbow butterfly',
  'variation.butterfly.rainbow.nameAlt': '무지개 나비',
  'variation.butterfly.flower.name': 'Butterfly on a flower',
  'variation.butterfly.flower.nameAlt': '꽃 위의 나비',
  'variation.butterfly.sparkle.name': 'Sparkly butterfly',
  'variation.butterfly.sparkle.nameAlt': '반짝이 나비',
  'variation.butterfly.crown.name': 'Butterfly with a crown',
  'variation.butterfly.crown.nameAlt': '왕관 쓴 나비',

  'variation.apple.smile.name': 'Smiling apple',
  'variation.apple.smile.nameAlt': '웃는 사과',
  'variation.apple.hat.name': 'Apple in a hat',
  'variation.apple.hat.nameAlt': '모자 쓴 사과',
  'variation.apple.friend.name': 'Apple with a little friend',
  'variation.apple.friend.nameAlt': '친구 있는 사과',
  'variation.apple.branch.name': 'Apple on a branch',
  'variation.apple.branch.nameAlt': '나무에 달린 사과',

  'variation.flower.sunflower.name': 'Sunflower',
  'variation.flower.sunflower.nameAlt': '해바라기',
  'variation.flower.pot.name': 'Flower in a pot',
  'variation.flower.pot.nameAlt': '화분에 심은 꽃',
  'variation.flower.watering.name': 'Flower being watered',
  'variation.flower.watering.nameAlt': '물 주는 꽃',
  'variation.flower.butterfly.name': 'Flower with a butterfly',
  'variation.flower.butterfly.nameAlt': '나비가 앉은 꽃',

  // ── Tracing (S3) — play-loop §10.4 ────────────────
  'trace.start': 'Start here!',
  'trace.toPaint': 'Colour it',

  // ── Colouring (S4) — play-loop §10.4 ──────────────
  'paint.comeAlive': 'Make it move!',

  // ── Colour names (S4 palette) — the pair is flipped: name is this locale's ─
  'colour.red.name': 'Red',
  'colour.red.nameAlt': '빨강',
  'colour.orange.name': 'Orange',
  'colour.orange.nameAlt': '주황',
  'colour.yellow.name': 'Yellow',
  'colour.yellow.nameAlt': '노랑',
  'colour.green.name': 'Green',
  'colour.green.nameAlt': '초록',
  'colour.blue.name': 'Blue',
  'colour.blue.nameAlt': '파랑',
  'colour.purple.name': 'Purple',
  'colour.purple.nameAlt': '보라',
  'colour.pink.name': 'Pink',
  'colour.pink.nameAlt': '분홍',
  'colour.brown.name': 'Brown',
  'colour.brown.nameAlt': '갈색',

  // ── Come to life (S5) — play-loop §10.4 ──────────
  'alive.heading': "It's alive!",
  'alive.again': 'Draw again',

  // ── Guardian corner (S5) — scratch-loop §7.4 · §12.4 ──
  'guardian.pickBoard': 'Pick a subject',

  // ── Goodbye · today's activity (S6) — flows §7 · §9.3 ──
  'session.end.heading': "That's all for today!",
  'session.end.body': 'Your drawings are safely put away',
  'summary.heading': "Today's drawing",
  'summary.duration': 'Time together',
  'summary.paused': 'Little breaks',
  'summary.drawings': 'Drawings',
  'summary.unit.minutes': 'min',
  'summary.unit.times': 'times',
  /* Not "drawings" again: the label already says it, and the value stands
     beside its unit rather than inside a sentence (play-loop §10.4). */
  'summary.unit.count': 'in total',
  'summary.again': 'Choose a new time',

  // ── Temporary development screens ─────────────────
  'dev.probe.heading': 'Pencil input check',
  'dev.probe.hint': 'Draw in this box with an Apple Pencil or a finger.',
  'dev.probe.waiting': 'No input yet',
  'dev.probe.pointerType': 'Input',
  'dev.probe.pressure': 'Pressure',
  'dev.probe.tilt': 'Tilt',

  'settings.language': 'Language',
}
