import type { Command } from '../../../packages/network'
import type { Message } from '../../../packages/shared'
export async function api<T>(url: string, body?: unknown): Promise<T> {
  const response = await fetch(
    '/api/' + url,
    body === undefined
      ? {}
      : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) },
  )
  if (!response.ok) {
    const info = await response.json().catch(() => ({}))
    throw new Error(info.error || 'Нет ответа от сервера.')
  }
  return response.json()
}
export function connect(
  id: string,
  onMessage: (msg: Message) => void,
  status: (s: string) => void,
  end: () => void,
) {
  let closed = false,
    socket: WebSocket | undefined,
    link = '',
    queue: Command[] = [],
    next = 0,
    attempt = 0
  function dispatch(m: Message) {
    if (closed) return
    if (m.kind === 'frame') {
      attempt = 0
      status('')
    }
    onMessage(m)
  }
  function send(c: Command) {
    if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(c))
    else if (link && queue.length < 20) queue.push(c)
  }
  function again(fn: () => void) {
    if (closed) return
    if (++attempt > 6) {
      end()
      return
    }
    status('Восстанавливаем связь…')
    next = window.setTimeout(fn, Math.min(5000, attempt * 850))
  }
  function leave(key: string) {
    void fetch('/api/poll', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ link: key, leave: true }),
      keepalive: true,
    }).catch(() => {})
  }
  async function poll() {
    if (closed) return
    try {
      const messages = await api<Message[]>('poll', { link, actions: queue.splice(0) })
      messages.forEach(dispatch)
      if (!closed) next = window.setTimeout(poll, 85)
    } catch {
      link = ''
      again(http)
    }
  }
  async function http() {
    if (closed) return
    try {
      link = (await api<{ id: string }>('connect', { id })).id
      if (closed) leave(link)
      else void poll()
    } catch {
      again(http)
    }
  }
  function open() {
    if (closed) return
    const ws = new WebSocket(
      (location.protocol === 'https:' ? 'wss://' : 'ws://') +
        location.host +
        '/play?id=' +
        encodeURIComponent(id),
    )
    socket = ws
    let ready = false
    ws.onmessage = (e) => {
      ready = true
      dispatch(JSON.parse(e.data))
    }
    ws.onclose = (e) => {
      if (closed) return
      if (e.code === 4001 || e.code === 4003) {
        end()
        return
      }
      if (!ready) void http()
      else again(open)
    }
  }
  open()
  return {
    send,
    close() {
      closed = true
      clearTimeout(next)
      socket?.close()
      if (link) leave(link)
    },
  }
}
