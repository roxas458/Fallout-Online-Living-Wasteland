function gun(
  name: string,
  weight: number,
  cost: number,
  damage: number,
  ap: number,
  accuracy: number,
  range: number,
) {
  return {
    slot: 'weapon' as const,
    name,
    weight,
    cost,
    damage,
    ap,
    accuracy,
    range,
    desc:
      'Урон ' +
      damage +
      ' · ' +
      ap +
      ' ОД · Дальность ' +
      range +
      ' м · Точность ' +
      (accuracy > 0 ? '+' : '') +
      accuracy +
      '%',
  }
}
function suit(name: string, weight: number, cost: number, defense: number, shield: number) {
  return {
    slot: 'suit' as const,
    name,
    weight,
    cost,
    defense,
    shield,
    desc: 'Защита от урона ' + defense + '% · От радиации ' + shield + '%',
  }
}
export const weapons = {
  rifle: gun('Карабин «Ветер»', 3.2, 90, 25, 16, 0, 320),
  compact: gun('Карманный пистолет', 0.7, 21, 14, 9, 2, 155),
  revolver: gun('Револьвер «Полдень»', 1.8, 46, 29, 18, 4, 230),
  cowboy: gun('Рычажный карабин', 3.4, 76, 33, 21, 3, 300),
  service: gun('Армейский пистолет', 1.2, 36, 19, 11, 0, 185),
  scatter: gun('Обрез «Хрип»', 2.4, 43, 43, 23, -8, 115),
  double: gun('Двустволка старателя', 3.7, 62, 47, 24, -4, 145),
  pump: gun('Помповое ружьё', 4.1, 89, 41, 20, -3, 160),
  drum: gun('Дробовик «Карусель»', 5.9, 115, 40, 18, -6, 140),
  smg: gun('Пистолет-пулемёт «Рой»', 2.2, 74, 16, 8, -4, 150),
  automatic: gun('Автомат патруля', 4.2, 110, 24, 12, 2, 280),
  machine: gun('Пулемёт «Скала»', 8.4, 145, 28, 12, -6, 290),
  hunting: gun('Охотничья винтовка', 3.8, 85, 36, 23, 9, 350),
  scope: gun('Винтовка дальнего дозора', 5.4, 148, 48, 28, 14, 470),
  heavy: gun('Крупнокалиберная винтовка', 9.4, 210, 65, 36, 7, 490),
  ray: gun('Лазерный пистолет', 1.4, 62, 17, 10, 9, 240),
  light: gun('Лазерный карабин', 3.8, 121, 29, 15, 12, 355),
  prism: gun('Излучатель «Призма»', 5.1, 175, 38, 19, 10, 360),
  plasma: gun('Плазменный пистолет', 2, 96, 35, 18, -1, 185),
  stream: gun('Плазменная винтовка', 5.6, 173, 54, 24, -5, 300),
  coil: gun('Винтовка Гаусса «Зенит»', 7, 242, 67, 34, 8, 425),
  pulse: gun('Импульсный излучатель', 4, 144, 36, 16, 0, 280),
  induction: gun('Индукционный карабин', 3.6, 132, 31, 15, 6, 320),
  arc: gun('Дуговой разрядник', 4.5, 83, 47, 21, -4, 120),
}
export const suits = {
  armor: suit('Защитный жилет', 3.8, 70, 50, 50),
  jacket: suit('Куртка курьера', 1.5, 16, 12, 5),
  leather: suit('Кожаная броня', 2.7, 27, 25, 10),
  scout: suit('Плащ следопыта', 2.3, 36, 18, 32),
  road: suit('Костюм дорожника', 2.1, 32, 14, 36),
  doctor: suit('Халат полевого врача', 1, 21, 6, 28),
  rig: suit('Броня из покрышек', 5.2, 35, 34, 6),
  caravan: suit('Кольчуга караванщика', 4.3, 47, 40, 15),
  steel: suit('Стальной панцирь', 8.3, 62, 56, 7),
  guard: suit('Кираса Смотрителей', 6.9, 84, 59, 25),
  patrol: suit('Пыльник пограничника', 4.3, 89, 48, 56),
  hazmat: suit('Химзащита «Купол»', 3.9, 96, 18, 91),
  tech: suit('Герметичный комбинезон', 4.3, 100, 35, 79),
  battle: suit('Боевая броня «Гранит»', 7.9, 116, 68, 34),
  ceramic: suit('Композитная броня', 5.3, 145, 65, 61),
  frame: suit('Силовая рама ПС-2', 11.7, 179, 73, 56),
  bastion: suit('Силовая броня «Бастион»', 14.2, 215, 82, 70),
  polar: suit('Силовая броня «Полюс»', 13.6, 240, 76, 89),
}
export type Weapon = keyof typeof weapons
export type Suit = keyof typeof suits
export const gear = { ...weapons, ...suits }
