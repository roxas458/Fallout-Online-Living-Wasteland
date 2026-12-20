import { weapons, suits, type Weapon, type Suit } from '../content/gear'
import { goods, itemKeys, type Item } from '../content'
import type { Character } from '../shared'
export const weight = (p: Character) =>
  Math.round(itemKeys.reduce((n, k) => n + p.bag[k] * goods[k].weight, 0) * 10) / 10
export const capacity = (p: Character) => 22 + p.special[0] * 4 + (p.perks.includes(3) ? 12 : 0)
export function use(p: Character, k: Item) {
  if (!p.bag[k]) return 'Предмет закончился.'
  switch (k) {
    case 'serum':
      if (!p.rad && p.hp === p.maxHp) return 'Лечение не нужно.'
      p.rad = Math.max(0, p.rad - 65)
      p.hp = Math.min(p.maxHp, p.hp + 10)
      break
    case 'gel':
      if (p.ap === p.maxAp) return 'ОД полны.'
      p.ap = Math.min(p.maxAp, p.ap + 55)
      break
    case 'stim':
    case 'roll':
      if (p.hp === p.maxHp) return 'Здоровье в норме.'
      p.hp = Math.min(p.maxHp, p.hp + (k === 'stim' ? 65 : 20))
      break
    case 'tea':
    case 'beans':
    case 'soup':
      p.hp = Math.min(p.maxHp, p.hp + (k === 'tea' ? 10 : k === 'beans' ? 15 : 0))
      p.thirst = Math.max(0, p.thirst - (k === 'beans' ? 0 : k === 'tea' ? 30 : 35))
      p.hunger = Math.max(0, p.hunger - (k === 'tea' ? 0 : k === 'beans' ? 60 : 50))
      break
    case 'water':
      if (!p.thirst) return 'Жажды нет.'
      p.thirst = Math.max(0, p.thirst - 40)
      break
    case 'food':
      if (!p.hunger) return 'Вы сыты.'
      p.hunger = Math.max(0, p.hunger - 45)
      break
    case 'med':
      if (p.hp === p.maxHp) return 'Здоровье в норме.'
      p.hp = Math.min(
        p.maxHp,
        p.hp + 30 + p.special[4] * 3 + (p.tags.includes(3) ? 18 : 0) + (p.perks.includes(7) ? 20 : 0),
      )
      break
    case 'rad':
      if (!p.rad) return 'Облучения нет.'
      p.rad = Math.max(0, p.rad - 35)
      break
    case 'ammo':
      if (p.ammo === 12) return 'Магазин полон.'
      p.ammo = 12
      break
    default:
      if (isWeapon(k)) {
        p.weapon = k
        return 'Выбрано — ' + goods[k].name
      }
      if (isSuit(k)) {
        p.suit = p.suit === k ? undefined : k
        return p.suit ? 'Надето — ' + goods[k].name : 'Броня снята.'
      }
      return 'Материал для сборки.'
  }
  p.bag[k]--
  return 'Использовано — ' + goods[k].name
}
export function isWeapon(k: Item): k is Weapon {
  return k in weapons
}
export function isSuit(k: Item): k is Suit {
  return k in suits
}
export const condition = (p: Character, k: Item) => 100 - (p.wear[k] || 0)
export function degrade(p: Character, k: Item) {
  p.wear[k] = Math.min(100, (p.wear[k] || 0) + 1)
}
export const protection = (p: Character, kind: 'defense' | 'shield') =>
  p.suit && condition(p, p.suit) > 0 ? suits[p.suit][kind] * 0.01 : 0
