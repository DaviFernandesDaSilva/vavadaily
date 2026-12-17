# VavaDaily

Tua loja diária do Valorant sem abrir o jogo: as 4 skins do dia, o Mercado
Noturno, teu saldo de VP/Radianite e a contagem pro reset — direto do celular,
como um app instalável (PWA).

Feito pra uso pessoal e de amigos convidados. Não é afiliado à Riot Games.

## Como funciona

1. Tu entra com um **código de convite** — pode ser um geral ou um por
   pessoa (`vava-miguel-7k2p`), revogável individualmente.
2. Faz login na **página oficial da Riot** e cola o link de retorno no app.
   Tua senha nunca passa pelo VavaDaily.
3. O servidor guarda os tokens da Riot **criptografados** (AES-256-GCM) e
   busca tua loja. A loja fica em cache até o reset diário, então na prática
   é um login por dia.

## Rodar local

```bash
npm install
cp .env.example .env   # ajusta INVITE_CODE, SESSION_SECRET e ENCRYPTION_KEY
npm start              # http://localhost:3000
npm test
```

## Deploy (Render)

1. Push deste repo pro GitHub.
2. Render → New → Web Service → conecta o repo (o `render.yaml` é lido sozinho).
3. Define as variáveis: `INVITE_CODE` (teu código) e `ENCRYPTION_KEY`
   (64 caracteres hex). `SESSION_SECRET` o Render gera.
4. Deploy. No plano free o primeiro acesso do dia pode demorar ~1 minuto
   (o serviço acorda do sleep).

## Admin de convites

Em `/admin` (página não listada, protegida por `ADMIN_TOKEN`) tu gera e
revoga códigos por pessoa. Códigos gerados valem na hora; pra persistir
após reinícios, cola a linha que a página mostra na variável
`INVITE_CODES` do Render.

## Segurança

- Login só pelo link OAuth da Riot — o app nunca vê senha.
- Tokens só no servidor, cifrados; o navegador guarda um cookie httpOnly.
- Convite verificado no servidor com rate limit.
- Somente leitura: o app nunca executa ação na tua conta.

## Licença

MIT — ver [LICENSE](LICENSE).
