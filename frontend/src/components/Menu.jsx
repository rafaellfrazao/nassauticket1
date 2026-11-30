const ABAS = [
  ['totem', 'Totem'], ['painel', 'Painel'], ['atendente', 'Atendente'], ['relatorios', 'Relatórios'],
];

export default function Menu({ pagina, onMudar }) {
  return (
    <header className="appbar">
      <strong>nassauTickets</strong>
      <nav>
        {ABAS.map(([id, nome]) => (
          <button key={id} className={pagina === id ? 'ativo' : ''} onClick={() => onMudar(id)}>{nome}</button>
        ))}
      </nav>
    </header>
  );
}
