// VavaDaily: service worker da extensao.
//
// Recebe o link de retorno do login da Riot (do content script),
// troca pelo cookie de sessao no servidor do VavaDaily, grava o
// cookie no dominio do site e abre a loja ja logada.
//
// Privacidade: o token da Riot vive so em memoria durante a
// chamada e nunca e gravado em storage nem logado. O storage
// guarda apenas estado nao sensivel (ultimo login ok, ultimo erro).

const SITE = 'https://vavadaily.vercel.app';
const RIOT_AUTHORIZE =
  'https://auth.riotgames.com/authorize?redirect_uri=https%3A%2F%2Fplayvalorant.com%2Fopt_in' +
  '&client_id=play-valorant-web-prod&response_type=token%20id_token&scope=account%20openid&nonce=1';

let loginInFlight = null;

async function setState(patch) {
  try {
    await chrome.storage.local.set(patch);
  } catch {
    // Estado do popup e cosmetico; falhar aqui nao pode quebrar o login.
  }
}

async function openStoreTab() {
  const tabs = await chrome.tabs.query({ url: `${SITE}/*` });
  if (tabs.length > 0) {
    const tab = tabs[0];
    await chrome.tabs.update(tab.id, { active: true });
    if (tab.windowId != null) {
      await chrome.windows.update(tab.windowId, { focused: true }).catch(() => {});
    }
    // Recarrega pra loja ja nascer com o cookie novo.
    await chrome.tabs.reload(tab.id).catch(() => {});
    return tab.id;
  }
  const created = await chrome.tabs.create({ url: `${SITE}/` });
  return created.id;
}

async function closeRiotTab(riotTabId, storeTabId) {
  // So fecha a guia que entregou o token, nunca a da loja.
  if (!riotTabId || riotTabId === storeTabId) return;
  try {
    const riotTab = await chrome.tabs.get(riotTabId).catch(() => null);
    if (!riotTab) return;
    const windowTabs = await chrome.tabs.query({ windowId: riotTab.windowId });
    if (windowTabs.length <= 1) {
      // Guia unica da janela: fechar encerraria o navegador.
      // Navega essa guia pra loja em vez de fechar.
      await chrome.tabs.update(riotTabId, { url: `${SITE}/`, active: true });
      return;
    }
    await chrome.tabs.remove(riotTabId);
  } catch {
    // Fechar a guia e cosmetico; falhar aqui nao pode quebrar o login.
  }
}

async function loginWithLink(link, riotTabId) {
  const res = await fetch(`${SITE}/api/login`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'x-vavadaily-extension': '1',
    },
    body: JSON.stringify({ link }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.ok) {
    throw new Error(body.message || 'login_failed');
  }
  // O servidor devolve o cookie de sessao pra extensao gravar com
  // chrome.cookies: o Set-Cookie de uma chamada cross-site nao e
  // confiavel o bastante pra este fluxo. O valor e o mesmo cookie
  // assinado que o site usa (HttpOnly, Secure, SameSite Strict).
  if (body.sessionCookie?.name && body.sessionCookie?.value) {
    await chrome.cookies.set({
      url: `${SITE}/`,
      name: body.sessionCookie.name,
      value: body.sessionCookie.value,
      httpOnly: true,
      secure: true,
      sameSite: 'strict',
      path: '/',
      expirationDate: Math.floor(Date.now() / 1000) + (body.sessionCookie.maxAge || 7 * 24 * 3600),
    });
  }
  await setState({ lastLoginAt: Date.now(), lastError: '' });
  const storeTabId = await openStoreTab();
  // Login certo: a pessoa cai direto na loja, sem guia sobrando.
  await closeRiotTab(riotTabId, storeTabId);
}

function handleRiotToken(link, riotTabId) {
  if (loginInFlight) return loginInFlight;
  loginInFlight = loginWithLink(link, riotTabId)
    .catch(async (err) => {
      await setState({
        lastError: String(err?.message || 'login_failed').slice(0, 120),
      });
    })
    .finally(() => {
      loginInFlight = null;
    });
  return loginInFlight;
}

async function getStatus() {
  let loggedIn = false;
  try {
    const res = await fetch(`${SITE}/api/me`, { credentials: 'include' });
    const body = await res.json().catch(() => ({}));
    loggedIn = Boolean(body.loggedIn);
  } catch {
    loggedIn = false;
  }
  const state = await chrome.storage.local.get(['lastLoginAt', 'lastError']).catch(() => ({}));
  return {
    loggedIn,
    lastLoginAt: state.lastLoginAt || null,
    lastError: state.lastError || '',
    version: chrome.runtime.getManifest().version,
  };
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || typeof msg.type !== 'string') return false;

  if (msg.type === 'riot-token' && typeof msg.link === 'string') {
    // So aceita token vindo das paginas da Riot cobertas pelo
    // content script, nunca de outra origem.
    const from = sender.tab?.url || '';
    if (!/^https:\/\/(playvalorant\.com|auth\.riotgames\.com)\//.test(from)) return false;
    handleRiotToken(msg.link, sender.tab?.id).then(() => sendResponse({ ok: true }));
    return true;
  }

  if (msg.type === 'get-status') {
    getStatus().then(sendResponse);
    return true;
  }

  if (msg.type === 'open-store') {
    openStoreTab().then(() => sendResponse({ ok: true }));
    return true;
  }

  if (msg.type === 'open-login') {
    chrome.tabs.create({ url: RIOT_AUTHORIZE }).then(() => sendResponse({ ok: true }));
    return true;
  }

  return false;
});
