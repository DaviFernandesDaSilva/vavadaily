const RIOT_AUTHORIZE =
  'https://auth.riotgames.com/authorize?redirect_uri=https%3A%2F%2Fplayvalorant.com%2Fopt_in' +
  '&client_id=play-valorant-web-prod&response_type=token%20id_token&scope=account%20openid&nonce=1';

const $ = (id) => document.getElementById(id);

// Bookmarklet must point back to whatever origin serves this page, so
// it keeps working across hosting/domain changes.
function setupBookmarklet() {
  const code = `javascript:(function(){var h=location.hash;if(h.indexOf('access_token')>-1){location.href='${location.origin}/'+h;}else{alert('Faz login na Riot primeiro, depois toca aqui.');}})()`;
  const link = $('bookmarklet-link');
  if (link) link.href = code;
  const input = $('bookmarklet-code');
  if (input) input.value = code;
}
setupBookmarklet();
const screens = ['install', 'login', 'store', 'loading'];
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
  if (!Number.isFinite(ms)) return '--:--:--';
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
  ctx.fillText(location.host, W / 2, footerY);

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
  const playerName = store.player?.name ?? null;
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
    sessionStorage.removeItem('vava-awaiting');
    $('return-banner').hidden = true;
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

// One-time clipboard consent: with the clipboard-read permission
// granted, returning from the Riot login reads the copied link and
// logs in with no tap. The choice is stored so we never ask twice.
// iOS Safari has no persistent clipboard-read permission (reads are
// gesture-bound and show the system Paste menu), so it keeps the
// one-tap banner flow.
const CLIP_CONSENT_KEY = 'vava-clip-consent';
const clipboardSupported = Boolean(navigator.clipboard?.readText);
let clipPermissionState = null; // 'granted' | 'prompt' | 'denied' | null

function storedConsent() {
  try { return localStorage.getItem(CLIP_CONSENT_KEY); } catch { return null; }
}

function storeConsent(value) {
  try { localStorage.setItem(CLIP_CONSENT_KEY, value); } catch { /* private mode */ }
  updateConsentUi();
}

async function queryClipPermission() {
  if (!clipboardSupported || !navigator.permissions?.query) return null;
  try {
    const status = await navigator.permissions.query({ name: 'clipboard-read' });
    clipPermissionState = status.state;
    status.onchange = () => {
      clipPermissionState = status.state;
      if (status.state === 'granted') storeConsent('granted');
      updateConsentUi();
    };
    if (status.state === 'granted' && storedConsent() !== 'granted') storeConsent('granted');
    return status.state;
  } catch {
    return null; // Safari/Firefox may throw for clipboard-read
  }
}

function consentGranted() {
  return clipPermissionState === 'granted' || storedConsent() === 'granted';
}

function updateConsentUi() {
  const hint = $('clip-consent');
  const btn = $('clip-consent-btn');
  const statusEl = $('clip-consent-status');
  if (!hint || !btn || !statusEl) return;
  const canAsk = clipboardSupported && !isIOS;
  hint.hidden = !(canAsk && storedConsent() === null && !consentGranted());
  btn.hidden = !(canAsk && !consentGranted());
  if (!canAsk) {
    statusEl.hidden = true;
  } else if (consentGranted()) {
    statusEl.hidden = false;
    statusEl.textContent = 'Entrada automática ativada: copia o link na página da Riot e volta pra cá que a gente entra sozinho.';
  } else if (storedConsent() === 'denied') {
    statusEl.hidden = false;
    statusEl.textContent = 'Entrada automática desligada. O botão de colar o link continua funcionando, ou ativa de novo aqui em cima.';
  } else {
    statusEl.hidden = true;
  }
}

// Runs inside a user gesture: a readText() call is what makes the
// browser show the one-time permission prompt. Returns 'granted',
// 'denied', 'asked', 'unsupported' or 'logged-in' (clipboard already
// held a Riot link, so we logged in instead of leaving).
async function requestClipboardConsent() {
  if (!clipboardSupported) {
    storeConsent('unsupported');
    return 'unsupported';
  }
  const state = await queryClipPermission();
  if (state === 'denied') {
    storeConsent('denied');
    return 'denied';
  }
  try {
    const text = await navigator.clipboard.readText();
    clipPermissionState = 'granted';
    storeConsent('granted');
    if (text.includes('access_token=')) {
      await doLogin(text.trim());
      return 'logged-in';
    }
    return 'granted';
  } catch {
    const after = await queryClipPermission();
    const value = after === 'denied' ? 'denied' : 'asked';
    storeConsent(value);
    return value;
  }
}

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
      <li>Volta pra cá com o botão voltar - a gente lê o link copiado e entra sozinho. Na primeira vez, o navegador pede uma permissão única pra isso.</li>`;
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
      <li>Sem o favorito: copia o link da barra de endereço e volta pra esta aba - com a permissão única ativada, a gente entra sozinho.</li>`;
    $('bookmarklet-help').textContent = 'Instala o favorito uma vez só, arrastando o botão abaixo pra barra de favoritos.';
  }
  updateConsentUi();
}

let autoReadInFlight = false;
async function tryAutoClipboard({ fromReturn = false } = {}) {
  if (!clipboardSupported || autoReadInFlight) {
    if (fromReturn) $('return-banner').hidden = false;
    return;
  }
  autoReadInFlight = true;
  try {
    // Focus can lag a beat behind visibility on tab switches, so a
    // granted read gets a couple of quick retries before we fall
    // back to the one-tap banner.
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const text = await navigator.clipboard.readText();
        if (text.includes('access_token=')) {
          $('return-banner').hidden = true;
          return await doLogin(text.trim());
        }
        break; // read worked, clipboard just has no Riot link
      } catch {
        if (attempt < 2) await new Promise((r) => setTimeout(r, 350));
      }
    }
  } finally {
    autoReadInFlight = false;
  }
  if (fromReturn) $('return-banner').hidden = false;
}

function handleRiotReturn() {
  if (sessionStorage.getItem('vava-awaiting') !== '1') return;
  sessionStorage.removeItem('vava-awaiting');
  show('login');
  tryAutoClipboard({ fromReturn: true });
}

// Covers back-button returns (pageshow/bfcache), tab switches on
// desktop and app switches on mobile: whenever the login screen
// becomes visible again with a login in flight, try the silent read.
function maybeAutoLoginOnFocus() {
  if (document.visibilityState !== 'visible') return;
  if ($('screen-login').hidden) return;
  if (sessionStorage.getItem('vava-awaiting') === '1') return handleRiotReturn();
  if (!$('return-banner').hidden) tryAutoClipboard();
}

// Extensao de navegador: o content script marca o <html> e dispara
// um evento. Com a extensao ativa, o login vira 1 clique, entao os
// passos de copiar link saem da frente (continuam em "Outras
// formas de entrar" pra quem quiser).
let extensionActive = false;
function applyExtensionUi() {
  if (!document.documentElement.dataset.vavadailyExtension) return;
  extensionActive = true;
  const card = $('extension-card');
  if (card) card.hidden = false;
  const steps = $('flow-steps');
  if (steps) steps.hidden = true;
  const consent = $('clip-consent');
  if (consent) consent.hidden = true;
  const banner = $('return-banner');
  if (banner) banner.hidden = true;
}
document.addEventListener('vavadaily-extension', applyExtensionUi);
applyExtensionUi();

async function boot() {
  captureHashLink();
  setupFlow();
  queryClipPermission().then(updateConsentUi);
  $('riot-link').href = RIOT_AUTHORIZE;
  const { body } = await api('/api/me');
  if (body.loggedIn) return loadStore();
  if (pendingLink) return doLogin(pendingLink);
  if (needsInstallGate()) {
    setupInstallScreen();
    return show('install');
  }
  show('login');
  handleRiotReturn();
}

$('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = e.target.querySelector('button');
  btn.disabled = true;
  await doLogin($('login-link').value.trim());
  btn.disabled = false;
});

$('riot-link').addEventListener('click', async (e) => {
  sessionStorage.setItem('vava-awaiting', '1');
  // Com a extensao ativa, quem captura o retorno e ela: navega
  // direto, sem pedir permissao de area de transferencia.
  if (extensionActive) return;
  // First login ever: ask the one-time clipboard permission inside
  // this tap, then head to Riot. Later logins navigate untouched
  // (new tab on desktop, same tab on touch, as before).
  if (e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
  if (!clipboardSupported || isIOS || storedConsent() !== null) return;
  e.preventDefault();
  const result = await requestClipboardConsent();
  if (result === 'logged-in') {
    sessionStorage.removeItem('vava-awaiting');
    return;
  }
  location.href = RIOT_AUTHORIZE;
});

$('clip-consent-btn').addEventListener('click', async () => {
  showError('login-error', '');
  await requestClipboardConsent();
  updateConsentUi();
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
    storeConsent('granted'); // a successful read proves the permission
    if (text.includes('access_token=')) return doLogin(text.trim());
    showError('login-error', 'Não achei o link da Riot no que tu copiou. Copia o link inteiro da página depois do login.');
  } catch {
    showError('login-error', 'O navegador não deixou ler a área de transferência. Cola o link em "Outras formas de entrar".');
  }
});

window.addEventListener('pageshow', maybeAutoLoginOnFocus);
document.addEventListener('visibilitychange', maybeAutoLoginOnFocus);
window.addEventListener('focus', maybeAutoLoginOnFocus);

$('paste-btn').addEventListener('click', async () => {
  showError('login-error', '');
  try {
    const text = await navigator.clipboard.readText();
    storeConsent('granted');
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
