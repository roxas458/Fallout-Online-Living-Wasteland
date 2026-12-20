import { valley, courtyard, landmark } from './biomes'
import { rail, crossing, lights } from './landmarks'
import { CHUNK, terrain, roads, sites, seed } from '../world'
import type { Point } from '../shared'

export type GroundImages = { ground: HTMLImageElement; props: HTMLImageElement; rooms: HTMLImageElement }
export async function groundImages(): Promise<GroundImages> {
  async function resource(url: string) {
    const image = new Image()
    image.src = url
    await image.decode()
    return image
  }
  const [ground, props, rooms] = await Promise.all([
    resource('/desert.webp'),
    resource('/props.webp'),
    resource('/rooms.webp'),
  ])
  return { ground, props, rooms }
}
function road(ctx: CanvasRenderingContext2D, p: Point, q: Point) {
  ctx.save()
  ctx.translate(p.x, p.y)
  ctx.rotate(Math.atan2(q.y - p.y, q.x - p.x))
  const length = Math.hypot(p.x - q.x, p.y - q.y)
  ctx.lineCap = 'round'
  function stripe(color: string, w: number, y = 0, dash: number[] = []) {
    ctx.strokeStyle = color
    ctx.lineWidth = w
    ctx.setLineDash(dash)
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(length, y)
    ctx.stroke()
  }
  stripe('#dec09530', 98)
  stripe('#c1976f44', 79)
  stripe('#473c3373', 64)
  stripe('#282827a6', 59)
  stripe('#817a6935', 50)
  stripe('#bdae8f40', 1.8, 25)
  stripe('#bdae8f40', 1.8, -25)
  ctx.lineCap = 'butt'
  stripe('#f1c77588', 2, 0, [13, 15])
  stripe('#251e1840', 3, -17)
  stripe('#251e1840', 3, 17)
  const random = seed(p.x, q.y)
  for (let i = 0; i < length / 2; i++) {
    ctx.fillStyle = i % 2 ? '#e7c89b2a' : '#100f1044'
    ctx.fillRect(random() * length, random() * 68 - 34, random() * 6, random() * 2)
  }
  for (let i = 0; i < length / 47; i++) {
    const x = random() * length,
      y = random() * 50 - 25
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x - 3, y + 6)
    ctx.lineTo(x + 7, y + 7)
    ctx.lineTo(x + 12, y + 15)
    ctx.strokeStyle = '#19191375'
    ctx.lineWidth = 1
    ctx.stroke()
  }
  ctx.restore()
}
// The same immutable chunk content drives collision checks and the texture cache.
export function paintChunk(a: number, b: number, { ground, props }: GroundImages) {
  const canvas = document.createElement('canvas'),
    s = CHUNK
  canvas.width = canvas.height = s
  const ctx = canvas.getContext('2d')!
  ctx.save()
  const ax = Math.abs(a % 2),
    by = Math.abs(b % 2)
  ctx.translate(ax * s, by * s)
  ctx.scale(ax ? -1 : 1, by ? -1 : 1)
  ctx.drawImage(ground, 0, 0, s, s)
  ctx.restore()
  const x = a * s,
    y = b * s
  ctx.translate(-x, -y)
  valley(ctx, x, y)
  rail(ctx, x, y)
  for (const [p, q] of roads) {
    if (
      Math.max(p.x, q.x) < x - 70 ||
      Math.min(p.x, q.x) > x + s + 70 ||
      Math.max(p.y, q.y) < y - 70 ||
      Math.min(p.y, q.y) > y + s + 70
    )
      continue
    road(ctx, p, q)
  }
  crossing(ctx, x, y)
  for (const site of sites) {
    if (
      site.kind === 'town' &&
      Math.abs(site.x - x - s / 2) < s * 1.6 &&
      Math.abs(site.y - y - s / 2) < s * 1.6
    )
      landmark(ctx, site.id, site.x, site.y)
    if (Math.abs(site.x - x - s / 2) > s || Math.abs(site.y - y - s / 2) > s) continue
    courtyard(ctx, site.x, site.y, site.kind)
    const rad = site.kind === 'rad'
    const g = ctx.createRadialGradient(site.x, site.y, 24, site.x, site.y, rad ? 205 : 140)
    g.addColorStop(0, rad ? '#b4d22078' : '#cab38a47')
    g.addColorStop(1, '#61503400')
    ctx.fillStyle = g
    ctx.fillRect(site.x - 210, site.y - 210, 420, 420)
    if (site.kind === 'town') lights(ctx, site.x, site.y)
    if (rad) {
      ctx.strokeStyle = '#d5da5890'
      ctx.lineWidth = 2
      ctx.setLineDash([6, 9])
      ctx.beginPath()
      ctx.arc(site.x, site.y, 195, 0, Math.PI * 2)
      ctx.stroke()
      ctx.setLineDash([])
    }
  }
  const size = props.width / 3
  for (let u = a - 1; u <= a + 1; u++)
    for (let v = b - 1; v <= b + 1; v++)
      for (const p of terrain(u, v)) {
        const w = p.size
        if (p.x < x - w || p.y < y - w || p.x > x + s + w || p.y > y + s + w) continue
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(p.angle)
        ctx.shadowColor = '#180f05c4'
        ctx.shadowOffsetX = 4 + w * 0.05
        ctx.shadowOffsetY = 3 + w * 0.035
        ctx.shadowBlur = 6
        ctx.drawImage(
          props,
          (p.tile % 3) * size + 2,
          Math.floor(p.tile / 3) * size + 2,
          size - 4,
          size - 4,
          -w / 2,
          -w / 2,
          w,
          w,
        )
        ctx.restore()
      }
  ctx.fillStyle = '#271f1535'
  ctx.fillRect(x, y, s, s)
  return canvas
}
