import { lineClear } from '../world'
import { weapons } from '../content/gear'
import { condition, degrade } from '../inventory'
import type { Actor } from '../alife'
import { distance, clamp, type Character } from '../shared'
import { log, reward } from '../character'
export const zones = ['Корпус', 'Голова', 'Лапы']
export function chances(p: Character, e: Actor) {
  const base =
    86 +
    (weapons[p.weapon].weight < 5 && p.tags.includes(6) ? 8 : 0) +
    (p.perks.includes(5) ? 8 : 0) +
    weapons[p.weapon].accuracy +
    p.special[1] * 2 -
    distance(p, e) * 0.115
  return [0, 30, 15].map((penalty) => clamp(Math.round(base - penalty), 5, 95))
}
export const apCost = (p: Character) => Math.ceil(weapons[p.weapon].ap * (p.perks.includes(8) ? 0.8 : 1))
export function attack(p: Character, e: Actor, zone: number, time: number, manual = false) {
  if (e.role !== 'enemy' || e.hp <= 0 || distance(p, e) > weapons[p.weapon].range || !zones[zone])
    return 'Нет цели.'
  if (!lineClear(p, e)) return 'Цель за укрытием.'
  if (!condition(p, p.weapon)) return 'Почините оружие в Пип-Бое.'
  if (!p.ammo) return 'Перезарядите оружие [R].'
  const gun = weapons[p.weapon]
  if (!manual && p.ap < apCost(p)) return 'Нужно ' + apCost(p) + ' ОД.'
  if (!manual) p.ap -= apCost(p)
  p.ammo--
  degrade(p, p.weapon)
  if (Math.random() * 100 >= chances(p, e)[zone] - (manual ? 8 : 0)) return 'Промах.'
  const bonus =
    (gun.weight >= 5 && p.tags.includes(1) ? 0.18 : 0) +
    (p.tags.includes(2) && /плазм|лазер|излуч|ионная|импульс|дугов/i.test(gun.name) ? 0.2 : 0) +
    (p.allegiance === 'Смотрители' ? 0.08 : 0)
  const damage = Math.round(gun.damage * (1 + bonus) * [1, 2.1, 0.75][zone])
  e.hp = Math.max(0, e.hp - damage)
  if (!e.hp) {
    e.cooldown = time + 75
    p.kills++
    reward(p, 35, 12, 1)
    return log(p, e.name + ' повержен. +35 опыта, +12 крышек.')
  }
  if (zone === 2) e.cooldown = Math.max(e.cooldown, time + 5)
  return 'Попадание · −' + damage + ' ОЗ'
}
