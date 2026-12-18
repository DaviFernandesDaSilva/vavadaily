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

/** In-memory sessions (dev/tests fallback). Async interface, same as Turso. */
export function createSessionStore({ ttlMs = 7 * 24 * 3600_000, maxSessions = 1000 } = {}) {
  const sessions = new Map();
  return {
    async create(data) {
      while (sessions.size >= maxSessions) {
        sessions.delete(sessions.keys().next().value);
      }
      const id = randomBytes(32).toString('base64url');
      sessions.set(id, { ...data, expiresAt: Date.now() + ttlMs });
      return id;
    },
    async get(id) {
      const s = sessions.get(id);
      if (!s) return null;
      if (Date.now() > s.expiresAt) {
        sessions.delete(id);
        return null;
      }
      return s;
    },
    async update(id, patch) {
      const s = sessions.get(id);
      if (s) Object.assign(s, patch);
    },
    async destroy(id) {
      sessions.delete(id);
    },
  };
}

/**
 * Turso (libSQL) sessions for serverless hosting, where process memory
 * does not persist between requests. Tokens arrive already AES-256-GCM
 * encrypted; the database only ever holds ciphertext.
 */
export function createTursoSessionStore(client, { ttlMs = 7 * 24 * 3600_000 } = {}) {
  let ready = null;
  const init = () => {
    ready ??= (async () => {
      await client.execute(`CREATE TABLE IF NOT EXISTS sessions (
        id TEXT PRIMARY KEY,
        puuid TEXT NOT NULL,
        region TEXT NOT NULL,
        player_name TEXT,
        player_tag TEXT,
        access_token_enc TEXT NOT NULL,
        entitlement_enc TEXT NOT NULL,
        token_expires_at INTEGER NOT NULL,
        cached_store TEXT,
        created_at INTEGER NOT NULL,
        expires_at INTEGER NOT NULL
      )`);
      await client.execute('CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at)');
    })();
    return ready;
  };
  const rowToSession = (r) => ({
    puuid: r.puuid,
    region: r.region,
    player: r.player_name ? { name: r.player_name, tag: r.player_tag } : null,
    accessTokenEnc: r.access_token_enc,
    entitlementEnc: r.entitlement_enc,
    tokenExpiresAt: Number(r.token_expires_at),
    cachedStore: r.cached_store ? JSON.parse(r.cached_store) : null,
    expiresAt: Number(r.expires_at),
  });
  return {
    async create(data) {
      await init();
      const now = Date.now();
      await client.execute({ sql: 'DELETE FROM sessions WHERE expires_at < ?', args: [now] });
      const id = randomBytes(32).toString('base64url');
      await client.execute({
        sql: `INSERT INTO sessions (id, puuid, region, player_name, player_tag, access_token_enc, entitlement_enc, token_expires_at, cached_store, created_at, expires_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)`,
        args: [id, data.puuid, data.region, data.player?.name ?? null, data.player?.tag ?? null,
               data.accessTokenEnc, data.entitlementEnc, data.tokenExpiresAt, now, now + ttlMs],
      });
      return id;
    },
    async get(id) {
      await init();
      const res = await client.execute({ sql: 'SELECT * FROM sessions WHERE id = ?', args: [id] });
      const row = res.rows[0];
      if (!row) return null;
      if (Date.now() > Number(row.expires_at)) {
        await client.execute({ sql: 'DELETE FROM sessions WHERE id = ?', args: [id] });
        return null;
      }
      return rowToSession(row);
    },
    async update(id, patch) {
      await init();
      if ('cachedStore' in patch) {
        await client.execute({
          sql: 'UPDATE sessions SET cached_store = ? WHERE id = ?',
          args: [patch.cachedStore ? JSON.stringify(patch.cachedStore) : null, id],
        });
      }
    },
    async destroy(id) {
      await init();
      await client.execute({ sql: 'DELETE FROM sessions WHERE id = ?', args: [id] });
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
