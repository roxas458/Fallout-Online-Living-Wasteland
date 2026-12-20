import Fastify, { type FastifyRequest, type FastifyReply } from 'fastify'
import cookie from '@fastify/cookie'
import limit from '@fastify/rate-limit'
import serve from '@fastify/static'
import { resolve } from 'node:path'
import { randomBytes } from 'node:crypto'
import { WebSocketServer, WebSocket } from 'ws'
import { Store, lifetime } from './store'
import { command, creation, credentials } from '../../../packages/network'
import { World, type Peer } from '../../../packages/engine'
import type { Message, Account } from '../../../packages/shared'
import { distance } from '../../../packages/shared'
import { blocked } from '../../../packages/world'

type Link = {
  peer: Peer
  session: string
  id: string
  count: number
  last: number
  lastSave?: number
  ws?: WebSocket
  out: Message[]
}
const deny = (reply: FastifyReply, error: string, status = 400) => reply.code(status).send({ error })
function sameSite(headers: FastifyRequest['headers']) {
  if (headers['sec-fetch-site'] === 'cross-site') return false
  if (!headers.origin) return true
  try {
    const url = new URL(headers.origin)
    return (
      url.host === headers.host ||
      url.origin === process.env.PUBLIC_ORIGIN ||
      (url.protocol === 'https:' && url.host === process.env.CODEX_PREVIEW_HOST)
    )
  } catch {
    return false
  }
}
export async function server(path: string, staticFiles = true) {
  const app = Fastify({
    bodyLimit: 8192,
    trustProxy: process.env.RENDER === 'true' ? (_address, hop) => hop === 0 : false,
  })
  const db = new Store(path)
  const world = new World(db.stock(), db.bodies(), db.life())
  const links = new Map<string, Link>()
  const wss = new WebSocketServer({ noServer: true, maxPayload: 4096 })
  const save = () =>
    db.save(
      Array.from(world.peers.values(), (q) => q.player),
      world.stock,
      world.bodies,
      world.snapshot(),
    )
  function drop(link: Link) {
    if (!links.has(link.id)) return
    save()
    links.delete(link.id)
    world.peers.delete(link.peer.player.id)
    link.ws?.close(4001, 'closed')
  }
  function disconnect(key: string) {
    for (const l of links.values()) if (l.session === key) drop(l)
    db.logout(key)
  }
  function join(session: string, id: string, ws?: WebSocket) {
    const owner = db.account(session)
    if (!owner) return
    const active = [...links.values()].find((l) => l.peer.player.id === id)
    if (active && !db.load(owner.id, id)) return
    if (active) drop(active)
    const player = db.load(owner.id, id)
    if (!player) return
    // Keep two arrivals visible even if both saved at the station gate.
    if ([...world.peers.values()].some((q) => distance(q.player, player) < 25)) {
      for (let i = 0; i < 32; i++) {
        const a = i * 2.4,
          r = 52 + Math.floor(i / 6) * 32
        const pos = {
          x: player.x + Math.round(r * Math.cos(a)),
          y: player.y + Math.round(r * Math.sin(a)),
        }
        if (
          !blocked(pos) &&
          Math.max(Math.abs(pos.x), Math.abs(pos.y)) < 16380 &&
          [...world.peers.values()].every((q) => distance(pos, q.player) > 42)
        ) {
          Object.assign(player, pos)
          break
        }
      }
    }
    const out: Message[] = []
    const peer = world.join(player, (msg) => {
      if (ws) {
        if (ws.readyState === WebSocket.OPEN && ws.bufferedAmount < 262144) ws.send(JSON.stringify(msg))
      } else {
        out.push(msg)
        if (out.length > 80) out.shift()
      }
    })
    const link = {
      id: randomBytes(16).toString('hex'),
      session,
      peer,
      out,
      last: world.time,
      count: 0,
      ws,
    }
    links.set(link.id, link)
    db.save([player], world.stock)
    peer.send({ kind: 'saved' })
    return link
  }
  function act(link: Link, raw: unknown) {
    if (!links.has(link.id) || ++link.count > 40) return
    const parsed = command.safeParse(raw)
    if (!parsed.success) return
    link.last = world.time
    const c = parsed.data
    if (c.type === 'save') {
      if (link.lastSave !== undefined && world.time - link.lastSave < 1) return
      link.lastSave = world.time
      save()
      link.peer.send({ kind: 'saved' })
      return
    }
    const kills = link.peer.player.kills
    world.command(link.peer, c)
    if (link.peer.player.kills !== kills) {
      save()
      return
    }
    if (['transfer', 'trade', 'answer', 'make', 'perk', 'use'].includes(c.type)) save()
  }
  await app.register(cookie)
  await app.register(limit, { global: false })
  app.addHook('onRequest', async (req, reply) => {
    if (req.url.startsWith('/api/')) {
      reply.header('Cache-Control', 'no-store')
      if (!sameSite(req.headers)) return deny(reply, 'Другой источник запроса.', 403)
    }
  })
  const account = (req: FastifyRequest) => db.account(req.cookies.lw)
  const info = (id?: string, login?: string | null): Account => ({
    login: login ?? null,
    profiles: id ? db.profiles(id) : [],
    online: links.size,
  })
  function issue(req: FastifyRequest, reply: FastifyReply, id: string) {
    if (req.cookies.lw) disconnect(req.cookies.lw)
    const session = db.session(id)
    reply.setCookie('lw', session, {
      path: '/',
      maxAge: lifetime,
      sameSite: 'lax',
      httpOnly: true,
      secure: req.protocol === 'https' || req.headers['x-forwarded-proto'] === 'https',
    })
    return session
  }
  app.get('/healthz', async () => ({ ok: true, version: '0.1.0' }))
  app.get('/api/me', async (req) => {
    const a = account(req)
    return info(a?.id, a?.login)
  })
  const authLimit = { config: { rateLimit: { max: 20, timeWindow: 60000 } } }
  for (const method of ['login', 'register']) {
    app.post('/api/' + method, authLimit, async (req, reply) => {
      const parse = credentials.safeParse(req.body)
      if (!parse.success) return deny(reply, 'Логин от 2 до 20 знаков, пароль от 8 до 100.')
      const a = account(req)
      const { login, password } = parse.data
      const id = await db.authenticate(
        login,
        password,
        method === 'register',
        a?.login === null ? a.id : undefined,
      )
      if (!id)
        return deny(
          reply,
          method === 'register' ? 'Это имя уже занято.' : 'Неверный логин или пароль.',
          401,
        )
      issue(req, reply, id)
      return info(id, login.toLowerCase())
    })
  }
  app.post('/api/logout', async (req, reply) => {
    if (req.cookies.lw) disconnect(req.cookies.lw)
    reply.clearCookie('lw', { path: '/' })
    return info()
  })
  app.post('/api/characters', authLimit, async (req, reply) => {
    const parse = creation.safeParse(req.body)
    if (!parse.success)
      return deny(reply, 'Проверьте имя и характеристики. Сумма S.P.E.C.I.A.L. должна быть 40.')
    const a = account(req),
      id = a?.id || db.guest()
    const p = db.create(id, parse.data)
    if (!p) return deny(reply, 'Позывной занят или заполнены все 8 мест.', 409)
    if (!a) issue(req, reply, id)
    return info(id, a?.login)
  })
  app.server.on('upgrade', (req, socket, head) => {
    if (!req.url?.startsWith('/play?')) return socket.destroy()
    const url = new URL(req.url, 'http://localhost')
    const key = app.parseCookie(req.headers.cookie || '').lw
    if (!key || url.pathname !== '/play' || !sameSite(req.headers) || !db.account(key)) {
      socket.destroy()
      return
    }
    wss.handleUpgrade(req, socket, head, (ws) => {
      const link = join(key, url.searchParams.get('id') || '', ws)
      if (!link) {
        ws.close(4003, 'unauthorized')
        return
      }
      ws.on('error', () => drop(link))
      ws.on('close', () => drop(link))
      ws.on('pong', () => (link.last = world.time))
      ws.on('message', (data) => {
        let raw: unknown
        try {
          raw = JSON.parse(data.toString())
        } catch {
          return
        }
        act(link, raw)
      })
      link.peer.send(world.frame(link.peer.player))
    })
  })
  // HTTP transport for proxy configurations without WebSocket upgrades.
  app.post<{ Body: { id?: string } }>('/api/connect', authLimit, async (req, reply) => {
    const l = typeof req.body?.id === 'string' && join(req.cookies.lw || '', req.body.id)
    return l ? { id: l.id } : deny(reply, 'Войдите заново.', 401)
  })
  app.post<{ Body: { link?: string; actions?: unknown[]; leave?: boolean } }>(
    '/api/poll',
    async (req, reply) => {
      const link = links.get(req.body?.link || '')
      if (!link || link.ws || link.session !== req.cookies.lw) return deny(reply, 'Сеанс завершён.', 401)
      if (req.body.leave) {
        drop(link)
        return {}
      }
      link.last = world.time
      if (Array.isArray(req.body.actions)) for (const c of req.body.actions.slice(0, 20)) act(link, c)
      return [...link.out.splice(0), world.frame(link.peer.player)]
    },
  )
  if (staticFiles) await app.register(serve, { root: resolve('dist') })
  let tick = 0
  const timer = setInterval(() => {
    world.step(0.05)
    tick++
    for (const l of links.values()) {
      if (tick % 20 === 0) l.count = 0
      if (world.time - l.last > (l.ws ? 45 : 12) || (tick % 600 === 0 && !db.account(l.session))) {
        drop(l)
        continue
      }
      if (l.ws && tick % 300 === 0) l.ws.ping()
      if (l.ws && tick % 2 === 0) l.peer.send(world.frame(l.peer.player))
    }
    if (tick % 400 === 0) {
      save()
      for (const l of links.values()) l.peer.send({ kind: 'saved' })
    }
  }, 50)
  app.addHook('onClose', async () => {
    clearInterval(timer)
    save()
    for (const l of links.values()) l.ws?.terminate()
    links.clear()
    wss.close()
    db.db.close()
  })
  return app
}
