import express from 'express';
import helmet from 'helmet';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createRateLimiter } from './src/rate-limit.js';
import { createSessionStore, createTursoSessionStore, encryptSsid, decryptSsid, signCookie, verifyCookie } from './src/session.js';
import { createClient } from '@libsql/client';
import { extractTokens, exchangeTokens, AuthError } from './src/riot-auth.js';
import { fetchStore } from './src/riot-store.js';
import { createSkinCache } from './src/skins.js';
import { FONTS } from './src/fonts.js';
import { TUTORIAL_MP4_B64, TUTORIAL_POSTER_B64 } from './src/tutorial.js';
import { OG_PNG_B64 } from './src/og.js';
import { ICONS } from './src/icons.js';
import { EXTENSION_ZIP_B64 } from './src/extension-zip.js';
import { EXTENSION_ZIP_FIREFOX_B64 } from './src/extension-zip-firefox.js';
import { EXTENSION_CRX_B64 } from './src/extension-crx.js';
import { EXTENSION_INSTALLER_B64 } from './src/extension-installer.js';

const SESSION_COOKIE = 'vavadaily_session';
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
  const secret = env.SESSION_SECRET ?? randomBytes(32).toString('hex');
  const key = env.ENCRYPTION_KEY
    ? Buffer.from(env.ENCRYPTION_KEY, 'hex')
    : randomBytes(32);
  if (key.length !== 32) throw new Error('ENCRYPTION_KEY must be 64 hex chars (32 bytes).');

  const sessions = env.TURSO_DATABASE_URL
    ? createTursoSessionStore(createClient({ url: env.TURSO_DATABASE_URL, authToken: env.TURSO_AUTH_TOKEN }))
    : createSessionStore({});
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

  const getSession = async (req) => {
    const id = verifyCookie(secret, parseCookies(req.headers.cookie)[SESSION_COOKIE]);
    if (!id) return null;
    const session = await sessions.get(id);
    return session ? { ...session, id } : null;
  };

  app.get('/api/me', async (req, res) => {
    res.json({ loggedIn: Boolean(await getSession(req)) });
  });

  app.post('/api/login', async (req, res) => {
    if (!loginLimiter.allow(req.ip)) {
      return res.status(429).json({ error: 'rate_limited', message: 'Muitas tentativas. Espera um pouco.' });
    }
    try {
      const tokens = extractTokens(req.body?.link);
      const { entitlementToken, puuid, region, player } = await exchangeTokens(fetchImpl, tokens);
      const id = await sessions.create({
        puuid,
        region,
        player,
        accessTokenEnc: encryptSsid(key, tokens.accessToken),
        entitlementEnc: encryptSsid(key, entitlementToken),
        tokenExpiresAt: tokenExpiryFromJwt(tokens.accessToken),
        cachedStore: null,
      });
      setCookie(res, SESSION_COOKIE, signCookie(secret, id), 7 * 24 * 3600);
      const out = { ok: true };
      // Extensao do VavaDaily: o Set-Cookie de uma chamada feita pelo
      // service worker nao e confiavel, entao a extensao recebe o
      // mesmo cookie assinado pra gravar com chrome.cookies
      // (HttpOnly, Secure, SameSite Strict). So sai daqui depois da
      // troca de tokens com a Riot dar certo, sob o mesmo rate limit.
      if (req.headers['x-vavadaily-extension'] === '1') {
        out.sessionCookie = {
          name: SESSION_COOKIE,
          value: signCookie(secret, id),
          maxAge: 7 * 24 * 3600,
        };
      }
      res.json(out);
    } catch (err) {
      if (err instanceof AuthError) {
        return res.status(400).json({ error: err.code, message: err.message });
      }
      res.status(502).json({ error: 'riot_unavailable', message: 'A Riot não respondeu agora. Tenta de novo.' });
    }
  });

  app.get('/api/store', async (req, res) => {
    const session = await getSession(req);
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
      await sessions.update(session.id, { cachedStore: store });
      res.json(store);
    } catch (err) {
      if (err instanceof AuthError) {
        return res.status(err.code === 'token_expired' ? 401 : 502).json({ error: err.code, message: err.message });
      }
      res.status(502).json({ error: 'riot_unavailable', message: 'A Riot não respondeu agora. Tenta de novo.' });
    }
  });

  app.post('/api/logout', async (req, res) => {
    const id = verifyCookie(secret, parseCookies(req.headers.cookie)[SESSION_COOKIE]);
    if (id) await sessions.destroy(id);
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

  const ogPng = Buffer.from(OG_PNG_B64, 'base64');
  app.get('/og.png', (req, res) => {
    res.set('Content-Type', 'image/png');
    res.set('Cache-Control', 'public, max-age=86400');
    res.send(ogPng);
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

  // Pagina da extensao de navegador (instalacao em 1 clique no PC)
  // e a politica de privacidade dela, exigida pelas lojas.
  app.get('/extensao', (req, res) => {
    res.sendFile(fileURLToPath(new URL('./public/extensao.html', import.meta.url)));
  });

  app.get('/privacidade-extensao', (req, res) => {
    res.sendFile(fileURLToPath(new URL('./public/privacidade-extensao.html', import.meta.url)));
  });

  // Zip da extensao pra instalacao manual enquanto ela nao esta nas
  // lojas. O conteudo vai embutido em base64 (src/extension-zip.js),
  // mesmo padrao das fontes e da imagem OG.
  app.get('/downloads/vavadaily-extensao.zip', (req, res) => {
    res.set('Content-Type', 'application/zip');
    res.set('Content-Disposition', 'attachment; filename="vavadaily-extensao.zip"');
    res.set('Cache-Control', 'public, max-age=3600');
    res.send(Buffer.from(EXTENSION_ZIP_B64, 'base64'));
  });

  // Zip do Firefox (event page + id Gecko), pra instalacao manual
  // via about:debugging enquanto nao esta na AMO.
  app.get('/downloads/vavadaily-extensao-firefox.zip', (req, res) => {
    res.set('Content-Type', 'application/zip');
    res.set('Content-Disposition', 'attachment; filename="vavadaily-extensao-firefox.zip"');
    res.set('Cache-Control', 'public, max-age=3600');
    res.send(Buffer.from(EXTENSION_ZIP_FIREFOX_B64, 'base64'));
  });

  // Instalador Windows (.bat) da rota do atalho: baixa o zip,
  // extrai pra pasta do usuario e cria atalho que abre o navegador
  // com --load-extension. Sem politica de registro e sem admin.
  app.get('/downloads/instalar-vavadaily.bat', (req, res) => {
    res.set('Content-Type', 'application/octet-stream');
    res.set('Content-Disposition', 'attachment; filename="instalar-vavadaily.bat"');
    res.set('Cache-Control', 'public, max-age=3600');
    res.sendFile(fileURLToPath(new URL('./public/downloads/instalar-vavadaily.bat', import.meta.url)));
  });

  // CRX3 assinado: o navegador baixa daqui quando a extensao e
  // instalada pela politica ExtensionInstallForcelist (instalador
  // Windows) e nas atualizacoes automaticas via updates.xml.
  app.get('/downloads/vavadaily-extensao.crx', (req, res) => {
    res.set('Content-Type', 'application/x-chrome-extension');
    res.set('Cache-Control', 'public, max-age=3600');
    res.send(Buffer.from(EXTENSION_CRX_B64, 'base64'));
  });

  // Instalador Windows (.exe) que registra a extensao no Chrome,
  // Edge e Brave via politica, sem modo desenvolvedor e sem loja.
  app.get('/downloads/vavadaily-instalador.exe', (req, res) => {
    res.set('Content-Type', 'application/octet-stream');
    res.set('Content-Disposition', 'attachment; filename="VavaDaily-Instalador-Extensao.exe"');
    res.set('Cache-Control', 'public, max-age=3600');
    res.send(Buffer.from(EXTENSION_INSTALLER_B64, 'base64'));
  });

  app.use(express.static(fileURLToPath(new URL('./public', import.meta.url)), { maxAge: '1h' }));
  return app;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = process.env.PORT ?? 3000;
  createApp().listen(port, () => console.log(`VavaDaily on :${port}`));
}
