import type { Character, Point } from '../shared'
import { sites } from '../world'
export function objective(p: Character): { title: string; text: string; point: Point | null } {
  const title = 'Голос в пыли'
  if (p.relay === 'new')
    return { title, text: 'Поговорить с Мирой Лис на Перегоне.', point: { x: 72, y: -34 } }
  if (p.relay === 'accepted')
    return { title, text: 'Включить ретранслятор на мачте № 7 к северо-востоку.', point: sites[1] }
  if (p.relay !== 'done')
    return { title, text: 'Вернуться к Мире Лис за наградой.', point: { x: 72, y: -34 } }
  if (p.contract !== 'done')
    return {
      title: 'Запас на утро',
      text: p.contract === 'new' ? 'Узнать, что нужно доктору Веге.' : 'Принести Веге две бутылки воды.',
      point: { x: 102, y: 110 },
    }
  return {
    title: 'За горизонтом',
    text: 'Исследовать Пустошь. Открыто локаций — ' + p.visited.length + ' / ' + sites.length + '.',
    point: null,
  }
}
