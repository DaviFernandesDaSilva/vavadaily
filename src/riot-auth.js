export class AuthError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

const JWT_RE = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;

/** Extract access_token/id_token from a pasted Riot redirect link. */
export function extractTokens(input) {
  if (!input || typeof input !== 'string' || input.length > 4096) {
    throw new AuthError('invalid_link', 'Link inválido.');
  }
  const text = input.trim();
  let search = text;
  if (text.includes('#')) search = text.slice(text.indexOf('#') + 1);
  else if (text.includes('?')) search = text.slice(text.indexOf('?') + 1);
  const params = new URLSearchParams(search);
  const accessToken = params.get('access_token');
  const idToken = params.get('id_token') ?? accessToken;
  if (!accessToken || !JWT_RE.test(accessToken) || !JWT_RE.test(idToken)) {
    throw new AuthError('invalid_link', 'Link inválido. Copia o link completo depois do login na Riot.');
  }
  return { accessToken, idToken };
}

const UA = 'RiotClient/75.0.1.2189.4094 riot-client (Windows; 10;;Professional, x64)';

/** Trade the pasted tokens for entitlement + puuid + region. */
export async function exchangeTokens(fetchImpl, { accessToken, idToken }) {
  const entRes = await fetchImpl('https://entitlements.auth.riotgames.com/api/token/v1', {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json', 'User-Agent': UA },
    body: '{}',
  });
  if (!entRes.ok) throw new AuthError('token_expired', 'Esse link já expirou. Gera um novo e cola de novo.');
  const { entitlements_token: entitlementToken } = await entRes.json();
  if (!entitlementToken) throw new AuthError('token_expired', 'Esse link já expirou. Gera um novo e cola de novo.');

  const infoRes = await fetchImpl('https://auth.riotgames.com/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}`, 'User-Agent': UA },
  });
  if (!infoRes.ok) throw new AuthError('token_expired', 'Esse link já expirou. Gera um novo e cola de novo.');
  const info = await infoRes.json();
  const puuid = info?.sub;
  if (!puuid) throw new AuthError('token_expired', 'Esse link já expirou. Gera um novo e cola de novo.');
  const player = info?.acct?.game_name
    ? { name: info.acct.game_name, tag: info.acct.tag_line ?? '' }
    : null;

  let region = 'br';
  try {
    const geoRes = await fetchImpl('https://riot-geo.pas.si.riotgames.com/pas/v1/product/valorant', {
      headers: { Authorization: `Bearer ${idToken}`, 'User-Agent': UA },
    });
    if (geoRes.ok) {
      const geo = await geoRes.json();
      if (geo?.affinities?.live) region = geo.affinities.live;
    }
  } catch {
    // Region is a hint; 'br' fallback covers the target audience.
  }
  return { entitlementToken, puuid, region, player };
}
