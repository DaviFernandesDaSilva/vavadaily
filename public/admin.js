const $ = (id) => document.getElementById(id);

async function api(path, opts = {}) {
  const res = await fetch(path, { headers: { 'Content-Type': 'application/json' }, ...opts });
  const body = await res.json().catch(() => ({}));
  return { status: res.status, body };
}

function showError(message) {
  const el = $('admin-error');
  el.textContent = message ?? '';
  el.hidden = !message;
}

function renderCodes({ env, generated, envString }) {
  const rows = [
    ...env.map((c) => ({ ...c, fixed: true })),
    ...generated.map((c) => ({ ...c, fixed: false })),
  ];
  $('codes-list').innerHTML = rows.length
    ? rows
        .map(
          (c) => `<div class="card" style="min-height:auto;margin-bottom:8px">
            <div class="name">${c.label}</div>
            <div class="price" style="color:var(--text)">${c.code}</div>
            ${c.fixed ? '<div class="tier" style="color:var(--muted)">fixo no Render</div>' : `<button class="ghost" data-revoke="${c.label}" type="button">Revogar</button>`}
          </div>`,
        )
        .join('')
    : '<p class="muted">Nenhum código ainda.</p>';
  $('env-string').value = envString ?? '';
  for (const btn of document.querySelectorAll('[data-revoke]')) {
    btn.addEventListener('click', async () => {
      const { status, body } = await api(`/api/admin/codes/${btn.dataset.revoke}`, { method: 'DELETE' });
      if (status === 200) return loadCodes();
      showError(body.message ?? 'Não consegui revogar.');
    });
  }
}

async function loadCodes() {
  const { status, body } = await api('/api/admin/codes');
  if (status !== 200) return false;
  renderCodes(body);
  $('admin-login').hidden = true;
  $('admin-panel').hidden = false;
  return true;
}

$('admin-login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const { status, body } = await api('/api/admin/login', {
    method: 'POST',
    body: JSON.stringify({ token: $('admin-token').value.trim() }),
  });
  if (status === 200) {
    $('admin-token').value = '';
    return loadCodes();
  }
  const el = $('admin-login-error');
  el.textContent = body.message ?? 'Token inválido.';
  el.hidden = false;
});

$('gen-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  showError('');
  const { status, body } = await api('/api/admin/codes', {
    method: 'POST',
    body: JSON.stringify({ name: $('gen-name').value.trim() }),
  });
  if (status !== 200) return showError(body.message ?? 'Não consegui gerar.');
  $('gen-name').value = '';
  const result = $('gen-result');
  result.textContent = `Código do ${body.label}: ${body.code} — manda pra ele.`;
  result.hidden = false;
  loadCodes();
});

$('copy-env').addEventListener('click', async () => {
  await navigator.clipboard.writeText($('env-string').value).catch(() => {});
  $('copy-env').textContent = 'Copiado';
  setTimeout(() => ($('copy-env').textContent = 'Copiar linha'), 1500);
});

loadCodes();
