import type { Weapon, Suit } from '../content/gear'
import type { Item, Role } from '../content'
export interface Point {
  x: number
  y: number
}
export type Bag = Record<Item, number>
export interface Marker extends Point {
  room?: string

  activity?: string
  id: string
  name: string
  role: Role | 'player'
  angle: number
  hp: number
  maxHp: number
  color: string
  faction: string
}
export interface Character extends Marker {
  role: 'player'
  tags: number[]
  portrait: number
  origin: number
  survival: boolean
  decision?: 'broadcast' | 'seal' | 'force'
  files: string[]
  jobs: Record<string, number>
  tracked?: string
  ending?: 'share' | 'hide' | 'alliance'
  allegiance?: string
  contacts: Record<string, { name: string; visits: number; at?: Point }>
  special: number[]
  xp: number
  level: number
  ap: number
  maxAp: number
  rad: number
  hunger: number
  thirst: number
  caps: number
  bag: Bag
  ammo: number
  wear: Partial<Bag>
  weapon: Weapon
  suit?: Suit
  relay: 'new' | 'accepted' | 'open' | 'private' | 'done'
  contract: 'new' | 'accepted' | 'done'
  frequency?: 'open' | 'private'
  gate?: 'filters' | 'free' | 'toll'
  rep: number
  history: string[]
  visited: string[]
  explored: string[]
  opened: string[]
  perks: number[]
  kills: number
  steps: number
}
export interface Option {
  id: string
  label: string
  locked?: boolean
}
export interface Loot {
  bag: Bag
  wear: Partial<Bag>
}
export interface Dialog {
  loot?: Loot
  npc: string
  title: string
  body: string
  options: Option[]
  shop?: Bag
  target?: number[]
}
export type Profile = Pick<Character, 'id' | 'name' | 'level' | 'faction' | 'color'> & { saved: number }
export interface Account {
  login: string | null
  profiles: Profile[]
  online: number
}
export type Shot = { kind: 'shot'; from: Point; to: Point; hit: boolean; hostile: boolean }
export interface Contact extends Point {
  id: string
  name: string
  activity: string
  visits: number
  events: string[]
  role: string
}
export interface Frame {
  contacts: Contact[]
  kind: 'frame'
  me: Character
  near: Marker[]
  online: number
  time: number
  danger: boolean
  event?: string
}
export type Message =
  | Shot
  | Frame
  | { kind: 'note'; text: string }
  | { kind: 'saved' }
  | { kind: 'talk'; dialog: Dialog | null }
  | { kind: 'chat'; name: string; text: string }
export const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
