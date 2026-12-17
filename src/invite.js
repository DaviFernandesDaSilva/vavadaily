import { createHash, timingSafeEqual } from 'node:crypto';

/** Constant-time invite check. Empty expected code never matches. */
export function checkInvite(candidate, expected) {
  if (!candidate || !expected) return false;
  const a = createHash('sha256').update(String(candidate)).digest();
  const b = createHash('sha256').update(String(expected)).digest();
  return timingSafeEqual(a, b);
}

/**
 * Parse per-person invite codes from INVITE_CODES:
 * "miguel:vava-miguel-7k2p,joao:vava-joao-9x1q"
 * Returns [{ label, code }]. Malformed entries are skipped.
 */
export function parseInviteCodes(raw) {
  if (!raw) return [];
  return String(raw)
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const sep = entry.indexOf(':');
      if (sep <= 0) return null;
      const label = entry.slice(0, sep).trim();
      const code = entry.slice(sep + 1).trim();
      return label && code ? { label, code } : null;
    })
    .filter(Boolean);
}

/**
 * Match a candidate against the per-person list (and the legacy single
 * code). Returns the person's label, 'convidado' for the legacy code,
 * or null. Every comparison runs, so timing does not reveal which
 * entry matched.
 */
export function matchInvite(candidate, list, legacyCode) {
  if (!candidate) return null;
  let matched = null;
  for (const { label, code } of list ?? []) {
    if (checkInvite(candidate, code)) matched = label;
  }
  if (legacyCode && checkInvite(candidate, legacyCode)) matched = matched ?? 'convidado';
  return matched;
}

/** Sliding-window limiter: at most `max` attempts per key per window. */
export function createRateLimiter({ max = 10, windowMs = 15 * 60_000 } = {}) {
  const hits = new Map();
  return {
    allow(key, now = Date.now()) {
      const list = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
      if (list.length >= max) {
        hits.set(key, list);
        return false;
      }
      list.push(now);
      hits.set(key, list);
      return true;
    },
  };
}

const SUFFIX_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

/** "Miguel Ângelo" -> "miguel-angelo" */
export function slugifyName(name) {
  return String(name ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24);
}

/** Generate a per-person code: vava-<slug>-<6 random chars>. */
export function generateInviteCode(name, randomBytesImpl) {
  const slug = slugifyName(name);
  if (!slug) return null;
  const bytes = randomBytesImpl(6);
  const suffix = [...bytes].map((b) => SUFFIX_ALPHABET[b % SUFFIX_ALPHABET.length]).join('');
  return { label: slug, code: `vava-${slug}-${suffix}` };
}

/** Serialize the list back to the INVITE_CODES env format. */
export function formatInviteCodes(list) {
  return (list ?? []).map(({ label, code }) => `${label}:${code}`).join(',');
}
