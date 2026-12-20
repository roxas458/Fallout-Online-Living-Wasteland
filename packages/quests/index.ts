import type { Character, Point } from '../shared'
import { roomById } from '../world/interiors'
import { jobs, task, jobPoint, ready } from './valley'
import { sites } from '../world'
export function objective(
  p: Character,
  nearby: (Point & { id: string })[] = [],
): { title: string; text: string; point: Point | null } {
  const j = jobs.find((j) => j.id === p.tracked && p.jobs[j.id] > 0)
  if (p.room) {
    const first = p.room === 'vault' && !p.decision
    const finale =
      p.room === 'belen' &&
      p.gate &&
      p.gate !== 'filters' &&
      p.files.includes('abq23') &&
      !p.ending &&
      p.files.includes('belen')
    const read = finale || (!first && !p.files.includes(p.room))
    const target = first ? 'warden' : (read ? 'term:' : 'exit:') + p.room
    return {
      title: roomById.get(p.room)!.name,
      text: first
        ? 'Поговорить с дежурной Норой у шлюза.'
        : read
          ? finale
            ? 'Вернитесь к терминалу и решите судьбу реестра.'
            : 'Изучить запись в терминале.'
          : 'Вернуться на поверхность.',
      point: nearby.find((a) => a.id === target) ?? null,
    }
  }
  if (j)
    return {
      title: j.title,
      text: task(p, j),
      point: (ready(p, j) ? nearby.find((n) => n.id === j.giver) : null) ?? jobPoint(p, j) ?? null,
    }
  const title = 'Голос в пыли'
  if (p.relay === 'new')
    return {
      title,
      text: 'Поговорить с Мирой Лис на Перегоне.',
      point: nearby.find((n) => n.id === 'mira') ?? { x: 72, y: -34 },
    }
  if (p.relay === 'accepted')
    return { title, text: 'Включить ретранслятор на мачте № 7 к северо-востоку.', point: sites[1] }
  if (p.relay !== 'done')
    return {
      title,
      text: 'Вернуться к Мире Лис за наградой.',
      point: nearby.find((n) => n.id === 'mira') ?? { x: 72, y: -34 },
    }
  if (p.contract !== 'done')
    return {
      title: 'Запас на утро',
      text: p.contract === 'new' ? 'Узнать, что нужно доктору Веге.' : 'Принести Веге две бутылки воды.',
      point: nearby.find((n) => n.id === 'doctor') ?? { x: 102, y: 110 },
    }
  if (!p.gate)
    return {
      title: 'Цена воды',
      text: 'Найти Инес Крус у шлюза 12 на юге.',
      point: nearby.find((n) => n.id === 'ines') ?? { x: -296, y: 1156 },
    }
  if (p.gate === 'filters')
    return {
      title: 'Цена воды',
      text: 'Принести Инес два куска ткани и три детали из металлолома.',
      point: nearby.find((n) => n.id === 'ines') ?? { x: -296, y: 1156 },
    }
  if (!p.ending) {
    const read = p.files.includes('abq23')
    return {
      title: 'Имена под водой',
      text: read
        ? 'В Белене откройте письмо матери в зале приёма. Караван ждёт у торговца.'
        : 'Войдите в архив водоканала и найдите дело матери.',
      point: roomById.get(read ? 'belen' : 'abq23')!,
    }
  }
  return {
    title: 'За горизонтом',
    text: 'Исследовать Пустошь. Открыто локаций — ' + p.visited.length + ' / ' + sites.length + '.',
    point: null,
  }
}
