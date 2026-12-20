import { describe, expect, it } from 'vitest'
import { Store } from '../apps/server/src/store'
import { World } from '../packages/engine'
import { colors, factions, presets } from '../packages/content'
import { pathTo } from '../packages/world/navigation'
import { lineClear, blocked } from '../packages/world'
import { clockText } from '../packages/content/locals'

describe('Resident routines', () => {
  it('runs deliveries without players, stops working at night, then resumes', () => {
    const w = new World()
    const water = w.stock.water,
      scrap = w.stock.scrap
    const sol = w.people.get('sol')!,
      silas = w.people.get('silas')!
    const step = (until: number) => {
      while (w.time < until) w.step(1)
    }
    step(18)
    expect(sol.day?.loaded).toBe(true)
    expect(w.stock.water).toBe(water)
    expect(w.stock.scrap).toBe(scrap)
    expect(silas.day?.loaded).toBe(true)
    // Check the delivery when it happens, before the five-entry journal rotates.
    while (w.time < 168 && w.stock.scrap === scrap) w.step(1)
    expect(w.people.get('seller')?.day?.events[0]).toContain('Сайлас')
    step(168)
    expect(w.stock.water).toBeGreaterThan(water)
    expect(w.stock.scrap).toBeGreaterThan(scrap)
    expect(w.people.get('runner')?.day?.phase).toBeGreaterThan(4)
    step(480)
    expect(clockText(w.time)).toBe('00:00')
    expect(sol.activity).toContain('Отдыхает')
    const old = sol.day!.phase
    step(570)
    expect(sol.day?.phase).toBe(old)
    step(719)
    expect(sol.day!.phase).toBeGreaterThan(old)
  }, 10000)
  it('holds a conversation, remembers returning players and persists daily routines', () => {
    const store = new Store(':memory:')
    try {
      const w = new World()
      const owner = store.guest()
      const p = store.create(owner, {
        name: 'Штиль',
        special: presets.Разведчик,
        faction: factions[0],
        color: colors[0],
      })!
      p.room = undefined
      const q = w.join(p, () => {})
      const npc = w.people.get('runner')!
      Object.assign(p, npc.home)
      for (let n = 0; n < 2; n++) {
        w.command(q, { type: 'interact', id: npc.id })
        w.step(0.05)
        expect(npc.activity).toBe('Ведёт разговор')
        expect(npc.x).toBe(npc.home.x)
        w.close(q)
      }
      expect(w.frame(p).contacts[0].visits).toBe(2)
      w.step(0.05)
      expect(npc.x).not.toBe(npc.home.x)
      store.save([p], w.stock, w.bodies, w.snapshot())
      const restored = new World(store.stock(), store.bodies(), store.life())
      expect(restored.time).toBe(w.time)
      expect(restored.people.get(npc.id)?.day).toEqual(npc.day)
      expect(restored.frame(store.load(owner, p.id)!).contacts[0].visits).toBe(2)
    } finally {
      store.db.close()
    }
  })
  it('sends residents to cover while a guard fires', () => {
    const w = new World()
    const guard = w.people.get('guard')!,
      foe = w.people.get('raider')!,
      person = w.people.get('runner')!
    w.actors = [guard, person, foe]
    guard.x = guard.y = person.x = person.y = foe.y = 0
    foe.x = 45
    w.step(1)
    expect(guard.activity).toBe('Защищает пост')
    expect(person.activity).toBe('Ищет укрытие')
    expect(person.x).toBeLessThan(0)
    expect(foe.hp).toBeLessThan(foe.maxHp)
  })
  it('chooses clear segments around the station walls', () => {
    const from = { x: -260, y: -124 },
      to = { x: -55, y: -124 }
    expect(lineClear(from, to)).toBe(false)
    const path = pathTo(from, to)
    expect(path.length).toBeGreaterThan(1)
    expect(path.at(-1)).toEqual(to)
    path.forEach((v, i) => {
      expect(blocked(v)).toBe(false)
      expect(lineClear(path[i - 1] ?? from, v)).toBe(true)
    })
  })
})
