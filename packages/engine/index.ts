import { resident, remember, type LifeState } from '../alife/routines'
import { roles } from '../content'
import { remains, transfer } from '../inventory/loot'
import { weapons } from '../content/gear'
import { type Bag, type Character, type Frame, type Message, type Point, distance } from '../shared'
import { advance, lineClear, cell, hazardous, key, MOVEMENT_SCALE, REACH, sites } from '../world'
import { marker, population, live, type Actor } from '../alife'
import { attack } from '../combat'
import { trade, newStock } from '../economy'
import { use } from '../inventory'
import { make } from '../crafting'
import { learn, vision, reward, log } from '../character'
import { survive } from '../survival'
import { talk, reply } from '../dialogues'
import type { Command } from '../network'

type Move = Extract<Command, { type: 'move' }>
export interface Peer {
  player: Character
  send: (message: Message) => void
  move?: Move
  until: number
  npc?: Actor
  node: string
  nextShot?: number
  lastChat: number
}
export class World {
  actors = population()
  peers = new Map<string, Peer>()
  time = 0
  people = new Map(this.actors.map((a) => [a.id, a]))
  constructor(
    public stock: Bag = newStock(),
    bodies: Actor[] = [remains({ x: -68, y: 71, name: 'Рейдер' }, 'first-body')],
    life?: LifeState,
  ) {
    this.actors.push(...bodies)
    if (life) {
      this.time = life.time
      for (const a of this.actors) if (life.actors[a.id]) Object.assign(a, life.actors[a.id])
    }
  }
  snapshot(): LifeState {
    const actors: LifeState['actors'] = {}
    for (const a of this.actors)
      if (a.speed) actors[a.id] = { x: a.x, y: a.y, hp: a.hp, cooldown: a.cooldown, day: a.day }
    return { time: this.time, actors }
  }
  get bodies() {
    return this.actors.filter((a) => a.role === 'corpse')
  }
  join(player: Character, send: Peer['send']): Peer {
    player.contacts ??= {}
    const peer = { player, send, until: 0, node: 'root', lastChat: -5 }
    this.peers.set(player.id, peer)
    return peer
  }
  close(peer: Peer) {
    peer.npc = undefined
    peer.node = 'root'
    peer.send({ kind: 'talk', dialog: null })
  }
  private trace(from: Point, to: Point, hit: boolean, hostile: boolean) {
    for (const peer of this.peers.values())
      if (distance(peer.player, from) < 900) {
        peer.send({
          kind: 'shot',
          from: { x: from.x, y: from.y },
          to: { x: to.x, y: to.y },
          hit,
          hostile,
        })
      }
  }
  private shoot(peer: Peer, a: Actor, zone: number, manual: boolean) {
    if ((peer.nextShot || 0) > this.time) return
    const p = peer.player
    const before = p.ammo,
      hp = a.hp
    const result = attack(p, a, zone, this.time, manual)
    peer.nextShot = this.time + (before === p.ammo ? 0.55 : Math.max(0.18, weapons[p.weapon].ap * 0.022))
    if (p.ammo < before) {
      p.angle = Math.atan2(a.y - p.y, a.x - p.x)
      this.trace(p, a, a.hp < hp, false)
      if (a.hp <= 0) {
        this.actors.push(remains(a, 'body-' + crypto.randomUUID()))
        for (const q of this.peers.values()) if (q.npc === a) this.close(q)
      }
    }
    peer.send({ kind: 'note', text: result })
  }
  command(peer: Peer, c: Command) {
    const { player: p, send } = peer
    const note = (text: string) => send({ kind: 'note', text })
    const dialog = () => peer.npc && talk(p, peer.npc, peer.node, this.stock)
    const show = () => send({ kind: 'talk', dialog: dialog() || null })
    const near = (a: Actor) =>
      a.hp > 0 &&
      distance(p, a) <= (a.role === 'enemy' ? weapons[p.weapon].range : REACH) &&
      !p.opened.includes(a.id)
    switch (c.type) {
      case 'move':
        if (!peer.npc) {
          peer.move = c
          peer.until = this.time + 0.45
        }
        return
      case 'fire': {
        if (peer.npc || (peer.nextShot || 0) > this.time) return
        const options = this.actors
          .filter((a) => a.role === 'enemy' && near(a) && (!c.id || a.id === c.id))
          .sort((a, b) => distance(a, p) - distance(b, p))
        const target = options.find((a) => lineClear(p, a)) || options[0]
        if (!target) {
          peer.nextShot = this.time + 0.45
          return note('Нет противника на дистанции выстрела.')
        }
        this.shoot(peer, target, 0, true)
        return
      }
      case 'chat':
        if (this.time - peer.lastChat < 0.8) return
        peer.lastChat = this.time
        for (const q of this.peers.values())
          if (distance(p, q.player) < 1000) q.send({ kind: 'chat', name: p.name, text: c.text })
        return
      case 'close':
        return this.close(peer)
      case 'perk':
        return note(learn(p, c.perk))
      case 'make':
        return note(make(p, c.recipe))
      case 'use':
        return note(use(p, c.item))
      case 'interact': {
        const a = this.actors.find((a) => a.id === c.id)
        if (!a || !near(a)) return note('Подойдите ближе.')
        peer.move = undefined
        if (peer.npc !== a) remember(a, p, this.time)
        peer.npc = a
        peer.node = 'root'
        show()
        return
      }
      case 'transfer': {
        const a = peer.npc
        if (!a?.loot || a.role !== 'corpse' || !near(a)) return
        const result = transfer(p, a.loot, c.item, c.take)
        if (result) note(result)
        for (const q of this.peers.values())
          if (q.npc === a) q.send({ kind: 'talk', dialog: talk(q.player, a, q.node, this.stock) })
        return
      }
      case 'trade':
        if (!peer.npc || !near(peer.npc) || !dialog()?.shop) return
        note(trade(p, this.stock, c.item, c.buy))
        for (const q of this.peers.values())
          if (q.npc?.role === 'trader' && q.node === 'shop')
            q.send({ kind: 'talk', dialog: talk(q.player, q.npc, q.node, this.stock) })
        return
      case 'answer': {
        const a = peer.npc
        if (!a || !near(a)) return this.close(peer)
        const option = dialog()?.options.find((o) => o.id === c.id)
        if (!option || option.locked) return
        if (c.id === 'bye') return this.close(peer)
        if (a.role === 'enemy') {
          this.shoot(peer, a, Number(c.id.at(-1)), false)
          if (a.hp > 0) show()
          return
        }
        const text = reply(p, a, c.id)
        if (text) {
          note(text)
          return this.close(peer)
        }
        peer.node = c.id
        show()
        return
      }
    }
  }
  step(dt: number) {
    const previous = this.time
    this.time += dt
    if (Math.floor(previous / 5) !== Math.floor(this.time / 5)) {
      const open = new Set(Array.from(this.peers.values(), (q) => q.npc))
      this.actors = this.actors.filter(
        (a) => !a.loot || open.has(a) || Object.values(a.loot.bag).some(Boolean),
      )
    }
    const players = Array.from(this.peers.values(), (q) => q.player)
    const fullSecond = Math.floor(this.time) !== Math.floor(previous)
    const busy = new Set(Array.from(this.peers.values(), (q) => q.npc))
    const enemies = new Map<string, Actor[]>()
    for (const a of this.actors)
      if (a.role === 'enemy' && a.hp > 0) {
        const bucket = key(cell(a.x), cell(a.y))
        if (!enemies.has(bucket)) enemies.set(bucket, [])
        enemies.get(bucket)!.push(a)
      }
    const report = (text: string) => {
      for (const q of this.peers.values()) {
        if (distance(q.player, sites[0]) < 800) q.send({ kind: 'note', text })
        if (q.npc?.role === 'trader' && q.node === 'shop')
          q.send({ kind: 'talk', dialog: talk(q.player, q.npc, q.node, this.stock) })
      }
    }
    for (const a of this.actors) {
      if (!a.speed) continue
      const online = players.some((p) => distance(a, p) < 1200)
      if (!online && !fullSecond) continue
      const elapsed = online ? dt : 1
      if (a.day) {
        const threats: Actor[] = []
        for (let i = cell(a.x - 190); i <= cell(a.x + 190); i++)
          for (let j = cell(a.y - 190); j <= cell(a.y + 190); j++) {
            const nearby = enemies.get(key(i, j))
            if (nearby) threats.push(...nearby)
          }
        resident(
          a,
          this.time,
          elapsed,
          this.stock,
          this.people,
          threats,
          busy.has(a),
          report,
          (guard, target) => {
            this.trace(guard, target, true, false)
            target.hp = Math.max(0, target.hp - 12)
            if (!target.hp) {
              target.cooldown = this.time + 75
              this.actors.push(remains(target, 'body-' + crypto.randomUUID()))
            }
          },
        )
      } else
        live(a, online ? players : [], this.time, elapsed, (from, to, hit) =>
          this.trace(from, to, hit, true),
        )
    }
    for (const peer of this.peers.values()) {
      const { player: p, send, npc: a } = peer
      if (a && (a.hp <= 0 || distance(a, p) > (a.role === 'enemy' ? weapons[p.weapon].range : REACH)))
        this.close(peer)
      const m = peer.move
      let sprint = false
      if (m && this.time <= peer.until && (m.x || m.y)) {
        sprint = m.sprint && p.ap >= 1
        p.angle = Math.atan2(m.y, m.x)
        const step = dt * MOVEMENT_SCALE * (sprint ? 225 : 140)
        const before = { x: p.x, y: p.y }
        advance(p, step * Math.cos(p.angle), step * Math.sin(p.angle))
        p.steps += distance(p, before)
      }
      const status = survive(p, dt, hazardous(p), sprint)
      if (status) {
        this.close(peer)
        send({ kind: 'note', text: status })
      }
      const sector = key(cell(p.x), cell(p.y))
      if (!p.explored.includes(sector)) p.explored.push(sector)
      for (const s of sites) {
        if (distance(p, s) < 188 && !p.visited.includes(s.id)) {
          p.visited.push(s.id)
          reward(p, 20, 0, 0)
          send({ kind: 'note', text: log(p, 'Открыто · ' + s.name + ' · +20 опыта') })
        }
      }
    }
  }
  frame(p: Character): Frame {
    const range = vision(p)
    const near = this.actors
      .filter((a) => a.hp > 0 && distance(p, a) < range && !p.opened.includes(a.id))
      .map(marker)
    for (const { player } of this.peers.values())
      if (p.id !== player.id && distance(p, player) < range) near.push(marker(player))
    const contacts = Object.entries(p.contacts).flatMap(([id, contact]) => {
      const a = this.people.get(id)
      if (!a?.day) return []
      return [
        {
          id,
          ...contact,
          x: Math.round(a.x),
          y: Math.round(a.y),
          activity: a.activity || 'На посту',
          role: a.role === 'player' ? 'Странник' : roles[a.role],
          events: a.day.events,
        },
      ]
    })
    return {
      kind: 'frame',
      contacts,
      me: p,
      near,
      online: this.peers.size,
      time: this.time,
      danger: hazardous(p),
    }
  }
}
