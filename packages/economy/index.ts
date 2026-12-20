import { gear } from '../content/gear'
import type { Bag, Character } from '../shared'
import { goods, emptyBag, itemKeys, type Item } from '../content'
import { weight, capacity } from '../inventory'
export const newStock = (): Bag => ({
  ...emptyBag(),
  ...Object.fromEntries(itemKeys.filter((k) => k in gear).map((k) => [k, 4])),
  stim: 10,
  serum: 8,
  gel: 8,
  tea: 12,
  beans: 12,
  soup: 6,
  roll: 16,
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
    (p.tags.includes(0) ? 0.08 : 0) +
    (p.allegiance === 'Союз караванов' ? 0.06 : 0) +
    p.special[3] * 0.018 +
    Math.min(10, Math.max(0, p.rep)) * 0.007 +
    (p.perks.includes(2) ? 0.15 : 0)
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

// Both sides quote the same basket. Settle only if stock, weight and price still match.
export function quote(p: Character, stock: Bag, lines: { item: Item; qty: number }[]) {
  const seen = new Set<Item>()
  let total = 0,
    mass = weight(p)
  for (const { item: k, qty } of lines) {
    if (
      seen.has(k) ||
      !Number.isInteger(qty) ||
      !qty ||
      qty < -p.bag[k] ||
      qty > stock[k] ||
      Math.abs(qty) > 20 ||
      (qty < 0 && (p.weapon === k || p.suit === k)) ||
      (k in gear && p.bag[k] + qty > 1)
    )
      return { error: 'Проверьте количество и экипировку.', total: 0 }
    seen.add(k)
    mass += goods[k].weight * qty
    for (let n = 0; n < Math.abs(qty); n++)
      total += Math.sign(qty) * price(p, k, stock[k] - n * Math.sign(qty), qty > 0)
  }
  return {
    total,
    error:
      mass > capacity(p) + 0.001
        ? 'Слишком большой вес.'
        : total > p.caps
          ? 'Не хватает крышек.'
          : !lines.length
            ? 'Выберите товары.'
            : '',
  }
}
export function barter(
  p: Character,
  stock: Bag,
  lines: { item: Item; qty: number }[],
  expected: number,
) {
  const { error, total } = quote(p, stock, lines)
  if (error || total !== expected) return error || 'Цены изменились. Проверьте сумму.'
  for (const { item, qty } of lines) {
    p.bag[item] += qty
    stock[item] -= qty
    if (qty < 0 && item in gear) delete p.wear[item]
  }
  p.caps -= total
  return 'Обмен завершён · ' + (total > 0 ? '−' : '+') + Math.abs(total) + ' кр.'
}
