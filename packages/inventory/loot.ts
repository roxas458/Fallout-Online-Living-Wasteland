import { emptyBag, goods, itemKeys, type Item } from '../content'
import { gear } from '../content/gear'
import { capacity, weight } from './index'
import type { Actor } from '../alife'
import type { Character, Loot, Point } from '../shared'

export function remains(source: Point & { name: string }, id: string): Actor {
  const raider = source.name === 'Рейдер'
  const loot: Loot = raider
    ? {
        bag: { ...emptyBag(), leather: 1, med: 1, ammo: 3, hunting: 1, scrap: 2 },
        wear: { leather: 57, hunting: 34 },
      }
    : { bag: { ...emptyBag(), cloth: 2, food: 1, scrap: 1 }, wear: {} }
  const home = { x: source.x, y: source.y }
  return {
    ...home,
    home,
    id,
    faction: '',
    name: source.name,
    role: 'corpse',
    speed: 0,
    angle: 0,
    hp: 1,
    maxHp: 1,
    color: '#bcb9a3',
    cooldown: 0,
    loot,
  }
}

// All mutations occur on the world loop. Recheck availability for every transfer,
// including when another player still has an older version of the loot window.
function one(p: Character, loot: Loot, k: Item, take: boolean) {
  const [from, to] = take ? [loot, p] : [p, loot]
  if (!from.bag[k]) return 'Предмет уже забрали.'
  if (!take && (k === p.weapon || k === p.suit)) return 'Сначала смените экипировку.'
  if (k in gear && to.bag[k]) return 'Такое снаряжение уже есть.'
  if (take && weight(p) + goods[k].weight > capacity(p) + 0.0001) return 'Превышен допустимый вес.'
  if (k in gear) {
    to.wear[k] = from.wear[k] || 0
    delete from.wear[k]
  }
  from.bag[k]--
  to.bag[k]++
}
export function transfer(p: Character, loot: Loot, item: Item | 'all', take: boolean) {
  if (item !== 'all') return one(p, loot, item, take)
  if (!take) return 'Выберите предмет.'
  let received = 0,
    left = 0
  for (const k of itemKeys) {
    while (loot.bag[k]) {
      if (one(p, loot, k, true)) {
        left += loot.bag[k]
        break
      }
      received++
    }
  }
  return left
    ? 'Взято предметов — ' + received + '. Осталось — ' + left + '. Проверьте вес и дубликаты.'
    : 'Взято предметов — ' + received + '.'
}
