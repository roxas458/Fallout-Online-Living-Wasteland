import { gear } from './gear'
export const stats = ['Сила', 'Восприятие', 'Выносливость', 'Харизма', 'Интеллект', 'Ловкость', 'Удача']
export const effects = [
  'Грузоподъёмность',
  'Точность и разведка',
  'Здоровье',
  'Цены и убеждение',
  'Лечение и техника',
  'Запас ОД',
  'Добыча в тайниках',
]
export const presets = {
  Разведчик: [5, 8, 6, 5, 5, 7, 4],
  Техник: [5, 5, 5, 6, 9, 5, 5],
  Дипломат: [4, 5, 5, 9, 6, 5, 6],
}
export const colors = ['#79ffad', '#58d6ff', '#ffd569', '#ec9aff', '#ff9477', '#afb6ff']
export const factions = [
  'Вольные',
  'Смотрители',
  'Союз караванов',
  'Хранители эфира',
  'Медный круг',
  'Водная лига',
]
export const goods = {
  water: { name: 'Чистая вода', weight: 0.5, cost: 8, desc: 'Снижает жажду на 40 ед.' },
  food: { name: 'Сухой паёк', weight: 0.4, cost: 10, desc: 'Снижает голод на 45 ед.' },
  med: { name: 'Аптечка', weight: 0.3, cost: 24, desc: 'Лечит ранения. Эффект зависит от интеллекта.' },
  rad: { name: 'Сорбент', weight: 0.2, cost: 20, desc: 'Убирает 35 ед. радиации.' },
  scrap: { name: 'Металлолом', weight: 0.8, cost: 6, desc: 'Материал для ремонта и сборки.' },
  cloth: { name: 'Плотная ткань', weight: 0.2, cost: 5, desc: 'Основа аптечек и защитных жилетов.' },
  ammo: {
    name: 'Комплект патронов',
    weight: 0.2,
    cost: 12,
    desc: 'Заряд на 12 выстрелов. Для перезарядки нажмите R.',
  },
  stim: { name: 'Стимулятор', weight: 0.1, cost: 39, desc: 'Восстанавливает 65 ОЗ.' },
  serum: { name: 'Антирадин', weight: 0.2, cost: 36, desc: '−65 РАД, +10 ОЗ.' },
  gel: { name: 'Охлаждающий гель', weight: 0.3, cost: 19, desc: 'Восполняет 55 ОД.' },
  tea: { name: 'Чай из юкки', weight: 0.3, cost: 11, desc: '−30 жажды, +10 ОЗ.' },
  beans: { name: 'Фасоль с чили', weight: 0.35, cost: 18, desc: '−60 голода, +15 ОЗ.' },
  roll: { name: 'Полевой бинт', weight: 0.1, cost: 8, desc: 'Восстанавливает 20 ОЗ.' },
  soup: { name: 'Суп из кактуса', weight: 0.6, cost: 24, desc: '−50 голода и −35 жажды.' },
  ...gear,
}
export type Item = keyof typeof goods
export const itemKeys = Object.keys(goods) as Item[]
export const roles = {
  door: 'Вход',
  terminal: 'Архив',
  guide: 'Связист',
  trader: 'Торговец',
  medic: 'Медик',
  guard: 'Дозорный',
  enemy: 'Хищник',
  relay: 'Ретранслятор',
  stash: 'Тайник',
  corpse: 'Тело',
  settler: 'Житель',
}
export type Role = keyof typeof roles
export const perks = [
  { name: 'Следопыт', desc: 'Ещё 120 м обзора на местности.' },
  { name: 'Крепкий орешек', desc: 'Максимум ОЗ увеличен на 30.' },
  { name: 'Экономный', desc: 'Скидка 15% при покупках.' },
  { name: 'Грузчик', desc: 'Ещё 12 кг в рюкзаке.' },
  { name: 'Второе дыхание', desc: 'Восстановление ОД ускорено на 50%.' },
  { name: 'Зоркий глаз', desc: '+8 к точности при стрельбе.' },
  { name: 'Дозиметрист', desc: 'Вдвое меньше облучения в опасных районах.' },
  { name: 'Хирург', desc: 'Аптечки лечат ещё на 20 ОЗ.' },
  { name: 'Крепкий хват', desc: 'На 20% меньше расход ОД при выборе зоны.' },
]

export const emptyBag = () => Object.fromEntries(itemKeys.map((k) => [k, 0])) as Record<Item, number>
