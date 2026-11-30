import express from 'express';
import cors from 'cors';
import crypto from 'node:crypto';
import { getDb, save } from './store.js';

const PORT = process.env.PORT || 3001;
const USER = process.env.ATENDENTE_USER || 'admin';
const PASS = process.env.ATENDENTE_PASS || 'admin123';
const IGNORAR = process.env.IGNORAR_EXPEDIENTE === 'true';
const TIPOS = { SP: 'Prioritária', SG: 'Geral', SE: 'Exames' };

const app = express();
app.use(cors());
app.use(express.json());
const db = getDb();
const sessions = new Map(); // token -> usuário
let lock = Promise.resolve(); // exclusão mútua: evita duas chamadas pegarem a mesma senha
const exclusivo = (fn) => { const r = lock.then(fn); lock = r.catch(() => {}); return r; };

const pad = (n, l = 2) => String(n).padStart(l, '0');
const agora = () => new Date().toISOString();
const hoje = (d = new Date()) => `${String(d.getFullYear()).slice(2)}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
const dentroExpediente = () => IGNORAR || (h => h >= 7 && h < 17)(new Date().getHours());
let ultimoCiclo = 0; // posição no ciclo [SP] → [SE|SG] → [SP] → [SE|SG]
let ultimoSEouSG = 'SG';

// Descarta senhas que sobraram na fila de dias anteriores
function descartarAntigas() {
  const h = hoje();
  db.senhas.forEach(s => {
    if (!s.numero.startsWith(h) && ['AGUARDANDO', 'EMITIDA'].includes(s.estado)) {
      s.estado = 'DESCARTADA'; s.encerradaEm = agora();
    }
  });
}

function auth(req, res, next) {
  const t = (req.headers.authorization || '').replace('Bearer ', '');
  if (!sessions.has(t)) return res.status(401).json({ erro: 'Não autenticado' });
  req.usuario = sessions.get(t); next();
}

app.post('/api/login', (req, res) => {
  const { usuario, senha } = req.body || {};
  if (usuario !== USER || senha !== PASS) return res.status(401).json({ erro: 'Usuário ou senha inválidos' });
  const token = crypto.randomUUID();
  sessions.set(token, { usuario, perfil: 'gestor' });
  res.json({ token, usuario, perfil: 'gestor' });
});

// Totem (cliente anônimo): emite senha
app.post('/api/senhas', (req, res) => exclusivo(() => {
  const tipo = req.body?.tipo;
  if (!TIPOS[tipo]) return res.status(400).json({ erro: 'Tipo inválido (SP, SG ou SE)' });
  if (!dentroExpediente()) return res.status(403).json({ erro: 'Fora do expediente (7h às 17h)' });
  descartarAntigas();
  const dia = hoje();
  const seq = db.senhas.filter(s => s.numero.startsWith(dia) && s.tipo === tipo).length + 1;
  const senha = {
    numero: `${dia}-${tipo}${pad(seq, 3)}`, tipo, estado: 'AGUARDANDO',
    emitidaEm: agora(), chamadas: [], inicioAtendimento: null, fimAtendimento: null, guiche: null, atendente: null,
  };
  db.senhas.push(senha); save();
  res.status(201).json(senha);
}));

const fila = () => db.senhas.filter(s => s.estado === 'AGUARDANDO' && s.numero.startsWith(hoje()));

// Ciclo: SP → (SE|SG) → SP → (SE|SG); SE é chamada logo após SP quando existir
function proxima() {
  const f = fila(); if (!f.length) return null;
  const por = t => f.filter(s => s.tipo === t)[0];
  const sp = por('SP'), se = por('SE'), sg = por('SG');
  const outro = () => {
    const ordem = ultimoSEouSG === 'SE' ? [sg, se] : [se, sg];
    const e = ordem.find(Boolean); if (e) ultimoSEouSG = e.tipo; return e;
  };
  if (ultimoCiclo === 0) { const e = sp || outro(); ultimoCiclo = sp ? 1 : 0; return e; }
  const e = outro() || sp; ultimoCiclo = 0; return e;
}

app.get('/api/fila', (req, res) => {
  const f = fila();
  res.json({ SP: f.filter(s => s.tipo === 'SP').length, SG: f.filter(s => s.tipo === 'SG').length, SE: f.filter(s => s.tipo === 'SE').length });
});

// Painel: 5 últimas senhas chamadas (nunca mostra a próxima)
app.get('/api/painel', (req, res) => {
  const chamadas = db.senhas.filter(s => s.chamadas.length)
    .map(s => ({ numero: s.numero, tipo: s.tipo, guiche: s.guiche, quando: s.chamadas.at(-1), ultimaChamada: s.chamadas.length > 1 }))
    .sort((a, b) => b.quando.localeCompare(a.quando)).slice(0, 5);
  res.json(chamadas);
});

const atendimentoAtual = (usuario) => db.senhas.find(s => s.atendente === usuario && ['CHAMADA', 'CHAMADA_NOVAMENTE', 'EM_ATENDIMENTO'].includes(s.estado));
const audit = (s, evento) => db.auditoria.push({ quando: agora(), atendente: s.atendente, guiche: s.guiche, senha: s.numero, evento });

app.get('/api/atendimento/atual', auth, (req, res) => res.json(atendimentoAtual(req.usuario.usuario) || null));

app.post('/api/atendimento/chamar', auth, (req, res) => exclusivo(() => {
  const guiche = Number(req.body?.guiche);
  if (!guiche) return res.status(400).json({ erro: 'Informe o guichê' });
  if (atendimentoAtual(req.usuario.usuario)) return res.status(409).json({ erro: 'Finalize o atendimento atual antes de chamar outra senha' });
  const s = proxima();
  if (!s) return res.status(404).json({ erro: 'Fila vazia' });
  s.estado = 'CHAMADA'; s.guiche = guiche; s.atendente = req.usuario.usuario; s.chamadas.push(agora());
  audit(s, 'PRIMEIRA_CHAMADA'); save(); res.json(s);
}));

app.post('/api/atendimento/chamar-novamente', auth, (req, res) => exclusivo(() => {
  const s = atendimentoAtual(req.usuario.usuario);
  if (!s || s.estado !== 'CHAMADA') return res.status(409).json({ erro: 'Só é possível chamar novamente uma senha já chamada uma vez' });
  s.estado = 'CHAMADA_NOVAMENTE'; s.chamadas.push(agora()); audit(s, 'SEGUNDA_CHAMADA'); save(); res.json(s);
}));

app.post('/api/atendimento/nao-compareceu', auth, (req, res) => exclusivo(() => {
  const s = atendimentoAtual(req.usuario.usuario);
  if (!s || s.estado !== 'CHAMADA_NOVAMENTE') return res.status(409).json({ erro: 'A senha precisa ter sido chamada duas vezes' });
  s.estado = 'NAO_COMPARECEU'; s.encerradaEm = agora(); audit(s, 'NAO_COMPARECEU'); save(); res.json(s);
}));

app.post('/api/atendimento/iniciar', auth, (req, res) => exclusivo(() => {
  const s = atendimentoAtual(req.usuario.usuario);
  if (!s || s.estado === 'EM_ATENDIMENTO') return res.status(409).json({ erro: 'Nenhuma senha chamada para iniciar' });
  s.estado = 'EM_ATENDIMENTO'; s.inicioAtendimento = agora(); audit(s, 'INICIO'); save(); res.json(s);
}));

app.post('/api/atendimento/finalizar', auth, (req, res) => exclusivo(() => {
  const s = atendimentoAtual(req.usuario.usuario);
  if (!s || s.estado !== 'EM_ATENDIMENTO') return res.status(409).json({ erro: 'Nenhum atendimento em andamento' });
  s.estado = 'ATENDIDA'; s.fimAtendimento = agora(); s.encerradaEm = s.fimAtendimento; audit(s, 'FIM'); save(); res.json(s);
}));

// Relatórios: ?periodo=diario|mensal&data=YYYY-MM-DD
app.get('/api/relatorios', auth, (req, res) => {
  const data = req.query.data || new Date().toISOString().slice(0, 10);
  const prefixo = req.query.periodo === 'mensal' ? data.slice(0, 7) : data;
  // compara pela data local de emissão
  const local = iso => { const d = new Date(iso); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const senhas = db.senhas.filter(s => local(s.emitidaEm).startsWith(prefixo));
  const atendidas = senhas.filter(s => s.estado === 'ATENDIDA');
  const por = (lista) => Object.fromEntries(Object.keys(TIPOS).map(t => [t, lista.filter(s => s.tipo === t).length]));
  const tempos = atendidas.map(s => (new Date(s.fimAtendimento) - new Date(s.inicioAtendimento)) / 1000);
  const nums = new Set(senhas.map(s => s.numero));
  res.json({
    periodo: req.query.periodo === 'mensal' ? 'mensal' : 'diario', referencia: prefixo,
    emitidas: senhas.length, atendidas: atendidas.length,
    emitidasPorTipo: por(senhas), atendidasPorTipo: por(atendidas),
    tempoMedioSegundos: tempos.length ? Math.round(tempos.reduce((a, b) => a + b, 0) / tempos.length) : 0,
    detalhado: senhas.map(s => ({
      numero: s.numero, tipo: s.tipo, estado: s.estado, emitidaEm: s.emitidaEm,
      atendidaEm: s.estado === 'ATENDIDA' ? s.inicioAtendimento : '', guiche: s.estado === 'ATENDIDA' ? s.guiche : '',
    })),
    auditoria: db.auditoria.filter(a => nums.has(a.senha)),
  });
});

app.get('/api/saude', (req, res) => res.json({ ok: true, expediente: dentroExpediente() }));
app.listen(PORT, () => console.log(`nassauTickets backend em http://localhost:${PORT}`));
