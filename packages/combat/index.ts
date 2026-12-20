import type { Actor } from '../alife'
import { distance, clamp, type Character } from '../shared'
import { log, reward } from '../character'
export const zones = ['Корпус', 'Голова', 'Лапы']
export function chances(p: Character, e: Actor) {
  const base = 86 + p.special[1] * 2 - distance(p, e) * 0.115
  return [0, 30, 15].map((penalty) => clamp(Math.round(base - penalty), 5, 95))
}
export function attack(p: Character, e: Actor, zone: number, time: number) {
  if (e.role !== 'enemy' || e.hp <= 0 || distance(p, e) > 320 || !zones[zone]) return 'Нет цели.'
  if (!p.equipped || !p.durability) return 'Проверьте карабин в Пип-Бое.'
  if (!p.ammo) return 'Перезарядите карабин [R].'
  if (p.ap < 16) return 'Нужно 16 ОД.'
  p.ap -= 16
  p.ammo--
  p.durability--
  if (Math.random() * 100 >= chances(p, e)[zone]) return 'Промах.'
  const damage = [25, 52, 19][zone]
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
