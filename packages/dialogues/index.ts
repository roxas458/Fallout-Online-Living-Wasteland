import { weapons } from '../content/gear'
import { log, reward } from '../character'
import { roles } from '../content'
import { chances, zones } from '../combat'
import type { Actor } from '../alife'
import type { Bag, Character, Dialog, Option } from '../shared'
import { weight, capacity } from '../inventory'

const choice = (id: string, label: string, locked = false): Option => ({ id, label, locked })
export function talk(p: Character, a: Actor, node: string, stock: Bag): Dialog {
  const title = a.name + ' · ' + (a.role === 'player' ? 'Странник' : roles[a.role])
  const say = (body: string, ...options: Option[]): Dialog => ({
    npc: a.id,
    title,
    body,
    options: [...options, choice('bye', 'Завершить разговор')],
  })
  const back = choice('root', 'Вернуться')
  if (a.role === 'enemy') {
    const target = chances(p, a)
    return {
      npc: a.id,
      title: 'V.A.T.S. · ' + a.name,
      body: 'Куда целиться? Выстрел стоит ' + weapons[p.weapon].ap + ' ОД.',
      target,
      options: [
        ...zones.map((z, i) => choice('hit' + i, z + ' · ' + target[i] + '%')),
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
        choice('secret', '[Интеллект 6] Так щёлкает переключатель каналов.', p.special[4] < 6),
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
    if (node === 'shop')
      return { ...say('Цена за единицу. Остатки на складе общие для всех путников.', back), shop: stock }
    if (node === 'rumor')
      return say(
        'За старым депо слева от дороги стоит ящик. Не подходи слишком близко к псу. Зубов у него больше, чем у меня патронов.',
        back,
      )
    return say(
      p.faction === 'Союз караванов'
        ? 'Наш человек! Что берём со склада?'
        : 'Пока дорога открыта, воду продаю по старой цене. Посмотрим, с чем ты пришёл?',
      choice('shop', 'Показать товары.'),
      choice('rumor', 'Где найти припасы?'),
    )
  }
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
      '[Харизма 6 или Смотрители] Где ваш запасной склад?',
      p.special[3] < 6 && p.faction !== 'Смотрители',
    ),
  )
}

// Options are regenerated from authoritative state before this reducer runs.
export function reply(p: Character, a: Actor, id: string) {
  switch (id) {
    case 'accept':
      p.relay = 'accepted'
      return log(p, 'Голос в пыли · код 727. Найдите мачту № 7.')
    case 'open':
    case 'private':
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
      if (weight(p) + 1.5 + (p.special[6] >= 6 ? 0.8 : 0) > capacity(p))
        return 'Освободите место в рюкзаке.'
      p.opened.push(a.id)
      p.bag.scrap += p.special[6] >= 6 ? 2 : 1
      p.bag.cloth++
      p.bag.water++
      reward(p, 15, 0, 0)
      return log(p, 'Взяты вода, ткань и металл. +15 опыта.')
  }
}
