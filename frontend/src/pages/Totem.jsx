import { useEffect, useState } from 'react';
import { api } from '../services/api.js';
import Aviso from '../components/Aviso.jsx';

const TIPOS = [
  { tipo: 'SP', nome: 'Prioritária', desc: 'Idosos, gestantes, PcD' },
  { tipo: 'SG', nome: 'Geral', desc: 'Atendimento comum' },
  { tipo: 'SE', nome: 'Retirada de Exames', desc: 'Retirar resultados' },
];

export default function Totem() {
  const [senha, setSenha] = useState(null);
  const [erro, setErro] = useState('');
  const [fila, setFila] = useState(null);

  useEffect(() => {
    const buscar = () => api('/fila').then(setFila).catch(() => setFila(null));
    buscar();
    const id = setInterval(buscar, 4000);
    return () => clearInterval(id);
  }, [senha]);

  async function emitir(tipo) {
    setErro('');
    try { setSenha(await api('/senhas', { metodo: 'POST', corpo: { tipo } })); }
    catch (e) { setErro(e.message); }
  }

  if (senha) {
    return (
      <section className="cartao centro">
        <h2>Sua senha</h2>
        <div className="senha-grande">{senha.numero}</div>
        <p>Aguarde ser chamado(a) no painel.</p>
        <button className="primario" onClick={() => setSenha(null)}>Nova senha</button>
      </section>
    );
  }

  return (
    <section>
      <h2>Retire sua senha</h2>
      <Aviso>{erro}</Aviso>
      <div className="grade">
        {TIPOS.map(t => (
          <button key={t.tipo} className="botao-totem" onClick={() => emitir(t.tipo)}>
            <span className="sigla">{t.tipo}</span>
            <span>{t.nome}</span>
            <small>{t.desc}</small>
            {fila && <small>{fila[t.tipo]} na fila</small>}
          </button>
        ))}
      </div>
    </section>
  );
}
