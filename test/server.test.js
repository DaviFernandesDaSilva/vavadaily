import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { createApp } from '../server.js';
import { VP_UUID } from '../src/riot-store.js';

const LINK =
  'https://playvalorant.com/opt_in#access_token=eyJhbGciOiJSUzI1NiJ9.eyJzdWIiOiJwdXVpZCJ9.signature&id_token=eyJhbGciOiJSUzI1NiJ9.eyJzdWIiOiJwdXVpZCJ9.sig2';

const storefront = {
  SkinsPanelLayout: {
    SingleItemStoreOffers: [{ OfferID: 'o1', Cost: { [VP_UUID]: 1775 }, Item: { ItemID: 'skin-1' } }],
    SingleItemOffersRemainingDurationInSeconds: 3600,
  },
};

function stubFetch(url) {
  const u = String(url);
  const ok = (body) => ({ ok: true, status: 200, json: async () => body });
  if (u.includes('entitlements.auth.riotgames.com')) return ok({ entitlements_token: 'ent' });
  if (u.includes('auth.riotgames.com/userinfo')) return ok({ sub: 'puuid-1', acct: { game_name: 'davip', tag_line: 'BR15' } });
  if (u.includes('riot-geo')) return ok({ affinities: { live: 'br' } });
  if (u.includes('valorant-api.com/v1/version')) return ok({ data: { riotClientVersion: 'release-test' } });
  if (u.includes('valorant-api.com/v1/weapons/skins?')) {
    return ok({ data: [{ uuid: 'skin-1', displayName: 'Vandal Glitchpop', displayIcon: 'https://img/skin.png', contentTierUuid: 'tier-1', levels: [{ uuid: 'level-1', displayName: 'Vandal Glitchpop', displayIcon: 'https://img/skin.png' }] }] });
  }
  if (u.includes('valorant-api.com/v1/weapons/skinlevels/')) {
    return ok({ data: { displayName: 'Vandal Glitchpop', displayIcon: 'https://img/x.png', contentTierUuid: 'tier-1' } });
  }
  if (u.includes('valorant-api.com/v1/contenttiers/')) {
    return ok({ data: { displayName: 'Premium', highlightColor: 'd1548dff', displayIcon: null } });
  }
  if (u.includes('/store/v3/storefront/')) return ok(storefront);
  if (u.includes('/store/v1/wallet/')) return ok({ Balances: { [VP_UUID]: 1000 } });
  return { ok: false, status: 404, json: async () => ({}) };
}

let server;
let base;
let cookie = '';

function absorbCookies(res) {
  const set = res.headers.getSetCookie?.() ?? [];
  for (const c of set) {
    const [pair] = c.split(';');
    const [name] = pair.split('=');
    cookie = cookie
      .split('; ')
      .filter((p) => p && !p.startsWith(`${name}=`))
      .concat(pair)
      .join('; ');
  }
}

async function call(path, opts = {}) {
  const res = await fetch(`${base}${path}`, {
    ...opts,
    headers: { 'Content-Type': 'application/json', Cookie: cookie, ...(opts.headers ?? {}) },
  });
  absorbCookies(res);
  return res;
}

before(async () => {
  const app = createApp({
    fetchImpl: stubFetch,
    env: {
      INVITE_CODE: 'vava2026',
      INVITE_CODES: 'miguel:vava-miguel-7k2p',
      ADMIN_TOKEN: 'admin-test-token-123',
      SESSION_SECRET: 'test-secret',
      ENCRYPTION_KEY: randomBytes(32).toString('hex'),
    },
  });
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => server.close());

test('open access skips the invite gate', async () => {
  const openApp = createApp({
    fetchImpl: stubFetch,
    env: { OPEN_ACCESS: '1', SESSION_SECRET: 'x'.repeat(32), ENCRYPTION_KEY: randomBytes(32).toString('hex') },
  });
  const openServer = openApp.listen(0);
  try {
    const openBase = `http://127.0.0.1:${openServer.address().port}`;
    const me = await (await fetch(`${openBase}/api/me`)).json();
    assert.equal(me.invited, true);
  } finally {
    openServer.close();
  }
});

test('store requires invite and login', async () => {
  const res = await call('/api/store');
  assert.equal(res.status, 401);
});

test('wrong invite is rejected, right invite unlocks login', async () => {
  const bad = await call('/api/invite', { method: 'POST', body: JSON.stringify({ code: 'nope' }) });
  assert.equal(bad.status, 403);
  const good = await call('/api/invite', { method: 'POST', body: JSON.stringify({ code: 'vava2026' }) });
  assert.equal(good.status, 200);
});

test('per-person invite returns the person name', async () => {
  const res = await call('/api/invite', { method: 'POST', body: JSON.stringify({ code: 'vava-miguel-7k2p' }) });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.name, 'miguel');
  const me = await (await call('/api/me')).json();
  assert.equal(me.name, 'miguel');
});

test('login with a valid link then store returns skins', async () => {
  const login = await call('/api/login', { method: 'POST', body: JSON.stringify({ link: LINK }) });
  assert.equal(login.status, 200);
  const res = await call('/api/store');
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.skins[0].name, 'Vandal Glitchpop');
  assert.equal(body.skins[0].price, 1775);
  assert.equal(body.skins[0].tier.name, 'Premium');
  assert.deepEqual(body.player, { name: 'davip', tag: 'BR15' });
  assert.equal(body.skins[0].tier.color, '#d1548d');
  assert.equal(body.wallet.vp, 1000);
});

test('login with garbage link is a clean 400', async () => {
  const res = await call('/api/login', { method: 'POST', body: JSON.stringify({ link: 'lixo' }) });
  assert.equal(res.status, 400);
  const body = await res.json();
  assert.equal(body.error, 'invalid_link');
});

test('logout kills the session', async () => {
  await call('/api/logout', { method: 'POST', body: '{}' });
  const res = await call('/api/store');
  assert.equal(res.status, 401);
});

test('api responses are no-store and cookies are SameSite=Strict', async () => {
  const res = await call('/api/me');
  assert.equal(res.headers.get('cache-control'), 'no-store');
  const invite = await call('/api/invite', { method: 'POST', body: JSON.stringify({ code: 'vava2026' }) });
  const cookies = invite.headers.getSetCookie().join(' ');
  assert.match(cookies, /SameSite=Strict/);
  assert.match(cookies, /HttpOnly/);
});

test('login is rate limited per IP', async () => {
  let last;
  for (let i = 0; i < 11; i++) {
    last = await call('/api/login', { method: 'POST', body: JSON.stringify({ link: 'lixo' }) });
  }
  assert.equal(last.status, 429);
});


test('admin generates and revokes per-person codes', async () => {
  const denied = await call('/api/admin/codes');
  assert.equal(denied.status, 401);
  const badLogin = await call('/api/admin/login', { method: 'POST', body: JSON.stringify({ token: 'errado' }) });
  assert.equal(badLogin.status, 403);
  const login = await call('/api/admin/login', { method: 'POST', body: JSON.stringify({ token: 'admin-test-token-123' }) });
  assert.equal(login.status, 200);

  const made = await call('/api/admin/codes', { method: 'POST', body: JSON.stringify({ name: 'João Pedro' }) });
  assert.equal(made.status, 200);
  const madeBody = await made.json();
  assert.match(madeBody.code, /^vava-joao-pedro-[a-z0-9]{6}$/);
  assert.match(madeBody.envString, /joao-pedro:vava-joao-pedro-/);

  // The generated code works immediately at the invite gate.
  const invite = await call('/api/invite', { method: 'POST', body: JSON.stringify({ code: madeBody.code }) });
  assert.equal(invite.status, 200);
  assert.equal((await invite.json()).name, 'joao-pedro');

  const dup = await call('/api/admin/codes', { method: 'POST', body: JSON.stringify({ name: 'João Pedro' }) });
  assert.equal(dup.status, 409);

  const revoke = await call('/api/admin/codes/joao-pedro', { method: 'DELETE' });
  assert.equal(revoke.status, 200);
  const after = await call('/api/invite', { method: 'POST', body: JSON.stringify({ code: madeBody.code }) });
  assert.equal(after.status, 403);
});

test('image proxy only serves the media CDN', async () => {
  const bad = await call('/img?u=' + encodeURIComponent('https://evil.example/x.png'));
  assert.equal(bad.status, 400);
  const garbage = await call('/img?u=nao-e-url');
  assert.equal(garbage.status, 400);
});
