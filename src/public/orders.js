const ORDERS_API = '/api/orders';
const USERS_API  = '/api/users';

function showMsg(text, type) {
  const el = document.getElementById('msg');
  el.textContent = text;
  el.className = type;
  el.style.display = 'block';
  setTimeout(() => { el.style.display = 'none'; }, 3000);
}

function escapeHtml(str) {
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

async function loadUsers() {
  const res   = await fetch(USERS_API);
  const users = await res.json();
  const sel   = document.getElementById('userId');
  sel.innerHTML = '<option value="">Select a User...</option>';
  users.forEach(u => {
    const opt = document.createElement('option');
    opt.value       = u.id;
    opt.textContent = `${u.name} (${u.email})`;
    sel.appendChild(opt);
  });
}

async function loadOrders() {
  const res    = await fetch(ORDERS_API);
  const orders = await res.json();
  const tbody  = document.getElementById('orderList');
  if (!orders.length) {
    tbody.innerHTML = '<tr><td colspan="7" style="color:#aaa;">No orders yet.</td></tr>';
    return;
  }
  tbody.innerHTML = orders.map(o => `
    <tr>
      <td>${o.id}</td>
      <td>${escapeHtml(o.user_name)} <small style="color:#aaa;">#${o.user_id}</small></td>
      <td>${escapeHtml(o.product)}</td>
      <td>${o.quantity}</td>
      <td><span class="status-${o.status}">${o.status}</span></td>
      <td>${new Date(o.created_at).toLocaleDateString()}</td>
      <td>
        <select class="status-select" data-id="${o.id}" style="width:auto;margin:0;padding:6px;">
          <option value="">Update status...</option>
          <option value="pending">pending</option>
          <option value="processing">processing</option>
          <option value="shipped">shipped</option>
          <option value="delivered">delivered</option>
          <option value="cancelled">cancelled</option>
        </select>
        <button class="btn-danger" data-action="delete" data-id="${o.id}" style="padding:6px 10px;">Delete</button>
      </td>
    </tr>`).join('');
}

async function createOrder() {
  const user_id  = document.getElementById('userId').value;
  const product  = document.getElementById('product').value.trim();
  const quantity = parseInt(document.getElementById('quantity').value);

  if (!user_id) return showMsg('Please select a user.', 'error');
  if (!product) return showMsg('Product name is required.', 'error');

  const res  = await fetch(ORDERS_API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ user_id: parseInt(user_id), product, quantity })
  });
  const data = await res.json();

  if (res.ok) {
    showMsg('Order created!', 'success');
    document.getElementById('product').value  = '';
    document.getElementById('quantity').value = '1';
    document.getElementById('userId').value   = '';
    loadOrders();
  } else {
    showMsg(data.error || JSON.stringify(data.errors), 'error');
  }
}

async function updateStatus(id, status) {
  const res = await fetch(`${ORDERS_API}/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status })
  });
  if (res.ok) { showMsg('Status updated!', 'success'); loadOrders(); }
  else        { showMsg('Update failed.', 'error'); }
}

async function deleteOrder(id) {
  if (!confirm('Delete this order?')) return;
  const res = await fetch(`${ORDERS_API}/${id}`, { method: 'DELETE' });
  if (res.ok) { showMsg('Order deleted.', 'success'); loadOrders(); }
  else        { showMsg('Delete failed.', 'error'); }
}

// Static button
document.getElementById('saveBtn').addEventListener('click', createOrder);

// Event delegation for table actions
document.getElementById('orderList').addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  if (btn && btn.dataset.action === 'delete') deleteOrder(btn.dataset.id);
});

document.getElementById('orderList').addEventListener('change', (e) => {
  if (e.target.classList.contains('status-select') && e.target.value) {
    updateStatus(e.target.dataset.id, e.target.value);
  }
});

loadUsers();
loadOrders();
