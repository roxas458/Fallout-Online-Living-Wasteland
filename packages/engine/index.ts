import { weapons } from '../content/gear'
import { type Bag, type Character, type Frame, type Message, distance } from '../shared'
import { advance, cell, hazardous, key, REACH, sites } from '../world'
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
  lastChat: number
}
export class World {
  actors = population()
  peers = new Map<string, Peer>()
  time = 0
  constructor(public stock: Bag = newStock()) {}
  join(player: Character, send: Peer['send']): Peer {
    const peer = { player, send, until: 0, node: 'root', lastChat: -5 }
    this.peers.set(player.id, peer)
    return peer
  }
  close(peer: Peer) {
    peer.npc = undefined
    peer.node = 'root'
    peer.send({ kind: 'talk', dialog: null })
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
        peer.npc = a
        peer.node = 'root'
        show()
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
          note(attack(p, a, Number(c.id.at(-1)), this.time))
          if (a.hp <= 0) return this.close(peer)
          return show()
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
    this.time += dt
    const players = Array.from(this.peers.values(), (q) => q.player)
    for (const a of this.actors) {
      if (a.speed && (!players.length || !players.some((p) => distance(a.home, p) < 1800))) {
        if (Math.floor(this.time) === Math.floor(this.time - dt)) continue
        live(a, [], this.time, 1)
      } else live(a, players, this.time, dt)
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
        const step = dt * (sprint ? 225 : 140)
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
    return { kind: 'frame', me: p, near, online: this.peers.size, time: this.time, danger: hazardous(p) }
  }
}
