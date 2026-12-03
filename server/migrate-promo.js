const db = require('./db');

db.exec(`
  CREATE TABLE IF NOT EXISTS promo_codes (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    code       TEXT    NOT NULL UNIQUE,
    discount   INTEGER NOT NULL,
    active     INTEGER NOT NULL DEFAULT 1
  );
`);

// Добавляем колонки в orders, если их ещё нет
const orderCols = db.prepare("PRAGMA table_info(orders)").all().map(c => c.name);
if (!orderCols.includes('promo_code')) db.exec("ALTER TABLE orders ADD COLUMN promo_code TEXT");
if (!orderCols.includes('discount'))   db.exec("ALTER TABLE orders ADD COLUMN discount INTEGER NOT NULL DEFAULT 0");

const insert = db.prepare('INSERT INTO promo_codes (code, discount) VALUES (?, ?) ON CONFLICT(code) DO NOTHING');
insert.run('PIZZA10', 10);
insert.run('WELCOME15', 15);

console.log('Промокоды готовы:', db.prepare('SELECT COUNT(*) AS c FROM promo_codes').get().c);