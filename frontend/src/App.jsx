import { useState } from 'react';
import Menu from './components/Menu.jsx';
import Totem from './pages/Totem.jsx';
import Painel from './pages/Painel.jsx';
import Atendente from './pages/Atendente.jsx';
import Relatorios from './pages/Relatorios.jsx';

export default function App() {
  const [pagina, setPagina] = useState('totem');
  const [sessao, setSessao] = useState(null);

  return (
    <>
      <Menu pagina={pagina} onMudar={setPagina} />
      <main>
        {pagina === 'totem' && <Totem />}
        {pagina === 'painel' && <Painel />}
        {pagina === 'atendente' && <Atendente sessao={sessao} onLogin={setSessao} onSair={() => setSessao(null)} />}
        {pagina === 'relatorios' && <Relatorios sessao={sessao} />}
      </main>
    </>
  );
}
