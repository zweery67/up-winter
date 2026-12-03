const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, 'pizzario.db'));

db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT    NOT NULL,
    email         TEXT    NOT NULL UNIQUE,
    phone         TEXT,
    password_hash TEXT    NOT NULL,
    created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS pizzas (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    slug        TEXT    NOT NULL UNIQUE,
    name        TEXT    NOT NULL,
    description TEXT,
    price       INTEGER NOT NULL,
    image       TEXT,
    category    TEXT    NOT NULL CHECK (category IN ('classic','meat','veggie')),
    is_active   INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS orders (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id       INTEGER NOT NULL,
    address       TEXT    NOT NULL,
    comment       TEXT,
    subtotal      INTEGER NOT NULL,
    delivery_fee  INTEGER NOT NULL,
    total         INTEGER NOT NULL,
    status        TEXT    NOT NULL DEFAULT 'new'
                  CHECK (status IN ('new','cooking','delivering','done','cancelled')),
    created_at    TEXT    NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS order_items (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id    INTEGER NOT NULL,
    pizza_id    INTEGER,
    name        TEXT    NOT NULL,
    description TEXT,
    price       INTEGER NOT NULL,
    quantity    INTEGER NOT NULL CHECK (quantity > 0),
    is_custom   INTEGER NOT NULL DEFAULT 0,
    options     TEXT,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (pizza_id) REFERENCES pizzas(id) ON DELETE SET NULL
  );
`);

module.exports = db;