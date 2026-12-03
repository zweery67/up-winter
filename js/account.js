document.addEventListener('DOMContentLoaded', async () => {
    if (!getToken()) { location.href = 'auth.html'; return; }
  
    let user;
    try { user = await api('/me'); }
    catch { clearAuth(); location.href = 'auth.html'; return; }
    setCurrentUser(user);
  
    document.getElementById('profileName').textContent = user.name;
    document.getElementById('profileEmail').textContent = user.email;
    document.getElementById('accountName').value = user.name;
    document.getElementById('accountPhone').value = user.phone || '';
    document.getElementById('accountEmail').value = user.email;
  
    document.getElementById('profileForm').addEventListener('submit', async e => {
      e.preventDefault();
      try {
        const updated = await api('/me', {
          method: 'PUT',
          body: JSON.stringify({
            name: document.getElementById('accountName').value.trim(),
            phone: document.getElementById('accountPhone').value.trim(),
          }),
        });
        setCurrentUser(updated);
        document.getElementById('profileName').textContent = updated.name;
        document.getElementById('profileMessage').innerHTML =
          '<div class="notice">Изменения сохранены.</div>';
      } catch (err) {
        document.getElementById('profileMessage').innerHTML =
          '<div class="notice" style="background:#fff0e9;color:#a52d22">' + err.message + '</div>';
      }
    });
  
    document.getElementById('logoutButton').addEventListener('click', () => {
      clearAuth();
      location.href = 'index.html';
    });
  
    const statusMap = {
      new: ['Новый', 'status-new'],
      cooking: ['Готовится', 'status-cooking'],
      delivering: ['В пути', 'status-delivering'],
      done: ['Доставлен', 'status-done'],
      cancelled: ['Отменён', 'status-cancelled'],
    };
  
    async function loadOrders() {
      try {
        const orders = await api('/orders');
        const wrap = document.getElementById('ordersList');
        if (!orders.length) {
          wrap.innerHTML =
            '<div class="empty-state"><strong>Пока нет заказов</strong>Твои оформленные заказы появятся здесь.</div>';
          return;
        }
        wrap.innerHTML = orders.map(o => {
          const [label, cls] = statusMap[o.status] || ['—', ''];
          const items = o.items.map(it =>
            `<div class="order-line"><span>${it.name} × ${it.quantity}</span><span>${money(it.price * it.quantity)}</span></div>`
          ).join('');
          return `
          <div class="order-card" data-id="${o.id}">
            <div class="order-head">
              <span><b>Заказ №${o.id}</b><br><small class="muted">${new Date(o.date).toLocaleDateString('ru-RU')} · ${o.items.length} поз.</small></span>
              <span class="order-status ${cls}">${label}</span>
            </div>
            <div class="order-body">
              ${items}
              <div class="order-line" style="border-top:1px solid var(--line);margin-top:8px;padding-top:8px"><span>Доставка</span><span>${o.delivery ? money(o.delivery) : 'Бесплатно'}</span></div>
              ${o.discount ? `<div class="order-line"><span>Скидка (${o.promoCode})</span><span>−${money(o.discount)}</span></div>` : ''}
              <div class="order-line"><b>Итого</b><b>${money(o.total)}</b></div>
              <div class="order-meta">Адрес: ${o.address}${o.comment ? '<br>Комментарий: ' + o.comment : ''}</div>
              ${o.status === 'new' ? `<button class="cancel-btn" data-cancel="${o.id}">Отменить заказ</button>` : ''}
            </div>
          </div>`;
        }).join('');
      } catch (err) {
        document.getElementById('ordersList').innerHTML =
          '<div class="empty-state">' + err.message + '</div>';
      }
    }
  
    await loadOrders();
  
    document.getElementById('ordersList').addEventListener('click', async e => {
      const cancelBtn = e.target.closest('[data-cancel]');
      if (cancelBtn) {
        e.stopPropagation();
        if (!confirm('Отменить заказ?')) return;
        try {
          await api('/orders/' + cancelBtn.dataset.cancel + '/cancel', { method: 'PUT' });
          await loadOrders();
        } catch (err) { alert(err.message); }
        return;
      }
      const card = e.target.closest('.order-card');
      if (card) card.classList.toggle('open');
    });
  });