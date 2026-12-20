import type { Character } from '../shared'
import type { Creation } from '../network'
import { perks, emptyBag } from '../content'
export function createCharacter(id: string, spec: Creation): Character {
  const hp = 90 + spec.special[2] * 10,
    ap = 50 + spec.special[5] * 5
  return {
    ...spec,
    id,
    x: 0,
    y: 0,
    role: 'player',
    angle: 0,
    hp,
    maxHp: hp,
    ap,
    maxAp: ap,
    xp: 0,
    level: 1,
    rad: 0,
    hunger: 9,
    thirst: 14,
    caps: 65,
    bag: {
      ...emptyBag(),
      jacket: 1,
      compact: 1,
      water: 3,
      food: 2,
      med: 2,
      rad: 1,
      scrap: 3,
      cloth: 2,
      ammo: 4,
      rifle: 1,
      armor: 0,
    },
    ammo: 12,
    wear: {},
    weapon: 'rifle',
    suit: 'jacket',
    relay: 'new',
    contract: 'new',
    rep: 0,
    history: ['Вы прибыли на станцию «Перегон».'],
    visited: ['home'],
    explored: [],
    opened: [],
    perks: [],
    kills: 0,
    steps: 0,
    contacts: {},
  }
}
export function log(p: Character, text: string) {
  p.history = [text, ...p.history].slice(0, 40)
  return text
}
export function reward(p: Character, xp: number, caps: number, rep: number) {
  p.caps += caps
  p.xp += xp
  p.rep += rep
  while (p.xp >= p.level * 100) {
    p.xp -= p.level * 100
    p.level++
    log(p, 'Новый уровень! Выберите способность.')
  }
}
export function learn(p: Character, i: number) {
  if (p.perks.includes(i) || !perks[i] || p.level <= p.perks.length + 1) return 'Нет очков способностей.'
  p.perks.push(i)
  if (i === 1) {
    p.maxHp += 30
    p.hp += 30
  }
  return log(p, 'Получена способность «' + perks[i].name + '».')
}
export const vision = (p: Character) => 520 + p.special[1] * 36 + (p.perks.includes(0) ? 120 : 0)
