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
    expect(sites.length).toBe(231)
    for (const site of sites) expect(blocked(site), site.name).toBe(false)
    expect(blocked({ x: -153, y: -124 })).toBe(true)
  })
  it('normalizes diagonal input and expires lost key releases', () => {
    const { w, q, p } = setup()
    w.command(q, { type: 'move', x: 1, y: 1, sprint: false })
    for (let i = 0; i < 5; i++) w.step(0.05)
    expect(Math.hypot(p.x, p.y)).toBeCloseTo(35)
    for (let i = 0; i < 15; i++) w.step(0.05)
    expect(Math.hypot(p.x, p.y)).toBeLessThan(70)
  })
  it.each(['open', 'private'])('checks dialogue, distance and once-only reward for %s', (path) => {
    const { p, q, interact, answer } = setup()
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
  expect(Object.keys(weapons)).toHaveLength(24)
  expect(Object.keys(suits)).toHaveLength(18)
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
