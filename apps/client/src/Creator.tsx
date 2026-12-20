import { useState, useLayoutEffect, useRef } from 'react'
import { ChevronLeft, ChevronRight, Check, Plus, Minus, RotateCcw } from 'lucide-react'
import { stats, effects, colors, presets } from '../../../packages/content'
import { skills, rating, origins } from '../../../packages/content/skills'
import { arrival, prologue } from '../../../packages/content/story'
import type { Creation } from '../../../packages/network'
import './creator.css'

export function Portrait({ index }: { index: number }) {
  return (
    <div
      className="id-photo"
      style={{ backgroundPosition: (index % 3) * 50 + '% ' + (index > 2 ? 100 : 0) + '%' }}
    />
  )
}
export default function Creator({
  submit,
  cancel,
  error,
  busy,
  register,
}: {
  submit: (v: Creation) => void
  cancel: () => void
  error: string
  busy: boolean
  register?: () => void
}) {
  const [step, page] = useState(0),
    [portrait, face] = useState(0),
    [origin, past] = useState(0),
    [survival, mode] = useState(false)
  const [name, nick] = useState(''),
    [special, assign] = useState(presets.Разведчик),
    [color, paint] = useState(colors[0])
  const [tags, setTags] = useState([3, 5, 8]),
    [highlight, focus] = useState(8)
  const points = 40 - special.reduce((n, a) => a + n, 0)
  const valid = name.trim().length > 1 && points === 0 && tags.length === 3
  const cycle = (d: number) => face((portrait + d + 6) % 6)
  const change = (i: number, d: number) => assign(special.map((v, k) => (k === i ? v + d : v)))
  const scroll = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    scroll.current?.scrollTo(0, 0)
  }, [step])
  return (
    <main ref={scroll} className="birth" role="dialog" aria-label="Создание персонажа">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (step < 2) page(step + 1)
          else if (valid)
            submit({ name, color, special, faction: 'Вольные', portrait, origin, tags, survival })
        }}
      >
        {step === 0 ? (
          <section className="projector">
            <div className="photo-area">
              <div className="lens">
                <Portrait index={portrait} />
                <span>47 · ЛИЧНОЕ ДЕЛО</span>
              </div>
              <div className="face-controls">
                <button type="button" aria-label="Предыдущий облик" onClick={() => cycle(-1)}>
                  <ChevronLeft />
                </button>
                {Array.from({ length: 6 }, (_, i) => (
                  <button
                    type="button"
                    key={i}
                    className={portrait === i ? 'on' : ''}
                    aria-label={'Облик ' + (i + 1)}
                    onClick={() => face(i)}
                  >
                    <i />
                  </button>
                ))}
                <button type="button" aria-label="Следующий облик" onClick={() => cycle(1)}>
                  <ChevronRight />
                </button>
              </div>
            </div>
            <div className="bio-panel">
              <div className="engraved">
                ГЕННЫЙ ПРОЕКТОР <em>М-47</em>
              </div>
              <div className="birth-screen crt">
                <strong>01 / 03 · ЛИЧНОСТЬ</strong>
                <label>
                  Позывной
                  <input
                    autoComplete="off"
                    placeholder="Имя персонажа"
                    value={name}
                    onChange={(e) => nick(e.target.value)}
                    minLength={2}
                    maxLength={20}
                    required
                    pattern="[\p{L}0-9 _\-]+"
                  />
                </label>
                <div className="bio-choices">
                  {origins.map((s, i) => (
                    <button type="button" key={s} onClick={() => past(i)} aria-pressed={i === origin}>
                      {s}
                    </button>
                  ))}
                </div>
                <small>
                  {
                    [
                      'Допуск к системам убежища',
                      'Две дополнительные аптечки',
                      'Запись из мастерской Перегона',
                    ][origin]
                  }
                </small>
                <div className="dots">
                  {colors.map((c, i) => (
                    <button
                      type="button"
                      key={c}
                      aria-label={'Цвет ' + (i + 1)}
                      onClick={() => paint(c)}
                      style={{ color: c }}
                    >
                      {color === c ? '◉' : '●'}
                    </button>
                  ))}
                </div>
                <label className="hard">
                  <input type="checkbox" checked={survival} onChange={(e) => mode(e.target.checked)} />
                  Выживание
                </label>
                <small>
                  {survival
                    ? 'Голод и жажда ×5. Облучение ×1,5. Спасение до 30 кр.'
                    : 'Обычный режим · мягкие условия'}
                </small>
                <div className="birth-steps">
                  <button type="button" onClick={cancel}>
                    Назад
                  </button>
                  <button type="submit">
                    Вперёд <ChevronRight />
                  </button>
                </div>
              </div>
            </div>
          </section>
        ) : (
          <section className="tag-sheet">
            <fieldset>
              <legend>
                {step === 1
                  ? 'S.P.E.C.I.A.L. · осталось ' + points
                  : 'НАВЫКИ · ' + tags.length + '/3 выбрано'}
              </legend>
              <div className="tag-grid">
                {step === 1 ? (
                  <div className="attribute-list">
                    {Object.entries(presets).map(([label, arr]) => (
                      <button
                        type="button"
                        className={special === arr ? 'on' : ''}
                        onClick={() => assign(arr)}
                        key={label}
                      >
                        {label}
                      </button>
                    ))}
                    {stats.map((s, i) => (
                      <div key={s}>
                        <span>
                          {s}
                          <small>{effects[i]}</small>
                        </span>
                        <button
                          aria-label={s + ' минус'}
                          type="button"
                          disabled={special[i] <= 1}
                          onClick={() => change(i, -1)}
                        >
                          <Minus />
                        </button>
                        {special[i]}
                        <button
                          type="button"
                          aria-label={s + ' плюс'}
                          disabled={!points || special[i] >= 10}
                          onClick={() => change(i, 1)}
                        >
                          <Plus />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="skill-list">
                    {skills.map(([label], i) => (
                      <button
                        type="button"
                        key={label}
                        aria-pressed={tags.includes(i)}
                        onFocus={() => focus(i)}
                        onMouseEnter={() => focus(i)}
                        className={i === highlight ? 'on' : ''}
                        onClick={() => {
                          focus(i)
                          setTags(
                            tags.includes(i)
                              ? tags.filter((t) => t !== i)
                              : tags.length < 3
                                ? [...tags, i]
                                : tags,
                          )
                        }}
                      >
                        <span>{label}</span>
                        <b>{rating(special, tags, i)}</b>
                      </button>
                    ))}
                  </div>
                )}
                <div className="skill-bio">
                  {step === 1 ? (
                    <>
                      <strong>{arrival}</strong>
                      <p>{prologue}</p>
                    </>
                  ) : (
                    <>
                      <div className="tag-symbol">{String(highlight + 1).padStart(2, '0')}</div>
                      <strong>{skills[highlight][0]}</strong>
                      <p>{skills[highlight][1]}</p>
                      <small>
                        Выберите ровно три навыка. Чтобы заменить один, сначала снимите с него отметку.
                      </small>
                      <button type="button" onClick={() => setTags([])}>
                        <RotateCcw size={17} /> Сброс
                      </button>
                    </>
                  )}
                  {error && <p role="alert">{error}</p>}
                  {step === 2 && import.meta.env.VITE_DEMO === '1' && (
                    <small>Демоверсия. При остановке сервера персонажи и аккаунты удаляются.</small>
                  )}
                  {register && step === 2 && (
                    <button type="button" onClick={register}>
                      Создать аккаунт
                    </button>
                  )}
                </div>
              </div>
              <div className="birth-steps">
                <button type="button" onClick={() => page(step - 1)}>
                  Назад
                </button>
                <button type="submit" disabled={busy || !!points || (step === 2 && !valid)}>
                  {step === 1 ? 'Навыки' : 'Начать в убежище'} <ChevronRight />
                </button>
              </div>
            </fieldset>
          </section>
        )}
      </form>
    </main>
  )
}
