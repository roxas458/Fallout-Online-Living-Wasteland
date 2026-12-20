import { it, expect, describe } from 'vitest'
import { World } from '../packages/engine'
import { createCharacter } from '../packages/character'
import { colors, presets, factions } from '../packages/content'
import { creation } from '../packages/network'
import { jobs, factionByNpc } from '../packages/quests/valley'
import { archiveText } from '../packages/quests/records'
import { objective } from '../packages/quests'
import { blocked, cities, sites, REACH } from '../packages/world'
import { pathTo } from '../packages/world/navigation'
import { rooms, roomById } from '../packages/world/interiors'
import { distance, type Message } from '../packages/shared'
import { survive } from '../packages/survival'
import { barter, newStock, quote } from '../packages/economy'
import { encounter } from '../packages/alife/roads'
import { incursions } from '../packages/alife/raids'

const spec = { name: 'Механик', color: colors[0], faction: factions[0], special: presets.Разведчик }
function setup(tags = [3, 5, 8], origin = 0) {
  const w = new World()
  const p = createCharacter('p', { ...spec, origin, tags })
  const messages: Message[] = []
  const q = w.join(p, (m) => messages.push(m))
  const answer = (id: string) => w.command(q, { type: 'answer', id })
  const at = (id: string, ...answers: string[]) => {
    const a = w.people.get(id)!
    expect(a, id).toBeDefined()
    expect(a.room, id).toBe(p.room)
    p.x = a.x
    p.y = a.y
    w.command(q, { type: 'interact', id })
    expect(q.npc?.id).toBe(id)
    answers.forEach(answer)
  }
  return { w, p, q, answer, at, messages }
}
describe('Valley of the Rio Grande', () => {
  it('requires three different specialties, a known origin and a valid appearance', () => {
    for (const bad of [
      { tags: [3, 3, 3] },
      { tags: [0, 1] },
      { tags: [0, 1, 13] },
      { portrait: 6 },
      { origin: 3 },
    ])
      expect(creation.safeParse({ ...spec, ...bad }).success).toBe(false)
    expect(creation.safeParse({ ...spec, portrait: 5, tags: [0, 1, 2], survival: true }).success).toBe(
      true,
    )
    const { p, at, answer, q } = setup([0, 2, 7], 1)
    expect(p.bag.med).toBe(4)
    at('warden', 'broadcast', 'seal')
    expect(p.room).toBe('vault')
    answer('force')
    expect(p.decision).toBe('force')
    expect(p.bag.ammo).toBe(6)
    expect(q.npc).toBeUndefined()
  })
  it('grants the Science option separately from high intelligence', () => {
    const { q, at } = setup()
    at('warden', 'broadcast')
    at('mira', 'secret')
    expect(q.node).toBe('secret')
  })
  it('prevents remote gifts, trades, dialogue and combat between rooms and separates arrivals', () => {
    const { w, p, q, at } = setup()
    const friend = createCharacter('q', { ...spec, name: 'Караван' })
    const peer = w.join(friend, () => {})
    const aid = { type: 'aid', id: friend.id, item: 'med' } as const
    at('warden', 'seal')
    expect(p.rep).toBe(2)
    expect(w.frame(friend).near.some((n) => n.id === p.id)).toBe(false)
    w.command(q, aid)
    w.command(peer, { type: 'interact', id: 'seller' })
    w.command(peer, { type: 'fire' })
    expect(peer.npc).toBeUndefined()
    expect(friend.ammo).toBe(12)
    expect(p.bag.med).toBe(2)
    w.command(peer, { type: 'interact', id: 'warden' })
    w.command(peer, { type: 'answer', id: 'broadcast' })
    expect(distance(friend, p)).toBeGreaterThan(40)
    expect(distance(friend, p)).toBeLessThan(REACH)
    w.command(q, aid)
    expect([p.bag.med, friend.bag.med]).toEqual([1, 3])
    at('door:home', 'enter')
    w.command(q, aid)
    expect(p.bag.med).toBe(1)
    at('term:home', 'read')
    at('term:home', 'read')
    expect(p.xp).toBe(30)
    at('exit:home', 'leave')
    expect(p.room).toBeUndefined()
    expect(distance(roomById.get('home')!, p)).toBeLessThan(REACH)
  })
  it('allows exactly one reward from every listed giver, including the five cities', () => {
    const { at, p, answer, q } = setup()
    at('warden', 'broadcast')
    expect(jobs).toHaveLength(18)
    for (const job of jobs) {
      const caps = p.caps
      at(job.giver, 'job', 'takejob')
      expect(p.tracked, job.giver).toBe(job.id)
      if (job.need) p.bag[job.need] = job.amount || 1
      else if (job.target === 'kills') p.kills += job.amount || 1
      else {
        at('door:' + job.target, 'enter')
        at('term:' + job.target, 'read')
        at('exit:' + job.target, 'leave')
      }
      at(job.giver, 'job', 'finishjob')
      expect(q.npc, job.id).toBeUndefined()
      expect(p.jobs[job.id]).toBe(-1)
      at(job.giver, 'job')
      answer('finishjob')
      expect(p.caps).toBe(caps + 60)
      expect(p.tracked).toBeUndefined()
    }
  })
  it('remembers a specialist decision and replaces the normal record and outcome', () => {
    const { at, p, answer } = setup([3, 5, 12])
    at('warden', 'broadcast')
    at('door:abq4', 'enter')
    at('term:abq4', 'revise')
    expect(archiveText('abq4', p)).toContain('Погашено')
    at('term:abq4', 'read')
    answer('revise')
    expect(p.xp).toBe(60)
    expect(p.rep).toBe(2)
  })
  it('supports all six affiliations and travelling to each new city for the right fare', () => {
    const { p, at } = setup()
    at('warden', 'broadcast')
    for (const [giver, name] of Object.entries(factionByNpc)) {
      at(giver, 'faction', 'join')
      expect(p.allegiance, giver).toBe(name)
    }
    const balance = p.caps
    at('seller', 'coach', 'ridebelen')
    expect(distance(cities[1], p)).toBe(0)
    expect(p.caps).toBe(balance - 12)
    at('alma', 'faction', 'join')
    for (const city of cities) {
      at('seller', 'coach', 'ride' + city.id)
      expect(distance(city, p)).toBe(0)
    }
    expect(p.caps).toBe(balance - 12)
  })
  it.each(['share', 'hide', 'alliance'])('requires the complete story before ending %s', (ending) => {
    const { p, at, answer } = setup()
    at('warden', 'broadcast')
    at('door:belen', 'enter')
    at('term:belen', 'read')
    at('term:belen', ending)
    expect(p.ending).toBeUndefined()
    at('exit:belen', 'leave')
    at('mira', 'accept')
    at('relay', 'open')
    at('mira', 'finish')
    at('doctor', 'contract')
    at('doctor', 'deliver')
    at('ines', 'filters')
    at('ines', 'free')
    expect(p.gate).toBe('free')
    at('door:abq23', 'enter')
    at('term:abq23', 'read')
    at('exit:abq23', 'leave')
    at('door:belen', 'enter')
    expect(objective(p).text).toContain('реестра')
    at('term:belen', 'alliance')
    expect(p.ending).toBeUndefined()
    at('exit:belen', 'leave')
    at('guard', 'faction', 'join')
    at('door:belen', 'enter')
    const balance = p.caps
    at('term:belen', ending)
    expect(p.ending).toBe(ending)
    at('term:belen', ending)
    answer('hide')
    expect(p.caps).toBe(balance + 150)
  })
  it('keeps settlements apart and all doors accessible, with named residents and grouped enemies', () => {
    const { w } = setup()
    const towns = sites.filter((s) => s.kind === 'town' || s.kind === 'camp')
    for (const a of towns)
      for (const b of towns) if (a !== b) expect(distance(a, b)).toBeGreaterThanOrEqual(2650)
    expect(rooms.filter(blocked)).toHaveLength(0)
    for (const site of sites) expect(pathTo(site, roomById.get(site.id)!), site.id).not.toHaveLength(0)
    const people = w.actors.filter((a) => a.day)
    expect(new Set(people.map((a) => a.name)).size).toBe(people.length)
    const packs = new Map<string, number>()
    for (const a of w.actors.filter((a) => a.role === 'enemy')) {
      expect(a.squad).toBeTruthy()
      expect(a.hp).toBeGreaterThanOrEqual(120)
      packs.set(a.squad!, 1 + (packs.get(a.squad!) || 0))
    }
    expect(Math.min(...packs.values())).toBeGreaterThanOrEqual(2)
  })
  it('rotates road encounters between travellers and armed groups, raids activate defenders', () => {
    const { w, p, at } = setup()
    at('warden', 'broadcast')
    const friendly = encounter(p, 1, () => 0.1)
    expect(friendly[0].role).toBe('medic')
    const pack = encounter(p, 2, () => 0.95)
    expect(pack).toHaveLength(3)
    expect(pack.every((a) => a.role === 'enemy' && !blocked(a))).toBe(true)
    w.time = 150
    expect(incursions(w.actors, w.time, [p], () => {})).toContain('Перегон')
    const attackers = w.actors.filter((a) => a.id.startsWith('ambush:'))
    expect(attackers.length).toBe(4)
    const guard = w.people.get('guard')!
    const foe = attackers[0]
    foe.x = guard.x + 12
    foe.y = guard.y
    w.step(0.05)
    expect(guard.activity).toBe('Защищает пост')
    expect(foe.hp).toBeLessThan(foe.maxHp)
    expect(guard.hp).toBeLessThan(guard.maxHp)
  })
  it('settles mixed baskets atomically and refuses stale totals and duplicate items', () => {
    const p = createCharacter('p', spec),
      stock = newStock()
    const buy = { item: 'roll', qty: 2 } as const
    const lines = [buy, { item: 'water', qty: -1 } as const]
    const before = structuredClone(stock)
    const { total } = quote(p, stock, lines)
    barter(p, stock, lines, total + 1)
    barter(p, stock, [buy, buy], total)
    expect(stock).toEqual(before)
    expect(p.caps).toBe(65)
    barter(p, stock, lines, total)
    expect([p.bag.roll, p.bag.water, p.caps]).toEqual([4, 2, 65 - total])
    expect([stock.roll, stock.water]).toEqual([before.roll - 2, before.water + 1])
  })
  it('increases thirst and radiation in survival and applies a larger rescue cost', () => {
    const p = createCharacter('p', { ...spec, survival: true }),
      normal = createCharacter('n', spec)
    for (const a of [p, normal]) survive(a, 10, true, false)
    expect(p.rad).toBeGreaterThan(normal.rad)
    expect(p.thirst - 14).toBeCloseTo((normal.thirst - 14) * 5)
    p.hp = 0
    survive(p, 1, false, false)
    expect(p.caps).toBe(35)
    expect(p.room).toBe('vault')
  })
})
