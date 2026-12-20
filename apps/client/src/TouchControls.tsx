import { useEffect, useRef, type PointerEvent } from 'react'
import { ScanLine, RotateCw, Crosshair, Plus } from 'lucide-react'
import type { Point } from '../../../packages/shared'

export type Stick = Point & { sprint: boolean }
export function TouchControls({
  move,
  fire,
  reload,
  heal,
  aim,
  ready,
  heals,
}: {
  move: (input: Stick | null) => void
  fire: (down: boolean) => void
  reload: () => void
  heal: () => void
  aim: () => void
  ready: boolean
  heals: number
}) {
  const pad = useRef<HTMLButtonElement>(null)
  const id = useRef<number | null>(null)
  const trigger = useRef<number | null>(null)
  function release() {
    id.current = null
    if (pad.current) pad.current.style.removeProperty('--offset')
    move(null)
  }
  function cease() {
    trigger.current = null
    fire(false)
  }
  function tilt(e: PointerEvent<HTMLButtonElement>) {
    if (e.pointerId !== id.current) return
    const b = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - b.left - b.width / 2,
      y = e.clientY - b.top - b.height / 2
    const length = Math.hypot(x, y),
      range = b.width * 0.32
    const amount = Math.min(range, length) / Math.max(1, length)
    e.currentTarget.style.setProperty('--offset', 'translate(' + x * amount + 'px,' + y * amount + 'px)')
    move(length < 7 ? null : { x: x / length, y: y / length, sprint: length > b.width * 0.43 })
  }
  useEffect(() => {
    function reset() {
      release()
      cease()
    }
    window.addEventListener('blur', reset)
    window.addEventListener('resize', reset)
    document.addEventListener('visibilitychange', reset)
    return () => {
      reset()
      window.removeEventListener('blur', reset)
      window.removeEventListener('resize', reset)
      document.removeEventListener('visibilitychange', reset)
    }
  }, [])
  return (
    <div className="touch-controls" onContextMenu={(e) => e.preventDefault()}>
      <button
        className="stick"
        aria-label="Джойстик движения"
        ref={pad}
        onPointerDown={(e) => {
          if (id.current !== null) return
          id.current = e.pointerId
          e.currentTarget.setPointerCapture(e.pointerId)
          tilt(e)
        }}
        onPointerMove={tilt}
        onLostPointerCapture={(e) => {
          if (e.pointerId === id.current) release()
        }}
        onPointerUp={(e) => {
          if (e.pointerId === id.current) release()
        }}
        onPointerCancel={release}
      >
        <i />
      </button>
      <div className="touch-combat">
        <button className="first-aid" aria-label="Применить аптечку" disabled={!heals} onClick={heal}>
          <Plus />
          {heals}
        </button>
        <button className="reload" aria-label="Перезарядить" onClick={reload}>
          <RotateCw />
        </button>
        <button className="touch-aim" aria-label="Выбор зоны" onClick={aim}>
          <ScanLine />
        </button>
        <button
          className={'trigger' + (ready ? ' ready' : '')}
          aria-label="Вести огонь"
          onPointerDown={(e) => {
            if (trigger.current !== null) return
            trigger.current = e.pointerId
            e.currentTarget.setPointerCapture(e.pointerId)
            fire(true)
          }}
          onLostPointerCapture={(e) => {
            if (e.pointerId === trigger.current) cease()
          }}
          onPointerUp={(e) => {
            if (e.pointerId === trigger.current) cease()
          }}
          onPointerCancel={cease}
        >
          <Crosshair />
        </button>
      </div>
    </div>
  )
}
