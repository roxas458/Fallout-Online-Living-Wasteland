import { useState, useLayoutEffect, useEffect, useRef } from 'react'
import {
  Monitor,
  MessageSquare,
  Menu,
  Map as MapIcon,
  Minus,
  Plus,
  RadioTower,
  Save,
  Volume2,
  VolumeX,
  Crosshair,
  SendHorizontal,
  LocateFixed,
  Navigation,
  Radiation,
} from 'lucide-react'
import {
  type Dialog,
  type Shot,
  type Frame,
  type Marker,
  type Point,
  clamp,
  distance,
} from '../../../packages/shared'
import { roomById } from '../../../packages/world/interiors'
import { REACH, sites } from '../../../packages/world'
import { objective } from '../../../packages/quests'
import { weapons } from '../../../packages/content/gear'
import { condition } from '../../../packages/inventory'
import type { Command } from '../../../packages/network'
import { connect } from './link'
import { tone, radio, settings, apply } from './audio'
import Viewport from './Viewport'
import PipBoy from './PipBoy'
import Talk from './Talk'
import { TouchControls, type Stick } from './TouchControls'
import { clockText, clockMinutes } from '../../../packages/content/locals'
import { pathTo } from '../../../packages/world/navigation'
import './game.css'
import './touch.css'
function Bar({ value, total }: { value: number; total: number }) {
  return (
    <div className="segments">
      <div style={{ width: clamp((value * 100) / total, 0, 100) + '%' }} />
    </div>
  )
}
function Compass({ bearing, pin }: { bearing: number; pin: number | null }) {
  const points = ['В', 'ЮВ', 'Ю', 'ЮЗ', 'З', 'СЗ', 'С', 'СВ']
  const wrap = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle))
  return (
    <div className="compass">
      {points.map((s, i) => {
        const x = wrap((i * Math.PI) / 4 - bearing)
        return Math.abs(x) < 1.62 ? (
          <span key={s} style={{ left: 50 + x * 31 + '%' }}>
            {s}
          </span>
        ) : null
      })}
      {pin !== null && <i style={{ left: clamp(50 + wrap(pin - bearing) * 31, 3, 97) + '%' }} />}
    </div>
  )
}
function Mini({ frame: f, pin }: { frame: Frame; pin: Point | null }) {
  const p = f.me
  return (
    <svg viewBox="-200 -200 400 400" className="radar">
      <circle r="195" fill="#041409a3" stroke="currentColor" strokeWidth="3" />
      <path d="M-180 0H180M0 -180V180" stroke="currentColor" opacity=".4" strokeWidth="2" />
      <g transform={'scale(.45) translate(' + -p.x + ' ' + -p.y + ')'}>
        {sites
          .filter((s) => distance(p, s) < 420)
          .map((s) => (
            <circle
              key={s.id}
              cx={s.x}
              cy={s.y}
              r="60"
              fill="none"
              stroke="currentColor"
              strokeWidth="4"
            />
          ))}
        {f.near
          .filter((m) => distance(p, m) < 420)
          .map((m) => (
            <circle key={m.id} cx={m.x} cy={m.y} r="14" fill={m.color} />
          ))}
        {pin && distance(p, pin) < 420 && (
          <circle cx={pin.x} cy={pin.y} r="26" fill="none" stroke="#fd4" strokeWidth="6" />
        )}
      </g>
      <circle r="9" fill="white" />
      <text x="0" y="-141" textAnchor="middle" fill="currentColor" fontSize="39">
        С
      </text>
    </svg>
  )
}
function action(m: Marker) {
  return m.role === 'door'
    ? m.room
      ? 'Выйти'
      : 'Войти'
    : m.role === 'terminal'
      ? 'Читать'
      : m.role === 'corpse'
        ? 'Обыскать'
        : m.role === 'enemy'
          ? 'V.A.T.S.'
          : m.role === 'relay'
            ? 'Осмотреть'
            : m.role === 'stash'
              ? 'Открыть'
              : 'Говорить'
}
const moveKeys = [
  'KeyW',
  'KeyS',
  'KeyA',
  'KeyD',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ShiftLeft',
  'ShiftRight',
]
export default function Game({ id, exit }: { id: string; exit: () => void }) {
  const [friend, befriend] = useState('')
  const [frame, setFrame] = useState<Frame>(),
    [network, status] = useState('Подключение…'),
    [dialog, show] = useState<Dialog | null>(null)
  const [pip, open] = useState<number[] | null>(null),
    [paused, pause] = useState(false),
    [chat, write] = useState(false),
    [text, say] = useState('')
  const [log, record] = useState<string[]>([]),
    [note, notify] = useState(''),
    [saved, save] = useState(false)
  const [zoom, setZoom] = useState(innerWidth < 680 ? 1.04 : 1.32),
    [mini, radar] = useState(false),
    [pin, mark] = useState<Point | null>(null)
  const [shots, shoot] = useState<(Shot & { at: number })[]>([]),
    [list, showList] = useState(false)
  const [destination, walk] = useState<Point | null>(null),
    [sound, mute] = useState(!!settings.volume)
  const link = useRef<ReturnType<typeof connect> | null>(null),
    keys = useRef(new Set<string>()),
    current = useRef<Frame | undefined>(undefined)
  const stick = useRef<Stick | null>(null),
    firing = useRef(false)
  const route = useRef<{ point: Point; npc?: string; path?: Point[]; goal?: Point } | null>(null),
    locked = useRef(false),
    notice = useRef(0)
  const isModal = !!(friend || pip || paused || chat || dialog || list)
  locked.current = isModal
  const send = (c: Command) => link.current?.send(c)
  const flash = (s: string) => {
    notify(s)
    clearTimeout(notice.current)
    notice.current = window.setTimeout(() => notify(''), 2900)
  }
  const scale = (n: number) => setZoom((z) => clamp(z + n, 0.62, 2.4))
  const showPip = (main = 0, sub = 0) => {
    open([main, sub])
    tone(310, 0.22)
  }
  const stop = () => {
    route.current = null
    walk(null)
  }
  const enemy = (m: Marker) => m.role === 'enemy'
  const distanceTo = (m: Marker) => (frame ? distance(m, frame.me) : Infinity)
  const available = (m: Marker) =>
    distanceTo(m) <= (enemy(m) && frame ? weapons[frame.me.weapon].range : REACH)
  const near =
    frame?.near
      .filter((m) => m.role !== 'player' && available(m))
      .sort((a, b) => distanceTo(a) - distanceTo(b)) || []
  const quest = frame && objective(frame.me, frame.near)
  const active = near.find((m) => m === quest?.point) ?? near[0]
  const engage = (m?: Marker) => {
    if (m) {
      stop()
      send({ type: 'interact', id: m.id })
    } else flash('Подойдите ближе к маркеру.')
  }
  const click = (point: Point, m?: Marker) => {
    if (isModal) return
    if (m?.role === 'enemy' && available(m)) {
      send({ type: 'fire', id: m.id })
      return
    }
    if (m?.role === 'player') {
      befriend(m.id)
      return
    }
    if (m && available(m)) {
      engage(m)
      return
    }
    route.current = { point, npc: m?.id }
    walk(point)
  }
  useEffect(() => {
    let savedTimeout = 0
    const connection = connect(
      id,
      (m) => {
        if (m.kind === 'shot') {
          const at = performance.now()
          shoot((prev) => [...prev.filter((s) => at - s.at < 310).slice(-12), { ...m, at }])
          tone(m.hostile ? 63 : 96, 0.17, 0.22, 'sawtooth')
          tone(134, 0.11, 0.14, 'triangle')
        }
        if (m.kind === 'frame') {
          if (current.current && current.current.me.room !== m.me.room) {
            stop()
            mark(null)
            keys.current.clear()
          }
          current.current = m
          setFrame(m)
        }
        if (m.kind === 'talk') {
          show(m.dialog)
          if (m.dialog) {
            open(null)
            pause(false)
            write(false)
            showList(false)
          }
        }
        if (m.kind === 'note') {
          flash(m.text)
          tone(590, 0.18)
        }
        if (m.kind === 'chat') {
          record((v) => [...v.slice(-7), m.name + ' › ' + m.text])
          if (!locked.current) flash(m.name + ' › ' + m.text)
        }
        if (m.kind === 'saved') {
          save(true)
          clearTimeout(savedTimeout)
          savedTimeout = window.setTimeout(() => save(false), 2400)
        }
      },
      (s) => {
        status(s)
        if (s) {
          show(null)
          stop()
          keys.current.clear()
        }
      },
      exit,
    )
    link.current = connection
    let last = '',
      lastAt = 0,
      previous = { x: 0, y: 0 },
      stuck = 0
    function input() {
      const f = current.current
      if (!f) return
      const k = keys.current
      let x = 0,
        y = 0,
        sprint = false
      if (!locked.current) {
        x = Number(k.has('KeyD') || k.has('ArrowRight')) - Number(k.has('KeyA') || k.has('ArrowLeft'))
        y = Number(k.has('KeyS') || k.has('ArrowDown')) - Number(k.has('KeyW') || k.has('ArrowUp'))
        sprint = k.has('ShiftLeft') || k.has('ShiftRight')
        if (stick.current) ({ x, y, sprint } = stick.current)
        const dest = route.current
        if (dest) {
          const m = f.near.find((n) => n.id === dest.npc),
            target = m || dest.point
          const d = distance(f.me, target)
          if (d < (m ? (enemy(m) ? weapons[f.me.weapon].range - 5 : REACH - 12) : 11)) {
            stop()
            if (m) send({ type: 'interact', id: m.id })
          } else {
            stuck = distance(f.me, previous) < 0.2 ? stuck + 1 : 0
            previous = f.me
            if (stuck > 20) {
              stop()
              stuck = 0
              flash('Путь преграждает препятствие. Выберите другую точку.')
            } else {
              if (!dest.goal || distance(dest.goal, target) > 34 || stuck === 9) {
                dest.path = f.me.room ? [target] : pathTo(f.me, target)
                dest.goal = { x: target.x, y: target.y }
              }
              while (dest.path && dest.path.length > 1 && distance(dest.path[0], f.me) < 15)
                dest.path.shift()
              const next = dest.path?.[0] ?? target
              const range = Math.max(1, distance(next, f.me))
              if (!m && range < 11 && dest.path?.length === 1) stop()
              else {
                x = (next.x - f.me.x) / range
                y = (next.y - f.me.y) / range
              }
            }
          }
        }
      }
      const value = [x, y, sprint].join()
      if (last !== value || ((x || y) && Date.now() - lastAt > 155)) {
        connection.send({ type: 'move', x, y, sprint })
        last = value
        lastAt = Date.now()
      }
    }
    let lastFire = 0
    const burst = setInterval(() => {
      if (
        !locked.current &&
        (firing.current || keys.current.has('Space')) &&
        Date.now() - lastFire >= 120
      ) {
        send({ type: 'fire' })
        lastFire = Date.now()
      }
    }, 55)
    const handle = (e: KeyboardEvent) => {
      if (!locked.current && e.code === 'Space') {
        e.preventDefault()
        if (!e.repeat) {
          keys.current.add('Space')
          send({ type: 'fire' })
          lastFire = Date.now()
        }
      }
      if (!locked.current && moveKeys.includes(e.code)) {
        e.preventDefault()
        keys.current.add(e.code)
        stop()
        input()
      }
    }
    const release = (e: KeyboardEvent) => {
      if (keys.current.delete(e.code)) input()
    }
    const clear = () => {
      keys.current.clear()
      stop()
      input()
    }
    window.addEventListener('keydown', handle)
    window.addEventListener('keyup', release)
    window.addEventListener('blur', clear)
    const t = setInterval(input, 55)
    return () => {
      window.removeEventListener('keydown', handle)
      window.removeEventListener('keyup', release)
      window.removeEventListener('blur', clear)
      clearInterval(t)
      clearInterval(burst)
      clearTimeout(savedTimeout)
      clearTimeout(notice.current)
      connection.close()
      radio(0)
    }
  }, [id])
  useEffect(() => {
    if (isModal) {
      keys.current.clear()
      stop()
      send({ type: 'move', x: 0, y: 0, sprint: false })
    }
  }, [isModal])
  useLayoutEffect(() => {
    function handle(e: KeyboardEvent) {
      if (e.repeat) return
      if (
        e.code === 'Enter' &&
        e.target instanceof HTMLButtonElement &&
        e.target.closest('.near-actors')
      )
        return
      if (e.code === 'Escape') {
        if (friend) befriend('')
        else if (list) showList(false)
        else if (chat) write(false)
        else if (dialog) send({ type: 'close' })
        else if (pip) open(null)
        else pause(!paused)
        return
      }
      if (e.code === 'F5') {
        e.preventDefault()
        send({ type: 'save' })
        return
      }
      if (friend || chat || dialog || paused || list) return
      if (e.code === 'Tab') {
        e.preventDefault()
        pip ? open(null) : showPip()
        return
      }
      if (e.target instanceof HTMLInputElement) return
      if (pip) {
        if (['KeyI', 'KeyM', 'KeyJ'].includes(e.code)) open(null)
        return
      }
      switch (e.code) {
        case 'KeyL':
          showList(true)
          break
        case 'KeyE':
          engage(active)
          break
        case 'KeyV':
          engage(near.find(enemy))
          break
        case 'KeyI':
          showPip(1)
          break
        case 'KeyM':
          showPip(2)
          break
        case 'KeyJ':
          showPip(2, 1)
          break
        case 'KeyR':
          send({ type: 'use', item: 'ammo' })
          break
        case 'Digit1':
          send({ type: 'use', item: 'med' })
          break
        case 'Digit2':
          send({ type: 'use', item: 'water' })
          break
        case 'Digit3':
          send({ type: 'use', item: 'food' })
          break
        case 'Enter':
          e.preventDefault()
          write(true)
          break
        case 'Equal':
          scale(0.15)
          break
        case 'Minus':
          scale(-0.15)
          break
      }
    }
    window.addEventListener('keydown', handle)
    return () => window.removeEventListener('keydown', handle)
  })
  if (!frame)
    return (
      <main className="boot">
        <div>
          {network}
          <button className="line" onClick={exit}>
            В меню
          </button>
        </div>
      </main>
    )
  const p = frame.me,
    q = quest!,
    contact = pin && 'id' in pin ? frame.contacts.find((c) => c.id === pin.id) : undefined,
    track = p.room ? q.point : contact || pin || q.point
  const minute = clockMinutes(frame.time) % 1440
  const night = clamp(Math.max(405 - minute, minute - 1125) / 120, 0, 1)
  const buddy = frame.near.find((n) => n.id === friend && n.role === 'player')
  const interior = roomById.get(p.room || '')
  const closest = sites.find((s) => distance(s, p) < 230)
  const target = dialog && frame.near.find((o) => o.id === dialog.npc)
  return (
    <main className="game">
      <Viewport
        shots={shots}
        frozen={!!pip || paused}
        frame={frame}
        click={click}
        zoom={zoom}
        scale={scale}
        aim={dialog?.npc || active?.id || ''}
        pin={track}
        target={destination}
      />
      <div
        style={{ backgroundColor: 'rgba(5,16,42,' + night * 0.38 + ')' }}
        className={'shade ' + (frame.danger ? 'toxic' : '')}
      />
      {!dialog && !pip && !paused && (
        <>
          {friend && (
            <div className="veil">
              <section className="panel">
                <h2>{buddy?.name ?? 'Путник ушёл'}</h2>
                <div className="inner">
                  {buddy && (
                    <>
                      <p>
                        {buddy.faction} · {Math.ceil(buddy.hp)} ОЗ · {Math.round(distance(buddy, p))} м
                      </p>
                      {distance(buddy, p) > REACH ? (
                        <p>Для передачи подойдите ближе.</p>
                      ) : (
                        (['water', 'med', 'ammo', 'food'] as const).map((id, i) => (
                          <button
                            className="line"
                            key={id}
                            disabled={!p.bag[id]}
                            onClick={() => {
                              send({ type: 'aid', id: buddy.id, item: id })
                              befriend('')
                            }}
                          >
                            Передать · {['Вода', 'Аптечка', 'Комплект патронов', 'Паёк'][i]} ({p.bag[id]}
                            )
                          </button>
                        ))
                      )}
                    </>
                  )}
                  <button className="back" onClick={() => befriend('')}>
                    Назад
                  </button>
                </div>
              </section>
            </div>
          )}
          {list && (
            <div className="veil">
              <section className="panel">
                <h2>Объекты рядом</h2>
                <div className="inner near-actors">
                  {frame.near
                    .slice()
                    .sort((a, b) => distanceTo(a) - distanceTo(b))
                    .map((m) => (
                      <button
                        className="line"
                        key={m.id}
                        onClick={() => {
                          showList(false)
                          if (m.role === 'player') befriend(m.id)
                          else if (available(m)) engage(m)
                          else {
                            route.current = { point: m, npc: m.id }
                            walk(m)
                          }
                        }}
                      >
                        Маркер · {m.name}
                        {m.role === 'corpse' ? ' †' : ''}
                        <small>
                          {m.activity && m.activity + ' · '}
                          {Math.round(distanceTo(m))} м
                        </small>
                      </button>
                    ))}
                  <button className="back" onClick={() => showList(false)}>
                    Назад
                  </button>
                </div>
              </section>
            </div>
          )}
          <div className="hud-top">
            <div className="locality">
              {saved ? (
                <>
                  <Save /> Игра сохранена
                </>
              ) : (
                <>
                  <RadioTower /> {interior?.name || closest?.name || 'Пустошь'} · В сети {frame.online} ·{' '}
                  {clockText(frame.time)}
                </>
              )}
            </div>
            <button className="objective" onClick={() => showPip(2, 1)}>
              {q.text}
            </button>
            {track && (
              <button className="bearing" onClick={() => showPip(2)}>
                <Navigation
                  style={{
                    transform: 'rotate(' + (Math.atan2(track.y - p.y, track.x - p.x) + 0.78) + 'rad)',
                  }}
                />{' '}
                {pin
                  ? contact?.name || sites.find((s) => s.x === pin.x && s.y === pin.y)?.name || 'Метка'
                  : q.title}{' '}
                · {Math.round(distance(track, p))} м
              </button>
            )}
            {frame.event && !p.room && <p className="danger">{frame.event}</p>}
            {(p.rad >= 1 || frame.danger) && (
              <p className="danger">
                <Radiation /> РАД {Math.floor(p.rad)}
                {frame.danger ? ' · Облучение' : ''}
              </p>
            )}
          </div>
          <aside className="hud-tools">
            <div>
              <button title="Местный чат [Enter]" onClick={() => write(true)}>
                <MessageSquare />
              </button>
              <button title="Объекты рядом [L]" onClick={() => showList(true)}>
                <RadioTower />
              </button>
              <button title="Мини-карта" onClick={() => radar(!mini)}>
                <LocateFixed />
              </button>
              <button title="Меню [Esc]" onClick={() => pause(true)}>
                <Menu />
              </button>
            </div>
            {mini && !p.room && <Mini frame={frame} pin={track} />}
            <div>
              <button title="Отдалить" onClick={() => scale(-0.18)}>
                <Minus />
              </button>
              <button title="Приблизить" onClick={() => scale(0.18)}>
                <Plus />
              </button>
            </div>
          </aside>
          <div className="vitals left">
            <button className="gauge" title="Статус" onClick={() => showPip()}>
              <span>
                ОЗ <small>{Math.ceil(p.hp)}</small>
              </span>
              <Bar value={p.hp} total={p.maxHp} />
            </button>
            <button className="lower" title="Карта" onClick={() => showPip(2)}>
              <Compass bearing={p.angle} pin={track ? Math.atan2(track.y - p.y, track.x - p.x) : null} />
            </button>
          </div>
          <div className="vitals right">
            <button className="gauge" title={weapons[p.weapon].name} onClick={() => showPip(1)}>
              <span>
                <small>{Math.floor(p.ap)}</small> ОД
              </span>
              <Bar value={p.ap} total={p.maxAp} />
            </button>
            <button
              className="lower"
              title="Перезарядить [R]"
              onClick={() => send({ type: 'use', item: 'ammo' })}
            >
              <span>
                ССТ{' '}
                <i>
                  <i style={{ width: condition(p, p.weapon) + '%' }} />
                </i>
              </span>
              <b>
                {p.ammo}/{p.bag.ammo * 12}
              </b>
            </button>
          </div>
          {!isModal && (
            <TouchControls
              move={(v) => {
                stick.current = v
                if (v) stop()
              }}
              fire={(held) => {
                firing.current = held
                if (held) send({ type: 'fire' })
              }}
              reload={() => send({ type: 'use', item: 'ammo' })}
              heal={() => send({ type: 'use', item: 'med' })}
              aim={() => engage(near.find(enemy))}
              ready={near.some(enemy)}
              heals={p.bag.med}
            />
          )}
          <div className="hud-center">
            {active && (
              <button className="interact" onClick={() => engage(active)}>
                <span className="key-hint">E) </span>
                {action(active)}
                <br />
                <strong>{active.name}</strong>
              </button>
            )}
            <div className="shortcuts">
              {near.some(enemy) && (
                <button className="shoot" onClick={() => send({ type: 'fire' })}>
                  Огонь
                </button>
              )}
              <button aria-label="Карта" title="Карта [M]" onClick={() => showPip(2)}>
                <MapIcon />
              </button>
              <button className="open-pip" onClick={() => showPip()}>
                <Monitor /> Пип-Бой <small>Tab</small>
              </button>
              <button aria-label="Прицел" title="V.A.T.S. [V]" onClick={() => engage(near.find(enemy))}>
                <Crosshair />
              </button>
            </div>
          </div>
        </>
      )}
      {paused && (
        <div className="veil">
          <section className="panel pause">
            <h2>Пустошь</h2>
            <div className="inner">
              <button className="line" onClick={() => pause(false)}>
                Продолжить
              </button>
              <button
                className="line"
                onClick={() => {
                  send({ type: 'save' })
                  pause(false)
                }}
              >
                Сохранить
              </button>
              <button
                className="line"
                onClick={() => {
                  pause(false)
                  showPip(2, 4)
                }}
              >
                Управление
              </button>
              <button
                className="line"
                onClick={() => {
                  settings.volume = sound ? 0 : 32
                  apply()
                  mute(!sound)
                }}
              >
                {sound ? <Volume2 /> : <VolumeX />} Звук
              </button>
              <button className="line" onClick={exit}>
                В главное меню
              </button>
              <small>Онлайн-мир продолжает жить.</small>
            </div>
          </section>
        </div>
      )}
      {chat && (
        <form
          className="chat"
          onSubmit={(e) => {
            e.preventDefault()
            if (text.trim()) send({ type: 'chat', text })
            say('')
            write(false)
          }}
        >
          <button type="button" className="line" onClick={() => write(false)}>
            Местный эфир · Закрыть ×
          </button>
          {log.map((s, i) => (
            <p key={i}>{s}</p>
          ))}
          <div>
            <input
              maxLength={160}
              autoFocus
              placeholder="Сообщение"
              value={text}
              onChange={(e) => say(e.target.value)}
            />
            <button aria-label="Отправить">
              <SendHorizontal />
            </button>
          </div>
        </form>
      )}
      {pip && (
        <PipBoy
          frame={frame}
          p={p}
          send={send}
          close={() => open(null)}
          initial={pip}
          pin={contact ?? pin}
          mark={(m) => {
            mark(m)
            if (m) flash('Метка установлена')
          }}
        />
      )}
      {dialog && <Talk p={p} dialog={dialog} send={send} npc={target || undefined} />}
      {(network || note) && (
        <div className="notice" role="status">
          {network || note}
        </div>
      )}
    </main>
  )
}
