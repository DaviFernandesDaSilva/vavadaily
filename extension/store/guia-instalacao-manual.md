# Guia de instalacao manual da extensao do VavaDaily

Este guia serve para instalar a extensao hoje, a partir do arquivo zip, antes da publicacao nas lojas ou para teste. Sao 3 passos principais: baixar e extrair o zip, carregar a extensao no navegador e testar o login no VavaDaily.

Site: https://vavadaily.vercel.app

Antes de comecar, dois avisos honestos:

- No Chrome e no Edge, instalar por fora da loja usa o modo desenvolvedor. O navegador mostra avisos sobre extensoes em modo desenvolvedor e pode lembrar voce disso ao abrir o navegador. Isso e comportamento normal do navegador para instalacao manual. Instale apenas o zip oficial que voce recebeu do VavaDaily.
- Instalacao manual nao atualiza sozinha. Quando sair uma versao nova, voce precisa baixar o zip novo e repetir este guia. Depois que a extensao estiver nas lojas oficiais, prefira instalar pela loja, porque a loja atualiza a extensao automaticamente.

A extensao nao le a sua senha. O login sempre acontece na pagina oficial da Riot Games. Se alguma pagina fora da Riot pedir a sua senha da Riot, feche a pagina e avise o VavaDaily.

## Passo 1 - Baixar o zip e extrair para uma pasta fixa

O que fazer:
1. Baixe o arquivo zip da extensao do VavaDaily enviado para voce.
2. Crie uma pasta fixa no seu computador, por exemplo Documentos, depois uma pasta chamada VavaDaily-Extensao.
3. Extraia todo o conteudo do zip para dentro dessa pasta. No Windows, clique com o botao direito no zip e escolha extrair tudo. No macOS, de dois cliques no zip. No Linux, use o gerenciador de arquivos para extrair.
4. Confira o conteudo da pasta extraida. Voce deve ver um arquivo chamado manifest.json logo dentro da pasta, junto de arquivos de codigo e de icones. Se voce ver outra pasta dentro da pasta e o manifest.json estiver dentro dela, e essa pasta interna que voce vai selecionar no Passo 2.
5. Nao apague nem mova essa pasta depois de instalar. No Chrome e no Edge, a extensao carregada sem compactacao continua lendo os arquivos dessa pasta. Se voce mover a pasta, o navegador pode desativar a extensao.

O que voce ve neste passo:
- Um arquivo zip na pasta de downloads.
- Depois da extracao, uma pasta comum com o arquivo manifest.json visivel e alguns arquivos ao lado dele.
- Nenhuma janela de instalacao ainda. A instalacao de verdade acontece no Passo 2, dentro do navegador.

## Passo 2 - Carregar a extensao no navegador

Escolha o bloco do seu navegador.

### Chrome e Microsoft Edge

O que fazer:
1. Abra o Chrome ou o Edge.
2. Na barra de enderecos, digite chrome://extensions no Chrome, ou edge://extensions no Edge, e aperte Enter.
3. Ative o modo desenvolvedor. No Chrome, o interruptor fica no canto superior direito da pagina de extensoes. No Edge, o modo desenvolvedor fica no menu lateral ou na parte inferior da pagina de extensoes, conforme a versao.
4. Clique no botao para carregar sem compactacao. No Chrome, o texto costuma ser "Carregar sem compactacao". No Edge, o texto costuma ser "Carregar descompactado" ou equivalente.
5. Na janela de selecao de pasta, escolha a pasta extraida no Passo 1, aquela que contem o manifest.json, e confirme.
6. Fixe o icone na barra do navegador, se quiser: clique no icone de quebra-cabeca da barra de ferramentas e fixe o VavaDaily para o icone ficar sempre visivel.

O que voce ve neste passo:
- A pagina de extensoes do navegador, com a lista de extensoes instaladas.
- Ao ativar o modo desenvolvedor, aparecem botoes extras no topo da pagina, incluindo o botao para carregar sem compactacao.
- Depois de selecionar a pasta, aparece um cartao novo na lista com o nome do VavaDaily, a versao da extensao e botoes como detalhes e remover.
- O icone do VavaDaily passa a aparecer na barra de ferramentas ou dentro do menu de extensoes do quebra-cabeca.
- Se aparecer um aviso de erro em vermelho no cartao, leia a mensagem. O erro mais comum e selecionar a pasta errada. Nesse caso, remova o cartao, confira onde esta o manifest.json e repita a selecao apontando para a pasta certa.

Aviso do navegador neste modo:
O Chrome e o Edge podem mostrar um aviso de que extensoes em modo desenvolvedor podem ser arriscadas e podem pedir confirmacao para manter a extensao ativa. Esse aviso aparece para qualquer extensao instalada assim, fora da loja. Confira se o zip veio do VavaDaily antes de confirmar. Se o aviso voltar ao abrir o navegador, voce pode manter a extensao ativa pela opcao de manter, ou remover a extensao e aguardar a versao da loja oficial.

### Firefox

O que fazer:
1. Abra o Firefox.
2. Na barra de enderecos, digite about:debugging e aperte Enter.
3. No menu lateral, clique em "Este Firefox".
4. Clique no botao "Carregar extensao temporaria".
5. Na janela de selecao, abra a pasta extraida no Passo 1 e selecione o arquivo manifest.json, ou o arquivo zip da extensao, conforme o que a janela aceitar. A forma mais confiavel e selecionar o manifest.json dentro da pasta extraida.
6. Confira se a extensao aparece na lista de extensoes temporarias e se o icone aparece na barra de ferramentas.

O que voce ve neste passo:
- A pagina de depuracao do Firefox, com um menu lateral e a lista de extensoes temporarias.
- Depois de selecionar o arquivo, aparece um cartao do VavaDaily na lista, com opcoes como inspecionar e remover.
- O icone do VavaDaily aparece na barra de ferramentas do Firefox.

Aviso importante do Firefox:
A instalacao por about:debugging e temporaria. Ela vale enquanto o Firefox estiver aberto. Ao fechar o Firefox, a extensao temporaria some e voce precisa repetir o Passo 2 na proxima vez. Isso e uma regra do Firefox para extensoes nao assinadas em teste. A instalacao permanente no Firefox acontece pela versao assinada publicada no Firefox Add-ons. Se o Firefox pedir permissao de acesso aos sites do login, conceda apenas para os sites do fluxo: playvalorant.com, auth.riotgames.com e vavadaily.vercel.app.

## Passo 3 - Testar o login e ver a loja

O que fazer:
1. Abra https://vavadaily.vercel.app.
2. Clique para entrar com a Riot.
3. Faca login na pagina oficial da Riot Games, com o seu usuario e a sua senha digitados apenas nessa pagina oficial. Se a sua conta usa verificacao em duas etapas, conclua essa etapa normalmente.
4. Aguarde o retorno automatico. A extensao detecta a pagina de retorno, avisa o servidor do VavaDaily e abre a sua loja ja logada.
5. Clique no icone da extensao na barra do navegador e confira o popup. Ele deve mostrar o estado de conectado ou de sessao ativa, conforme o texto da versao instalada.
6. Teste sair da conta no VavaDaily e entrar de novo, para confirmar que o fluxo completo funciona nos dois sentidos.

O que voce ve neste passo:
- A pagina do VavaDaily com o botao de entrar.
- Em seguida, a pagina oficial de login da Riot Games, com o visual da Riot. Confira o endereco auth.riotgames.com na barra do navegador antes de digitar a senha.
- Depois do login, uma pagina de retorno breve e, logo depois, a sua loja diaria aberta no VavaDaily, ja logada, sem pedir para colar link.
- No popup da extensao, uma mensagem curta de estado, sem campo de senha e sem token visivel.

Se a loja nao abrir logada:
- Confira se a extensao esta ativa na pagina de extensoes e se o icone nao esta desativado.
- No Firefox, confira se a extensao temporaria ainda esta carregada e se as permissoes dos sites do login foram concedidas.
- Recarregue o VavaDaily e tente entrar de novo.
- Se o problema continuar, anote o navegador, a versao da extensao e a mensagem mostrada no popup, sem copiar token nem senha, e envie para o contato do VavaDaily.

## Como atualizar na instalacao manual

1. Baixe o zip novo da extensao.
2. Extraia o zip novo para uma pasta nova, ou substitua o conteudo da pasta atual mantendo o mesmo caminho.
3. No Chrome ou no Edge, abra a pagina de extensoes e clique em atualizar no cartao do VavaDaily, ou remova a extensao e carregue a pasta nova pelo Passo 2.
4. No Firefox temporario, remova a extensao temporaria antiga em about:debugging e carregue a nova pelo Passo 2.
5. Repita o Passo 3 para confirmar que o login continua funcionando.

Lembrete: a instalacao manual nao avisa sozinha sobre versao nova. Quando a extensao estiver publicada nas lojas oficiais, desinstale a versao manual e instale pela loja para receber atualizacoes automaticas.

## Como remover

1. Saia da conta no VavaDaily. Sair da conta apaga a sessao no servidor.
2. No Chrome, abra chrome://extensions, encontre o VavaDaily e escolha remover. No Edge, abra edge://extensions e faca o mesmo. No Firefox, abra o gerenciador de extensoes ou a pagina about:debugging e remova o VavaDaily.
3. Se quiser, apague a pasta extraida no Passo 1 e o zip baixado.

Aviso final: o VavaDaily e uma ferramenta nao oficial e nao tem afiliacao com a Riot Games. Use apenas com a sua propria conta e nunca compartilhe a sua senha.
