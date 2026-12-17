# VavaDaily — plano de implementação

Spec: `docs/superpowers/specs/2026-12-17-vavadaily-design.md`

## Decisões de implementação

- Node 20+, ESM (`"type": "module"`), dependências só `express` e `helmet`.
  HTTP pra Riot via `fetch` nativo (injetável nos testes).
- Testes com `node:test` (`npm test`), sem framework extra.
- Sessões em memória (`Map`), `ssid` cifrado com AES-256-GCM
  (`node:crypto`), chave de 32 bytes em hex na env `ENCRYPTION_KEY`.
- Cookie de sessão assinado com HMAC-SHA256 (`SESSION_SECRET`), sem
  biblioteca de sessão: payload = id aleatório de 32 bytes.
- Rate limit do convite: contador em memória por IP (10/15 min).

## Arquivos

| Arquivo | Responsabilidade |
| --- | --- |
| `package.json` | scripts (`start`, `test`), deps express+helmet |
| `src/invite.js` | `checkInvite(candidate, expected)` tempo-constante; `createRateLimiter({max, windowMs})` |
| `src/session.js` | `encryptSsid`/`decryptSsid` (AES-256-GCM), `createSessionStore({ttlMs})`, assinatura de cookie |
| `src/riot-auth.js` | `extractTokens(input)`, `exchangeTokens(fetchImpl, tokens)` → entitlement+puuid+região+ssid, `refreshAccessToken(fetchImpl, ssid)` |
| `src/skins.js` | `createSkinCache(fetchImpl)` → `skinInfo(uuid)`, `tierInfo(uuid)` via valorant-api.com |
| `src/riot-store.js` | `mapStorefront(payload, enrich)` puro; `fetchStore(fetchImpl, session)` loja+carteira+night market |
| `server.js` | Express: helmet/CSP, rotas `/api/invite`, `/api/login`, `/api/store`, `/api/logout`, estáticos, cache da loja por sessão |
| `public/*` | PWA vanilla: telas convite/login/loja, countdown, night market |
| `render.yaml`, `.env.example`, `README.md`, `LICENSE` | deploy e docs |
| `test/*.test.js` | node:test por módulo + integração com fetch stub |

## Tarefas

1. **Scaffold + convite** — package.json, `src/invite.js`, testes (convite
   certo/errado/vazio, rate limit bloqueia na 11ª, janela expira).
2. **Sessão cifrada** — `src/session.js`, testes (round-trip AES-GCM,
   adulteração falha, expiração, cookie assinado inválido rejeitado).
3. **Auth Riot** — `src/riot-auth.js`, testes de `extractTokens` (link
   completo, só fragmento, lixo, >4096 chars) e troca de tokens com
   fetch stub (entitlement, userinfo, região, captura de `ssid` do
   Set-Cookie, refresh ok/falho).
4. **Loja** — `src/skins.js` + `src/riot-store.js`, testes com fixture de
   storefront (4 skins, night market presente e ausente, carteira,
   enriquecimento com cache).
5. **Servidor** — rotas + integração: fluxo convite→login→loja com Riot
   stubada; sem convite = 401; sessão expirada = 401 com código
   `session_expired`; logout apaga sessão.
6. **Frontend PWA** — telas, countdown, night market, estados de erro;
   smoke local com servidor stubado + screenshot.
7. **Deploy/docs + revisão** — render.yaml, .env.example, README, LICENSE;
   `npm test` verde; revisão final da branch; patch inicial.

## Review Focus

- Link colado sem fragmento ou com token truncado → erro claro, sem 500.
- `ssid` adulterado no armazenamento → sessão cai com `session_expired`,
  nunca 500.
- Convite errado 11 vezes → 429 mesmo com o convite certo depois.
- Night Market ausente no payload → seção some, loja normal intacta.
- Restart do processo → sessões somem, app pede login de novo (sem erro feio).
- Nenhum token/`ssid` aparece em log, resposta HTTP ou localStorage.
