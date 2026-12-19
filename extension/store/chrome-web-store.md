# Chrome Web Store - Pacote de publicacao do VavaDaily

Status: preparado para publicacao. Nada foi publicado e nenhuma conta foi criada. O clique final e do Davi.

Site relacionado: https://vavadaily.vercel.app
Politica de privacidade da extensao: use o arquivo `privacidade-extensao.html` hospedado em uma URL publica do VavaDaily, por exemplo https://vavadaily.vercel.app/privacidade-extensao.html

## 1. Nome da extensao

Sugestao principal:
VavaDaily - Login rapido para sua loja do VALORANT

Alternativas:
1. VavaDaily Login Helper
2. VavaDaily - Veja sua loja diaria

Recomendacao: usar a sugestao principal. Ela diz o nome do servico e o beneficio em uma linha, sem prometer nada que a extensao nao faz. Evite usar "VALORANT" sozinho no nome ou termos como "oficial", "Riot" ou "aprovado", para nao gerar confusao de marca na revisao.

## 2. Descricao curta

Limite da loja: 132 caracteres.

PT-BR (85 caracteres):
Entre no VavaDaily com um clique e veja sua loja diaria do VALORANT sem copiar links.

EN (90 caracteres):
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
Categoria alternativa, se preferir foco em loja: Shopping

Motivo: a funcao da extensao e simplificar um login e abrir uma pagina ja logada. Isso combina mais com Productivity do que com compras, porque a extensao nao vende nada, nao compara preco e nao finaliza compra. Se a revisao questionar, Shopping tambem e defensavel porque o destino e a loja diaria, mas a recomendacao e comecar com Productivity.

Idiomas para preencher: Portugues (Brasil) como principal e English como traducao. A descricao curta e a longa acima ja estao prontas nos dois idiomas.

## 5. Single purpose statement

Texto em ingles, pronto para o campo de proposito unico da revisao:

This extension has a single purpose: to complete the VavaDaily sign-in flow. After the user signs in on the official Riot Games page, the extension detects the return page on playvalorant.com, sends the access token in memory to the VavaDaily server at vavadaily.vercel.app, sets the VavaDaily session cookie, and opens the user daily store already signed in. It does not modify pages, collect analytics, or operate on unrelated sites.

Versao em PT-BR, para referencia interna:

Esta extensao tem um unico proposito: concluir o fluxo de login do VavaDaily. Depois que a pessoa faz login na pagina oficial da Riot Games, a extensao detecta a pagina de retorno em playvalorant.com, envia o token de acesso em memoria para o servidor do VavaDaily em vavadaily.vercel.app, grava o cookie de sessao do VavaDaily e abre a loja diaria ja logada. Ela nao altera paginas, nao coleta analytics e nao atua em sites sem relacao com o login.

## 6. Justificativa de cada permissao

Cole cada texto no campo correspondente do formulario de revisao. Os textos abaixo estao em ingles porque a revisao costuma ser feita em ingles. A versao em PT-BR fica logo abaixo de cada um, para voce conferir o sentido antes de colar.

### host_permissions - https://playvalorant.com/*

EN:
Required to detect the Riot sign-in return page. After the user signs in on the official Riot page, the browser returns to a playvalorant.com URL that contains the access token in the fragment. The extension reads that return URL once, in memory, to complete the VavaDaily sign-in. It does not modify page content on playvalorant.com.

PT-BR:
Necessaria para detectar a pagina de retorno do login da Riot. Depois do login na pagina oficial da Riot, o navegador volta para uma URL em playvalorant.com que traz o token de acesso no fragmento. A extensao le essa URL de retorno uma vez, em memoria, para concluir o login no VavaDaily. Ela nao altera o conteudo das paginas em playvalorant.com.

### host_permissions - https://auth.riotgames.com/*

EN:
Required to observe the sign-in flow state and confirm that the user is in the official Riot authentication flow started from VavaDaily. The extension does not read the password field, does not capture credentials, and does not modify the authentication pages. Access is limited to detecting navigation related to the sign-in return.

PT-BR:
Necessaria para acompanhar o estado do fluxo de login e confirmar que a pessoa esta no fluxo oficial de autenticacao da Riot iniciado a partir do VavaDaily. A extensao nao le o campo de senha, nao captura credenciais e nao altera as paginas de autenticacao. O acesso se limita a detectar a navegacao ligada ao retorno do login.

### host_permissions - https://vavadaily.vercel.app/*

EN:
Required to communicate with the VavaDaily server, which is the same service the user is signing in to. The extension sends the access token to POST /api/login on vavadaily.vercel.app over HTTPS, receives the session response, and opens the store page. No data is sent to any other server.

PT-BR:
Necessaria para falar com o servidor do VavaDaily, que e o mesmo servico onde a pessoa esta entrando. A extensao envia o token de acesso para POST /api/login em vavadaily.vercel.app por HTTPS, recebe a resposta de sessao e abre a pagina da loja. Nenhum dado e enviado para outro servidor.

### permissions - cookies

EN:
Required to set the VavaDaily session cookie returned by the server after a successful sign-in, so the store opens already signed in. The extension only sets the VavaDaily session cookie for vavadaily.vercel.app. It does not read or export cookies from Riot domains for tracking or any unrelated purpose.

PT-BR:
Necessaria para gravar o cookie de sessao do VavaDaily devolvido pelo servidor apos um login com sucesso, para a loja abrir ja logada. A extensao so grava o cookie de sessao do VavaDaily para vavadaily.vercel.app. Ela nao le nem exporta cookies de dominios da Riot para rastreamento ou qualquer fim sem relacao com o login.

### permissions - tabs ou activeTab

Use apenas a opcao que estiver no manifesto final. Nao declare as duas sem necessidade.

Se o manifesto usa tabs:
EN:
Required to detect navigation to the sign-in return page and to open or focus the VavaDaily store tab after sign-in completes. The extension checks tab URLs only for the sign-in return and the VavaDaily destination. It does not build a browsing history and does not read page content on unrelated tabs.

PT-BR:
Necessaria para detectar a navegacao ate a pagina de retorno do login e para abrir ou focar a aba da loja do VavaDaily depois que o login termina. A extensao verifica URLs de abas apenas para o retorno do login e para o destino no VavaDaily. Ela nao monta historico de navegacao e nao le conteudo de paginas em abas sem relacao.

Se o manifesto usa activeTab:
EN:
Required to act on the current tab during the sign-in flow initiated by the user, so the extension can detect the return and open the VavaDaily store. Access is limited to the active tab in the user initiated flow.

PT-BR:
Necessaria para atuar na aba atual durante o fluxo de login iniciado pela pessoa, para a extensao detectar o retorno e abrir a loja do VavaDaily. O acesso se limita a aba ativa no fluxo iniciado pela pessoa.

Recomendacao: prefira activeTab se o fluxo funcionar com ele, porque pede menos acesso. Se o fluxo precisa observar a navegacao antes de qualquer clique na extensao, mantenha tabs e use a justificativa de tabs acima.

### permissions - storage

EN:
Required only to store small popup UI state, such as the last connection status shown to the user. The access token is never stored in chrome.storage or any other browser storage. The token is held in memory only during the sign-in request and is discarded after the request completes.

PT-BR:
Necessaria apenas para guardar um estado pequeno da interface do popup, como o ultimo estado de conexao mostrado para a pessoa. O token de acesso nunca e guardado em chrome.storage nem em outro armazenamento do navegador. O token fica so em memoria durante a requisicao de login e e descartado depois que a requisicao termina.

### remote code e coleta de dados - respostas curtas

Remote code:
EN: The extension does not load or execute remote code. All code is included in the submitted package. It only sends an HTTPS request to the VavaDaily server API.
PT-BR: A extensao nao carrega nem executa codigo remoto. Todo o codigo vai no pacote enviado. Ela so faz uma requisicao HTTPS para a API do servidor do VavaDaily.

Data collection:
EN: The extension handles an access token in memory only to complete sign-in. It does not collect analytics, browsing history, or personal data for advertising. On the server, tokens are encrypted with AES-256-GCM and the session can be deleted by signing out.
PT-BR: A extensao manipula um token de acesso apenas em memoria para concluir o login. Ela nao coleta analytics, historico de navegacao nem dados pessoais para publicidade. No servidor, os tokens ficam cifrados com AES-256-GCM e a sessao pode ser apagada ao sair da conta.

## 7. Checklist do pacote antes do upload

- Manifesto MV3 valido, com name, version, description curta e icons nos tamanhos pedidos pela loja.
- Zip com o conteudo da extensao na raiz do arquivo, sem pasta extra por fora e sem arquivos de desenvolvimento.
- Icone 128x128 para a loja, mais capturas de tela do popup e do fluxo de login. Use capturas reais, sem senha visivel e sem token visivel.
- URL publica da politica de privacidade funcionando, usando o arquivo privacidade-extensao.html.
- Teste local do zip: instalar como extensao sem compactacao, entrar com uma conta de teste, confirmar que a loja abre logada e que sair da conta apaga a sessao.
- Conferir que o manifesto nao pede permissao que nao seja usada. Permissao sobrando e motivo comum de atraso na revisao.

## 8. Passo a passo do clique final para o Davi

Importante: este pacote so prepara tudo. Nao publique nada a partir daqui sem a sua decisao. Quando voce decidir publicar, o caminho e este:

1. Conta de desenvolvedor: acesse o Chrome Web Store Developer Dashboard com a sua conta Google e conclua o cadastro de desenvolvedor. A loja cobra uma taxa unica de US$ 5 para ativar a conta de desenvolvedor. E um pagamento unico da conta, nao por extensao. Guarde o recibo.
2. Novo item: no painel, clique para adicionar um novo item e faca upload do zip da extensao.
3. Ficha da loja: cole o nome, a descricao curta, a descricao longa, a categoria Productivity e os idiomas PT-BR e EN deste arquivo. Envie o icone e as capturas de tela.
4. Privacidade: informe a URL publica da politica de privacidade, cole o single purpose statement e cole a justificativa de cada permissao da secao 6. Responda que nao ha codigo remoto e que nao ha coleta para publicidade, usando os textos curtos da secao 6.
5. Revisao interna: salve como rascunho, revise a pre-visualizacao da ficha e teste a instalacao a partir do rascunho se a loja oferecer essa opcao.
6. Enviar para revisao: quando estiver tudo conferido, clique em enviar para revisao e confirme a publicacao apos a aprovacao, ou escolha publicacao manual se quiser aprovar o momento exato de ir ao ar.
7. Revisao da loja: a equipe da Chrome Web Store analisa o pacote, as permissoes e a ficha. O prazo varia conforme a fila e a complexidade das permissoes. Se pedirem ajuste, responda com as justificativas da secao 6 e envie uma versao corrigida do zip, aumentando o numero de versao no manifesto.
8. Depois de aprovado: confira a pagina publica da extensao, instale a partir da loja em um perfil limpo, teste o login completo e atualize o site do VavaDaily com o link oficial da loja. Para atualizacoes futuras, aumente a versao, gere um novo zip e repita o upload no mesmo item.

Dicas para nao travar na revisao:
- Nao use "oficial", "Riot" no nome como se fosse produto da Riot e nao prometa seguranca absoluta na ficha.
- Mantenha a politica de privacidade acessivel sem login.
- Se a revisao questionar cookies ou tabs, responda com o texto exato da secao 6 e ofereca um video curto do fluxo, sem mostrar senha nem token.
