const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'pizzario-dev-secret-change-me';

app.use(cors());
app.use(express.json());

// Раздаём статику из корня проекта (html, css, js, images)
app.use(express.static(path.join(__dirname, '..')));

// ---------- Утилиты ----------
function makeToken(user) {
  return jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
}
function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Требуется авторизация' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Неверный или истёкший токен' });
  }
}
function admin(req, res, next) {
  const row = db.prepare('SELECT role FROM users WHERE id = ?').get(req.user.id);
  if (!row || row.role !== 'admin') return res.status(403).json({ error: 'Только для админа' });
  next();
}

// ---------- Регистрация ----------
app.post('/api/auth/register', (req, res) => {
  const { name, email, phone, password } = req.body || {};
  if (!name || !email || !password) return res.status(400).json({ error: 'Заполни имя, почту и пароль' });
  if (password.length < 6) return res.status(400).json({ error: 'Пароль минимум 6 символов' });

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase());
  if (existing) return res.status(409).json({ error: 'Пользователь с такой почтой уже существует' });

  const hash = bcrypt.hashSync(password, 10);
  const info = db.prepare(
    'INSERT INTO users (name, email, phone, password_hash) VALUES (?, ?, ?, ?)'
  ).run(name.trim(), email.toLowerCase(), phone || null, hash);

  const user = { id: info.lastInsertRowid, name: name.trim(), email: email.toLowerCase(), phone: phone || null, role: 'user' };
  res.json({ token: makeToken(user), user });
});

// ---------- Вход ----------
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'Введи почту и пароль' });

  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase());
  if (!row || !bcrypt.compareSync(password, row.password_hash))
    return res.status(401).json({ error: 'Проверь почту и пароль' });

  const user = { id: row.id, name: row.name, email: row.email, phone: row.phone, role: row.role };
  res.json({ token: makeToken(user), user });
});

// ---------- Профиль ----------
app.get('/api/me', auth, (req, res) => {
  const row = db.prepare('SELECT id, name, email, phone, role FROM users WHERE id = ?').get(req.user.id);
  if (!row) return res.status(404).json({ error: 'Пользователь не найден' });
  res.json(row);
});

app.put('/api/me', auth, (req, res) => {
  const { name, phone } = req.body || {};
  db.prepare('UPDATE users SET name = ?, phone = ? WHERE id = ?')
    .run((name || '').trim(), (phone || '').trim(), req.user.id);
  const row = db.prepare('SELECT id, name, email, phone, role FROM users WHERE id = ?').get(req.user.id);
  res.json(row);
});

// ---------- Меню ----------
app.get('/api/pizzas', (req, res) => {
  const rows = db.prepare('SELECT * FROM pizzas WHERE is_active = 1').all();
  res.json(rows);
});

// ---------- Заказы: создание ----------
app.post('/api/orders', auth, (req, res) => {
  const { items, address, comment, promoCode } = req.body || {};
  if (!Array.isArray(items) || items.length === 0) return res.status(400).json({ error: 'Корзина пуста' });
  if (!address || !address.trim()) return res.status(400).json({ error: 'Укажи адрес доставки' });

  const subtotal = items.reduce((s, it) => s + it.price * it.quantity, 0);

  let discount = 0, promo = null;
  if (promoCode) {
    const row = db.prepare('SELECT * FROM promo_codes WHERE code = ? AND active = 1')
      .get(String(promoCode).trim().toUpperCase());
    if (!row) return res.status(400).json({ error: 'Промокод недействителен' });
    promo = row.code;
    discount = Math.round(subtotal * row.discount / 100);
  }

  const afterDiscount = subtotal - discount;
  const delivery = afterDiscount >= 2000 ? 0 : 250;
  const total = afterDiscount + delivery;

  const tx = db.transaction(() => {
    const info = db.prepare(`
      INSERT INTO orders (user_id, address, comment, subtotal, delivery_fee, total, promo_code, discount)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(req.user.id, address.trim(), comment || null, subtotal, delivery, total, promo, discount);

    const insertItem = db.prepare(`
      INSERT INTO order_items (order_id, pizza_id, name, description, price, quantity, is_custom, options)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const it of items) {
      insertItem.run(
        info.lastInsertRowid,
        it.pizzaId || null, it.name, it.description || null,
        it.price, it.quantity, it.isCustom ? 1 : 0,
        it.options ? JSON.stringify(it.options) : null
      );
    }

    // Записываем начальный статус в историю
    db.prepare('INSERT INTO order_status_history (order_id, status, changed_by) VALUES (?, ?, ?)')
      .run(info.lastInsertRowid, 'new', req.user.id);

    return info.lastInsertRowid;
  });

  res.json({ id: tx(), subtotal, discount, delivery, total });
});

// ---------- Заказы: список ----------
app.get('/api/orders', auth, (req, res) => {
  const orders = db.prepare(
    'SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC'
  ).all(req.user.id);

  const itemsStmt = db.prepare('SELECT * FROM order_items WHERE order_id = ?');
  const result = orders.map(o => ({
    id: o.id,
    address: o.address,
    comment: o.comment,
    subtotal: o.subtotal,
    delivery: o.delivery_fee,
    total: o.total,
    promoCode: o.promo_code,
    discount: o.discount,
    status: o.status,
    date: o.created_at,
    items: itemsStmt.all(o.id).map(i => ({
      name: i.name,
      description: i.description,
      price: i.price,
      quantity: i.quantity,
      isCustom: !!i.is_custom,
      options: i.options ? JSON.parse(i.options) : null,
    })),
  }));
  res.json(result);
});

// ---------- Заказы: отмена ----------
app.put('/api/orders/:id/cancel', auth, (req, res) => {
  const id = Number(req.params.id);
  const row = db.prepare('SELECT * FROM orders WHERE id = ? AND user_id = ?').get(id, req.user.id);
  if (!row) return res.status(404).json({ error: 'Заказ не найден' });
  if (row.status !== 'new') return res.status(400).json({ error: 'Отменить можно только новый заказ' });
  db.transaction(() => {
    db.prepare("UPDATE orders SET status = 'cancelled' WHERE id = ?").run(id);
    db.prepare('INSERT INTO order_status_history (order_id, status, changed_by) VALUES (?, ?, ?)')
      .run(id, 'cancelled', req.user.id);
  })();
  res.json({ ok: true });
});

// ---------- Промокоды ----------
app.post('/api/promo/check', auth, (req, res) => {
  const { code } = req.body || {};
  if (!code) return res.status(400).json({ error: 'Введи код' });
  const row = db.prepare('SELECT * FROM promo_codes WHERE code = ? AND active = 1')
    .get(String(code).trim().toUpperCase());
  if (!row) return res.status(404).json({ error: 'Промокод не найден' });
  res.json({ code: row.code, discount: row.discount });
});

// ---------- Избранное ----------
app.get('/api/favorites', auth, (req, res) => {
  const rows = db.prepare('SELECT pizza_id FROM favorites WHERE user_id = ?').all(req.user.id);
  res.json(rows.map(r => r.pizza_id));
});

app.post('/api/favorites/:pizzaId', auth, (req, res) => {
  const pid = Number(req.params.pizzaId);
  db.prepare('INSERT OR IGNORE INTO favorites (user_id, pizza_id) VALUES (?, ?)').run(req.user.id, pid);
  res.json({ ok: true });
});

app.delete('/api/favorites/:pizzaId', auth, (req, res) => {
  const pid = Number(req.params.pizzaId);
  db.prepare('DELETE FROM favorites WHERE user_id = ? AND pizza_id = ?').run(req.user.id, pid);
  res.json({ ok: true });
});

// ---------- АДМИН: заказы ----------
app.get('/api/admin/orders', auth, admin, (req, res) => {
  const status = req.query.status;
  let sql = 'SELECT o.*, u.name AS user_name, u.email AS user_email FROM orders o JOIN users u ON u.id = o.user_id';
  const params = [];
  if (status) { sql += ' WHERE o.status = ?'; params.push(status); }
  sql += ' ORDER BY o.id DESC';
  const orders = db.prepare(sql).all(...params);
  const itemsStmt = db.prepare('SELECT * FROM order_items WHERE order_id = ?');
  res.json(orders.map(o => ({
    id: o.id, status: o.status, date: o.created_at,
    address: o.address, comment: o.comment,
    subtotal: o.subtotal, delivery: o.delivery_fee,
    discount: o.discount, promoCode: o.promo_code, total: o.total,
    user: { id: o.user_id, name: o.user_name, email: o.user_email },
    items: itemsStmt.all(o.id).map(i => ({
      name: i.name, description: i.description,
      price: i.price, quantity: i.quantity,
      isCustom: !!i.is_custom, options: i.options ? JSON.parse(i.options) : null,
    })),
  })));
});

app.put('/api/admin/orders/:id/status', auth, admin, (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body || {};
  const allowed = ['new', 'cooking', 'delivering', 'done', 'cancelled'];
  if (!allowed.includes(status)) return res.status(400).json({ error: 'Недопустимый статус' });
  const order = db.prepare('SELECT id FROM orders WHERE id = ?').get(id);
  if (!order) return res.status(404).json({ error: 'Заказ не найден' });
  db.transaction(() => {
    db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, id);
    db.prepare('INSERT INTO order_status_history (order_id, status, changed_by) VALUES (?, ?, ?)')
      .run(id, status, req.user.id);
  })();
  res.json({ ok: true });
});

// ---------- АДМИН: пользователи ----------
app.get('/api/admin/users', auth, admin, (req, res) => {
  const rows = db.prepare(`
    SELECT u.id, u.name, u.email, u.phone, u.role, u.created_at,
           (SELECT COUNT(*) FROM orders WHERE user_id = u.id) AS orders_count
    FROM users u ORDER BY u.id DESC
  `).all();
  res.json(rows);
});

// ---------- АДМИН: меню ----------
app.put('/api/admin/pizzas/:id', auth, admin, (req, res) => {
  const id = Number(req.params.id);
  const { price, is_active } = req.body || {};
  const fields = [], params = [];
  if (price != null)     { fields.push('price = ?');     params.push(Number(price)); }
  if (is_active != null) { fields.push('is_active = ?'); params.push(is_active ? 1 : 0); }
  if (!fields.length) return res.status(400).json({ error: 'Нечего обновлять' });
  params.push(id);
  db.prepare(`UPDATE pizzas SET ${fields.join(', ')} WHERE id = ?`).run(...params);
  res.json({ ok: true });
});

// ---------- АДМИН: промокоды ----------
app.get('/api/admin/promos', auth, admin, (req, res) => {
  res.json(db.prepare('SELECT * FROM promo_codes ORDER BY id DESC').all());
});

app.post('/api/admin/promos', auth, admin, (req, res) => {
  const { code, discount } = req.body || {};
  if (!code || !discount) return res.status(400).json({ error: 'Нужны код и скидка' });
  try {
    const info = db.prepare('INSERT INTO promo_codes (code, discount, active) VALUES (?, ?, 1)')
      .run(String(code).trim().toUpperCase(), Number(discount));
    res.json({ id: info.lastInsertRowid });
  } catch {
    res.status(409).json({ error: 'Такой код уже есть' });
  }
});

app.put('/api/admin/promos/:id', auth, admin, (req, res) => {
  const id = Number(req.params.id);
  const { active } = req.body || {};
  db.prepare('UPDATE promo_codes SET active = ? WHERE id = ?').run(active ? 1 : 0, id);
  res.json({ ok: true });
});

// ---------- Старт ----------
app.listen(PORT, () => {
  console.log(`PIZZARIO API работает на http://localhost:${PORT}`);
});