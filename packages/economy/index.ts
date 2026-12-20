import { gear } from '../content/gear'
import type { Bag, Character } from '../shared'
import { goods, emptyBag, itemKeys, type Item } from '../content'
import { weight, capacity } from '../inventory'
export const newStock = (): Bag => ({
  ...emptyBag(),
  ...Object.fromEntries(itemKeys.filter((k) => k in gear).map((k) => [k, 4])),
  water: 20,
  food: 14,
  med: 8,
  rad: 10,
  ammo: 20,
  scrap: 12,
  cloth: 15,
  armor: 2,
  rifle: 0,
})
export function price(p: Character, k: Item, qty: number, buy: boolean) {
  const factor = 1.25 - Math.min(20, qty) * 0.015
  const discount =
    p.special[3] * 0.018 + Math.min(10, Math.max(0, p.rep)) * 0.007 + (p.perks.includes(2) ? 0.15 : 0)
  return Math.max(1, Math.round(goods[k].cost * factor * (buy ? 1.18 - discount : 0.48)))
}
export function trade(p: Character, stock: Bag, k: Item, buy: boolean) {
  const n = price(p, k, stock[k], buy)
  if (buy) {
    if (k in gear && p.bag[k]) return 'Уже есть в рюкзаке.'
    if (!stock[k] || p.caps < n) return 'Товар закончился или не хватает крышек.'
    if (weight(p) + goods[k].weight > capacity(p)) return 'Слишком большой вес.'
  } else if (!p.bag[k] || p.weapon === k || p.suit === k) return 'Нельзя продать этот предмет.'
  if (!buy && k in gear) delete p.wear[k]
  const d = buy ? 1 : -1
  p.caps -= d * n
  stock[k] -= d
  p.bag[k] += d
  return (buy ? 'Куплено — ' : 'Продано — ') + goods[k].name + ' · ' + n + ' кр.'
}
