import { CHUNK, region, seed, sites } from '../world'
// Coordinate-based bands and a continuous riverbed align across streamed chunks.
export function valley(ctx: CanvasRenderingContext2D, x: number, y: number) {
  const s = CHUNK
  const r = seed(x + 500, y + 814)
  const zone = region(x + s / 2, y + s / 2)
  const palette: Record<string, string[]> = {
    'Базальтовое плато': ['#16162670', '#332f37'],
    'Медные холмы': ['#a240184d', '#84492c'],
    'Белые солончаки': ['#f3d9bb5e', '#c7bfb0'],
    'Предгорья Сандии': ['#183b2160', '#354335'],
    'Долина Рио-Гранде': ['#bd902411', '#997956'],
  }
  const [tone, ink] = palette[zone]
  ctx.save()
  ctx.fillStyle = tone
  ctx.fillRect(x, y, s, s)
  for (let i = 0; i < 24; i++) {
    const a = x + r() * s,
      b = y + r() * s
    if (sites.some((site) => Math.hypot(site.x - a, site.y - b) < 250)) continue
    ctx.fillStyle = ink + '8a'
    ctx.strokeStyle = '#10181260'
    ctx.beginPath()
    if (zone === 'Белые солончаки') {
      for (let j = 0; j < 7; j++) ctx.lineTo(a + Math.cos(j * 1.047) * 26, b + Math.sin(j * 1.047) * 19)
      ctx.stroke()
    } else {
      const size = 5 + r() * 14
      ctx.ellipse(a, b, size * 1.7, size, r() * Math.PI, 0, Math.PI * 2)
      ctx.fill()
      for (let j = 0; j < 6; j++) {
        const u = a + r() * 20 - 10,
          v = b + r() * 10 - 5
        ctx.beginPath()
        ctx.moveTo(u, v)
        ctx.lineTo(u + r() * 18 - 9, v - 2 - r() * 7)
        ctx.lineWidth = 2
        ctx.stroke()
      }
    }
  }
  if (x < -1270 && x + s > -2850) {
    const river = (v: number) => -2130 + 350 * Math.sin(v / 894) + 130 * Math.cos(v / 249)
    for (const [w, color] of [
      [238, '#94826388'],
      [198, '#6d756383'],
      [145, '#4e665fbd'],
      [118, '#263f4094'],
      [72, '#3b575aa8'],
    ] as const) {
      ctx.beginPath()
      for (let v = y - 160; v <= y + s + 160; v += 8) ctx.lineTo(river(v), v)
      ctx.lineWidth = w
      ctx.lineJoin = 'round'
      ctx.strokeStyle = color
      ctx.stroke()
    }
  }
  ctx.restore()
}
export function courtyard(c: CanvasRenderingContext2D, x: number, y: number, kind: string) {
  c.save()
  c.translate(x, y)
  if (kind === 'camp') {
    for (let n = 0; n < 10; n++) {
      c.rotate(Math.PI / 5)
      c.fillStyle = '#322d23'
      c.fillRect(31, -4, 6, 9)
    }
    const glow = c.createRadialGradient(0, 0, 1, 0, 0, 48)
    glow.addColorStop(0, '#ffd092')
    glow.addColorStop(0.28, '#ff7608ac')
    glow.addColorStop(1, '#e2940200')
    c.fillStyle = glow
    c.fillRect(-48, -48, 96, 96)
  } else if (kind === 'town') {
    c.strokeStyle = '#ede2b343'
    c.lineWidth = 3
    for (const radius of [125, 132, 235]) {
      c.beginPath()
      c.arc(0, 0, radius, 0, 6.29)
      c.stroke()
    }
    for (let i = 0; i < 12; i++) {
      c.rotate(Math.PI / 6)
      c.fillStyle = '#e7c38477'
      c.fillRect(163, -3, 25, 6)
    }
  } else if (kind === 'ruin') {
    c.rotate(x % 3)
    c.fillStyle = '#30180870'
    for (let i = 0; i < 18; i++) c.fillRect(i * 9 - 96, -20 + Math.sin(i) * 10, 6, (i % 3) * 13 + 3)
  } else if (kind === 'post') {
    for (let i = 0; i < 4; i++) {
      c.fillStyle = '#1126339c'
      c.fillRect(90 + i * 19, 12, 16, 34)
      c.strokeStyle = '#6b938b80'
      c.strokeRect(90 + i * 19, 12, 16, 34)
    }
  }
  c.restore()
}

// Landmarks are painted below the collision geometry and share the same world coordinates.
export function landmark(c: CanvasRenderingContext2D, id: string, x: number, y: number) {
  c.save()
  c.translate(x, y)
  if (id === 'moriarty') {
    c.fillStyle = '#242624dc'
    c.fillRect(-504, 97, 1008, 177)
    c.fillStyle = '#c8c0a766'
    for (const dy of [106, 264]) c.fillRect(-500, dy, 1000, 3)
    for (let i = -480; i < 500; i += 80) c.fillRect(i, 184, 49, 5)
    for (let i = 0; i < 8; i++) c.fillRect(-386, i * 18 + 119, 56, 10)
    c.font = '700 51px monospace'
    c.fillText('09', -306, 201)
  } else if (id === 'belen') {
    c.fillStyle = '#402e249c'
    c.fillRect(-260, 67, 432, 120)
    c.fillStyle = '#e3cb9155'
    for (let i = -260; i < 180; i += 104) c.fillRect(i, 75, 3, 111)
    for (const dx of [216, 266]) {
      c.fillStyle = '#3c2618'
      for (let j = -470; j < 460; j += 15) c.fillRect(dx - 19, j, 38, 7)
      c.fillStyle = '#9e8d75'
      for (const rx of [-13, 12]) c.fillRect(dx + rx, -469, 3, 935)
    }
  } else if (id === 'santa') {
    c.fillStyle = '#af8a6566'
    c.fillRect(-210, -210, 420, 420)
    c.strokeStyle = '#eac78d44'
    c.lineWidth = 2
    for (let i = -210; i <= 210; i += 21) {
      c.beginPath()
      c.moveTo(i, -210)
      c.lineTo(i, 210)
      c.moveTo(-210, i)
      c.lineTo(210, i)
      c.stroke()
    }
  } else if (id === 'madrid') {
    c.rotate(-0.6)
    c.fillStyle = '#1f1819b8'
    c.fillRect(-410, -103, 820, 38)
    for (let j = -400; j < 413; j += 16) {
      c.fillStyle = '#79634ba0'
      c.fillRect(j, -103, 10, 38)
    }
    for (const dy of [-105, -67]) {
      c.fillStyle = '#281e17'
      c.fillRect(-410, dy, 820, 4)
    }
  } else if (id === 'bernalillo') {
    c.fillStyle = '#76623c98'
    c.fillRect(-400, -180, 800, 33)
    c.fillStyle = '#72969cb0'
    c.fillRect(-400, -175, 800, 23)
    c.fillStyle = '#d5c9ab7a'
    for (let j = -400; j < 400; j += 14) c.fillRect(j, -171 + (j % 8), 10, 1.5)
  }
  c.restore()
}
