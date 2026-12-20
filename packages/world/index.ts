import { cityBlocks } from './cityBlocks'
import { districts } from '../content/story'
import { clamp, distance, type Point } from '../shared'
export const LIMIT = 16384
export const CHUNK = 512
export const REACH = 112
// Scale travel only. Schedules, stamina, cooldowns and server ticks use real elapsed time.
export const MOVEMENT_SCALE = 0.6
export const seed = (a: number, b: number) => {
  let n = (Math.imul(a + 719, 674365) ^ Math.imul(b - 823, 1376312589)) >>> 0
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0
    return n / 4294967296
  }
}
export const cell = (n: number) => Math.floor(n / CHUNK)
export const key = (a: number, b: number) => a + ',' + b
export type Site = Point & {
  id: string
  name: string
  kind: 'town' | 'ruin' | 'rad' | 'tower' | 'camp' | 'post'
}
export const sites: Site[] = [
  { id: 'home', name: 'Перегон', kind: 'town', x: 0, y: 0 },
  { id: 'tower', name: 'Мачта № 7', kind: 'tower', x: 632, y: -232 },
  { id: 'depot', name: 'Старое депо', kind: 'ruin', x: -715, y: 130 },
  { id: 'leak', name: 'Разлом', kind: 'rad', x: 670, y: 490 },
  { id: 'well', name: 'Сухой колодец', kind: 'post', x: 55, y: -1040 },
  { id: 'mill', name: 'Комбинат', kind: 'post', x: -1070, y: -960 },
  { id: 'lock', name: 'Шлюз 12', kind: 'post', x: -230, y: 1140 },
]
export const cities: Site[] = [
  { id: 'bernalillo', name: 'Берналильо', x: -3880, y: -7180, kind: 'town' },
  { id: 'belen', name: 'Белен', x: -2650, y: 8640, kind: 'town' },
  { id: 'santa', name: 'Санта-Фе', x: 6110, y: -12530, kind: 'town' },
  { id: 'madrid', name: 'Мадрид', x: 8660, y: -6570, kind: 'town' },
  { id: 'moriarty', name: 'Мориарти', x: 12740, y: 1320, kind: 'town' },
]
sites.push(...cities)
const settled = (s: Site) => s.kind === 'town' || s.kind === 'camp'
const place = (s: Site) => {
  if (settled(s) && sites.some((o) => settled(o) && distance(s, o) < 2650)) s.kind = 'post'
  sites.push(s)
}
for (const [i, [name, x, y, kind]] of districts.entries()) place({ name, x, y, kind, id: 'abq' + i })
const types = [
  'Карьер',
  'Станция',
  'Блокпост',
  'Шахта',
  'Форт',
  'Завод',
  'Порт',
  'Сектор',
  'Тоннель',
  'Склад',
  'Котлован',
  'Резервуар',
  'Каньон',
  'Лагерь',
  'Участок',
  'Силос',
]
const calls = [
  'Агат',
  'Град',
  'Вечер',
  'Ласточка',
  'Кварц',
  'Факел',
  'Зубр',
  'Оазис',
  'Буря',
  'Моль',
  'Орион',
  'Гудок',
  'Призрак',
  'Кислород',
  'Марс',
  'Клык',
]
for (let a = -7; a <= 7; a++)
  for (let b = -7; b <= 7; b++) {
    if (!a && !b) continue
    const rng = seed(a, b)
    for (let tries = 0; tries < 24; tries++) {
      const x = a * 2048 + Math.round(rng() * 1420 - 710),
        y = b * 2048 + Math.round(rng() * 1420 - 710)
      if (sites.some((s) => distance(s, { x, y }) < 1050)) continue
      const n = (a + 7) * 15 + b + 7
      place({
        id: 's' + key(a, b),
        x,
        y,
        name: types[(n * 13) % 16] + ' «' + calls[Math.floor(n / 16)] + '»',
        kind: (['camp', 'town', 'ruin', 'rad', 'ruin'] as const)[Math.floor(rng() * 5)],
      })
      break
    }
  }
// Two nearest neighbours and a link toward the station make a connected, irregular road network.
export const roads: [Point, Point][] = []
const connected = new Set<string>()
for (const s of [...sites].sort((a, b) => distance(a, sites[0]) - distance(b, sites[0]))) {
  const others = sites.filter((o) => o !== s).sort((a, b) => distance(a, s) - distance(b, s))
  const targets = new Set([
    ...others.slice(0, 2),
    others.find((o) => distance(o, sites[0]) < distance(s, sites[0])),
  ])
  if (s === sites[0]) for (const o of sites.slice(1, 7)) targets.add(o)
  for (const other of targets)
    if (other && !connected.has(other.id + '|' + s.id)) {
      connected.add(s.id + '|' + other.id)
      roads.push([s, other])
    }
}
export const region = (x: number, y: number) =>
  x < -5000
    ? 'Базальтовое плато'
    : y < -4300
      ? 'Медные холмы'
      : x > 4500
        ? 'Предгорья Сандии'
        : y > 3900
          ? 'Белые солончаки'
          : 'Долина Рио-Гранде'
export const hazardous = (p: Point) => sites.some((s) => s.kind === 'rad' && distance(p, s) < 195)
export type Prop = Point & { tile: number; size: number; angle: number }
const decor: Prop[] = []
function add(tile: number, x: number, y: number, size: number, angle = 0) {
  decor.push({ tile, x, y, size, angle })
}
for (const s of sites) {
  const { x, y } = s
  if (s.id === 'home') {
    add(0, -153, -124, 158, -0.14)
    add(1, 151, -179, 146, 0.07)
    add(2, 315, 68, 168, 0.21)
    add(6, -139, 154, 120, 0.05)
    add(5, -335, -89, 108)
    add(5, -420, -104, 74)
    add(0, 142, 201, 156, 0.21)
    add(2, -392, 194, 163, -0.14)
    add(6, 351, -238, 94)
    add(3, 238, -45, 72, -0.25)
    add(3, -269, 92, 68, -0.08)
    add(8, 76, -135, 44)
    add(8, -234, -60, 55)
    add(8, -60, 171, 38)
    add(8, 263, 178, 42)
    add(7, 22, -218, 86)
    add(7, -201, 241, 108)
    add(7, -323, 15, 66)
    add(7, 304, -173, 81)
    add(7, 231, 283, 88)
    add(4, 456, 198, 120)
    add(4, -268, -238, 105)
    add(0, -218, -352, 157, 0.1)
    add(3, -78, -290, 68, 1.56)
    continue
  }
  if (cityBlocks[s.id]) {
    for (const [tile, dx, dy, size, angle] of cityBlocks[s.id]) add(tile, x + dx, y + dy, size, angle)
    continue
  }
  const rand = seed(x, y)
  const n =
    s.kind === 'town' ? 10 : s.kind === 'camp' ? 6 : s.kind === 'post' ? 3 : Math.floor(rand() * 5)
  for (let i = 0; i < n; i++) {
    const angle = (i * 2 * Math.PI) / n + rand() * 0.45
    const radius = 265 + rand() * 120
    const xx = x + Math.cos(angle) * radius,
      yy = y + Math.sin(angle) * radius
    if (sites.every((o) => distance(o, { x: xx, y: yy }) > 210))
      add(
        s.kind === 'town'
          ? [0, 1, 2, 6, 0][i % 5]
          : s.kind === 'rad'
            ? 5
            : s.kind === 'camp'
              ? 6
              : [2, 4, 0, 3][i % 4],
        xx,
        yy,
        74 + rand() * 93,
        angle + Math.PI / 2,
      )
  }
  add(
    s.kind === 'town' ? 1 : s.kind === 'camp' ? 6 : s.kind === 'rad' ? 5 : 2,
    x - 118,
    y - 108,
    138,
    rand() * 0.36 - 0.18,
  )
  add(s.kind === 'tower' ? 5 : s.kind === 'ruin' ? 2 : 0, x + 116, y + 94, 115, rand() * 0.3)
  add(3, x - 112, y + 54, 63, rand() * 3)
  add(8, x + 79, y - 79, 48)
  if (s.kind === 'town' || s.kind === 'rad') {
    add(5, x + 200, y - 70, 106)
    add(6, x - 226, y + 96, 123)
  }
}
const chunks = new Map<string, Prop[]>()
export function terrain(a: number, b: number) {
  const id = key(a, b)
  if (chunks.has(id)) return chunks.get(id)!
  const r = seed(a, b),
    x0 = a * CHUNK,
    y0 = b * CHUNK
  const list = decor.filter((t) => t.x >= x0 && t.x < x0 + CHUNK && t.y >= y0 && t.y < y0 + CHUNK)
  for (let i = 0; i < 19; i++) {
    const x = x0 + r() * CHUNK,
      y = y0 + r() * CHUNK
    if (sites.some((s) => distance({ x, y }, s) < (s.id === 'home' || cityBlocks[s.id] ? 452 : 240)))
      continue
    const tile = r() < 0.05 ? 3 : r() < 0.32 ? 4 : 7
    list.push({ x, y, tile, size: tile === 3 ? 55 : 19 + r() * 68, angle: r() * Math.PI * 2 })
  }
  chunks.set(id, list)
  return list
}
export function blocked(p: Point) {
  for (let a = cell(p.x - 112); a <= cell(p.x + 112); a++)
    for (let b = cell(p.y - 112); b <= cell(p.y + 112); b++) {
      for (const t of terrain(a, b)) {
        if (t.tile === 7 || t.tile === 8 || t.size < 38) continue
        const dx = p.x - t.x,
          dy = p.y - t.y
        if (Math.abs(dx) > t.size || Math.abs(dy) > t.size) continue
        const c = Math.cos(t.angle),
          s = Math.sin(t.angle)
        if (
          Math.abs(dx * c + dy * s) < t.size * 0.42 &&
          Math.abs(dy * c - dx * s) < t.size * [0.27, 0.41, 0.32, 0.21, 0.33, 0.41, 0.35][t.tile]
        )
          return true
      }
    }
  return false
}
export function advance(p: Point, dx: number, dy: number) {
  const x = clamp(p.x + dx, -LIMIT + 5, LIMIT - 5),
    y = clamp(p.y + dy, -LIMIT + 5, LIMIT - 5)
  if (!blocked({ x, y: p.y })) p.x = x
  if (!blocked({ x: p.x, y })) p.y = y
}

// Terrain is shared, but shots are resolved only by the server.
export function lineClear(a: Point, b: Point) {
  const n = Math.ceil(distance(a, b) / 9)
  for (let i = 1; i < n; i++)
    if (blocked({ x: a.x + ((b.x - a.x) * i) / n, y: a.y + ((b.y - a.y) * i) / n })) return false
  return true
}
