// VavaDaily: marca presenca no site pra ele mostrar o login de
// 1 clique. So roda em vavadaily.vercel.app e so escreve um
// atributo no <html> + um evento no documento. Nada e lido da
// pagina e nada sai daqui.
(() => {
  const version = chrome.runtime.getManifest().version;
  const mark = () => {
    document.documentElement.dataset.vavadailyExtension = version;
    document.dispatchEvent(
      new CustomEvent('vavadaily-extension', { detail: { version } }),
    );
  };
  mark();
  // O site pode terminar de carregar depois deste script; repetir
  // a marca uma vez no DOMContentLoaded garante a deteccao.
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mark, { once: true });
  }
})();
