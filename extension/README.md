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

## Instalador Windows (.bat com atalho)

Rota atual de instalação no Windows:
`extension/installer/instalar-vavadaily.bat` (servido em
`/downloads/instalar-vavadaily.bat` a partir de
`public/downloads/instalar-vavadaily.bat`; manter as duas cópias
iguais).

- Baixa `/downloads/vavadaily-extensao.zip`, extrai pra
  `%LOCALAPPDATA%\VavaDailyExtensao` (o zip nasce com
  `manifest.json` na raiz e `vavadaily.ico` pro atalho) e gera
  `desinstalar-vavadaily.bat` dentro da pasta.
- Detecta Chrome, Edge, Brave, Vivaldi, Opera e Opera GX, com o
  navegador padrão (ProgId do UserChoice) como primeira opção.
- Cria atalho na área de trabalho e no Menu Iniciar que abre o
  navegador com `--load-extension="%LOCALAPPDATA%\VavaDailyExtensao"`.
  A extensão só carrega ao abrir pelo atalho; pelo ícone normal,
  não. Atualizar = executar o .bat de novo. Sem admin e sem
  política de registro.
- Google Chrome é caso especial: desde o Chrome 137, builds
  oficiais ignoram `--load-extension`. Pro Chrome, o .bat cria um
  atalho comum pro site e guia o passo único de instalação:
  copia o caminho da pasta pra área de transferência, abre
  `chrome://extensions` e instrui Modo do desenvolvedor +
  Carregar sem compactação. Depois disso a extensão persiste no
  perfil (com o Modo do desenvolvedor ligado). Edge, Brave,
  Vivaldi, Opera e Opera GX honram a flag nas versões atuais
  verificadas; confirmar em teste real a cada lançamento grande.
- Se o navegador já estiver aberto, o atalho pode não carregar a
  extensão (a flag é ignorada em processo já rodando): o .bat
  avisa pra fechar todas as janelas antes.

## Instalador Windows antigo (CRX + política, aposentado)

A rota por `ExtensionInstallForcelist` foi aposentada: o Brave
bloqueia pacote hospedado fora da Chrome Web Store. O .exe
continua hospedado em `/downloads/vavadaily-instalador.exe` sem
destaque na página. Scripts e detalhes abaixo ficam como
registro histórico.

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
