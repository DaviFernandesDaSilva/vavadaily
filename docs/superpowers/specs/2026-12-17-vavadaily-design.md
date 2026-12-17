# VavaDaily — design

Data: 2026-12-17 · Autor: Davi Fernandes da Silva (com Muse) · Status: aguardando aprovação

## 1. O que é

**VavaDaily** é um visualizador pessoal da loja diária do Valorant: o usuário
loga com a conta Riot e vê as 4 skins do dia (nome, imagem, tier, preço em VP),
o Night Market quando ativo, o saldo de VP/Radianite e a contagem regressiva
pro reset da loja — sem abrir o jogo. É um PWA instalável no celular, feito
pra Davi e amigos convidados.

Inspirado no ValStore (yancelic), mas reescrito do zero: nenhum código do
projeto original é reaproveitado. As integrações usam os endpoints públicos
não-oficiais da Riot (auth + storefront) e a API comunitária valorant-api.com
para metadados de skins — os mesmos que toda a comunidade usa.

## 2. Decisões (aprovadas em 2026-12-17)

| Tema | Decisão |
| --- | --- |
| Nome | VavaDaily |
| Login | Somente link OAuth da Riot: o usuário loga na página oficial da Riot e cola o link de retorno. O servidor nunca recebe senha. |
| Sessão | Servidor guarda os tokens da Riot criptografados com AES-256-GCM (validade ~1 h). A loja buscada fica em cache até o reset diário, então na prática é um login por dia. Cookie do navegador httpOnly, Secure, SameSite=Lax, 7 dias. |
| Acesso | Código de convite verificado no servidor (comparação em tempo constante + rate limit). |
| Deploy | Render (free tier), repo no GitHub do Davi. Aceita cold start de ~30–50 s. |
| Stack | Node 20 + Express; frontend vanilla (HTML/CSS/JS, sem build). |
| Região | Detectada da conta (endpoint de região da Riot); fallback `br`. |
| Licença | MIT (código original do Davi). |

## 3. Escopo da v1

- Login por link (com instruções visuais passo a passo em pt-BR).
- Loja diária: 4 skins com imagem, nome, cor/ícone do tier, preço em VP.
- Night Market: quando ativo, seção própria com preço original e com desconto.
- Carteira: saldo de VP e Radianite.
- Contagem regressiva até o reset (a partir de `SingleItemOffersRemainingDurationInSeconds`).
- PWA: manifest + service worker (cache do shell; dados sempre da rede).
- Tema escuro no estilo Valorant (vermelho #FF4655, fundo escuro), pt-BR.
- Logout que apaga a sessão do servidor.

Fora da v1: wishlist/alertas, bundles detalhados, histórico de lojas,
notificações push, login por usuário+senha.

## 4. Arquitetura

```
vavadaily/
  server.js          # Express: rotas, sessão, convite, estáticos
  src/
    riot-auth.js     # link -> tokens; entitlement; userinfo; refresh via ssid
    riot-store.js    # storefront v3, wallet, night market
    skins.js         # enriquecimento via valorant-api.com (cache em memória)
    session.js       # sessões em memória; ssid cifrado AES-256-GCM
    invite.js        # verificação do convite + rate limit
  public/
    index.html       # telas: convite, login (colar link), loja
    app.js
    style.css
    manifest.json
    sw.js
  test/              # testes node:test (parsing, convite, cripto, store mapping)
  render.yaml
  .env.example       # INVITE_CODE, SESSION_SECRET, ENCRYPTION_KEY
```

Sem banco de dados na v1: sessões vivem em memória do processo. Restart do
Render = todo mundo loga de novo (aceitável; o login é colar um link).
Persistência (SQLite/Redis) só se o incômodo aparecer.

## 5. Fluxo de autenticação

1. Usuário informa o código de convite → servidor valida (tempo constante,
   rate limit por IP: 10 tentativas/15 min) → cookie de convite httpOnly.
2. App mostra botão "Entrar com a Riot" que abre
   `https://auth.riotgames.com/authorize?redirect_uri=https%3A%2F%2Fplayvalorant.com%2Fopt_in&client_id=play-valorant-web-prod&response_type=token%20id_token&scope=account%20openid&nonce=1`
   em nova aba. Usuário loga na Riot (2FA incluído) e copia a URL final.
3. Usuário cola a URL → servidor extrai `access_token`/`id_token` do fragmento,
   troca por entitlement token (`POST https://entitlements.auth.riotgames.com/api/token/v1`),
   busca `puuid` (`GET https://auth.riotgames.com/userinfo`) e região
   (`GET https://riot-geo.pas.si.riotgames.com/pas/v1/product/valorant`,
   fallback `br`).
4. Servidor cria sessão: guarda os tokens cifrados (AES-256-GCM, chave de 32
   bytes em `ENCRYPTION_KEY`), `puuid`, região e a expiração do token
   (~1 h). Cookie de sessão: `httpOnly; Secure; SameSite=Lax; Max-Age=7d`,
   assinado com `SESSION_SECRET`.
5. Sem `ssid` não há refresh silencioso (o cookie de sessão da Riot fica no
   navegador do usuário, fora do alcance do servidor — e login com senha no
   servidor foi descartado por segurança). Compensação: a loja buscada fica
   em cache na sessão até o reset diário, então o uso normal é colar o link
   uma vez por dia; como o navegador mantém a sessão da Riot, recolar leva
   segundos. Token expirado sem cache válido → API responde
   `token_expired` e a UI pede um link novo.

Regras duras: senha nunca trafega pelo app; tokens nunca vão para
`localStorage`/`sessionStorage`; tokens nunca são logados; respostas de erro
não vazam detalhe interno.

## 6. Loja

- `POST https://pd.{shard}.a.pvp.net/store/v3/storefront/{puuid}` com
  `Authorization: Bearer`, `X-Riot-Entitlements-JWT`, `X-Riot-ClientPlatform`
  (base64 do platform JSON) e `X-Riot-ClientVersion` (de
  `valorant-api.com/v1/version`, cacheado, com fallback fixo).
- `GET https://pd.{shard}.a.pvp.net/store/v1/wallet/{puuid}` → VP
  (`85ad13f7-3d1b-5128-9eb2-7cd8ee0b5741`) e Radianite
  (`e59aa87c-4cbf-517a-5983-6e81511be0b0`).
- Skins: `SkinsPanelLayout.SingleItemStoreOffers` → enriquecer cada UUID via
  `valorant-api.com/v1/weapons/skinlevels/{uuid}` + content tier
  (`/v1/contenttiers/{uuid}`), cache em memória por processo.
- Night Market: `BonusStore` do mesmo payload quando presente — preço com
  desconto (`DiscountCosts`/`DiscountPercent`).
- Cache da loja por sessão até o reset (evita bater na Riot a cada F5);
  botão "atualizar" força nova busca.
- Falhas da Riot viram mensagens claras em pt-BR ("sessão expirou, cola um
  link novo", "a Riot não respondeu, tenta de novo").

## 7. Segurança (correções sobre o ValStore original)

| Furo do original | VavaDaily |
| --- | --- |
| `INVITE_CODE` nunca verificado | Verificado no servidor, tempo constante, rate limit |
| Tokens/`ssid` em texto puro | Tokens cifrados com AES-256-GCM, chave em variável de ambiente |
| Token em `localStorage` | Tokens só no servidor; navegador guarda cookie httpOnly |
| Cookie de 365 dias | 7 dias, httpOnly + Secure + SameSite=Lax |
| `helmet` importado e não usado | Helmet ativo + CSP restritiva |
| Login com senha | Não existe: só link OAuth |
| Sem licença | MIT |

Extras: limite de tamanho no link colado, validação de formato do token,
`trust proxy` configurado pro Render, headers de cache corretos no PWA.

## 8. Interface

- Mobile-first, tema escuro, vermelho Valorant (#FF4655) como acento.
- Tela 1: convite. Tela 2: login com passo a passo numerado e campo pra colar
  o link. Tela 3: loja (grid 2×2 no celular), carteira no topo, countdown,
  seção Night Market condicional, botão sair.
- Estados vazios/erro com texto humano em pt-BR; skeleton enquanto carrega.
- Sem framework: HTML/CSS/JS vanilla, sem build step.

## 9. Testes

`node:test` cobrindo: extração de tokens do link (válido, sem fragmento,
lixo, gigante), convite (certo, errado, rate limit), cifra/decifra do
`ssid`, mapeamento do payload da loja (fixture gravada, incluindo Night
Market presente/ausente) e refresh expirado. Integração real com a Riot só
manual, com a conta do Davi.

## 10. Deploy

1. Repo `DaviFernandesDaSilva/vavadaily` no GitHub.
2. Render → Web Service a partir do repo (`render.yaml` incluso).
3. Variáveis: `INVITE_CODE`, `SESSION_SECRET`, `ENCRYPTION_KEY` (geradas na
   hora; nunca commitadas).
4. Smoke test: convite → login com a conta do Davi → loja do dia confere com
   o jogo.
5. Compartilhar link + convite com os amigos.

## 11. Riscos conhecidos

- **ToS da Riot:** API não-oficial, somente leitura. Uso historicamente
  tolerado pela comunidade, mas sem garantia; o app nunca executa ação na
  conta. Se a Riot mudar o fluxo de auth, o login quebra até ajustar.
- **Cold start do Render free:** primeiro acesso do dia pode levar ~1 min.
- **Mudanças de payload:** storefront v3 pode mudar; mapeamento defensivo +
  fixture nos testes reduzem o estrago.

## 12. v2 (candidatos)

- Wishlist com alerta (push/Telegram) quando a skin desejada entrar na loja —
  exige checagem agendada usando o `ssid` guardado.
- Bundles em destaque com desconto calculado.
- Persistência de sessões (sobreviver a restart sem relogar).
- Histórico das lojas que já passaram pra ti.
