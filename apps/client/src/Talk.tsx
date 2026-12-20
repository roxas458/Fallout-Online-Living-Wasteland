import Loot from './Loot'
import { useLayoutEffect, useEffect, useState } from 'react'
import { ArrowLeft, ChevronRight, Lock } from 'lucide-react'
import type { Command } from '../../../packages/network'
import type { Character, Dialog, Marker } from '../../../packages/shared'
import { itemKeys, goods } from '../../../packages/content'
import { price } from '../../../packages/economy'
import { weight, capacity } from '../../../packages/inventory'
import { category } from './PipBoy'
import { tone } from './audio'

export default function Talk({
  dialog: d,
  send,
  p,
  npc,
}: {
  dialog: Dialog
  send: (c: Command) => void
  p: Character
  npc?: Marker
}) {
  const [active, choose] = useState(0),
    [filter, show] = useState(2)
  const answer = (id: string) => send({ type: 'answer', id })
  const stock = d.shop
  useEffect(() => {
    choose(0)
    tone(320, 0.15)
  }, [d.body])
  useLayoutEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (stock || d.loot) return
      const n = d.options.length
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        choose((i) => (i + (e.key === 'ArrowDown' ? 1 : -1) + n) % n)
        tone()
      }
      const i = e.key === 'Enter' ? active : Number(e.key) - 1
      if (d.options[i] && !d.options[i].locked) {
        e.preventDefault()
        answer(d.options[i].id)
      }
    }
    window.addEventListener('keydown', keys)
    return () => window.removeEventListener('keydown', keys)
  })
  if (d.loot) return <Loot p={p} name={d.title} pile={d.loot} send={send} />
  if (stock)
    return (
      <div className="veil">
        <section className="panel store" role="dialog" aria-label="Торговля">
          <h2>{d.title}</h2>
          <div className="inner">
            <h3>
              Торговля{' '}
              <span>
                {p.caps} кр. · {weight(p)}/{capacity(p)} кг
              </span>
            </h3>
            <div className="categories">
              {['Оружие', 'Броня', 'Помощь', 'Разное'].map((s, i) => (
                <button key={i} className={filter === i ? 'sel' : ''} onClick={() => show(i)}>
                  {s}
                </button>
              ))}
            </div>
            <div className="market">
              {itemKeys
                .filter((k) => category(k) === filter)
                .map((k) => (
                  <div key={k}>
                    <span>
                      {goods[k].name} ×{stock[k]}{' '}
                      <small>
                        {goods[k].desc} · {goods[k].weight} кг
                      </small>
                      <small>У вас · {p.bag[k]}</small>
                    </span>
                    <button
                      disabled={
                        !stock[k] || p.caps < price(p, k, stock[k], true) || (filter < 2 && !!p.bag[k])
                      }
                      onClick={() => send({ type: 'trade', item: k, buy: true })}
                    >
                      Купить
                      <br />
                      {price(p, k, stock[k], true)}
                    </button>
                    <button
                      disabled={!p.bag[k] || p.suit === k || p.weapon === k}
                      onClick={() => send({ type: 'trade', item: k, buy: false })}
                    >
                      Продать
                      <br />
                      {price(p, k, stock[k], false)}
                    </button>
                  </div>
                ))}
            </div>
            <button className="back" onClick={() => answer('root')}>
              <ArrowLeft />К разговору
            </button>
          </div>
        </section>
      </div>
    )
  const [name, role] = d.title.split(' · ')
  return (
    <div className={'talk ' + (d.target ? 'battle' : '')} role="dialog" aria-label={d.title}>
      <div className="speaker">
        {d.target ? d.title : name}
        <small>
          {d.target
            ? Math.ceil(npc?.hp || 0) + ' ОЗ · ' + p.ammo + ' патр. · ' + Math.floor(p.ap) + ' ОД'
            : role}
        </small>
      </div>
      <div className="replies">
        <p>{d.body}</p>
        <div className="answers">
          {d.options.map((o, i) => (
            <button
              disabled={o.locked}
              onMouseEnter={() => choose(i)}
              key={o.id}
              className={i === active ? 'chosen' : ''}
              onClick={() => answer(o.id)}
            >
              {i === active && <ChevronRight />}
              {o.locked && <Lock size="0.8em" />} {o.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
