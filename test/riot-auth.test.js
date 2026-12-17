import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extractTokens, exchangeTokens, AuthError } from '../src/riot-auth.js';

const LINK =
  'https://playvalorant.com/opt_in#access_token=eyJhbGciOiJSUzI1NiJ9.eyJzdWIiOiJwdXVpZCJ9.signature&id_token=eyJhbGciOiJSUzI1NiJ9.eyJzdWIiOiJwdXVpZCJ9.sig2&token_type=Bearer&expires_in=3600';

test('extractTokens parses a full redirect link', () => {
  const t = extractTokens(LINK);
  assert.match(t.accessToken, /^eyJ/);
  assert.match(t.idToken, /^eyJ/);
});

test('extractTokens rejects garbage and oversized input', () => {
  assert.throws(() => extractTokens('hello'), AuthError);
  assert.throws(() => extractTokens('https://example.com/#foo=bar'), AuthError);
  assert.throws(() => extractTokens('x'.repeat(5000)), AuthError);
  assert.throws(() => extractTokens(''), AuthError);
});

function stubFetch(routes) {
  return async (url, opts = {}) => {
    for (const [match, handler] of routes) {
      if (String(url).includes(match)) return handler(url, opts);
    }
    return { ok: false, status: 404, json: async () => ({}) };
  };
}

const okJson = (body) => ({ ok: true, status: 200, json: async () => body });

test('exchangeTokens returns entitlement, puuid and region', async () => {
  const fetchImpl = stubFetch([
    ['entitlements.auth.riotgames.com', () => okJson({ entitlements_token: 'ent-123' })],
    ['auth.riotgames.com/userinfo', () => okJson({ sub: 'puuid-1' })],
    ['riot-geo.pas.si.riotgames.com', () => okJson({ affinities: { live: 'br' } })],
  ]);
  const out = await exchangeTokens(fetchImpl, extractTokens(LINK));
  assert.equal(out.entitlementToken, 'ent-123');
  assert.equal(out.puuid, 'puuid-1');
  assert.equal(out.region, 'br');
});

test('exchangeTokens falls back to br when region lookup fails', async () => {
  const fetchImpl = stubFetch([
    ['entitlements.auth.riotgames.com', () => okJson({ entitlements_token: 'ent-123' })],
    ['auth.riotgames.com/userinfo', () => okJson({ sub: 'puuid-1' })],
    ['riot-geo.pas.si.riotgames.com', () => ({ ok: false, status: 500, json: async () => ({}) })],
  ]);
  const out = await exchangeTokens(fetchImpl, extractTokens(LINK));
  assert.equal(out.region, 'br');
});

test('exchangeTokens throws AuthError when entitlement fails', async () => {
  const fetchImpl = stubFetch([
    ['entitlements.auth.riotgames.com', () => ({ ok: false, status: 401, json: async () => ({}) })],
  ]);
  await assert.rejects(() => exchangeTokens(fetchImpl, extractTokens(LINK)), AuthError);
});
