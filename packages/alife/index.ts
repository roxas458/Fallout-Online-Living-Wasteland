import { rooms } from '../world/interiors'
import { accessible } from '../world/navigation'
import { roads, seed } from '../world'
import { extraLocals, locals } from '../content/locals'
import { fresh, civilian, type Routine } from './routines'
import { protection, degrade } from '../inventory'
import { distance, type Character, type Marker, type Point } from '../shared'
import { advance, sites, lineClear, MOVEMENT_SCALE } from '../world'
import type { Role } from '../content'
export interface Actor extends Marker {
  bearing?: number
  squad?: string
  day?: Routine
  path?: Point[]
  goal?: Point
  shelter?: Point
  loot?: import('../shared').Loot
  home: Point
  ranged?: boolean
  speed: number
  cooldown: number
}
const colors = {
  door: '#ffd37c',
  terminal: '#5afff2',
  guide: '#ffe080',
  trader: '#75e5ff',
  medic: '#bbffcb',
  guard: '#bdcef4',
  enemy: '#ff674e',
  relay: '#ffd673',
  stash: '#e8d1a1',
  corpse: '#bcb9a3',
  settler: '#d0e7ca',
}
export function population() {
  const actors: Actor[] = []
  function spawn(id: string, name: string, role: Role, x: number, y: number, speed = 0) {
    const hp =
      role === 'enemy'
        ? name.toLowerCase().includes('мутант')
          ? 275
          : name.includes('Робот')
            ? 205
            : name === 'Рейдер'
              ? 155
              : name.includes('гуль')
                ? 142
                : 120
        : 100
    actors.push({
      id,
      name,
      role,
      x,
      y,
      speed,
      hp,
      maxHp: hp,
      ranged: name === 'Рейдер' || name.includes('Робот') || name.includes('стрелок'),
      angle: 0,
      color: colors[role],
      faction: role === 'guard' ? 'Смотрители' : role === 'trader' ? 'Союз караванов' : '',
      home: { x, y },
      cooldown: 0,
    })
  }
  spawn('mira', 'Мира Лис', 'guide', 72, -34, 8)
  spawn('seller', 'Ян Север', 'trader', -137, 42, 12)
  spawn('doctor', 'Док Вега', 'medic', 102, 110, 10)
  spawn('guard', 'Кай Бурый', 'guard', -96, -210, 54)
  spawn('box', 'Ящик снабжения', 'stash', -77, -69)
  spawn('relay', 'Мачта № 7', 'relay', 632, -232)
  spawn('ines', 'Инес Крус', 'settler', -296, 1156, 7)
  spawn('nico', 'Нико', 'settler', 95, -967, 9)
  spawn('east', 'Рейдер', 'enemy', 1140, -205, 24)
  spawn('raider', 'Рейдер', 'enemy', -362, 316, 24)
  spawn('hound', 'Пепельный пёс', 'enemy', -490, 36, 22)
  spawn('skitter', 'Шипоспин', 'enemy', 424, 291, 20)
  spawn('runner', 'Лада Скок', 'settler', -210, 6, 36)
  for (const s of sites.slice(2)) {
    const box = accessible({ x: s.x + 72, y: s.y + 34 })
    spawn('box' + s.id, 'Тайник · ' + s.name, 'stash', box.x, box.y)
    if (s.kind === 'camp' || s.kind === 'town' || s.kind === 'post')
      spawn(
        'npc' + s.id,
        s.kind !== 'town' ? 'Проводник' : 'Караванщик',
        s.kind !== 'town' ? 'settler' : 'trader',
        s.x + 28,
        s.y - 64,
        11,
      )
    else
      spawn(
        'e' + s.id,
        s.kind === 'rad'
          ? 'Дикий гуль'
          : Math.abs(s.x) % 3 === 1
            ? 'Супермутант'
            : Math.abs(s.x) % 3 === 2
              ? 'Робот-страж'
              : 'Шипоспин',
        'enemy',
        s.x + 48,
        s.y - 138,
        24,
      )
  }
  const names = [
    'Рубен',
    'Анна',
    'Отис',
    'Пилар',
    'Софи',
    'Рэй',
    'Лео',
    'Вик',
    'Роса',
    'Эд',
    'Кит',
    'Оливия',
    'Нора',
    'Пол',
    'Сэм',
    'Чарли',
    'Аврора',
    'Джо',
    'Рита',
    'Кора',
    'Энди',
    'Луис',
    'Саль',
  ]
  const family = [
    'Луна',
    'Форд',
    'Ортега',
    'Блэк',
    'Кин',
    'Прайс',
    'Вега',
    'Моралес',
    'Силва',
    'Коул',
    'Ортис',
    'Кинг',
    'Гарза',
    'Лопес',
    'Ривера',
    'Грин',
    'Нэш',
    'Дин',
    'Лонг',
    'Браун',
    'Тейт',
    'Сото',
    'Дуран',
    'Мэй',
    'Грей',
    'Дэвис',
    'Рассел',
    'Дикс',
    'Марш',
    'Кент',
    'Росси',
    'Вуд',
  ]
  let index = 0
  const citizen = () => {
    const i = index++
    return names[i % names.length] + ' ' + family[Math.floor(i / names.length) % family.length]
  }
  for (const s of sites.slice(2)) {
    if (s.kind === 'town' || s.kind === 'camp' || s.kind === 'post') {
      if (s.kind !== 'post' || s.x % 2 === 0)
        spawn('guard' + s.id, citizen(), 'guard', s.x - 94, s.y - 24, 28)
      if (s.kind !== 'post') spawn('folk' + s.id, citizen(), 'settler', s.x + 158, s.y - 40, 18)
      if (s.kind === 'town') {
        spawn('med' + s.id, citizen(), 'medic', s.x - 154, s.y + 154, 19)
        spawn('folk2' + s.id, citizen(), 'settler', s.x + 8, s.y + 189, 48)
      }
    } else if (s.kind === 'ruin' && s.id !== 'depot') {
      spawn('raid' + s.id, 'Рейдер', 'enemy', s.x - 180, s.y + 91, 27)
    }
  }
  for (const [id, x, y, role] of extraLocals) spawn(id, locals[id].name, role, x, y, 36)
  for (const a of actors)
    if (civilian(a)) {
      if (a.name === 'Караванщик' || a.name === 'Проводник') a.name = citizen()
      a.day = fresh()
    }
  // Keep the settlement workers named, with their own routes and jobs.
  for (const [id, name] of Object.entries({
    npcbernalillo: 'Картограф Берналильо',
    npcbelen: 'Киномеханик Белена',
    npcsanta: 'Судья Санта-Фе',
    npcmadrid: 'Смотритель Мадрида',
    npcmoriarty: 'Диспетчер Мориарти',
  })) {
    const actor = actors.find((a) => a.id === id)
    if (actor) actor.name = name
  }
  const rng = seed(47, 2197)
  const arrivals = ['Слушатель', 'Доктор Дым', 'Механик Мэй']
  for (let i = 0; i < 42; i++) {
    const [a, b] = roads[i < 3 ? [0, 1, 2][i] : Math.floor(rng() * roads.length)]
    const t = 0.42 + rng() * 0.16
    const goal = accessible({
      x: Math.round(a.x + (b.x - a.x) * t),
      y: Math.round(a.y + (b.y - a.y) * t),
    })
    spawn(
      'wander' + i,
      arrivals[i] || citizen(),
      i > 2 && i % 5 === 0 ? 'trader' : 'settler',
      goal.x,
      goal.y,
      24,
    )
    const actor = actors.at(-1)!
    actor.day = fresh()
    if (i >= 3) actor.bearing = Math.atan2(b.y - a.y, b.x - a.x)
    actor.faction = i === 1 ? 'Пепельные' : 'Странники'
  }
  for (const a of actors.filter((a) => a.role === 'enemy')) {
    a.squad = a.id
    a.faction = a.name.includes('гуль')
      ? 'Одичавшие'
      : a.name.includes('Робот')
        ? 'Автодозор'
        : a.name === 'Рейдер'
          ? 'Соляные псы'
          : 'Стая'
    for (let i = 1; i <= (a.maxHp >= 200 ? 2 : 1); i++) {
      const point = accessible({ x: a.x + 68 * i * Math.sign(a.x), y: a.y + (i % 2 ? -58 : 67) })
      spawn(
        a.id + '-pack' + i,
        a.name === 'Супермутант' ? 'Мутант-стрелок' : a.name,
        'enemy',
        point.x,
        point.y,
        22,
      )
      Object.assign(actors.at(-1)!, { squad: a.id, faction: a.faction })
    }
  }
  for (const a of actors)
    if (a.speed) {
      const clean = accessible(a.home)
      a.home = clean
      Object.assign(a, clean)
    }
  for (const r of rooms) {
    spawn('door:' + r.id, r.name, 'door', r.x, r.y)
    spawn('exit:' + r.id, 'Выход', 'door', 0, 150)
    actors.at(-1)!.room = r.id
    const reverse = r.skin === 2 || r.skin === 3
    spawn('term:' + r.id, 'Терминал', 'terminal', reverse ? 180 : -180, r.skin === 2 ? 52 : -70)
    actors.at(-1)!.room = r.id
    spawn('locker:' + r.id, 'Шкаф снабжения', 'stash', reverse ? -195 : 195, r.skin === 3 ? -64 : 24)
    actors.at(-1)!.room = r.id
  }
  spawn('warden', 'Нора Марин', 'guide', 58, -39)
  actors.at(-1)!.room = 'vault'
  return actors
}
export function live(
  actor: Actor,
  players: Character[],
  time: number,
  dt: number,
  shoot?: (a: Actor, p: Character, hit: boolean) => void,
) {
  if (!actor.speed) return
  if (actor.hp <= 0) {
    if (time > actor.cooldown) {
      actor.hp = actor.maxHp
      Object.assign(actor, actor.home)
    }
    return
  }
  const h = actor.home,
    t = time * 0.34 * MOVEMENT_SCALE + h.x
  const goal = { x: h.x + Math.sin(t) * actor.speed, y: h.y + Math.cos(t * 0.74) * actor.speed * 0.56 }
  const nearest = players.reduce<Character | undefined>(
    (best, p) => (!best || distance(p, actor) < distance(best, actor) ? p : best),
    undefined,
  )
  if (
    nearest &&
    actor.role === 'enemy' &&
    distance(nearest, actor) < (actor.ranged ? 300 : 210) * (nearest.tags.includes(7) ? 0.7 : 1) &&
    distance(nearest, h) < 360
  ) {
    const d = distance(nearest, actor)
    if (actor.ranged && d < 280 && lineClear(actor, nearest)) {
      actor.angle = Math.atan2(nearest.y - actor.y, nearest.x - actor.x)
      if (time >= actor.cooldown) {
        actor.cooldown = time + 1.85
        const hit = Math.random() < 0.78 - d * 0.0013
        if (hit) {
          nearest.hp = Math.max(0, nearest.hp - 12 * (1 - protection(nearest, 'defense')))
          if (nearest.suit) degrade(nearest, nearest.suit)
        }
        shoot?.(actor, nearest, hit)
      }
      return
    }
    if (d < 32) {
      if (time >= actor.cooldown) {
        nearest.hp = Math.max(0, nearest.hp - 8 * (1 - protection(nearest, 'defense')))
        if (nearest.suit) degrade(nearest, nearest.suit)
        actor.cooldown = time + 1.6
      }
      return
    }
    actor.angle = Math.atan2(nearest.y - actor.y, nearest.x - actor.x)
    const step = dt * 55 * MOVEMENT_SCALE
    advance(actor, Math.cos(actor.angle) * step, Math.sin(actor.angle) * step)
  } else if (actor.role === 'enemy') {
    actor.angle = Math.atan2(goal.y - actor.y, goal.x - actor.x)
    const step = Math.min(distance(goal, actor), dt * 44 * MOVEMENT_SCALE)
    advance(actor, Math.cos(actor.angle) * step, Math.sin(actor.angle) * step)
  }
}
export function marker({
  id,
  x,
  y,
  role,
  name,
  hp,
  maxHp,
  angle,
  color,
  faction,
  activity,
  room,
}: Marker): Marker {
  return { id, x, y, role, name, hp, maxHp, angle, color, faction, activity, room }
}
