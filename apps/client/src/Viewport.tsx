import { useEffect, useRef } from 'react'
import { Application, Sprite, Texture } from 'pixi.js'
import { groundImages, paintChunk } from '../../../packages/map'
import { cell, CHUNK, LIMIT, key, sites } from '../../../packages/world'
import {
  clamp,
  distance,
  type Shot,
  type Frame,
  type Marker,
  type Point,
} from '../../../packages/shared'
import { roomById } from '../../../packages/world/interiors'
import { vision } from '../../../packages/character'

interface Controls {
  shots: (Shot & { at: number })[]
  frozen: boolean
  frame: Frame
  zoom: number
  aim: string
  target: Point | null
  pin: Point | null
  click: (map: Point, actor?: Marker) => void
  scale: (n: number) => void
}
const glyph = {
  corpse: '†',
  door: '⇥',
  terminal: '≡',
  guide: '!',
  trader: '₵',
  medic: '+',
  guard: '◆',
  enemy: '×',
  relay: '≋',
  stash: '▣',
  settler: '•',
  player: '',
}
function label(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  size: number,
) {
  ctx.font = '600 ' + size + 'px "Roboto Condensed"'
  ctx.lineWidth = 3.5
  ctx.strokeStyle = '#0c100dd9'
  ctx.fillStyle = color
  ctx.strokeText(text, x, y)
  ctx.fillText(text, x, y)
}
function ring(ctx: CanvasRenderingContext2D, r: number, color: string, fill = false, line = 1.5) {
  ctx.beginPath()
  ctx.arc(0, 0, r, 0, Math.PI * 2)
  if (fill) {
    ctx.fillStyle = color
    ctx.fill()
  } else {
    ctx.strokeStyle = color
    ctx.lineWidth = line
    ctx.stroke()
  }
}
function dot(
  ctx: CanvasRenderingContext2D,
  m: Marker,
  x: number,
  y: number,
  self: boolean,
  focus: boolean,
  z: number,
) {
  const isPlayer = m.role === 'player',
    bright = m.color
  ctx.save()
  ctx.translate(Math.round(x), Math.round(y))
  if (self || focus) {
    ctx.strokeStyle = bright
    ctx.lineWidth = 2
    for (let i = 0; i < 4; i++) {
      ctx.beginPath()
      ctx.moveTo(12, 19)
      ctx.lineTo(19, 19)
      ctx.lineTo(19, 12)
      ctx.stroke()
      ctx.rotate(Math.PI / 2)
    }
  }
  ctx.shadowColor = '#000d'
  ctx.shadowBlur = 6
  ring(ctx, 12, '#07100eee', true)
  ctx.shadowBlur = 0
  if (isPlayer) {
    ctx.save()
    ctx.rotate(m.angle)
    ctx.fillStyle = bright
    ctx.beginPath()
    ctx.moveTo(13, -5)
    ctx.lineTo(22, 0)
    ctx.lineTo(13, 5)
    ctx.fill()
    ctx.restore()
    ring(ctx, 10, bright)
    ring(ctx, 6.6, bright, true)
  } else {
    ring(ctx, 10, bright, false, 2)
    ctx.fillStyle = bright
    ctx.font = '600 17px "Roboto Condensed"'
    ctx.fillText(glyph[m.role], 0, 6)
  }
  if (isPlayer || focus || z > 0.92) {
    const direction = self ? 1 : -1
    const base = self ? 37 : -19
    label(
      ctx,
      m.role === 'corpse' ? m.name + ' †' : m.name,
      0,
      base,
      focus ? bright : '#f8efd2',
      self ? 16 : 14,
    )
    if (isPlayer) label(ctx, m.faction, 0, base + direction * 15, bright, 12)
    if (m.hp < m.maxHp || isPlayer) {
      const hy = self ? 60 : !isPlayer ? 18 : -53
      ctx.fillStyle = '#161916'
      ctx.fillRect(-18, hy, 36, 4)
      ctx.fillStyle = bright
      ctx.fillRect(-17, hy + 1, (34 * m.hp) / m.maxHp, 2)
    }
  }
  ctx.restore()
}
export default function Viewport(props: Controls) {
  const root = useRef<HTMLDivElement>(null)
  const latest = useRef(props)
  latest.current = props
  useEffect(() => {
    const node = root.current!
    const hud = document.createElement('canvas')
    const overlay = hud.getContext('2d')!
    const app = new Application()
    let alive = true,
      raf = 0,
      ready = false,
      w = 0,
      h = 0
    let camera: Point = { x: props.frame.me.x, y: props.frame.me.y },
      zoom = props.zoom
    const actors = new Map<string, Point>()
    const tiles = new Map<string, { sprite: Sprite; a: number; b: number }>()
    const pos = (p: Point) => ({
      x: w / 2 + (p.x - camera.x) * zoom,
      y: h / 2 + (p.y - camera.y) * zoom,
    })
    const world = (x: number, y: number) => ({
      x: camera.x + (x - w / 2) / zoom,
      y: camera.y + (y - h / 2) / zoom,
    })
    function click(e: PointerEvent) {
      const p = world(e.clientX, e.clientY)
      const list = latest.current.frame.near
        .filter((m) => distance(p, m) * zoom < 26)
        .sort((a, b) => distance(a, p) - distance(b, p))
      latest.current.click(p, list[0])
    }
    function scroll(e: WheelEvent) {
      e.preventDefault()
      latest.current.scale(e.deltaY > 0 ? -0.14 : 0.14)
    }
    async function run() {
      const textures = await groundImages()
      if (!alive) return
      const hasGL = !!document.createElement('canvas').getContext('webgl2')
      await app.init({
        preference: hasGL ? 'webgl' : 'canvas',
        resolution: 1,
        antialias: false,
        background: 0x1d1b14,
        autoStart: false,
      })
      if (!alive) {
        app.destroy(true, { children: true, texture: true, textureSource: true })
        return
      }
      ready = true
      node.append(app.canvas, hud)
      node.dataset.render = app.renderer.name
      hud.addEventListener('pointerdown', click)
      hud.addEventListener('wheel', scroll, { passive: false })
      const density = Math.min(2, window.devicePixelRatio || 1)
      let last = 0,
        previous = ''
      function render(t: number) {
        if (!alive) return
        if (latest.current.frozen && previous) {
          raf = requestAnimationFrame(render)
          return
        }
        const dt = clamp(t - last, 1, 80)
        last = t
        if (w !== node.clientWidth || h !== node.clientHeight) {
          w = node.clientWidth
          h = node.clientHeight
          app.renderer.resize(w, h)
          hud.width = w * density
          hud.height = h * density
          overlay.scale(density, density)
        }
        const { frame: f, aim, target, pin } = latest.current,
          p = f.me
        const k = 1 - Math.exp(-dt / 70)
        zoom += (latest.current.zoom - zoom) * k
        const jump = distance(p, camera) > 500
        const room = roomById.get(p.room || '')
        camera.x += (p.x - camera.x) * (jump ? 1 : k)
        camera.y += (p.y - camera.y) * (jump ? 1 : k)
        if (room) {
          zoom = Math.min(latest.current.zoom, Math.max(0.69, Math.min(w / 680, h / 450) * 0.8))
          camera.x = clamp(p.x, -Math.max(0, 384 - w / (2 * zoom)), Math.max(0, 384 - w / (2 * zoom)))
          camera.y = clamp(p.y, -Math.max(0, 256 - h / (2 * zoom)), Math.max(0, 256 - h / (2 * zoom)))
        }
        const next = [w, h, zoom.toFixed(5), camera.x.toFixed(2), camera.y.toFixed(2)].join()
        if (!room && next !== previous) {
          previous = next
          const tl = world(0, 0),
            br = world(w, h)
          const x0 = cell(tl.x),
            x1 = cell(br.x),
            y0 = cell(tl.y),
            y1 = cell(br.y)
          for (const [id, tile] of tiles) {
            if (tile.a < x0 - 1 || tile.a > x1 + 1 || tile.b < y0 - 1 || tile.b > y1 + 1) {
              tile.sprite.destroy({ texture: true, textureSource: true })
              tiles.delete(id)
            }
          }
          for (let a = x0; a <= x1; a++)
            for (let b = y0; b <= y1; b++) {
              const id = key(a, b)
              if (
                tiles.has(id) ||
                a * CHUNK < -LIMIT ||
                b * CHUNK < -LIMIT ||
                a * CHUNK >= LIMIT ||
                b * CHUNK >= LIMIT
              )
                continue
              const sprite = new Sprite(Texture.from(paintChunk(a, b, textures)))
              sprite.position.set(a * CHUNK, b * CHUNK)
              sprite.width = sprite.height = CHUNK + 0.55
              tiles.set(id, { sprite, a, b })
              app.stage.addChild(sprite)
            }
          app.stage.position.set(w / 2 - camera.x * zoom, h / 2 - camera.y * zoom)
          app.stage.scale.set(zoom)
          app.render()
        }
        const c = overlay
        c.clearRect(0, 0, w, h)
        c.textAlign = 'center'
        c.lineJoin = 'round'
        if (room) {
          c.fillStyle = '#071011'
          c.fillRect(0, 0, w, h)
          const corner = pos({ x: -384, y: -256 })
          const sw = textures.rooms.width / 2,
            sh = textures.rooms.height / 2
          c.save()
          c.shadowBlur = 80
          c.shadowColor = '#31584e'
          c.drawImage(
            textures.rooms,
            (room.skin % 2) * sw + 1,
            Math.floor(room.skin / 2) * sh + 1,
            sw - 2,
            sh - 2,
            corner.x,
            corner.y,
            768 * zoom,
            512 * zoom,
          )
          c.restore()
        }
        const reach = vision(p) * zoom
        const fog = c.createRadialGradient(w / 2, h / 2, reach * 0.48, w / 2, h / 2, reach * 1.14)
        fog.addColorStop(0, '#090d0500')
        fog.addColorStop(0.64, '#11140850')
        fog.addColorStop(1, '#10150be6')
        c.fillStyle = fog
        c.fillRect(0, 0, w, h)
        if (!room)
          for (const s of sites) {
            if (!p.visited.includes(s.id) && distance(p, s) > vision(p) * 0.7) continue
            const v = pos(s)
            if (v.x < -100 || v.x > w + 100 || v.y < -100 || v.y > h + 300) continue
            label(c, s.name.toLocaleUpperCase(), v.x, v.y - 156 * zoom, '#f1e4b7c9', 15)
          }
        if (pin) {
          const v = pos(pin)
          c.save()
          c.translate(clamp(v.x, 26, w - 26), clamp(v.y - 56, 45, h - 90))
          c.rotate(Math.PI / 4)
          c.fillStyle = '#ffcd62'
          c.fillRect(-5, -5, 10, 10)
          c.strokeStyle = '#ffcd62'
          c.lineWidth = 1
          c.strokeRect(-8, -8, 16, 16)
          c.restore()
        }
        if (target) {
          const v = pos(target)
          c.save()
          c.translate(v.x, v.y)
          ring(c, 11, '#ccff95')
          ring(c, 3, '#ccff95', true)
          c.restore()
        }
        for (const shot of latest.current.shots) {
          const age = t - shot.at
          if (age < 0 || age > 270) continue
          const a = pos(shot.from),
            b = pos(shot.to)
          c.save()
          c.globalAlpha = 1 - age / 270
          c.strokeStyle = shot.hostile ? '#ff7450' : '#fff389'
          c.shadowColor = c.strokeStyle
          c.shadowBlur = 10
          c.lineWidth = 2.3
          c.beginPath()
          c.moveTo(a.x, a.y)
          c.lineTo(b.x + (shot.hit ? 0 : 26), b.y + (shot.hit ? 0 : -22))
          c.stroke()
          c.translate(b.x, b.y)
          if (shot.hit) ring(c, 14 + age * 0.07, c.strokeStyle, false, 2)
          c.restore()
        }
        const visible = new Set<string>()
        for (const m of [...f.near, p]) {
          visible.add(m.id)
          const pt = actors.get(m.id) || { x: m.x, y: m.y }
          const speed = distance(pt, m) > 450 ? 1 : k
          pt.x += (m.x - pt.x) * speed
          pt.y += (m.y - pt.y) * speed
          actors.set(m.id, pt)
          const v = pos(pt)
          dot(c, m, v.x, v.y, m.id === p.id, m.id === aim, zoom)
        }
        for (const id of actors.keys()) if (!visible.has(id)) actors.delete(id)
        raf = requestAnimationFrame(render)
      }
      render(performance.now())
    }
    void run().catch((e) => {
      console.error(e)
      if (alive) node.textContent = 'Не удалось загрузить карту. Обновите страницу.'
    })
    return () => {
      alive = false
      cancelAnimationFrame(raf)
      if (ready) app.destroy(true, { children: true, texture: true, textureSource: true })
      hud.remove()
    }
  }, [])
  return <div ref={root} className="viewport" aria-label="Карта Пустоши" />
}
