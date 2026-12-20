import { useLayoutEffect, useEffect, useState, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  RadioTower,
  ChevronRight,
  Power,
  ArrowLeft,
  Minus,
  Plus,
  Check,
  LockKeyhole,
} from 'lucide-react'
import { arrival, prologue } from '../../../packages/content/story'
import type { Account } from '../../../packages/shared'
import { colors, stats, presets, effects, factions } from '../../../packages/content'
import { api } from './link'
import { apply, settings, soundEvents, tone } from './audio'
import '@fontsource/anton/latin-400.css'
import '@fontsource/roboto-condensed/latin-400.css'
import '@fontsource/roboto-condensed/cyrillic-400.css'
import '@fontsource/roboto-condensed/latin-600.css'
import '@fontsource/roboto-condensed/cyrillic-600.css'
import '@fontsource/ibm-plex-mono/latin-500.css'
import '@fontsource/ibm-plex-mono/cyrillic-500.css'
import './style.css'

const demo = import.meta.env.VITE_DEMO === '1'
const Game = lazy(() => import('./Game'))
type Screen = 'menu' | 'new' | 'load' | 'settings' | 'team' | 'quit' | 'off' | 'login' | 'register'
const headings = {
  menu: '',
  new: 'Новый персонаж',
  load: 'Загрузить игру',
  settings: 'Настройки',
  team: 'Команда',
  quit: 'Завершение сеанса',
  off: '',
  login: 'Вход',
  register: 'Регистрация',
}
const blank: Account = { profiles: [], login: null, online: 0 }

function Title() {
  return (
    <div className="brand" role="img" aria-label="Fallout Online — Living Wasteland">
      <svg viewBox="0 0 500 206" width="100%" aria-hidden="true">
        <defs>
          <filter id="wear" x="-4%" y="-8%" width="108%" height="116%" colorInterpolationFilters="sRGB">
            <feTurbulence
              type="fractalNoise"
              baseFrequency=".19 .17"
              numOctaves="4"
              seed="38"
              result="noise"
            />
            <feColorMatrix
              in="noise"
              type="matrix"
              values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  7 0 0 0 -1.73"
              result="dots"
            />
            <feComposite in="SourceGraphic" in2="dots" operator="in" result="worn" />
            <feDisplacementMap
              in="worn"
              in2="noise"
              scale="4"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
          <linearGradient id="cream" x2="0" y2="1">
            <stop stopColor="#ffffdb" />
            <stop offset="1" stopColor="#cbd495" />
          </linearGradient>
        </defs>
        <g filter="url(#wear)" fill="url(#cream)">
          <text
            x="0"
            y="126"
            fontFamily="Anton"
            fontSize="140"
            textLength="500"
            lengthAdjust="spacingAndGlyphs"
          >
            FALLOUT
          </text>
        </g>
        <g fill="#e6ecb0">
          <path d="M5 163H136L155 167H5ZM495 163H364L345 167H495Z" />
          <path
            d="m125 155 3.3 7 8 .8-6 5.2 1.8 7.7-7.1-4-7.1 4 1.8-7.7-6-5.2 8-.8z"
            transform="translate(30)"
          />
          <path
            d="m125 155 3.3 7 8 .8-6 5.2 1.8 7.7-7.1-4-7.1 4 1.8-7.7-6-5.2 8-.8z"
            transform="translate(220)"
          />
          <text
            x="254"
            y="178"
            fontFamily="Roboto Condensed"
            fontWeight="600"
            fontSize="36"
            letterSpacing="9"
            textAnchor="middle"
          >
            ONLINE
          </text>
        </g>
      </svg>
      <div>LIVING WASTELAND</div>
    </div>
  )
}
function Settings({ change }: { change: () => void }) {
  return (
    <div className="settings">
      <label>
        Громкость{' '}
        <input
          aria-label="Громкость"
          type="range"
          min="0"
          max="100"
          value={settings.volume}
          onChange={(e) => {
            settings.volume = +e.target.value
            change()
            tone()
          }}
        />{' '}
        {settings.volume}%
      </label>
      <button
        onClick={() => {
          settings.lines = !settings.lines
          change()
        }}
      >
        Эффект ЭЛТ <b>{settings.lines ? 'Вкл' : 'Выкл'}</b>
      </button>
      <button
        onClick={() => {
          settings.amber = !settings.amber
          change()
        }}
      >
        Цвет интерфейса <b>{settings.amber ? 'Янтарный' : 'Зелёный'}</b>
      </button>
      <h3>Управление</h3>
      <dl>
        {[
          ['WASD / Стрелки', 'Идти'],
          ['Shift', 'Бежать'],
          ['E / Клик', 'Действие'],
          ['Tab / I / M / J', 'Пип-Бой / Вещи / Карта / Цели'],
          ['Пробел', 'Стрелять'],
          ['V / R', 'Прицел / Перезарядка'],
          ['L', 'Ближайшие объекты'],
          ['1 / 2 / 3', 'Аптечка / Вода / Еда'],
          ['Enter / Esc', 'Чат / Меню'],
          ['F5', 'Сохранить'],
        ].map(([key, v]) => (
          <div key={key}>
            <dt>{key}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

function App() {
  const [screen, set] = useState<Screen>('menu'),
    [active, focus] = useState(1),
    [account, update] = useState(blank)
  const [game, play] = useState(''),
    [network, online] = useState(false),
    [busy, wait] = useState(false),
    [error, warn] = useState('')
  const [name, nick] = useState(''),
    [login, user] = useState(''),
    [password, pass] = useState('')
  const [special, assign] = useState(presets.Разведчик),
    [color, paint] = useState(colors[0]),
    [faction, join] = useState(factions[0])
  const [full, fullscreen] = useState(!!document.fullscreenElement),
    [, refresh] = useState(0)
  const change = () => {
    apply()
    refresh((x) => x + 1)
  }
  const go = (s: Screen) => {
    warn('')
    set(s)
  }
  const profiles = account.profiles
  const left = 40 - special.reduce((s, n) => s + n, 0)
  useEffect(() => {
    if (game) return
    let valid = true
    const check = () =>
      api<Account>('me')
        .then((a) => {
          if (valid) {
            update(a)
            online(true)
          }
        })
        .catch(() => {
          if (valid) online(false)
        })
    void check()
    const t = setInterval(check, 12000)
    const resize = () => fullscreen(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', resize)
    return () => {
      valid = false
      clearInterval(t)
      document.removeEventListener('fullscreenchange', resize)
    }
  }, [game, screen])
  useEffect(() => {
    focus(profiles.length ? 0 : 1)
  }, [!!profiles.length, game])
  const select = (index: number) => {
    if (index === 0 && profiles[0]) play(profiles[0].id)
    else if (index > 0) go((['menu', 'new', 'load', 'settings', 'team', 'quit'] as const)[index])
  }
  useLayoutEffect(() => {
    if (game) return
    const keys = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        go('menu')
        return
      }
      if (screen !== 'menu') return
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        const first = profiles.length ? 0 : 1
        focus((x) => first + ((x - first + (e.key === 'ArrowDown' ? 1 : -1) + 6 - first) % (6 - first)))
        tone()
      } else if (
        e.key === 'Enter' &&
        (!(e.target instanceof HTMLButtonElement) || e.target.closest('nav'))
      ) {
        e.preventDefault()
        select(active)
      }
    }
    window.addEventListener('keydown', keys)
    return () => window.removeEventListener('keydown', keys)
  })
  async function submit(action: 'characters' | 'login' | 'register' | 'logout') {
    if (busy) return
    wait(true)
    warn('')
    try {
      const a = await api<Account>(
        action,
        action === 'characters' ? { name, color, faction, special } : { login, password },
      )
      update(a)
      pass('')
      if (action === 'characters') {
        nick('')
        play(a.profiles[0].id)
        go('menu')
      } else
        go(action === 'logout' ? 'off' : action === 'register' && !a.profiles.length ? 'new' : 'load')
    } catch (e) {
      warn((e as Error).message)
    } finally {
      wait(false)
    }
  }
  if (game)
    return (
      <Suspense fallback={<div className="boot">Синхронизация…</div>}>
        <Game
          id={game}
          exit={() => {
            play('')
            go('menu')
          }}
        />
      </Suspense>
    )
  if (screen === 'off')
    return (
      <main className="boot">
        <button className="power" onClick={() => go('menu')} aria-label="Включить">
          <Power size={54} />
        </button>
      </main>
    )
  const guest = !account.login && profiles.length > 0
  const needsAuth = screen === 'login' || screen === 'register'
  return (
    <main className="title-screen crt">
      <div className="art" />
      <div className="shadow" />
      <div className="film" />
      <div className="scope" aria-hidden="true">
        {[0, 1].map((side) => (
          <div className={'scale s' + side} key={side}>
            {[3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((i) => (
              <span key={i}>{('0' + i).slice(-2)}</span>
            ))}
          </div>
        ))}
      </div>
      <div className="dust" aria-hidden="true">
        {Array.from({ length: 45 }, (_, i) => (
          <i
            key={i}
            style={{
              left: ((i * 17.112) % 100) + '%',
              top: ((i * 43.012) % 97) + '%',
              animationDelay: -i * 0.71 + 's',
              animationDuration: 8 + (i % 6) * 2 + 's',
            }}
          />
        ))}
      </div>
      {screen === 'menu' ? (
        <>
          <Title />
          <nav aria-label="Главное меню" className="main-list">
            {['Продолжить', 'Новая игра', 'Загрузить', 'Настройки', 'Команда', 'Выход'].map((s, i) => (
              <button
                key={i}
                className={active === i ? 'current' : ''}
                disabled={i === 0 && !profiles.length}
                onPointerEnter={() => {
                  if (i !== active && (i || profiles.length)) {
                    tone(700, 0.045)
                    focus(i)
                  }
                }}
                onFocus={() => focus(i)}
                onClick={() => select(i)}
              >
                <i />
                {s}
              </button>
            ))}
          </nav>
          <div className="connection">
            <RadioTower size={18} />
            {network ? 'Сервер в сети' : 'Нет связи'}
            <span>·</span>
            <span>{demo ? 'Демо 0.1.0' : 'v0.1.0'}</span>
          </div>
          <div className="toolbar">
            <button
              aria-label={settings.volume ? 'Выключить звук' : 'Включить звук'}
              onClick={() => {
                settings.volume = settings.volume ? 0 : 32
                change()
              }}
            >
              {settings.volume ? <Volume2 /> : <VolumeX />}
            </button>
            {document.fullscreenEnabled && (
              <button
                aria-label="Полный экран"
                onClick={() => {
                  void (
                    full ? document.exitFullscreen() : document.documentElement.requestFullscreen()
                  ).catch(() => {})
                }}
              >
                {full ? <Minimize /> : <Maximize />}
              </button>
            )}
          </div>
        </>
      ) : (
        <div className="veil">
          <section
            className={'panel ' + (screen === 'new' ? 'create' : '')}
            role="dialog"
            aria-label={headings[screen]}
          >
            <h2>{headings[screen]}</h2>
            <div className="inner">
              {screen === 'new' && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    void submit('characters')
                  }}
                >
                  <div className="intro">
                    <strong>{arrival}</strong>
                    <p>{prologue}</p>
                  </div>
                  <div className="sides">
                    <div>
                      <label>
                        Позывной
                        <input
                          required
                          autoFocus
                          value={name}
                          onChange={(e) => nick(e.target.value)}
                          minLength={2}
                          maxLength={20}
                          placeholder="Имя персонажа"
                        />
                      </label>
                      <p>Цвет маркера</p>
                      <div className="colors">
                        {colors.map((c, i) => (
                          <button
                            type="button"
                            aria-label={'Цвет ' + (i + 1)}
                            aria-pressed={c === color}
                            key={c}
                            style={{ color: c }}
                            onClick={() => paint(c)}
                          >
                            <span />
                          </button>
                        ))}
                      </div>
                      <label>
                        Группировка
                        <select value={faction} onChange={(e) => join(e.target.value)}>
                          {factions.map((f) => (
                            <option key={f}>{f}</option>
                          ))}
                        </select>
                      </label>
                      <p>Специализация</p>
                      <div className="choices">
                        {Object.entries(presets).map(([k, a]) => (
                          <button
                            type="button"
                            key={k}
                            className={a === special ? 'sel' : ''}
                            onClick={() => assign(a)}
                          >
                            {a === special && <Check size={16} />}
                            {k}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <h3>
                        S.P.E.C.I.A.L. <small>Очки · {left}</small>
                      </h3>
                      {stats.map((s, i) => (
                        <div className="stat" key={s}>
                          <span>
                            {s}
                            <small>{effects[i]}</small>
                          </span>
                          {[-1, 1].map((d, j) => (
                            <div key={j}>
                              {!!j && <b>{special[i]}</b>}
                              <button
                                type="button"
                                aria-label={s + (j ? ' плюс' : ' минус')}
                                disabled={j ? !left || special[i] === 10 : special[i] === 1}
                                onClick={() => assign(special.map((v, k) => (i === k ? v + d : v)))}
                              >
                                {j ? <Plus /> : <Minus />}
                              </button>
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                  </div>
                  {account.login && demo && (
                    <p className="sub">
                      Демоверсия. При остановке сервера персонажи и аккаунты удаляются.
                    </p>
                  )}
                  {!account.login && (
                    <p className="sub">
                      {demo
                        ? 'Демоверсия. При остановке сервера персонажи и аккаунты удаляются.'
                        : 'Сохранение привязано к этому браузеру.'}{' '}
                      <button type="button" onClick={() => go('register')}>
                        Создать аккаунт
                      </button>
                    </p>
                  )}
                  <button className="primary" disabled={busy || !!left}>
                    Выйти в Пустошь <ChevronRight />
                  </button>
                </form>
              )}
              {screen === 'load' && (
                <>
                  <h3>{account.login || 'Локальный профиль'}</h3>
                  {demo && (
                    <p className="sub">
                      Сохранения временные. Сервер засыпает через 15 минут без игроков, затем мир
                      начинается заново.
                    </p>
                  )}
                  {profiles.length ? (
                    profiles.map((p) => (
                      <button className="profile" key={p.id} onClick={() => play(p.id)}>
                        <b style={{ color: p.color }}>●</b>
                        <span>
                          {p.name} · Ур. {p.level}
                          <small>
                            {p.faction} · {new Date(p.saved).toLocaleString('ru-RU')}
                          </small>
                        </span>
                        <ChevronRight />
                      </button>
                    ))
                  ) : (
                    <p>Здесь появятся ваши персонажи.</p>
                  )}
                  <button className="line" onClick={() => go('new')}>
                    Новый персонаж
                  </button>
                  {!account.login && (
                    <>
                      <button className="line" onClick={() => go('login')}>
                        Войти в аккаунт
                      </button>
                      <button className="line" onClick={() => go('register')}>
                        {guest ? 'Привязать сохранения' : 'Регистрация'}
                      </button>
                    </>
                  )}
                  {account.login && (
                    <button className="line" onClick={() => go('quit')}>
                      Выйти из аккаунта
                    </button>
                  )}
                </>
              )}
              {needsAuth && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    void submit(screen === 'login' ? 'login' : 'register')
                  }}
                >
                  {guest && (
                    <p>
                      {screen === 'login'
                        ? 'Вход заменит гостевой сеанс. Сначала привяжите его через регистрацию, чтобы сохранить доступ.'
                        : 'Все гостевые персонажи перейдут в новый аккаунт.'}
                    </p>
                  )}
                  <label>
                    Логин
                    <input
                      autoFocus
                      autoComplete="username"
                      value={login}
                      onChange={(e) => user(e.target.value)}
                      required
                      minLength={2}
                      maxLength={20}
                    />
                  </label>
                  <label>
                    Пароль
                    <input
                      placeholder="От 8 символов"
                      type="password"
                      autoComplete={screen === 'login' ? 'current-password' : 'new-password'}
                      value={password}
                      onChange={(e) => pass(e.target.value)}
                      minLength={8}
                      maxLength={100}
                      required
                    />
                  </label>
                  <button className="primary" disabled={busy}>
                    <LockKeyhole />
                    {screen === 'login' ? 'Войти' : 'Создать аккаунт'}
                  </button>
                  <button
                    type="button"
                    className="line"
                    onClick={() => go(screen === 'login' ? 'register' : 'login')}
                  >
                    {screen === 'login' ? 'Регистрация' : 'У меня есть аккаунт'}
                  </button>
                </form>
              )}
              {screen === 'settings' && <Settings change={change} />}
              {screen === 'team' && (
                <>
                  <h3>Fallout Online · Living Wasteland</h3>
                  <p>
                    Автор проекта — roxas458
                    <br />
                    Разработка прототипа — Codex
                  </p>
                  <p>
                    Неофициальная фанатская игра. Регион, персонажи, иллюстрации и звук созданы для этого
                    проекта.
                  </p>
                  <p>Версия 0.1.0 · Перегон</p>
                </>
              )}
              {screen === 'quit' && (
                <>
                  <p>
                    {account.login
                      ? demo
                        ? 'Выйти из аккаунта демоверсии?'
                        : 'Выйти из аккаунта? Все персонажи сохранены на сервере.'
                      : 'Выключить терминал? Продолжить можно в этом браузере.'}
                  </p>
                  <button
                    className="primary"
                    onClick={() => (account.login ? void submit('logout') : go('off'))}
                  >
                    {account.login ? 'Выйти' : 'Выключить'}
                  </button>
                </>
              )}
              {error && <p role="alert">{error}</p>}
              <button className="back" onClick={() => go(needsAuth ? 'load' : 'menu')}>
                <ArrowLeft size={18} /> Назад
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  )
}
soundEvents()
createRoot(document.getElementById('root')!).render(<App />)
