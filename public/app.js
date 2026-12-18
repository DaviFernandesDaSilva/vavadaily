const RIOT_AUTHORIZE =
  'https://auth.riotgames.com/authorize?redirect_uri=https%3A%2F%2Fplayvalorant.com%2Fopt_in' +
  '&client_id=play-valorant-web-prod&response_type=token%20id_token&scope=account%20openid&nonce=1';

const $ = (id) => document.getElementById(id);
const screens = ['invite', 'install', 'login', 'store', 'loading'];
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
  return `<article class="card" style="--i:${i};--tier:${color}">
    <div class="img-wrap">${img}</div>
    <div class="tier">${skin.tier?.name ?? ''}</div>
    <div class="name">${skin.name}</div>
    <div class="price">${price}</div>
  </article>`;
}

let currentStore = null;

function loadImg(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapText(ctx, text, maxWidth) {
  const words = String(text).split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines.slice(0, 2);
}

async function drawCard(ctx, skin, x, y, w, h, night = false) {
  const color = skin.tier?.color ?? '#ff4655';
  // Diagonal-cut panel (top-right corner), tier bar on the left edge —
  // mirrors the on-screen card.
  const cut = 26;
  ctx.fillStyle = '#171014';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w - cut, y);
  ctx.lineTo(x + w, y + cut);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = color;
  ctx.fillRect(x, y, 10, h);

  if (skin.image) {
    const img = await loadImg(`/img?u=${encodeURIComponent(skin.image)}`);
    if (img) {
      const maxW = w - 40;
      const maxH = 150;
      const scale = Math.min(maxW / img.width, maxH / img.height);
      const iw = img.width * scale;
      const ih = img.height * scale;
      ctx.drawImage(img, x + (w - iw) / 2, y + 30 + (maxH - ih) / 2, iw, ih);
    }
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = color;
  ctx.font = '700 25px "Barlow Condensed", Manrope, sans-serif';
  ctx.fillText((skin.tier?.name ?? '').toUpperCase(), x + 28, y + 222);

  ctx.fillStyle = '#ece8e1';
  ctx.font = '700 40px "Barlow Condensed", Manrope, sans-serif';
  const lines = wrapText(ctx, skin.name.toUpperCase(), w - 56);
  lines.forEach((line, i) => ctx.fillText(line, x + 28, y + 266 + i * 42));

  ctx.fillStyle = '#ffd166';
  ctx.font = '700 42px "Barlow Condensed", Manrope, sans-serif';
  const price = night ? `${skin.discountPrice} VP  (-${skin.discountPercent}%)` : `${skin.price} VP`;
  ctx.fillText(price, x + 24, y + h - 26);
}

async function buildShareImage() {
  const store = currentStore;
  if (!store) return null;
  await document.fonts.ready;
  const W = 1080;
  const cardW = 492;
  const cardH = 380;
  const gap = 24;
  const headerH = 190;
  const nm = store.nightMarket?.offers?.length ? store.nightMarket.offers.slice(0, 6) : [];
  const dailyRows = Math.ceil(store.skins.length / 2);
  const nmRows = Math.ceil(nm.length / 2);
  const dailyH = dailyRows * cardH + (dailyRows - 1) * gap;
  const nmH = nm.length ? 90 + nmRows * cardH + (nmRows - 1) * gap : 0;
  const H = headerH + dailyH + nmH + 110;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0e0a0c';
  ctx.fillRect(0, 0, W, H);
  // Red diagonal slash, echoing the on-screen identity.
  ctx.fillStyle = '#ff4655';
  ctx.beginPath();
  ctx.moveTo(W - 330, 0);
  ctx.lineTo(W - 270, 0);
  ctx.lineTo(W - 350, 120);
  ctx.lineTo(W - 410, 120);
  ctx.closePath();
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.font = '700 62px "Barlow Condensed", Manrope, sans-serif';
  ctx.fillStyle = '#ff4655';
  ctx.fillText('V', 48, 94);
  const vWidth = ctx.measureText('V').width;
  ctx.fillStyle = '#ece8e1';
  ctx.fillText('AVADAILY', 48 + vWidth, 94);

  const today = new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  ctx.font = '700 30px Manrope, sans-serif';
  ctx.fillStyle = '#a89a9d';
  ctx.fillText(store.player?.name ? `Loja de ${store.player.name} · ${today}` : `Minha loja de hoje · ${today}`, 48, 142);

  if (store.wallet?.vp != null) {
    ctx.textAlign = 'right';
    ctx.font = '800 30px Manrope, sans-serif';
    ctx.fillStyle = '#ffd166';
    ctx.fillText(`${store.wallet.vp} VP`, W - 48, 92);
    ctx.fillStyle = '#7ee0c2';
    ctx.fillText(`${store.wallet.radianite} Radianite`, W - 48, 142);
  }

  const x0 = 48;
  const y0 = headerH;
  for (let i = 0; i < store.skins.length; i++) {
    const x = x0 + (i % 2) * (cardW + gap);
    const y = y0 + Math.floor(i / 2) * (cardH + gap);
    await drawCard(ctx, store.skins[i], x, y, cardW, cardH);
  }

  let footerY = y0 + dailyH + 64;
  if (nm.length) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f3ecec';
    ctx.font = '800 34px Manrope, sans-serif';
    ctx.fillText('Mercado Noturno', x0, footerY);
    const nmY = footerY + 26;
    for (let i = 0; i < nm.length; i++) {
      const x = x0 + (i % 2) * (cardW + gap);
      const y = nmY + Math.floor(i / 2) * (cardH + gap);
      await drawCard(ctx, nm[i], x, y, cardW, cardH, true);
    }
    footerY = nmY + nmRows * cardH + (nmRows - 1) * gap + 64;
  }

  ctx.textAlign = 'center';
  ctx.font = '700 26px Manrope, sans-serif';
  ctx.fillStyle = '#c4a3a8';
  ctx.fillText('vavadaily.onrender.com', W / 2, footerY);

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}

// meu_vavadaily_dd_mm_ano_N.png — N accumulates per device so downloads
// never collide or overwrite each other in the gallery/Downloads folder.
function nextPngFilename() {
  const n = Number(localStorage.getItem('vava-png-count') ?? 0) + 1;
  localStorage.setItem('vava-png-count', String(n));
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `meu_vavadaily_${dd}_${mm}_${d.getFullYear()}_${n}.png`;
}

async function shareStoreImage() {
  const btn = $('share-img-btn');
  btn.disabled = true;
  btn.textContent = 'Gerando...';
  try {
    const blob = await buildShareImage();
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = nextPngFilename();
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Baixar PNG';
  }
}

function renderStore(store) {
  currentStore = store;
  $('store-grid').innerHTML = store.skins.map((s, i) => cardHtml(s, false, i)).join('');
  const playerName = store.player?.name ?? (window.__vavaName !== 'convidado' ? window.__vavaName : null);
  if (playerName) {
    document.querySelector('#screen-store h1').textContent = `Loja de hoje, ${playerName}`;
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

const isAndroid = /Android/i.test(navigator.userAgent);
const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
const isStandalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isTouch = window.matchMedia('(pointer: coarse)').matches;

let installPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installPrompt = e;
  setupFlow();
  setupInstallScreen();
});

function needsInstallGate() {
  return isTouch && !isStandalone && sessionStorage.getItem('vava-skip-install') !== '1';
}

function setupInstallScreen() {
  const manual = $('install-hero-manual');
  if (isIOS) {
    $('install-hero-btn').hidden = true;
    manual.hidden = false;
    manual.textContent = 'No iPhone: toca em Compartilhar (o quadradinho com seta) → "Adicionar à Tela de Início" → Adicionar. Depois abre o VavaDaily pela tela inicial.';
  } else if (!installPrompt) {
    manual.hidden = false;
    manual.textContent = 'Se o botão não abrir a instalação: menu do Chrome (⋮) → "Adicionar à tela inicial" → Instalar.';
  } else {
    manual.hidden = true;
  }
}

function setupFlow() {
  const steps = $('flow-steps');
  const installCard = $('install-card');
  const riotLink = $('riot-link');
  // Same tab on touch devices so the back button returns here.
  if (isTouch) riotLink.removeAttribute('target');
  else riotLink.setAttribute('target', '_blank');

  if (isAndroid && isStandalone) {
    installCard.hidden = true;
    steps.innerHTML = `
      <li>Toca no botão <strong>Entrar com a Riot</strong> aqui embaixo.</li>
      <li>Loga com tua conta na página oficial da Riot.</li>
      <li>Na página que abrir, toca nos <strong>3 pontos</strong> no canto superior direito da tela.</li>
      <li>Toca em <strong>Compartilhar</strong>.</li>
      <li>Seleciona o <strong>VavaDaily</strong> — tu cai direto na tua loja.</li>`;
    $('bookmarklet-help').textContent = '';
  } else if (isAndroid) {
    installCard.hidden = false;
    $('install-manual').hidden = Boolean(installPrompt);
    steps.innerHTML = `
      <li>Toca em <strong>Entrar com a Riot</strong> e faz login na página oficial.</li>
      <li>Na página que abrir, <strong>copia o link</strong> da barra de endereço (toque longo → Copiar).</li>
      <li>Volta pra cá com o botão voltar — a gente detecta o link e entra sozinho.</li>`;
    $('bookmarklet-help').textContent = 'Sem instalar: o caminho de copiar o link e voltar funciona igual.';
  } else if (isIOS) {
    installCard.hidden = true;
    steps.innerHTML = `
      <li>Toca em <strong>Entrar com a Riot</strong> e faz login na página oficial.</li>
      <li>Na página que abrir, <strong>copia o link</strong> da barra de endereço.</li>
      <li>Volta pra cá e toca em <strong>Entrar com o link copiado</strong>.</li>`;
    $('bookmarklet-help').textContent = 'Pra pular o copiar e colar no iPhone: cria um favorito qualquer, edita ele, troca o endereço pelo código abaixo e salva como VavaDaily. Depois do login, é só abrir esse favorito.';
  } else {
    installCard.hidden = true;
    steps.innerHTML = `
      <li>Clica em <strong>Entrar com a Riot</strong> e faz login na página oficial.</li>
      <li>Na página que abrir depois do login, clica no favorito <strong>VavaDaily</strong> — tu cai direto na loja.</li>
      <li>Sem o favorito: copia o link da barra de endereço e volta aqui.</li>`;
    $('bookmarklet-help').textContent = 'Instala o favorito uma vez só, arrastando o botão abaixo pra barra de favoritos.';
  }
}

async function tryAutoClipboard() {
  try {
    const text = await navigator.clipboard.readText();
    if (text.includes('access_token=')) return doLogin(text.trim());
  } catch {
    // Clipboard needs a tap; the return banner covers it.
  }
  $('return-banner').hidden = false;
}

function handleRiotReturn() {
  if (sessionStorage.getItem('vava-awaiting') !== '1') return;
  sessionStorage.removeItem('vava-awaiting');
  show('login');
  tryAutoClipboard();
}

async function boot() {
  captureHashLink();
  setupFlow();
  $('riot-link').href = RIOT_AUTHORIZE;
  const { body } = await api('/api/me');
  window.__vavaName = body.name;
  if (!body.invited) return show('invite');
  if (body.loggedIn) return loadStore();
  if (pendingLink) return doLogin(pendingLink);
  if (needsInstallGate()) {
    setupInstallScreen();
    return show('install');
  }
  show('login');
  handleRiotReturn();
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

$('riot-link').addEventListener('click', () => {
  sessionStorage.setItem('vava-awaiting', '1');
});

$('install-hero-btn').addEventListener('click', async () => {
  if (!installPrompt) {
    $('install-hero-manual').hidden = false;
    return;
  }
  installPrompt.prompt();
  await installPrompt.userChoice.catch(() => {});
  installPrompt = null;
  setupInstallScreen();
});

$('skip-install').addEventListener('click', () => {
  sessionStorage.setItem('vava-skip-install', '1');
  show('login');
  handleRiotReturn();
});

$('install-btn').addEventListener('click', async () => {
  if (!installPrompt) {
    $('install-manual').hidden = false;
    return;
  }
  installPrompt.prompt();
  await installPrompt.userChoice.catch(() => {});
  installPrompt = null;
  setupFlow();
});

$('return-paste-btn').addEventListener('click', async () => {
  try {
    const text = await navigator.clipboard.readText();
    if (text.includes('access_token=')) return doLogin(text.trim());
    showError('login-error', 'Não achei o link da Riot no que tu copiou. Copia o link inteiro da página depois do login.');
  } catch {
    showError('login-error', 'O navegador não deixou ler a área de transferência. Cola o link em "Outras formas de entrar".');
  }
});

window.addEventListener('pageshow', () => {
  if (sessionStorage.getItem('vava-awaiting') === '1' && !document.getElementById('screen-login').hidden) {
    handleRiotReturn();
  }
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

$('share-img-btn').addEventListener('click', shareStoreImage);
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
