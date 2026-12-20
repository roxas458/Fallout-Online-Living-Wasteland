import { useState, useRef, type ReactNode } from 'react'
import { skills, rating, stations, origins } from '../../../packages/content/skills'
import { archiveText } from '../../../packages/quests/records'
import { jobs, task, introductions, factionPerks } from '../../../packages/quests/valley'
import { roomById, outside, vault } from '../../../packages/world/interiors'
import { Portrait } from './Creator'
import { GearArt } from './GearArt'
import {
  X,
  Radio,
  MapPin,
  Plus,
  Minus,
  LocateFixed,
  Navigation,
  Check,
  ChevronRight,
  Wrench,
  Signal,
  Pause,
  Play,
} from 'lucide-react'
import { clockText, locals } from '../../../packages/content/locals'
import { type Frame, type Character, type Point, clamp, distance } from '../../../packages/shared'
import { arrival, archive } from '../../../packages/content/story'
import { stats, effects, perks, goods, itemKeys, factions, type Item } from '../../../packages/content'
import { weight, capacity, isWeapon, isSuit, condition, protection } from '../../../packages/inventory'
import type { Command } from '../../../packages/network'
import { CHUNK, LIMIT, roads, sites, cities } from '../../../packages/world'
import { recipes, materials } from '../../../packages/crafting'
import { objective } from '../../../packages/quests'
import { radio, tone } from './audio'
import './terminal.css'

const tabs = [
  ['Статус', 'S.P.E.C.I.A.L.', 'Навыки', 'Способности', 'Общая'],
  ['Оружие', 'Броня', 'Помощь', 'Разное', 'Сборка'],
  ['Карта', 'Задания', 'Радио', 'История', 'Справочник', 'Люди'],
]
type Send = (c: Command) => void
type NavigationState = { pin: Point | null; mark: (point: Point | null) => void }
function Meter({ label, value, max = 100 }: { label: string; value: number; max?: number }) {
  return (
    <div className="measure">
      {label} {Math.round(value)}
      <div>
        <i style={{ width: clamp((value / max) * 100, 0, 100) + '%' }} />
      </div>
    </div>
  )
}
function Status({ p, send }: { p: Character; send: Send }) {
  return (
    <div className="status">
      <div>
        <Meter label="ОЗ" value={p.hp} max={p.maxHp} />
        <Meter label="РАД" value={p.rad} />
        <Meter label="Броня" value={protection(p, 'defense') * 100} />
      </div>
      <div className="mascot">
        <svg
          viewBox="0 0 260 240"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinejoin="round"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <g>
            <path d="M92 48c0-57 77-55 77 0l-3 23-22 16h-29L94 69Z" />
            <path d="M94 41q36-16 74 0M97 30q31-13 68 0M105 44l-6 10 5 7m51-17 6 10-5 7M120 12h20v15h-20z" />
            <circle cx="115" cy="50" r="11" />
            <circle cx="145" cy="50" r="11" />
            <path d="M112 47l-3 4m34-4-3 4m-18 17h16m-16 6h16M111 64q-18 8-11 34m49-34q18 8 11 34" />
            <circle cx="130" cy="71" r="13" />
            <path d="M108 81Q88 82 73 97L40 86l-8 20 44 19 23-9 5 38-25 55 31 12 20-40 20 40 31-12-25-55 5-38 23 9 44-19-8-20-33 11q-15-15-35-16M40 89L28 75Q19 68 23 81L8 78Q1 80 10 85L6 87Q3 96 33 104M220 89l12-14q9-7 5 6l15-3q7 2-2 7l4 2q3 9-27 17" />
            <path d="M48 89l-8 20m172-20 8 20M106 219l-5 13-38-11q2-14 17-11m74 9 5 13 38-11q-2-14-17-11M92 90l6 27m70-27-6 27m-58 24h52m-52 10h52M123 140h14v12h-14zM112 101h36v32h-36zM120 110h20m-20 7h20M90 190l29 10m51-10-29 10" />
          </g>
        </svg>
        <b>
          {p.name} · Ур. {p.level}
        </b>
      </div>
      <div>
        <Meter label="ОД" value={p.ap} max={p.maxAp} />
        <Meter label="Голод" value={p.hunger} />
        <Meter label="Жажда" value={p.thirst} />
      </div>
      <button
        className="med-btn"
        disabled={!p.bag.med || p.hp >= p.maxHp}
        onClick={() => send({ type: 'use', item: 'med' })}
      >
        Аптечка ({p.bag.med})
      </button>
    </div>
  )
}
function Atlas({ p, pin, mark }: { p: Character } & NavigationState) {
  const [center, pan] = useState<Point>({ x: p.x, y: p.y }),
    [span, scale] = useState(2200),
    [query, search] = useState('')
  const drag = useRef<{ x: number; y: number; cx: number; cy: number } | null>(null)
  const list = [...sites, { ...vault, ...roomById.get('vault')! }]
    .filter((s) => s.name.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => distance(a, p) - distance(b, p))
  const rect = [center.x - span * 0.7, center.y - span / 2, span * 1.4, span]
  const zoom = (factor: number) => scale((v) => clamp(v * factor, 500, 33000))
  const visible = [...sites, { ...vault, ...roomById.get('vault')! }].filter(
    (s) => Math.abs(center.x - s.x) < span * 0.74 && Math.abs(center.y - s.y) < span * 0.52,
  )
  return (
    <div className="split atlas">
      <div>
        <input placeholder="Поиск локаций" value={query} onChange={(e) => search(e.target.value)} />
        <div className="locs">
          {list.slice(0, 40).map((s) => (
            <button
              key={s.id}
              className={s.x === pin?.x && s.y === pin.y ? 'sel' : ''}
              onClick={() => {
                mark(s)
                pan(s)
                scale(1700)
              }}
            >
              {p.visited.includes(s.id) || s.kind === 'vault' ? '◆ ' : '◇ '}
              {s.name}
              <small>{Math.round(distance(s, p))} м</small>
            </button>
          ))}
          {!list.length && <p>Нет совпадений</p>}
        </div>
        <button onClick={() => mark(null)} disabled={!pin}>
          Снять метку
        </button>
      </div>
      <div className="mapDisplay">
        <svg
          viewBox={rect.join(' ')}
          preserveAspectRatio="none"
          onPointerDown={(e) => {
            drag.current = { x: e.clientX, y: e.clientY, cx: center.x, cy: center.y }
            e.currentTarget.setPointerCapture(e.pointerId)
          }}
          onPointerMove={(e) => {
            const d = drag.current
            if (!d) return
            const b = e.currentTarget.getBoundingClientRect()
            pan({
              x: clamp(d.cx + ((d.x - e.clientX) / b.width) * span * 1.4, -LIMIT, LIMIT),
              y: clamp(d.cy + ((d.y - e.clientY) / b.height) * span, -LIMIT, LIMIT),
            })
          }}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
          onWheel={(e) => zoom(e.deltaY < 0 ? 0.8 : 1.25)}
        >
          <defs>
            <pattern id="grid" width={CHUNK} height={CHUNK} patternUnits="userSpaceOnUse">
              <path
                d="M0 512V0H512"
                fill="none"
                stroke="currentColor"
                strokeWidth={span * 0.0016}
                opacity=".2"
              />
            </pattern>
          </defs>
          <rect
            x={-LIMIT}
            y={-LIMIT}
            width={LIMIT * 2}
            height={LIMIT * 2}
            fill="url(#grid)"
            stroke="currentColor"
            strokeWidth={span * 0.003}
          />
          {p.explored.map((k) => {
            const [a, b] = k.split(',').map(Number)
            return (
              <rect
                key={k}
                x={a * CHUNK}
                y={b * CHUNK}
                width={CHUNK}
                height={CHUNK}
                fill="currentColor"
                opacity=".14"
              />
            )
          })}
          <path
            d={roads.map(([a, b]) => 'M' + a.x + ' ' + a.y + 'L' + b.x + ' ' + b.y).join(' ')}
            fill="none"
            stroke="currentColor"
            opacity=".49"
            strokeWidth={span * 0.004}
          />
          {visible.map((s) => (
            <g key={s.id} transform={'translate(' + s.x + ',' + s.y + ')'}>
              {s.kind === 'town' || s.kind === 'vault' ? (
                <rect
                  x={-span * 0.017}
                  y={-span * 0.017}
                  width={span * 0.034}
                  height={span * 0.034}
                  fill={p.visited.includes(s.id) || s.kind === 'vault' ? 'currentColor' : 'var(--dark)'}
                  stroke="currentColor"
                  strokeWidth={span * 0.004}
                />
              ) : (
                <circle
                  r={span * 0.013}
                  strokeWidth={span * 0.004}
                  fill={p.visited.includes(s.id) ? 'currentColor' : 'var(--dark)'}
                  stroke="currentColor"
                />
              )}
              {((span < 4500 && (s.id !== 'vault' || span < 1800)) ||
                (span >= 4500 && (s.id === 'home' || cities.some((c) => c.id === s.id)))) && (
                <text
                  x="0"
                  y={-span * 0.04}
                  fontSize={span * (span < 4500 ? 0.044 : 0.033)}
                  fill="currentColor"
                  textAnchor="middle"
                >
                  {s.name}
                </text>
              )}
            </g>
          ))}
          {pin && (
            <path
              d={'M' + p.x + ' ' + p.y + 'L' + pin.x + ' ' + pin.y}
              stroke="currentColor"
              strokeDasharray={span * 0.02 + ' ' + span * 0.015}
              strokeWidth={span * 0.004}
            />
          )}
          <circle
            cx={p.x}
            cy={p.y}
            r={span * 0.022}
            fill="var(--g)"
            stroke="var(--dark)"
            strokeWidth={span * 0.007}
          />
          {pin && (
            <circle
              cx={pin.x}
              cy={pin.y}
              r={span * 0.033}
              stroke="#ffc64c"
              fill="none"
              strokeWidth={span * 0.008}
            />
          )}
        </svg>
        <div className="map-keys">
          <button aria-label="Увеличить" onClick={() => zoom(0.6)}>
            <Plus />
          </button>
          <button aria-label="Уменьшить" onClick={() => zoom(1.6)}>
            <Minus />
          </button>
          <button
            aria-label="К игроку"
            onClick={() => {
              pan(p)
              scale(2200)
            }}
          >
            <LocateFixed />
          </button>
        </div>
      </div>
    </div>
  )
}
function Inventory({ p, sub, send }: { p: Character; sub: number; send: Send }) {
  const [index, select] = useState(0)
  const list = itemKeys.filter((k) => p.bag[k] > 0 && category(k) === sub)
  const item = list[index] || list[0],
    craft = recipes[index]
  function action() {
    if (sub === 4) send({ type: 'make', recipe: index })
    else if (item) send({ type: 'use', item })
  }

  return (
    <div className="split equipment">
      <div className="scroll">
        {sub === 4
          ? recipes.map((r, i) => (
              <button onClick={() => select(i)} key={i} className={i === index ? 'sel' : ''}>
                {r.result ? goods[r.result].name : i === 3 ? 'Ремонт оружия' : 'Ремонт брони'}
              </button>
            ))
          : list.map((k, i) => (
              <button
                draggable
                onDragStart={(e) => {
                  select(i)
                  e.dataTransfer.setData('text/plain', k)
                }}
                onClick={() => select(i)}
                key={k}
                className={item === k ? 'sel' : ''}
              >
                {(k === p.weapon || k === p.suit) && '■ '}
                {goods[k].name} {p.bag[k] > 1 ? '(' + p.bag[k] + ')' : ''}
              </button>
            ))}
        {!list.length && sub !== 4 && <p>Здесь пока пусто.</p>}
      </div>
      <div
        className="detail scroll"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          const k = e.dataTransfer.getData('text/plain') as Item
          if (list.includes(k)) send({ type: 'use', item: k })
        }}
      >
        {sub === 4 ? <Wrench /> : <GearArt item={item} />}
        {sub === 4 ? (
          <>
            <p>Материалы</p>
            <p>{materials(craft)}</p>
            <button className="boxed" onClick={action}>
              {index < 3 ? 'Создать' : 'Починить'}
            </button>
          </>
        ) : (
          item && (
            <>
              <p>{goods[item].desc}</p>
              <small>
                ВЕС {goods[item].weight} · ЦЕНА {goods[item].cost}
              </small>
              {sub < 2 && <Meter label="ССТ" value={condition(p, item)} />}
              {item !== 'cloth' && item !== 'scrap' && (
                <button className="boxed" onClick={action} disabled={p.weapon === item}>
                  {p.weapon === item
                    ? 'В руках'
                    : p.suit === item
                      ? 'Снять'
                      : sub === 1
                        ? 'Надеть'
                        : sub === 0
                          ? 'Взять в руки'
                          : item === 'ammo'
                            ? 'Перезарядить'
                            : 'Использовать'}
                </button>
              )}
            </>
          )
        )}
      </div>
    </div>
  )
}
export function category(k: Item) {
  return isWeapon(k)
    ? 0
    : isSuit(k)
      ? 1
      : ['food', 'water', 'med', 'rad', 'stim', 'serum', 'gel', 'tea', 'soup', 'roll', 'beans'].includes(
            k,
          )
        ? 2
        : 3
}
function People({ frame, mark }: { frame: Frame; mark: NavigationState['mark'] }) {
  const [id, select] = useState('')
  const entries = frame.contacts
  const person = entries.find((c) => c.id === id) ?? entries[0]
  if (!person)
    return (
      <div className="scroll">
        <h3>Знакомые</h3>
        <p>Здесь появятся люди, с которыми вы говорили. Начните со связистки Миры Лис на Перегоне.</p>
      </div>
    )
  const story = locals[person.id]
  return (
    <div className="people">
      <div className="scroll">
        {entries.map((c) => (
          <button
            key={c.id}
            onClick={() => select(c.id)}
            className={'wide ' + (c.id === person.id ? 'sel' : '')}
          >
            {c.name}
            <small>{locals[c.id]?.job ?? c.role}</small>
          </button>
        ))}
      </div>
      <div className="scroll" key={person.id}>
        <h3>
          {person.name} · {clockText(frame.time)}
        </h3>
        <p>{person.activity}</p>
        <button className="boxed" onClick={() => mark(person)}>
          <MapPin /> Следить · {Math.round(distance(person, frame.me))} м
        </button>
        <p>Разговоров с вами · {person.visits}</p>
        {story && (
          <>
            <p>{story.bio}</p>
            <p>Цель · {story.wish}</p>
          </>
        )}
        <h3>Последние события</h3>
        {person.events.map((event, i) => (
          <p key={i}>{event}</p>
        ))}
      </div>
    </div>
  )
}
export default function PipBoy({
  frame,
  p,
  send,
  initial,
  close,
  mark,
  pin,
}: { frame: Frame; p: Character; send: Send; initial: number[]; close: () => void } & NavigationState) {
  const [main, page] = useState(initial[0]),
    [sub, tab] = useState(initial[1])
  const [station, tune] = useState(radio())
  const quest = objective(p, frame.near)
  function panel(): ReactNode {
    if (main === 1) return <Inventory key={sub} p={p} sub={sub} send={send} />
    if (main === 0)
      switch (sub) {
        case 0:
          return <Status p={p} send={send} />
        case 1:
          return (
            <div className="scroll attributes">
              {stats.map((s, i) => (
                <div key={s}>
                  <span>
                    {'SPECIAL'[i]} · {s}
                  </span>
                  <b>{p.special[i]}</b>
                  <small>{effects[i]}</small>
                </div>
              ))}
            </div>
          )
        case 2:
          return (
            <div className="scroll">
              {skills.map(([label, desc], i) => (
                <details key={label}>
                  <summary>
                    {p.tags.includes(i) ? '■ ' : '□ '}
                    {label} · {rating(p.special, p.tags, i)}
                  </summary>
                  <p>
                    {desc} {p.tags.includes(i) ? 'Активен.' : 'Не выбран.'}
                  </p>
                </details>
              ))}
            </div>
          )
        case 3:
          return (
            <div className="scroll">
              <p>Свободные очки · {p.level - p.perks.length - 1}</p>
              {perks.map((k, i) => (
                <button
                  key={i}
                  className="wide"
                  disabled={p.perks.includes(i) || p.level <= p.perks.length + 1}
                  onClick={() => send({ type: 'perk', perk: i })}
                >
                  {p.perks.includes(i) ? <Check /> : <Plus />} {k.name}
                  <small>{k.desc}</small>
                </button>
              ))}
            </div>
          )
        default:
          return (
            <div className="scroll">
              <h3>
                {p.name} · {p.faction}
              </h3>
              <div style={{ width: '5em', height: '5em', float: 'right' }}>
                <Portrait index={p.portrait} />
              </div>
              <p>
                {origins[p.origin]} · {p.survival ? 'Выживание' : 'Обычный режим'}
              </p>
              <p>Членство · {p.allegiance || 'Независимый'}</p>
              <p>Репутация на Перегоне · {p.rep}</p>
              <p>Пройдено · {Math.round(p.steps)} м</p>
              <p>
                Открыто мест · {p.visited.length} / {sites.length}
              </p>
              <p>Победы в бою · {p.kills}</p>
              <p>Тайники · {p.opened.length}</p>
            </div>
          )
      }
    switch (sub) {
      case 0:
        return (
          <Atlas p={p.room ? { ...p, x: outside(p).x, y: outside(p).y } : p} pin={pin} mark={mark} />
        )
      case 1:
        return (
          <div className="scroll">
            <h3>
              <Navigation /> {quest.title}
            </h3>
            <p>{quest.text}</p>
            {p.tracked && <p>{jobs.find((j) => j.id === p.tracked)?.intro}</p>}
            {p.tracked && (
              <button className="boxed" onClick={() => send({ type: 'track', id: '' })}>
                Вернуться к сюжету
              </button>
            )}
            <h3>
              Поручения · {jobs.filter((j) => p.jobs[j.id] === -1).length}/{jobs.length}
            </h3>
            {jobs.map((j) => (
              <button
                key={j.id}
                className={'wide ' + (p.tracked === j.id ? 'sel' : '')}
                disabled={!(p.jobs[j.id] > 0)}
                onClick={() => send({ type: 'track', id: j.id })}
              >
                {j.title}
                <small>{p.jobs[j.id] ? task(p, j) : 'Найти · ' + j.name}</small>
              </button>
            ))}
            {p.ending && <p>✓ Имена под водой</p>}
            {p.relay === 'accepted' && <p>Код Миры · 727</p>}
            {!p.room && quest.point && (
              <button
                className="boxed"
                onClick={() => {
                  mark(quest.point)
                  tab(0)
                }}
              >
                <MapPin /> На карте
              </button>
            )}
            {p.contract === 'accepted' && p.relay !== 'done' && (
              <p>Запас на утро · отдать 2 бутылки воды врачу.</p>
            )}
            {p.relay === 'done' && <p>✓ Голос в пыли</p>}
            {p.contract === 'done' && <p>✓ Запас на утро</p>}
            {(p.gate === 'toll' || p.gate === 'free') && <p>✓ Цена воды</p>}
          </div>
        )
      case 2:
        return (
          <div className="scroll">
            <h3>
              <Radio /> Радиоприёмник
            </h3>
            {stations.map(([s], i) => (
              <button
                key={s}
                className={'wide ' + (station === i + 1 ? 'sel' : '')}
                onClick={() => tune(radio(station === i + 1 ? 0 : i + 1))}
              >
                {station === i + 1 ? <Pause /> : <Play />} {s}
              </button>
            ))}
            <p>
              <Signal /> {station ? stations[station - 1][1] : 'Приёмник выключен.'}
            </p>
          </div>
        )
      case 3:
        return (
          <div className="scroll">
            {p.files.map((id) => (
              <details key={id}>
                <summary>{roomById.get(id)?.name}</summary>
                <p>{archiveText(id, p)}</p>
              </details>
            ))}
            {p.history.map((s, i) => (
              <p key={i}>
                <ChevronRight />
                {s}
              </p>
            ))}
          </div>
        )
      case 5:
        return (
          <People
            frame={frame}
            mark={(m) => {
              mark(m)
              tab(0)
            }}
          />
        )
      default:
        return (
          <div className="scroll">
            <h3>Полевой справочник</h3>
            <p>{arrival}</p>
            {archive.map(([name, body]) => (
              <details key={name}>
                <summary>{name}</summary>
                <p>{body}</p>
              </details>
            ))}
            <h3>Вступление во фракции</h3>
            {factions.map((f, i) => (
              <details key={f}>
                <summary>
                  {p.allegiance === f ? '■ ' : ''}
                  {f}
                </summary>
                <p>{introductions[i]}</p>
                <p>{factionPerks[i]}</p>
              </details>
            ))}
            <h3>В дороге</h3>
            <p>
              Караваны торговцев ходят в пять городов и обратно на Перегон. Для поездки выберите
              торговца, затем «Путешествие с караваном».
            </p>
            <p>
              Коснитесь маркера другого игрока или найдите его через L. Рядом с ним можно передать воду,
              аптечку, патроны или паёк.
            </p>
            <h3>Управление</h3>
            <p>
              WASD или стрелки — идти. Shift — бежать. Коснитесь точки назначения или ведите левый
              джойстик. Для бега тяните за край круга. Справа удерживайте прицел для огня. Круговая
              стрелка перезаряжает оружие, плюс применяет аптечку.
            </p>
            <p>
              Нажмите E вблизи маркера или выберите его на карте. Жёлтый ромб ведёт к цели, красный крест
              отмечает угрозу.
            </p>
            <p>
              Пробел — вести огонь по ближайшему врагу. V — выбор зоны. L — маркеры рядом. Обыск у знака
              †. A — взять всё, E — выйти. R — перезарядить. Цельтесь в лапы, чтобы отсрочить атаку. 1 /
              2 / 3 — аптечка, вода, еда.
            </p>
            <p>
              Поиск в карте находит места по названию. Перетащите карту для обзора. Ромб рядом с
              посещённым местом закрашен.
            </p>
            <p>Enter — местный чат. F5 — сохранение. Мир продолжает жить, пока терминал открыт.</p>
          </div>
        )
    }
  }
  return (
    <div className="pip-wrap" role="dialog" aria-label="Пип-Бой">
      <section className="device">
        <div className="screen crt">
          <header>
            <b>{['СТАТ', 'СНАР', 'ИНФО'][main]}</b>
            {main === 1 ? (
              <>
                <span>
                  ВЕС {weight(p)}/{capacity(p)}
                </span>
                <span>БР {Math.round(protection(p, 'defense') * 100)}</span>
                <span>КР {p.caps}</span>
              </>
            ) : (
              <>
                <span>УР {p.level}</span>
                <span>
                  ОЗ {Math.ceil(p.hp)}/{p.maxHp}
                </span>
                <span>
                  ОД {Math.floor(p.ap)}/{p.maxAp}
                </span>
                <span>
                  ОО {p.xp}/{p.level * 100}
                </span>
              </>
            )}
          </header>
          <article key={main + '-' + sub}>{panel()}</article>
          <footer>
            {tabs[main].map((s, i) => (
              <button key={s} className={sub === i ? 'boxed' : ''} onClick={() => tab(i)}>
                {s}
              </button>
            ))}
          </footer>
        </div>
        <nav className="hardware">
          {['СТАТ', 'СНАР', 'ИНФО'].map((s, i) => (
            <button
              key={s}
              className={main === i ? 'lit' : ''}
              onClick={() => {
                page(i)
                tab(0)
                tone(211, 0.2)
              }}
            >
              {s}
              <i />
            </button>
          ))}
        </nav>
        <button className="shut" aria-label="Закрыть Пип-Бой" onClick={close}>
          <X size="1.25em" />
        </button>
      </section>
    </div>
  )
}
