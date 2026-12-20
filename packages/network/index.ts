import { z } from 'zod'
import { colors, factions, itemKeys } from '../content'
const name = z
  .string()
  .trim()
  .min(2)
  .max(20)
  .regex(/^[\p{L}\d _-]+$/u)
export const credentials = z.object({ login: name, password: z.string().min(8).max(100) })
export const creation = z.object({
  name,
  color: z.enum(colors),
  faction: z.enum(factions),
  special: z
    .array(z.int().min(1).max(10))
    .length(7)
    .refine((a) => a.reduce((s, n) => s + n, 0) === 40),
})
const item = z.enum(itemKeys)
export const command = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('move'),
    x: z.number().min(-1).max(1),
    y: z.number().min(-1).max(1),
    sprint: z.boolean(),
  }),
  z.object({ type: z.literal('fire'), id: z.string().max(48).optional() }),
  z.object({ type: z.literal('interact'), id: z.string().max(48) }),
  z.object({ type: z.literal('answer'), id: z.string().max(32) }),
  z.object({ type: z.literal('transfer'), item: z.union([item, z.literal('all')]), take: z.boolean() }),
  z.object({ type: z.literal('trade'), item, buy: z.boolean() }),
  z.object({ type: z.literal('use'), item }),
  z.object({ type: z.literal('make'), recipe: z.int().min(0).max(4) }),
  z.object({ type: z.literal('perk'), perk: z.int().min(0).max(2) }),
  z.object({ type: z.literal('chat'), text: z.string().trim().min(1).max(160) }),
  z.object({ type: z.literal('save') }),
  z.object({ type: z.literal('close') }),
])
export type Command = z.infer<typeof command>
export type Creation = z.infer<typeof creation>
