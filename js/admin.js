const STATUSES = {
  new: 'Новый', cooking: 'Готовится', delivering: 'В пути', done: 'Доставлен', cancelled: 'Отменён'
};
const BADGE = {
  new: 'badge-new', cooking: 'badge-cooking', delivering: 'badge-delivering',
  done: 'badge-done', cancelled: 'badge-cancelled'
};

function tabSwitch(tab) {
  document.querySelectorAll('.admin-tab').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  ['orders', 'users', 'pizzas', 'promos'].forEach(t => {
    document.getElementById('panel-' + t).hidden = t !== tab;
  });
  if (tab === 'users') loadUsers();
  if (tab === 'pizzas') loadPizzas();
  if (tab === 'promos') loadPromos();
}

async function loadOrders() {
  const filter = document.getElementById('ordersFilter').value;
  const wrap = document.getElementById('adminOrders');
  wrap.innerHTML = '<div class="admin-meta">Загрузка…</div>';
  try {
    const orders = await api('/admin/orders' + (filter ? '?status=' + filter : ''));
    if (!orders.length) { wrap.innerHTML = '<div class="empty-state">Заказов нет</div>'; return; }
    wrap.innerHTML = orders.map(o => `
      <div class="admin-card" data-order="${o.id}">
        <div class="admin-card-head">
          <div>
            <b>Заказ №${o.id}</b> <span class="admin-badge ${BADGE[o.status]}">${STATUSES[o.status]}</span>
            <div class="admin-meta">${new Date(o.date).toLocaleString('ru-RU')} · ${o.user.name} (${o.user.email})</div>
            <div class="admin-meta">Адрес: ${o.address}${o.comment ? ' · ' + o.comment : ''}</div>
          </div>
          <b>${money(o.total)}</b>
        </div>
        <div class="admin-items">
          ${o.items.map(it => `<div><span>${it.name} × ${it.quantity}${it.isCustom ? ' (кастом)' : ''}</span><span>${money(it.price * it.quantity)}</span></div>`).join('')}
          <div style="border-top:1px solid var(--line);padding-top:6px;margin-top:6px"><span>Доставка</span><span>${o.delivery ? money(o.delivery) : 'Бесплатно'}</span></div>
          ${o.discount ? `<div><span>Скидка (${o.promoCode})</span><span>−${money(o.discount)}</span></div>` : ''}
        </div>
        <div class="admin-actions">
          <select data-status-select="${o.id}">
            ${Object.entries(STATUSES).map(([k, v]) => `<option value="${k}" ${k === o.status ? 'selected' : ''}>${v}</option>`).join('')}
          </select>
          <button data-status-apply="${o.id}">Применить</button>
        </div>
      </div>`).join('');
  } catch (err) { wrap.innerHTML = '<div class="empty-state">' + err.message + '</div>'; }
}

async function loadUsers() {
  const wrap = document.getElementById('adminUsers');
  wrap.innerHTML = '<div class="admin-meta">Загрузка…</div>';
  try {
    const users = await api('/admin/users');
    wrap.innerHTML = users.map(u => `
      <div class="admin-card">
        <div class="admin-card-head">
          <div>
            <b>${u.name}</b> ${u.role === 'admin' ? '<span class="admin-badge badge-done">админ</span>' : ''}
            <div class="admin-meta">${u.email}${u.phone ? ' · ' + u.phone : ''}</div>
          </div>
          <div class="admin-meta">Заказов: ${u.orders_count}</div>
        </div>
      </div>`).join('');
  } catch (err) { wrap.innerHTML = '<div class="empty-state">' + err.message + '</div>'; }
}

async function loadPizzas() {
  const wrap = document.getElementById('adminPizzas');
  wrap.innerHTML = '<div class="admin-meta">Загрузка…</div>';
  try {
    const list = await api('/pizzas');
    wrap.innerHTML = list.map(p => `
      <div class="admin-card ${p.is_active ? '' : 'admin-off'}">
        <div class="admin-card-head">
          <div>
            <b>${p.name}</b>
            <div class="admin-meta">${p.slug} · ${p.category}</div>
          </div>
          <div class="admin-actions">
            <input class="admin-input" type="number" value="${p.price}" data-price-input="${p.id}">
            <button data-price-save="${p.id}">Сохранить цену</button>
            <button data-toggle="${p.id}" data-active="${p.is_active ? 1 : 0}">
              ${p.is_active ? 'Скрыть' : 'Показать'}
            </button>
          </div>
        </div>
      </div>`).join('');
  } catch (err) { wrap.innerHTML = '<div class="empty-state">' + err.message + '</div>'; }
}

async function loadPromos() {
  const wrap = document.getElementById('adminPromos');
  wrap.innerHTML = '<div class="admin-meta">Загрузка…</div>';
  try {
    const list = await api('/admin/promos');
    wrap.innerHTML = list.length ? list.map(p => `
      <div class="admin-card ${p.active ? '' : 'admin-off'}">
        <div class="admin-card-head">
          <div><b>${p.code}</b> <div class="admin-meta">−${p.discount}%</div></div>
          <button data-promo-toggle="${p.id}" data-active="${p.active ? 1 : 0}">${p.active ? 'Выключить' : 'Включить'}</button>
        </div>
      </div>`).join('') : '<div class="empty-state">Промокодов пока нет</div>';
  } catch (err) { wrap.innerHTML = '<div class="empty-state">' + err.message + '</div>'; }
}

document.addEventListener('DOMContentLoaded', async () => {
  if (!getToken()) { location.href = 'auth.html'; return; }
  try {
    const me = await api('/me');
    if (me.role !== 'admin') { location.href = 'index.html'; return; }
    document.getElementById('adminName').textContent = me.name;
  } catch { location.href = 'auth.html'; return; }

  document.querySelectorAll('.admin-tab').forEach(b => b.addEventListener('click', () => tabSwitch(b.dataset.tab)));
  document.getElementById('ordersFilter').addEventListener('change', loadOrders);
  document.getElementById('refreshOrders').addEventListener('click', loadOrders);

  document.getElementById('adminOrders').addEventListener('click', async e => {
    const btn = e.target.closest('[data-status-apply]');
    if (!btn) return;
    const id = btn.dataset.statusApply;
    const status = document.querySelector(`[data-status-select="${id}"]`).value;
    try { await api('/admin/orders/' + id + '/status', { method: 'PUT', body: JSON.stringify({ status }) });
      loadOrders();
    } catch (err) { alert(err.message); }
  });

  document.getElementById('adminPizzas').addEventListener('click', async e => {
    const save = e.target.closest('[data-price-save]');
    if (save) {
      const id = save.dataset.priceSave;
      const price = Number(document.querySelector(`[data-price-input="${id}"]`).value);
      try { await api('/admin/pizzas/' + id, { method: 'PUT', body: JSON.stringify({ price }) }); loadPizzas(); }
      catch (err) { alert(err.message); }
      return;
    }
    const toggle = e.target.closest('[data-toggle]');
    if (toggle) {
      const id = toggle.dataset.toggle;
      const active = toggle.dataset.active === '1' ? 0 : 1;
      try { await api('/admin/pizzas/' + id, { method: 'PUT', body: JSON.stringify({ is_active: active }) }); loadPizzas(); }
      catch (err) { alert(err.message); }
    }
  });

  document.getElementById('adminPromos').addEventListener('click', async e => {
    const btn = e.target.closest('[data-promo-toggle]');
    if (!btn) return;
    const id = btn.dataset.promoToggle;
    const active = btn.dataset.active === '1' ? 0 : 1;
    try { await api('/admin/promos/' + id, { method: 'PUT', body: JSON.stringify({ active }) }); loadPromos(); }
    catch (err) { alert(err.message); }
  });

  document.getElementById('promoCreateForm').addEventListener('submit', async e => {
    e.preventDefault();
    const code = document.getElementById('newPromoCode').value.trim();
    const discount = Number(document.getElementById('newPromoDiscount').value);
    const msg = document.getElementById('promoCreateMsg');
    try {
      await api('/admin/promos', { method: 'POST', body: JSON.stringify({ code, discount }) });
      msg.textContent = 'Создан';
      document.getElementById('promoCreateForm').reset();
      loadPromos();
    } catch (err) { msg.textContent = err.message; }
  });

  tabSwitch('orders');
  loadOrders();
});