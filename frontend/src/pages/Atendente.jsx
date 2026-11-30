import { useEffect, useState } from 'react';
import { api } from '../services/api.js';
import Aviso from '../components/Aviso.jsx';

export default function Atendente({ sessao, onLogin, onSair }) {
  const [form, setForm] = useState({ usuario: '', senha: '' });
  const [guiche, setGuiche] = useState(1);
  const [atual, setAtual] = useState(null);
  const [fila, setFila] = useState({ SP: 0, SG: 0, SE: 0 });
  const [erro, setErro] = useState('');

  const token = sessao?.token;
  const carregar = () => {
    api('/fila').then(setFila).catch(e => setErro(e.message));
    api('/atendimento/atual', { token }).then(setAtual).catch(() => {});
  };
  useEffect(() => {
    if (!token) return;
    carregar();
    const id = setInterval(carregar, 3000);
    return () => clearInterval(id);
  }, [token]);

  async function entrar(e) {
    e.preventDefault(); setErro('');
    try { onLogin(await api('/login', { metodo: 'POST', corpo: form })); }
    catch (err) { setErro(err.message); }
  }

  async function acao(rota, corpo) {
    setErro('');
    try {
      const r = await api(`/atendimento/${rota}`, { metodo: 'POST', corpo, token });
      setAtual(['finalizar', 'nao-compareceu'].includes(rota) ? null : r);
      carregar();
    } catch (err) { setErro(err.message); }
  }

  if (!token) {
    return (
      <form className="cartao" onSubmit={entrar}>
        <h2>Login do atendente</h2>
        <Aviso>{erro}</Aviso>
        <label>Usuário<input value={form.usuario} onChange={e => setForm({ ...form, usuario: e.target.value })} required /></label>
        <label>Senha<input type="password" value={form.senha} onChange={e => setForm({ ...form, senha: e.target.value })} required /></label>
        <button className="primario">Entrar</button>
      </form>
    );
  }

  return (
    <section>
      <div className="linha">
        <h2>Atendimento</h2>
        <button onClick={onSair}>Sair</button>
      </div>
      <Aviso>{erro}</Aviso>
      <p>Na fila: SP <b>{fila.SP}</b> · SE <b>{fila.SE}</b> · SG <b>{fila.SG}</b></p>
      <label>Guichê <input type="number" min="1" value={guiche} onChange={e => setGuiche(e.target.value)} disabled={!!atual} style={{ width: 80 }} /></label>
      {!atual ? (
        <div className="cartao centro">
          <p>Nenhuma senha em atendimento.</p>
          <button className="primario" onClick={() => acao('chamar', { guiche })}>Chamar próxima</button>
        </div>
      ) : (
        <div className="cartao centro">
          <div className="senha-grande">{atual.numero}</div>
          <p>Estado: <b>{atual.estado.replace('_', ' ')}</b></p>
          <div className="botoes">
            {atual.estado !== 'EM_ATENDIMENTO' && <button className="primario" onClick={() => acao('iniciar')}>Iniciar atendimento</button>}
            {atual.estado === 'CHAMADA' && <button onClick={() => acao('chamar-novamente')}>Chamar novamente</button>}
            {atual.estado === 'CHAMADA_NOVAMENTE' && <button className="perigo" onClick={() => acao('nao-compareceu')}>Não compareceu</button>}
            {atual.estado === 'EM_ATENDIMENTO' && <button className="primario" onClick={() => acao('finalizar')}>Finalizar</button>}
          </div>
        </div>
      )}
    </section>
  );
}
