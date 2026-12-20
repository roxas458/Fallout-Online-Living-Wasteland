import { describe, it, expect } from 'vitest'
import { World } from '../packages/engine'
import { createCharacter } from '../packages/character'
import { presets, colors, factions } from '../packages/content'
import { terrain, blocked, sites } from '../packages/world'
import { command, creation } from '../packages/network'
import type { Message } from '../packages/shared'
import { trade, newStock } from '../packages/economy'
import { make } from '../packages/crafting'
export const spec = {
  name: 'Молния',
  faction: factions[0],
  color: colors[0],
  special: presets.Разведчик,
}
function setup() {
  const w = new World(),
    p = createCharacter('1', spec),
    messages: Message[] = []
  p.room = undefined
  p.visited.push('home')
  const q = w.join(p, (m) => messages.push(m))
  return {
    p,
    w,
    q,
    messages,
    interact: (id: string) => w.command(q, { type: 'interact', id }),
    answer: (id: string) => w.command(q, { type: 'answer', id }),
  }
}
describe('Server rules', () => {
  it('validates stats, vectors and item IDs', () => {
    expect(creation.safeParse(spec).success).toBe(true)
    expect(creation.safeParse({ ...spec, special: [11, 5, 5, 5, 5, 5, 4] }).success).toBe(false)
    expect(command.safeParse({ type: 'move', x: 10, y: 0, sprint: false }).success).toBe(false)
    expect(command.safeParse({ type: 'use', item: 'admin' }).success).toBe(false)
  })
  it('keeps spawn and objectives accessible, generates stable chunks', () => {
    expect(terrain(15, 9)).toEqual(terrain(15, 9))
    expect(sites.length).toBe(258)
    for (const site of sites) expect(blocked(site), site.name).toBe(false)
    expect(blocked({ x: -153, y: -124 })).toBe(true)
  })
  it('normalizes diagonal input and expires lost key releases', () => {
    const { w, q, p } = setup()
    w.command(q, { type: 'move', x: 1, y: 1, sprint: false })
    for (let i = 0; i < 5; i++) w.step(0.05)
    expect(Math.hypot(p.x, p.y)).toBeCloseTo(21)
    for (let i = 0; i < 15; i++) w.step(0.05)
    expect(Math.hypot(p.x, p.y)).toBeLessThanOrEqual(38)
  })
  it('runs at 135 units per second and leaves the simulation clock unchanged', () => {
    const { w, q, p } = setup()
    w.command(q, { type: 'move', x: 1, y: 0, sprint: true })
    for (let i = 0; i < 5; i++) w.step(0.05)
    expect(w.time).toBeCloseTo(0.25)
    expect(p.x).toBeCloseTo(33.75)
    expect(p.ap).toBeLessThan(p.maxAp)
  })
  it('applies the same pace to residents and pursuing enemies', () => {
    const { w } = setup()
    const runner = w.people.get('runner')!
    const hound = w.people.get('hound')!
    Object.assign(hound, { x: 100, y: 0, home: { x: 100, y: 0 } })
    w.actors = [runner, hound]
    w.step(0.05)
    expect(Math.hypot(runner.x - runner.home.x, runner.y - runner.home.y)).toBeCloseTo(0.93)
    expect(hound.x).toBeCloseTo(98.35)
  })
  it.each(['open', 'private'])('checks dialogue, distance and once-only reward for %s', (path) => {
    const { p, q, interact, answer } = setup()
    p.tags = [3, 6, 8] // Intellect 5 without the Science specialty cannot decode the line.
    interact('relay')
    answer(path)
    expect(p.relay).toBe('new')
    interact('mira')
    answer('secret')
    expect(q.node).toBe('root')
    answer('accept')
    expect(p.relay).toBe('accepted')
    Object.assign(p, { x: 632, y: -232 })
    interact('relay')
    answer(path)
    Object.assign(p, { x: 0, y: 0 })
    interact('mira')
    answer('finish')
    const caps = p.caps
    interact('mira')
    answer('finish')
    expect(p.level).toBe(2)
    expect(p.caps).toBe(caps)
    expect(p.rep).toBe(path === 'open' ? 4 : -1)
  })
  it('does not duplicate cache contents or rewards', () => {
    const { interact, answer, p } = setup()
    interact('box')
    answer('loot')
    interact('box')
    answer('loot')
    expect(p.bag.water).toBe(4)
    expect(p.opened).toEqual(['box'])
  })
  it('balances merchant stock against purchases and prevents negative inventory', () => {
    const { p } = setup(),
      s = newStock(),
      total = p.bag.water + s.water
    for (let i = 0; i < 30; i++) trade(p, s, 'water', true)
    expect(p.bag.water + s.water).toBe(total)
    expect(p.caps).toBeGreaterThanOrEqual(0)
    for (let i = 0; i < 15; i++) trade(p, s, 'water', false)
    expect(p.bag.water).toBe(0)
    expect(s.water).toBe(total)
    const before = structuredClone(p)
    make(p, 0)
    expect(p).toEqual(before)
  })
  it('does not allow trading without a merchant or forged combat', () => {
    const { p, w, q, answer } = setup()
    w.command(q, { type: 'trade', item: 'water', buy: true })
    answer('hit0')
    expect(p.caps).toBe(65)
    expect(p.ammo).toBe(12)
  })
})

import { suits, weapons } from '../packages/content/gear'
import { use, condition, protection } from '../packages/inventory'
it('changes combat stats on equipment, applies wear and pays for repair', () => {
  const { w, q, p, interact, answer } = setup()
  const hound = w.actors.find((a) => a.id === 'hound')!
  expect(Object.keys(weapons)).toHaveLength(32)
  expect(Object.keys(suits)).toHaveLength(25)
  p.x = -380
  p.y = 36
  use(p, 'compact')
  const ap = p.ap
  interact('hound')
  answer('hit0')
  expect(p.ap).toBe(ap - weapons.compact.ap)
  expect(p.ammo).toBe(11)
  expect(condition(p, 'compact')).toBe(99)
  make(p, 3)
  expect(condition(p, 'compact')).toBe(100)
  expect(p.bag.scrap).toBe(2)
  expect(protection(p, 'defense')).toBeCloseTo(0.12)
  Object.assign(hound, { x: p.x - 12, y: p.y })
  w.step(0.05)
  expect(condition(p, 'jacket')).toBe(99)
  expect(p.hp).toBeCloseTo(p.maxHp - 8 * 0.88)
  use(p, 'jacket')
  expect(protection(p, 'defense')).toBe(0)
})
it('prevents trade duplication and spending more than available', () => {
  const { p } = setup(),
    s = newStock()
  trade(p, s, 'leather', true)
  const before = structuredClone(p)
  trade(p, s, 'leather', true)
  expect(p).toEqual(before)
  use(p, 'leather')
  trade(p, s, 'leather', false)
  expect(p.bag.leather).toBe(1)
  expect(protection(p, 'defense')).toBeCloseTo(0.25)
})

import { vi } from 'vitest'
import { lineClear } from '../packages/world'
it('synchronizes a firefight with a witness, respects cover and leaves one shared corpse', () => {
  const { p, q, w, messages } = setup()
  const seen: Message[] = []
  const other = createCharacter('other', { ...spec, name: 'Сосед' })
  other.room = undefined
  w.join(other, (m) => seen.push(m))
  const raider = w.actors.find((a) => a.id === 'raider')!
  Object.assign(raider, { x: 220, y: 0, home: { x: 220, y: 0 } })
  w.actors = [raider]
  const rng = vi.spyOn(Math, 'random').mockReturnValue(0)
  try {
    w.step(0.05)
    expect(seen.some((m) => m.kind === 'shot' && m.hostile)).toBe(true)
    expect(p.hp).toBeLessThan(p.maxHp)
    w.command(q, { type: 'fire', id: 'raider' })
    w.command(q, { type: 'fire', id: 'raider' })
    expect(p.ammo).toBe(11)
    expect(other.hp).toBe(other.maxHp)
    expect(messages.filter((m) => m.kind === 'shot' && !m.hostile)).toHaveLength(1)
    for (let i = 0; i < 6; i++) {
      for (let step = 0; step < 9; step++) w.step(0.05)
      w.command(q, { type: 'fire' })
    }
    expect(p.kills).toBe(1)
    expect(w.bodies).toHaveLength(1)
    expect(w.bodies[0].loot?.bag.hunting).toBe(1)
    expect(seen.filter((m) => m.kind === 'shot' && !m.hostile)).toHaveLength(7)
    expect(lineClear({ x: -153, y: -50 }, { x: -153, y: -215 })).toBe(false)
  } finally {
    rng.mockRestore()
  }
})
it('shares loot across players without item duplication or resetting wear', () => {
  const { w, q, p, interact } = setup()
  const other = createCharacter('2', { ...spec, name: 'Второй' })
  other.room = undefined
  const q2 = w.join(other, () => {})
  interact('first-body')
  w.command(q2, { type: 'interact', id: 'first-body' })
  const take = { type: 'transfer', item: 'leather', take: true } as const
  w.command(q, take)
  w.command(q2, take)
  expect(p.bag.leather + other.bag.leather).toBe(1)
  expect(p.wear.leather).toBe(57)
  w.command(q, { ...take, take: false })
  w.command(q2, take)
  expect(other.wear.leather).toBe(57)
  w.command(q2, { ...take, item: 'all' })
  w.command(q, { ...take, item: 'all' })
  expect(other.bag.hunting + p.bag.hunting).toBe(1)
  expect(other.bag.ammo + p.bag.ammo).toBe(11)
  w.command(q, { ...take, item: 'rifle', take: false })
  expect(p.bag.rifle).toBe(1)
})
it('refuses overweight transfers and remote access to remains', () => {
  const { q, p, w, interact } = setup()
  p.bag.scrap = 50
  interact('first-body')
  w.command(q, { type: 'transfer', item: 'hunting', take: true })
  expect(p.bag.hunting).toBe(0)
  p.bag.scrap = 0
  p.x = 2000
  w.command(q, { type: 'transfer', item: 'all', take: true })
  expect(p.bag.hunting).toBe(0)
  expect(w.bodies[0].loot?.bag.hunting).toBe(1)
})
it.each(['free', 'toll'])('completes both delivery missions and applies %s ending once', (path) => {
  const { q, p, interact, answer } = setup()
  p.relay = 'done'
  p.x = 103
  p.y = 110
  interact('doctor')
  answer('contract')
  interact('doctor')
  answer('deliver')
  expect(p.contract).toBe('done')
  p.x = -296
  p.y = 1156
  interact('ines')
  answer('filters')
  expect(p.gate).toBe('filters')
  interact('ines')
  answer('bypass')
  expect(p.gate).toBe('filters')
  answer(path)
  expect(p.gate).toBe(path)
  expect(p.bag.cloth).toBe(0)
  expect(p.rep).toBe(path === 'free' ? 8 : 0)
  const before = p.caps
  interact('ines')
  answer(path)
  expect(p.caps).toBe(before)
  expect(q.npc?.id).toBe('ines')
})
