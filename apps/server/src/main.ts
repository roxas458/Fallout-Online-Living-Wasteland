import { mkdirSync } from 'node:fs'
import { server } from './server'
mkdirSync('data', { recursive: true })
const app = await server(process.env.DB_FILE || 'data/wasteland.sqlite')
const address = await app.listen({
  host: process.env.HOST || '0.0.0.0',
  port: Number(process.env.PORT || 3000),
})
console.log('Living Wasteland 0.1.0 · ' + address)
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => app.close())
