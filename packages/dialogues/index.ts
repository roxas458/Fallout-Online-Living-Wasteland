import { extraDialog, extraOptions, extraReply, greeting } from '../quests/valley'
import { apCost } from '../combat'
import { locals } from '../content/locals'
import { weapons } from '../content/gear'
import { log, reward } from '../character'
import { roles, goods, type Item } from '../content'
import { chances, zones } from '../combat'
import { roomById } from '../world/interiors'
import type { Actor } from '../alife'
import type { Bag, Character, Dialog, Option } from '../shared'
import { weight, capacity } from '../inventory'

const choice = (id: string, label: string, locked = false): Option => ({ id, label, locked })
export function talk(p: Character, a: Actor, node: string, stock: Bag): Dialog {
  const special = extraDialog(p, a, node)
  if (special) return special
  const who = locals[a.id]
  const title = a.name + ' · ' + (who?.job || (a.role === 'player' ? 'Странник' : roles[a.role]))
  const story =
    a.day && node === 'root'
      ? [...extraOptions(p, a), choice(who ? 'about' : 'bio', 'Расскажи о себе.')]
      : []
  const say = (body: string, ...options: Option[]): Dialog => ({
    npc: a.id,
    title,
    body: a.day && node === 'root' ? greeting(p, a, body) : body,
    options: [...options, ...story, choice('bye', 'Завершить разговор')],
  })
  const back = choice('root', 'Вернуться')
  if (node === 'about' && who) return say(who.quote, back)
  if (a.role === 'corpse') return { npc: a.id, title: a.name, body: 'Обыск', options: [], loot: a.loot }
  if (a.role === 'enemy') {
    const target = chances(p, a)
    return {
      npc: a.id,
      title: 'V.A.T.S. · ' + a.name,
      body: 'Куда целиться? Выстрел стоит ' + apCost(p) + ' ОД.',
      target,
      options: [
        ...zones.map((part, i) => {
          const z = a.ranged && i === 2 ? 'Ноги' : part
          return choice('hit' + i, z + ' · ' + target[i] + '%')
        }),
        choice('bye', 'Отменить'),
      ],
    }
  }
  if (a.role === 'stash')
    return {
      title,
      npc: a.id,
      body: 'Под крышкой виднеется свёрток с припасами.',
      options: [choice('loot', 'Забрать припасы'), choice('bye', 'Оставить')],
    }
  if (a.role === 'relay') {
    if (p.relay === 'accepted')
      return {
        npc: a.id,
        title,
        body: 'Тумблер пуска цел. В гнезде торчит ключ платной линии. На панели две частоты. Кому передать сигнал?',
        options: [
          choice('open', 'Открытая частота. Пусть слышат все.'),
          choice('private', 'Закрытая линия. Караван заплатит за маршрут.'),
          choice('bye', 'Пока отойти'),
        ],
      }
    return say(
      p.relay === 'new'
        ? 'Передатчик ждёт код запуска. Спросите Миру на Перегоне.'
        : 'В наушниках шум дороги и короткие голоса. Линия работает.',
    )
  }
  if (a.id === 'nico')
    return say(
      p.relay === 'new' || p.relay === 'accepted'
        ? 'Я считал опоры и звал сестру. Хочу, чтобы Мира услышала меня.'
        : p.frequency === 'open'
          ? 'Радио снова работает! Передай Мире, что я у колодца.'
          : 'Теперь говорят только взрослые. Я слышу их, они меня — нет.',
    )
  if (a.id === 'ines') {
    if (p.gate === 'free') return say('Чистая вода дошла до Старого города. Слышишь, как поют трубы?')
    if (p.gate === 'toll')
      return say(
        'Вчера пришёл первый обоз. Смотрители ведут счёт каждой бочке. В городе вода теперь по расписанию.',
      )
    if (p.gate === 'filters') {
      const ready = p.bag.cloth >= 2 && p.bag.scrap >= 3
      return say(
        'Мы пустили насос вхолостую. Мне нужен корпус для твоих фильтров. Кто получит первую воду?',
        choice('free', 'Собрать корпус и открыть городскую сеть.', !ready),
        choice('toll', 'Передать узел Союзу за долю от продажи.', !ready),
        choice('bypass', '[Интеллект 8] Пустить воду в обход сломанного узла.', p.special[4] < 8),
      )
    }
    if (p.relay !== 'done' || p.contract !== 'done')
      return say(
        'Твоя накладная? Груз принимаю только после сигнала с Перегона. Сначала помоги Мире и Веге.',
      )
    return say(
      p.frequency === 'open'
        ? 'Ты открыл эфир. Нико успел передать показания датчиков. Вода в реке чистая. Соль поступает из наших же старых труб!'
        : 'На закрытой частоте мне предложили молчать. На самом деле в реке чистая вода. Соль у нас в трубах.',
      choice('filters', 'Доставлю детали для промывки. Что нужно?'),
    )
  }
  if (who && ['sol', 'runner', 'silas', 'cruz', 'alma', 'rosa'].includes(a.id) && node === 'root') {
    const greetings: Record<string, string> = {
      sol: a.day?.loaded
        ? 'Уступи дорогу. Канистры полные, а у Яна очередь до самых рельсов.'
        : 'Колодец к северу отсюда. Хочешь знать, отчего у нас вода дорожает?',
      runner: 'Я не читаю чужих писем. Слухи мне рассказывают по дороге.',
      silas: a.day?.loaded
        ? 'Нашёл в депо три вполне живых детали. Отнесу Яну.'
        : 'У меня пять минут до выхода. Что ищешь?',
      cruz: 'Пока мост стоит, город получает воду. Я проверяю каждый шов.',
      alma: 'Слышишь музыку? Передатчик до сих пор держит частоту.',
      rosa: 'Планы водоканала исчезли в ночь перед первой поставкой солёной воды.',
    }
    return say(greetings[a.id], choice('rumor', 'Что слышно в округе?'))
  }
  if (node === 'root' && ['wander0', 'wander1', 'wander2'].includes(a.id))
    return say(
      a.id === 'wander0'
        ? 'Тише. В каждом городе тишина звучит по-разному. Слышишь шёпот под асфальтом?'
        : a.id === 'wander1'
          ? 'Нет, я не кусаюсь. Кожа сошла ещё в семьдесят седьмом. Диплом у меня, между прочим, с отличием.'
          : 'Видишь эту железку? Мы с ней проехали весь Нью-Мексико. Боюсь, голос у неё теперь остался только на плёнке.',
    )
  if (a.role === 'settler' && a.id !== 'runner' && node !== 'rumor')
    return say(
      p.gate === 'free'
        ? 'Утром из крана пошла чистая вода. Никогда не думал, что услышу этот звук.'
        : p.gate === 'toll'
          ? 'Воду по-прежнему возят караваны. Зато теперь знаем расписание.'
          : 'Я видел, как к шлюзу 12 по ночам подгоняют цистерны. Спроси у Инес. Она инженер.',
    )
  if (a.role === 'guide' && node !== 'rumor') {
    if (node === 'why')
      return say(
        'Вчера в эфире мальчишка считал опоры. На седьмой замолчал. Если услышит позывной станции, поймёт, куда идти.',
        choice('accept', 'Дайте код. Я включу мачту.'),
        back,
      )
    if (node === 'secret')
      return say(
        'Верно, это запасная линия Союза. Они выдают её за мёртвую. Откроешь всем — проведём людей мимо солончаков. Решать тебе.',
        choice('accept', 'Беру задание.'),
        back,
      )
    if (p.relay === 'new')
      return say(
        'Слышишь щелчки? Третий день мачта на востоке стучит, как часы. А голоса нет. Сходишь туда с моим кодом?',
        choice('why', 'Кого вы ждёте в эфире?'),
        choice(
          'secret',
          '[Интеллект 6 или Наука] Так щёлкает переключатель каналов.',
          p.special[4] < 6 && !p.tags.includes(5),
        ),
        choice('accept', 'Доберусь до мачты. Говорите код.'),
      )
    if (p.relay === 'accepted')
      return say(
        'Семь, два, семь. Я записала код в твой Пип-Бой. Иди по дороге на северо-восток. Как услышишь гул, ищи пульт.',
        choice('secret', 'Ещё раз про запасную линию.'),
      )
    if (p.relay === 'open' || p.relay === 'private')
      return say(
        p.relay === 'open'
          ? 'Слышишь? «Восьмая, девятая…» Он идёт сюда! Перегон в долгу перед тобой.'
          : 'Караванщики слышат нас отлично. А остальным придётся ждать. Союз оставил тебе конверт.',
        choice('finish', 'Забрать награду и закрыть задание.'),
      )
    return say(
      p.rep >= 3
        ? 'Как я рада тебя слышать. Твоим маршрутом уже пришли ещё двое.'
        : 'Мачта работает. Жаль, что за каждый вызов приходится платить.',
      choice('rumor', 'Что слышно в округе?'),
    )
  }
  if (a.role === 'trader') {
    if (a.name === 'Собиратель эха' && node === 'root')
      return say(
        'Твоя тень отстаёт на два шага. Знаешь, что это значит? Тебя кто-то перемотал. Я меняю эхо на крышки. А иногда и на еду.',
        choice('shop', 'Показать товары.'),
      )
    if (node === 'shop')
      return { ...say('Цена за единицу. Остатки на складе общие для всех путников.', back), shop: stock }
    if (node === 'rumor')
      return say(
        'За старым депо слева от дороги стоит ящик. Не подходи слишком близко к псу. Зубов у него больше, чем у меня патронов.',
        back,
      )
    const market: Record<string, string> = {
      npcbelen:
        'Раньше в этом зале проверяли билеты. Теперь я показываю кино прямо на стене. На первый ряд мест уже нет.',
      npcbernalillo:
        'У меня на карте есть даже ходы под шахтами. Но в темноте не разглядеть ни одной метки.',
      npcmadrid: 'Здесь часы спешат на одну смену. Горняки уже неделю не могут выбраться к своим.',
      npcsanta:
        'По закону я должен опечатать этот рынок. Правда, закон до сих пор записан на перфокартах.',
      npcmoriarty:
        'Добро пожаловать на полосу. Последний рейс отменили сто двадцать лет назад. А огни всё горят.',
    }
    return say(
      market[a.id] ||
        (p.faction === 'Союз караванов'
          ? 'Наш человек! Что берём со склада?'
          : 'Пока дорога открыта, воду продаю по старой цене. Посмотрим, с чем ты пришёл?'),
      choice('shop', 'Показать товары.'),
      choice('rumor', 'Где найти припасы?'),
    )
  }
  if (a.name === 'Фельдшер Пыль')
    return say(
      'Флягу оставь себе. Я лечу всех, кто ещё держится на ногах.',
      choice(
        'heal',
        'Вывести радиацию и зашить раны · 15 кр.',
        p.caps < 15 || (p.hp === p.maxHp && !p.rad),
      ),
    )
  if (a.role === 'medic' && a.id !== 'doctor')
    return say(
      'Могу обработать раны и снять облучение.',
      choice('heal', 'Лечение · 15 кр.', p.caps < 15 || (p.hp === p.maxHp && !p.rad)),
    )
  if (a.role === 'medic') {
    const options = [
      choice(
        'heal',
        'Вылечить раны и снять радиацию · 15 кр.',
        p.caps < 15 || (p.hp === p.maxHp && !p.rad),
      ),
    ]
    if (p.contract === 'new') options.push(choice('contract', 'Возьмусь за доставку воды.'))
    if (p.contract === 'accepted')
      options.push(choice('deliver', 'Передать 2 бутылки воды.', p.bag.water < 2))
    return say(
      p.contract === 'done'
        ? 'Твои фляги пришлись кстати. Как самочувствие?'
        : 'За ночь в лазарете опустели обе фляги. Принеси две бутылки чистой воды. Взамен дам аптечку и 25 крышек.',
      ...options,
    )
  }
  if (node === 'rumor')
    return say(
      'На юго-востоке светится земля. Не задерживайся в Разломе, даже если на тебе жилет.',
      back,
    )
  if (node === 'route')
    return say(
      'Смотри на компас. Западная дорога ведёт на склад в старом депо. Только псу на глаза не попадайся.',
      back,
    )
  return say(
    a.role === 'guard'
      ? 'До смены ещё час. Держи карабин под рукой. На западе снова видели псов.'
      : 'От воды осталась одна белая корка. Теперь здесь останавливаются только караваны.',
    choice('rumor', 'Что за свечение на горизонте?'),
    choice(
      'route',
      '[Харизма 6, Красноречие или Смотрители] Где ваш запасной склад?',
      !p.tags.includes(8) && p.special[3] < 6 && p.faction !== 'Смотрители',
    ),
  )
}

// Options are regenerated from authoritative state before this reducer runs.
export function reply(p: Character, a: Actor, id: string) {
  const extra = extraReply(p, a, id)
  if (extra) return extra
  switch (id) {
    case 'filters':
      p.gate = 'filters'
      return log(p, 'Цена воды · нужны две ткани и три детали из металлолома.')
    case 'free':
    case 'toll':
    case 'bypass': {
      if (id !== 'bypass') {
        p.bag.cloth -= 2
        p.bag.scrap -= 3
      }
      p.gate = id === 'toll' ? 'toll' : 'free'
      reward(p, 180, p.gate === 'free' ? 55 : 140, p.gate === 'free' ? 6 : -2)
      return log(
        p,
        p.gate === 'free'
          ? 'Цена воды · вода пошла в город. +180 опыта, +55 крышек.'
          : 'Цена воды · заключён контракт с караваном. +180 опыта, +140 крышек.',
      )
    }
    case 'accept':
      p.relay = 'accepted'
      return log(p, 'Голос в пыли · код 727. Найдите мачту № 7.')
    case 'open':
    case 'private':
      p.frequency = id
      p.relay = id
      return log(p, id === 'open' ? 'Открытый эфир включён.' : 'Линия передана каравану.')
    case 'finish': {
      const open = p.relay === 'open'
      p.relay = 'done'
      reward(p, 110, open ? 40 : 90, open ? 4 : -1)
      return log(p, 'Голос в пыли · +110 опыта, +' + (open ? 40 : 90) + ' крышек.')
    }
    case 'contract':
      p.contract = 'accepted'
      return log(p, 'Запас на утро · принесите Веге две бутылки воды.')
    case 'deliver':
      p.contract = 'done'
      p.bag.water -= 2
      p.bag.med++
      reward(p, 65, 25, 2)
      return log(p, 'Запас на утро · +65 опыта, +25 крышек и аптечка.')
    case 'heal':
      p.hp = p.maxHp
      p.rad = 0
      p.caps -= 15
      return log(p, 'Вега завершила лечение.')
    case 'loot':
      const supplies: Item[][] = [
        ['ammo', 'roll', 'food'],
        ['scrap', 'scrap', 'gel'],
        ['serum', 'med', 'stim'],
        ['water', 'tea', 'beans'],
      ]
      const loot: Item[] = a.room
        ? [...supplies[roomById.get(a.room)!.skin]]
        : ['scrap', 'cloth', 'water']
      if (p.special[6] >= 6) loot.push('scrap')
      if (p.tags.includes(12)) loot.push('ammo')
      if (weight(p) + loot.reduce((total, k) => total + goods[k].weight, 0) > capacity(p) + 0.001)
        return 'Освободите место в рюкзаке.'
      p.opened.push(a.id)
      for (const k of loot) p.bag[k]++
      reward(p, 15, 0, 0)
      return log(p, 'Добыча · ' + loot.map((k) => goods[k].name).join(', ') + ' · +15 опыта')
  }
}
