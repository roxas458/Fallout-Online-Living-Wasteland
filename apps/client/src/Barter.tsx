import { useState, useLayoutEffect } from 'react'
import { ArrowRightLeft, ArrowLeft, ArrowRight } from 'lucide-react'
import type { Character, Bag } from '../../../packages/shared'
import { goods, itemKeys, type Item } from '../../../packages/content'
import { gear } from '../../../packages/content/gear'
import { weight, capacity } from '../../../packages/inventory'
import type { Command } from '../../../packages/network'
import { quote, price } from '../../../packages/economy'
import { category } from './PipBoy'
import { GearArt } from './GearArt'
import './barter.css'
export default function Barter({
  p,
  stock,
  name,
  send,
}: {
  p: Character
  stock: Bag
  name: string
  send: (c: Command) => void
}) {
  const [amount, change] = useState<Partial<Bag>>({})
  const [active, focus] = useState<Item>('med'),
    [kind, filter] = useState(2)
  const lines = itemKeys.filter((k) => amount[k]).map((k) => ({ item: k, qty: amount[k]! }))
  const { total, error } = quote(p, stock, lines)
  const accept = () => {
    if (!error) send({ type: 'barter', total, lines })
  }
  const quit = () => send({ type: 'answer', id: 'root' })
  useLayoutEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.repeat) return
      if (e.code === 'KeyA') accept()
      if (e.code === 'KeyX') quit()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  function column(buy: boolean) {
    const sign = buy ? 1 : -1
    const list = itemKeys.filter(
      (k) => category(k) === kind && (buy ? stock[k] : p.bag[k]) - (amount[k] || 0) * sign > 0,
    )
    return (
      <fieldset>
        <legend>{buy ? name : 'СНАР'}</legend>
        <span className="load">
          {buy
            ? 'На складе · ' + list.length
            : 'Крыш. ' + p.caps + ' · ' + weight(p) + '/' + capacity(p) + ' кг'}
        </span>
        <div className="loot-list">
          {list.map((k) => {
            const n = amount[k] || 0,
              qty = (buy ? stock[k] : p.bag[k]) - n * sign
            const cost = price(p, k, stock[k] - n, buy)
            const worn = p.weapon === k || p.suit === k
            return (
              <button
                key={k}
                className={k === active ? 'focus' : ''}
                aria-label={(buy ? 'Купить ' : 'Продать ') + goods[k].name}
                onMouseEnter={() => focus(k)}
                disabled={
                  Math.abs(n + sign) > 20 || (!buy && worn) || (buy && k in gear && p.bag[k] + n >= 1)
                }
                onClick={() => {
                  focus(k)
                  change({ ...amount, [k]: n + sign })
                }}
              >
                <span>
                  {worn ? '■ ' : n ? '◇ ' : ''}
                  {goods[k].name}
                  {qty > 1 ? ' (' + qty + ')' : ''}
                </span>
                <b>{cost}</b>
              </button>
            )
          })}
          {!list.length && <p>Пусто</p>}
        </div>
      </fieldset>
    )
  }
  return (
    <div className="loot-back" role="dialog" aria-label="Торговля">
      <div className="trade-board">
        <nav>
          {['Оружие', 'Броня', 'Помощь', 'Разное'].map((s, i) => (
            <button key={s} onClick={() => filter(i)} className={i === kind ? 'picked' : ''}>
              {s}
            </button>
          ))}
        </nav>
        <div className="loot-panel">
          {column(false)}
          <div className="balance">
            {total === 0 ? <ArrowRightLeft /> : total > 0 ? <ArrowRight /> : <ArrowLeft />}
            <b>{Math.abs(total)}</b>
            <small>Крыш.</small>
          </div>
          {column(true)}
          <div className="loot-detail">
            <GearArt item={active} />
            <div className="offer">
              <strong>
                {goods[active].name} · {goods[active].weight} кг
              </strong>
              <p>{goods[active].desc}</p>
              <small>
                {lines.length
                  ? lines
                      .map(({ item, qty }) => (qty > 0 ? '+' : '') + qty + ' ' + goods[item].name)
                      .join(' · ')
                  : 'Выберите товары с обеих сторон.'}
              </small>
              {lines.length > 0 && (
                <p>{error || (total >= 0 ? 'К оплате ' : 'К получению ') + Math.abs(total) + ' кр.'}</p>
              )}
            </div>
            <div className="loot-actions">
              <button disabled={!!error} onClick={accept}>
                Принять A)
              </button>
              <button onClick={() => change({})} disabled={!lines.length}>
                Сброс
              </button>
              <button onClick={quit}>Выйти X)</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
