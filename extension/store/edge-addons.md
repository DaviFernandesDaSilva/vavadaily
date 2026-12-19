# Microsoft Edge Add-ons - Pacote de publicacao do VavaDaily

Status: preparado para publicacao. Nada foi publicado e nenhuma conta foi criada. O clique final e do Davi.

Site relacionado: https://vavadaily.vercel.app
Politica de privacidade da extensao: use o arquivo `privacidade-extensao.html` hospedado em uma URL publica do VavaDaily, por exemplo https://vavadaily.vercel.app/privacidade-extensao.html

Resumo: o Edge usa o mesmo pacote Chromium MV3 do Chrome, com a mesma ficha em PT-BR e EN. A diferenca principal e o processo: o cadastro no Microsoft Partner Center e gratuito, sem a taxa unica de US$ 5 da Chrome Web Store, e a certificacao costuma ser mais direta para extensoes simples. Em compensacao, o Edge pode pedir ajustes proprios de ficha, como descricao por idioma e testes de compatibilidade no Edge.

## 1. Nome da extensao

Sugestao principal:
VavaDaily - Login rapido para sua loja do VALORANT

Alternativas:
1. VavaDaily Login Helper
2. VavaDaily - Veja sua loja diaria

Use o mesmo nome do Chrome para a pessoa reconhecer a extensao nas duas lojas. Evite termos que sugiram produto oficial da Riot no nome.

## 2. Descricao curta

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

## 4. Categoria sugerida

Categoria principal: Productivity
Categoria alternativa: Shopping

Motivo: igual ao Chrome. A extensao simplifica um login e abre a loja logada. Ela nao vende nada e nao finaliza compra, entao Productivity descreve melhor o proposito unico. Se o formulario do Edge oferecer uma categoria mais especifica para ferramentas de navegador, escolha a mais proxima de Productivity e mantenha a descricao focada no login.

## 5. Single purpose statement

EN, pronto para colar:
This extension has a single purpose: to complete the VavaDaily sign-in flow. After the user signs in on the official Riot Games page, the extension detects the return page on playvalorant.com, sends the access token in memory to the VavaDaily server at vavadaily.vercel.app, sets the VavaDaily session cookie, and opens the user daily store already signed in. It does not modify pages, collect analytics, or operate on unrelated sites.

PT-BR, para referencia:
Esta extensao tem um unico proposito: concluir o fluxo de login do VavaDaily. Depois que a pessoa faz login na pagina oficial da Riot Games, a extensao detecta a pagina de retorno em playvalorant.com, envia o token de acesso em memoria para o servidor do VavaDaily em vavadaily.vercel.app, grava o cookie de sessao do VavaDaily e abre a loja diaria ja logada. Ela nao altera paginas, nao coleta analytics e nao atua em sites sem relacao com o login.

## 6. Justificativa de cada permissao

O Partner Center pode pedir justificativa para permissoes e para o uso de dados. Use os textos abaixo, em ingles, nos campos correspondentes. Mantenha as respostas curtas e ligadas ao proposito unico.

### host_permissions - https://playvalorant.com/*

EN:
Required to detect the Riot sign-in return page. After the user signs in on the official Riot page, the browser returns to a playvalorant.com URL that contains the access token in the fragment. The extension reads that return URL once, in memory, to complete the VavaDaily sign-in. It does not modify page content on playvalorant.com.

### host_permissions - https://auth.riotgames.com/*

EN:
Required to observe the sign-in flow state and confirm that the user is in the official Riot authentication flow started from VavaDaily. The extension does not read the password field, does not capture credentials, and does not modify the authentication pages. Access is limited to detecting navigation related to the sign-in return.

### host_permissions - https://vavadaily.vercel.app/*

EN:
Required to communicate with the VavaDaily server, which is the same service the user is signing in to. The extension sends the access token to POST /api/login on vavadaily.vercel.app over HTTPS, receives the session response, and opens the store page. No data is sent to any other server.

### permissions - cookies

EN:
Required to set the VavaDaily session cookie returned by the server after a successful sign-in, so the store opens already signed in. The extension only sets the VavaDaily session cookie for vavadaily.vercel.app. It does not read or export cookies from Riot domains for tracking or any unrelated purpose.

### permissions - tabs ou activeTab

Use apenas a opcao que estiver no manifesto final.

Se o manifesto usa tabs:
EN:
Required to detect navigation to the sign-in return page and to open or focus the VavaDaily store tab after sign-in completes. The extension checks tab URLs only for the sign-in return and the VavaDaily destination. It does not build a browsing history and does not read page content on unrelated tabs.

Se o manifesto usa activeTab:
EN:
Required to act on the current tab during the sign-in flow initiated by the user, so the extension can detect the return and open the VavaDaily store. Access is limited to the active tab in the user initiated flow.

### permissions - storage

EN:
Required only to store small popup UI state, such as the last connection status shown to the user. The access token is never stored in browser storage. The token is held in memory only during the sign-in request and is discarded after the request completes.

### Codigo remoto e dados - respostas curtas

Remote code:
EN: The extension does not load or execute remote code. All code is included in the submitted package. It only sends an HTTPS request to the VavaDaily server API.

Data use:
EN: The extension handles an access token in memory only to complete sign-in. It does not collect analytics, browsing history, or personal data for advertising. On the server, tokens are encrypted with AES-256-GCM and the session can be deleted by signing out.

## 7. Diferencas do processo no Edge

- Cadastro gratuito: o Microsoft Partner Center nao cobra a taxa unica de US$ 5 da Chrome Web Store. Voce cria a conta de desenvolvedor com uma conta Microsoft, sem pagamento de ativacao para publicar extensao gratuita.
- Mesmo zip Chromium: em geral, o mesmo zip MV3 enviado ao Chrome serve para o Edge. Teste o zip no Edge antes de enviar, porque pequenas diferencas de API ou de texto de permissao podem aparecer so no Edge.
- Ficha por idioma: o Partner Center pede nome, descricao e capturas por idioma. Prepare PT-BR e EN com os textos deste arquivo e capturas tiradas no Edge, se possivel.
- Certificacao: apos o envio, a extensao passa por validacao automatica e certificacao. Se algo falhar, o painel mostra o motivo e voce corrige o zip ou a ficha e reenvia, aumentando a versao quando mudar o pacote.
- Importacao do Chrome: o Partner Center pode oferecer importar dados de uma extensao ja publicada na Chrome Web Store. Se voce publicar primeiro no Chrome, avalie essa opcao para reaproveitar a ficha, mas confira nome, descricao e privacidade depois da importacao. Se publicar primeiro no Edge, preencha tudo manualmente com este arquivo.
- Atualizacoes: novas versoes seguem o mesmo item no Partner Center. Aumente a versao no manifesto, gere um novo zip e envie como atualizacao do mesmo produto.

## 8. Passo a passo do clique final para o Davi

Importante: este pacote so prepara tudo. Nao publique nada a partir daqui sem a sua decisao. Quando voce decidir publicar no Edge, o caminho e este:

1. Conta no Partner Center: acesse o Microsoft Partner Center com a sua conta Microsoft e conclua o cadastro de desenvolvedor para extensoes do Edge. O cadastro para este fim e gratuito.
2. Novo produto: crie um novo produto de extensao do Microsoft Edge e faca upload do zip MV3 testado no Edge.
3. Ficha: cole o nome, a descricao curta, a descricao longa, a categoria Productivity e os idiomas PT-BR e EN. Envie icone e capturas de tela sem senha e sem token visivel.
4. Privacidade e permissoes: informe a URL publica da politica de privacidade, cole o single purpose statement e as justificativas da secao 6.
5. Enviar para certificacao: revise o rascunho, confirme os dados e envie. Acompanhe o status no painel e corrija qualquer apontamento com os textos deste arquivo.
6. Depois de aprovado: confira a pagina publica no Edge Add-ons, instale a partir da loja em um perfil limpo do Edge, teste o login completo e atualize o site do VavaDaily com o link oficial do Edge.

Checklist rapido antes do upload:
- Zip MV3 testado no Edge, com a loja abrindo logada apos o login.
- Politica de privacidade publica e acessivel sem login.
- Manifesto sem permissao sobrando.
- Capturas reais do popup e do fluxo, sem dados sensiveis.
