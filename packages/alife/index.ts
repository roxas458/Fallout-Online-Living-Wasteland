import { protection, degrade } from '../inventory'
import { distance, type Character, type Marker, type Point } from '../shared'
import { advance, sites } from '../world'
import type { Role } from '../content'
export interface Actor extends Marker {
  home: Point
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
  return actors
}
export function live(actor: Actor, players: Character[], time: number, dt: number) {
  if (!actor.speed) return
  if (actor.hp <= 0) {
    if (time > actor.cooldown) {
      actor.hp = actor.maxHp
      Object.assign(actor, actor.home)
    }
    return
  }
  const h = actor.home,
    t = time * 0.34 + h.x
  const goal = { x: h.x + Math.sin(t) * actor.speed, y: h.y + Math.cos(t * 0.74) * actor.speed * 0.56 }
  const nearest = players.reduce<Character | undefined>(
    (best, p) => (!best || distance(p, actor) < distance(best, actor) ? p : best),
    undefined,
  )
  if (
    nearest &&
    actor.role === 'enemy' &&
    distance(nearest, actor) < 210 &&
    distance(nearest, h) < 360
  ) {
    const d = distance(nearest, actor)
    if (d < 32) {
      if (time >= actor.cooldown) {
        nearest.hp = Math.max(0, nearest.hp - 8 * (1 - protection(nearest, 'defense')))
        if (nearest.suit) degrade(nearest, nearest.suit)
        actor.cooldown = time + 1.6
      }
      return
    }
    actor.angle = Math.atan2(nearest.y - actor.y, nearest.x - actor.x)
    advance(actor, Math.cos(actor.angle) * dt * 55, Math.sin(actor.angle) * dt * 55)
  } else if (actor.role === 'enemy') {
    actor.angle = Math.atan2(goal.y - actor.y, goal.x - actor.x)
    const step = Math.min(distance(goal, actor), dt * 44)
    advance(actor, Math.cos(actor.angle) * step, Math.sin(actor.angle) * step)
  } else {
    actor.angle = Math.atan2(goal.y - actor.y, goal.x - actor.x)
    Object.assign(actor, goal)
  }
}
export function marker({ id, x, y, role, name, hp, maxHp, angle, color, faction }: Marker): Marker {
  return { id, x, y, role, name, hp, maxHp, angle, color, faction }
}
