import type { LifeState } from '../../../packages/alife/routines'
import type { Actor } from '../../../packages/alife'
import { DatabaseSync } from 'node:sqlite'
import { promisify } from 'node:util'
import { randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto'
import type { Bag, Character, Profile } from '../../../packages/shared'
import { createCharacter } from '../../../packages/character'
import type { Creation } from '../../../packages/network'
import { newStock } from '../../../packages/economy'

export const lifetime = 60 * 60 * 24 * 30
const derive = promisify(scrypt)
const uid = () => randomBytes(32).toString('hex')
export class Store {
  db: DatabaseSync
  constructor(path: string) {
    this.db = new DatabaseSync(path)
    this.db.exec(`PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS accounts (id TEXT PRIMARY KEY, login TEXT UNIQUE, salt TEXT, hash BLOB);
 CREATE TABLE IF NOT EXISTS sessions (key TEXT PRIMARY KEY, owner TEXT REFERENCES accounts(id), expires INTEGER);
 CREATE TABLE IF NOT EXISTS heroes (id TEXT PRIMARY KEY, owner TEXT REFERENCES accounts(id), name TEXT UNIQUE, state TEXT, saved INTEGER);
 CREATE TABLE IF NOT EXISTS remains (id INTEGER PRIMARY KEY, bodies TEXT);
 CREATE TABLE IF NOT EXISTS simulation(id INTEGER PRIMARY KEY,state TEXT);
 CREATE TABLE IF NOT EXISTS world (id INTEGER PRIMARY KEY, stock TEXT);`)
  }
  session(owner: string) {
    const key = uid()
    this.db.prepare('DELETE FROM sessions WHERE expires<=?').run(Date.now())
    this.db.prepare('INSERT INTO sessions VALUES (?,?,?)').run(key, owner, Date.now() + lifetime * 1000)
    return key
  }
  account(key = '') {
    return this.db
      .prepare(
        'SELECT id, login FROM accounts a JOIN sessions s ON s.owner=a.id WHERE s.key=? AND s.expires>?',
      )
      .get(key, Date.now()) as { id: string; login: string | null } | undefined
  }
  logout(key: string) {
    this.db.prepare('DELETE FROM sessions WHERE key=?').run(key)
  }
  guest() {
    const id = randomUUID()
    this.db.prepare('INSERT INTO accounts (id) VALUES (?)').run(id)
    return id
  }
  async authenticate(login: string, password: string, register: boolean, guest?: string) {
    login = login.toLowerCase()
    const row = this.db.prepare('SELECT * FROM accounts WHERE login=?').get(login) as
      { id: string; salt: string; hash: Uint8Array } | undefined
    const salt = row?.salt || uid()
    const hash = (await derive(password, salt, 64)) as Buffer
    if (!register) return row && timingSafeEqual(hash, row.hash) ? row.id : null
    if (row) return null
    const id = guest || randomUUID()
    const ok = guest
      ? this.db
          .prepare('UPDATE OR IGNORE accounts SET login=?,salt=?,hash=? WHERE id=? AND login IS NULL')
          .run(login, salt, hash, id)
      : this.db.prepare('INSERT OR IGNORE INTO accounts VALUES (?,?,?,?)').run(id, login, salt, hash)
    return ok.changes ? id : null
  }
  profiles(owner: string): Profile[] {
    return this.db
      .prepare('SELECT state,saved FROM heroes WHERE owner=? ORDER BY saved DESC')
      .all(owner)
      .map((r) => {
        const { id, name, color, faction, level } = JSON.parse(String(r.state)) as Character
        return { id, name, color, faction, level, saved: Number(r.saved) }
      })
  }
  create(owner: string, spec: Creation) {
    if (this.profiles(owner).length >= 8) return
    const p = createCharacter(randomUUID(), spec)
    const result = this.db
      .prepare('INSERT OR IGNORE INTO heroes VALUES (?,?,?,?,?)')
      .run(p.id, owner, p.name.toLowerCase(), JSON.stringify(p), Date.now())
    if (result.changes) return p
  }
  load(owner: string, id: string): Character | undefined {
    const row = this.db.prepare('SELECT state FROM heroes WHERE id=? AND owner=?').get(id, owner)
    if (row) return JSON.parse(String(row.state))
  }
  stock(): Bag {
    const row = this.db.prepare('SELECT stock FROM world WHERE id=1').get()
    return row ? JSON.parse(String(row.stock)) : newStock()
  }
  bodies(): Actor[] | undefined {
    const row = this.db.prepare('SELECT bodies FROM remains WHERE id=1').get()
    return row ? JSON.parse(String(row.bodies)) : undefined
  }
  life(): LifeState | undefined {
    const row = this.db.prepare('SELECT state FROM simulation WHERE id=1').get()
    return row ? JSON.parse(String(row.state)) : undefined
  }
  save(players: Character[], stock: Bag, bodies?: Actor[], life?: LifeState) {
    this.db.exec('BEGIN IMMEDIATE')
    try {
      const update = this.db.prepare('UPDATE heroes SET state=?,saved=? WHERE id=?')
      for (const p of players) update.run(JSON.stringify(p), Date.now(), p.id)
      this.db.prepare('INSERT OR REPLACE INTO world VALUES (1,?)').run(JSON.stringify(stock))
      if (bodies)
        this.db.prepare('INSERT OR REPLACE INTO remains VALUES (1,?)').run(JSON.stringify(bodies))
      if (life)
        this.db.prepare('INSERT OR REPLACE INTO simulation VALUES (1,?)').run(JSON.stringify(life))
      this.db.exec('COMMIT')
    } catch (e) {
      this.db.exec('ROLLBACK')
      throw e
    }
  }
}
