import type { Character, Bag } from '../shared'
import { capacity, weight } from '../inventory'
import { itemKeys, goods, type Item } from '../content'
type Recipe = { cost: Partial<Bag>; result?: Item }
export const recipes: Recipe[] = [
  { cost: { cloth: 2, water: 1 }, result: 'med' },
  { cost: { scrap: 4, cloth: 3 }, result: 'armor' },
  { cost: { scrap: 2 }, result: 'ammo' },
  { cost: { scrap: 1 } },
  { cost: { scrap: 1, cloth: 1 } },
  { cost: { med: 1, cloth: 1 }, result: 'stim' },
  { cost: { water: 1, food: 1 }, result: 'soup' },
  { cost: { cloth: 1 }, result: 'roll' },
]
export const materials = (r: Recipe) =>
  itemKeys
    .filter((k) => r.cost[k])
    .map((k) => goods[k].name + ' ×' + r.cost[k])
    .join(', ')
export function make(p: Character, i: number) {
  const r = recipes[i]
  if (!r || itemKeys.some((k) => (r.cost[k] || 0) > p.bag[k])) return 'Не хватает материалов.'
  const k = i === 4 ? p.suit : p.weapon
  if (!k) return 'Сначала наденьте броню.'
  if (!r.result && !p.wear[k]) return 'Ремонт не нужен.'
  if (r.result === 'armor' && p.bag.armor) return 'Жилет уже есть.'
  const delta =
    (r.result ? goods[r.result].weight : 0) -
    itemKeys.reduce((s, k) => s + (r.cost[k] || 0) * goods[k].weight, 0)
  if (weight(p) + delta > capacity(p)) return 'Слишком большой вес.'
  for (const k of itemKeys) p.bag[k] -= r.cost[k] || 0
  if (r.result) {
    p.bag[r.result]++
    return 'Собрано — ' + goods[r.result].name
  }
  p.wear[k] = Math.max(
    0,
    (p.wear[k] || 0) - 35 - (p.tags.includes(4) ? 30 : 0) - (p.allegiance === 'Медный круг' ? 15 : 0),
  )
  return 'Ремонт выполнен.'
}
