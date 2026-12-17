import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { encryptSsid, decryptSsid, createSessionStore, signCookie, verifyCookie } from '../src/session.js';

const key = randomBytes(32);

test('ssid encrypt/decrypt round-trip', () => {
  const enc = encryptSsid(key, 'ssid-value-123');
  assert.notEqual(enc, 'ssid-value-123');
  assert.equal(decryptSsid(key, enc), 'ssid-value-123');
});

test('tampered ciphertext decrypts to null, never throws', () => {
  const enc = encryptSsid(key, 'ssid-value-123');
  const bad = enc.slice(0, -4) + 'AAAA';
  assert.equal(decryptSsid(key, bad), null);
  assert.equal(decryptSsid(key, 'not-a-real-payload'), null);
  assert.equal(decryptSsid(randomBytes(32), enc), null);
});

test('session store creates, reads and expires sessions', async () => {
  const store = createSessionStore({ ttlMs: 40 });
  const id = store.create({ puuid: 'p1' });
  assert.equal(store.get(id).puuid, 'p1');
  await new Promise((r) => setTimeout(r, 50));
  assert.equal(store.get(id), null);
});

test('session store destroys sessions', () => {
  const store = createSessionStore({ ttlMs: 60_000 });
  const id = store.create({ puuid: 'p1' });
  store.destroy(id);
  assert.equal(store.get(id), null);
});

test('signed cookie verifies only untampered values', () => {
  const secret = 'test-secret';
  const signed = signCookie(secret, 'abc123');
  assert.equal(verifyCookie(secret, signed), 'abc123');
  assert.equal(verifyCookie(secret, signed.replace('abc123', 'xyz999')), null);
  assert.equal(verifyCookie('wrong-secret', signed), null);
  assert.equal(verifyCookie(secret, 'garbage'), null);
});
