import { archiveText, forks } from './records'
import { factions, roles, goods, type Item } from '../content'
import { origins, trained } from '../content/skills'
import { log, reward } from '../character'
import { distance } from '../shared'
import type { Character, Dialog, Option, Point } from '../shared'
import type { Actor } from '../alife'
import { sites, cities } from '../world'
import { enter, leave, roomById } from '../world/interiors'

type Job = {
  id: string
  giver: string
  name: string
  title: string
  intro: string
  end: string
  target: string
  need?: Item
  amount?: number
}
const job = (
  id: string,
  giver: string,
  name: string,
  title: string,
  intro: string,
  end: string,
  target: string,
  need?: Item,
  amount?: number,
): Job => ({ id, giver, name, title, intro, end, target, need, amount })
export const jobs = [
  job(
    'letter',
    'runner',
    'Лада Скок',
    'Без обратного адреса',
    'Конверт без адреса, только колесо с крыльями. На почте такого штемпеля нет. Заглянешь в депо?',
    'Так это значок эвакуационного поезда. Мой отец там работал. Теперь я знаю, кому отнести письмо.',
    'depot',
  ),
  job(
    'pump',
    'silas',
    'Сайлас Мосс',
    'Три удара по рельсу',
    'Хочу собрать Соль дрезину. Половину рамы уже нашёл. На вторую не хватает металла.',
    'Послушай, какая тишина. Впервые подшипник не скрипит.',
    'depot',
    'scrap',
    4,
  ),
  job(
    'cargo',
    'sol',
    'Соль Ромеро',
    'Дырявый обоз',
    'В каждом рейсе пропадает ровно ведро. Подними старые пломбы на комбинате.',
    'Пломбы медные. Теряя воду, мы спасали от сухости прокладку. Вот откуда целые трубы!',
    'mill',
  ),
  job(
    'radio',
    'alma',
    'Альма Кейн',
    'Радио для мёртвых',
    'Я слышу в паузах старый прогноз погоды. У мачты должен быть архив передач.',
    'Голос отца. Я-то думала, хоть раз услышу его вживую. Оставлю прогноз на рассвет.',
    'tower',
  ),
  job(
    'atlas',
    'rosa',
    'Роса Вейл',
    'Красная нитка',
    'Во время эвакуации люди шили карты на подкладках. Поищи выкройку в Старом городе.',
    'Линия обрывается у больницы. Здесь родилась моя сестра.',
    'abq0',
  ),
  job(
    'bridge',
    'cruz',
    'Эли Крус',
    'До большой воды',
    'Сестра не говорит, когда откроет клапаны. Скопируй расписание её шлюза.',
    'У меня целых три дня. Успеем перевести стариков.',
    'lock',
  ),
  job(
    'guard',
    'guard',
    'Кай Бурый',
    'Двойная смена',
    'Поезда больше не ходят, но у семафора опять стреляют. Разберись с двумя противниками на дороге.',
    'На твоей каске вмятина. Забери мою долю и сходи к Веге.',
    'kills',
    undefined,
    2,
  ),
  job(
    'bandages',
    'doctor',
    'Док Вега',
    'Второй лазарет',
    'Больных с той стороны реки больше не берут. Соберёшь три бинта для ночной смены?',
    'Скажу всем, что у нас появилось ещё три койки. С чего-то надо начинать.',
    'home',
    'roll',
    3,
  ),
  job(
    'price',
    'seller',
    'Ян Север',
    'Сгоревшая книга',
    'Я обещал списать долги семей с ярмарки. Копия книги уцелела в мотеле.',
    'Вот и весь долг. Посмотри, как быстро горит бумага.',
    'abq4',
  ),
  job(
    'kite',
    'nico',
    'Нико',
    'Летучий почтальон',
    'Если найти журнал пилота, можно послать сестре письмо на воздушном шаре.',
    'Смотри, вверх! С земли наш город куда меньше, чем на картах.',
    'abq20',
  ),
  job(
    'dawn',
    'npcbernalillo',
    'Картограф Берналильо',
    'Восход в шахте',
    'У нас на площади лампы горят с полудня до ночи. Нужен таймер из старой шахты.',
    'Смотри, рассвет под землёй. За это я и люблю электричество.',
    'abq21',
  ),
  job(
    'film',
    'npcbelen',
    'Киномеханик Белена',
    'Последний сеанс',
    'Каждый четверг я показываю городу середину фильма. Концовка потерялась при эвакуации аэродрома.',
    'Они всё-таки успели на поезд. Сегодня можно дать весь фильм.',
    'abq11',
  ),
  job(
    'court',
    'npcsanta',
    'Судья Санта-Фе',
    'Голос присяжного',
    'Автомат осудил весь город за просрочку налогов. Найди старый судебный код в университете.',
    'Оказывается, машина сама нам должна. За обслуживание зала суда.',
    'abq5',
  ),
  job(
    'clock',
    'npcmadrid',
    'Смотритель Мадрида',
    'Смена без конца',
    'Горняки не выходят без гудка. Найди у фуникулёра контрольную запись.',
    'Давно я не видел их под солнцем. Теперь надо отучить их бояться неба.',
    'abq9',
  ),
  job(
    'sky',
    'npcmoriarty',
    'Диспетчер Мориарти',
    'Небо над полосой',
    'Маяк зовёт на посадку самолёты, которых уже нет. Кто его включил? Проверь ворота базы.',
    'Кто-то просто хотел, чтобы над городом снова был свет. Оставлю маяк включённым.',
    'abq10',
  ),
  job(
    'smoke',
    'wander1',
    'Доктор Дым',
    'Доказательство жизни',
    'Все считают меня диким. Принеси данные из радиационной лаборатории, я докажу, что всё ещё учёный.',
    'А вот и моё имя в списке сотрудников. До войны мне шла белая рубашка.',
    'abq19',
  ),
  job(
    'sound',
    'wander0',
    'Слушатель',
    'Семь пустых мест',
    'Меня называют безумцем, потому что я собираю тишину. Сходи за пустой записью в монастырь.',
    'Чуть слышно шуршат страницы. Теперь ты знаешь, как звучит тишина.',
    'abq22',
  ),
  job(
    'spare',
    'wander2',
    'Механик Мэй',
    'Запасной голос',
    'Робот на тракте потерял голосовой блок. Нужна пара аптечек для обмена.',
    'Он первым делом спросил, как меня зовут. Мы вместе двенадцать лет!',
    'home',
    'med',
    2,
  ),
]
const opt = (id: string, label: string, locked = false): Option => ({ id, label, locked })
export const jobDone = (p: Character, j: Job) => p.jobs[j.id] === -1
export const ready = (p: Character, j: Job) =>
  j.need
    ? p.bag[j.need] >= (j.amount || 1)
    : j.target === 'kills'
      ? p.kills - (p.jobs[j.id] - 1) >= (j.amount || 1)
      : p.files.includes(j.target)
export function task(p: Character, j: Job) {
  if (jobDone(p, j)) return 'Выполнено'
  if (ready(p, j)) return 'Вернуться · ' + j.name
  if (j.need) return goods[j.need].name + ' · ' + p.bag[j.need] + '/' + j.amount
  if (j.target === 'kills') return 'Победы · ' + (p.kills - p.jobs[j.id] + 1) + '/' + j.amount
  const r = roomById.get(j.target)!
  return 'Прочитать терминал · ' + r.name
}
export function jobPoint(p: Character, j: Job): Point | undefined {
  if (!ready(p, j) && !j.need && j.target !== 'kills') return roomById.get(j.target)
  return p.contacts[j.giver]?.at
}
export const factionByNpc: Record<string, string> = {
  runner: factions[0],
  guard: factions[1],
  seller: factions[2],
  alma: factions[3],
  silas: factions[4],
  ines: factions[5],
}
export const factionPerks = [
  '+100 м обзора',
  '+8% урона',
  '−6% к цене покупок',
  'Бесплатный проезд',
  '+15 при ремонте',
  'Голод и жажда растут на 20% медленнее',
]
export const introductions = [
  'Лада Скок · почтовый маршрут Перегона',
  'Кай Бурый · патруль у станции',
  'Ян Север · рынок Перегона',
  'Альма Кейн · радиостанция',
  'Сайлас Мосс · между Перегоном и депо',
  'Инес Крус · шлюз 12',
]
const localSite = (a: Actor) =>
  sites.find((s) => a.id.endsWith(s.id)) ??
  sites.reduce((best, s) => (distance(a.home, best) < distance(a.home, s) ? s : best))
export function greeting(p: Character, a: Actor, base: string) {
  const first = (p.contacts[a.id]?.visits || 0) < 2
  const generic = /^(folk|guard.+|npc|med|wander)/.test(a.id) && !jobs.some((j) => j.giver === a.id)
  if (!generic) return first ? base : 'Снова ты, ' + p.name + '? ' + base
  if (a.activity === 'Ищет укрытие' || a.activity === 'Защищает пост')
    return 'За укрытие! Разговоры потом.'
  const site = localSite(a)
  if (!first) {
    if (p.ending === 'share')
      return 'По радио шёл список семей. Знакомые имена. Теперь весь город знает, где их искать.'
    if (p.ending === 'hide')
      return 'Те, кого не было в реестре, впервые спокойно спят. Пусть так и останется.'
    if (p.ending === 'alliance')
      return 'На моей двери появился конверт с ключом. Впервые я сам решаю, отвечать ли на вызов.'
    return 'Здравствуй, ' + p.name + '. ' + base
  }
  const lines = [
    'Большую дорогу проще пройти до темноты. Если станет жарко, ищи знак двери.',
    'Внутри старого здания есть запись. Сохрани её, пока генератор ещё тянет.',
    'Не ходи на красное свечение без защиты. Из здешней пыли потом фонит даже обувь.',
    'В дороге ищи фельдшера Пыль. Вдвоём с часовым они помогают раненым.',
    'Когда в эфире объявляют налёт, держись поближе к нашим дозорным.',
    'С караванами можно добраться до Белена. У киномеханика до сих пор цел проектор.',
  ]
  const tip = lines[Math.abs(a.home.x * 7 + a.home.y * 23) % lines.length]
  return a.role === 'settler'
    ? site.name + ' — ближайший привал. ' + tip
    : a.role === 'guard'
      ? 'Пост «' + site.name + '». ' + tip
      : base
}
const voice = (a: Actor) => {
  let n = 0
  for (const c of a.id) n = (n * 31 + c.charCodeAt(0)) >>> 0
  const site = localSite(a).name
  const facts = [
    'Собираю билеты довоенных поездов.',
    'Чиню часы и отдаю их вдовам.',
    'Мечтаю увидеть море хотя бы на плёнке.',
    'Учусь читать по старым вывескам.',
    'По ночам веду дневник ветра.',
    'Люблю смотреть, как просыпается город.',
    'Знаю все караванные тропы через горы.',
    'Ношу с собой последнее письмо матери.',
    'Доверяю только собакам и механикам.',
    'Запоминаю лица тех, кому мы дали кров.',
  ]
  const lines = [
    'С утра проверяю следы у воды.',
    'Здесь лучше не ходить после отбоя.',
    'Закон у нас простой. Вернул флягу — можешь остаться.',
    'Слышишь, как стучит насос? Пока он работает, я здесь.',
    'Если увидишь жёлтый дым, возвращайся.',
    'Нашим детям пора бы уже увидеть дождь.',
    'Прошлой ночью по радио читали наши имена.',
  ]
  return (
    'Меня зовут ' +
    a.name +
    '. ' +
    site +
    ' — мой дом. ' +
    facts[n % facts.length] +
    ' ' +
    lines[Math.floor(n / 10) % lines.length]
  )
}
export function extraDialog(p: Character, a: Actor, node: string): Dialog | undefined {
  const dialog = (body: string, ...choices: Option[]): Dialog => ({
    npc: a.id,
    title:
      a.name + ' · ' + (a.role === 'door' ? 'Переход' : a.role === 'player' ? 'Путник' : roles[a.role]),
    body,
    options: [...choices, opt('bye', 'Закрыть')],
  })
  if (a.id === 'warden') {
    if (p.decision)
      return dialog(
        'Помни, что решение у шлюза останется в журнале. Архив водоканала хранит дело твоей матери.',
      )
    return dialog(
      origins[p.origin] +
        ', узнали голос? Двадцать лет мы считали Елену Марин погибшей. Но ваш старый семейный код открыл линию из города. Смотритель велел стереть сигнал. До сброса памяти минута.',
      opt(
        'broadcast',
        '[Техник или Наука] Скопировать запись матери и открыть шлюз.',
        !trained(p, 5) && p.origin !== 0,
      ),
      opt(
        'seal',
        '[Харизма 6 или Красноречие] Уговорить Нору сохранить журнал.',
        !trained(p, 8) && p.special[3] < 6,
      ),
      opt('force', 'Отправить аварийную группу на прорыв и выйти.'),
    )
  }
  if (a.role === 'door') {
    if (a.room === 'vault' && !p.decision)
      return dialog('Аварийный карантин. Поговорите с дежурной у центрального пульта.')
    return dialog(
      a.room ? 'За дверью слышен ветер.' : 'Шлюз работает. Внутри может сохраниться журнал смены.',
      opt(a.room ? 'leave' : 'enter', a.room ? 'Выйти наружу' : 'Войти внутрь'),
    )
  }
  if (a.role === 'terminal') {
    const id = a.room!
    const text = archiveText(id, p)
    const fork = forks[id]
    const options: Option[] = []
    if (!p.files.includes(id)) {
      options.push(opt('read', 'Скопировать в Пип-Бой · +30 опыта'))
      if (fork) options.push(opt('revise', fork.label + ' · +60 опыта', !trained(p, fork.skill)))
    }
    if (
      id === 'belen' &&
      p.files.includes(id) &&
      p.files.includes('abq23') &&
      p.gate &&
      p.gate !== 'filters' &&
      !p.ending
    ) {
      options.push(
        opt('share', 'Открыть архив. Вернуть семьям имена.'),
        opt('hide', 'Стереть адреса. Оставить семьи в безопасности.'),
        opt(
          'alliance',
          '[Наука + фракция] Зашифровать реестр и передать ключи семьям.',
          !p.allegiance || !trained(p, 5),
        ),
      )
    }
    return dialog(text, ...options)
  }
  const j = jobs.find((j) => j.giver === a.id)
  if (node === 'job' && j) {
    const outcome = p.opened.includes('edit:' + j.target) ? forks[j.target].after : j.end
    if (jobDone(p, j)) return dialog(outcome)
    if (!p.jobs[j.id])
      return dialog(j.intro + ' Награда — 60 крышек и 80 опыта.', opt('takejob', 'Беру задание.'))
    return dialog(
      ready(p, j) ? outcome : task(p, j),
      opt('finishjob', 'Завершить поручение.', !ready(p, j)),
    )
  }
  if (node === 'bio') return dialog(voice(a), opt('root', 'Вернуться'))
  if (node === 'faction' && factionByNpc[a.id]) {
    const f = factionByNpc[a.id]
    return dialog(
      f + ' · ' + factionPerks[factions.indexOf(f)] + '. Вступление отменяет прежнее членство.',
      opt('join', 'Вступить · ' + f, p.allegiance === f),
    )
  }
  if (node === 'coach' && a.role === 'trader') {
    const fare = p.allegiance === factions[3] ? 0 : 12
    return dialog(
      'Ближайший караван уходит сейчас. Билет стоит ' + fare + ' кр.',
      ...[sites[0], ...cities].map((s) => opt('ride' + s.id, s.name, p.caps < fare)),
    )
  }
}
export function extraOptions(p: Character, a: Actor) {
  const options: Option[] = []
  const j = jobs.find((j) => j.giver === a.id)
  if (j) options.push(opt('job', (jobDone(p, j) ? '✓ ' : p.jobs[j.id] ? '◇ ' : '+ ') + j.title))
  if (factionByNpc[a.id]) options.push(opt('faction', 'Вступление · ' + factionByNpc[a.id]))
  if (a.role === 'trader') options.push(opt('coach', 'Путешествие с караваном'))
  return options
}
export function extraReply(p: Character, a: Actor, id: string) {
  const j = jobs.find((j) => j.giver === a.id)
  if (a.id === 'warden' && (id === 'broadcast' || id === 'seal' || id === 'force') && !p.decision) {
    p.decision = id
    leave(p)
    p.x = 0
    p.y = 0
    p.visited.push('home')
    if (id === 'broadcast' && !p.files.includes('vault')) p.files.push('vault')
    if (id === 'seal') p.rep += 2
    if (id === 'force') {
      p.bag.ammo += 2
      return log(p, 'Шлюз открыт. Аварийный запас · +2 комплекта патронов. Найдите Миру Лис.')
    }
    return log(p, 'Вы покинули Убежище 47. Найдите Миру Лис на Перегоне.')
  }
  if (id === 'enter' && a.role === 'door') {
    enter(p, a.id.slice(5))
    return log(p, 'Вход · ' + a.name)
  }
  if (id === 'leave' && a.room) {
    leave(p)
    return 'Вы вышли на поверхность.'
  }
  if (
    id === 'revise' &&
    a.room &&
    !p.files.includes(a.room) &&
    forks[a.room] &&
    trained(p, forks[a.room].skill)
  ) {
    p.files.push(a.room)
    p.opened.push('edit:' + a.room)
    reward(p, 60, 0, 2)
    return log(p, forks[a.room].after + ' +60 опыта')
  }
  if (id === 'read' && a.room && !p.files.includes(a.room)) {
    p.files.push(a.room)
    reward(p, 30, 0, 0)
    return log(p, 'Архив · ' + roomById.get(a.room)?.site + ' · +30 опыта')
  }
  if (id === 'share' || id === 'hide' || id === 'alliance') {
    p.ending = id
    reward(p, 240, 150, id === 'share' ? 1 : 5)
    return log(
      p,
      id === 'share'
        ? 'Город узнал имена. Люди вышли к шлюзам. Мать замолчала.'
        : id === 'hide'
          ? 'Адреса стёрты. Вечером мать прислала вам координаты нового дома.'
          : 'Семьи сами решат, назвать ли имена. В эфире звучит ваша колыбельная.',
    )
  }
  if (id === 'takejob' && j && !p.jobs[j.id]) {
    p.jobs[j.id] = p.kills + 1
    p.tracked = j.id
    return log(p, j.title + ' · ' + task(p, j))
  }
  if (id === 'finishjob' && j && p.jobs[j.id] > 0 && ready(p, j)) {
    if (j.need) p.bag[j.need] -= j.amount || 1
    p.jobs[j.id] = -1
    if (p.tracked === j.id) p.tracked = undefined
    reward(p, 80, 60, 2)
    return log(p, 'Выполнено · ' + j.title + ' · +60 кр. и 80 опыта')
  }
  if (id === 'join' && factionByNpc[a.id]) {
    p.allegiance = p.faction = factionByNpc[a.id]
    return log(p, 'Вы вступили · ' + p.faction)
  }
  if (id.startsWith('ride') && a.role === 'trader') {
    const to = [sites[0], ...cities].find((s) => s.id === id.slice(4))
    const fare = p.allegiance === factions[3] ? 0 : 12
    if (!to || p.caps < fare) return 'Караван ушёл.'
    p.caps -= fare
    p.x = to.x
    p.y = to.y
    return log(p, 'Прибытие · ' + to.name)
  }
}
