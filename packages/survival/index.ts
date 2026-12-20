import { protection } from '../inventory'
import { type Character } from '../shared'
import { log } from '../character'
export function survive(p: Character, dt: number, danger: boolean, running: boolean) {
  p.hunger = Math.min(100, p.hunger + dt * 0.036)
  p.thirst = Math.min(100, p.thirst + dt * (running ? 0.16 : 0.065))
  if (danger) p.rad = Math.min(100, p.rad + dt * 1.2 * (1 - protection(p, 'shield')))
  if (p.rad >= 75 || p.hunger >= 100 || p.thirst >= 100) p.hp = Math.max(0, p.hp - dt * 1.6)
  p.ap = running ? Math.max(0, p.ap - dt * 14) : Math.min(p.maxAp, p.ap + dt * 7)
  if (p.hp <= 0) {
    Object.assign(p, {
      x: 0,
      y: 0,
      hp: p.maxHp,
      rad: 15,
      thirst: 30,
      hunger: 30,
      caps: Math.max(p.caps - 10, 0),
    })
    return log(p, 'Вега доставила вас на Перегон. Лечение стоило до 10 крышек.')
  }
}
