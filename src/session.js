import { createCipheriv, createDecipheriv, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

/** AES-256-GCM. Payload format: base64(iv | authTag | ciphertext). */
export function encryptSsid(key, plaintext) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const ct = Buffer.concat([cipher.update(String(plaintext), 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), ct]).toString('base64');
}

export function decryptSsid(key, payload) {
  try {
    const buf = Buffer.from(String(payload), 'base64');
    if (buf.length < 12 + 16 + 1) return null;
    const iv = buf.subarray(0, 12);
    const tag = buf.subarray(12, 28);
    const ct = buf.subarray(28);
    const decipher = createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(ct), decipher.final()]).toString('utf8');
  } catch {
    return null;
  }
}

/** In-memory sessions. A process restart drops every session by design. */
export function createSessionStore({ ttlMs = 7 * 24 * 3600_000, maxSessions = 1000 } = {}) {
  const sessions = new Map();
  return {
    create(data) {
      // Bound memory: evict the oldest sessions beyond the cap.
      while (sessions.size >= maxSessions) {
        sessions.delete(sessions.keys().next().value);
      }
      const id = randomBytes(32).toString('base64url');
      sessions.set(id, { ...data, expiresAt: Date.now() + ttlMs });
      return id;
    },
    get(id) {
      const s = sessions.get(id);
      if (!s) return null;
      if (Date.now() > s.expiresAt) {
        sessions.delete(id);
        return null;
      }
      return s;
    },
    destroy(id) {
      sessions.delete(id);
    },
  };
}

export function signCookie(secret, value) {
  const sig = createHmac('sha256', secret).update(value).digest('base64url');
  return `${value}.${sig}`;
}

export function verifyCookie(secret, signed) {
  if (!signed || typeof signed !== 'string') return null;
  const dot = signed.lastIndexOf('.');
  if (dot <= 0) return null;
  const value = signed.slice(0, dot);
  const expected = signCookie(secret, value);
  const a = Buffer.from(signed);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return value;
}
