import express from 'express';
import helmet from 'helmet';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { matchInvite, parseInviteCodes, createRateLimiter, generateInviteCode, formatInviteCodes } from './src/invite.js';
import { createSessionStore, encryptSsid, decryptSsid, signCookie, verifyCookie } from './src/session.js';
import { extractTokens, exchangeTokens, AuthError } from './src/riot-auth.js';
import { fetchStore } from './src/riot-store.js';
import { createSkinCache } from './src/skins.js';
import { FONTS } from './src/fonts.js';
import { TUTORIAL_MP4_B64, TUTORIAL_POSTER_B64 } from './src/tutorial.js';
import { ICONS } from './src/icons.js';

const SESSION_COOKIE = 'vavadaily_session';
const INVITE_COOKIE = 'vavadaily_invite';
const TOKEN_TTL_MS = 55 * 60_000;

/** Token expiry from the JWT exp claim (minus a safety margin). */
function tokenExpiryFromJwt(jwt) {
  try {
    const payload = JSON.parse(Buffer.from(jwt.split('.')[1], 'base64url').toString('utf8'));
    if (payload.exp) return payload.exp * 1000 - 60_000;
  } catch {
    // fall through to the fixed TTL
  }
  return Date.now() + TOKEN_TTL_MS;
}

function parseCookies(header = '') {
  const out = {};
  for (const part of header.split(';')) {
    const eq = part.indexOf('=');
    if (eq > 0) out[part.slice(0, eq).trim()] = decodeURIComponent(part.slice(eq + 1).trim());
  }
  return out;
}

function setCookie(res, name, value, maxAgeSec) {
  res.append(
    'Set-Cookie',
    `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAgeSec}${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`,
  );
}

export function createApp({ fetchImpl = fetch, env = process.env } = {}) {
  const inviteCode = env.INVITE_CODE ?? '';
  const inviteCodes = parseInviteCodes(env.INVITE_CODES);
  const adminToken = env.ADMIN_TOKEN ?? '';
  const generatedCodes = []; // admin-generated, in memory until pasted into Render env
  const allCodes = () => [...inviteCodes, ...generatedCodes];
  const secret = env.SESSION_SECRET ?? randomBytes(32).toString('hex');
  const key = env.ENCRYPTION_KEY
    ? Buffer.from(env.ENCRYPTION_KEY, 'hex')
    : randomBytes(32);
  if (key.length !== 32) throw new Error('ENCRYPTION_KEY must be 64 hex chars (32 bytes).');

  const sessions = createSessionStore({});
  const limiter = createRateLimiter({ max: 10, windowMs: 15 * 60_000 });
  const loginLimiter = createRateLimiter({ max: 10, windowMs: 15 * 60_000 });
  const skins = createSkinCache(fetchImpl);

  const app = express();
  app.set('trust proxy', 1);
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  app.use(
    helmet({
      xFrameOptions: { action: 'deny' },
      referrerPolicy: { policy: 'no-referrer' },
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          imgSrc: ["'self'", 'https://media.valorant-api.com', 'data:'],
          mediaSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          scriptSrc: ["'self'"],
          connectSrc: ["'self'"],
        },
      },
    }),
  );
  app.use(express.json({ limit: '16kb' }));

  const openAccess = env.OPEN_ACCESS === '1';
  const inviteLabel = (req) => {
    if (openAccess) return 'convidado';
    return verifyCookie(secret, parseCookies(req.headers.cookie)[INVITE_COOKIE]);
  };
  const hasInvite = (req) => Boolean(inviteLabel(req));
  const getSession = (req) => {
    const id = verifyCookie(secret, parseCookies(req.headers.cookie)[SESSION_COOKIE]);
    return id ? sessions.get(id) : null;
  };

  app.get('/api/me', (req, res) => {
    res.json({ invited: hasInvite(req), name: inviteLabel(req), loggedIn: Boolean(getSession(req)) });
  });

  app.post('/api/invite', (req, res) => {
    if (!limiter.allow(req.ip)) {
      return res.status(429).json({ error: 'rate_limited', message: 'Muitas tentativas. Espera um pouco.' });
    }
    const label = matchInvite(req.body?.code, allCodes(), inviteCode);
    if (!label) {
      return res.status(403).json({ error: 'bad_invite', message: 'Código de convite inválido.' });
    }
    setCookie(res, INVITE_COOKIE, signCookie(secret, label), 7 * 24 * 3600);
    res.json({ ok: true, name: label });
  });

  app.post('/api/login', async (req, res) => {
    if (!hasInvite(req)) return res.status(401).json({ error: 'invite_required' });
    if (!loginLimiter.allow(req.ip)) {
      return res.status(429).json({ error: 'rate_limited', message: 'Muitas tentativas. Espera um pouco.' });
    }
    try {
      const tokens = extractTokens(req.body?.link);
      const { entitlementToken, puuid, region, player } = await exchangeTokens(fetchImpl, tokens);
      const id = sessions.create({
        puuid,
        region,
        player,
        accessTokenEnc: encryptSsid(key, tokens.accessToken),
        entitlementEnc: encryptSsid(key, entitlementToken),
        tokenExpiresAt: tokenExpiryFromJwt(tokens.accessToken),
        cachedStore: null,
      });
      setCookie(res, SESSION_COOKIE, signCookie(secret, id), 7 * 24 * 3600);
      res.json({ ok: true });
    } catch (err) {
      if (err instanceof AuthError) {
        return res.status(400).json({ error: err.code, message: err.message });
      }
      res.status(502).json({ error: 'riot_unavailable', message: 'A Riot não respondeu agora. Tenta de novo.' });
    }
  });

  app.get('/api/store', async (req, res) => {
    const session = getSession(req);
    if (!session) return res.status(401).json({ error: 'login_required' });

    const force = req.query.refresh === '1';
    if (!force && session.cachedStore && Date.now() < Date.parse(session.cachedStore.refreshAt)) {
      return res.json(session.cachedStore);
    }
    if (Date.now() > session.tokenExpiresAt) {
      return res.status(401).json({ error: 'token_expired', message: 'Tua sessão da Riot expirou. Cola um link novo.' });
    }
    const accessToken = decryptSsid(key, session.accessTokenEnc);
    const entitlementToken = decryptSsid(key, session.entitlementEnc);
    if (!accessToken || !entitlementToken) {
      return res.status(401).json({ error: 'token_expired', message: 'Tua sessão da Riot expirou. Cola um link novo.' });
    }
    try {
      const store = await fetchStore(
        fetchImpl,
        { accessToken, entitlementToken, puuid: session.puuid, region: session.region },
        skins.skinInfo,
      );
      store.player = session.player ?? null;
      session.cachedStore = store;
      res.json(store);
    } catch (err) {
      if (err instanceof AuthError) {
        return res.status(err.code === 'token_expired' ? 401 : 502).json({ error: err.code, message: err.message });
      }
      res.status(502).json({ error: 'riot_unavailable', message: 'A Riot não respondeu agora. Tenta de novo.' });
    }
  });

  // --- Admin (secret code generator) ---
  const ADMIN_COOKIE = 'vavadaily_admin';
  const adminLimiter = createRateLimiter({ max: 5, windowMs: 15 * 60_000 });
  const isAdmin = (req) =>
    Boolean(adminToken) && verifyCookie(secret, parseCookies(req.headers.cookie)[ADMIN_COOKIE]) === 'admin';

  app.post('/api/admin/login', (req, res) => {
    if (!adminToken) return res.status(404).json({ error: 'not_found' });
    if (!adminLimiter.allow(req.ip)) {
      return res.status(429).json({ error: 'rate_limited', message: 'Muitas tentativas. Espera um pouco.' });
    }
    if (!matchInvite(req.body?.token, [{ label: 'admin', code: adminToken }], '')) {
      return res.status(403).json({ error: 'bad_token', message: 'Token inválido.' });
    }
    setCookie(res, ADMIN_COOKIE, signCookie(secret, 'admin'), 3600);
    res.json({ ok: true });
  });

  app.get('/api/admin/codes', (req, res) => {
    if (!isAdmin(req)) return res.status(401).json({ error: 'admin_required' });
    res.json({
      env: inviteCodes,
      generated: generatedCodes,
      envString: formatInviteCodes(allCodes()),
    });
  });

  app.post('/api/admin/codes', (req, res) => {
    if (!isAdmin(req)) return res.status(401).json({ error: 'admin_required' });
    const made = generateInviteCode(req.body?.name, (n) => randomBytes(n));
    if (!made) return res.status(400).json({ error: 'bad_name', message: 'Nome inválido.' });
    if (allCodes().some((c) => c.label === made.label)) {
      return res.status(409).json({ error: 'exists', message: 'Já existe código pra esse nome.' });
    }
    generatedCodes.push(made);
    res.json({ ...made, envString: formatInviteCodes(allCodes()) });
  });

  app.delete('/api/admin/codes/:label', (req, res) => {
    if (!isAdmin(req)) return res.status(401).json({ error: 'admin_required' });
    const idx = generatedCodes.findIndex((c) => c.label === req.params.label);
    if (idx === -1) {
      return res.status(404).json({ error: 'not_generated', message: 'Esse código é fixo no Render; remove de lá.' });
    }
    generatedCodes.splice(idx, 1);
    res.json({ ok: true, envString: formatInviteCodes(allCodes()) });
  });

  app.post('/api/logout', (req, res) => {
    const id = verifyCookie(secret, parseCookies(req.headers.cookie)[SESSION_COOKIE]);
    if (id) sessions.destroy(id);
    setCookie(res, SESSION_COOKIE, '', 0);
    res.json({ ok: true });
  });

  // Image proxy: serve skin art same-origin so adblockers/CSP quirks
  // on the media CDN cannot blank the cards. Hostname is allowlisted.
  app.get('/img', async (req, res) => {
    let target;
    try {
      target = new URL(String(req.query.u ?? ''));
    } catch {
      return res.status(400).end();
    }
    if (target.protocol !== 'https:' || target.hostname !== 'media.valorant-api.com') {
      return res.status(400).end();
    }
    try {
      const upstream = await fetchImpl(target.href);
      if (!upstream.ok) return res.status(502).end();
      const buf = Buffer.from(await upstream.arrayBuffer());
      res.set('Content-Type', upstream.headers.get('content-type') ?? 'image/png');
      res.set('Cache-Control', 'public, max-age=86400, immutable');
      res.send(buf);
    } catch {
      res.status(502).end();
    }
  });

  app.get('/admin', (req, res) => {
    res.sendFile(fileURLToPath(new URL('./public/admin.html', import.meta.url)));
  });

  const tutorialVideo = Buffer.from(TUTORIAL_MP4_B64, 'base64');
  const tutorialPoster = Buffer.from(TUTORIAL_POSTER_B64, 'base64');

  app.get('/tutorial.mp4', (req, res) => {
    res.set('Content-Type', 'video/mp4');
    res.set('Cache-Control', 'public, max-age=31536000, immutable');
    res.set('Accept-Ranges', 'bytes');
    const range = req.headers.range;
    if (range) {
      const match = /bytes=(\d*)-(\d*)/.exec(range);
      const start = match?.[1] ? Number(match[1]) : 0;
      const end = match?.[2] ? Number(match[2]) : tutorialVideo.length - 1;
      res.status(206);
      res.set('Content-Range', `bytes ${start}-${end}/${tutorialVideo.length}`);
      res.set('Content-Length', String(end - start + 1));
      return res.send(tutorialVideo.subarray(start, end + 1));
    }
    res.set('Content-Length', String(tutorialVideo.length));
    res.send(tutorialVideo);
  });

  app.get('/tutorial-poster.jpg', (req, res) => {
    res.set('Content-Type', 'image/jpeg');
    res.set('Cache-Control', 'public, max-age=31536000, immutable');
    res.send(tutorialPoster);
  });

  app.get('/fonts/barlow-:weight.ttf', (req, res) => {
    const b64 = FONTS[`barlow-${req.params.weight}`];
    if (!b64) return res.status(404).end();
    res.set('Content-Type', 'font/ttf');
    res.set('Cache-Control', 'public, max-age=31536000, immutable');
    res.send(Buffer.from(b64, 'base64'));
  });

  app.get('/fonts/manrope-:weight.ttf', (req, res) => {
    const b64 = FONTS[req.params.weight];
    if (!b64) return res.status(404).end();
    res.set('Content-Type', 'font/ttf');
    res.set('Cache-Control', 'public, max-age=31536000, immutable');
    res.send(Buffer.from(b64, 'base64'));
  });

  app.get('/icons/icon-:size.png', (req, res) => {
    const icon = ICONS[req.params.size];
    if (!icon) return res.status(404).end();
    res.type('png').set('Cache-Control', 'public, max-age=86400').send(icon);
  });

  // PWA share target: the phone's share sheet lands here with the
  // Riot redirect URL; the app shell reads it and logs in.
  app.get('/share', (req, res) => {
    res.sendFile(fileURLToPath(new URL('./public/index.html', import.meta.url)));
  });

  app.use(express.static(fileURLToPath(new URL('./public', import.meta.url)), { maxAge: '1h' }));
  return app;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = process.env.PORT ?? 3000;
  createApp().listen(port, () => console.log(`VavaDaily on :${port}`));
}
