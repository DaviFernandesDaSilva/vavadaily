// VavaDaily: captura o retorno do login da Riot.
//
// Roda em playvalorant.com e auth.riotgames.com. Quando a Riot
// devolve o navegador com access_token no fragmento da URL, manda
// o link pro service worker e limpa o fragmento da barra de
// endereco. Nao le senha, nao le formulario, nao guarda nada:
// o token so passa em memoria ate o service worker.
(() => {
  let sentFor = '';

  function check() {
    const hash = location.hash || '';
    if (!hash.includes('access_token=')) return;
    const params = new URLSearchParams(hash.slice(1));
    const token = params.get('access_token');
    if (!token || token === sentFor) return;
    sentFor = token;

    const link = location.href;
    // Tira o token da barra de endereco e do historico o quanto antes.
    try {
      history.replaceState(null, '', location.pathname + location.search);
    } catch {
      // Sem replaceState, segue assim mesmo: o login importa mais.
    }

    chrome.runtime.sendMessage({ type: 'riot-token', link }, () => {
      // Se o service worker nao responder, nao ha o que fazer aqui:
      // a pessoa ainda pode entrar pelo fluxo normal do site.
      void chrome.runtime.lastError;
    });
  }

  check();
  addEventListener('hashchange', check);
  // A pagina da Riot pode trocar o fragmento sem disparar hashchange
  // em alguns fluxos; uma checagem curta cobre isso sem custo real.
  let tries = 0;
  const timer = setInterval(() => {
    tries += 1;
    check();
    if (sentFor || tries >= 20) clearInterval(timer);
  }, 500);
})();
