const API = '/api/users';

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
  const res = await fetch(API);
  const users = await res.json();
  const tbody = document.getElementById('userList');
  if (!users.length) {
    tbody.innerHTML = '<tr><td colspan="5" style="color:#aaa;">No users yet.</td></tr>';
    return;
  }
  tbody.innerHTML = users.map(u => `
    <tr>
      <td>${u.id}</td>
      <td>${escapeHtml(u.name)}</td>
      <td>${escapeHtml(u.email)}</td>
      <td>${new Date(u.created_at).toLocaleDateString()}</td>
      <td>
        <button class="btn-edit" data-action="edit" data-id="${u.id}" data-name="${escapeHtml(u.name)}" data-email="${escapeHtml(u.email)}">Edit</button>
        <button class="btn-danger" data-action="delete" data-id="${u.id}">Delete</button>
      </td>
    </tr>`).join('');
}

async function saveUser() {
  const id    = document.getElementById('editId').value;
  const name  = document.getElementById('name').value.trim();
  const email = document.getElementById('email').value.trim();
  if (!name || !email) return showMsg('Name and email are required.', 'error');

  const method = id ? 'PUT' : 'POST';
  const url    = id ? `${API}/${id}` : API;
  const res    = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, email }) });
  const data   = await res.json();

  if (res.ok) {
    showMsg(id ? 'User updated!' : 'User created!', 'success');
    cancelEdit();
    loadUsers();
  } else {
    showMsg(data.error || JSON.stringify(data.errors), 'error');
  }
}

function editUser(id, name, email) {
  document.getElementById('editId').value = id;
  document.getElementById('name').value   = name;
  document.getElementById('email').value  = email;
  document.getElementById('form-title').textContent = `Edit User #${id}`;
  document.getElementById('cancelBtn').style.display = 'inline-block';
}

function cancelEdit() {
  document.getElementById('editId').value = '';
  document.getElementById('name').value   = '';
  document.getElementById('email').value  = '';
  document.getElementById('form-title').textContent = 'Add New User';
  document.getElementById('cancelBtn').style.display = 'none';
}

async function deleteUser(id) {
  if (!confirm('Delete this user?')) return;
  const res = await fetch(`${API}/${id}`, { method: 'DELETE' });
  if (res.ok) { showMsg('User deleted.', 'success'); loadUsers(); }
  else showMsg('Delete failed.', 'error');
}

// Event listeners — replaces onclick attributes (blocked by CSP)
document.getElementById('saveBtn').addEventListener('click', saveUser);
document.getElementById('cancelBtn').addEventListener('click', cancelEdit);

// Event delegation for Edit/Delete buttons inside the table
document.getElementById('userList').addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;
  const { action, id, name, email } = btn.dataset;
  if (action === 'edit')   editUser(id, name, email);
  if (action === 'delete') deleteUser(id);
});

loadUsers();
