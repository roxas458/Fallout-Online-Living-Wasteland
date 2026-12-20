import { advance, sites, MOVEMENT_SCALE, lineClear, seed } from '../world'
import { accessible } from '../world/navigation'
import { distance, type Character } from '../shared'
import type { Actor } from './index'
import { live } from './index'

export function incursions(
  actors: Actor[],
  time: number,
  players: Character[],
  notify: (s: string) => void,
) {
  const cycle = Math.floor(time / 150)
  const raids = actors.filter((a) => a.id.startsWith('ambush:'))
  const active = raids.find((a) => a.hp > 0)
  if (active) return active.faction + ' атакуют · ' + active.activity
  if (!cycle || raids.length || time % 150 > 20 || !players.length) return
  const near = players[cycle % players.length]
  const random = seed(cycle, 33)
  const town = sites
    .filter((s) => s.kind === 'town' || s.kind === 'camp')
    .sort((a, b) => distance(a, near) - distance(b, near))[0]
  const faction = ['Соляные псы', 'Железный легион', 'Пепельные'][cycle % 3]
  const name = ['Рейдер', 'Робот-страж', 'Дикий гуль'][cycle % 3]
  const angle = random() * Math.PI * 2
  for (let i = 0; i < 4; i++) {
    const point = accessible({
      x: town.x + Math.round(425 * Math.cos(angle + i * 0.21)),
      y: town.y + Math.round(425 * Math.sin(angle + i * 0.21)),
    })
    actors.push({
      ...point,
      home: { x: town.x, y: town.y },
      id: 'ambush:' + cycle + ':' + i,
      name,
      activity: town.name,
      faction,
      role: 'enemy',
      squad: 'ambush:' + cycle,
      angle,
      hp: 155,
      maxHp: 155,
      ranged: cycle % 3 !== 2,
      speed: 30,
      color: '#ff5142',
      cooldown: 0,
    })
  }
  notify(faction + ' · Налёт на ' + town.name)
  return faction + ' атакуют · ' + town.name
}
export function enemyTurn(
  a: Actor,
  actors: Actor[],
  players: Character[],
  time: number,
  dt: number,
  trace: (a: Actor, p: Character, hit: boolean) => void,
  fire: (g: Actor, t: Actor) => void,
) {
  if (!a.hp) return live(a, players, time, dt, trace)
  const raid = a.id.startsWith('ambush:')
  if (raid) {
    const target = actors
      .filter((n) => n.day && n.hp > 0 && distance(n, a) < 310)
      .sort((x, y) => distance(a, x) - distance(a, y))[0]
    if (target && distance(a, target) < (a.ranged ? 182 : 34) && lineClear(a, target)) {
      if (a.cooldown <= time) {
        a.cooldown = time + 2.6
        fire(a, target)
      }
      return
    }
    if (!players.some((p) => distance(a, p) < 170 && distance(a.home, p) < 350)) {
      const to = target || a.home
      const angle = Math.atan2(to.y - a.y, to.x - a.x)
      const step = dt * 56 * MOVEMENT_SCALE
      advance(a, Math.cos(angle) * step, Math.sin(angle) * step)
      return
    }
  }
  if (players.length > 0 && players.every((p) => distance(a, p) > (a.ranged ? 300 : 210)) && a.squad) {
    const ally = actors.find(
      (n) => n !== a && n.hp > 0 && n.squad === a.squad && players.some((p) => distance(n, p) < 155),
    )
    if (ally && distance(a, ally) > 65 && distance(a, a.home) < 390) {
      const theta = Math.atan2(ally.y - a.y, ally.x - a.x)
      advance(a, dt * 33 * Math.cos(theta), dt * 33 * Math.sin(theta))
      return
    }
  }
  live(a, players, time, dt, trace)
}
