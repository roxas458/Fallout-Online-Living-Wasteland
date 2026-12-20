import { useLayoutEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, ArrowLeft, ArrowRight } from 'lucide-react'
import type { Character, Loot as Pile } from '../../../packages/shared'
import { type Item, itemKeys, goods } from '../../../packages/content'
import { suits, weapons } from '../../../packages/content/gear'
import { isWeapon, isSuit, capacity, weight } from '../../../packages/inventory'
import type { Command } from '../../../packages/network'
import { GearArt } from './GearArt'
import { category } from './PipBoy'
import './loot.css'

export default function Loot({
  p,
  pile,
  name,
  send,
}: {
  p: Character
  pile: Pile
  name: string
  send: (c: Command) => void
}) {
  const [take, side] = useState(true),
    [selected, select] = useState<Item>('leather')
  const [kinds, filter] = useState([-1, -1])
  const lists = [p.bag, pile.bag].map((bag, i) =>
    itemKeys
      .filter((k) => bag[k] && (kinds[i] === -1 || category(k) === kinds[i]))
      .sort((a, b) => category(a) - category(b)),
  )
  const list = lists[+take],
    item = list.includes(selected) ? selected : list[0]
  const move = (k: Item | 'all', right: boolean) => send({ type: 'transfer', item: k, take: right })
  const close = () => send({ type: 'close' })
  function section(right: boolean) {
    const i = +right,
      kind = kinds[i]
    const label = kind === -1 ? (right ? name : 'СНАР') : ['Оружие', 'Броня', 'Помощь', 'Разное'][kind]
    const rows = lists[i],
      inv = right ? pile.bag : p.bag
    function rotate(dir: number) {
      filter(kinds.map((n, j) => (j === i ? ((n + 1 + dir + 5) % 5) - 1 : n)))
      side(right)
    }
    return (
      <fieldset>
        <legend>
          <button aria-label={'Назад · ' + label} onClick={() => rotate(-1)}>
            <ChevronLeft />
          </button>
          {label}
          <button aria-label={'Далее · ' + label} onClick={() => rotate(1)}>
            <ChevronRight />
          </button>
        </legend>
        <div className="load">{!right && 'Вес  ' + weight(p) + ' / ' + capacity(p)}</div>
        <div className="loot-list">
          {rows.map((k) => (
            <button
              key={k}
              className={take === right && item === k ? 'focus' : ''}
              onMouseEnter={() => {
                side(right)
                select(k)
              }}
              onFocus={() => {
                side(right)
                select(k)
              }}
              onClick={() => move(k, right)}
            >
              <b>{!right && (p.suit === k || p.weapon === k) ? '▪' : ''}</b>
              {goods[k].name}
              {inv[k] > 1 ? ' (' + inv[k] + ')' : ''}
            </button>
          ))}
          {!rows.length && <p>Пусто</p>}
        </div>
      </fieldset>
    )
  }
  useLayoutEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (e.repeat) return
      if (e.code === 'KeyE') close()
      if (e.code === 'KeyA') move('all', true)
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') side(e.key === 'ArrowRight')
      if (e.key === 'Enter' && item) {
        e.preventDefault()
        move(item, take)
      }
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault()
        if (!item) return
        const next = (list.indexOf(item) + (e.key === 'ArrowUp' ? -1 : 1) + list.length) % list.length
        select(list[next])
        document
          .querySelectorAll('.loot-list')
          [+take]?.querySelectorAll('button')
          [next]?.scrollIntoView({ block: 'nearest' })
      }
    }
    window.addEventListener('keydown', keys)
    return () => window.removeEventListener('keydown', keys)
  })

  const percent = item ? 100 - ((take ? pile : p).wear[item] || 0) : 0
  return (
    <div className="loot-back" role="dialog" aria-label={'Обыск · ' + name}>
      <section className="loot-panel">
        {section(false)}
        <button
          aria-label="Перенести"
          className="move-item"
          disabled={!item}
          onClick={() => move(item, take)}
        >
          {take ? <ArrowLeft /> : <ArrowRight />}
        </button>
        {section(true)}
        <div className="loot-detail">
          <GearArt item={item} />
          <div>
            {item && (
              <>
                <div className="props">
                  {isSuit(item) ? (
                    <span>
                      СУ <b>{suits[item].defense}</b>
                    </span>
                  ) : isWeapon(item) ? (
                    <span>
                      УРН <b>{weapons[item].damage}</b>
                    </span>
                  ) : null}
                  <span>
                    ВЕС <b>{goods[item].weight}</b>
                  </span>
                  <span>
                    СТО <b>{goods[item].cost}</b>
                  </span>
                  {(isSuit(item) || isWeapon(item)) && (
                    <span>
                      ССТ{' '}
                      <i>
                        <i style={{ width: percent + '%' }} />
                      </i>
                    </span>
                  )}
                </div>
                <p>{goods[item].desc}</p>
              </>
            )}
          </div>
          <div className="loot-actions">
            <button onClick={() => move('all', true)}>
              Взять всё <b>A)</b>
            </button>
            <button onClick={close}>
              Выйти <b>E)</b>
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}
