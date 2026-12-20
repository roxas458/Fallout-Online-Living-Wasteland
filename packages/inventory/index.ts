import { goods, itemKeys, type Item } from '../content'
import type { Character } from '../shared'
export const weight = (p: Character) =>
  Math.round(itemKeys.reduce((n, k) => n + p.bag[k] * goods[k].weight, 0) * 10) / 10
export const capacity = (p: Character) => 22 + p.special[0] * 4
export function use(p: Character, k: Item) {
  if (!p.bag[k]) return 'Предмет закончился.'
  switch (k) {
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
      p.hp = Math.min(p.maxHp, p.hp + 30 + p.special[4] * 3)
      break
    case 'rad':
      if (!p.rad) return 'Облучения нет.'
      p.rad = Math.max(0, p.rad - 35)
      break
    case 'ammo':
      if (p.ammo === 12) return 'Магазин полон.'
      p.ammo = 12
      break
    case 'armor':
      p.armored = !p.armored
      return p.armored ? 'Жилет надет.' : 'Жилет снят.'
    case 'rifle':
      p.equipped = !p.equipped
      return p.equipped ? 'Карабин в руках.' : 'Карабин убран.'
    default:
      return 'Материал для сборки.'
  }
  p.bag[k]--
  return 'Использовано — ' + goods[k].name
}
