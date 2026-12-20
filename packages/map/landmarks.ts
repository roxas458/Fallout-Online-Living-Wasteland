import { seed } from '../world'
type Context = CanvasRenderingContext2D
export function rail(ctx: Context, x: number, y: number) {
  // A disused rail branch runs past the Peragon platform and turns north at the depot.
  if (y > 0 || y < -512 || x < -1024 || x > 512) return
  const random = seed(66, 2197)
  ctx.save()
  ctx.translate(0, -267)
  ctx.rotate(-0.08)
  ctx.fillStyle = '#3229228a'
  ctx.fillRect(-933, -17, 1630, 34)
  for (let i = -932; i < 695; i += 7) {
    ctx.fillStyle = '#39281b'
    if (random() > 0.14) ctx.fillRect(i, -12 + random() * 2, 4, 23)
    ctx.fillStyle = '#ad8a6477'
    ctx.fillRect(i, -11, 1, 22)
  }
  for (const i of [-7, 6]) {
    ctx.fillStyle = '#160f08'
    ctx.fillRect(-931, i, 1628, 3)
    ctx.fillStyle = '#ab8e67'
    ctx.fillRect(-931, i, 1628, 1)
  }
  for (const x0 of [-512, -423, 109]) {
    ctx.shadowColor = '#080a04cc'
    ctx.shadowBlur = 6
    ctx.shadowOffsetX = 4
    ctx.shadowOffsetY = 6
    ctx.fillStyle = '#4b2c1d'
    ctx.fillRect(x0, -15, 85, 30)
    ctx.shadowBlur = ctx.shadowOffsetX = ctx.shadowOffsetY = 0
    ctx.fillStyle = '#845439'
    ctx.fillRect(x0 + 3, -13, 79, 25)
    for (let i = 4; i < 80; i += 3) {
      ctx.fillStyle = random() > 0.6 ? '#cb9f7077' : '#4a2d237d'
      ctx.fillRect(x0 + i, -13, 1, 26)
    }
    ctx.fillStyle = '#bc8b5a'
    ctx.fillRect(x0, -14, 85, 2)
    ctx.fillStyle = '#2d2119'
    ctx.fillRect(x0, 11, 85, 3)
  }
  ctx.restore()
}
export function crossing(ctx: Context, x: number, y: number) {
  if (Math.hypot(x, y) > 765) return
  ctx.save()
  const g = ctx.createRadialGradient(0, 0, 25, 0, 0, 86)
  g.addColorStop(0, '#50483d')
  g.addColorStop(0.62, '#53483cfa')
  g.addColorStop(1, '#61534800')
  ctx.fillStyle = g
  ctx.fillRect(-87, -87, 174, 174)
  const r = seed(18, 9)
  for (let i = 0; i < 1300; i++) {
    const a = r() * Math.PI * 2,
      d = Math.sqrt(r()) * 86
    ctx.fillStyle = i % 2 ? '#211d1933' : '#ccb5892a'
    ctx.fillRect(Math.sin(a) * d, Math.cos(a) * d, 1 + r() * 3, r() * 1.7)
  }
  for (const [x0, y0, angle] of [
    [-351, 64, -0.18],
    [398, -146, -0.352],
    [10, -173, -1.52],
  ]) {
    ctx.save()
    ctx.translate(x0, y0)
    ctx.rotate(angle + Math.PI * 0.5)
    ctx.strokeStyle = '#e3d1a291'
    ctx.fillStyle = ctx.strokeStyle
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.moveTo(-12, -16)
    ctx.lineTo(12, -16)
    ctx.quadraticCurveTo(10, -10, 15, -5)
    ctx.lineTo(14, 8)
    ctx.lineTo(0, 17)
    ctx.lineTo(-14, 8)
    ctx.lineTo(-15, -5)
    ctx.closePath()
    ctx.stroke()
    ctx.textAlign = 'center'
    ctx.font = 'bold 8px sans-serif'
    ctx.fillText('US', 0, -7)
    ctx.font = 'bold 17px sans-serif'
    ctx.fillText('66', 0, 8)
    ctx.restore()
  }
  ctx.restore()
}
export function lights(ctx: Context, x: number, y: number) {
  for (const [dx, dy] of [
    [-68, -84],
    [72, -115],
    [207, 98],
    [-194, 76],
  ]) {
    ctx.save()
    ctx.translate(x + dx, y + dy)
    const light = ctx.createRadialGradient(0, 0, 1, 0, 0, 25)
    light.addColorStop(0, '#ffec9c')
    light.addColorStop(0.16, '#ffc54997')
    light.addColorStop(1, '#ffb30000')
    ctx.fillStyle = light
    ctx.fillRect(-26, -26, 52, 52)
    ctx.fillStyle = '#2e2018'
    ctx.fillRect(-6, -3, 3, 13)
    ctx.fillRect(-5, -4, 9, 3)
    ctx.fillStyle = '#ffcb6e'
    ctx.fillRect(-2, -2, 4, 4)
    ctx.restore()
  }
}
