const db = require('./db');

const pizzas = [
  ['margherita', 'Маргарита', 'Томатный соус, моцарелла, свежий базилик.', 590, 'margherita', 'classic'],
  ['pepperoni', 'Пепперони', 'Пепперони, моцарелла и фирменный томатный соус.', 690, 'pepperoni', 'meat'],
  ['four-cheese', 'Четыре сыра', 'Моцарелла, чеддер, дорблю и пармезан.', 750, 'four-cheese', 'classic'],
  ['meat', 'Мясной микс', 'Ветчина, бекон, курица и пикантный соус.', 820, 'meat', 'meat'],
  ['vegetarian', 'Овощная', 'Томаты, сладкий перец, маслины и шампиньоны.', 640, 'vegetarian', 'veggie'],
  ['hawaiian', 'Гавайская', 'Курица, ананас, моцарелла и сливочный соус.', 710, 'hawaiian', 'meat'],
  ['mushroom', 'Грибная', 'Шампиньоны, моцарелла и сливочный соус.', 660, 'mushroom', 'veggie'],
  ['spicy', 'Острая', 'Пепперони, халапеньо и острый томатный соус.', 730, 'spicy', 'meat'],
];

const insert = db.prepare(`
  INSERT INTO pizzas (slug, name, description, price, image, category)
  VALUES (?, ?, ?, ?, ?, ?)
  ON CONFLICT(slug) DO UPDATE SET
    name = excluded.name,
    description = excluded.description,
    price = excluded.price,
    image = excluded.image,
    category = excluded.category
`);

const seed = db.transaction((rows) => { for (const r of rows) insert.run(...r); });
seed(pizzas);

console.log('Меню загружено:', db.prepare('SELECT COUNT(*) AS c FROM pizzas').get().c, 'пицц');