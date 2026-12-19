# Extensão do VavaDaily

Login com 1 clique no PC: depois do login na página oficial da
Riot, a extensão percebe o retorno, entra no VavaDaily e abre a
loja já logada. Sem copiar link.

## Como funciona

- `src/content-riot.js` roda em playvalorant.com e
  auth.riotgames.com. Quando a URL volta com `access_token` no
  fragmento, ele manda o link pro service worker e limpa o
  fragmento da barra de endereço. Não lê senha nem formulário.
- `src/background.js` (service worker) faz `POST /api/login` com o
  cabeçalho `x-vavadaily-extension: 1`, recebe o cookie de sessão
  assinado, grava com `chrome.cookies` (HttpOnly, Secure,
  SameSite Strict), abre ou foca a aba da loja e fecha a guia do
  login da Riot (se ela for a única guia da janela, navega essa
  guia pra loja em vez de fechar; se o login falhar, nada fecha).
  O token da Riot vive só em memória durante a chamada.
- `src/content-site.js` marca presença em vavadaily.vercel.app
  (atributo no `<html>` + evento), e o site mostra o login de
  1 clique escondendo os passos de copiar link.
- `popup/` mostra o estado da sessão e os botões "Ver minha loja"
  e "Entrar com a Riot".

Permissões mínimas: `cookies`, `storage`, `tabs` e hosts
playvalorant.com, auth.riotgames.com e vavadaily.vercel.app.
Sem analytics, sem `<all_urls>`.

## Build

```bash
node extension/scripts/build-zips.mjs
```

Gera `extension/dist/vavadaily-extensao-chrome.zip` (Chrome e
Edge), `extension/dist/vavadaily-extensao-firefox.zip` (Firefox,
com event page e id do Gecko) e atualiza `src/extension-zip.js`,
que o servidor usa pra servir o download manual em
`/downloads/vavadaily-extensao.zip`.

## Instalador Windows (CRX assinado + politica)

```bash
node extension/scripts/build-zips.mjs
node extension/scripts/build-crx.mjs
node extension/scripts/build-installer.mjs
```

- `build-crx.mjs` assina o CRX3 e gera `src/extension-crx.js`
  (servido em `/downloads/vavadaily-extensao.crx`) e
  `public/downloads/updates.xml`. ID da extensao:
  `gncodoclifmboofloolilbboffcpcfjn`.
- `build-installer.mjs` compila
  `extension/installer/vavadaily-instalador.nsi` com o NSIS
  (makensis no PATH) e gera `src/extension-installer.js`
  (servido em `/downloads/vavadaily-instalador.exe`). O instalador
  detecta o navegador padrao do Windows (ProgId em
  `HKCU\...\UrlAssociations\http\UserChoice`) e oferece como
  primeira opcao instalar nele. Registra a extensao em HKCU nas
  politicas `ExtensionInstallForcelist` do Chrome, Edge, Brave e
  Vivaldi (`Software\Policies\Vivaldi`), com desinstalador em
  Aplicativos instalados. Opera nao aceita extensao forcada fora
  da loja dele e Firefox nao recebe extensao por politica sem XPI
  assinado: nesses casos o instalador abre a pagina `/extensao` na
  secao certa (`#manual` ou `#firefox`). O zip do Firefox tambem e
  servido em `/downloads/vavadaily-extensao-firefox.zip`
  (`src/extension-zip-firefox.js`, gerado pelo build-zips).
- A chave privada que assina o CRX fica FORA do repo, em
  `~/workspace/vavadaily-extension-keys/vavadaily-extension.pem`
  (ou `VAVADAILY_EXT_KEY`). Ela mantem o ID estavel entre versoes:
  sem ela, cada build vira uma extensao nova. Nunca commitar.
- Pra lancar versao nova: sobe `version` no manifest.json, roda os
  tres builds acima e faz push. Quem instalou pelo instalador
  atualiza sozinho via updates.xml.

## Instalar pra testar (manual)

1. Roda o build e extrai o zip do Chrome numa pasta.
2. Abre `chrome://extensions`, liga o Modo do desenvolvedor e
   toca em "Carregar sem compactação".
3. Escolhe a pasta extraída. Pronto: entra no VavaDaily e faz
   login com a Riot pra ver o fluxo de 1 clique.

Guia completo pra usuários: `store/guia-instalacao-manual.md`.
Textos das lojas: `store/chrome-web-store.md`,
`store/edge-addons.md` e `store/firefox-amo.md`. Política de
privacidade: `store/privacidade-extensao.html` (publicada em
https://vavadaily.vercel.app/privacidade-extensao).

Ferramenta não oficial, sem afiliação com a Riot Games.
