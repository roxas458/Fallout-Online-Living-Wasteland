import { it, expect } from 'vitest'
import { WebSocket } from 'ws'
import { server } from '../apps/server/src/server'
import { presets, colors, factions } from '../packages/content'
import type { Frame, Message } from '../packages/shared'
import { Store } from '../apps/server/src/store'
const spec = { name: 'Заря', special: presets.Техник, color: colors[2], faction: factions[2] }
it('authenticates, isolates saves and persists world balances together', async () => {
  const db = new Store(':memory:')
  const owner = await db.authenticate('заря', 'longpassword', true)
  expect(owner).toBeTruthy()
  expect(await db.authenticate('ЗАРЯ', 'longpassword', false)).toBe(owner)
  expect(await db.authenticate('заря', 'wrongpass', false)).toBeNull()
  const p = db.create(owner!, spec)!,
    stock = db.stock()
  expect(db.load('different', p.id)).toBeUndefined()
  stock.food--
  p.bag.food++
  db.save([p], stock)
  expect(db.load(owner!, p.id)).toEqual(p)
  expect(db.stock()).toEqual(stock)
  db.db.close()
})
it('synchronizes two WebSockets, movement, chat and logout', async () => {
  const app = await server(':memory:', false)
  const address = await app.listen({ host: '127.0.0.1', port: 0 })
  const sockets: WebSocket[] = []
  async function connect(name: string) {
    const r = await app.inject({ method: 'POST', url: '/api/characters', payload: { ...spec, name } })
    const cookie = r.cookies[0].value,
      id = r.json().profiles[0].id
    const sock = new WebSocket(address.replace('http', 'ws') + '/play?id=' + id, {
      headers: { cookie: 'lw=' + cookie },
    })
    sockets.push(sock)
    const messages: Message[] = []
    sock.on('message', (buf) => messages.push(JSON.parse(buf.toString())))
    await new Promise<void>((ok, fail) => {
      sock.once('open', ok)
      sock.once('error', fail)
    })
    return {
      cookie,
      sock,
      id,
      messages,
      frame: () => messages.filter((m): m is Frame => m.kind === 'frame').at(-1),
    }
  }
  try {
    const a = await connect('Альфа'),
      b = await connect('Бета')
    a.sock.send(JSON.stringify({ type: 'move', x: 0, y: 1, sprint: false }))
    b.sock.send(JSON.stringify({ type: 'move', x: 1, y: 0, sprint: false }))
    b.sock.send(JSON.stringify({ type: 'chat', text: 'Земля!' }))
    await expect.poll(() => b.frame()?.near.find((o) => o.id === a.id)?.y).toBeGreaterThan(10)
    await expect.poll(() => a.frame()?.near.find((o) => o.id === b.id)?.x).toBeGreaterThan(62)
    expect(a.messages.some((m) => m.kind === 'chat' && m.text === 'Земля!')).toBe(true)
    const unauthorized = await app.inject({
      method: 'POST',
      url: '/api/connect',
      cookies: { lw: b.cookie },
      payload: { id: a.id },
    })
    expect(unauthorized.statusCode).toBe(401)
    await app.inject({ method: 'POST', url: '/api/logout', cookies: { lw: b.cookie } })
    await expect.poll(() => a.frame()?.online).toBe(1)
  } finally {
    for (const socket of sockets) socket.close()
    await app.close()
  }
})
it('supports HTTP synchronization without accepting cross-origin changes', async () => {
  const app = await server(':memory:', false)
  try {
    const bad = await app.inject({
      method: 'POST',
      url: '/api/characters',
      headers: { origin: 'https://invalid.example' },
      payload: spec,
    })
    expect(bad.statusCode).toBe(403)
    const r = await app.inject({ method: 'POST', url: '/api/characters', payload: spec })
    const cookies = { lw: r.cookies[0].value }
    const join = await app.inject({
      method: 'POST',
      url: '/api/connect',
      cookies,
      payload: { id: r.json().profiles[0].id },
    })
    const poll = await app.inject({
      method: 'POST',
      url: '/api/poll',
      cookies,
      payload: { link: join.json().id, actions: [{ type: 'use', item: 'water' }] },
    })
    expect(poll.json().at(-1).me.bag.water).toBe(2)
  } finally {
    await app.close()
  }
})
