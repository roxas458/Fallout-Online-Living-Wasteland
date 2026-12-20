import type { Character, Bag } from '../shared'
import { capacity, weight } from '../inventory'
import { itemKeys, goods, type Item } from '../content'
type Recipe = { cost: Partial<Bag>; result?: Item }
export const recipes: Recipe[] = [
  { cost: { cloth: 2, water: 1 }, result: 'med' },
  { cost: { scrap: 4, cloth: 3 }, result: 'armor' },
  { cost: { scrap: 2 }, result: 'ammo' },
  { cost: { scrap: 1 } },
]
export const materials = (r: Recipe) =>
  itemKeys
    .filter((k) => r.cost[k])
    .map((k) => goods[k].name + ' ×' + r.cost[k])
    .join(', ')
export function make(p: Character, i: number) {
  const r = recipes[i]
  if (!r || itemKeys.some((k) => (r.cost[k] || 0) > p.bag[k])) return 'Не хватает материалов.'
  if (!r.result && p.durability === 100) return 'Карабин в порядке.'
  const delta =
    (r.result ? goods[r.result].weight : 0) -
    itemKeys.reduce((s, k) => s + (r.cost[k] || 0) * goods[k].weight, 0)
  if (weight(p) + delta > capacity(p)) return 'Слишком большой вес.'
  for (const k of itemKeys) p.bag[k] -= r.cost[k] || 0
  if (r.result) {
    p.bag[r.result]++
    return 'Собрано — ' + goods[r.result].name
  }
  p.durability = Math.min(100, p.durability + 35)
  return 'Карабин отремонтирован.'
}
