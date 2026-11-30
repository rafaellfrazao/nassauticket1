import { useEffect, useState } from 'react';
import { api } from '../services/api.js';
import Aviso from '../components/Aviso.jsx';

const hora = iso => (iso ? new Date(iso).toLocaleTimeString('pt-BR') : '');
const dataHora = iso => (iso ? new Date(iso).toLocaleString('pt-BR') : '');

export default function Relatorios({ sessao }) {
  const [periodo, setPeriodo] = useState('diario');
  const [data, setData] = useState(new Date().toISOString().slice(0, 10));
  const [rel, setRel] = useState(null);
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (!sessao) return;
    api(`/relatorios?periodo=${periodo}&data=${data}`, { token: sessao.token })
      .then(r => { setRel(r); setErro(''); }).catch(e => setErro(e.message));
  }, [periodo, data, sessao]);

  if (!sessao) return <p>Faça login na aba Atendente para ver os relatórios.</p>;

  return (
    <section>
      <h2>Relatórios</h2>
      <div className="linha">
        <select value={periodo} onChange={e => setPeriodo(e.target.value)}>
          <option value="diario">Diário</option><option value="mensal">Mensal</option>
        </select>
        <input type="date" value={data} onChange={e => setData(e.target.value)} />
      </div>
      <Aviso>{erro}</Aviso>
      {rel && (
        <>
          <div className="grade">
            <div className="cartao centro"><small>Emitidas</small><div className="numero">{rel.emitidas}</div></div>
            <div className="cartao centro"><small>Atendidas</small><div className="numero">{rel.atendidas}</div></div>
            <div className="cartao centro"><small>Tempo médio</small><div className="numero">{rel.tempoMedioSegundos}s</div></div>
          </div>
          <table>
            <thead><tr><th>Tipo</th><th>Emitidas</th><th>Atendidas</th></tr></thead>
            <tbody>
              {['SP', 'SE', 'SG'].map(t => <tr key={t}><td>{t}</td><td>{rel.emitidasPorTipo[t]}</td><td>{rel.atendidasPorTipo[t]}</td></tr>)}
            </tbody>
          </table>
          <h3>Detalhado</h3>
          <div className="rolagem"><table>
            <thead><tr><th>Senha</th><th>Tipo</th><th>Emissão</th><th>Atendimento</th><th>Guichê</th></tr></thead>
            <tbody>{rel.detalhado.map(s => <tr key={s.numero}><td>{s.numero}</td><td>{s.tipo}</td><td>{dataHora(s.emitidaEm)}</td><td>{dataHora(s.atendidaEm)}</td><td>{s.guiche}</td></tr>)}</tbody>
          </table></div>
          <h3>Auditoria</h3>
          <div className="rolagem"><table>
            <thead><tr><th>Hora</th><th>Atendente</th><th>Guichê</th><th>Senha</th><th>Evento</th></tr></thead>
            <tbody>{rel.auditoria.map((a, i) => <tr key={i}><td>{hora(a.quando)}</td><td>{a.atendente}</td><td>{a.guiche}</td><td>{a.senha}</td><td>{a.evento}</td></tr>)}</tbody>
          </table></div>
        </>
      )}
    </section>
  );
}
