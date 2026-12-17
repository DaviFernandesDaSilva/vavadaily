const RIOT_AUTHORIZE =
  'https://auth.riotgames.com/authorize?redirect_uri=https%3A%2F%2Fplayvalorant.com%2Fopt_in' +
  '&client_id=play-valorant-web-prod&response_type=token%20id_token&scope=account%20openid&nonce=1';

const $ = (id) => document.getElementById(id);
const screens = ['invite', 'login', 'store', 'loading'];
let countdownTimer = null;

function show(name) {
  for (const s of screens) $(`screen-${s}`).hidden = s !== name;
}

function showError(id, message) {
  const el = $(id);
  el.textContent = message;
  el.hidden = !message;
}

async function api(path, opts = {}) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    ...opts,
  });
  const body = await res.json().catch(() => ({}));
  return { status: res.status, body };
}

function fmtCountdown(ms) {
  if (ms <= 0) return '00:00:00';
  const s = Math.floor(ms / 1000);
  const h = String(Math.floor(s / 3600)).padStart(2, '0');
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const sec = String(s % 60).padStart(2, '0');
  return `${h}:${m}:${sec}`;
}

function cardHtml(skin, night = false, i = 0) {
  const color = skin.tier?.color ?? '#ff4655';
  const price = night
    ? `<span class="old">${skin.price}</span>${skin.discountPrice} VP <span class="discount">-${skin.discountPercent}%</span>`
    : `${skin.price} VP`;
  const img = skin.image ? `<img src="/img?u=${encodeURIComponent(skin.image)}" alt="" loading="lazy" />` : '';
  return `<article class="card" style="--i:${i};border-top-color:${color}">
    <div class="img-wrap">${img}</div>
    <div class="tier" style="color:${color}">${skin.tier?.name ?? ''}</div>
    <div class="name">${skin.name}</div>
    <div class="price">${price}</div>
  </article>`;
}

function renderStore(store) {
  $('store-grid').innerHTML = store.skins.map((s, i) => cardHtml(s, false, i)).join('');
  if (window.__vavaName && window.__vavaName !== 'convidado') {
    document.querySelector('#screen-store h1').textContent = `Loja de hoje, ${window.__vavaName}`;
  }

  const wallet = $('wallet');
  if (store.wallet?.vp != null) {
    wallet.innerHTML = `<span class="vp">${store.wallet.vp} VP</span><span class="rad">${store.wallet.radianite} Radianite</span>`;
    wallet.hidden = false;
  } else {
    wallet.hidden = true;
  }

  const nm = store.nightMarket;
  $('night-market').hidden = !nm;
  if (nm) $('nm-grid').innerHTML = nm.offers.map((s, i) => cardHtml(s, true, i)).join('');

  clearInterval(countdownTimer);
  const refreshAt = Date.parse(store.refreshAt);
  const nmEnd = nm?.remainingSeconds ? Date.now() + nm.remainingSeconds * 1000 : null;
  const tick = () => {
    $('countdown').textContent = fmtCountdown(refreshAt - Date.now());
    if (nmEnd) $('nm-countdown').textContent = fmtCountdown(nmEnd - Date.now());
  };
  tick();
  countdownTimer = setInterval(tick, 1000);
}

async function loadStore(refresh = false) {
  show('loading');
  const { status, body } = await api(`/api/store${refresh ? '?refresh=1' : ''}`);
  if (status === 200) {
    renderStore(body);
    show('store');
    return;
  }
  if (body.error === 'token_expired' || body.error === 'login_required') {
    showError('login-error', body.message ?? 'Tua sessão expirou. Cola um link novo.');
    show('login');
    return;
  }
  showError('store-error', body.message ?? 'Algo deu errado. Tenta de novo.');
  show('store');
}

// Bookmarklet flow: after the Riot login, the bookmarklet sends the
// browser here with the tokens in the URL fragment. Grab them, wipe
// the fragment from the address bar/history, and log in automatically.
let pendingLink = null;
function captureHashLink() {
  const hash = location.hash;
  if (hash.includes('access_token=')) {
    pendingLink = `https://playvalorant.com/opt_in/${hash}`;
    history.replaceState(null, '', location.pathname + location.search);
    return;
  }
  // PWA share target: /share?url=<riot redirect url>
  const params = new URLSearchParams(location.search);
  const shared = params.get('url') ?? params.get('text') ?? '';
  if (shared.includes('access_token=')) {
    pendingLink = shared;
    history.replaceState(null, '', '/');
  }
}

async function doLogin(link) {
  showError('login-error', '');
  const { status, body } = await api('/api/login', {
    method: 'POST',
    body: JSON.stringify({ link }),
  });
  if (status === 200) {
    pendingLink = null;
    $('login-link').value = '';
    return loadStore();
  }
  showError('login-error', body.message ?? 'Não consegui entrar com esse link.');
  show('login');
}

async function boot() {
  captureHashLink();
  $('riot-link').href = RIOT_AUTHORIZE;
  const { body } = await api('/api/me');
  window.__vavaName = body.name;
  if (!body.invited) return show('invite');
  if (body.loggedIn) return loadStore();
  if (pendingLink) return doLogin(pendingLink);
  show('login');
}

$('invite-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  showError('invite-error', '');
  const { status, body } = await api('/api/invite', {
    method: 'POST',
    body: JSON.stringify({ code: $('invite-code').value.trim() }),
  });
  if (status === 200) {
    window.__vavaName = body.name;
    if (pendingLink) return doLogin(pendingLink);
    return show('login');
  }
  showError('invite-error', body.message ?? 'Código inválido.');
});

$('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = e.target.querySelector('button');
  btn.disabled = true;
  await doLogin($('login-link').value.trim());
  btn.disabled = false;
});

$('paste-btn').addEventListener('click', async () => {
  showError('login-error', '');
  try {
    const text = await navigator.clipboard.readText();
    if (text.includes('access_token=')) return doLogin(text.trim());
    $('login-link').value = text;
    showError('login-error', 'Isso que tu copiou não é o link da Riot. Copia o link inteiro da barra de endereço depois do login.');
  } catch {
    showError('login-error', 'O navegador não deixou ler a área de transferência. Cola o link no campo abaixo.');
    $('login-link').focus();
  }
});

$('copy-bookmarklet').addEventListener('click', async () => {
  const code = $('bookmarklet-code').value;
  try {
    await navigator.clipboard.writeText(code);
    $('copy-bookmarklet').textContent = 'Copiado';
  } catch {
    $('bookmarklet-code').select();
  }
  setTimeout(() => ($('copy-bookmarklet').textContent = 'Copiar código'), 1500);
});

$('refresh-btn').addEventListener('click', () => loadStore(true));

$('logout-btn').addEventListener('click', async () => {
  await api('/api/logout', { method: 'POST', body: '{}' });
  $('wallet').hidden = true;
  show('login');
});

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}

boot();
