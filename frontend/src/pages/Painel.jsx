import { useEffect, useRef, useState } from 'react';
import { api } from '../services/api.js';
import Aviso from '../components/Aviso.jsx';

const NOMES = { SP: 'prioritária', SG: 'geral', SE: 'exames' };

function falar(c) {
  if (!('speechSynthesis' in window)) return;
  const prefixo = c.ultimaChamada ? 'Última chamada. ' : '';
  const texto = `${prefixo}Senha ${NOMES[c.tipo]}, ${c.numero.split('-')[1].split('').join(' ')}, guichê ${c.guiche}`;
  const u = new SpeechSynthesisUtterance(texto);
  u.lang = 'pt-BR';
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}

export default function Painel() {
  const [chamadas, setChamadas] = useState([]);
  const [erro, setErro] = useState('');
  const [som, setSom] = useState(false);
  const ultima = useRef('');

  useEffect(() => {
    async function buscar() {
      try {
        const dados = await api('/painel');
        setErro('');
        setChamadas(dados);
        const topo = dados[0];
        const chave = topo && `${topo.numero}|${topo.quando}`;
        if (chave && chave !== ultima.current) {
          if (ultima.current && som) falar(topo);
          ultima.current = chave;
        }
      } catch (e) { setErro(e.message); }
    }
    buscar();
    const id = setInterval(buscar, 2000);
    return () => clearInterval(id);
  }, [som]);

  const [atual, ...anteriores] = chamadas;
  return (
    <section>
      <div className="linha">
        <h2>Painel de chamadas</h2>
        <label><input type="checkbox" checked={som} onChange={e => setSom(e.target.checked)} /> Ativar áudio</label>
      </div>
      <Aviso>{erro && `${erro} Exibindo últimas informações conhecidas.`}</Aviso>
      {!atual ? <p>Nenhuma senha chamada ainda.</p> : (
        <>
          <div className="cartao centro destaque">
            {atual.ultimaChamada && <span className="selo">Última chamada</span>}
            <div className="senha-grande">{atual.numero}</div>
            <div className="guiche">Guichê {atual.guiche}</div>
          </div>
          <h3>Anteriores</h3>
          <ul className="lista">
            {anteriores.map(c => <li key={c.numero + c.quando}><b>{c.numero}</b> — Guichê {c.guiche}</li>)}
          </ul>
        </>
      )}
    </section>
  );
}
