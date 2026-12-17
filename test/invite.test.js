import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkInvite, createRateLimiter } from '../src/invite.js';

test('checkInvite accepts the exact code', () => {
  assert.equal(checkInvite('vava2026', 'vava2026'), true);
});

test('checkInvite rejects wrong, empty and missing codes', () => {
  assert.equal(checkInvite('vava2027', 'vava2026'), false);
  assert.equal(checkInvite('', 'vava2026'), false);
  assert.equal(checkInvite(undefined, 'vava2026'), false);
  assert.equal(checkInvite('vava2026', ''), false);
  assert.equal(checkInvite('vava2026', undefined), false);
});

test('rate limiter allows up to max attempts then blocks', () => {
  const rl = createRateLimiter({ max: 3, windowMs: 60_000 });
  assert.equal(rl.allow('1.2.3.4'), true);
  assert.equal(rl.allow('1.2.3.4'), true);
  assert.equal(rl.allow('1.2.3.4'), true);
  assert.equal(rl.allow('1.2.3.4'), false);
  // Other IPs are unaffected.
  assert.equal(rl.allow('5.6.7.8'), true);
});

test('rate limiter window expires', async () => {
  const rl = createRateLimiter({ max: 1, windowMs: 30 });
  assert.equal(rl.allow('1.2.3.4'), true);
  assert.equal(rl.allow('1.2.3.4'), false);
  await new Promise((r) => setTimeout(r, 40));
  assert.equal(rl.allow('1.2.3.4'), true);
});
