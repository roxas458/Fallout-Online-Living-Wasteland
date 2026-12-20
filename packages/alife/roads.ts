import { roads, sites } from '../world'
import { distance, type Character, type Point } from '../shared'
import { accessible } from '../world/navigation'
import type { Actor } from './index'
import { fresh } from './routines'

/** One shared encounter near a travelling party, with a different roll each cycle.
 * The safe inner ring protects the starting station and caravan arrival points. */
export function encounter(player: Character, cycle: number, random = Math.random): Actor[] {
  const options: Point[] = []
  for (const [a, b] of roads) {
    if (distance(player, a) > 5000) continue
    for (const t of [0.25, 0.5, 0.75]) {
      const point = { x: Math.round(a.x + (b.x - a.x) * t), y: Math.round(a.y + (b.y - a.y) * t) }
      const range = distance(point, player)
      if (range < 365 || range > 720 || distance(point, sites[0]) < 530) continue
      if (sites.some((s) => distance(point, s) < 310)) continue
      options.push(point)
    }
  }
  if (!options.length) return []
  const place = options[Math.floor(random() * options.length)]
  const squad = 'road:' + cycle
  const type = Math.floor(random() * 5)
  const allies = type <= 1
  const titles = ['Фельдшер Пыль', 'Собиратель эха', 'Рейдер', 'Робот-страж', 'Дикий гуль']
  const bases = [100, 100, 155, 205, 142]
  const faction = ['Водная лига', 'Странники', 'Соляные псы', 'Автодозор', 'Одичавшие'][type]
  const group: Actor[] = []
  for (let i = 0; i < (type === 4 ? 3 : 2); i++) {
    const home = accessible({ x: place.x + i * 43, y: place.y + (i % 2) * 51 })
    const role = !allies ? 'enemy' : i ? 'guard' : type === 0 ? 'medic' : 'trader'
    group.push({
      ...home,
      home,
      id: squad + ':' + i,
      name: i && allies ? 'Часовой Полынь' : titles[type],
      squad,
      faction,
      role,
      day: allies ? fresh() : undefined,
      speed: 24,
      hp: bases[type],
      maxHp: bases[type],
      cooldown: 0,
      angle: 0,
      color: !allies ? '#ff674e' : i ? '#bdcef4' : '#87ebc2',
      ranged: type === 2 || type === 3,
    })
  }
  return group
}
