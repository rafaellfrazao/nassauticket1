const BASE = '/api';

export async function api(caminho, { metodo = 'GET', corpo, token } = {}) {
  let res;
  try {
    res = await fetch(BASE + caminho, {
      method: metodo,
      headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
      body: corpo ? JSON.stringify(corpo) : undefined,
    });
  } catch {
    throw new Error('Servidor indisponível. Tente novamente em instantes.');
  }
  const dados = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (!dados.erro && res.status >= 500) {
      throw new Error('Backend não está respondendo. Verifique se ele está rodando (cd backend && npm run dev).');
    }
    throw new Error(dados.erro || `Erro ${res.status}`);
  }
  return dados;
}
