import { distance, type Point } from '../shared'
import { blocked, lineClear, LIMIT, key } from './index'

export function accessible(point: Point): Point {
  if (!blocked(point)) return point
  for (let r = 14; r <= 126; r += 14)
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6
      const near = { x: Math.round(point.x + Math.cos(a) * r), y: Math.round(point.y + Math.sin(a) * r) }
      if (!blocked(near)) return near
    }
  return point
}
type Node = Point & { g: number; f: number; parent?: Node }
// Bounded A* runs on changes of destination. Test every segment, including diagonals.
export function pathTo(start: Point, end: Point): Point[] {
  const goal = accessible(end)
  if (lineClear(start, goal)) return [goal]
  const frontier: Node[] = [{ x: start.x, y: start.y, g: 0, f: distance(start, goal) }]
  const best = new Map<string, number>()
  const step = 22
  for (let count = 0; frontier.length && count < 1100; count++) {
    let j = 0
    for (let i = 1; i < frontier.length; i++) if (frontier[i].f < frontier[j].f) j = i
    const node = frontier[j]
    frontier[j] = frontier.at(-1)!
    frontier.pop()
    if (node.g > (best.get(key(node.x, node.y)) ?? Infinity)) continue
    if (distance(node, goal) < step * 1.6 && lineClear(node, goal)) {
      const path: Point[] = [goal]
      let n: Node | undefined = node
      while (n.parent) {
        if (!lineClear(n.parent, path[0])) path.unshift({ x: n.x, y: n.y })
        n = n.parent
      }
      return path
    }
    for (const i of [-1, 0, 1])
      for (const k of [-1, 0, 1]) {
        if (!i && !k) continue
        const x = node.x + step * i,
          y = node.y + step * k
        if (Math.max(Math.abs(x), Math.abs(y)) >= LIMIT) continue
        const id = key(x, y),
          g = node.g + step * (i && k ? Math.SQRT2 : 1)
        if (g >= (best.get(id) ?? Infinity) || blocked({ x, y }) || !lineClear(node, { x, y })) continue
        best.set(id, g)
        frontier.push({ x, y, g, f: g + distance({ x, y }, goal) * 1.12, parent: node })
      }
  }
  return []
}
