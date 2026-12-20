import { protection } from '../inventory'
import { type Character } from '../shared'
import { log } from '../character'
export function survive(p: Character, dt: number, danger: boolean, running: boolean) {
  const rate =
    (p.survival ? 5 : 1) * (p.tags.includes(9) ? 0.75 : 1) * (p.allegiance === 'Водная лига' ? 0.8 : 1)
  p.hunger = Math.min(100, p.hunger + dt * rate * 0.036)
  p.thirst = Math.min(100, p.thirst + dt * rate * (running ? 0.16 : 0.065))
  if (danger)
    p.rad = Math.min(
      100,
      p.rad +
        dt * (p.perks.includes(6) ? 0.6 : 1.2) * (p.survival ? 1.5 : 1) * (1 - protection(p, 'shield')),
    )
  if (p.rad >= 75 || p.hunger >= 100 || p.thirst >= 100) p.hp = Math.max(0, p.hp - dt * 1.6)
  p.ap = running
    ? Math.max(0, p.ap - dt * (p.tags.includes(11) ? 9 : 14))
    : Math.min(p.maxAp, p.ap + dt * (p.perks.includes(4) ? 10.5 : 7))
  if (p.hp <= 0) {
    Object.assign(p, {
      room: p.decision ? undefined : 'vault',
      x: 0,
      y: 0,
      hp: p.maxHp,
      rad: 15,
      thirst: 30,
      hunger: 30,
      caps: Math.max(p.caps - (p.survival ? 30 : 10), 0),
    })
    if (p.survival) return log(p, 'Спасение в режиме выживания стоило до 30 крышек.')
    return log(p, 'Вега доставила вас на Перегон. Лечение стоило до 10 крышек.')
  }
}
