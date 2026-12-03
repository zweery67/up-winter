const db = require('./db');

db.exec(`
  CREATE TABLE IF NOT EXISTS favorites (
    user_id  INTEGER NOT NULL,
    pizza_id INTEGER NOT NULL,
    PRIMARY KEY (user_id, pizza_id),
    FOREIGN KEY (user_id)  REFERENCES users(id)  ON DELETE CASCADE,
    FOREIGN KEY (pizza_id) REFERENCES pizzas(id) ON DELETE CASCADE
  );
`);

console.log('Таблица favorites готова');