import express from 'express';
import helmet from 'helmet';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { matchInvite, parseInviteCodes, createRateLimiter } from './src/invite.js';
import { createSessionStore, encryptSsid, decryptSsid, signCookie, verifyCookie } from './src/session.js';
import { extractTokens, exchangeTokens, AuthError } from './src/riot-auth.js';
import { fetchStore } from './src/riot-store.js';
import { createSkinCache } from './src/skins.js';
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
          styleSrc: ["'self'", "'unsafe-inline'"],
          scriptSrc: ["'self'"],
          connectSrc: ["'self'"],
        },
      },
    }),
  );
  app.use(express.json({ limit: '16kb' }));

  const inviteLabel = (req) =>
    verifyCookie(secret, parseCookies(req.headers.cookie)[INVITE_COOKIE]);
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
    const label = matchInvite(req.body?.code, inviteCodes, inviteCode);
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
      const { entitlementToken, puuid, region } = await exchangeTokens(fetchImpl, tokens);
      const id = sessions.create({
        puuid,
        region,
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
      session.cachedStore = store;
      res.json(store);
    } catch (err) {
      if (err instanceof AuthError) {
        return res.status(err.code === 'token_expired' ? 401 : 502).json({ error: err.code, message: err.message });
      }
      res.status(502).json({ error: 'riot_unavailable', message: 'A Riot não respondeu agora. Tenta de novo.' });
    }
  });

  app.post('/api/logout', (req, res) => {
    const id = verifyCookie(secret, parseCookies(req.headers.cookie)[SESSION_COOKIE]);
    if (id) sessions.destroy(id);
    setCookie(res, SESSION_COOKIE, '', 0);
    res.json({ ok: true });
  });

  app.get('/icons/icon-:size.png', (req, res) => {
    const icon = ICONS[req.params.size];
    if (!icon) return res.status(404).end();
    res.type('png').set('Cache-Control', 'public, max-age=86400').send(icon);
  });

  app.use(express.static(fileURLToPath(new URL('./public', import.meta.url)), { maxAge: '1h' }));
  return app;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = process.env.PORT ?? 3000;
  createApp().listen(port, () => console.log(`VavaDaily on :${port}`));
}
