import { extraLocals, locals } from '../content/locals'
import { fresh, civilian, type Routine } from './routines'
import { protection, degrade } from '../inventory'
import { distance, type Character, type Marker, type Point } from '../shared'
import { advance, sites, lineClear, MOVEMENT_SCALE } from '../world'
import type { Role } from '../content'
export interface Actor extends Marker {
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
    const hp = role === 'enemy' ? 65 : 100
    actors.push({
      id,
      name,
      role,
      x,
      y,
      speed,
      hp,
      maxHp: hp,
      ranged: name === 'Рейдер',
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
    spawn('box' + s.id, 'Тайник · ' + s.name, 'stash', s.x, s.y)
    if (s.kind === 'camp' || s.kind === 'town')
      spawn(
        'npc' + s.id,
        s.kind === 'camp' ? 'Проводник' : 'Караванщик',
        s.kind === 'camp' ? 'settler' : 'trader',
        s.x + 28,
        s.y - 64,
        11,
      )
    else spawn('e' + s.id, s.kind === 'rad' ? 'Солевик' : 'Шипоспин', 'enemy', s.x + 48, s.y - 138, 24)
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
    if (s.kind === 'town' || s.kind === 'camp') {
      spawn('guard' + s.id, citizen(), 'guard', s.x - 94, s.y - 24, 28)
      spawn('folk' + s.id, citizen(), 'settler', s.x + 158, s.y - 40, 18)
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
    distance(nearest, actor) < (actor.ranged ? 300 : 210) &&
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
}: Marker): Marker {
  return { id, x, y, role, name, hp, maxHp, angle, color, faction, activity }
}
