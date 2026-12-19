# Firefox Add-ons (AMO) - Pacote de publicacao do VavaDaily

Status: preparado para publicacao. Nada foi publicado e nenhuma conta foi criada. O clique final e do Davi.

Site relacionado: https://vavadaily.vercel.app
Politica de privacidade da extensao: use o arquivo `privacidade-extensao.html` hospedado em uma URL publica do VavaDaily, por exemplo https://vavadaily.vercel.app/privacidade-extensao.html

Resumo: o Firefox Add-ons, chamado de AMO, e gratuito para publicar. O pacote e parecido com o do Chrome e do Edge, mas o Firefox tem regras proprias para MV3, para assinatura da extensao e para revisao de codigo. Leia a secao 7 antes de gerar o zip do Firefox, porque o zip do Chrome nao deve ser enviado sem ajuste.

## 1. Nome da extensao

Sugestao principal:
VavaDaily - Login rapido para sua loja do VALORANT

Alternativas:
1. VavaDaily Login Helper
2. VavaDaily - Veja sua loja diaria

Use o mesmo nome das outras lojas para manter reconhecimento. Evite termos que sugiram produto oficial da Riot no nome e na ficha.

## 2. Resumo curto

PT-BR:
Entre no VavaDaily com um clique e veja sua loja diaria do VALORANT sem copiar links.

EN:
Sign in to VavaDaily in one click and see your daily VALORANT store without copying links.

## 3. Descricao longa

### PT-BR - texto pronto para colar

Veja sua loja diaria do VALORANT no VavaDaily sem o passo chato de copiar e colar link.

O VavaDaily mostra a sua loja diaria do VALORANT no navegador. Sem a extensao, o login pede que voce copie um link de retorno da Riot e cole no site. Com a extensao, esse passo some: voce clica em entrar, faz login na pagina oficial da Riot, e a extensao percebe o retorno, avisa o servidor do VavaDaily e abre a sua loja ja logada.

Como funciona, em 3 passos:
1. Abra o VavaDaily e clique em entrar com a Riot.
2. Faca login normalmente na pagina oficial da Riot Games. A extensao nao ve e nao guarda a sua senha.
3. Ao voltar para a pagina de retorno, a extensao envia o token de acesso ao servidor do VavaDaily, grava o cookie de sessao e abre a sua loja.

O que a extensao faz:
- Detecta a pagina de retorno do login em playvalorant.com.
- Envia o token de acesso, em transito e em memoria, para o servidor do VavaDaily em vavadaily.vercel.app.
- Grava o cookie de sessao do VavaDaily para voce abrir a loja ja logado.
- Mostra um popup simples com o estado da conexao.

O que a extensao nao faz:
- Nao le, nao pede e nao guarda a sua senha da Riot.
- Nao guarda o token de acesso no armazenamento do navegador.
- Nao coleta analytics, nao rastreia navegacao e nao vende dados.
- Nao altera paginas, nao injeta anuncios e nao roda em sites sem relacao com o login.

Privacidade em resumo:
O token de acesso so passa em memoria ate o servidor do VavaDaily. No servidor, os tokens ficam cifrados com AES-256-GCM. Sair da conta no site apaga a sessao. Desinstalar a extensao remove a extensao do navegador. A politica completa fica na pagina de privacidade do VavaDaily.

Aviso importante:
O VavaDaily e uma ferramenta nao oficial, feita por fas para facilitar a visualizacao da loja diaria. Nao tem afiliacao, patrocinio ou aprovacao da Riot Games. VALORANT e Riot Games sao marcas dos seus respectivos donos. Use apenas com a sua propria conta e nunca compartilhe a sua senha com terceiros.

Precisa de ajuda? Abra o VavaDaily em https://vavadaily.vercel.app e use o contato indicado na pagina de privacidade.

### EN - ready to paste

See your daily VALORANT store on VavaDaily without the annoying copy and paste step.

VavaDaily shows your daily VALORANT store in the browser. Without the extension, sign-in asks you to copy a Riot return link and paste it into the site. With the extension, that step goes away: you click sign in, log in on the official Riot page, and the extension detects the return, notifies the VavaDaily server, and opens your store already signed in.

How it works, in 3 steps:
1. Open VavaDaily and click sign in with Riot.
2. Log in as usual on the official Riot Games page. The extension does not see or store your password.
3. When you return to the callback page, the extension sends the access token to the VavaDaily server, sets the session cookie, and opens your store.

What the extension does:
- Detects the sign-in return page on playvalorant.com.
- Sends the access token, in transit and in memory only, to the VavaDaily server at vavadaily.vercel.app.
- Sets the VavaDaily session cookie so your store opens already signed in.
- Shows a simple popup with connection status.

What the extension does not do:
- It does not read, ask for, or store your Riot password.
- It does not store the access token in browser storage.
- It does not collect analytics, track browsing, or sell data.
- It does not modify pages, inject ads, or run on sites unrelated to sign-in.

Privacy summary:
The access token only passes in memory to the VavaDaily server. On the server, tokens are encrypted with AES-256-GCM. Signing out on the site deletes the session. Uninstalling removes the extension from your browser. The full policy is on the VavaDaily privacy page.

Important notice:
VavaDaily is an unofficial fan-made tool to help you view your daily store. It is not affiliated with, sponsored by, or approved by Riot Games. VALORANT and Riot Games are trademarks of their respective owners. Use it only with your own account and never share your password with third parties.

Need help? Open VavaDaily at https://vavadaily.vercel.app and use the contact listed on the privacy page.

## 4. Categoria e tags sugeridas

Categoria principal sugerida: Other, ou a categoria mais proxima de ferramentas de produtividade disponivel no AMO no momento do envio.
Tags sugeridas: valorant, daily store, login, vavadaily

Motivo: o AMO usa categorias diferentes das lojas Chromium. A extensao nao e um tema, nao e um bloqueador e nao e uma ferramenta de compras completa. O ponto central e o login rapido para um servico especifico. Se o formulario oferecer uma categoria de produtividade ou de ferramentas, prefira essa. Mantenha as tags curtas e sem termos que sugiram produto oficial da Riot.

## 5. Single purpose statement

EN, pronto para colar nas notas ao revisor:
This extension has a single purpose: to complete the VavaDaily sign-in flow. After the user signs in on the official Riot Games page, the extension detects the return page on playvalorant.com, sends the access token in memory to the VavaDaily server at vavadaily.vercel.app, sets the VavaDaily session cookie, and opens the user daily store already signed in. It does not modify pages, collect analytics, or operate on unrelated sites.

PT-BR, para referencia:
Esta extensao tem um unico proposito: concluir o fluxo de login do VavaDaily. Depois que a pessoa faz login na pagina oficial da Riot Games, a extensao detecta a pagina de retorno em playvalorant.com, envia o token de acesso em memoria para o servidor do VavaDaily em vavadaily.vercel.app, grava o cookie de sessao do VavaDaily e abre a loja diaria ja logada. Ela nao altera paginas, nao coleta analytics e nao atua em sites sem relacao com o login.

Notas ao revisor - texto curto em ingles, pronto para colar:
Test flow: open https://vavadaily.vercel.app, click sign in with Riot, complete login on the official Riot page with a test account, and wait for the return to playvalorant.com. The extension then posts the access token to https://vavadaily.vercel.app/api/login, sets the VavaDaily session cookie, and opens the store. The password is entered only on the official Riot page and is never read by the extension. The token is kept in memory only and is not stored in browser storage. Signing out on VavaDaily deletes the session.

## 6. Justificativa de cada permissao

O AMO mostra permissoes para a pessoa usuaria e pode pedir explicacao na revisao. Use estes textos nas notas ao revisor e, se o formulario pedir, na descricao de permissoes. Textos em ingles para a revisao, com o sentido em PT-BR resumido em cada titulo.

### host_permissions - https://playvalorant.com/* - detectar o retorno do login

EN:
Required to detect the Riot sign-in return page. After the user signs in on the official Riot page, the browser returns to a playvalorant.com URL that contains the access token in the fragment. The extension reads that return URL once, in memory, to complete the VavaDaily sign-in. It does not modify page content on playvalorant.com.

### host_permissions - https://auth.riotgames.com/* - acompanhar o fluxo oficial

EN:
Required to observe the sign-in flow state and confirm that the user is in the official Riot authentication flow started from VavaDaily. The extension does not read the password field, does not capture credentials, and does not modify the authentication pages. Access is limited to detecting navigation related to the sign-in return.

### host_permissions - https://vavadaily.vercel.app/* - falar com o servidor do VavaDaily

EN:
Required to communicate with the VavaDaily server, which is the same service the user is signing in to. The extension sends the access token to POST /api/login on vavadaily.vercel.app over HTTPS, receives the session response, and opens the store page. No data is sent to any other server.

### permissions - cookies - gravar a sessao do VavaDaily

EN:
Required to set the VavaDaily session cookie returned by the server after a successful sign-in, so the store opens already signed in. The extension only sets the VavaDaily session cookie for vavadaily.vercel.app. It does not read or export cookies from Riot domains for tracking or any unrelated purpose.

### permissions - tabs ou activeTab - detectar navegacao e abrir a loja

Use apenas a opcao que estiver no manifesto final do Firefox.

Se o manifesto usa tabs:
EN:
Required to detect navigation to the sign-in return page and to open or focus the VavaDaily store tab after sign-in completes. The extension checks tab URLs only for the sign-in return and the VavaDaily destination. It does not build a browsing history and does not read page content on unrelated tabs.

Se o manifesto usa activeTab:
EN:
Required to act on the current tab during the sign-in flow initiated by the user, so the extension can detect the return and open the VavaDaily store. Access is limited to the active tab in the user initiated flow.

Nota para o Firefox: prefira activeTab se o fluxo funcionar com ele. O Firefox trata permissoes de host em MV3 com mais controle da pessoa usuaria, entao pedir o minimo possivel ajuda na instalacao e na revisao.

### permissions - storage - estado do popup, sem token

EN:
Required only to store small popup UI state, such as the last connection status shown to the user. The access token is never stored in browser storage. The token is held in memory only during the sign-in request and is discarded after the request completes.

### Codigo e dados - respostas curtas

Remote code:
EN: The extension does not load or execute remote code. All code is included in the submitted package. It only sends an HTTPS request to the VavaDaily server API.

Data collection:
EN: The extension handles an access token in memory only to complete sign-in. It does not collect analytics, browsing history, or personal data for advertising. On the server, tokens are encrypted with AES-256-GCM and the session can be deleted by signing out.

## 7. Notas sobre MV3 no Firefox e o que muda no pacote

Leia antes de gerar o zip. O objetivo e enviar um pacote que o Firefox aceite e assine sem retrabalho.

- Manifesto MV3 no Firefox: o Firefox aceita MV3, mas com diferencas em relacao ao Chromium. Use manifest_version 3 e teste no Firefox atual antes do envio. Nao assuma que todo campo do Chrome funciona igual.
- ID da extensao: inclua browser_specific_settings com um id estavel para o Gecko, por exemplo no formato nome@exemplo. Use um ID seu e permanente, porque ele identifica a extensao no AMO e nas atualizacoes. Nao troque o ID depois de publicar.
- Background: no Chromium MV3 o background costuma ser um service worker. No Firefox, o modelo historico de MV3 usa pagina de evento com scripts de background. Prepare o manifesto do Firefox para declarar o background do jeito suportado pela versao alvo e teste o fluxo completo, porque o ciclo de vida do background muda o momento em que o codigo acorda para detectar o retorno do login.
- API namespace: o Firefox oferece o namespace browser com promessas e tambem aceita grande parte do namespace chrome. Se o codigo usa chrome com callbacks, teste cada chamada no Firefox. Se precisar adaptar, mantenha uma camada pequena de compatibilidade e documente nas notas ao revisor.
- Permissoes de host: no Firefox MV3, permissoes de host podem exigir confirmacao da pessoa usuaria e podem ser concedidas ou retiradas nas configuracoes da extensao. Por isso, o popup deve explicar em linguagem simples quando uma permissao de host ainda nao foi concedida e orientar a pessoa a ativar o acesso para playvalorant.com, auth.riotgames.com e vavadaily.vercel.app. Teste o fluxo com a permissao negada e com a permissao concedida.
- Cookies e sessao: confirme no Firefox que o cookie de sessao do VavaDaily e gravado e enviado nas visitas seguintes. Teste tambem o sair da conta, que deve apagar a sessao no servidor e parar de abrir a loja logada.
- Assinatura e formato: extensoes para o Firefox precisam ser assinadas pela Mozilla para instalacao normal. No AMO, voce envia o zip do codigo da extensao e a Mozilla gera a versao assinada em formato xpi para distribuicao. Para teste local antes da assinatura, use a instalacao temporaria descrita no guia manual.
- Codigo fonte para revisao: se o pacote tiver codigo minificado, empacotado ou gerado por build, o AMO pode pedir o codigo fonte e as instrucoes de build para reproduzir o pacote. Guarde o repositorio limpo, com instrucoes de build simples, e envie o fonte quando o formulario pedir. Evite minificacao desnecessaria nesta extensao pequena, para simplificar a revisao.
- Sem codigo remoto: o Firefox nao aceita extensao que baixa e executa codigo remoto fora do pacote. O pacote do VavaDaily nao faz isso. Mantenha essa regra em atualizacoes futuras.
- Versao e compatibilidade: declare a versao minima do Firefox compativel com os recursos usados e teste nessa versao. A cada atualizacao, aumente a versao no manifesto e envie um novo pacote no mesmo item do AMO.
- Capturas e ficha: use capturas tiradas no Firefox, mostrando o popup e a loja aberta apos o login, sem senha e sem token visivel. O AMO aceita descricoes por idioma. Envie PT-BR e EN com os textos deste arquivo.

Checklist do pacote do Firefox:
- Manifesto MV3 adaptado e testado no Firefox, com ID estavel no browser_specific_settings.
- Background declarado no formato suportado pelo Firefox e fluxo de login testado de ponta a ponta.
- Permissoes minimas, com popup que orienta quando uma permissao de host falta.
- Zip com arquivos na raiz, sem arquivos de desenvolvimento.
- Codigo fonte e instrucoes de build prontos, caso o AMO peca.
- Politica de privacidade publica, usando o arquivo privacidade-extensao.html.

## 8. Passo a passo do clique final para o Davi

Importante: este pacote so prepara tudo. Nao publique nada a partir daqui sem a sua decisao. Quando voce decidir publicar no Firefox, o caminho e este:

1. Conta no AMO: acesse o Firefox Add-ons Developer Hub com a sua conta Firefox e conclua o cadastro de desenvolvedor. Publicar no AMO e gratuito.
2. Enviar nova extensao: escolha enviar uma nova extensao para listagem no AMO e faca upload do zip adaptado para o Firefox, gerado conforme a secao 7.
3. Validacao: o AMO valida o pacote automaticamente. Corrija qualquer erro de manifesto, permissao ou compatibilidade apontado e reenvie o zip corrigido.
4. Ficha: cole o nome, o resumo curto, a descricao longa, a categoria e as tags. Envie icone e capturas tiradas no Firefox. Informe a URL publica da politica de privacidade.
5. Notas ao revisor: cole o single purpose statement, o fluxo de teste e as justificativas de permissao da secao 6. Se o codigo for empacotado ou minificado, envie o codigo fonte e as instrucoes de build quando o formulario pedir.
6. Revisao e assinatura: apos o envio, a extensao passa por revisao e assinatura da Mozilla. Responda a qualquer pedido de ajuste com os textos deste arquivo e envie uma versao corrigida, aumentando a versao no manifesto.
7. Depois de aprovado: confira a pagina publica no AMO, instale a versao assinada em um perfil limpo do Firefox, teste o login completo e atualize o site do VavaDaily com o link oficial do Firefox Add-ons.

Alternativa de distribuicao: o AMO tambem permite assinatura para distribuicao propria, fora da listagem publica. Para o VavaDaily, a recomendacao e a listagem publica no AMO, porque a pessoa encontra, instala e atualiza pelo canal oficial do Firefox.
