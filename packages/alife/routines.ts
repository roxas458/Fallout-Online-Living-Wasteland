import { seed } from '../world'
import { clockMinutes, clockText, locals } from '../content/locals'
import { distance, type Bag, type Point, type Character } from '../shared'
import { lineClear, blocked, MOVEMENT_SCALE } from '../world'
import { pathTo, accessible } from '../world/navigation'
import type { Actor } from './index'

export interface Routine {
  phase: number
  loaded: boolean
  events: string[]
  last: string
  visits: number
  until: number
}
export type LifeState = {
  time: number
  actors: Record<string, Point & { hp: number; cooldown: number; day?: Routine }>
}
export const civilian = (a: Actor) => a.speed > 0 && a.role !== 'enemy'
export const fresh = (): Routine => ({
  phase: 0,
  loaded: false,
  events: [],
  last: '',
  visits: 0,
  until: 0,
})
type Stop = [number, number, string]
const routes: Record<string, Stop[]> = {
  guard: [
    [-96, -210, 'Проверяет пути'],
    [-230, -23, 'Дежурит на западе'],
    [-67, 220, 'Осматривает южный въезд'],
    [278, -102, 'Охраняет трассу 66'],
  ],
  runner: [
    [-166, 21, 'Забирает письма у Яна'],
    [87, 82, 'Передаёт почту врачу'],
    [98, -57, 'Несёт сводку Мире'],
    [-222, -23, 'Разносит письма'],
  ],
  sol: [
    [52, -994, 'Набирает воду у колодца'],
    [-133, 28, 'Сдаёт груз на рынке'],
  ],
  silas: [
    [-698, -205, 'Ищет детали в депо'],
    [-395, -199, 'Обходит логово по насыпи'],
    [-173, 36, 'Сдаёт лом Яну'],
    [-395, -199, 'Возвращается по насыпи'],
  ],
  nico: [
    [91, -956, 'Ловит сигнал Миры'],
    [24, -1004, 'Считает опоры'],
  ],
  ines: [
    [-305, 1150, 'Регулирует шлюз'],
    [-159, 1086, 'Проверяет напор'],
  ],
}
const work: Record<string, string> = {
  guide: 'Слушает эфир',
  trader: 'Торгует',
  medic: 'Принимает пациентов',
  guard: 'Несёт караул',
  settler: 'Ремонтирует насос',
}
export function logLife(a: Actor, time: number, text: string) {
  if (!a.day) return
  a.day.events = [clockText(time) + ' · ' + text, ...a.day.events].slice(0, 5)
}
function destination(a: Actor, time: number): Stop {
  const { x, y } = a.home
  const minute = clockMinutes(time) % 1440
  const night = minute >= 1320 || minute < 360
  const route = routes[a.id]
  if (night && a.role !== 'guard') return [x, y, 'Отдыхает до рассвета']
  if (a.bearing !== undefined) return travelStop(a, time)
  if (route) return route[a.day!.phase % route.length]
  if (minute >= 720 && minute < 810) return [x - 38, y + 65, 'Обедает у костра']
  if (minute >= 1080 && minute < 1200) return [x + 55, y + 23, 'Встречается с соседями']
  const cycle = Math.floor((minute + Math.abs(x * 3 + y)) / 35)
  if (a.id === 'mira') {
    if (minute < 570) return [x, y, 'Слушает эфир']
    return cycle % 2 ? [68, -95, 'Проверяет антенну'] : [x, y, 'Вызывает Нико']
  }
  if (a.id === 'seller' && minute < 570) return [x, y, 'Торгует на Перегоне']
  if (a.id === 'doctor' && minute < 570) return [x, y, 'Принимает пациентов']
  if (a.role === 'guard') {
    const dir = ((cycle % 4) * Math.PI) / 2
    return [
      x + Math.round(Math.cos(dir) * 104),
      y + Math.round(Math.sin(dir) * 104),
      'Обходит границу поста',
    ]
  }
  if (cycle % 3 === 1) return [x + 40, y - 35, 'Проверяет запасы']
  if (cycle % 3 === 2) return [x - 49, y + 12, a.role === 'medic' ? 'Обходит больных' : 'Ищет припасы']
  return [x, y, work[a.role]]
}
function walk(a: Actor, goal: Point, dt: number, speed: number) {
  if (!a.goal || distance(goal, a.goal) > 6) {
    a.goal = goal
    a.path = pathTo(a, goal)
  }
  let budget = dt * speed * MOVEMENT_SCALE
  while (budget > 0 && a.path?.length) {
    const next = a.path[0],
      d = distance(a, next)
    const step = Math.min(budget, d)
    a.angle = Math.atan2(next.y - a.y, next.x - a.x)
    if (step >= d) {
      a.x = next.x
      a.y = next.y
      a.path.shift()
    } else {
      a.x += Math.cos(a.angle) * step
      a.y += Math.sin(a.angle) * step
    }
    budget -= step
  }
  return !a.path?.length && distance(a, goal) < 12
}
function workStop(
  a: Actor,
  stock: Bag,
  time: number,
  people: Map<string, Actor>,
  report: (s: string) => void,
) {
  const day = a.day!
  if (a.id === 'sol' || (a.id === 'silas' && day.phase % 2 === 0)) {
    const water = a.id === 'sol',
      k = water ? 'water' : 'scrap',
      count = water ? 4 : 3
    if (day.phase % (water ? 2 : 4) === 0) {
      day.loaded = true
      logLife(a, time, water ? 'Канистры наполнены.' : 'В депо нашлись детали.')
    } else if (day.loaded) {
      const seller = people.get('seller')
      if (seller && distance(seller, a) < 145) {
        const amount = Math.max(0, Math.min(count, 30 - stock[k]))
        stock[k] += amount
        day.loaded = false
        const sale = amount
          ? (water ? 'Вода на рынке +' : 'Металлолом на рынке +') + amount
          : 'Склад полон'
        logLife(a, time, sale)
        logLife(seller, time, a.name + ' · ' + sale)
        if (amount) report(a.name + ' · ' + sale)
      } else return
    }
  }
  if (a.id === 'runner') {
    const recipient = people.get(['seller', 'doctor', 'mira', 'guard'][day.phase % 4])
    if (recipient && distance(recipient, a) < 110) {
      logLife(recipient, time, 'Лада принесла почту.')
      logLife(a, time, 'Письма доставлены · ' + recipient.name)
    }
  }
  day.phase++
  day.until = time + (a.id === 'guard' ? 3 : a.id === 'runner' ? 5 : 10)
}
export function resident(
  a: Actor,
  time: number,
  dt: number,
  stock: Bag,
  people: Map<string, Actor>,
  threats: Actor[],
  busy: boolean,
  report: (s: string) => void,
  defend: (guard: Actor, target: Actor) => void,
) {
  const day = a.day!
  if (busy) {
    a.activity = 'Ведёт разговор'
    return
  }
  const danger = threats.find((t) => t.hp > 0 && distance(t, a) < (a.role === 'guard' ? 188 : 126))
  if (danger && a.role !== 'guard' && time >= a.cooldown && lineClear(a, danger)) {
    a.cooldown = time + 3.4
    defend(a, danger)
  }
  if (danger) {
    if (a.role === 'guard') {
      a.activity = 'Защищает пост'
      a.angle = Math.atan2(danger.y - a.y, danger.x - a.x)
      if (lineClear(a, danger) && time >= a.cooldown) {
        a.cooldown = time + 1.5
        defend(a, danger)
      }
    } else {
      a.activity = 'Ищет укрытие'
      if (day.last !== a.activity || !a.shelter) {
        const angle = Math.atan2(a.y - danger.y, a.x - danger.x)
        a.shelter = accessible({
          x: Math.round(a.x + Math.cos(angle) * 122),
          y: Math.round(a.y + Math.sin(angle) * 122),
        })
        logLife(a, time, 'Тревога · ' + danger.name)
      }
      if (a.shelter) walk(a, a.shelter, dt, 80)
    }
    day.last = a.activity
    return
  }
  if (time < day.until && day.last !== 'Ищет укрытие') {
    a.activity = day.last
    return
  }
  const [x, y, task] = destination(a, time)
  if (task !== day.last) {
    day.last = task
    logLife(a, time, task)
  }
  const arrived = walk(
    a,
    blocked({ x, y }) ? accessible({ x, y }) : { x, y },
    dt,
    a.role === 'guard' ? 38 : a.id === 'sol' ? 50 : 31,
  )
  a.activity = arrived ? task : 'В пути · ' + task.toLowerCase()
  if (arrived && routes[a.id] && task !== 'Отдыхает до рассвета')
    workStop(a, stock, time, people, report)
}
export function remember(a: Actor, p: Character, time: number) {
  if (!a.day || a.id.startsWith('road:')) return
  const contact = p.contacts[a.id] ?? { name: a.name, visits: 0 }
  contact.visits++
  p.contacts[a.id] = { ...contact, at: { x: Math.round(a.x), y: Math.round(a.y) } }
  a.day.visits++
  if (locals[a.id]) logLife(a, time, 'Разговор с путником.')
}

function travelStop(a: Actor, time: number): [number, number, string] {
  const { x, y } = a.home
  const day = Math.floor(time / 720)
  const rng = seed(day + x, y)
  const theta = a.bearing ?? rng() * Math.PI * 2
  const length = 145 + Math.round(115 * rng())
  const forward = Math.floor((time + Math.abs(x)) / 37) % 2 === 0
  const d = forward ? length : -length
  return [
    x + Math.round(d * Math.cos(theta)),
    y + Math.round(d * Math.sin(theta)),
    forward ? 'Идёт с караваном' : 'Проверяет обочину',
  ]
}
