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
export const factions = ['Вольные', 'Смотрители', 'Союз караванов']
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
    desc: '12 патронов. Для перезарядки нажмите R.',
  },
  rifle: {
    name: 'Карабин «Ветер»',
    weight: 3.2,
    cost: 90,
    desc: 'Дальний бой. Магазин на 12 патронов.',
  },
  armor: {
    name: 'Защитный жилет',
    weight: 3.8,
    cost: 70,
    desc: 'Уменьшает урон от тварей и облучение вдвое.',
  },
}
export type Item = keyof typeof goods
export const itemKeys = Object.keys(goods) as Item[]
export const roles = {
  guide: 'Связист',
  trader: 'Торговец',
  medic: 'Медик',
  guard: 'Дозорный',
  enemy: 'Хищник',
  relay: 'Ретранслятор',
  stash: 'Тайник',
  settler: 'Житель',
}
export type Role = keyof typeof roles
export const perks = [
  { name: 'Следопыт', desc: 'Ещё 120 м обзора на местности.' },
  { name: 'Крепкий орешек', desc: 'Максимум ОЗ увеличен на 30.' },
  { name: 'Экономный', desc: 'Скидка 15% при покупках.' },
]
