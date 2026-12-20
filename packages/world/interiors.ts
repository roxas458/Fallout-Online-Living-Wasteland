import { sites, type Site, blocked } from './index'
import { clamp, type Point, type Character } from '../shared'
import { accessible } from './navigation'

export const vault = { id: 'vault', name: 'Убежище 47', kind: 'vault', x: 0, y: -245 } as const
const titles = ['Бункер', 'Мастерская', 'Лаборатория', 'Зал приёма']
function building(s: Site | typeof vault, i: number) {
  const skin =
    s.id === 'vault'
      ? 0
      : s.kind === 'rad' || s.id === 'abq23'
        ? 2
        : s.kind === 'town' && s.id !== 'home'
          ? 3
          : s.id === 'home'
            ? 1
            : i % 4
  const pos =
    s.id === 'vault'
      ? { x: -95, y: -247 }
      : s.id === 'home'
        ? { x: -151, y: -48 }
        : accessible({ x: s.x - 110, y: s.y - 34 })
  return {
    id: s.id,
    site: s.name,
    skin,
    name: s.id === 'vault' ? s.name : titles[skin] + ' · ' + s.name,
    ...pos,
  }
}
export const rooms = [vault, ...sites].map(building)
export const roomById = new Map(rooms.map((r) => [r.id, r]))
export const outside = (p: Character) => roomById.get(p.room || '') ?? p
export function interiorWalk(p: Point, dx: number, dy: number) {
  p.x = clamp(p.x + dx, -278, 278)
  p.y = clamp(p.y + dy, -108, 165)
}
export function enter(p: Character, id: string) {
  const room = roomById.get(id)
  if (!room) return
  p.room = id
  p.x = 0
  p.y = 75
}
export function leave(p: Character) {
  const room = roomById.get(p.room || '')
  if (!room) return
  const dest = { x: room.x, y: room.y + 25 }
  p.x = room.x
  p.y = blocked(dest) ? room.y : dest.y
  p.room = undefined
}
