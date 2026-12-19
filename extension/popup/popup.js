const statusEl = document.getElementById('status');
const errorEl = document.getElementById('error');
const versionEl = document.getElementById('version');

function send(type) {
  return chrome.runtime.sendMessage({ type }).catch(() => null);
}

async function refresh() {
  const st = await send('get-status');
  if (!st) {
    statusEl.textContent = 'Nao consegui falar com o VavaDaily agora.';
    return;
  }
  versionEl.textContent = `Extensao v${st.version} - ferramenta nao oficial, sem afiliacao com a Riot Games.`;
  if (st.loggedIn) {
    statusEl.textContent = 'Tu ja estas logado. A loja abre direto.';
    statusEl.classList.add('ok');
  } else {
    statusEl.textContent = 'Tu ainda nao entraste hoje. Toca em Entrar com a Riot.';
    statusEl.classList.remove('ok');
  }
  if (st.lastError) {
    errorEl.textContent = `Ultimo login nao rolou: ${st.lastError}`;
    errorEl.hidden = false;
  } else {
    errorEl.hidden = true;
  }
}

document.getElementById('store-btn').addEventListener('click', async () => {
  await send('open-store');
  window.close();
});

document.getElementById('login-btn').addEventListener('click', async () => {
  await send('open-login');
  window.close();
});

refresh();
