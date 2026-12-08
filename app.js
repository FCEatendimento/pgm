'use strict';
// App da PGM – controle de prazos e tarefas do Procurador (mesma lógica do app de gestão da FCE:
// login Google -> sessão no n8n -> ações por um único webhook, dados no Postgres, esquema pgm).
const API = 'https://emerim.app.n8n.cloud/webhook/pgm-app-api';
const CLIENT_ID = '407324250092-bdlt0qv9gu6uhlu5uo2nondcv3qktunu.apps.googleusercontent.com';

// ---------- utilidades ----------
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LS = {
  get(k, pad) { try { const v = localStorage.getItem('pgm_' + k); return v === null ? pad : JSON.parse(v); } catch (e) { return pad; } },
  set(k, v) { try { localStorage.setItem('pgm_' + k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem('pgm_' + k); } catch (e) {} }
};

const IC = {
  casa: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>',
  agenda: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><circle cx="12" cy="15" r="2"/>',
  prazo: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5"/><path d="M9 2h6"/>',
  tarefa: '<path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
  memo: '<path d="M4 4h16v16H4z"/><path d="M4 7l8 6 8-6"/>',
  mais: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  sair: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>',
  mais2: '<path d="M12 5v14M5 12h14"/>',
  busca: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
  atual: '<path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/>',
  x: '<path d="M18 6L6 18M6 6l12 12"/>',
  alerta: '<path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
  check: '<path d="M20 6L9 17l-5-5"/>',
  hoje: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  semana: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M3 10h18M8 14h8"/>',
  lista: '<path d="M8 6h13M8 12h13M8 18h13"/><path d="M3 6h.01M3 12h.01M3 18h.01"/>',
  ed: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  lua: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  lixo: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/>',
  editar: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  externo: '<path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/>',
  doc: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/><path d="M8 13h8M8 17h5"/>',
  email: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  enviar: '<path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4z"/>',
  som: '<path d="M11 5L6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>',
  fila: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9h10M7 13h5"/><circle cx="16.5" cy="15" r="2.2"/>',
  cghs: '<circle cx="9" cy="9" r="6"/><path d="M9 6.5v5M7.3 7.6c.3-.7 1-1 1.7-1 1 0 1.7.5 1.7 1.2 0 1.6-3.4.9-3.4 2.4 0 .7.7 1.3 1.7 1.3.8 0 1.4-.3 1.7-1"/><path d="M15.5 9.2A6 6 0 1 1 9.2 15.5"/>',
  junta: '<path d="M12 3v17M8 20h8"/><path d="M4 7h16"/><path d="M6 7l-3 6a3 3 0 0 0 6 0z"/><path d="M18 7l-3 6a3 3 0 0 0 6 0z"/>',
  tabela: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 4v16"/>',
  arquivo: '<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9"/><path d="M10 13h4"/>',
  martelo: '<path d="M14.5 3.5l6 6"/><path d="M11.5 6.5l6 6"/><path d="M13 5l-4.5 4.5 6 6L19 11"/><path d="M11.2 12.8L4 20"/><path d="M3 21h8"/>'
};
const LINKS = [
  { t: 'Caixa de memorandos', d: 'memo.novohamburgo.rs.gov.br', url: 'https://memo.novohamburgo.rs.gov.br', ic: 'doc' },
  { t: 'E-mail institucional', d: 'expresso.novohamburgo.rs.gov.br', url: 'https://expresso.novohamburgo.rs.gov.br', ic: 'email' }
];
const ic = (n, c) => '<svg class="i' + (c ? ' ' + c : '') + '" viewBox="0 0 24 24">' + (IC[n] || '') + '</svg>';

const TRIB = { TJRS1: 'TJRS 1º grau', TJRS2: 'TJRS 2º grau', TRF41: 'TRF4 1º grau', TRF42: 'TRF4 2º grau', STJ: 'STJ', STF: 'STF' };
const TRIB_CURTO = { TJRS1: 'TJRS 1º', TJRS2: 'TJRS 2º', TRF41: 'TRF4 1º', TRF42: 'TRF4 2º', STJ: 'STJ', STF: 'STF' };
const LOGO_T = { TJRS: 'data:image/png;base64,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', TRF4: 'data:image/png;base64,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', STJ: 'data:image/png;base64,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', STF: 'data:image/png;base64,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' };
const FOTO_FABIO = 'data:image/jpeg;base64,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';
const fotoEu = (eu) => eu.foto || (['atendimento@fceadvogados.com.br', 'emerim@icloud.com'].includes(String(eu.email || '').toLowerCase()) ? FOTO_FABIO : '');
const logoT = (k) => { const u = LOGO_T[String(k || '').replace(/[12]$/, '')]; return u ? '<img class="lg-t" src="' + u + '" alt="">' : ''; };
const STATUS = { PENDENTE: 'A analisar', EM_ELABORACAO: 'Minuta pronta', PROTOCOLADO: 'Protocolado', CIENCIA: 'CRP dado', ARQUIVADO: 'Arquivado' };
const MEMO = { NAO: 'Sem memorando', A_ENVIAR: 'A enviar', ENVIADO: 'Enviado – aguardando', RESPONDIDO: 'Respondido' };
const MEMO_TIPO = {
  INFORMAR_EXTINCAO: ['Informar decisão que extingue ou reduz a cobrança', 'Prescrição (intercorrente ou originária), ilegitimidade passiva, nulidade ou cancelamento da CDA, pagamento: a Fazenda baixa, cancela ou retifica o débito.'],
  INFORMAR_DECISAO: ['Informar decisão judicial a cumprir', 'Liminar, tutela, sentença ou acórdão que a Secretaria deve cumprir (exclusão de cadastro, CND, suspensão da cobrança).'],
  DOCS_DEFESA: ['Solicitar documentos e informações para a defesa', 'Contestação, impugnação, embargos, exceção de pré-executividade, informações em mandado de segurança, laudo, recursos.'],
  DADOS_COBRANCA: ['Solicitar dados e cálculos para a cobrança', 'Prosseguimento da execução: cálculo atualizado, CPF, endereço, bens, óbito e herdeiros, saldo remanescente.'],
  CONDENACAO: ['Condenações do Município: cálculos, RPV e precatório', 'Cumprimento de sentença contra o Município: conferência de cálculo, RPV, precatório e honorários.'],
  CUSTAS: ['Custas e despesas processuais', 'Guias de custas, emolumentos, condução de oficial e cartas de ordem.'],
  ACORDO: ['Acordos e parcelamentos', 'Termos de acordo, confissão de dívida e parcelamentos a juntar ou conferir.'],
  OUTRO: ['Outros', 'Demais pedidos às secretarias municipais.']
};
function tipoMemo(p) {
  if (p.memo_tipo && MEMO_TIPO[p.memo_tipo]) return p.memo_tipo;
  const t = String(p.providencia || '').toLowerCase();
  if (/liminar|tutela/.test(t)) return 'INFORMAR_DECISAO';
  if (/rpv|precat|cumprimento de senten|honor[áa]rios para pagamento|reten[çc]/.test(t)) return 'CONDENACAO';
  if (/custas|emolumento|condu[çc][ãa]o|despesas/.test(t)) return 'CUSTAS';
  if (/acordo|confiss[ãa]o|parcelamento/.test(t)) return 'ACORDO';
  if (/impugna|embargos|contesta|exce[çc][ãa]o|informa[çc][õo]es da autoridade|laudo|perito|exibi[çc][ãa]o|apela|natureza p[úu]blica|alega[çc][ãa]o de pagamento|prescri[çc][ãa]o intercorrente \(art\. 10/.test(t)) return 'DOCS_DEFESA';
  if (/prosseguimento|c[áa]lculo|demonstrativo|planilha|cpf|herdeiro|[óo]bito|polo passivo|saldo|quita[çc][ãa]o|im[óo]vel|dep[óo]sito/.test(t)) return 'DADOS_COBRANCA';
  if (/crp|ci[êe]ncia|prescri|ilegitim|extin|cancel/.test(t)) return 'INFORMAR_EXTINCAO';
  return 'OUTRO';
}
const ATEND = { NAO: 'Não se aplica', A_DESPACHAR: 'A despachar', DESPACHADO: 'Despachado' };
const SECRETARIAS = ['Fazenda', 'Administração', 'Saúde', 'Educação', 'Obras e Serviços Urbanos', 'Desenvolvimento Urbano e Habitação', 'Meio Ambiente', 'Desenvolvimento Social', 'Segurança', 'Mobilidade Urbana', 'Cultura', 'Esporte e Lazer', 'Gabinete do Prefeito', 'PROCON', 'COMUSA', 'Previdência (IPASEM)'];
const ABERTOS = ['PENDENTE', 'EM_ELABORACAO'];
// Prazo antigo: o dia do vencimento já terminou (vai para a aba "Prazos antigos").
const antigo = (p) => !!(p.fim && p.fim < hoje());

// ---------- estado ----------
const S = {
  token: LS.get('token', ''), eu: LS.get('eu', null),
  dados: LS.get('dados', null), carregadoEm: 0,
  f: Object.assign({ sit: 'abertos', trib: '', marca: '', q: '' }, LS.get('filtros', {})),
  fa: Object.assign({ sit: 'todos', trib: '', marca: '', q: '' }, LS.get('filtrosA', {})),
  fms: (LS.get('fmemo', {}) || {}).s || 'pendentes', fmt: (LS.get('fmemo', {}) || {}).t || '',
  ft: 'abertas',
  vis: LS.get('vis', 'lista'), ord: LS.get('ord', { c: 'fim', d: 1 }),
  jt: LS.get('jt', 'relatoria'), jf: 'abertos', jq: '', jb: { q: '', tributo: '', resultado: '', ano: '' }, jr: null
};

async function api(acao, dados) {
  const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-pgm-token': S.token || '' }, body: JSON.stringify(Object.assign({ acao, token: S.token }, dados || {})) });
  let j = null; try { j = await r.json(); } catch (e) {}
  if (r.status === 401 || (j && j.erro === 'sessao')) { sair(true); throw new Error('Sua sessão expirou. Entre de novo.'); }
  if (!r.ok || !j || j.ok === false) throw new Error((j && j.erro) || 'Não foi possível falar com o servidor.');
  return j.dados;
}
function toast(msg, erro) {
  $$('.toast').forEach((t) => t.remove());
  const t = document.createElement('div'); t.className = 'toast' + (erro ? ' erro' : '');
  t.innerHTML = ic(erro ? 'alerta' : 'check', 's') + '<span>' + esc(msg) + '</span>';
  document.body.appendChild(t); setTimeout(() => t.remove(), erro ? 5200 : 2800);
}
function modal({ titulo, corpo, botoes, largo }) {
  return new Promise((res) => {
    const v = document.createElement('div'); v.className = 'veu';
    v.innerHTML = '<div class="modal"' + (largo ? '' : ' style="max-width:520px"') + '><div class="mh"><h3>' + esc(titulo) + '</h3><button class="btn fant ico sm x" data-f>' + ic('x') + '</button></div><div class="mb">' + corpo + '</div>' +
      (botoes && botoes.length ? '<div class="mf">' + botoes.map((b, i) => '<button class="btn ' + (b.cls || '') + '" data-b="' + i + '">' + (b.ic ? ic(b.ic, 's') : '') + esc(b.txt) + '</button>').join('') + '</div>' : '') + '</div>';
    const fechar = (val) => { v.remove(); document.removeEventListener('keydown', tecla); res(val); };
    const tecla = (e) => { if (e.key === 'Escape') fechar(null); };
    document.addEventListener('keydown', tecla);
    v.addEventListener('click', async (e) => {
      if (e.target === v || e.target.closest('[data-f]')) return fechar(null);
      const b = e.target.closest('[data-b]'); if (!b) return;
      const bt = botoes[+b.dataset.b];
      if (bt.acao) { b.disabled = true; try { const r = await bt.acao(v); if (r === false) { b.disabled = false; return; } fechar(r === undefined ? bt.valor : r); } catch (err) { b.disabled = false; toast(err.message, true); } }
      else fechar(bt.valor);
    });
    document.body.appendChild(v);
    const primeiro = $('input,select,textarea', v); if (primeiro && window.innerWidth > 760) setTimeout(() => primeiro.focus(), 60);
  });
}
const confirmar = (titulo, texto, sim, perigo) => modal({ titulo, corpo: '<p class="mut" style="margin:4px 0 8px">' + esc(texto) + '</p>', botoes: [{ txt: 'Cancelar', valor: false }, { txt: sim || 'Confirmar', cls: perigo ? 'pri perigo' : 'pri', valor: true }] });

// ---------- datas ----------
const hoje = () => (S.dados && S.dados.hoje) || new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });
const dt = (s) => { const [a, m, d] = String(s).slice(0, 10).split('-').map(Number); return new Date(Date.UTC(a, m - 1, d)); };
const dias = (s) => s ? Math.round((dt(s) - dt(hoje())) / 864e5) : null;
const DS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
function fdata(s, comDia) { if (!s) return '—'; const d = dt(s); const t = String(d.getUTCDate()).padStart(2, '0') + '/' + String(d.getUTCMonth() + 1).padStart(2, '0') + '/' + String(d.getUTCFullYear()).slice(2); return comDia ? DS[d.getUTCDay()] + ', ' + t : t; }
function rel(n) { if (n === null) return ''; if (n < -1) return 'venceu há ' + (-n) + ' dias'; if (n === -1) return 'venceu ontem'; if (n === 0) return 'vence hoje'; if (n === 1) return 'amanhã'; return 'em ' + n + ' dias'; }
function urg(n) { if (n === null) return ''; if (n <= 0) return 'bad'; if (n <= 3) return 'warn'; if (n <= 7) return 'ouro'; return ''; }
function addDias(s, n) { const d = dt(s); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }

// ---------- login ----------
function telaLogin(erro) {
  document.title = 'Entrar · PGM';
  $('#app').innerHTML = '<div class="login"><div class="caixa"><div class="logo"><img src="brasao.webp" alt="Brasão de Novo Hamburgo"></div><h1>Painel Procurador</h1><p>Procuradoria-Geral do Município de Novo Hamburgo</p><div class="gbtn" id="gbtn"><div class="spin"></div></div>' +
    (erro ? '<div class="erro">' + esc(erro) + '</div>' : '') + '<div class="obs">Acesso restrito. Entre com a conta Google autorizada.</div></div></div>';
  const iniciar = () => {
    if (!window.google || !google.accounts || !google.accounts.id) return setTimeout(iniciar, 200);
    google.accounts.id.initialize({ client_id: CLIENT_ID, callback: aoLogar, auto_select: true, ux_mode: 'popup' });
    $('#gbtn').innerHTML = '';
    google.accounts.id.renderButton($('#gbtn'), { theme: 'filled_black', size: 'large', shape: 'pill', text: 'signin_with', locale: 'pt-BR', width: 280 });
    google.accounts.id.prompt();
  };
  iniciar();
}
async function aoLogar(resp) {
  try {
    const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ acao: 'login', credential: resp.credential }) });
    const j = await r.json().catch(() => null);
    if (!j || !j.ok) return telaLogin((j && j.erro) || 'Não foi possível entrar.');
    const neg = (j.dados && j.dados.negado) || j.negado;
    if (neg) { try { google.accounts.id.disableAutoSelect(); } catch (e) {} return telaLogin('A conta ' + neg + ' não tem acesso. Se você integra a Junta de Recursos Fiscais, peça para cadastrarem este e-mail.'); }
    S.token = j.dados.token; S.eu = { nome: j.dados.nome, email: j.dados.email, foto: j.dados.foto, dono: j.dados.dono !== false };
    LS.set('token', S.token); LS.set('eu', S.eu);
    iniciarApp();
  } catch (e) { telaLogin('Não foi possível entrar. Verifique a conexão.'); }
}
async function sair(expirou) {
  const tk = S.token;
  S.token = ''; S.eu = null; S.dados = null; S.jc = null;
  ['token', 'eu', 'dados'].forEach(LS.del);
  if (!expirou && tk) { try { await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-pgm-token': tk }, body: JSON.stringify({ acao: 'sair', token: tk }) }); } catch (e) {} }
  try { google.accounts.id.disableAutoSelect(); } catch (e) {}
  telaLogin(expirou ? 'Sua sessão expirou. Entre de novo.' : '');
}

// ---------- dados ----------
async function carregar(forcar) {
  if (MEMBRO()) {
    const jc = await jcCarregar(forcar);
    S.dados = { prazos: [], tarefas: [], ordens: [], jrf: { processos: [], sessoes: [], juris_total: 0 }, hoje: jc.hoje };
    S.carregadoEm = Date.now(); return S.dados;
  }
  if (!forcar && S.dados && Date.now() - S.carregadoEm < 45000) return S.dados;
  const [d, j, o, em] = await Promise.all([api('listar', { filtro: 'todos' }), api('jrf_listar').catch(() => null), apiAg('ordens').catch(() => null), api('emails_listar').catch(() => null)]);
  d.emails = em || (S.dados && S.dados.emails) || [];
  d.jrf = j || (S.dados && S.dados.jrf) || { processos: [], sessoes: [], juris_total: 0 };
  d.ordens = o || (S.dados && S.dados.ordens) || [];
  S.dados = d; S.carregadoEm = Date.now(); LS.set('dados', d);
  return d;
}
const prazos = () => (S.dados && S.dados.prazos) || [];
const tarefas = () => (S.dados && S.dados.tarefas) || [];
const cumprimentos = () => (S.dados && S.dados.cumprimentos) || [];
const audiencias = () => (S.dados && S.dados.audiencias) || [];
const aberto = (p) => ABERTOS.includes(p.status);
function substituir(lista, obj) { const i = lista.findIndex((x) => x.id === obj.id); if (i >= 0) lista[i] = obj; else lista.push(obj); }
function ordenar() {
  if (!S.dados) return;
  S.dados.prazos.sort((a, b) => String(a.fim || '9999').localeCompare(String(b.fim || '9999')) || String(a.processo).localeCompare(String(b.processo)));
  S.dados.tarefas.sort((a, b) => (a.status === 'FEITA') - (b.status === 'FEITA') || String(a.vencimento || '9999').localeCompare(String(b.vencimento || '9999')));
  LS.set('dados', S.dados);
}

// ---------- layout ----------
const ROTAS = [
  { k: 'inicio', t: 'Início', ic: 'casa' },
  { k: 'prazos', t: 'Prazos', ic: 'prazo' },
  { k: 'antigos', t: 'Prazos antigos', tc: 'Antigos', tn: 'Prazos antigos', ic: 'arquivo', lat: true },
  { k: 'ordens', t: 'Tarefas e memorandos', tc: 'Tarefas', tn: 'Tarefas/Memos', ic: 'fila' },
  { k: 'emails', t: 'E-mails institucionais', tc: 'E-mails', tn: 'E-mails', ic: 'email' },
  { k: 'junta', t: 'Junta de Recursos', tc: 'Junta', tn: 'Junta', ic: 'junta' },
  { k: 'audiencias', t: 'Audiências/Perícias', tc: 'Aud./Perícias', tn: 'Audiências/Perícias', ic: 'agenda', lat: true },
  { k: 'cumprimentos', t: 'Cumprimentos de sentença', tc: 'Cumprimentos', tn: 'Cumprimentos', ic: 'martelo', lat: true },
  { k: 'cghs', t: 'CGHS – Honorários', tn: 'CGHS', ic: 'cghs', lat: true },
  { k: 'gestao', t: 'Gestão do trabalho', tn: 'Gestão', ic: 'grafico', lat: true }
];
IC.grafico = '<path d="M3 3v18h18"/><path d="M7 14l4-4 3 3 6-6"/>';
const BG = { inicio: '8/86/New_York_City_skyline_at_dusk.jpg/1920px-New_York_City_skyline_at_dusk.jpg', prazos: '3/3d/Tube_architecture_in_toronto_%28Unsplash%29.jpg/1920px-Tube_architecture_in_toronto_%28Unsplash%29.jpg', antigos: '9/91/Narrow_architecture_in_Berlin_%28Unsplash%29.jpg/1920px-Narrow_architecture_in_Berlin_%28Unsplash%29.jpg', ordens: 'b/b2/White_walkway_%28Unsplash%29.jpg/1920px-White_walkway_%28Unsplash%29.jpg', memorandos: '6/60/Steel_architecture_in_prag_%28Unsplash%29.jpg/1920px-Steel_architecture_in_prag_%28Unsplash%29.jpg', junta: '5/58/Light_and_dark_architecture_%28Unsplash%29.jpg/1920px-Light_and_dark_architecture_%28Unsplash%29.jpg', audiencias: '2/26/White_ceiling_architecture_%28Unsplash%29.jpg/1920px-White_ceiling_architecture_%28Unsplash%29.jpg', cumprimentos: '8/88/Concrete_architecture_%28Unsplash%29.jpg/1920px-Concrete_architecture_%28Unsplash%29.jpg', cghs: '2/2b/Reflective_skyscraper_facade_%28Unsplash%29.jpg/1920px-Reflective_skyscraper_facade_%28Unsplash%29.jpg', gestao: 'd/d9/Gfp-texas-dallas-skyline-in-the-fog.jpg/1920px-Gfp-texas-dallas-skyline-in-the-fog.jpg', mais: 'a/a3/Rare_Madrid_architecture_%28Unsplash%29.jpg/1920px-Rare_Madrid_architecture_%28Unsplash%29.jpg' }; // arquitetura moderna e cidades (Wikimedia Commons, domínio público / CC0)
Object.keys(BG).forEach((k) => { BG[k] = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/' + BG[k]; });
function iniciarApp() {
  const eu = S.eu || {}, mb = MEMBRO();
  const ROT = mb ? [{ k: 'junta', t: 'Junta de Recursos', tc: 'Junta', ic: 'junta' }] : ROTAS;
  const av = fotoEu(eu) ? '<img src="' + esc(fotoEu(eu)) + '" alt="" referrerpolicy="no-referrer">' : esc((eu.nome || '?').slice(0, 1));
  const pnome = String(eu.nome || '').trim().split(/\s+/)[0] || '';
  $('#app').innerHTML = '<div class="bgimg" aria-hidden="true"></div><div class="bgveu" aria-hidden="true"></div><header class="tn"><div class="tn-in"><a class="tn-marca" href="#/' + (mb ? 'junta' : 'inicio') + '"><img src="brasao.webp" alt="Brasão de Novo Hamburgo"><div><div class="tn-pgm">' + (mb ? 'Junta de Recursos' : 'Painel do Procurador') + '</div><div class="tn-sub">' + (mb ? 'Junta de Recursos Fiscais' : 'Novo Hamburgo') + '</div></div></a>' +
    '<nav class="tn-nav">' + ROT.map((r) => '<a href="#/' + r.k + '" data-r="' + r.k + '" title="' + esc(r.t) + '"><span>' + (r.tn || r.t) + '</span><span class="bdg-slot"></span></a>').join('') + '</nav>' +
    (mb ? '' : '<details class="tn-links"><summary title="Acesso rápido">' + ic('externo') + '</summary><div class="tn-dd">' + LINKS.map((l) => '<a href="' + l.url + '" target="_blank" rel="noopener">' + ic(l.ic) + '<span>' + esc(l.t) + '<small>' + esc(l.d) + '</small></span></a>').join('') + '</div></details>') +
    '<div class="tn-eu"><div class="av">' + av + '</div><b>' + esc(pnome) + '</b><button class="tn-sair" title="Sair" id="bsair">' + ic('sair') + '</button></div></div></header>' +
    '<main class="main"><header class="topo"><h1 id="titulo"></h1><div class="acoes"><button class="btn fant ico" id="btema" title="Alternar tema claro/escuro"></button><button class="btn fant ico" id="batual" title="Atualizar">' + ic('atual') + '</button><button class="btn pri sm" id="bnovo">' + ic('mais2', 's') + '<span>Novo prazo</span></button></div></header><div class="conteudo" id="conteudo"></div></main>' +
    '<footer class="rp"><div><b>' + (mb ? 'Junta de Recursos Fiscais' : 'Procuradoria-Geral do Município') + '</b>Município de Novo Hamburgo/RS<br>' + (mb ? 'Ambiente virtual de julgamento' : 'Painel do Procurador') + '</div><div><b>' + (mb ? 'Membro' : 'Procurador do Município') + '</b>' + esc(eu.nome || '') + (mb ? '' : '<br>OAB/RS 88.912') + '</div><div><b>Sistemas acompanhados</b>eproc TJRS 1º e 2º graus · TRF4 1º e 2º graus<br>STJ · STF · Junta de Recursos Fiscais</div></footer>' +
    (mb ? '' : '<nav class="tabbar">' + ROTAS.filter((r) => !r.lat).map((r) => '<a href="#/' + r.k + '" data-r="' + r.k + '">' + ic(r.ic) + '<span>' + (r.tc || r.t) + '</span><span class="bdg-slot"></span></a>').join('') + '<a href="#/mais" data-r="mais">' + ic('mais') + '<span>Mais</span></a></nav>') +
    (mb ? '' : '<button class="fab" id="bvoz" title="Falar com o assistente" aria-label="Falar com o assistente">' + ic('mic') + '</button>');
  $('#bsair').onclick = () => sair(false);
  document.addEventListener('click', (e) => { const d = $('.tn-links[open]'); if (d && !d.contains(e.target)) d.removeAttribute('open'); });
  if ($('#bvoz')) $('#bvoz').onclick = () => { desbloquearAudio(); abrirAssistente(true); };
  $('#batual').onclick = () => { S.cgRat = null; S.cgIng = null; S.cghsMensal = null; S.cghs = null; rota(true); };
  $('#btema').onclick = () => { aplicarTema(temaEfetivo() === 'escuro' ? 'claro' : 'escuro'); if (location.hash.startsWith('#/mais')) VIEWS.mais(); };
  iconeTema();
  $('#bnovo').onclick = () => (location.hash.startsWith('#/tarefas') ? editarTarefa() : location.hash.startsWith('#/junta') ? novoJunta() : location.hash.startsWith('#/ordens') ? editarOrdem({ tipo: 'OUTRO' }) : location.hash.startsWith('#/cumprimentos') ? editarCumprimento() : location.hash.startsWith('#/audiencias') ? editarAud() : editarPrazo());
  if (mb && !location.hash.startsWith('#/junta')) location.hash = '#/junta/virtual';
  if (!location.hash || location.hash === '#/') location.hash = '#/inicio';
  rota();
}
function badges() {
  const h = hoje();
  const urg = prazos().filter((p) => aberto(p) && p.fim === h).length;
  const venc = prazos().filter((p) => aberto(p) && p.fim && p.fim < h).length;
  const tar = tarefas().filter((t) => t.status === 'ABERTA' && t.vencimento && t.vencimento <= h).length;
  const mem = prazos().filter((p) => aberto(p) && (p.memo_status === 'A_ENVIAR' || p.atend_status === 'A_DESPACHAR')).length;
  const set = (k, n, r) => $$('a[data-r="' + k + '"] .bdg-slot').forEach((e) => { e.innerHTML = n ? '<span class="bdg' + (r ? ' r' : '') + '">' + n + '</span>' : ''; });
  const jv = ((S.dados && S.dados.jrf && S.dados.jrf.processos) || []).filter((p) => !['JULGADO', 'ARQUIVADO'].includes(p.status) && p.prazo_voto && p.prazo_voto <= addDias(h, 3)).length;
  set('audiencias', audiencias().filter((a) => a.situacao === 'AGENDADA' && a.data >= h && a.data <= addDias(h, 7)).length, false);
  set('prazos', urg, true); set('antigos', venc, true); set('cumprimentos', cumprimentos().filter((c) => c.situacao === 'A_EXECUTAR').length, false); set('memorandos', mem, false); set('junta', jv, true);
  set('ordens', ((S.dados && S.dados.ordens) || []).filter((o) => ['AGUARDANDO_CONFIRMACAO', 'ERRO'].includes(o.status)).length + mem, true);
  set('emails', ((S.dados && S.dados.emails) || []).filter((m) => m.situacao === 'NOVO').length, true);
}
let rodando = 0;
async function rota(forcar) {
  const [k, arg] = (location.hash.replace(/^#\//, '') || 'inicio').split('/');
  const v = MEMBRO() ? 'junta' : VIEWS[k] ? k : 'inicio';
  $$('a[data-r]').forEach((a) => a.classList.toggle('on', a.dataset.r === v));
  const bgi = $('.bgimg'); if (bgi) bgi.style.backgroundImage = BG[v] ? 'url("' + BG[v] + '")' : '';
  $('#bnovo span').textContent = v === 'tarefas' ? 'Nova tarefa' : v === 'junta' ? rotuloNovoJunta() : v === 'ordens' ? 'Nova tarefa' : v === 'cumprimentos' ? 'Novo cumprimento' : v === 'audiencias' ? 'Nova audiência' : 'Novo prazo';
  $('#conteudo').classList.remove('largo');
  const meu = ++rodando;
  if (!S.dados) $('#conteudo').innerHTML = '<div class="carregando"><div class="spin"></div></div>';
  else VIEWS[v](arg);
  try {
    await carregar(forcar);
    if (meu !== rodando) return;
    VIEWS[v](arg); badges();
  } catch (e) {
    if (!S.dados) $('#conteudo').innerHTML = '<div class="vazio">' + ic('alerta') + esc(e.message) + '<br><br><button class="btn sm" onclick="rota(true)">Tentar de novo</button></div>';
    else toast(e.message, true);
  }
}
window.addEventListener('hashchange', () => { if (S.token) rota(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.token && !$('.veu')) rota(true); });
const titulo = (t) => { $('#titulo').textContent = t; document.title = t + ' · PGM'; };

// ---------- componentes ----------
function itemPrazo(p) {
  const n = dias(p.fim), u = aberto(p) ? urg(n) : 'ok';
  const tags = ['<span class="chip nav">' + logoT(p.tribunal) + esc(TRIB_CURTO[p.tribunal] || p.tribunal) + '</span>'];
  if (p.status === 'EM_ELABORACAO') tags.push('<span class="chip info">Minuta pronta</span>');
  if (!aberto(p)) tags.push('<span class="chip ok">' + esc(STATUS[p.status]) + '</span>');
  if (aberto(p) && sitPz(p) === 'DAR_CRP') tags.push('<span class="chip warn">Dar CRP</span>');
  if (p.ed_cabivel) { const ne = dias(p.ed_prazo); tags.push('<span class="chip ' + (p.ed_prazo && aberto(p) ? (urg(ne) || 'ouro') : 'ouro') + '">ED' + (p.ed_prazo ? ' até ' + fdata(p.ed_prazo) : ' cabíveis') + '</span>'); }
  if (p.memo_status && p.memo_status !== 'NAO') tags.push('<span class="chip ' + (p.memo_status === 'RESPONDIDO' ? 'ok' : p.memo_status === 'A_ENVIAR' ? 'warn' : 'info') + '">Memo' + (p.memo_secretaria ? ' ' + esc(p.memo_secretaria) : '') + ' · ' + esc(MEMO[p.memo_status].split(' –')[0].toLowerCase()) + (p.memo_numero ? ' · nº ' + esc(p.memo_numero) : '') + '</span>');
  if (p.atend_status && p.atend_status !== 'NAO') tags.push('<span class="chip ' + (p.atend_status === 'DESPACHADO' ? 'ok' : 'bad') + '" title="' + esc(p.atend_protocolo || 'Protocolo administrativo') + '">' + (p.atend_status === 'A_DESPACHAR' ? 'Analisar protocolo' : 'Atendenet · ' + esc(ATEND[p.atend_status].toLowerCase())) + '</span>');
  return '<div class="item clic" data-p="' + esc(p.id) + '"><span class="dot ' + u + '"></span><div class="mid"><div class="t"><span class="num">' + esc(p.processo) + '</span>' + (p.parte ? '<span class="par"><span class="sep-p"> · </span>' + esc(p.parte) + '</span>' : '') + '</div>' +
    '<div class="d">' + esc(p.providencia || p.intimacao || p.classe || 'Sem providência definida') + '</div>' + (p.prompt_minutaia ? '<div class="pr-li"><b>Prompt MinutaIA:</b> ' + esc(p.prompt_minutaia) + '</div><button class="btn sm pr-cp" data-cpp="' + esc(p.id) + '">Copiar prompt</button>' : '') + '<div class="tags">' + tags.join('') + '</div></div>' +
    '<div class="dir"><span class="data">' + fdata(p.fim) + '</span>' + (p.fim && aberto(p) ? '<span class="chip ' + (u || '') + '">' + rel(n) + '</span>' : '') + '</div></div>';
}
function itemTarefa(t) {
  const n = dias(t.vencimento), feita = t.status === 'FEITA';
  const tags = [];
  if (t.processo) tags.push('<span class="chip">' + esc(t.processo) + '</span>');
  if (t.prioridade === 'ALTA') tags.push('<span class="chip bad">Prioridade alta</span>');
  return '<div class="item' + (feita ? ' feita' : '') + '"><span class="check' + (feita ? ' on' : '') + '" data-tc="' + esc(t.id) + '">' + (feita ? ic('check', 's') : '') + '</span>' +
    '<div class="mid clic" data-t="' + esc(t.id) + '" style="cursor:pointer"><div class="t">' + esc(t.titulo) + '</div>' + (t.notas ? '<div class="d">' + esc(t.notas.slice(0, 160)) + '</div>' : '') + (tags.length ? '<div class="tags">' + tags.join('') + '</div>' : '') + '</div>' +
    '<div class="dir">' + (t.vencimento ? '<span class="data">' + fdata(t.vencimento) + '</span>' + (!feita ? '<span class="chip ' + urg(n) + '">' + rel(n).replace('vence hoje', 'hoje').replace('venceu', 'atrasada,') + '</span>' : '') : '<span class="pp mut">sem data</span>') + '</div></div>';
}
function ligarListas(raiz) {
  $$('[data-p]', raiz).forEach((e) => { e.onclick = () => verPrazo(e.dataset.p); });
  $$('[data-t]', raiz).forEach((e) => { e.onclick = () => editarTarefa(tarefas().find((t) => t.id === e.dataset.t)); });
  $$('[data-tc]', raiz).forEach((e) => { e.onclick = (ev) => { ev.stopPropagation(); alternarTarefa(e.dataset.tc); }; });
}
const vazio = (txt, i) => '<div class="vazio">' + ic(i || 'check') + esc(txt) + '</div>';

// ---------- telas ----------
const VIEWS = {};
// ---------- destaques do Início (25/11/2026) ----------
const nrm = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const LIM_RX = (t) => { t = nrm(t).replace(/indeferi\w*/g, ' x '); return /\b(liminar|tutela) deferida/.test(t) || /\b(liminar|tutela( de urgencia| antecipada| provisoria| de evidencia)?)\b[^.;|]{0,25}\b(deferid|concedid|mantid)/.test(t) || /\b(deferiu|concedeu|deferida|concedida|deferido)\b[^.;|]{0,25}\b(a |o )?(medida )?\b(liminar|tutela|pedido liminar)\b/.test(t) || /\bliminar( ev\.? ?\d+)?:? (suspend|determin|exclu|suspendeu|determinou)/.test(t) || /cumprimento da (liminar|tutela)/.test(t); };
function procLiminar() { const set = new Set(); prazos().forEach((p) => { if (LIM_RX([p.providencia, p.teor, p.intimacao, p.observacoes].join(' | '))) set.add(p.processo); }); return set; }
const PV = (p) => nrm(p.providencia);
const ehCiencia = (p) => /^(ciencia|crp|peticao: nada a requerer)/.test(PV(p)) || /ciencia com renuncia/.test(PV(p).slice(0, 40));
// filtros da aba Prazos (27/11/2026): situação e memorando ou diligências
const SIT_PZ = { PENDENTE: 'A analisar', EM_ELABORACAO: 'Minuta pronta', PROTOCOLADO: 'Protocolado', DAR_CRP: 'Dar CRP', CIENCIA: 'CRP dado' };
const sitPz = (p) => (p.status === 'PENDENTE' && ehCiencia(p) ? 'DAR_CRP' : p.status);
const MD_PZ = { A_ENVIAR: 'Mandar memorando', ENVIADO: 'Memorando enviado', PROTOCOLO: 'Analisar protocolo' };
const mdPz = (p, k) => (k === 'PROTOCOLO' ? p.atend_status === 'A_DESPACHAR' : p.memo_status === k);
const ehDefesa = (p) => /^(contesta|informacoes|impugna|manifestacao sobre (a )?(excecao|impugnacao|embargos)|resposta|defesa)/.test(PV(p));
const semMinuta = (p, h) => p.status === 'PENDENTE' && p.fim && p.fim >= h && p.fim <= addDias(h, 15) && !ehCiencia(p) && !/^a triar/.test(PV(p));
const fimRecesso = (h) => h.slice(0, 4) + '-12-19';
const emRecessoJanela = (h) => h >= h.slice(0, 4) + '-11-15' && h <= fimRecesso(h);
VIEWS.inicio = function () {
  titulo('Início');
  const h = hoje(), ab = prazos().filter(aberto), abAt = ab.filter((p) => !antigo(p));
  const atras = ab.filter((p) => p.fim && p.fim < h), hj = ab.filter((p) => p.fim === h);
  const sem7 = ab.filter((p) => p.fim && p.fim > h && p.fim <= addDias(h, 7));
  const ed = ab.filter((p) => p.ed_cabivel && (!p.ed_prazo || p.ed_prazo >= h));
  const memA = ab.filter((p) => p.memo_status === 'A_ENVIAR'), memE = ab.filter((p) => p.memo_status === 'ENVIADO'), atA = ab.filter((p) => p.atend_status === 'A_DESPACHAR');
    const nome = ((S.eu && S.eu.nome) || '').split(' ')[0];
  const hr = new Date().getHours();
  const kpi = (rot, val, sub, i, cls, go) => '<div class="card kpi ' + (cls || '') + '" data-go="' + go + '"><div class="rot">' + rot + '</div><div class="val">' + val + '</div><div class="sub">' + sub + '</div><div class="ico">' + ic(i, 's') + '</div></div>';
  $('#conteudo').innerHTML = '<div class="ola"><h2>' + (hr < 12 ? 'Bom dia' : hr < 18 ? 'Boa tarde' : 'Boa noite') + (nome ? ', ' + esc(nome) : '') + '</h2><p>' + esc(new Date(dt(h).getTime() + 12 * 36e5).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })) + '</p></div>' +
    layoutInicio(h, ab) +
    '<div class="rodape-app">TJRS 1º e 2º graus · TRF4 1º e 2º graus · Junta de Recursos Fiscais</div>';
  $$('[data-go]').forEach((e) => { e.onclick = () => { const g = e.dataset.go; if (g === 'memo' || g === 'memoA' || g === 'memoE') { if (g !== 'memo') { S.fms = g === 'memoA' ? 'A_ENVIAR' : 'ENVIADO'; S.fmt = ''; LS.set('fmemo', { s: S.fms, t: '' }); } location.hash = '#/memorandos'; return; } if (g === 'aud') { S.fau = 'proximas'; location.hash = '#/audiencias'; return; } if (g === 'cumpr') { S.fc = 'A_EXECUTAR'; location.hash = '#/cumprimentos'; return; } if (g === 'aguard' || e.dataset.sit === 'pendentes') { Object.assign(S.f, { sit: 'pendentes', trib: '', marca: g === 'aguard' ? '' : g, nat: '', peca: '', de: '', ate: '', q: '' }); LS.set('filtros', S.f); location.hash = '#/prazos'; return; } if (g === 'atrasados') { Object.assign(S.fa, { sit: 'abertos', trib: '', marca: '', q: '' }); LS.set('filtrosA', S.fa); location.hash = '#/antigos'; return; } Object.assign(S.f, { sit: 'abertos', trib: '', marca: g, nat: '', peca: '', st: '', md: '', de: '', ate: '', q: '' }); LS.set('filtros', S.f); location.hash = '#/prazos'; }; });
  ligarListas($('#conteudo')); ligarJunta($('#conteudo'));
  $$('[data-o]').forEach((e) => { e.onclick = () => verOrdem(ordensLista().find((o) => o.id === e.dataset.o)); });
};
function destaques(h, ab) {
  const lp = procLiminar(), abComFim = ab.filter((p) => p.fim);
  const lim = new Set(ab.filter((p) => lp.has(p.processo)).map((p) => p.processo));
  const limAb = ab.filter((p) => lp.has(p.processo)), qp = (f) => new Set(limAb.filter(f).map((p) => p.processo)).size;
  const limMA = qp((p) => p.memo_status === 'A_ENVIAR'), limME = qp((p) => p.memo_status === 'ENVIADO'), limAtr = qp((p) => p.memo_status === 'ENVIADO' && p.memo_retorno && p.memo_retorno < h);
  const memA = ab.filter((p) => p.memo_status === 'A_ENVIAR'), memA15 = memA.filter((p) => p.fim && p.fim <= addDias(h, 15));
  const memE = ab.filter((p) => p.memo_status === 'ENVIADO'), memAtr = memE.filter((p) => p.memo_retorno && p.memo_retorno < h);
  const memHoje = memE.filter((p) => p.memo_retorno && p.memo_retorno >= h && p.memo_retorno <= addDias(h, 3));
  const semMin = abComFim.filter((p) => semMinuta(p, h)), semMin5 = semMin.filter((p) => p.fim <= addDias(h, 5));
  const def = abComFim.filter((p) => ehDefesa(p) && p.fim >= h), defSem = def.filter((p) => p.status === 'PENDENTE');
  const crp = abComFim.filter((p) => ehCiencia(p) && p.fim >= h);
  const ag = ab.filter((p) => !p.fim), triar = ab.filter((p) => /^a triar/.test(PV(p)));
  const aProt = abComFim.filter((p) => p.status === 'EM_ELABORACAO' && p.fim >= h && p.fim <= addDias(h, 13));
  const aProtDias = Object.entries(gConta(aProt, (p) => p.fim).reduce((o, x) => (o[x.rot] = x.n, o), {})).sort((a, b) => a[0].localeCompare(b[0]));
  const DSEM = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  const linhasProt = aProtDias.length ? aProtDias.map(([d, n]) => '<span class="ln"><span>' + (d === h ? 'hoje' : d === addDias(h, 1) ? 'amanhã' : DSEM[dt(d).getUTCDay()]) + ' ' + fdata(d).slice(0, 5) + '</span><b>' + n + '</b></span>').join('') : '<span class="ln">nenhuma minuta pendente de protocolo nos próximos 14 dias</span>';
  const ed3 = ab.filter((p) => p.ed_cabivel && p.ed_prazo && p.ed_prazo >= h && p.ed_prazo <= addDias(h, 3));
  const rec = emRecessoJanela(h) ? abComFim.filter((p) => p.fim >= h && p.fim <= fimRecesso(h)) : [];
  const aud = audiencias().filter((a) => a.situacao === 'AGENDADA' && (!a.data || a.data >= h)), aud7 = aud.filter((a) => a.data && a.data <= addDias(h, 7));
  const audProx = aud.filter((a) => a.data).sort((a, b) => String(a.data).localeCompare(String(b.data)))[0];
  const csAt = cumprimentos().filter((c) => c.situacao === 'AGUARDANDO_TRANSITO'), csEx = cumprimentos().filter((c) => c.situacao === 'A_EXECUTAR');
  const vSoma = (l) => l.reduce((x, c) => x + (Number(c.valor) || 0), 0), vSem = (l) => l.filter((c) => !(Number(c.valor) > 0)).length;
  const vTxt = (l) => !l.length ? '' : vSoma(l) > 0 ? ' · ' + fmoeda(vSoma(l)) + (vSem(l) ? ' + ' + vSem(l) + ' sem valor' : '') : ' · valor não estimado';
  const TRIBS = [['TJRS1', 'TJRS 1º grau'], ['TJRS2', 'TJRS 2º grau'], ['TRF41', 'TRF4 1º grau'], ['TRF42', 'TRF4 2º grau'], ['TJSC', 'TJSC']];
  const porTrib = (l) => TRIBS.map((x) => '<span class="ln"><span>' + x[1] + '</span><b>' + l.filter((p) => p.tribunal === x[0]).length + '</b></span>').join('');
  const t = (rot, val, sub, i, cls, go, sit) => { const cor = { bad: '#E5484D', warn: '#D1AE6C', info: '#5B8DEF', ok: '#46A758' }[cls] || '#8B929B'; return '<div class="fase3d dst" data-go="' + go + '"' + (sit ? ' data-sit="' + sit + '"' : '') + ' style="--fc:' + cor + '" title="' + esc(rot) + '"><div class="fh"><i></i><span>' + rot + '</span><a>Ver ›</a></div><div class="fn"><b>' + val + '</b></div>' + (/class="ln"/.test(sub) ? '<div class="fsubs">' + sub + '</div>' : '<div class="fd">' + sub + '</div>') + '</div>'; };
  const hj = ab.filter((p) => p.fim === h);
  // vencimentos dos próximos 10 dias, uma linha por dia (01/12/2026)
  const dias10 = Array.from({ length: 10 }, (_, i) => addDias(h, i)), v10 = ab.filter((p) => p.fim && p.fim >= h && p.fim <= dias10[9]);
  const linhas10 = dias10.map((d) => { const n = v10.filter((p) => p.fim === d).length; return '<span class="ln"' + (n ? '' : ' style="opacity:.55"') + '><span>' + (d === h ? 'hoje' : d === addDias(h, 1) ? 'amanhã' : DSEM[dt(d).getUTCDay()]) + ' ' + fdata(d).slice(0, 5) + '</span><b>' + n + '</b></span>'; }).join('');
  const edA = ab.filter((p) => p.ed_cabivel && (!p.ed_prazo || p.ed_prazo >= h)), atA = ab.filter((p) => p.atend_status === 'A_DESPACHAR');
  return '' +
    t('Próximos 10 dias', v10.length, '<span class="ln">até ' + fdata(addDias(h, 9)) + ' · por dia de vencimento</span>' + linhas10, 'semana', hj.length ? 'bad' : v10.length ? 'warn' : '', '10dias') +
    t('Prazos abertos', ab.length, '<span class="ln">a fazer ou em elaboração</span>' + linhasTrib(ab), 'lista', '', '') +
    t('Embargos de declaração', edA.length, 'cabíveis e no prazo', 'ed', edA.length ? 'info' : '', 'ed') +
    t('Memorandos', memA.length + memE.length, memA.length + ' a enviar · ' + memE.length + ' aguardando' + (atA.length ? ' · ' + atA.length + ' Atendenet' : ''), 'memo', '', 'memo') +
    t('Liminar deferida', lim.size, '<span class="ln">' + limMA + ' com memorando a enviar</span><span class="ln">' + limME + ' com memorando aguardando retorno' + (limAtr ? ' (' + limAtr + ' atrasado' + (limAtr > 1 ? 's' : '') + ')' : '') + '</span>', 'alerta', lim.size ? 'bad' : '', 'liminar') +
    t('Minutas a protocolar', aProt.length, '<span class="ln">em elaboração, vencendo em até 14 dias</span>' + linhasProt, 'doc', aProt.some((p) => p.fim <= addDias(h, 2)) ? 'bad' : aProt.length ? 'warn' : '', 'protocolar') +
    t('Memorandos a enviar', memA.length, memA15.length + ' com prazo em até 15 dias', 'memo', memA15.length ? 'bad' : memA.length ? 'warn' : '', 'memoA') +
    t('Peças sem minuta', semMin.length, '<span class="ln">' + semMin5.length + ' vencem em até 5 dias · janela 15 dias</span>' + porTrib(semMin), 'doc', semMin5.length ? 'bad' : semMin.length ? 'warn' : '', 'semminuta') +
    t('Defesas em aberto', def.length, def.length ? defSem.length + ' sem minuta (contestação, informações, impugnação)' : 'contestação, informações, impugnação', 'martelo', defSem.length ? 'warn' : '', 'defesa') +
    t('Ciência / CRP a dar', crp.length, 'prazos abertos sem peça – liberar logo', 'check', crp.length ? 'info' : '', 'crp') +
    (ed3.length ? t('ED em até 3 dias', ed3.length, 'embargos de declaração vencendo', 'ed', 'bad', 'ed') : '') +
    (rec.length ? t('Até o recesso', rec.length, 'vencem até ' + fdata(fimRecesso(h)) + ' (recesso 20/12 a 20/01)', 'agenda', 'warn', 'recesso') : '') +
    t('Aguardando abertura', ag.length, '<span class="ln">' + (triar.length ? triar.length + ' ainda a triar' : 'intimações expedidas, sem prazo') + '</span>' + linhasTrib(ag), 'hoje', triar.length ? 'warn' : '', 'aguard', 'pendentes') +
    t('Audiências e perícias', aud.length, aud.length ? 'agendadas · ' + aud7.length + ' nos próximos 7 dias' + (audProx ? ' · próxima ' + fdata(audProx.data) : '') : 'nenhuma agendada', 'agenda', aud7.length ? 'warn' : '', 'aud') +
    t('Honorários a executar', csAt.length + csEx.length, '<span class="ln"><span>Aguardando trânsito em julgado</span><b>' + csAt.length + '</b></span><span class="ln"><span>Prontos para executar' + vTxt(csEx) + '</span><b>' + csEx.length + '</b></span>', 'martelo', csEx.length ? 'info' : '', 'cumpr') +
    '';
}
document.head.insertAdjacentHTML('beforeend', '<style>.kpis.dest{grid-template-columns:repeat(auto-fill,minmax(205px,1fr))!important}.kpis.dest .kpi .sub{white-space:normal;line-height:1.35}.kpis.dest .kpi .sub .ln{display:flex;justify-content:space-between;gap:8px}.kpis.dest .kpi .sub .ln b{color:var(--txt);font-weight:650}.kpis.k5{grid-template-columns:repeat(5,minmax(0,1fr))!important}@media(max-width:1100px){.kpis.k5{grid-template-columns:repeat(3,minmax(0,1fr))!important}}@media(max-width:760px){.kpis.k5{grid-template-columns:repeat(2,minmax(0,1fr))!important}}@media(max-width:760px){.kpis.dest{grid-template-columns:repeat(2,minmax(0,1fr))!important}}</style>');
VIEWS.prazos = function () { telaPrazos(false); };
VIEWS.antigos = function () { telaPrazos(true); };
const NATUREZAS = [
  [/cumprimento.*fazenda|contra a fazenda/, 'Cumprimento de sentença contra a Fazenda'], [/cumprimento/, 'Cumprimento de sentença'],
  [/embargos (a|de) execucao|embargos do devedor/, 'Embargos à execução'], [/embargos de terceiro/, 'Embargos de terceiro'],
  [/execucao fiscal/, 'Execução fiscal'], [/execucao/, 'Execução de título'], [/mandado de seguranca/, 'Mandado de segurança'],
  [/jefp|juizado especial|recurso inominado|uniformizacao/, 'Juizado Especial da Fazenda Pública'], [/procedimento comum|ordinaria/, 'Procedimento comum'],
  [/apelacao/, 'Apelação'], [/agravo/, 'Agravo'], [/especial|extraordinario/, 'Recurso especial / extraordinário'], [/rescisoria/, 'Ação rescisória'],
  [/carta de ordem|carta precatoria/, 'Carta de ordem / precatória'], [/precatorio/, 'Precatório'], [/reclamacao/, 'Reclamação'], [/restauracao/, 'Restauração de autos']
];
function natureza(p) {
  const c = String(p.classe || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  if (!c) return 'Não informada';
  const r = NATUREZAS.find((x) => x[0].test(c)); if (r) return r[1];
  const t = String(p.classe).trim().toLowerCase(); return t.charAt(0).toUpperCase() + t.slice(1);
}
const PECAS = [
  [/^a triar/, 'A triar'],
  [/^ciencia|^peticao: nada a requerer|^cadastrar procurador/, 'Ciência / CRP'],
  [/^contrarraz.*(especial|extraordin)/, 'Contrarrazões a REsp / RE'],
  [/^contrarraz.*apela/, 'Contrarrazões de apelação'],
  [/^contrarraz.*agravo/, 'Contrarrazões de agravo'],
  [/^contrarraz.*embargos de decl/, 'Contrarrazões aos embargos de declaração'],
  [/^contrarraz/, 'Contrarrazões (JEFP / outras)'],
  [/^(avaliar )?apela/, 'Apelação'],
  [/^agravo de instrumento/, 'Agravo de instrumento'],
  [/^agravo interno/, 'Agravo interno'],
  [/^embargos de decl/, 'Embargos de declaração'],
  [/^recurso inominado/, 'Recurso inominado'],
  [/^(avaliar )?recurso (especial|extraordin)/, 'Recurso especial / extraordinário'],
  [/^contesta/, 'Contestação'],
  [/^informacoes da autoridade/, 'Informações em mandado de segurança'],
  [/exce(cao|coes) de pre-?executividade/, 'Impugnação à exceção de pré-executividade'],
  [/^impugnacao aos embargos/, 'Impugnação aos embargos'],
  [/cumprimento de sentenca/, 'Impugnação ao cumprimento de sentença'],
  [/\brpv\b|requisicao de pagamento|precatorio/, 'RPV / precatório'],
  [/provas/, 'Especificação de provas'],
  [/perit|pericia/, 'Perícia'],
  [/custas|emolumentos/, 'Custas'],
  [/prosseguimento|prosseguir|suspensao|diligencia|penhora|demonstrativo|calculo|somatorio|planilha/, 'Manifestação sobre o prosseguimento']
];
function peca(p) {
  const c = String(p.providencia || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  if (!c) return 'Não informada';
  const r = PECAS.find((x) => x[0].test(c)); return r ? r[1] : 'Outras manifestações';
}
const PROSSEG = (p) => {
  const n = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const pv = n(p.providencia), te = n(p.teor) + ' ' + n(p.intimacao) + ' ' + n(p.observacoes);
  if (/^(ciencia|crp|cadastrar|contrarraz)/.test(pv)) return false;
  return /^(manifestacao sobre o prosseguimento|pedido de prosseguimento)|requerer prosseguimento/.test(pv) || /(diga|dizer)\b[^.;]{0,30}sobre o prosseguimento|diga (o|a) exequente|manifeste-se (o|a) exequente/.test(te);
};
function telaPrazos(ant) {
  titulo(ant ? 'Prazos antigos' : 'Prazos');
  const h = hoje(), f = ant ? S.fa : S.f, chF = ant ? 'filtrosA' : 'filtros', rr = () => (ant ? VIEWS.antigos() : VIEWS.prazos());
  const universo = prazos().filter((p) => antigo(p) === ant);
  if (!ant && !['abertos', 'pendentes'].includes(f.sit)) f.sit = 'abertos';
  const porSit = (p) => !ant ? (f.sit === 'pendentes' ? aberto(p) && !p.fim : aberto(p) && !!p.fim) : f.sit === 'abertos' ? aberto(p) : f.sit === 'concluidos' ? ['PROTOCOLADO', 'CIENCIA'].includes(p.status) : f.sit === 'arquivados' ? p.status === 'ARQUIVADO' : true;
  const base = universo.filter(porSit);
  if (ant) base.sort((a, b) => String(b.fim).localeCompare(String(a.fim)) || String(a.processo).localeCompare(String(b.processo)));
  const MARCAS = ant ? {
    semana: ['Últimos 7 dias', (p) => p.fim >= addDias(h, -7)], mes: ['Últimos 30 dias', (p) => p.fim >= addDias(h, -30)],
    prosseg: ['Diga sobre o prosseguimento', PROSSEG], ed: ['Com ED', (p) => p.ed_cabivel], memoenv: ['Enviar memorando', (p) => p.memo_status === 'A_ENVIAR'], memorec: ['Memorando a receber', (p) => p.memo_status === 'ENVIADO']
  } : {
    hoje: ['Hoje', (p) => p.fim === h], '7dias': ['7 dias', (p) => p.fim && p.fim >= h && p.fim <= addDias(h, 7)], '10dias': ['10 dias', (p) => p.fim && p.fim >= h && p.fim <= addDias(h, 9)],
    protocolar: ['Minutas a protocolar (14 dias)', (p) => p.status === 'EM_ELABORACAO' && p.fim && p.fim >= h && p.fim <= addDias(h, 13)], liminar: ['Liminar deferida', ((lp) => (p) => lp.has(p.processo))(procLiminar())], semminuta: ['Sem minuta (15 dias)', (p) => semMinuta(p, h)], defesa: ['Defesas', ehDefesa], crp: ['Ciência / CRP', ehCiencia], triar: ['A triar', (p) => /^a triar/.test(PV(p))], recesso: ['Até o recesso', (p) => p.fim && p.fim >= h && p.fim <= fimRecesso(h)],
    prosseg: ['Diga sobre o prosseguimento', PROSSEG], ed: ['Com ED', (p) => p.ed_cabivel], memoenv: ['Enviar memorando', (p) => p.memo_status === 'A_ENVIAR'], memorec: ['Memorando a receber', (p) => p.memo_status === 'ENVIADO']
  };
  if (f.marca && !MARCAS[f.marca]) f.marca = '';
  const q = f.q.trim().toLowerCase();
  const T = { trib: (p) => !f.trib || p.tribunal === f.trib, nat: (p) => !f.nat || natureza(p) === f.nat, peca: (p) => !f.peca || peca(p) === f.peca,
    per: (p) => (!f.de || (p.fim && p.fim >= f.de)) && (!f.ate || (p.fim && p.fim <= f.ate)), marca: (p) => !f.marca || !MARCAS[f.marca] || MARCAS[f.marca][1](p),
    st: (p) => !f.st || sitPz(p) === f.st, md: (p) => !f.md || mdPz(p, f.md),
    q: (p) => !q || [p.processo, p.parte, p.classe, p.providencia, p.intimacao, p.orgao, p.memo_secretaria, p.memo_numero, p.observacoes].join(' ').toLowerCase().includes(q) };
  const passa = (p, sem) => Object.keys(T).every((k) => k === sem || T[k](p));
  const semNat = base.filter((p) => passa(p, 'nat')), semPeca = base.filter((p) => passa(p, 'peca'));
  const nats = {}; semNat.forEach((p) => { const n = natureza(p); nats[n] = (nats[n] || 0) + 1; });
  if (f.nat && !nats[f.nat]) nats[f.nat] = 0;
  const pcs = {}; semPeca.forEach((p) => { const n = peca(p); pcs[n] = (pcs[n] || 0) + 1; });
  if (f.peca && !pcs[f.peca]) pcs[f.peca] = 0;
  const lista = base.filter((p) => passa(p));
  const cnt = (fn, sem) => base.filter((p) => passa(p, sem) && fn(p)).length;
  const filtrado = !!(f.st || f.md || f.trib || f.marca || f.nat || f.peca || f.de || f.ate || (f.q || '').trim() || f.sit !== (ant ? 'todos' : 'abertos'));
  const bt = (grp, val, txt, n) => '<button data-' + grp + '="' + val + '" class="' + (f[grp] === val ? 'on' : '') + '">' + txt + (n !== undefined ? '<span class="n">' + n + '</span>' : '') + '</button>';
  const vis = ['tabela', 'calendario'].includes(S.vis) ? S.vis : 'lista';
  $('#conteudo').classList.toggle('largo', vis !== 'lista');
  $('#conteudo').innerHTML = '<div class="barra"><label class="busca">' + ic('busca', 's') + '<input id="q" placeholder="Buscar processo, parte, peça, secretaria…" value="' + esc(f.q) + '"></label>' +
    '<div class="seg" role="group" aria-label="Formato">' + [['lista', 'Lista', 'lista'], ['tabela', 'Tabela', 'tabela'], ['calendario', 'Calendário', 'hoje']].map((o) => '<button data-vis="' + o[0] + '" class="' + (vis === o[0] ? 'on' : '') + '" title="Ver em ' + o[1].toLowerCase() + '">' + ic(o[2], 's') + '<span>' + o[1] + '</span></button>').join('') + '</div></div>' +
    '<div class="filtros">' + (ant ? bt('sit', 'abertos', 'Não cumpridos', universo.filter(aberto).length) + bt('sit', 'concluidos', 'Concluídos') + bt('sit', 'arquivados', 'Arquivados') + bt('sit', 'todos', 'Todos')
      : bt('sit', 'abertos', 'Abertos', universo.filter((p) => aberto(p) && p.fim).length) + bt('sit', 'pendentes', 'Pendente de intimação', universo.filter((p) => aberto(p) && !p.fim).length)) +
    '<span class="sep"></span>' + bt('trib', '', 'Todos os tribunais') + Object.keys(TRIB).map((k) => bt('trib', k, logoT(k) + TRIB_CURTO[k], cnt((p) => p.tribunal === k, 'trib'))).join('') + '</div>' +
    '<div class="filtros" style="margin-top:-4px">' + bt('marca', '', 'Sem filtro') + Object.keys(MARCAS).map((k) => bt('marca', k, MARCAS[k][0], cnt(MARCAS[k][1], 'marca'))).join('') + '</div>' +
    '<div class="f-linha"><label class="f-nat">Natureza da ação<select class="sel" id="fnat"><option value="">Todas (' + semNat.length + ')</option>' + Object.keys(nats).sort((a, b) => nats[b] - nats[a] || a.localeCompare(b)).map((n) => '<option value="' + esc(n) + '"' + (f.nat === n ? ' selected' : '') + '>' + esc(n) + ' (' + nats[n] + ')</option>').join('') + '</select></label>' +
    '<label class="f-nat f-peca">Peça a elaborar<select class="sel" id="fpeca"><option value="">Todas (' + semPeca.length + ')</option>' + Object.keys(pcs).sort((a, b) => pcs[b] - pcs[a] || a.localeCompare(b)).map((n) => '<option value="' + esc(n) + '"' + (f.peca === n ? ' selected' : '') + '>' + esc(n) + ' (' + pcs[n] + ')</option>').join('') + '</select></label>' +
    '<label class="f-nat f-st">Situação<select class="sel" id="fst"><option value="">Todas (' + cnt(() => true, 'st') + ')</option>' + Object.keys(SIT_PZ).map((k) => '<option value="' + k + '"' + (f.st === k ? ' selected' : '') + '>' + SIT_PZ[k] + ' (' + cnt((p) => sitPz(p) === k, 'st') + ')</option>').join('') + '</select></label>' +
    '<label class="f-nat f-st">Memorando ou diligências<select class="sel" id="fmd"><option value="">Todos (' + cnt(() => true, 'md') + ')</option>' + Object.keys(MD_PZ).map((k) => '<option value="' + k + '"' + (f.md === k ? ' selected' : '') + '>' + MD_PZ[k] + ' (' + cnt((p) => mdPz(p, k), 'md') + ')</option>').join('') + '</select></label>' +
    '<span class="f-per"><span class="f-rot">Prazo fatal</span> de <input type="date" class="sel" data-fper="de" value="' + esc(f.de || '') + '"> até <input type="date" class="sel" data-fper="ate" value="' + esc(f.ate || '') + '">' +
    '<span class="f-rap">' + (ant ? [[7, 'Últimos 7 dias'], [15, '15 dias'], [30, '30 dias']] : [[3, '3 dias'], [7, '7 dias'], [15, '15 dias'], [30, '30 dias']]).map((o) => '<button type="button" class="btn sm fant" data-fdias="' + o[0] + '">' + o[1] + '</button>').join('') + '<label class="f-ndias" title="' + (ant ? 'Vencidos nos últimos N dias' : 'Vencendo nos próximos N dias') + '">' + (ant ? 'últimos' : 'próximos') + ' <input type="number" min="0" max="999" class="sel" data-fndias placeholder="N"> dias</label></span></span>' +
    (filtrado ? '<button type="button" class="btn sm" data-flimpa>' + ic('x', 's') + '<span>Limpar filtros</span></button>' : '') + '</div>' +
    (!lista.length ? '<div class="card">' + vazio(universo.length ? 'Nenhum prazo com esses filtros.' + (filtrado ? ' Use "Limpar filtros" para ver todos.' : '') : ant ? 'Nenhum prazo antigo ainda.' : 'Nenhum prazo cadastrado ainda.', ant ? 'arquivo' : 'prazo') + '</div>'
      : vis === 'calendario' ? calendarioPrazos(lista) : vis === 'tabela' ? tabelaPrazos(lista) : '<div class="card"><div class="lista">' + lista.map(itemPrazo).join('') + '</div></div>') +
    '<p class="pp mut" style="margin:10px 2px">' + lista.length + ' prazo(s)' + (ant ? ' · prazos cujo dia do vencimento já terminou' : ' · os vencidos passam automaticamente para <a href="#/antigos">Prazos antigos</a>') + '</p>';
  $$('[data-vis]').forEach((b) => { b.onclick = () => { S.vis = b.dataset.vis; LS.set('vis', S.vis); rr(); }; });
  $$('[data-cal]').forEach((b) => { b.onclick = () => { const v = b.dataset.cal; S.calMes = v === 'hoje' ? hoje().slice(0, 7) : v; S.calDia = v === 'hoje' ? hoje() : ''; rr(); }; });
  $$('[data-dia]').forEach((c) => { c.onclick = () => { S.calDia = S.calDia === c.dataset.dia ? '' : c.dataset.dia; rr(); const a = $('#cal-dia'); if (a && S.calDia) a.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }; });
  $$('th[data-oc]').forEach((th) => { th.onclick = () => { const c = th.dataset.oc; S.ord = { c, d: S.ord.c === c ? -S.ord.d : 1 }; LS.set('ord', S.ord); rr(); }; });
  $$('[data-sit],[data-trib],[data-marca]').forEach((b) => { b.onclick = () => { const g = b.dataset.sit !== undefined ? 'sit' : b.dataset.trib !== undefined ? 'trib' : 'marca'; f[g] = b.dataset[g]; LS.set(chF, f); rr(); }; });
  $('#fnat').onchange = (e) => { f.nat = e.target.value; LS.set(chF, f); rr(); };
  $('#fpeca').onchange = (e) => { f.peca = e.target.value; LS.set(chF, f); rr(); };
  $('#fst').onchange = (e) => { f.st = e.target.value; LS.set(chF, f); rr(); };
  $('#fmd').onchange = (e) => { f.md = e.target.value; LS.set(chF, f); rr(); };
  $$('[data-fper]').forEach((i) => { i.onchange = () => { f[i.dataset.fper] = i.value || ''; if (f.de && f.ate && f.de > f.ate) { const t = f.de; f.de = f.ate; f.ate = t; } LS.set(chF, f); rr(); }; });
  const porDias = (n) => { n = Math.max(0, Math.min(999, Math.round(+n || 0))); if (ant) { f.de = addDias(h, -n); f.ate = addDias(h, -1); } else { f.de = h; f.ate = addDias(h, n); } LS.set(chF, f); rr(); };
  $$('[data-fdias]').forEach((b) => { b.onclick = () => porDias(b.dataset.fdias); });
  const nd = $('[data-fndias]'); if (nd) nd.onkeydown = (e) => { if (e.key === 'Enter' && nd.value !== '') porDias(nd.value); }, nd.onchange = () => { if (nd.value !== '') porDias(nd.value); };
  const lp = $('[data-flimpa]'); if (lp) lp.onclick = () => { Object.assign(f, { sit: ant ? 'todos' : 'abertos', trib: '', marca: '', nat: '', peca: '', st: '', md: '', de: '', ate: '', q: '' }); LS.set(chF, f); rr(); };
  const qi = $('#q'); let tm;
  qi.oninput = () => { clearTimeout(tm); tm = setTimeout(() => { f.q = qi.value; LS.set(chF, f); const pos = qi.selectionStart; rr(); const n = $('#q'); n.focus(); n.setSelectionRange(pos, pos); }, 250); };
  ligarListas($('#conteudo'));
};
const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
function calendarioPrazos(lista) {
  const h = hoje();
  const mes = /^\d{4}-\d{2}$/.test(S.calMes || '') ? S.calMes : h.slice(0, 7);
  const [a, m] = mes.split('-').map(Number);
  const ant = m === 1 ? (a - 1) + '-12' : a + '-' + String(m - 1).padStart(2, '0');
  const prx = m === 12 ? (a + 1) + '-01' : a + '-' + String(m + 1).padStart(2, '0');
  const porDia = {};
  lista.forEach((p) => { if (p.fim) (porDia[p.fim] = porDia[p.fim] || []).push(p); });
  const nDias = new Date(Date.UTC(a, m, 0)).getUTCDate();
  const ini = (new Date(Date.UTC(a, m - 1, 1)).getUTCDay() + 6) % 7;
  const ordT = Object.keys(TRIB);
  let cel = '';
  for (let i = 0; i < ini; i++) cel += '<div class="cal-d vaz"></div>';
  let totMes = 0;
  for (let d = 1; d <= nDias; d++) {
    const k = mes + '-' + String(d).padStart(2, '0');
    const ps = porDia[k] || [];
    totMes += ps.length;
    const c = {}; ps.forEach((p) => { c[p.tribunal] = (c[p.tribunal] || 0) + 1; });
    const venc = k < h && ps.some(aberto);
    const mP = ps.filter((p) => p.memo_status === 'A_ENVIAR').length, mE = ps.filter((p) => p.memo_status === 'ENVIADO' || p.memo_status === 'RESPONDIDO').length;
    const aP = ps.filter((p) => p.atend_status === 'A_DESPACHAR').length, aD = ps.filter((p) => p.atend_status === 'DESPACHADO').length;
    const atD = (aP ? '<span class="cal-m pend" title="' + aP + ' protocolo(s) a despachar no Atendenet">' + ic('enviar') + '<span class="cal-ms">Atend.</span><b>' + aP + '</b></span>' : '') + (aD ? '<span class="cal-m env" title="' + aD + ' protocolo(s) despachado(s) no Atendenet">' + ic('enviar') + '<span class="cal-ms">Atend.</span><b>' + aD + '</b></span>' : '');
    const memoD = (mP ? '<span class="cal-m pend" title="' + mP + ' memorando(s) a enviar">' + ic('memo') + '<span class="cal-ms">Memo</span><b>' + mP + '</b></span>' : '') + (mE ? '<span class="cal-m env" title="' + mE + ' memorando(s) enviado(s)">' + ic('memo') + '<span class="cal-ms">Memo</span><b>' + mE + '</b></span>' : '');
    const fds = (ini + d - 1) % 7 >= 5;
    cel += '<div class="cal-d' + (k === h ? ' hj' : '') + (fds ? ' fds' : '') + (venc ? ' venc' : '') + (ps.length ? ' tem clic' : '') + (S.calDia === k ? ' sel' : '') + '"' + (ps.length ? ' data-dia="' + k + '" title="' + ps.length + ' prazo(s) em ' + fdata(k) + '"' : '') + '><span class="cal-n">' + d + '</span>' + memoD + atD +
      ordT.filter((t) => c[t]).map((t) => '<span class="cal-t" title="' + esc(TRIB[t]) + '">' + logoT(t) + '<span class="cal-s">' + esc(TRIB_CURTO[t]) + '</span>' + (/[12]$/.test(t) ? '<span class="cal-gr">' + t.slice(-1) + 'º</span>' : '') + '<b>' + c[t] + '</b></span>').join('') + '</div>';
  }
  const fim = (ini + nDias) % 7; if (fim) for (let i = fim; i < 7; i++) cel += '<div class="cal-d vaz"></div>';
  const doDia = S.calDia && S.calDia.startsWith(mes) ? (porDia[S.calDia] || []) : [];
  return '<div class="card cal"><div class="cal-top"><button class="btn fant ico sm" data-cal="' + ant + '" title="Mês anterior">‹</button><b>' + MESES[m - 1] + ' de ' + a + '</b><button class="btn fant ico sm" data-cal="' + prx + '" title="Próximo mês">›</button><span class="cal-tot pp mut">' + totMes + ' prazo(s) no mês</span><button class="btn sm" data-cal="hoje">Hoje</button></div>' +
    '<div class="cal-g">' + ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map((x) => '<div class="cal-w">' + x + '</div>').join('') + cel + '</div></div>' +
    (doDia.length ? '<div class="sec-tit" id="cal-dia">Prazos de ' + fdata(S.calDia, true) + ' <span class="bdg">' + doDia.length + '</span></div><div class="card"><div class="lista">' + doDia.map(itemPrazo).join('') + '</div></div>' : '');
}
async function copiarPrompt(p) { try { await navigator.clipboard.writeText(p.prompt_minutaia || ''); toast('Prompt copiado.'); } catch (e) { toast('Não foi possível copiar.', true); } }
document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-cpp]'); if (!b) return; e.stopPropagation(); e.preventDefault(); const p = ((S.dados && S.dados.prazos) || []).find((x) => x.id === b.dataset.cpp); if (p) copiarPrompt(p); }, true);
document.head.insertAdjacentHTML('beforeend', '<style>.f-linha{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;margin:-4px 0 12px}.f-nat{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--mut)}.f-nat .sel{width:auto;min-width:200px;max-width:320px;padding:5px 8px;font-size:13px}.f-per{display:inline-flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:12px;color:var(--mut)}.f-per .f-rot{font-weight:600}.f-per input[type=date].sel{width:auto;padding:4px 6px;font-size:13px}.f-rap{display:inline-flex;flex-wrap:wrap;gap:4px;align-items:center}.f-rap .btn.sm{height:28px;padding:0 9px;font-size:12px}.f-ndias{display:inline-flex;align-items:center;gap:4px}.f-ndias input.sel{width:62px;padding:4px 6px;font-size:13px}@media(min-width:761px){.filtros{flex-wrap:wrap;overflow:visible}}@media(max-width:760px){.f-nat,.f-per{width:100%}.f-nat .sel{flex:1;min-width:0;max-width:none}}</style>');
document.head.insertAdjacentHTML('beforeend', '<style>.cal-m{display:inline-flex;align-items:center;gap:3px;width:max-content;max-width:100%;font-size:11px;font-weight:700;padding:1px 6px;border-radius:7px;line-height:1.5}.cal-m svg.i{width:13px;height:13px}.cal-m.pend{background:var(--bad-soft);color:var(--bad);border:1px solid var(--bad)}.cal-m.env{background:var(--ok-soft);color:var(--ok);border:1px solid var(--ok)}@media(max-width:760px){.cal-m{padding:0 3px;font-size:10px}.cal-m .cal-ms{display:none}}</style>');
document.head.insertAdjacentHTML('beforeend', '<style>.pr-cel{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;font-size:12px;line-height:1.35;min-width:240px;max-width:380px}.pr-cp{margin-top:4px}.pr-li{font-size:12px;line-height:1.35;margin-top:4px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.pr-det{white-space:pre-wrap;font-size:13px;line-height:1.45;margin-bottom:6px}</style>');
const COLS = [
  { c: 'fim', t: 'Prazo', v: (p) => p.fim || '9999' },
  { c: 'tribunal', t: 'Tribunal', v: (p) => p.tribunal },
  { c: 'processo', t: 'Processo', v: (p) => p.processo },
  { c: 'parte', t: 'Parte', v: (p) => (p.parte || '').toLowerCase() },
  { c: 'classe', t: 'Classe', v: (p) => (p.classe || '').toLowerCase() },
  { c: 'providencia', t: 'Providência', v: (p) => (p.providencia || '').toLowerCase() },
  { c: 'prompt', t: 'Prompt MinutaIA', v: (p) => (p.prompt_minutaia || '~').toLowerCase() },
  { c: 'status', t: 'Situação', v: (p) => Object.keys(STATUS).indexOf(p.status) },
  { c: 'ed', t: 'Embargos de declaração', v: (p) => p.ed_cabivel ? (p.ed_prazo || '0') : '~' },
  { c: 'memo', t: 'Memorando ou diligências', v: (p) => ({ A_ENVIAR: 0, ENVIADO: 1, RESPONDIDO: 2 }[p.memo_status] ?? 3) },
  { c: 'retorno', t: 'Retorno memo', v: (p) => p.memo_status && p.memo_status !== 'NAO' ? (p.memo_retorno || (p.fim ? addDias(p.fim, -7) : '9999')) : '~' }
];
function tabelaPrazos(lista) {
  const col = COLS.find((x) => x.c === S.ord.c) || COLS[0], d = S.ord.d || 1;
  const l = lista.slice().sort((a, b) => { const x = col.v(a), y = col.v(b); return (x < y ? -1 : x > y ? 1 : 0) * d || String(a.fim || '9').localeCompare(String(b.fim || '9')); });
  const th = COLS.map((x) => '<th data-oc="' + x.c + '" class="' + (x.c === col.c ? 'ord' : '') + '">' + x.t + (x.c === col.c ? '<span class="seta">' + (d > 0 ? '▲' : '▼') + '</span>' : '') + '</th>').join('');
  const linhas = l.map((p) => {
    const n = dias(p.fim), u = aberto(p) ? urg(n) : 'ok';
    const ret = p.memo_retorno || (p.fim ? addDias(p.fim, -7) : null);
    const temMemo = p.memo_status && p.memo_status !== 'NAO';
    return '<tr data-p="' + esc(p.id) + '" class="u-' + (u || 'n') + '">' +
      '<td class="nw"><span class="dot ' + u + '"></span><b>' + fdata(p.fim) + '</b>' + (p.fim && aberto(p) ? '<div class="pp ' + (u ? 'c-' + u : 'mut') + '">' + rel(n) + '</div>' : '') + '</td>' +
      '<td class="nw"><span class="chip nav">' + logoT(p.tribunal) + esc(TRIB_CURTO[p.tribunal] || p.tribunal) + '</span></td>' +
      '<td class="nw num">' + esc(p.processo) + '</td>' +
      '<td class="lg">' + esc(p.parte || '—') + '</td>' +
      '<td class="md">' + esc(p.classe || '—') + '</td>' +
      '<td class="xl">' + esc(p.providencia || p.intimacao || '—') + '</td>' +
      '<td class="xl">' + (p.prompt_minutaia ? '<div class="pr-cel" title="' + esc(p.prompt_minutaia) + '">' + esc(p.prompt_minutaia) + '</div><button class="btn sm pr-cp" data-cpp="' + esc(p.id) + '">Copiar</button>' : '<span class="mut">—</span>') + '</td>' +
      '<td class="nw"><span class="chip ' + (sitPz(p) === 'DAR_CRP' ? 'warn' : p.status === 'EM_ELABORACAO' ? 'info' : aberto(p) ? '' : 'ok') + '">' + esc(SIT_PZ[sitPz(p)] || STATUS[p.status] || p.status) + '</span></td>' +
      '<td class="nw">' + (p.ed_cabivel ? '<span class="chip ouro">Sim' + (p.ed_prazo ? ' · até ' + fdata(p.ed_prazo) : '') + '</span>' : '<span class="mut">Não</span>') + '</td>' +
      '<td class="md">' + (temMemo ? '<span class="chip ' + (p.memo_status === 'RESPONDIDO' ? 'ok' : p.memo_status === 'A_ENVIAR' ? 'warn' : 'info') + '">' + esc(MD_PZ[p.memo_status] || MEMO[p.memo_status].split(' –')[0]) + '</span>' + (p.memo_numero ? '<div class="pp"><b>Memo ' + esc(p.memo_numero) + '</b></div>' : '') + (p.memo_secretaria ? '<div class="pp mut">' + esc(p.memo_secretaria) + '</div>' : '') : '') +
        (p.atend_status === 'A_DESPACHAR' ? '<div><span class="chip bad">Analisar protocolo</span></div>' : '') + (!temMemo && p.atend_status !== 'A_DESPACHAR' ? '<span class="mut">Não</span>' : '') + '</td>' +
      '<td class="nw">' + (temMemo ? fdata(ret) : '<span class="mut">—</span>') + '</td></tr>';
  }).join('');
  return '<div class="card tab-wrap"><table class="tab"><thead><tr>' + th + '</tr></thead><tbody>' + linhas + '</tbody></table></div>';
}
VIEWS.tarefas = function () {
  titulo('Tarefas');
  const lista = tarefas().filter((t) => S.ft === 'todas' || (S.ft === 'abertas' ? t.status === 'ABERTA' : t.status === 'FEITA'));
  const bt = (v, t, n) => '<button data-ft="' + v + '" class="' + (S.ft === v ? 'on' : '') + '">' + t + (n !== undefined ? '<span class="n">' + n + '</span>' : '') + '</button>';
  $('#conteudo').innerHTML = '<div class="barra"><label class="busca">' + ic('mais2', 's') + '<input id="rapida" placeholder="Nova tarefa rápida – digite e tecle Enter"></label></div>' +
    '<div class="filtros">' + bt('abertas', 'Abertas', tarefas().filter((t) => t.status === 'ABERTA').length) + bt('feitas', 'Feitas (30 dias)') + bt('todas', 'Todas') + '</div>' +
    '<div class="card"><div class="lista">' + (lista.map(itemTarefa).join('') || vazio(S.ft === 'abertas' ? 'Nenhuma tarefa aberta.' : 'Nada por aqui.', 'tarefa')) + '</div></div>';
  $$('[data-ft]').forEach((b) => { b.onclick = () => { S.ft = b.dataset.ft; VIEWS.tarefas(); }; });
  $('#rapida').onkeydown = async (e) => {
    if (e.key !== 'Enter' || !e.target.value.trim()) return;
    const titulo = e.target.value.trim(); e.target.disabled = true;
    try { const t = await api('tarefa_salvar', { tarefa: { titulo } }); substituir(S.dados.tarefas, t); ordenar(); VIEWS.tarefas(); badges(); toast('Tarefa criada.'); $('#rapida').focus(); }
    catch (err) { toast(err.message, true); e.target.disabled = false; }
  };
  ligarListas($('#conteudo'));
};
function memorandosAntigo() {
  titulo('Memorandos');
  const todos = prazos().filter((p) => aberto(p) && p.memo_status && p.memo_status !== 'NAO');
  const SF = { pendentes: ['Pendentes', (p) => p.memo_status !== 'RESPONDIDO'], A_ENVIAR: ['A enviar', (p) => p.memo_status === 'A_ENVIAR'], ENVIADO: ['Aguardando retorno', (p) => p.memo_status === 'ENVIADO'], RESPONDIDO: ['Respondidos', (p) => p.memo_status === 'RESPONDIDO'], todos: ['Todos', () => true] };
  if (!SF[S.fms]) S.fms = 'pendentes';
  if (S.fmt && !MEMO_TIPO[S.fmt]) S.fmt = '';
  const porSit = todos.filter(SF[S.fms][1]);
  const bs = (v) => '<button data-fms="' + v + '" class="' + (S.fms === v ? 'on' : '') + '">' + SF[v][0] + '<span class="n">' + todos.filter(SF[v][1]).length + '</span></button>';
  const bt = (v, t, n) => '<button data-fmt="' + v + '" class="' + ((S.fmt || '') === v ? 'on' : '') + '">' + t + '<span class="n">' + n + '</span></button>';
  const ordem = { A_ENVIAR: 0, ENVIADO: 1, RESPONDIDO: 2 };
  const ret = (p) => String(p.memo_retorno || p.fim || '9');
  const secoes = Object.keys(MEMO_TIPO).filter((k) => !S.fmt || S.fmt === k).map((k) => {
    const l = porSit.filter((p) => tipoMemo(p) === k).sort((a, b) => (ordem[a.memo_status] - ordem[b.memo_status]) || ret(a).localeCompare(ret(b)));
    if (!l.length) return '';
    const ae = l.filter((p) => p.memo_status === 'A_ENVIAR').length;
    return '<div class="sec-tit">' + esc(MEMO_TIPO[k][0]) + ' <span class="bdg' + (ae ? ' r' : '') + '">' + l.length + '</span></div><p class="mut pq" style="margin:-4px 2px 8px">' + esc(MEMO_TIPO[k][1]) + (ae ? ' <b style="color:var(--bad)">' + ae + ' a enviar.</b>' : '') + '</p>' +
      '<div class="card"><div class="lista">' + l.map((p) => itemMemo(p)).join('') + '</div></div>';
  }).join('');
  $('#conteudo').innerHTML = '<p class="mut pq" style="margin:14px 2px 0">Pedidos às secretarias municipais, separados pelo tipo de tarefa e vinculados aos prazos abertos. O retorno deve chegar uma semana antes do prazo fatal.</p>' +
    '<div class="filtros">' + Object.keys(SF).map(bs).join('') + '</div>' +
    '<div class="filtros" style="margin-top:-4px">' + bt('', 'Todos os tipos', porSit.length) + Object.keys(MEMO_TIPO).map((k) => [k, porSit.filter((p) => tipoMemo(p) === k).length]).filter((x) => x[1]).map((x) => bt(x[0], MEMO_TIPO[x[0]][0], x[1])).join('') + '</div>' +
    (secoes || '<div class="card" style="margin-top:12px"><div class="lista">' + vazio('Nenhum memorando com esses filtros.', 'memo') + '</div></div>') + blocoAtend();
  $$('[data-fms]').forEach((b) => { b.onclick = () => { S.fms = b.dataset.fms; LS.set('fmemo', { s: S.fms, t: S.fmt || '' }); VIEWS.memorandos(); }; });
  $$('[data-fmt]').forEach((b) => { b.onclick = () => { S.fmt = b.dataset.fmt; LS.set('fmemo', { s: S.fms, t: S.fmt || '' }); VIEWS.memorandos(); }; });
  $$('[data-as]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); mudarAtend(b.dataset.id, b.dataset.as); }; });
  $$('[data-ms]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); mudarMemo(b.dataset.id, b.dataset.ms); }; });
  ligarListas($('#conteudo'));
};
function blocoAtend() {
  const l = prazos().filter((p) => aberto(p) && p.atend_status && p.atend_status !== 'NAO').sort((a, b) => (a.atend_status === 'A_DESPACHAR' ? 0 : 1) - (b.atend_status === 'A_DESPACHAR' ? 0 : 1) || String(a.fim || '9').localeCompare(String(b.fim || '9')));
  const n = l.filter((p) => p.atend_status === 'A_DESPACHAR').length;
  return '<div class="sec-tit">Atendenet – despachar o protocolo administrativo <span class="bdg' + (n ? ' r' : '') + '">' + n + '</span></div><p class="mut pq" style="margin:0 2px 8px">Cumprimentos de sentença contra o Município em que a parte informou protocolo administrativo: não há memorando; despachar no sistema de protocolo municipal (Atendenet).</p><div class="card"><div class="lista">' +
    (l.map((p) => '<div class="item clic" data-p="' + esc(p.id) + '"><span class="dot ' + (p.atend_status === 'DESPACHADO' ? 'ok' : 'bad') + '"></span><div class="mid"><div class="t">' + esc(p.processo) + (p.parte ? ' · ' + esc(p.parte) : '') + '</div><div class="d">' + esc(p.atend_protocolo || 'Protocolo administrativo não informado') + '</div><div class="tags"><span class="chip nav">' + logoT(p.tribunal) + esc(TRIB_CURTO[p.tribunal]) + '</span><span class="chip ' + (p.atend_status === 'DESPACHADO' ? 'ok' : 'bad') + '">' + esc(ATEND[p.atend_status]) + '</span></div></div><div class="dir"><span class="pp mut">prazo</span><span class="data">' + fdata(p.fim) + '</span>' + (p.atend_status === 'A_DESPACHAR' ? '<button class="btn sm" data-as="DESPACHADO" data-id="' + esc(p.id) + '">Marcar despachado</button>' : '<button class="btn sm fant" data-as="A_DESPACHAR" data-id="' + esc(p.id) + '">Desfazer</button>') + '</div></div>').join('') || vazio('Nenhum protocolo a despachar no Atendenet.', 'enviar')) + '</div></div>';
}
function itemMemo(p) {
  const ret = p.memo_retorno || (p.fim ? addDias(p.fim, -7) : null), n = dias(ret);
  const prox = p.memo_status === 'A_ENVIAR' ? ['ENVIADO', 'Marcar enviado'] : p.memo_status === 'ENVIADO' ? ['RESPONDIDO', 'Marcar respondido'] : null;
  return '<div class="item clic" data-p="' + esc(p.id) + '"><span class="dot ' + (p.memo_status === 'RESPONDIDO' ? 'ok' : urg(n)) + '"></span><div class="mid"><div class="t">' + esc(p.memo_secretaria || 'Secretaria não informada') + ' · ' + esc(p.processo) + '</div>' +
    '<div class="d">' + esc(p.parte || '') + (p.parte && p.providencia ? ' – ' : '') + esc(p.providencia || '') + '</div><div class="tags"><span class="chip nav">' + logoT(p.tribunal) + esc(TRIB_CURTO[p.tribunal]) + '</span><span class="chip">prazo ' + fdata(p.fim) + '</span><span class="chip ' + ({ A_ENVIAR: 'bad', ENVIADO: 'warn', RESPONDIDO: 'ok' }[p.memo_status] || '') + '">' + esc(MEMO[p.memo_status] || '') + '</span></div></div>' +
    '<div class="dir"><span class="pp mut">retorno até</span><span class="data">' + fdata(ret) + '</span>' + (prox ? '<button class="btn sm" data-ms="' + prox[0] + '" data-id="' + esc(p.id) + '">' + prox[1] + '</button>' : '') + '</div></div>';
}
VIEWS.mais = function () {
  titulo('Mais');
  const eu = S.eu || {};
  const tema = document.documentElement.dataset.tema || 'auto';
  $('#conteudo').innerHTML = '<div class="card" style="margin-top:14px"><div class="lista"><div class="item"><div class="av">' + (fotoEu(eu) ? '<img src="' + esc(fotoEu(eu)) + '" alt="" referrerpolicy="no-referrer">' : '') + '</div><div class="mid"><div class="t">' + esc(eu.nome || '') + '</div><div class="d">' + esc(eu.email || '') + '</div></div></div>' +
    '<div class="item">' + ic(temaEfetivo() === 'escuro' ? 'lua' : 'sol') + '<div class="mid"><div class="t">Tema</div><div class="seg" style="margin-top:8px">' + [['claro', 'Claro'], ['escuro', 'Escuro'], ['auto', 'Automático']].map((o) => '<button data-tema="' + o[0] + '" class="' + (tema === o[0] ? 'on' : '') + '">' + o[1] + '</button>').join('') + '</div></div></div>' +
    '<a class="item clic" href="#/antigos">' + ic('arquivo') + '<div class="mid"><div class="t">Prazos antigos</div><div class="d">Prazos cujo dia do vencimento já terminou</div></div></a>' +
    '<a class="item clic" href="#/audiencias">' + ic('agenda') + '<div class="mid"><div class="t">Audiências/Perícias</div><div class="d">Audiências, perícias e sessões designadas</div></div></a>' +
    '<a class="item clic" href="#/cumprimentos">' + ic('martelo') + '<div class="mid"><div class="t">Cumprimentos de sentença</div><div class="d">Honorários sucumbenciais a executar pelo Município</div></div></a>' +
    '<a class="item clic" href="#/gestao">' + ic('grafico') + '<div class="mid"><div class="t">Gestão do trabalho</div><div class="d">Indicadores, metas, gráficos e honorários</div></div></a>' +
    '<a class="item clic" href="#/cghs">' + ic('cghs') + '<div class="mid"><div class="t">CGHS – Honorários</div><div class="d">Rateio mensal, comparativo e arquivos dos honorários</div></div></a>' +
    '<div class="item clic" id="matual">' + ic('atual') + '<div class="mid"><div class="t">Atualizar dados</div></div></div>' +
    '<div class="item clic" id="msair" style="color:var(--bad)">' + ic('sair') + '<div class="mid"><div class="t">Sair</div></div></div></div></div>' +
    '<div class="sec-tit">Acesso rápido</div><div class="card"><div class="lista">' + LINKS.map((l) => '<a class="item clic" href="' + l.url + '" target="_blank" rel="noopener">' + ic(l.ic) + '<div class="mid"><div class="t">' + esc(l.t) + '</div><div class="d">' + esc(l.d) + '</div></div>' + ic('externo', 's') + '</a>').join('') + '</div></div>';
  $$('button[data-tema]').forEach((b) => { b.onclick = () => { aplicarTema(b.dataset.tema); VIEWS.mais(); }; });
  $('#matual').onclick = () => rota(true);
  $('#msair').onclick = () => sair(false);
};
const escuroSistema = () => !!(window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
function temaEfetivo() { const t = document.documentElement.dataset.tema; return t || (escuroSistema() ? 'escuro' : 'claro'); }
function iconeTema() { const b = $('#btema'); if (!b) return; const e = temaEfetivo() === 'escuro'; b.innerHTML = ic(e ? 'sol' : 'lua'); b.title = e ? 'Usar tema claro' : 'Usar tema escuro'; }
function aplicarTema(t) {
  if (t === 'auto') delete document.documentElement.dataset.tema; else document.documentElement.dataset.tema = t;
  LS.set('tema', t); iconeTema();
  const m = $('meta[name="theme-color"]'); if (m) m.content = temaEfetivo() === 'escuro' ? '#0A111D' : '#0E1A2B';
}
try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (!document.documentElement.dataset.tema) aplicarTema('auto'); }); } catch (e) {}

// ---------- Gestão do trabalho (indicadores, metas e gráficos) ----------
const GEST_PER = { mes: 'Este mês', tri: 'Últimos 3 meses', ano: 'Este ano', '12m': 'Últimos 12 meses' };
const METAS_PAD = { pecas: 40, crp: 30, vencidos: 0, memos: 5, cumpr: 95 };
const G_MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const gMesAdd = (m, n) => { let [a, b] = m.split('-').map(Number); b += n; while (b < 1) { b += 12; a--; } while (b > 12) { b -= 12; a++; } return a + '-' + String(b).padStart(2, '0'); };
const gMesRot = (m) => G_MES[+m.slice(5, 7) - 1] + '/' + m.slice(2, 4);
const gMetas = () => Object.assign({}, METAS_PAD, LS.get('metas', {}));
function gestIni(k) {
  const h = hoje(), m = h.slice(0, 7);
  return k === 'mes' ? m + '-01' : k === 'tri' ? gMesAdd(m, -2) + '-01' : k === 'ano' ? h.slice(0, 4) + '-01-01' : gMesAdd(m, -11) + '-01';
}
const gNum = (v) => Number(v || 0).toLocaleString('pt-BR');
const gPct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
function gBarrasV(cols, series, fmt, LW) {
  const W = LW || 680, H = 230, pl = 46, pr = 8, pt = 18, pb = 28, n = cols.length || 1, bw = (W - pl - pr) / n;
  const tot = (c) => c.v.reduce((s, x) => s + (x || 0), 0);
  let max = Math.max(1, ...cols.map(tot));
  const pot = Math.pow(10, Math.floor(Math.log10(max))), passo = [1, 2, 2.5, 5, 10].map((x) => x * pot).find((x) => max / x <= 4) || pot * 10;
  max = Math.ceil(max / passo) * passo;
  const y = (v) => H - pb - (v / max) * (H - pb - pt);
  let s = '';
  for (let t = 0; t <= max + 1e-9; t += passo) s += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y(t) + '" y2="' + y(t) + '" class="gr-g"/><text x="' + (pl - 6) + '" y="' + (y(t) + 4) + '" class="gr-e" text-anchor="end">' + (fmt ? fmt(t, true) : gNum(t)) + '</text>';
  cols.forEach((c, i) => {
    const x = pl + i * bw + bw * 0.17, w = bw * 0.66; let acc = 0;
    c.v.forEach((v, j) => { if (!v) return; const y1 = y(acc + v), y0 = y(acc); acc += v; s += '<rect x="' + x.toFixed(1) + '" y="' + y1.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + Math.max(0, y0 - y1).toFixed(1) + '" rx="3" style="fill:' + series[j].cor + '"><title>' + esc(c.rot + ' · ' + series[j].nome + ': ' + (fmt ? fmt(v) : gNum(v))) + '</title></rect>'; });
    const t = tot(c);
    if (t && !(fmt && n > 8)) s += '<text x="' + (x + w / 2).toFixed(1) + '" y="' + (y(t) - 5).toFixed(1) + '" class="gr-v" text-anchor="middle">' + (fmt ? fmt(t, true) : gNum(t)) + '</text>';
    s += '<text x="' + (x + w / 2).toFixed(1) + '" y="' + (H - 9) + '" class="gr-e" text-anchor="middle">' + esc(c.rot) + '</text>';
  });
  const leg = series.length > 1 ? '<div class="gr-leg">' + series.map((x) => '<span><i style="background:' + x.cor + '"></i>' + esc(x.nome) + '</span>').join('') + '</div>' : '';
  return '<svg class="gr" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" role="img">' + s + '</svg>' + leg;
}
function gBarrasH(itens, cor, link) {
  if (!itens.length) return vazio('Sem dados no período.', 'tabela');
  const max = Math.max(1, ...itens.map((i) => i.n)), tot = itens.reduce((s, i) => s + i.n, 0);
  return '<div class="hb">' + itens.map((i) => '<div class="hb-l' + (link ? ' clic' : '') + '"' + (link ? ' data-gl="' + esc(link) + '" data-gv="' + esc(i.k || i.rot) + '"' : '') + '><span class="hb-r" title="' + esc(i.rot) + '">' + esc(i.rot) + '</span><span class="hb-t"><i style="width:' + ((i.n / max) * 100).toFixed(1) + '%;background:' + (i.cor || cor) + '"></i></span><b>' + gNum(i.n) + '</b><span class="hb-p">' + gPct(i.n, tot) + '%</span></div>').join('') + '</div>';
}
const gConta = (lista, fn) => { const o = {}; lista.forEach((p) => { const k = fn(p); o[k] = (o[k] || 0) + 1; }); return Object.entries(o).map(([rot, n]) => ({ rot, n })).sort((a, b) => b.n - a.n || a.rot.localeCompare(b.rot)); };
function gMinhaCota() {
  const r = S.cgRat; if (!r) return null;
  const nm = String((S.eu && S.eu.nome) || 'Emerim').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().trim().split(/\s+/);
  const ult = nm[nm.length - 1] || 'EMERIM';
  const out = {};
  (r.rateios || []).forEach((x) => { const it = (x.itens || []).find((i) => String(i.nome || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().includes(ult)); if (it) out[x.mes] = +(it.valor || 0) + +(it.ajuste || 0); });
  return out;
}
// fluxo de entrada x saída (prazos, memorandos e e-mails) por dia, semana, mês ou ano
const G_GRAN = { dia: 'Dia', sem: 'Semana', mes: 'Mês', ano: 'Ano' };
const gDiaSP = (ts) => (ts ? new Date(ts).toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' }) : '');
function gChave(d, g) {
  if (!d) return '';
  if (g === 'ano') return d.slice(0, 4);
  if (g === 'mes') return d.slice(0, 7);
  if (g === 'sem') { const x = dt(d); const w = (x.getUTCDay() + 6) % 7; return addDias(d, -w); }
  return d;
}
function gPeriodos(g) {
  const h = hoje(), out = [];
  if (g === 'ano') { const a = +h.slice(0, 4); for (let i = 4; i >= 0; i--) out.push(String(a - i)); }
  else if (g === 'mes') { for (let i = 11; i >= 0; i--) out.push(gMesAdd(h.slice(0, 7), -i)); }
  else if (g === 'sem') { const s0 = gChave(h, 'sem'); for (let i = 11; i >= 0; i--) out.push(addDias(s0, -7 * i)); }
  else { for (let i = 13; i >= 0; i--) out.push(addDias(h, -i)); }
  return out;
}
function gRotPer(k, g, longo) {
  if (g === 'ano') return k;
  if (g === 'mes') return longo ? MESES[+k.slice(5, 7) - 1] + '/' + k.slice(0, 4) : gMesRot(k);
  if (g === 'sem') return longo ? 'semana de ' + fdata(k) + ' a ' + fdata(addDias(k, 6)) : fdata(k).slice(0, 5);
  return longo ? fdata(k, true) : fdata(k).slice(0, 5);
}
function gBarrasG(cols, series, sel, LW) {
  const W = LW || 680, H = 210, pl = 34, pr = 6, pt = 16, pb = 26, n = cols.length || 1, bw = (W - pl - pr) / n, ns = series.length;
  let max = Math.max(1, ...cols.flatMap((c) => c.v));
  const pot = Math.pow(10, Math.floor(Math.log10(max))), passo = [1, 2, 2.5, 5, 10].map((x) => x * pot).find((x) => max / x <= 4) || pot * 10;
  max = Math.ceil(max / passo) * passo;
  const y = (v) => H - pb - (v / max) * (H - pb - pt);
  let s = '';
  for (let t = 0; t <= max + 1e-9; t += passo) s += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y(t) + '" y2="' + y(t) + '" class="gr-g"/><text x="' + (pl - 5) + '" y="' + (y(t) + 4) + '" class="gr-e" text-anchor="end">' + gNum(t) + '</text>';
  cols.forEach((c, i) => {
    const x0 = pl + i * bw;
    if (c.k === sel) s += '<rect x="' + (x0 + 1).toFixed(1) + '" y="' + (pt - 8) + '" width="' + (bw - 2).toFixed(1) + '" height="' + (H - pb - pt + 8) + '" rx="6" class="gr-sel"/>';
    const w = (bw * 0.78) / ns;
    c.v.forEach((v, j) => { const x = x0 + bw * 0.11 + j * w; if (v) s += '<rect x="' + x.toFixed(1) + '" y="' + y(v).toFixed(1) + '" width="' + (w - 2).toFixed(1) + '" height="' + (H - pb - y(v)).toFixed(1) + '" rx="2" style="fill:' + series[j].cor + '"><title>' + esc(c.rot + ' · ' + series[j].nome + ': ' + v) + '</title></rect>'; });
    s += '<text x="' + (x0 + bw / 2).toFixed(1) + '" y="' + (H - 8) + '" class="gr-e" text-anchor="middle">' + esc(c.rot) + '</text>';
    s += '<rect x="' + x0.toFixed(1) + '" y="0" width="' + bw.toFixed(1) + '" height="' + H + '" fill="transparent" style="cursor:pointer" data-gsel="' + esc(c.k) + '"/>';
  });
  return '<svg class="gr" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet">' + s + '</svg><div class="gr-leg">' + series.map((x) => '<span><i style="background:' + x.cor + '"></i>' + esc(x.nome) + '</span>').join('') + '</div>';
}
function gFluxoHTML() {
  const g = G_GRAN[S.gGran] ? S.gGran : (S.gGran = LS.get('gGran', 'sem'));
  const pers = gPeriodos(g);
  if (!pers.includes(S.gSel)) S.gSel = pers[pers.length - 1];
  const sel = S.gSel, todos = prazos();
  const k = (ts) => gChave(gDiaSP(ts), g);
  const ent = (per) => todos.filter((p) => k(p.criado_em) === per);
  const fei = (per) => todos.filter((p) => (p.status === 'PROTOCOLADO' || p.status === 'CIENCIA') && k(p.concluido_em || p.atualizado_em) === per);
  const mNovo = (per) => todos.filter((p) => k(p.memo_criado_em) === per).length;
  const mEnv = (per) => todos.filter((p) => k(p.memo_enviado_em) === per).length;
  const mResp = (per) => todos.filter((p) => k(p.memo_respondido_em) === per).length;
  const e = ent(sel), f = fei(sel);
  const eAb = e.filter((p) => p.fim).length, ePe = e.length - eAb;
  const fPr = f.filter((p) => p.status === 'PROTOCOLADO').length, fCi = f.length - fPr;
  const card = (rot, val, sub, cls) => '<div class="gf-k' + (cls ? ' ' + cls : '') + '"><span>' + rot + '</span><b>' + val + '</b><small>' + sub + '</small></div>';
  const saldo = e.length - f.length;
  return '<div class="card gf" style="margin-top:16px"><div class="cab"><h2>Fluxo de trabalho</h2><div class="dir gf-ctl"><div class="seg" role="group" aria-label="Agrupar por">' + Object.entries(G_GRAN).map(([kk, t]) => '<button data-ggran="' + kk + '" class="' + (g === kk ? 'on' : '') + '">' + t + '</button>').join('') + '</div>' +
    '<select class="sel" id="gsel">' + pers.slice().reverse().map((p) => '<option value="' + esc(p) + '"' + (p === sel ? ' selected' : '') + '>' + esc(gRotPer(p, g, true)) + '</option>').join('') + '</select></div></div>' +
    '<div class="corpo"><div class="gf-sec"><div class="gf-t">' + ic('prazo', 's') + 'Prazos <span class="pp mut">' + esc(gRotPer(sel, g, true)) + '</span></div><div class="gf-ks">' +
      card('Entraram', gNum(e.length), eAb + ' abertos · ' + ePe + ' pendentes de intimação') + card('Feitos', gNum(f.length), fPr + ' protocolados · ' + fCi + ' ciência/CRP', 'ok') +
      card('Saldo', (saldo > 0 ? '+' : '') + gNum(saldo), saldo > 0 ? 'entrou mais do que saiu' : saldo < 0 ? 'saiu mais do que entrou' : 'equilibrado', saldo > 0 ? 'warn' : '') + '</div>' +
      gBarrasG(pers.map((p) => ({ k: p, rot: gRotPer(p, g), v: [ent(p).length, fei(p).length] })), [{ nome: 'Entraram', cor: 'var(--mut-2)' }, { nome: 'Feitos', cor: 'var(--gold)' }], sel, 1180) + '</div>' +
    '<div class="grid g2" style="margin-top:6px"><div class="gf-sec"><div class="gf-t">' + ic('memo', 's') + 'Memorandos</div><div class="gf-ks">' +
      card('A enviar (novos)', gNum(mNovo(sel)), 'processos que passaram a pedir memorando') + card('Enviados', gNum(mEnv(sel)), 'saíram para as secretarias', 'ok') + card('Respondidos', gNum(mResp(sel)), 'retornaram das secretarias') + '</div>' +
      gBarrasG(pers.map((p) => ({ k: p, rot: gRotPer(p, g), v: [mNovo(p), mEnv(p), mResp(p)] })), [{ nome: 'A enviar', cor: 'var(--mut-2)' }, { nome: 'Enviados', cor: 'var(--gold)' }, { nome: 'Respondidos', cor: 'var(--ok)' }], sel) + '</div>' +
    '<div class="gf-sec"><div class="gf-t">' + ic('email', 's') + 'E-mails</div><div class="gf-ks">' + card('Recebidos', '–', 'aguardando integração') + card('Tratados', '–', 'aguardando integração') + card('A tratar', '–', 'aguardando integração') + '</div>' +
      '<div class="gf-vaz">' + ic('email') + '<p>Os números de e-mails aparecem aqui quando a caixa do Expresso for conectada ao painel (proposta da aba Correspondência).</p></div></div></div>' +
    '<p class="pp mut" style="margin:8px 0 0">Entrada = data em que o prazo foi cadastrado no painel; feito = data em que foi marcado como protocolado ou ciência. Prazos anteriores a 21/10/2026 entraram todos na carga inicial. Clique numa barra para ver o período.</p></div></div>';
}
function gFluxoLigar() {
  $$('[data-ggran]').forEach((b) => { b.onclick = () => { S.gGran = b.dataset.ggran; LS.set('gGran', S.gGran); S.gSel = ''; VIEWS.gestao(); }; });
  const s = $('#gsel'); if (s) s.onchange = () => { S.gSel = s.value; VIEWS.gestao(); };
  $$('[data-gsel]').forEach((r) => { r.onclick = () => { S.gSel = r.dataset.gsel; VIEWS.gestao(); }; });
}
document.head.insertAdjacentHTML('beforeend', '<style>.gf-ctl{gap:8px!important;flex-wrap:wrap}.gf-ctl .sel{width:auto;height:36px;min-width:210px;font-size:13px}.gf-sec{padding:6px 0 4px}.gf-t{display:flex;align-items:center;gap:7px;font-weight:650;font-size:14px;margin:6px 0 10px}.gf-ks{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-bottom:10px}.gf-k{border:1px solid var(--line);border-radius:12px;padding:10px 12px;background:var(--surface-2);display:flex;flex-direction:column;gap:2px}.gf-k span{font-size:12px;color:var(--mut);font-weight:600}.gf-k b{font-size:22px;font-variant-numeric:tabular-nums}.gf-k small{font-size:11.5px;color:var(--mut);line-height:1.3}.gf-k.ok b{color:var(--ok)}.gf-k.warn b{color:var(--warn)}svg.gr .gr-sel{fill:var(--gold-soft)}.gf-vaz{display:flex;gap:12px;align-items:center;padding:14px;border:1px dashed var(--line-2);border-radius:12px;color:var(--mut);font-size:13px}.gf-vaz p{margin:0}@media(max-width:760px){.gf-ks{grid-template-columns:1fr 1fr 1fr;gap:6px}.gf-k b{font-size:18px}.gf-ctl .sel{min-width:0;width:100%}}</style>');
const ASSUNTOS = ['IPTU', 'ISSQN', 'ITBI', 'Taxas e contribuições', 'Multas e dívida não tributária', 'Dívida ativa (geral)', 'Honorários e sucumbência', 'Embargos de terceiro', 'Imunidade e isenção', 'Saúde', 'Servidores', 'Responsabilidade civil', 'Licitações e contratos', 'Urbanismo e meio ambiente', 'Outros'];
const RESULT = { PROCEDENTE: ['Procedente / provido', 'var(--ok)'], PARCIAL: ['Parcialmente procedente / provido', 'var(--warn)'], IMPROCEDENTE: ['Improcedente / desprovido', 'var(--bad)'], EXTINTO: ['Extinto sem resolução do mérito', 'var(--mut-2)'], OUTRO: ['Outro', '#3F6FB5'] };
const gProcs = (lista) => { const m = new Map(); lista.forEach((p) => { const k = p.processo; const v = Number(p.valor_causa) || 0; const a = m.get(k); if (!a) m.set(k, { processo: k, parte: p.parte, tribunal: p.tribunal, assunto: p.assunto || 'Outros', valor: v, regs: [p] }); else { a.regs.push(p); if (v > a.valor) a.valor = v; if (!a.assunto || a.assunto === 'Outros') a.assunto = p.assunto || a.assunto; } }); return [...m.values()]; };
const fmK = (v) => v >= 1e6 ? 'R$ ' + (v / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mi' : v >= 1e3 ? 'R$ ' + (v / 1e3).toLocaleString('pt-BR', { maximumFractionDigits: 0 }) + ' mil' : fmoeda(v);
const gExpl = (t) => '<p class="g-ex">' + t + '</p>';
function gValoresHTML(todos) {
  const ab = gProcs(todos.filter(aberto)), com = ab.filter((x) => x.valor > 0), tot = com.reduce((s, x) => s + x.valor, 0);
  const porAss = {}, porTrib = {}; com.forEach((x) => { porAss[x.assunto] = (porAss[x.assunto] || 0) + x.valor; const t = TRIB_CURTO[x.tribunal] || x.tribunal; porTrib[t] = (porTrib[t] || 0) + x.valor; });
  const FX = [['até R$ 10 mil', 0, 1e4], ['R$ 10 mil a 100 mil', 1e4, 1e5], ['R$ 100 mil a 1 milhão', 1e5, 1e6], ['acima de R$ 1 milhão', 1e6, Infinity]];
  const barV = (obj) => { const it = Object.entries(obj).sort((a, b) => b[1] - a[1]); const mx = Math.max(1, ...it.map((x) => x[1])); return it.length ? '<div class="hb">' + it.map(([k, v]) => '<div class="hb-l"><span class="hb-r" title="' + esc(k) + '">' + esc(k) + '</span><span class="hb-t"><i style="width:' + (v / mx * 100).toFixed(1) + '%;background:var(--gold)"></i></span><b style="white-space:nowrap">' + fmK(v) + '</b><span class="hb-p">' + gPct(v, tot) + '%</span></div>').join('') + '</div>' : vazio('Nenhum processo em aberto com valor da causa informado.', 'tabela'); };
  const top = com.slice().sort((a, b) => b.valor - a.valor).slice(0, 8);
  return '<div class="sec-tit">Valores das causas</div>' +
    gExpl('Soma do <b>valor da causa</b> dos processos com prazo em aberto (cada processo contado uma vez, pelo maior valor informado). O valor vem da capa do eproc e é gravado na triagem ou no formulário do prazo. <b>Cobertura</b> = quantos processos em aberto já têm o valor informado – enquanto estiver baixa, os totais ficam subestimados.') +
    '<div class="kpis g-kpis">' +
      '<div class="card kpi"><div class="rot">Valor em discussão</div><div class="val">' + fmK(tot) + '</div><div class="sub">' + fmoeda(tot) + '</div></div>' +
      '<div class="card kpi' + (gPct(com.length, ab.length) < 80 ? ' warn' : '') + '"><div class="rot">Cobertura</div><div class="val">' + gPct(com.length, ab.length) + '%</div><div class="sub">' + com.length + ' de ' + ab.length + ' processos em aberto com valor</div></div>' +
      '<div class="card kpi"><div class="rot">Valor médio por processo</div><div class="val">' + (com.length ? fmK(tot / com.length) : '–') + '</div><div class="sub">média entre os que têm valor</div></div>' +
      '<div class="card kpi"><div class="rot">Maior causa</div><div class="val">' + (top[0] ? fmK(top[0].valor) : '–') + '</div><div class="sub">' + (top[0] ? esc(top[0].processo.slice(0, 7)) + ' · ' + esc(top[0].parte || '') : 'sem dados') + '</div></div>' +
    '</div>' +
    '<div class="grid g2" style="margin-top:16px"><div class="card"><div class="cab"><h2>Por assunto</h2><div class="dir pp mut">valor e % do total</div></div><div class="corpo">' + barV(porAss) + '</div></div>' +
    '<div class="card"><div class="cab"><h2>Por tribunal</h2><div class="dir pp mut">valor e % do total</div></div><div class="corpo">' + barV(porTrib) + '</div></div></div>' +
    '<div class="grid g2" style="margin-top:16px"><div class="card"><div class="cab"><h2>Faixas de valor</h2><div class="dir pp mut">nº de processos</div></div><div class="corpo">' + gBarrasH(FX.map((f) => ({ rot: f[0], n: com.filter((x) => x.valor >= f[1] && x.valor < f[2]).length })).filter((x) => x.n), '#3F6FB5') + '</div></div>' +
    '<div class="card"><div class="cab"><h2>Maiores causas em aberto</h2></div><div class="lista">' + (top.map((x) => '<div class="item clic" data-p="' + esc(x.regs[0].id) + '"><div class="mid"><div class="t"><span class="num">' + esc(x.processo) + '</span></div><div class="d">' + esc(x.parte || '') + ' · ' + esc(x.assunto) + '</div></div><div class="dir"><b>' + fmoeda(x.valor) + '</b></div></div>').join('') || vazio('Sem valores informados.', 'tabela')) + '</div></div></div>';
}
function gTemasHTML(todos) {
  const procs = gProcs(todos);
  const ass = {}; procs.forEach((x) => { (ass[x.assunto] = ass[x.assunto] || { proc: 0, ab: 0, val: 0, res: {} }); const a = ass[x.assunto]; a.proc++; if (x.regs.some(aberto)) { a.ab++; a.val += x.valor; } const dec = x.regs.filter((p) => p.resultado).sort((p, q) => String(q.fim || '').localeCompare(String(p.fim || ''))); if (dec[0]) a.res[dec[0].resultado] = (a.res[dec[0].resultado] || 0) + 1; });
  const ks = Object.keys(RESULT);
  const linhas = Object.entries(ass).sort((a, b) => b[1].proc - a[1].proc).map(([k, a]) => { const nd = ks.reduce((s, r) => s + (a.res[r] || 0), 0); const pc = (r) => nd ? gPct(a.res[r] || 0, nd) + '%' : '–';
    return '<tr><td><b>' + esc(k) + '</b></td><td class="num-r">' + a.proc + '</td><td class="num-r">' + a.ab + '</td><td class="num-r nw">' + (a.val ? fmK(a.val) : '–') + '</td><td class="num-r">' + nd + '</td><td class="num-r c-ok">' + pc('PROCEDENTE') + '</td><td class="num-r">' + pc('PARCIAL') + '</td><td class="num-r c-bad">' + pc('IMPROCEDENTE') + '</td><td class="num-r mut">' + pc('EXTINTO') + '</td><td style="min-width:120px">' + (nd ? '<div class="g-stk">' + ks.filter((r) => a.res[r]).map((r) => '<i title="' + esc(RESULT[r][0]) + ': ' + a.res[r] + '" style="width:' + (a.res[r] / nd * 100).toFixed(1) + '%;background:' + RESULT[r][1] + '"></i>').join('') + '</div>' : '') + '</td></tr>'; }).join('');
  const totRes = {}; procs.forEach((x) => { const dec = x.regs.filter((p) => p.resultado).sort((p, q) => String(q.fim || '').localeCompare(String(p.fim || ''))); if (dec[0]) totRes[dec[0].resultado] = (totRes[dec[0].resultado] || 0) + 1; });
  const ndT = Object.values(totRes).reduce((s, v) => s + v, 0);
  return '<div class="sec-tit">Temas e resultados das decisões</div>' +
    gExpl('Cada processo é contado uma vez, pelo assunto e pela <b>decisão mais recente</b> registrada. "Procedente / provido" e "improcedente / desprovido" descrevem o resultado do pedido ou do recurso julgado – não necessariamente a favor ou contra o Município: numa execução fiscal ou num recurso do Município, "provido" é favorável; numa ação contra o Município, "procedente" é desfavorável. Os percentuais são calculados sobre os processos com decisão classificada (coluna "Decisões"). O assunto e o resultado são preenchidos automaticamente a partir do teor e podem ser corrigidos no formulário do prazo.') +
    '<div class="kpis g-kpis">' + ks.filter((r) => r !== 'OUTRO').map((r) => '<div class="card kpi"><div class="rot">' + esc(RESULT[r][0]) + '</div><div class="val">' + gPct(totRes[r] || 0, ndT) + '%</div><div class="sub">' + (totRes[r] || 0) + ' de ' + ndT + ' decisões classificadas</div></div>').join('') + '</div>' +
    '<div class="card tab-wrap" style="max-height:none;margin-top:16px"><table class="tab g-tab"><thead><tr><th>Assunto</th><th class="num-r">Processos</th><th class="num-r">Em aberto</th><th class="num-r">Valor em aberto</th><th class="num-r">Decisões</th><th class="num-r">Procedente / provido</th><th class="num-r">Parcial</th><th class="num-r">Improcedente / desprovido</th><th class="num-r">Extinto</th><th>Distribuição</th></tr></thead><tbody>' + linhas + '</tbody></table></div>';
}
function gOutrosHTML(todos, h) {
  const conc = todos.filter((p) => ['PROTOCOLADO', 'CIENCIA'].includes(p.status) && p.fim && p.concluido_em && !/Baixa automática/.test(p.observacoes || ''));
  const ant = conc.map((p) => Math.round((dt(p.fim) - dt(gDiaSP(p.concluido_em))) / 864e5)).filter((n) => n >= 0 && n < 120);
  const media = ant.length ? (ant.reduce((s, n) => s + n, 0) / ant.length) : 0, ult = ant.filter((n) => n === 0).length, folga = ant.filter((n) => n >= 3).length;
  const auto = todos.filter((p) => /Baixa automática/.test(p.observacoes || '')).length;
  const env = todos.filter((p) => p.memo_enviado_em && p.memo_respondido_em), tResp = env.map((p) => (new Date(p.memo_respondido_em) - new Date(p.memo_enviado_em)) / 864e5).filter((n) => n >= 0);
  const cri = todos.filter((p) => p.memo_criado_em && p.memo_enviado_em), tEnv = cri.map((p) => (new Date(p.memo_enviado_em) - new Date(p.memo_criado_em)) / 864e5).filter((n) => n >= 0);
  const noPrazo = env.filter((p) => !p.memo_retorno || gDiaSP(p.memo_respondido_em) <= p.memo_retorno).length;
  const atrasoMemo = todos.filter((p) => aberto(p) && p.memo_status === 'ENVIADO' && p.memo_retorno && p.memo_retorno < h).length;
  const prox30 = todos.filter((p) => aberto(p) && p.fim && p.fim >= h && p.fim <= addDias(h, 30)), pico = gConta(prox30, (p) => p.fim)[0];
  const ab = todos.filter((p) => aberto(p)), ag = ab.filter((p) => !p.fim), triar = ab.filter((p) => /^a triar/i.test(p.providencia || ''));
  const semProv = ab.filter((p) => !p.providencia).length, crp = ab.filter((p) => /^ci[eê]ncia|crp/i.test(p.providencia || '')).length;
  const edAb = ab.filter((p) => p.ed_cabivel).length;
  const med = (l) => l.length ? (l.reduce((s, n) => s + n, 0) / l.length).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) : '–';
  const k = (rot, val, sub, cls) => '<div class="card kpi' + (cls ? ' ' + cls : '') + '"><div class="rot">' + rot + '</div><div class="val">' + val + '</div><div class="sub">' + sub + '</div></div>';
  return '<div class="sec-tit">Antecedência, memorandos e carga</div>' +
    gExpl('<b>Antecedência</b> = dias entre a data em que o prazo foi marcado como protocolado/ciência e o prazo fatal (0 = feito no último dia). Não entram as baixas automáticas, porque nelas a data real do protocolo não é conhecida. <b>Memorandos</b>: tempo entre o pedido ser criado e enviado, e entre o envio e a resposta da secretaria; "no prazo" = respondido até a data de retorno combinada (uma semana antes do prazo fatal).') +
    '<div class="kpis g-kpis">' +
      k('Antecedência média', ant.length ? med(ant) + ' dias' : '–', ant.length + ' prazos cumpridos com data registrada', media && media < 2 ? 'warn' : '') +
      k('Feitos no último dia', gPct(ult, ant.length) + '%', ult + ' de ' + ant.length + ' · com folga de 3+ dias: ' + gPct(folga, ant.length) + '%', gPct(ult, ant.length) > 30 ? 'warn' : '') +
      k('Baixas automáticas', gNum(auto), 'vencidos sem baixa manual no app – conferir se foram de fato cumpridos', auto ? 'warn' : '') +
      k('Pico de vencimentos', pico ? pico.n + ' prazos' : '–', pico ? 'em ' + fdata(pico.rot, true) + ' (próximos 30 dias)' : 'sem prazos nos próximos 30 dias', pico && pico.n >= 8 ? 'warn' : '') +
      k('Memorando: criação → envio', tEnv.length ? med(tEnv) + ' dias' : '–', tEnv.length + ' memorandos enviados', '') +
      k('Memorando: envio → resposta', tResp.length ? med(tResp) + ' dias' : '–', tResp.length + ' respondidos · ' + gPct(noPrazo, env.length) + '% no prazo combinado', '') +
      k('Retornos atrasados', gNum(atrasoMemo), 'memorandos enviados com data de retorno vencida', atrasoMemo ? 'bad' : '') +
      k('Triagem pendente', gNum(triar.length + semProv), triar.length + ' "a triar" · ' + semProv + ' sem providência · ' + ag.length + ' aguardando abertura', triar.length ? 'warn' : '') +
      k('Ciência / CRP em aberto', gNum(crp), gPct(crp, ab.length) + '% dos prazos abertos – liberar com antecedência', '') +
      k('ED cabíveis em aberto', gNum(edAb), 'embargos de declaração ainda não opostos', edAb ? 'info' : '') +
    '</div>';
}
document.head.insertAdjacentHTML('beforeend', '<style>.g-ex{font-size:13px;line-height:1.5;color:var(--mut);margin:-4px 2px 12px;max-width:980px}.g-ex b{color:var(--txt);font-weight:600}.g-stk{display:flex;height:12px;border-radius:99px;overflow:hidden;background:var(--surface-2);border:1px solid var(--line)}.g-stk i{display:block;height:100%}.g-tab td.c-ok{color:var(--ok)}.g-tab td.c-bad{color:var(--bad)}</style>');
VIEWS.gestao = function () {
  titulo('Gestão do trabalho');
  $('#conteudo').classList.remove('largo');
  const h = hoje(), mesAt = h.slice(0, 7);
  const per = GEST_PER[S.gPer] ? S.gPer : (S.gPer = LS.get('gPer', 'mes'));
  const ini = gestIni(GEST_PER[per] ? per : 'mes');
  const todos = prazos();
  const noPer = todos.filter((p) => p.fim && p.fim >= ini && p.fim <= h && p.status !== 'ARQUIVADO');
  const prot = noPer.filter((p) => p.status === 'PROTOCOLADO').length, cien = noPer.filter((p) => p.status === 'CIENCIA').length;
  const cumpr = prot + cien, taxa = gPct(cumpr, noPer.length);
  const vencidos = todos.filter((p) => antigo(p) && aberto(p));
  const prox7 = todos.filter((p) => aberto(p) && p.fim && p.fim >= h && p.fim <= addDias(h, 7)).length;
  const abertosTot = todos.filter((p) => aberto(p) && !antigo(p)).length;
  const memoPend = todos.filter((p) => aberto(p) && p.memo_status === 'A_ENVIAR').length;
  const memoAg = todos.filter((p) => p.memo_status === 'ENVIADO').length;
  const tarAb = tarefas().filter((t) => t.status === 'ABERTA').length;
  // metas do mês corrente
  const mt = gMetas();
  const doMes = todos.filter((p) => p.fim && p.fim.slice(0, 7) === mesAt && p.fim <= h && p.status !== 'ARQUIVADO');
  const protMes = doMes.filter((p) => p.status === 'PROTOCOLADO').length, crpMes = doMes.filter((p) => p.status === 'CIENCIA').length;
  const taxaMes = gPct(protMes + crpMes, doMes.length);
  const meta = (rot, val, alvo, menor, suf) => {
    const ok = menor ? val <= alvo : val >= alvo;
    const pc = menor ? (val <= alvo ? 100 : Math.max(4, Math.round((alvo / Math.max(val, 1)) * 100))) : Math.min(100, gPct(val, Math.max(alvo, 1)));
    return '<div class="mt"><div class="mt-c"><span>' + rot + '</span><b class="' + (ok ? 'c-ok' : menor ? 'c-bad' : '') + '">' + gNum(val) + (suf || '') + ' <small class="mut">/ ' + (menor ? 'máx. ' : '') + gNum(alvo) + (suf || '') + '</small></b></div><div class="mt-b"><i class="' + (ok ? 'ok' : menor ? 'bad' : '') + '" style="width:' + pc + '%"></i></div></div>';
  };
  // série de 12 meses
  const meses = []; for (let i = 11; i >= 0; i--) meses.push(gMesAdd(mesAt, -i));
  const cols = meses.map((m) => { const l = todos.filter((p) => p.fim && p.fim.slice(0, 7) === m && p.status !== 'ARQUIVADO'); return { rot: gMesRot(m), m, v: [l.filter((p) => p.status === 'PROTOCOLADO').length, l.filter((p) => p.status === 'CIENCIA').length, l.filter((p) => aberto(p) && antigo(p)).length, l.filter((p) => aberto(p) && !antigo(p)).length] }; });
  const SER = [{ nome: 'Protocolado', cor: 'var(--gold)' }, { nome: 'Ciência / CRP', cor: '#3F6FB5' }, { nome: 'Vencido sem cumprimento', cor: 'var(--bad)' }, { nome: 'A vencer', cor: 'var(--mut-2)' }];
  // próximas semanas
  const sem = []; for (let i = 0; i < 6; i++) { const a = addDias(h, i * 7), b = addDias(h, i * 7 + 6); sem.push({ rot: fdata(a).slice(0, 5), v: [todos.filter((p) => aberto(p) && p.fim && p.fim >= a && p.fim <= b).length] }); }
  const kpi = (rot, val, sub, cls, go) => '<div class="card kpi' + (cls ? ' ' + cls : '') + '"' + (go ? ' data-gg="' + go + '"' : '') + '><div class="rot">' + rot + '</div><div class="val">' + val + '</div><div class="sub">' + sub + '</div></div>';
  const linhasMes = meses.slice().reverse().map((m, i) => { const c = cols[11 - i]; const t = c.v.reduce((s, x) => s + x, 0); return '<tr><td class="nw"><b>' + esc(gMesRot(m)) + '</b></td><td class="nw num-r">' + t + '</td><td class="nw num-r">' + c.v[0] + '</td><td class="nw num-r">' + c.v[1] + '</td><td class="nw num-r' + (c.v[2] ? ' c-bad' : '') + '">' + c.v[2] + '</td><td class="nw num-r">' + (t - c.v[3] ? gPct(c.v[0] + c.v[1], t - c.v[3]) + '%' : '–') + '</td></tr>'; }).join('');
  $('#conteudo').innerHTML =
    '<div class="g-top"><div class="seg" role="group" aria-label="Período">' + Object.entries(GEST_PER).map(([k, t]) => '<button data-gper="' + k + '" class="' + (per === k ? 'on' : '') + '">' + t + '</button>').join('') + '</div><span class="pp mut">Período: ' + fdata(ini) + ' a ' + fdata(h) + ' · prazos fatais já vencidos ou de hoje</span></div>' +
    '<div class="kpis g-kpis">' +
      kpi('Prazos no período', gNum(noPer.length), 'prazos fatais entre ' + fdata(ini) + ' e hoje (exceto arquivados)', '', 'prazos') +
      kpi('Cumpridos', gNum(cumpr), taxa + '% = cumpridos ÷ prazos do período', taxa >= 95 ? '' : 'warn') +
      kpi('Peças protocoladas', gNum(prot), gPct(prot, noPer.length) + '% dos prazos do período exigiram peça', '') +
      kpi('Ciência / CRP', gNum(cien), gPct(cien, noPer.length) + '% dos prazos do período só pediram ciência', '') +
      kpi('Vencidos sem cumprimento', gNum(vencidos.length), 'acumulado: venceram e seguem pendentes no app', vencidos.length ? 'bad' : '', 'antigos') +
      kpi('Prazos em aberto', gNum(abertosTot), 'a vencer · ' + prox7 + ' nos próximos 7 dias', prox7 ? 'warn' : '', 'prazos') +
      kpi('Memorandos a enviar', gNum(memoPend), memoAg + ' já enviados aguardando resposta', memoPend ? 'warn' : '', 'memorandos') +
      kpi('Tarefas em aberto', gNum(tarAb), 'itens abertos da lista de tarefas', '', 'ordens') +
    '</div>' +
    gExpl('<b>Período</b> = escolha acima; considera só prazos cujo prazo fatal já passou ou é hoje. <b>Cumpridos</b> = protocolados + ciência/CRP; o percentual mostra quanto do período foi efetivamente baixado (meta de referência: 95%). <b>Peças</b> e <b>ciência</b> somam o total de cumpridos e indicam quanto do trabalho exigiu redação. <b>Vencidos sem cumprimento</b> não depende do período: conta tudo o que venceu e continua pendente.') +
    gFluxoHTML() +
    '<div class="grid g2" style="margin-top:16px">' +
      '<div class="card"><div class="cab"><h2>Carga das próximas semanas</h2><div class="dir pp mut">prazos em aberto por semana</div></div><div class="corpo">' + gBarrasV(sem, [{ nome: 'Prazos', cor: 'var(--gold)' }]) + gExpl('Cada barra = prazos em aberto com vencimento na semana que começa na data indicada (hoje + 7 dias, e assim por diante). Semanas altas pedem antecipação das minutas.') + '</div></div>' +
      '<div class="card"><div class="cab"><h2>Mês corrente (' + esc(MESES[+mesAt.slice(5, 7) - 1].toLowerCase()) + ')</h2></div><div class="corpo">' +
        '<div class="mt"><div class="mt-c"><span>Prazos do mês já vencidos ou de hoje</span><b>' + gNum(doMes.length) + '</b></div></div>' +
        '<div class="mt"><div class="mt-c"><span>Peças protocoladas</span><b>' + gNum(protMes) + '</b></div></div>' +
        '<div class="mt"><div class="mt-c"><span>Ciências / CRP</span><b>' + gNum(crpMes) + '</b></div></div>' +
        '<div class="mt"><div class="mt-c"><span>Cumprimento do mês</span><b>' + taxaMes + '%</b></div><div class="mt-b"><i class="' + (taxaMes >= 95 ? 'ok' : '') + '" style="width:' + Math.max(2, taxaMes) + '%"></i></div></div>' +
        gExpl('Cumprimento do mês = (peças + ciências) ÷ prazos do mês com vencimento até hoje.') +
      '</div></div>' +
    '</div>' +
    '<div class="card" style="margin-top:16px"><div class="cab"><h2>Produção mensal</h2><div class="dir pp mut">prazos pelo mês do vencimento · últimos 12 meses</div></div><div class="corpo">' + gBarrasV(cols, SER, null, 1180) + gExpl('Cada mês mostra os prazos pelo mês do prazo fatal: dourado = peça protocolada, azul = ciência/CRP, vermelho = venceu sem baixa, cinza = ainda a vencer.') + '</div></div>' +
    '<div class="grid g2" style="margin-top:16px">' +
      '<div class="card"><div class="cab"><h2>Peças do período</h2><div class="dir pp mut">clique para filtrar os prazos</div></div><div class="corpo">' + gBarrasH(gConta(noPer, peca).slice(0, 12), 'var(--gold)', 'peca') + '</div></div>' +
      '<div class="card"><div class="cab"><h2>Natureza das ações</h2><div class="dir pp mut">período</div></div><div class="corpo">' + gBarrasH(gConta(noPer, natureza).slice(0, 12), '#3F6FB5', 'nat') + '</div></div>' +
    '</div>' +
    '<div class="grid g2" style="margin-top:16px">' +
      '<div class="card"><div class="cab"><h2>Por tribunal</h2><div class="dir pp mut">período</div></div><div class="corpo">' + gBarrasH(gConta(noPer, (p) => TRIB_CURTO[p.tribunal] || p.tribunal || '—').map((x) => Object.assign(x, { k: Object.keys(TRIB_CURTO).find((k) => TRIB_CURTO[k] === x.rot) || '' })), 'var(--navy-2)', 'trib') + '</div></div>' +
      '<div class="card"><div class="cab"><h2>Memorandos por secretaria</h2><div class="dir pp mut">a enviar e aguardando resposta</div></div><div class="corpo">' + gBarrasH(gConta(todos.filter((p) => p.memo_status === 'A_ENVIAR' || p.memo_status === 'ENVIADO'), (p) => String(p.memo_secretaria || 'Secretaria não informada').split(/\s+[–-]\s+/)[0].trim() || 'Secretaria não informada').slice(0, 10), 'var(--warn)') + '</div></div>' +
    '</div>' +
    gValoresHTML(todos) + gTemasHTML(todos) + gOutrosHTML(todos, h) +
    '<div class="sec-tit">Resumo mês a mês</div><div class="card tab-wrap" style="max-height:none"><table class="tab g-tab"><thead><tr><th>Mês</th><th class="num-r">Prazos</th><th class="num-r">Protocolados</th><th class="num-r">Ciência / CRP</th><th class="num-r">Vencidos s/ cumprimento</th><th class="num-r">Cumprimento</th></tr></thead><tbody>' + linhasMes + '</tbody></table></div>' +
    '<p class="pp mut" style="margin:10px 2px">Os números vêm dos prazos cadastrados no painel (situação, data do prazo fatal, valor da causa, assunto e resultado). Coluna "Cumprimento" = (protocolados + ciência) ÷ (prazos do mês já vencidos).</p>';
  $$('[data-gper]').forEach((b) => { b.onclick = () => { S.gPer = b.dataset.gper; LS.set('gPer', S.gPer); VIEWS.gestao(); }; });
  gFluxoLigar();
  $$('[data-gg]').forEach((k) => { k.onclick = () => { location.hash = '#/' + k.dataset.gg; }; });
  $$('[data-gl]').forEach((l) => { l.onclick = () => { const g = l.dataset.gl, v = l.dataset.gv; Object.assign(S.f, { sit: 'todos', trib: '', marca: '', nat: '', peca: '', q: '', de: ini, ate: h }); S.f[g] = v; LS.set('filtros', S.f); Object.assign(S.fa, { sit: 'todos', trib: '', marca: '', nat: '', peca: '', q: '', de: ini, ate: h }); S.fa[g] = v; LS.set('filtrosA', S.fa); location.hash = '#/antigos'; }; });
  ligarListas($('#conteudo'));
};
document.head.insertAdjacentHTML('beforeend', '<style>.g-top{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:4px 0 14px}.g-kpis{grid-template-columns:repeat(4,minmax(0,1fr))!important}.g-kpis .kpi .val{font-size:22px}@media(max-width:1100px){.g-kpis{grid-template-columns:repeat(3,minmax(0,1fr))!important}}@media(max-width:760px){.g-kpis{grid-template-columns:repeat(2,minmax(0,1fr))!important}}' +
  'svg.gr{width:100%;height:auto;display:block}svg.gr .gr-g{stroke:var(--line);stroke-width:1}svg.gr .gr-e{fill:var(--mut);font-size:11px;font-family:var(--sans)}svg.gr .gr-v{fill:var(--txt);font-size:11px;font-weight:650;font-family:var(--sans)}' +
  '.gr-leg{display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:6px;font-size:12px;color:var(--mut)}.gr-leg span{display:inline-flex;align-items:center;gap:6px}.gr-leg i{width:11px;height:11px;border-radius:3px;display:inline-block}' +
  '.hb{display:flex;flex-direction:column;gap:7px}.hb-l{display:grid;grid-template-columns:minmax(120px,38%) 1fr 40px 38px;gap:10px;align-items:center;font-size:13px;border-radius:8px;padding:2px 4px}.hb-l.clic{cursor:pointer}.hb-l.clic:hover{background:var(--surface-2)}.hb-r{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.hb-t{height:12px;border-radius:99px;background:var(--surface-2);overflow:hidden;border:1px solid var(--line)}.hb-t i{display:block;height:100%;border-radius:99px}.hb-l b{text-align:right;font-variant-numeric:tabular-nums}.hb-p{font-size:11.5px;color:var(--mut);text-align:right}' +
  '.mt{padding:9px 0;border-top:1px solid var(--line)}.mt:first-child{border-top:0}.mt-c{display:flex;justify-content:space-between;gap:10px;font-size:13.5px;margin-bottom:6px}.mt-c b{font-variant-numeric:tabular-nums;white-space:nowrap}.mt-b{height:9px;border-radius:99px;background:var(--surface-2);border:1px solid var(--line);overflow:hidden}.mt-b i{display:block;height:100%;background:var(--gold);border-radius:99px}.mt-b i.ok{background:var(--ok)}.mt-b i.bad{background:var(--bad)}.g-tab td.num-r,.g-tab th.num-r{text-align:right}</style>');
// ---------- Junta de Recursos Fiscais ----------
const JST = { EM_ANALISE: 'Em análise', VOTO_PRONTO: 'Voto pronto', PAUTADO: 'Pautado', VISTA: 'Pedido de vista', DILIGENCIA: 'Em diligência', JULGADO: 'Julgado', ARQUIVADO: 'Arquivado' };
const JRES = { PROVIDO: 'Provido', PARCIAL: 'Parcialmente provido', NAO_PROVIDO: 'Não provido', NAO_CONHECIDO: 'Não conhecido', DILIGENCIA: 'Convertido em diligência', OUTRO: 'Outro' };
const TRIBUTOS = ['IPTU', 'ISSQN', 'ITBI', 'Taxa de Coleta de Lixo', 'Taxa de Licença e Fiscalização', 'Contribuição de Melhoria', 'COSIP', 'Multa por infração', 'Outros'];
const jrfAberto = (p) => !['JULGADO', 'ARQUIVADO'].includes(p.status);
const jrf = () => (S.dados && S.dados.jrf) || { processos: [], sessoes: [], juris_total: 0 };
const jProc = () => jrf().processos || [];
const jSess = () => jrf().sessoes || [];
const sessao = (id) => jSess().find((x) => x.id === id);
const resCls = (r) => r === 'PROVIDO' ? 'ok' : r === 'NAO_PROVIDO' ? 'bad' : r === 'PARCIAL' ? 'ouro' : r ? 'info' : '';
const moeda = (v) => v === null || v === undefined || v === '' ? '' : Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const marcar = (t) => esc(t).replace(/\[\[/g, '<mark>').replace(/\]\]/g, '</mark>');
function proximaSessao() { const h = hoje(); return jSess().filter((x) => x.data >= h).sort((a, b) => (a.data + (a.hora || '')).localeCompare(b.data + (b.hora || '')))[0]; }
function textoSessao(x, curto) { if (!x) return ''; return fdata(x.data, true) + (x.hora ? ' às ' + esc(x.hora) : '') + (curto ? '' : ' · ' + (x.tipo === 'EXTRAORDINARIA' ? 'extraordinária' : 'ordinária')); }
function cardProxSessao() {
  const x = proximaSessao();
  if (!x) return '<div class="card jrf-prox vaz"><div class="ico">' + ic('hoje', 's') + '</div><div><div class="rot">Próxima sessão de julgamento</div><div class="t">Nenhuma sessão futura cadastrada</div></div><button class="btn sm" data-nsess>' + ic('mais2', 's') + 'Cadastrar sessão</button></div>';
  const n = dias(x.data), meus = jProc().filter((p) => p.sessao_id === x.id);
  return '<div class="card jrf-prox clic" data-s="' + esc(x.id) + '"><div class="ico">' + ic('hoje', 's') + '</div><div style="min-width:0"><div class="rot">Próxima sessão de julgamento</div><div class="t">' + textoSessao(x) + '</div>' +
    '<div class="d">' + (x.local ? esc(x.local) + ' · ' : '') + (meus.length ? meus.length + ' processo(s) sob sua relatoria' : 'nenhum processo seu pautado') + '</div></div><span class="chip ' + (urg(n) || 'nav') + '">' + rel(n) + '</span></div>';
}
function itemJrf(p) {
  const aberta = jrfAberto(p), n = dias(p.prazo_voto), u = aberta ? urg(n) : 'ok', x = sessao(p.sessao_id);
  const tags = ['<span class="chip ' + (p.status === 'JULGADO' ? 'ok' : p.status === 'PAUTADO' ? 'info' : p.status === 'VOTO_PRONTO' ? 'ouro' : '') + '">' + esc(JST[p.status] || p.status) + '</span>'];
  if (p.tributo) tags.unshift('<span class="chip nav">' + esc(p.tributo) + '</span>');
  if (x) tags.push('<span class="chip">Sessão ' + fdata(x.data) + '</span>');
  if (p.resultado) tags.push('<span class="chip ' + resCls(p.resultado) + '">' + esc(JRES[p.resultado]) + '</span>');
  if (p.valor) tags.push('<span class="chip">' + moeda(p.valor) + '</span>');
  return '<div class="item clic" data-jp="' + esc(p.id) + '"><span class="dot ' + u + '"></span><div class="mid"><div class="t"><span class="num">' + esc(p.numero) + '</span>' + (p.recorrente ? '<span class="par"><span class="sep-p"> · </span>' + esc(p.recorrente) + '</span>' : '') + '</div>' +
    '<div class="d">' + esc(p.materia || 'Matéria não informada') + '</div><div class="tags">' + tags.join('') + '</div></div>' +
    '<div class="dir">' + (p.prazo_voto ? '<span class="pp mut">voto até</span><span class="data">' + fdata(p.prazo_voto) + '</span>' + (aberta ? '<span class="chip ' + (u || '') + '">' + rel(n) + '</span>' : '') : '<span class="pp mut">sem prazo</span>') + '</div></div>';
}
function itemSessao(x) {
  const meus = jProc().filter((p) => p.sessao_id === x.id), n = dias(x.data), futura = x.data >= hoje();
  const d = dt(x.data);
  return '<div class="item clic" data-s="' + esc(x.id) + '"><div class="dia' + (futura ? '' : ' pass') + '"><b>' + String(d.getUTCDate()).padStart(2, '0') + '</b><span>' + d.toLocaleDateString('pt-BR', { month: 'short', timeZone: 'UTC' }).replace('.', '') + '</span></div>' +
    '<div class="mid"><div class="t">' + esc(DS[d.getUTCDay()]) + (x.hora ? ', ' + esc(x.hora) : '') + ' · Sessão ' + (x.tipo === 'EXTRAORDINARIA' ? 'extraordinária' : 'ordinária') + '</div>' +
    '<div class="d">' + esc(x.local || '') + (x.local && x.observacoes ? ' – ' : '') + esc(x.observacoes || '') + '</div>' +
    (meus.length ? '<div class="tags">' + meus.map((p) => '<span class="chip ' + (p.status === 'JULGADO' ? 'ok' : 'info') + '">' + esc(p.numero) + '</span>').join('') + '</div>' : '') + '</div>' +
    '<div class="dir">' + (futura ? '<span class="chip ' + (urg(n) || '') + '">' + rel(n) + '</span>' : '<span class="pp mut">realizada</span>') + '<span class="pp mut">' + meus.length + ' processo(s)</span></div></div>';
}
function ligarJunta(raiz) {
  $$('[data-jp]', raiz).forEach((e) => { e.onclick = () => editarJrf(jProc().find((p) => p.id === e.dataset.jp)); });
  $$('[data-s]', raiz).forEach((e) => { e.onclick = () => editarSessao(sessao(e.dataset.s)); });
  $$('[data-nsess]', raiz).forEach((e) => { e.onclick = (ev) => { ev.stopPropagation(); editarSessao(); }; });
  $$('[data-jj]', raiz).forEach((e) => { e.onclick = () => verJuris(e.dataset.jj); });
}
function novoJunta() { if (S.jt === 'virtual') jcNovo(); else if (S.jt === 'sessoes') editarSessao(); else if (S.jt === 'juris') editarJuris(); else editarJrf(); }
const rotuloNovoJunta = () => S.jt === 'virtual' ? (S.jca === 'sessoes' && jcGestor() ? 'Nova sessão' : 'Novo processo') : S.jt === 'sessoes' ? 'Nova sessão' : S.jt === 'juris' ? 'Nova decisão' : 'Novo processo';
VIEWS.junta = function (arg) {
  const mb = MEMBRO();
  if (['relatoria', 'sessoes', 'juris', 'virtual'].includes(arg)) S.jt = arg;
  S.jt = S.jt || 'relatoria'; if (mb && !['virtual', 'juris'].includes(S.jt)) S.jt = 'virtual'; LS.set('jt', S.jt);
  S.jca = S.jca || LS.get('jca', 'votar');
  titulo(window.innerWidth < 600 ? 'Junta (JRF)' : 'Junta de Recursos Fiscais');
  $('#bnovo span').textContent = rotuloNovoJunta();
  const abertos = jProc().filter(jrfAberto);
  const nVot = S.jc ? jcProcs().filter(aguardaMeuVoto).length : '';
  const abasJ = mb ? [['virtual', 'Julgamento virtual', nVot], ['juris', 'Jurisprudência', '']]
    : [['relatoria', window.innerWidth < 600 ? 'Relatoria' : 'Minha relatoria', abertos.length], ['virtual', window.innerWidth < 600 ? 'Virtual' : 'Julgamento virtual', nVot], ['sessoes', 'Sessões', jSess().filter((x) => x.data >= hoje()).length], ['juris', 'Jurisprudência', jrf().juris_total || 0]];
  const seg = '<div class="seg jrf-abas" role="tablist">' + abasJ
    .map((o) => '<button data-jt="' + o[0] + '" class="' + (S.jt === o[0] ? 'on' : '') + '">' + o[1] + (o[2] !== '' ? '<span class="n">' + o[2] + '</span>' : '') + '</button>').join('') + '</div>';
  $('#bnovo').hidden = mb && (S.jt !== 'virtual' || !(S.jc && (S.jc.julgador || S.jc.gestor)));
  let corpo = '';
  if (S.jt === 'virtual') {
    corpo = htmlColegiado();
    if (!S.jc || Date.now() - (S.jcEm || 0) > 30000) jcCarregar(true).then(() => { if (location.hash.startsWith('#/junta') && S.jt === 'virtual' && !$('.veu')) VIEWS.junta(); }).catch((e) => toast(e.message, true));
  } else if (S.jt === 'relatoria') {
    const f = S.jf || 'abertos', q = (S.jq || '').trim().toLowerCase();
    const lista = jProc().filter((p) => (f === 'todos' || (f === 'abertos' ? jrfAberto(p) : !jrfAberto(p))) &&
      (!q || [p.numero, p.recorrente, p.tributo, p.materia, p.notas, p.acordao].join(' ').toLowerCase().includes(q)));
    const bt = (v, t, n) => '<button data-jf="' + v + '" class="' + (f === v ? 'on' : '') + '">' + t + (n !== undefined ? '<span class="n">' + n + '</span>' : '') + '</button>';
    corpo = cardProxSessao() +
      '<div class="barra"><label class="busca">' + ic('busca', 's') + '<input id="jq" placeholder="Filtrar por número, recorrente, tributo, matéria…" value="' + esc(S.jq || '') + '"></label></div>' +
      '<div class="filtros">' + bt('abertos', 'Em andamento', abertos.length) + bt('julgados', 'Julgados e arquivados', jProc().length - abertos.length) + bt('todos', 'Todos') + '</div>' +
      '<div class="card"><div class="lista">' + (lista.map(itemJrf).join('') || vazio(jProc().length ? 'Nenhum processo com esse filtro.' : 'Nenhum processo sob sua relatoria cadastrado ainda.', 'junta')) + '</div></div>';
  } else if (S.jt === 'sessoes') {
    const h = hoje(), fut = jSess().filter((x) => x.data >= h), pas = jSess().filter((x) => x.data < h).reverse();
    corpo = cardProxSessao() +
      '<div class="sec-tit">Próximas sessões <span class="bdg">' + fut.length + '</span></div><div class="card"><div class="lista">' + (fut.map(itemSessao).join('') || vazio('Nenhuma sessão futura cadastrada.', 'hoje')) + '</div></div>' +
      '<div class="sec-tit">Sessões anteriores</div><div class="card"><div class="lista">' + (pas.slice(0, 30).map(itemSessao).join('') || vazio('Nenhuma sessão anterior.', 'hoje')) + '</div></div>';
  } else {
    const b = S.jb, r = S.jr;
    const opts = (lista, sel, vazioTxt) => '<option value="">' + vazioTxt + '</option>' + lista.map((v) => '<option value="' + esc(v[0]) + '"' + (v[0] === sel ? ' selected' : '') + '>' + esc(v[1]) + '</option>').join('');
    const tribs = Array.from(new Set(TRIBUTOS.concat((r && r.tributos) || []))).sort().map((t) => [t, t]);
    const anos = ((r && r.anos) || []).slice().sort().reverse().map((a) => [a, a]);
    corpo = (mb ? '' : '<div id="jimp">' + cardImport() + '</div>') +
      '<div class="barra"><label class="busca">' + ic('busca', 's') + '<input id="jbq" placeholder="Pesquisar na jurisprudência: palavras, acórdão, processo, recorrente…" value="' + esc(b.q) + '" enterkeyhint="search"></label></div>' +
      '<div class="barra jrf-fil"><select class="sel" id="jbt">' + opts(tribs, b.tributo, 'Todos os tributos') + '</select><select class="sel" id="jbr">' + opts(Object.entries(JRES), b.resultado, 'Qualquer resultado') + '</select><select class="sel" id="jba">' + opts(anos, b.ano, 'Todos os anos') + '</select></div>' +
      '<p class="pp mut dica">Dica: use aspas para expressão exata ("local da prestação"), OR para alternativas e – para excluir (IPTU -isenção). A busca reconhece variações das palavras (isenção, isento, isentos).</p>' +
      '<div id="jres">' + resultadosJuris() + '</div>';
  }
  $('#conteudo').innerHTML = seg + corpo;
  $$('[data-jt]').forEach((e) => { e.onclick = () => { S.jt = e.dataset.jt; LS.set('jt', S.jt); VIEWS.junta(); if (S.jt === 'juris' && !S.jr) buscarJuris(); }; });
  $$('[data-jf]').forEach((e) => { e.onclick = () => { S.jf = e.dataset.jf; VIEWS.junta(); }; });
  const jq = $('#jq'); if (jq) { let tm; jq.oninput = () => { clearTimeout(tm); tm = setTimeout(() => { S.jq = jq.value; const pos = jq.selectionStart; VIEWS.junta(); const n = $('#jq'); n.focus(); n.setSelectionRange(pos, pos); }, 250); }; }
  const jbq = $('#jbq');
  if (jbq) {
    let tm; jbq.oninput = () => { clearTimeout(tm); tm = setTimeout(() => { S.jb.q = jbq.value; buscarJuris(); }, 450); };
    jbq.onkeydown = (e) => { if (e.key === 'Enter') { clearTimeout(tm); S.jb.q = jbq.value; buscarJuris(); } };
    [['#jbt', 'tributo'], ['#jbr', 'resultado'], ['#jba', 'ano']].forEach(([s, k]) => { $(s).onchange = (e) => { S.jb[k] = e.target.value; buscarJuris(); }; });
    if (!S.jr && !S.jbusy) buscarJuris();
    if (!mb) { if (!S.jarq || Date.now() - (S.jarqEm || 0) > 60000) carregarImport(); else ligarImport(); }
  }
  if (S.jt === 'virtual') ligarColegiado($('#conteudo')); else ligarJunta($('#conteudo'));
};
const AST = { OK: ['ok', 'importado'], ERRO: ['bad', 'erro'], IGNORADO: ['warn', 'sem decisão'], REPROCESSAR: ['info', 'na fila'] };
function cardImport() {
  const a = S.jarq, t = (a && a.totais) || {};
  const resumo = !a ? 'Carregando…' : !t.arquivos ? 'Nenhum arquivo lido ainda. Coloque os acórdãos (PDF, Word, Google Docs ou imagem) na pasta e eles aparecem aqui em até 15 minutos.'
    : t.arquivos + ' arquivo(s) lido(s) · ' + t.decisoes + ' decisão(ões) importada(s)' + (t.erro ? ' · <b class="c-bad">' + t.erro + ' com erro</b>' : '') + (t.ultimo ? ' · último em ' + esc(new Date(t.ultimo).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })) : '');
  const lista = a && a.arquivos && a.arquivos.length ? '<details class="imp-det"' + (t.erro ? ' open' : '') + '><summary>Ver arquivos</summary><div class="lista">' + a.arquivos.map((f) => {
    const st = AST[f.status] || ['', f.status];
    return '<div class="item"><div class="mid"><div class="t"><a class="lnk" href="' + esc(f.link || '#') + '" target="_blank" rel="noopener">' + esc(f.nome || f.file_id) + '</a></div>' +
      (f.erro ? '<div class="d">' + esc(f.erro) + '</div>' : '') + '<div class="tags"><span class="chip ' + st[0] + '">' + st[1] + '</span>' + (f.decisoes ? '<span class="chip">' + f.decisoes + ' decisão(ões)</span>' : '') + '</div></div>' +
      '<div class="dir"><span class="pp mut">' + esc(new Date(f.processado_em).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })) + '</span>' +
      (f.status !== 'REPROCESSAR' ? '<button class="btn sm fant" data-rep="' + esc(f.file_id) + '">Reprocessar</button>' : '') + '</div></div>';
  }).join('') + '</div></details>' : '';
  return '<div class="card aviso imp"><div class="ico">' + ic('atual', 's') + '</div><div style="flex:1;min-width:0"><b>Importação automática do Google Drive</b>' +
    '<p>Pasta <b>PGM - Jurisprudência JRF</b>, verificada a cada 15 minutos. ' + resumo + '</p>' + lista + '</div></div>';
}
async function carregarImport() {
  try { S.jarq = await api('jrf_arquivos'); S.jarqEm = Date.now(); } catch (e) { S.jarq = S.jarq || { arquivos: [], totais: {} }; }
  const box = $('#jimp'); if (box) { box.innerHTML = cardImport(); ligarImport(); }
}
function ligarImport() {
  $$('[data-rep]').forEach((b) => { b.onclick = async () => { b.disabled = true; try { await api('jrf_arquivo_reprocessar', { file_id: b.dataset.rep }); toast('O arquivo será lido de novo em até 15 minutos.'); carregarImport(); } catch (e) { b.disabled = false; toast(e.message, true); } }; });
}
function resultadosJuris() {
  const r = S.jr;
  if (!r) return '<div class="card"><div class="carregando"><div class="spin"></div></div></div>';
  if (!r.itens.length) return '<div class="card">' + vazio(jrf().juris_total ? 'Nenhuma decisão encontrada para essa pesquisa.' : 'A base de jurisprudência ainda está vazia. Cadastre decisões em "Nova decisão".', 'busca') + '</div>';
  const itens = r.itens.map((j) => '<div class="item clic juris" data-jj="' + esc(j.id) + '"><div class="mid"><div class="t">' + (j.acordao ? 'Acórdão ' + esc(j.acordao) : 'Decisão sem número') + (j.processo ? '<span class="par"><span class="sep-p"> · </span>Proc. ' + esc(j.processo) + '</span>' : '') + '</div>' +
    '<div class="ementa">' + (j.trecho ? marcar(j.trecho) : esc(j.ementa.length > 420 ? j.ementa.slice(0, 420) + '…' : j.ementa)) + '</div>' +
    '<div class="tags">' + (j.tributo ? '<span class="chip nav">' + esc(j.tributo) + '</span>' : '') + (j.resultado ? '<span class="chip ' + resCls(j.resultado) + '">' + esc(JRES[j.resultado]) + '</span>' : '') +
    (j.relator ? '<span class="chip">Rel. ' + esc(j.relator) + '</span>' : '') + (j.tem_inteiro_teor ? '<span class="chip">inteiro teor</span>' : '') + '</div></div>' +
    '<div class="dir">' + (j.data_julgamento ? '<span class="data">' + fdata(j.data_julgamento) + '</span>' : '') + '</div></div>').join('');
  const mais = r.itens.length < r.total ? '<div style="text-align:center;margin:12px 0"><button class="btn sm" id="jmais">Carregar mais</button></div>' : '';
  return '<p class="pp mut" style="margin:4px 2px 8px">' + r.total + ' decisão(ões)' + (S.jb.q ? ' para “' + esc(S.jb.q) + '”' : '') + '</p><div class="card"><div class="lista">' + itens + '</div></div>' + mais;
}
async function buscarJuris(maisPagina) {
  const meu = (S.jbn = (S.jbn || 0) + 1); S.jbusy = true;
  const pagina = maisPagina ? (S.jr ? S.jr.pagina + 1 : 0) : 0;
  try {
    const r = await api('jrf_juris_buscar', { filtros: Object.assign({}, S.jb, { pagina }) });
    if (meu !== S.jbn) return;
    if (maisPagina && S.jr) { r.itens = S.jr.itens.concat(r.itens); }
    S.jr = r;
  } catch (e) { toast(e.message, true); if (!S.jr) S.jr = { itens: [], total: 0, pagina: 0 }; }
  finally { if (meu === S.jbn) S.jbusy = false; }
  const box = $('#jres');
  if (box && location.hash.startsWith('#/junta') && S.jt === 'juris') {
    box.innerHTML = resultadosJuris(); ligarJunta(box);
    const m = $('#jmais'); if (m) m.onclick = () => { m.disabled = true; buscarJuris(true); };
    const t = $('#jbt'); if (t && S.jr.tributos) { /* atualiza lista de tributos conhecidos sem redesenhar a busca */ const atuais = new Set($$('option', t).map((o) => o.value)); S.jr.tributos.forEach((v) => { if (!atuais.has(v)) t.insertAdjacentHTML('beforeend', '<option value="' + esc(v) + '">' + esc(v) + '</option>'); }); }
    const a = $('#jba'); if (a && S.jr.anos) { const atuais = new Set($$('option', a).map((o) => o.value)); S.jr.anos.slice().sort().reverse().forEach((v) => { if (!atuais.has(v)) a.insertAdjacentHTML('beforeend', '<option value="' + esc(v) + '">' + esc(v) + '</option>'); }); }
  }
}
function editarJrf(p) {
  p = Object.assign({ status: 'EM_ANALISE' }, p || {});
  if (p.valor !== null && p.valor !== undefined && p.valor !== '') p.valor = Number(p.valor).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const o = (v, sel) => '<option value="' + esc(v[0]) + '"' + (v[0] === (sel || '') ? ' selected' : '') + '>' + esc(v[1]) + '</option>';
  const inp = (n, rot, tipo, cls, extra) => '<label class="' + (cls || '') + '">' + rot + '<input class="inp" name="' + n + '" type="' + (tipo || 'text') + '" value="' + esc(p[n] ?? '') + '"' + (extra || '') + '></label>';
  const sess = jSess().slice().sort((a, b) => b.data.localeCompare(a.data));
  const corpo = '<form class="form" id="fj" autocomplete="off">' +
    inp('numero', 'Processo administrativo nº', 'text', '', ' required') + inp('recorrente', 'Recorrente / contribuinte') +
    '<label>Tributo<input class="inp" name="tributo" list="tribs" value="' + esc(p.tributo || '') + '"><datalist id="tribs">' + TRIBUTOS.map((t) => '<option value="' + esc(t) + '">').join('') + '</datalist></label>' +
    inp('valor', 'Valor em discussão (R$)', 'text', '', ' inputmode="decimal" placeholder="0,00"') +
    inp('materia', 'Matéria / tese', 'text', 'full') +
    inp('distribuido_em', 'Distribuído em', 'date') + inp('prazo_voto', 'Prazo para o voto', 'date') +
    '<label>Situação<select class="sel" name="status">' + Object.entries(JST).map((e) => o(e, p.status)).join('') + '</select></label>' +
    '<label>Sessão de julgamento<select class="sel" name="sessao_id"><option value="">Não pautado</option>' + sess.map((x) => o([x.id, fdata(x.data, true) + (x.hora ? ' ' + x.hora : '') + (x.tipo === 'EXTRAORDINARIA' ? ' (extra)' : '')], p.sessao_id)).join('') + '</select></label>' +
    '<div class="grupo">Julgamento</div>' +
    '<label>Resultado<select class="sel" name="resultado"><option value="">—</option>' + Object.entries(JRES).map((e) => o(e, p.resultado)).join('') + '</select></label>' + inp('acordao', 'Acórdão nº') +
    '<label class="full">Ementa<textarea class="inp" name="ementa" style="min-height:90px">' + esc(p.ementa || '') + '</textarea></label>' +
    '<div class="grupo">Anotações</div>' +
    '<label class="full">Notas do relator<textarea class="inp" name="notas" style="min-height:80px">' + esc(p.notas || '') + '</textarea></label></form>';
  const botoes = [{ txt: 'Cancelar', valor: null }, { txt: 'Salvar', cls: 'pri', ic: 'check', acao: async (v) => {
    const d = Object.fromEntries(new FormData($('#fj', v)).entries()); d.id = p.id || null;
    if (!String(d.numero || '').trim()) { toast('Informe o número do processo.', true); return false; }
    if (d.sessao_id && d.status === 'EM_ANALISE') d.status = 'PAUTADO';
    const r = await api('jrf_processo_salvar', { processo: d }); substituir(S.dados.jrf.processos, r); redesenhar(); toast(p.id ? 'Processo atualizado.' : 'Processo cadastrado.');
    return r;
  } }];
  if (p.id) {
    botoes.unshift({ txt: 'Excluir', ic: 'lixo', cls: 'fant perigo esq', acao: async () => { if (!(await confirmar('Excluir processo', 'Excluir o processo ' + p.numero + ' da sua relatoria?', 'Excluir', true))) return false; await api('jrf_processo_excluir', { id: p.id }); S.dados.jrf.processos = jProc().filter((x) => x.id !== p.id); redesenhar(); toast('Processo excluído.'); } });
    if (p.ementa) botoes.splice(1, 0, { txt: 'Levar à jurisprudência', ic: 'junta', cls: 'fant', valor: 'juris' });
  }
  modal({ titulo: p.id ? 'Processo ' + p.numero : 'Novo processo sob relatoria', corpo, largo: true, botoes }).then((r) => {
    if (r === 'juris') editarJuris({ acordao: p.acordao, processo: p.numero, recorrente: p.recorrente, tributo: p.tributo, resultado: p.resultado, ementa: p.ementa, relator: (S.eu && S.eu.nome) || '', data_julgamento: (sessao(p.sessao_id) || {}).data || '' });
  });
}
function editarSessao(x) {
  x = x || { tipo: 'ORDINARIA' };
  const meus = x.id ? jProc().filter((p) => p.sessao_id === x.id) : [];
  const corpo = '<form class="form" id="fs" autocomplete="off">' +
    '<label>Data<input class="inp" type="date" name="data" value="' + esc(x.data || '') + '" required></label>' +
    '<label>Horário<input class="inp" type="time" name="hora" value="' + esc(x.hora || '') + '"></label>' +
    '<label>Tipo<select class="sel" name="tipo">' + [['ORDINARIA', 'Ordinária'], ['EXTRAORDINARIA', 'Extraordinária']].map((o) => '<option value="' + o[0] + '"' + (x.tipo === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select></label>' +
    '<label>Local / link<input class="inp" name="local" value="' + esc(x.local || '') + '"></label>' +
    '<label class="full">Observações / pauta<textarea class="inp" name="observacoes" style="min-height:70px">' + esc(x.observacoes || '') + '</textarea></label></form>' +
    (meus.length ? '<div class="sec-tit" style="margin-top:18px">Seus processos nesta sessão</div><div class="lista borda">' + meus.map(itemJrf).join('') + '</div>' : '');
  const botoes = [{ txt: 'Cancelar', valor: null }, { txt: 'Salvar', cls: 'pri', ic: 'check', acao: async (v) => {
    const d = Object.fromEntries(new FormData($('#fs', v)).entries()); d.id = x.id || null;
    if (!d.data) { toast('Informe a data da sessão.', true); return false; }
    const r = await api('jrf_sessao_salvar', { sessao: d }); substituir(S.dados.jrf.sessoes, r); S.dados.jrf.sessoes.sort((a, b) => (a.data + (a.hora || '')).localeCompare(b.data + (b.hora || ''))); redesenhar(); toast(x.id ? 'Sessão atualizada.' : 'Sessão cadastrada.');
  } }];
  if (x.id) botoes.unshift({ txt: 'Excluir', ic: 'lixo', cls: 'fant perigo esq', acao: async () => { if (!(await confirmar('Excluir sessão', 'Excluir a sessão de ' + fdata(x.data, true) + '? Os processos pautados nela ficam sem sessão.', 'Excluir', true))) return false; await api('jrf_sessao_excluir', { id: x.id }); S.dados.jrf.sessoes = jSess().filter((s) => s.id !== x.id); jProc().forEach((p) => { if (p.sessao_id === x.id) p.sessao_id = null; }); redesenhar(); toast('Sessão excluída.'); } });
  modal({ titulo: x.id ? 'Sessão de ' + fdata(x.data) : 'Nova sessão de julgamento', corpo, botoes, largo: !!meus.length });
  const v = $$('.veu').pop(); ligarJunta($('.lista', v) || v); $$('[data-s]', v).forEach((e) => { e.onclick = null; });
}
async function verJuris(id) {
  let j; try { j = await api('jrf_juris_ver', { id }); } catch (e) { return toast(e.message, true); }
  if (!j) return toast('Decisão não encontrada.', true);
  const L = (r, v) => v ? '<dt>' + r + '</dt><dd>' + v + '</dd>' : '';
  const link = j.link && /^https?:\/\//i.test(j.link) ? '<a href="' + esc(j.link) + '" target="_blank" rel="noopener" class="lnk">' + esc(j.link) + '</a>' : esc(j.link);
  const corpo = '<div class="tags" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">' + (j.tributo ? '<span class="chip nav">' + esc(j.tributo) + '</span>' : '') + (j.resultado ? '<span class="chip ' + resCls(j.resultado) + '">' + esc(JRES[j.resultado]) + '</span>' : '') + '</div>' +
    '<div class="ementa-box">' + esc(j.ementa) + '</div>' +
    '<dl class="det" style="margin-top:14px">' + L('Acórdão', esc(j.acordao)) + L('Processo', esc(j.processo)) + L('Julgamento', j.data_julgamento ? fdata(j.data_julgamento, true) : '') + L('Relator', esc(j.relator)) + L('Recorrente', esc(j.recorrente)) + L('Palavras-chave', esc(j.palavras_chave)) + L('Link', link) + '</dl>' +
    (j.inteiro_teor ? '<details class="teor"><summary>Inteiro teor</summary><div>' + esc(j.inteiro_teor) + '</div></details>' : '');
  const r = await modal({ titulo: j.acordao ? 'Acórdão ' + j.acordao : 'Decisão da Junta', corpo, largo: true, botoes: [
    { txt: 'Copiar ementa', ic: 'doc', cls: 'fant esq', acao: async () => { try { await navigator.clipboard.writeText(j.ementa); toast('Ementa copiada.'); } catch (e) { toast('Não foi possível copiar.', true); } return false; } },
    { txt: 'Fechar', valor: null }].concat(MEMBRO() ? [] : [{ txt: 'Editar', ic: 'editar', cls: 'pri', valor: 'editar' }]) });
  if (r === 'editar') editarJuris(j);
}
function editarJuris(j) {
  j = j || {};
  const inp = (n, rot, tipo, cls) => '<label class="' + (cls || '') + '">' + rot + '<input class="inp" name="' + n + '" type="' + (tipo || 'text') + '" value="' + esc(j[n] || '') + '"></label>';
  const corpo = '<form class="form" id="fjj" autocomplete="off">' +
    inp('acordao', 'Acórdão nº') + inp('processo', 'Processo administrativo') +
    inp('data_julgamento', 'Data do julgamento', 'date') + inp('relator', 'Relator(a)') +
    inp('recorrente', 'Recorrente') +
    '<label>Tributo<input class="inp" name="tributo" list="tribs2" value="' + esc(j.tributo || '') + '"><datalist id="tribs2">' + TRIBUTOS.map((t) => '<option value="' + esc(t) + '">').join('') + '</datalist></label>' +
    '<label>Resultado<select class="sel" name="resultado"><option value="">—</option>' + Object.entries(JRES).map((e) => '<option value="' + e[0] + '"' + (e[0] === j.resultado ? ' selected' : '') + '>' + e[1] + '</option>').join('') + '</select></label>' +
    inp('palavras_chave', 'Palavras-chave (separe por ;)') +
    '<label class="full">Ementa<textarea class="inp" name="ementa" style="min-height:120px" required>' + esc(j.ementa || '') + '</textarea></label>' +
    '<label class="full">Inteiro teor (opcional – também entra na busca)<textarea class="inp" name="inteiro_teor" style="min-height:90px">' + esc(j.inteiro_teor || '') + '</textarea></label>' +
    inp('link', 'Link para o documento', 'url', 'full') + '</form>';
  const botoes = [{ txt: 'Cancelar', valor: null }, { txt: 'Salvar', cls: 'pri', ic: 'check', acao: async (v) => {
    const d = Object.fromEntries(new FormData($('#fjj', v)).entries()); d.id = j.id || null;
    if (!String(d.ementa || '').trim()) { toast('Informe a ementa.', true); return false; }
    await api('jrf_juris_salvar', { juris: d });
    if (!j.id && S.dados && S.dados.jrf) S.dados.jrf.juris_total = (S.dados.jrf.juris_total || 0) + 1;
    toast(j.id ? 'Decisão atualizada.' : 'Decisão incluída na jurisprudência.'); S.jr = null; if (location.hash.startsWith('#/junta')) { S.jt = 'juris'; VIEWS.junta(); }
  } }];
  if (j.id) botoes.unshift({ txt: 'Excluir', ic: 'lixo', cls: 'fant perigo esq', acao: async () => { if (!(await confirmar('Excluir decisão', 'Excluir esta decisão da base de jurisprudência?', 'Excluir', true))) return false; await api('jrf_juris_excluir', { id: j.id }); if (S.dados && S.dados.jrf) S.dados.jrf.juris_total = Math.max(0, (S.dados.jrf.juris_total || 1) - 1); S.jr = null; toast('Decisão excluída.'); if (location.hash.startsWith('#/junta')) VIEWS.junta(); } });
  modal({ titulo: j.id ? 'Editar decisão' : 'Nova decisão na jurisprudência', corpo, largo: true, botoes });
}

// ---------- Assistente de voz e fila de ordens ----------
const API_AG = 'https://emerim.app.n8n.cloud/webhook/pgm-agente';
const OTIPO = { MEMORANDO: 'Memorando', MINUTAIA: 'MinutaIA', EPROC_DOCUMENTO: 'eproc', OUTRO: 'Outra' };
const OST = { NOVA: 'Na fila', EM_EXECUCAO: 'Em execução', AGUARDANDO_CONFIRMACAO: 'Aguardando sua confirmação', CONCLUIDA: 'Concluída', CANCELADA: 'Cancelada', ERRO: 'Com erro' };
const ordensLista = () => (S.dados && S.dados.ordens) || [];
const ordemAberta = (o) => ['NOVA', 'EM_EXECUCAO', 'AGUARDANDO_CONFIRMACAO', 'ERRO'].includes(o.status);
async function apiAg(acao, dados) {
  const r = await fetch(API_AG, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-pgm-token': S.token || '' }, body: JSON.stringify(Object.assign({ acao, token: S.token }, dados || {})) });
  let j = null; try { j = await r.json(); } catch (e) {}
  if (r.status === 401 || (j && j.erro === 'sessao')) { sair(true); throw new Error('Sua sessão expirou. Entre de novo.'); }
  if (!r.ok || !j || j.ok === false) throw new Error((j && j.erro) || 'Não foi possível falar com o assistente.');
  return j.dados;
}
S.chat = [];
S.falar = LS.get('falar', true);
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let reco = null, ouvindo = false;
let audioVoz = null, audioUrl = null, falaSeq = 0, audioEl = null;
// iPhone: o som só toca se o elemento de áudio for liberado num toque; liberamos no toque do microfone e reaproveitamos o mesmo elemento.
function desbloquearAudio() {
  try { if (!audioEl) { audioEl = new Audio(); audioEl.setAttribute('playsinline', ''); } audioEl.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA='; const p = audioEl.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
  try { if (window.speechSynthesis && !S.vozLiberada) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); S.vozLiberada = true; } } catch (e) {}
}
function calar() {
  falaSeq++;
  try { speechSynthesis.cancel(); } catch (e) {}
  if (audioVoz) { try { audioVoz.pause(); } catch (e) {} audioVoz = null; }
  if (audioUrl) { URL.revokeObjectURL(audioUrl); audioUrl = null; }
}
async function falar(txt) {
  if (!S.falar || !txt) return;
  calar(); const seq = falaSeq;
  try {
    const r = await fetch(API_AG, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-pgm-token': S.token || '' }, body: JSON.stringify({ acao: 'falar', token: S.token, texto: txt }) });
    const tipo = r.headers.get('content-type') || '';
    if (!r.ok || !/audio/.test(tipo)) throw new Error('sem audio');
    const blob = await r.blob();
    if (seq !== falaSeq || !$('#assist')) return;
    audioUrl = URL.createObjectURL(blob); audioVoz = audioEl || new Audio(); audioVoz.src = audioUrl;
    await audioVoz.play();
  } catch (e) { if (seq === falaSeq && $('#assist')) falarNavegador(txt); }
}
function falarNavegador(txt) {
  if (!window.speechSynthesis) return;
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(txt); u.lang = 'pt-BR'; const v = speechSynthesis.getVoices().find((x) => /pt[-_]BR/i.test(x.lang)); if (v) u.voice = v; u.rate = 1.05; speechSynthesis.speak(u); } catch (e) {}
}
function abrirAssistente(iniciarOuvindo) {
  if ($('#assist')) { if (iniciarOuvindo) ouvir(); return; }
  const p = document.createElement('div'); p.id = 'assist'; p.className = 'veu';
  p.innerHTML = '<div class="modal assist"><div class="mh"><h3>Assistente</h3><label class="som" title="Responder em áudio quando o comando for falado"><input type="checkbox" id="afalar"' + (S.falar ? ' checked' : '') + '>' + ic('som', 's') + '</label><button class="btn fant ico sm x" data-f>' + ic('x') + '</button></div>' +
    '<div class="mb"><div class="chat" id="achat"></div></div>' +
    '<div class="mf acomp"><button class="mic" id="amic" title="Falar">' + ic('mic') + '</button><textarea class="inp" id="atxt" rows="1" placeholder="' + (SR ? 'Toque no microfone e fale, ou digite aqui…' : 'Digite o comando (ou use o ditado do teclado)…') + '"></textarea><button class="btn pri ico" id="aenv" title="Enviar">' + ic('enviar', 's') + '</button></div></div>';
  document.body.appendChild(p);
  const fechar = () => { pararOuvir(); calar(); p.remove(); };
  p.addEventListener('click', (e) => { if (e.target === p || e.target.closest('[data-f]')) fechar(); });
  $('#afalar').onchange = (e) => { S.falar = e.target.checked; LS.set('falar', S.falar); if (!S.falar) calar(); };
  $('#amic').onclick = () => { desbloquearAudio(); return ouvindo ? pararOuvir() : ouvir(); };
  const t = $('#atxt');
  t.oninput = () => { t.style.height = 'auto'; t.style.height = Math.min(140, t.scrollHeight) + 'px'; };
  t.onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); enviarComando(); } };
  $('#aenv').onclick = () => { desbloquearAudio(); enviarComando(); };
  desenharChat();
  if (iniciarOuvindo && SR) ouvir(); else if (window.innerWidth > 760) t.focus();
}
function desenharChat() {
  const c = $('#achat'); if (!c) return;
  if (!S.chat.length) {
    c.innerHTML = '<div class="dicas"><p class="mut pq">Exemplos do que você pode pedir:</p>' + ['O que vence esta semana?', 'Quanto o Dr. Gustavo Belmonte recebeu de honorários este ano?', 'Quantas peças protocolei em outubro, e quantas foram contestações?', 'Quanto está aguardando memorando no CGHS?', 'No processo 5002388, manda memorando para a Fazenda com cópia da decisão e um resumo do processo.', 'No processo do Brocker, faz no MinutaIA uma impugnação com o prompt: …', 'Cria uma tarefa para revisar as contrarrazões na sexta.', 'Quando é a próxima sessão da Junta e quais processos meus estão pautados?']
      .map((x) => '<button class="chip-dica">' + esc(x) + '</button>').join('') + '<p class="pp mut" style="margin-top:12px">Pode perguntar qualquer informação do painel (prazos, antigos, memorandos, CGHS, Junta, audiências, cumprimentos, notícias); a resposta vem escrita e falada quando você pergunta pelo microfone. Memorandos, minutas e documentos do eproc entram na fila de ordens e só são enviados depois da sua confirmação.</p></div>';
    $$('.chip-dica', c).forEach((b) => { b.onclick = () => { const t = $('#atxt'); t.value = b.textContent.replace('…', ''); t.focus(); t.oninput(); }; });
    return;
  }
  c.innerHTML = S.chat.map((m) => '<div class="bal ' + (m.role === 'user' ? 'eu' : 'ia') + (m.erro ? ' erro' : '') + '">' + esc(m.content) +
    (m.extras ? '<div class="ext">' + m.extras + '</div>' : '') + '</div>').join('') + (S.pensando ? '<div class="bal ia pens"><span></span><span></span><span></span></div>' : '');
  c.scrollTop = c.scrollHeight; const mb = c.parentElement; mb.scrollTop = mb.scrollHeight;
}
function ouvir() {
  if (!SR) { toast('Este navegador não reconhece voz. Use o microfone do teclado para ditar.', true); $('#atxt') && $('#atxt').focus(); return; }
  calar();
  reco = new SR(); reco.lang = 'pt-BR'; reco.interimResults = true; reco.continuous = false; reco.maxAlternatives = 1;
  const t = $('#atxt'), base = t.value ? t.value.trim() + ' ' : '';
  let final = '';
  reco.onresult = (e) => { let parcial = ''; for (let i = e.resultIndex; i < e.results.length; i++) { const r = e.results[i]; if (r.isFinal) final += r[0].transcript; else parcial += r[0].transcript; } t.value = base + final + parcial; t.oninput(); };
  reco.onerror = (e) => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') toast('Permita o uso do microfone para este site.', true); else if (e.error !== 'no-speech' && e.error !== 'aborted') toast('Não consegui ouvir (' + e.error + ').', true); };
  reco.onend = () => { const enviar = ouvindo && !!final.trim(); ouvindo = false; $('#amic') && $('#amic').classList.remove('on'); if (enviar) enviarComando(true); };
  ouvindo = true; $('#amic').classList.add('on');
  try { reco.start(); } catch (e) { ouvindo = false; $('#amic').classList.remove('on'); }
}
function pararOuvir() { if (reco && ouvindo) { ouvindo = false; try { reco.stop(); } catch (e) {} } $('#amic') && $('#amic').classList.remove('on'); }
async function enviarComando(porVoz) {
  const t = $('#atxt'); const texto = (t.value || '').trim(); if (!texto || S.pensando) return;
  t.value = ''; t.oninput();
  const historico = S.chat.filter((m) => !m.erro).slice(-6).map((m) => ({ role: m.role, content: m.content }));
  S.chat.push({ role: 'user', content: texto }); S.pensando = true; desenharChat();
  try {
    const d = await apiAg('comando', { texto, historico });
    const ex = [];
    if (d.tarefas && d.tarefas.length) ex.push('<span class="chip ok">' + d.tarefas.length + ' tarefa(s) criada(s)</span>');
    if (d.ordens && d.ordens.length) ex.push('<a class="chip info" href="#/ordens">' + d.ordens.length + ' tarefa(s) na lista</a>');
    if (d.prazos) ex.push('<span class="chip">' + d.prazos + ' prazo(s) atualizado(s)</span>');
    if (d.junta) ex.push('<span class="chip">' + d.junta + ' processo(s) da Junta atualizado(s)</span>');
    if (d.ignoradas && d.ignoradas.length) ex.push('<span class="chip warn">não feito: ' + esc(d.ignoradas.join(', ')) + '</span>');
    S.chat.push({ role: 'assistant', content: d.resposta, extras: ex.join('') });
    if (porVoz === true) falar(d.fala || d.resposta);
    if (ex.length) { S.carregadoEm = 0; carregar(true).then(() => { rotaSemCarregar(); badges(); }).catch(() => {}); }
  } catch (e) { S.chat.push({ role: 'assistant', content: e.message, erro: true }); }
  S.pensando = false; desenharChat();
  $$('#achat a[href="#/ordens"]').forEach((a) => { a.onclick = () => { const v = $('#assist'); if (v) v.remove(); }; });
}
function itemOrdem(o) {
  const cls = o.status === 'AGUARDANDO_CONFIRMACAO' ? 'warn' : o.status === 'ERRO' ? 'bad' : o.status === 'CONCLUIDA' ? 'ok' : o.status === 'EM_EXECUCAO' ? 'info' : '';
  return '<div class="item clic" data-o="' + esc(o.id) + '"><span class="dot ' + cls + '"></span><div class="mid"><div class="t">' + (o.numero ? '<span class="num-t">' + o.numero + '.</span> ' : '') + esc(o.titulo) + '</div>' +
    '<div class="d">' + esc(o.instrucoes || (o.dados && o.dados.prompt_minutaia) || o.comando || '') .slice(0, 400) + '</div>' +
    '<div class="tags"><span class="chip nav">' + esc(OTIPO[o.tipo] || o.tipo) + '</span>' + (o.processo ? '<span class="chip">' + esc(o.processo) + '</span>' : '') + '<span class="chip ' + cls + '">' + esc(OST[o.status] || o.status) + '</span></div></div>' +
    '<div class="dir"><span class="pp mut">' + esc(new Date(o.criado_em).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })) + '</span></div></div>';
}
// ---------- CGHS – Conselho Gestor dos Honorários Sucumbenciais ----------
const API_CGHS = 'https://emerim.app.n8n.cloud/webhook/pgm-cghs';
const PASTA_CGHS = 'https://drive.google.com/drive/folders/1d_RfMkQA21XiWBx-a2pGznJN6lG4njTI';
S.cghs = null;
async function apiCghs() {
  const r = await fetch(API_CGHS, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-pgm-token': S.token || '' }, body: JSON.stringify({ acao: 'listar', token: S.token }) });
  let j = null; try { j = await r.json(); } catch (e) {}
  if (r.status === 401 || (j && j.erro === 'sessao')) { sair(true); throw new Error('Sua sessão expirou. Entre de novo.'); }
  if (!r.ok || !j || j.ok === false) throw new Error((j && j.erro) || 'Não foi possível ler a pasta do CGHS.');
  return j.dados;
}
const tipoArq = (a) => { const n = String(a.nome || '').toLowerCase(), t = String(a.tipo || ''); if (/pdf/.test(t) || n.endsWith('.pdf')) return 'PDF'; if (/spreadsheet|sheet|excel|opendocument\.spreadsheet/.test(t) || /\.(ods|xlsx?|csv)$/.test(n)) return 'Planilha'; if (/folder/.test(t)) return 'Pasta'; return 'Arquivo'; };
function htmlCghs(d) {
  const pasta = (d.pasta && d.pasta.link) || PASTA_CGHS;
  const ctrl = d.controle && d.controle.link;
  const meses = d.meses || [];
  const comArq = meses.filter((m) => (m.arquivos || []).length).length;
  const arq = (a) => '<a class="item clic" href="' + esc(a.link) + '" target="_blank" rel="noopener">' + ic(tipoArq(a) === 'Planilha' ? 'tabela' : 'doc') + '<div class="mid"><div class="t">' + esc(a.nome) + '</div><div class="d">' + tipoArq(a) + (a.modificado ? ' · atualizado em ' + new Date(a.modificado).toLocaleDateString('pt-BR') : '') + '</div></div>' + ic('externo', 's') + '</a>';
  return '<div class="card aviso" style="margin-top:14px"><div class="ico">' + ic('cghs', 's') + '</div><div><b>Conselho Gestor dos Honorários Sucumbenciais</b><p>Arquivos dos honorários pagos, mês a mês, lidos direto da pasta do CGHS no Google Drive (' + comArq + ' de ' + meses.length + ' meses com arquivos). Os arquivos abrem no Drive, em nova aba.</p>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><a class="btn pri sm" href="' + esc(ctrl || pasta) + '" target="_blank" rel="noopener">' + ic('tabela', 's') + '<span>Abrir controle online</span></a><a class="btn sm" href="' + esc(pasta) + '" target="_blank" rel="noopener">' + ic('externo', 's') + '<span>Abrir pasta no Drive</span></a></div></div></div>' +
    meses.map((m) => '<div class="sec-tit"><a href="' + esc(m.link) + '" target="_blank" rel="noopener" style="color:inherit">' + esc(m.nome) + '</a> <span class="bdg">' + (m.arquivos || []).length + '</span></div><div class="card"><div class="lista">' + ((m.arquivos || []).map(arq).join('') || vazio('Nenhum arquivo neste mês ainda.', 'doc')) + '</div></div>').join('') +
    ((d.soltos || []).length ? '<div class="sec-tit">Outros arquivos da pasta <span class="bdg">' + d.soltos.length + '</span></div><div class="card"><div class="lista">' + d.soltos.map(arq).join('') + '</div></div>' : '');
}
const MES_C = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const mesNome = (m) => { const [a, n] = String(m || '').split('-'); return n ? MES_C[+n - 1] + '/' + a : m; };
const pct = (a, b) => (a === null || b === null || !b) ? null : (a - b) / b * 100;
const fpct = (v) => v === null ? '<span class="mut">–</span>' : '<span class="' + (v > 0 ? 'c-ok' : v < 0 ? 'c-bad' : 'mut') + '">' + (v > 0 ? '▲ ' : v < 0 ? '▼ ' : '') + Math.abs(v).toLocaleString('pt-BR', { maximumFractionDigits: 1, minimumFractionDigits: 1 }) + '%</span>';
function htmlCghsMensal(l) {
  l = (l || []).slice().sort((a, b) => String(a.mes).localeCompare(String(b.mes)));
  const num = (v) => v === null || v === undefined || v === '' ? null : Number(v);
  const com = l.filter((m) => num(m.total) !== null);
  const max = Math.max(1, ...com.map((m) => num(m.total)));
  let antT = null, antC = null;
  const linhas = l.map((m) => {
    const t = num(m.total), c = num(m.cota_cheia);
    const vT = t === null ? null : pct(t, antT), vC = c === null ? null : pct(c, antC);
    if (t !== null) antT = t; if (c !== null) antC = c;
    return '<tr class="clic" data-cm="' + esc(m.mes) + '"><td class="nw"><b>' + esc(mesNome(m.mes)) + '</b>' + (m.competencia ? '<div class="pp mut">comp. ' + esc(m.competencia) + '</div>' : '') + '</td>' +
      '<td class="nw num-r">' + (t === null ? '<span class="mut">sem dados</span>' : '<b>' + fmoeda(t) + '</b>') + '<div class="cg-bar"><span style="width:' + (t === null ? 0 : Math.max(2, t / max * 100)).toFixed(1) + '%"></span></div></td>' +
      '<td class="nw num-r">' + fpct(vT) + '</td>' +
      '<td class="nw num-r">' + (c === null ? '<span class="mut">–</span>' : fmoeda(c)) + '</td>' +
      '<td class="nw num-r">' + fpct(vC) + '</td>' +
      '<td class="pp">' + (m.fonte_link ? '<a href="' + esc(m.fonte_link) + '" target="_blank" rel="noopener" onclick="event.stopPropagation()">' + esc(m.fonte || 'arquivo') + '</a>' : esc(m.fonte || '')) + (m.obs ? '<div class="mut">' + esc(m.obs) + '</div>' : '') + '</td></tr>';
  }).join('');
  const soma = com.reduce((x, m) => x + num(m.total), 0), cotas = l.filter((m) => num(m.cota_cheia) !== null);
  const somaC = cotas.reduce((x, m) => x + num(m.cota_cheia), 0);
  const ult = com[com.length - 1], pen = com[com.length - 2];
  const kpi = (rot, val, sub) => '<div class="card kpi"><div class="rot">' + rot + '</div><div class="val" style="font-size:20px">' + val + '</div><div class="sub">' + sub + '</div></div>';
  return '<div class="kpis cg-kpis" style="margin-top:14px">' +
    kpi('Último mês', ult ? fmoeda(ult.total) : '–', ult ? mesNome(ult.mes) + (pen ? ' · ' + fpct(pct(num(ult.total), num(pen.total))).replace(/<[^>]+>/g, '') + ' sobre ' + mesNome(pen.mes) : '') : '') +
    kpi('Cota cheia do último mês', ult && ult.cota_cheia ? fmoeda(ult.cota_cheia) : '–', ult ? mesNome(ult.mes) : '') +
    kpi('Média mensal', com.length ? fmoeda(soma / com.length) : '–', com.length + ' mês(es) com dados') +
    kpi('Média da cota cheia', cotas.length ? fmoeda(somaC / cotas.length) : '–', 'acumulado ' + fmoeda(somaC)) +
    kpi('Acumulado no ano', fmoeda(soma), 'total distribuído') +
    kpi('Maior mês', com.length ? fmoeda(Math.max(...com.map((m) => num(m.total)))) : '–', com.length ? mesNome(com.reduce((a, b) => num(b.total) > num(a.total) ? b : a).mes) : '') + '</div>' +
    '<div class="sec-tit">Comparativo mensal <button class="btn sm pri" data-cmn style="margin-left:auto">+ Lançar mês</button></div>' +
    '<div class="card tab-wrap" style="max-height:none"><table class="tab cg-tab"><thead><tr><th>Mês (pagamento)</th><th class="num-r">Total de honorários</th><th class="num-r">Variação</th><th class="num-r">Cota cheia</th><th class="num-r">Variação</th><th>Fonte</th></tr></thead><tbody>' +
    (linhas || '<tr><td colspan="6">' + vazio('Nenhum mês lançado ainda.', 'cghs') + '</td></tr>') + '</tbody></table></div>' +
    '<p class="pp mut" style="margin:10px 2px">Valores extraídos dos arquivos de rateio da pasta do CGHS (total distribuído e cota cheia = valor de quem recebe cota 1). A variação compara com o mês anterior que tem dados. Clique num mês para corrigir ou completar.</p>';
}
function editarCghsMes(m) {
  m = m || {};
  const corpo = '<form class="form" id="fcm" autocomplete="off">' +
    '<label>Mês do pagamento<input class="inp" type="month" name="mes" value="' + esc(m.mes || '') + '"' + (m.mes ? ' readonly' : '') + ' required></label>' +
    '<label>Competência<input class="inp" name="competencia" value="' + esc(m.competencia || '') + '" placeholder="ex.: Set/2026"></label>' +
    '<label>Total de honorários (R$)<input class="inp" name="total" inputmode="decimal" value="' + esc(m.total === null || m.total === undefined ? '' : Number(m.total).toLocaleString('pt-BR', { minimumFractionDigits: 2 })) + '"></label>' +
    '<label>Cota cheia (R$)<input class="inp" name="cota_cheia" inputmode="decimal" value="' + esc(m.cota_cheia === null || m.cota_cheia === undefined ? '' : Number(m.cota_cheia).toLocaleString('pt-BR', { minimumFractionDigits: 2 })) + '"></label>' +
    '<label>Arquivo de origem<input class="inp" name="fonte" value="' + esc(m.fonte || '') + '"></label>' +
    '<label>Link do arquivo<input class="inp" name="fonte_link" value="' + esc(m.fonte_link || '') + '"></label>' +
    '<label class="full">Observações<textarea class="inp" name="obs" style="min-height:60px">' + esc(m.obs || '') + '</textarea></label></form>';
  const bts = [{ txt: 'Cancelar', valor: null }, { txt: 'Salvar', cls: 'pri', ic: 'check', acao: async (v) => {
    const d = Object.fromEntries(new FormData($('#fcm', v)).entries());
    if (!/^\d{4}-\d{2}$/.test(d.mes || '')) { toast('Informe o mês.', true); return false; }
    const r = await api('cghs_mensal_salvar', { mes: d });
    S.cghsMensal = (S.cghsMensal || []).filter((x) => x.mes !== r.mes).concat([r]); VIEWS.cghs(); toast('Mês ' + mesNome(r.mes) + ' salvo.');
  } }];
  if (m.mes) bts.unshift({ txt: 'Excluir', ic: 'lixo', cls: 'fant perigo esq', acao: async () => { if (!(await confirmar('Excluir mês', 'Excluir o lançamento de ' + mesNome(m.mes) + '?', 'Excluir', true))) return false; await api('cghs_mensal_excluir', { mes: m.mes }); S.cghsMensal = (S.cghsMensal || []).filter((x) => x.mes !== m.mes); VIEWS.cghs(); toast('Mês excluído.'); } });
  modal({ titulo: m.mes ? 'Honorários de ' + mesNome(m.mes) : 'Lançar mês', corpo, botoes: bts });
}
document.head.insertAdjacentHTML('beforeend', '<style>.num-r{text-align:right}.cg-tab td,.cg-tab th{vertical-align:top}.cg-bar{height:5px;background:var(--surface-2);border-radius:9px;margin-top:5px;min-width:120px;overflow:hidden}.cg-bar span{display:block;height:100%;background:var(--gold);border-radius:9px}.c-ok{color:var(--ok);font-weight:700}.c-bad{color:var(--bad);font-weight:700}.cg-seg{margin:14px 0 0}</style>');
// ---------- CGHS – Rateio mensal (Lei 3.487/2023) ----------
// Quota: ativos/PG pelo tempo de exercício (art. 2º, I): <1 ano 50%, 1–2 anos 75%, 2+ 100%; aposentados (art. 2º, II): <1 ano 100%, 80, 60, 40, 20%, após 5 anos 0.
// Faixa = tempo completo no último dia do mês de competência; dias proporcionais na entrada/saída (art. 2º, §§1º e 5º).
// Cota cheia = total do Livro Razão ÷ soma (quota × fração de dias); diferença de centavos ajustada no último beneficiário.
const CG_MC = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const cgR2 = (v) => Math.round((Number(v) + Number.EPSILON) * 100) / 100;
const cgNum = (s) => +String(s).replace(/[()\s]/g, '').replace(/\./g, '').replace(',', '.');
const cgAnos = (ini, fim) => { const [a1, m1, d1] = ini.split('-').map(Number), [a2, m2, d2] = fim.split('-').map(Number); let n = a2 - a1; if (m2 < m1 || (m2 === m1 && d2 < d1)) n--; return n; };
const cgMesMais = (m, n) => { let [a, x] = m.split('-').map(Number); x += n; while (x > 12) { x -= 12; a++; } while (x < 1) { x += 12; a--; } return a + '-' + String(x).padStart(2, '0'); };
const cgFimMes = (m) => { const [a, x] = m.split('-').map(Number); return m + '-' + String(new Date(Date.UTC(a, x, 0)).getUTCDate()).padStart(2, '0'); };
const cgDiasMes = (m) => +cgFimMes(m).slice(8);
const cgPct = (q) => (q * 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + '%';
const CG_QUOTAS = [1, 0.8, 0.75, 0.6, 0.5, 0.4, 0.2, 0];
function cgRegra(p, comp) {
  const c0 = comp + '-01', c1 = cgFimMes(comp), dm = cgDiasMes(comp);
  const ini = p.exercicio && p.exercicio > c0 ? p.exercicio : c0;
  const fim = p.saida && p.saida < c1 ? p.saida : c1;
  if ((p.exercicio && p.exercicio > c1) || (p.saida && p.saida < c0)) return { situacao: 'Fora do período', quota: 0, dias: 0, regra: p.saida && p.saida < c0 ? 'Saiu em ' + fdata(p.saida) : 'Exercício a partir de ' + fdata(p.exercicio) };
  const dias = Math.max(0, Math.round((dt(fim) - dt(ini)) / 864e5) + 1);
  let quota, regra, situacao;
  if (p.aposentadoria && p.aposentadoria <= c1) {
    const n = cgAnos(p.aposentadoria, c1); quota = [1, 0.8, 0.6, 0.4, 0.2][n] ?? 0; situacao = 'Aposentado';
    regra = 'Aposentadoria em ' + fdata(p.aposentadoria) + ' · ' + n + (n === 1 ? ' ano completo' : ' anos completos') + (quota ? '' : ' (direito encerrado após 5 anos)');
  } else if (p.exercicio) {
    const n = cgAnos(p.exercicio, c1); quota = n < 1 ? 0.5 : n < 2 ? 0.75 : 1; situacao = 'Ativo';
    regra = 'Exercício em ' + fdata(p.exercicio) + ' · ' + n + (n === 1 ? ' ano completo' : ' anos completos');
  } else { quota = 1; situacao = 'Ativo'; regra = 'Mais de 2 anos de exercício'; }
  if (dias < dm) regra += ' · ' + dias + ' de ' + dm + ' dias no mês';
  return { situacao, quota, dias, regra };
}
// Monta o rateio a partir da lista (com ajustes manuais de quota/dias em r.itens) e do total.
function cgCalcular(r) {
  const dm = cgDiasMes(r.competencia);
  r.itens.forEach((i) => { i.fator = Math.min(1, Math.max(0, (+i.dias || 0) / dm)); i.peso = +(i.quota * i.fator).toFixed(6); });
  r.soma_quotas = +r.itens.reduce((s, i) => s + i.peso, 0).toFixed(6);
  r.cota_cheia = r.soma_quotas ? r.total / r.soma_quotas : 0;
  r.itens.forEach((i) => { i.valor = cgR2(i.peso * r.cota_cheia); i.ajuste = 0; });
  const dif = cgR2(r.total - r.itens.reduce((s, i) => s + i.valor, 0));
  const ult = r.itens.filter((i) => i.peso > 0).pop();
  if (ult && dif) { ult.valor = cgR2(ult.valor + dif); ult.ajuste = dif; }
  return r;
}
function cgNovoRateio(comp, total, contas, arquivo, periodo) {
  const itens = (S.cgRat.procuradores || []).map((p) => { const g = cgRegra(p, comp); return { id: p.id, nome: p.nome, matricula: p.matricula, contrato: p.contrato, situacao: g.situacao, regra: g.regra, quota: g.quota, quota_lei: g.quota, dias: g.dias, dias_lei: g.dias }; })
    .filter((i) => i.situacao !== 'Fora do período');
  return cgCalcular({ competencia: comp, mes: cgMesMais(comp, 1), total: cgR2(total), contas: contas || [], arquivo: arquivo || null, periodo_ini: periodo && periodo[0], periodo_fim: periodo && periodo[1], itens });
}
// Leitura do Livro Razão (PDF do Atende.Net) no próprio navegador.
let cgPdfJs = null;
function cgCarregarPdfJs() {
  if (cgPdfJs) return cgPdfJs;
  cgPdfJs = new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
    s.onload = () => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'; res(window.pdfjsLib); };
    s.onerror = () => { cgPdfJs = null; rej(new Error('Não foi possível carregar o leitor de PDF.')); };
    document.head.appendChild(s);
  });
  return cgPdfJs;
}
async function cgLerRazao(file) {
  const pdfjs = await cgCarregarPdfJs();
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  let t = '';
  for (let i = 1; i <= doc.numPages; i++) { const c = await (await doc.getPage(i)).getTextContent(); t += c.items.map((x) => x.str).join(' ') + ' '; }
  t = t.replace(/\s+/g, ' ');
  const per = t.match(/Per[ií]odo:\s*(\d{2})\/(\d{2})\/(\d{4})\s*at[ée]\s*(\d{2})\/(\d{2})\/(\d{4})/i);
  if (!/Livro Raz[ãa]o/i.test(t) || !per) throw new Error('O arquivo não parece ser o Livro Razão (não encontrei o período).');
  const periodo = [per[3] + '-' + per[2] + '-' + per[1], per[6] + '-' + per[5] + '-' + per[4]];
  const re = /(\d{20})\s*\((\d+)\)\s*[-–­]?\s*(.+?)\s*Saldo Anterior:\s*(\(?[\d.]+,\d{2}\)?)|Total da Conta:\s*\(?([\d.]+,\d{2})\)?\s+\(?([\d.]+,\d{2})\)?\s+\(?([\d.]+,\d{2})\)?/g;
  const contas = {}; let cur = null, m;
  while ((m = re.exec(t))) {
    if (m[1]) { cur = m[2]; if (!contas[cur]) contas[cur] = { codigo: m[2], conta: m[1], nome: m[3].trim(), saldo_ant: cgNum(m[4]), debito: null, credito: null, saldo: null }; }
    else if (cur && contas[cur].credito === null) { Object.assign(contas[cur], { debito: cgNum(m[5]), credito: cgNum(m[6]), saldo: cgNum(m[7]) }); }
  }
  const l = Object.values(contas).sort((a, b) => a.codigo.localeCompare(b.codigo));
  if (!l.length || l.some((c) => c.credito === null)) throw new Error('Não consegui ler o "Total da Conta" de todas as contas do Livro Razão.');
  l.forEach((c) => { c.ok = Math.abs(cgR2(c.saldo - c.saldo_ant) - cgR2(c.credito - c.debito)) < 0.01; });
  return { periodo, contas: l, total: cgR2(l.reduce((s, c) => s + c.credito - c.debito, 0)) };
}
// Extrato Banrisul (PDF impresso do internet banking): créditos "RESGATE/PAGAMENTO DEPOSITO JUDICIAL" → pgm.cghs_ingressos.
async function cgLinhasPdf(file) {
  const pdfjs = await cgCarregarPdfJs();
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const out = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const c = await (await doc.getPage(i)).getTextContent(); const L = {};
    c.items.forEach((x) => { if (!x.str || !x.str.trim()) return; const y = Math.round(x.transform[5]); const k = Object.keys(L).find((v) => Math.abs(v - y) <= 2) ?? y; (L[k] = L[k] || []).push([x.transform[4], x.str]); });
    Object.keys(L).map(Number).sort((a, b) => b - a).forEach((y) => out.push(L[y].sort((a, b) => a[0] - b[0]).map((v) => v[1]).join(' ').replace(/\s+/g, ' ').trim()));
  }
  return out;
}
const CG_MESES3 = { JAN: '01', FEV: '02', MAR: '03', ABR: '04', MAI: '05', JUN: '06', JUL: '07', AGO: '08', SET: '09', OUT: '10', NOV: '11', DEZ: '12' };
function cgLerExtrato(linhas) {
  const t = linhas.join('\n');
  const cm = t.match(/CONTA\s*\.*\s*:\s*(\d{2}\.\d{6}\.\d-\d)/i);
  if (!/BANRISUL|B A N R I S U L/i.test(t) || !cm) return null;
  let mes = null, dia = null; const itens = [];
  linhas.forEach((l) => {
    const mm = l.match(/MOVIMENTOS\s+(JAN|FEV|MAR|ABR|MAI|JUN|JUL|AGO|SET|OUT|NOV|DEZ)\/(\d{4})/i); if (mm) { mes = mm[2] + '-' + CG_MESES3[mm[1].toUpperCase()]; dia = null; return; }
    if (!mes) return;
    const m = l.match(/^(?:(\d{2})\s+)?(.+?)\s+(\d{4,8})\s+([\d.]+,\d{2})(-?)$/);
    if (!m) return;
    if (m[1]) dia = m[1];
    if (m[5] || !dia || !/RESGATE\/PAGAMENTO DEPOSITO JUDICIAL/i.test(m[2])) return;
    itens.push({ data: mes + '-' + dia, documento: m[3], valor: cgNum(m[4]), historico: m[2].trim().toUpperCase() });
  });
  return { conta: cm[1], itens };
}
function cgCsv(r) {
  const n = (v) => Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const q = (s) => '"' + String(s ?? '').replace(/"/g, '""') + '"';
  const ls = [['NOME', 'MATRÍCULA', 'CONTRATO', 'SITUAÇÃO', 'QUOTA', 'DIAS', 'PESO', 'VALOR'].join(';')]
    .concat(r.itens.map((i) => [q(i.nome), q(i.matricula), q(i.contrato), q(i.situacao), cgPct(i.quota), i.dias ?? '', String(i.peso).replace('.', ','), n(i.valor)].join(';')))
    .concat(['', ['TOTAL', '', '', '', '', '', String(r.soma_quotas).replace('.', ','), n(r.total)].join(';'), ['COTA CHEIA', '', '', '', '', '', '', n(r.cota_cheia)].join(';')]);
  const [a, x] = r.competencia.split('-');
  const nome = 'Rateio_' + CG_MC[+cgMesMais(r.competencia, 1).slice(5) - 1] + '_Comp_' + CG_MC[+x - 1].slice(0, 3) + '_' + a + '.csv';
  const url = URL.createObjectURL(new Blob(['﻿' + ls.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  const el = document.createElement('a'); el.href = url; el.download = nome; document.body.appendChild(el); el.click(); el.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function cgTabela(r, editar) {
  const opc = (q) => CG_QUOTAS.map((v) => '<option value="' + v + '"' + (v === +q ? ' selected' : '') + '>' + cgPct(v) + '</option>').join('');
  const dm = cgDiasMes(r.competencia);
  return '<div class="card tab-wrap" style="max-height:none"><table class="tab cg-tab"><thead><tr><th>#</th><th>Procurador</th><th>Regra aplicada</th><th class="num-r">Quota</th><th class="num-r">Dias</th><th class="num-r">Valor</th></tr></thead><tbody>' +
    r.itens.map((i, k) => {
      const mud = editar && (i.quota !== i.quota_lei || i.dias !== i.dias_lei);
      return '<tr' + (mud ? ' class="cg-mud"' : '') + '><td class="mut">' + (k + 1) + '</td><td><b>' + esc(i.nome) + '</b><div class="pp mut">mat. ' + esc(i.matricula || '–') + ' · contrato ' + esc(i.contrato || '–') + (i.situacao === 'Aposentado' ? ' · aposentado' : '') + '</div></td>' +
        '<td class="pp">' + esc(i.regra || '') + (mud ? '<div class="c-bad">ajustado manualmente</div>' : '') + (i.ajuste ? '<div class="mut">ajuste de centavos: ' + fmoeda(i.ajuste) + '</div>' : '') + '</td>' +
        '<td class="nw num-r">' + (editar ? '<select class="inp cg-q" data-k="' + k + '">' + opc(i.quota) + '</select>' : cgPct(i.quota)) + '</td>' +
        '<td class="nw num-r">' + (editar ? '<input class="inp cg-d" data-k="' + k + '" type="number" min="0" max="' + dm + '" value="' + i.dias + '">' : (i.dias ?? Math.round((+i.fator || 0) * dm))) + '</td>' +
        '<td class="nw num-r"><b>' + fmoeda(i.valor) + '</b></td></tr>';
    }).join('') +
    '</tbody><tfoot><tr><td></td><td><b>Total</b> · ' + r.itens.filter((i) => i.peso > 0).length + ' beneficiários</td><td class="pp mut">soma das quotas ' + String(r.soma_quotas).replace('.', ',') + '</td><td></td><td></td><td class="nw num-r"><b>' + fmoeda(r.itens.reduce((s, i) => s + i.valor, 0)) + '</b></td></tr></tfoot></table></div>';
}
function cgContas(r) {
  return '<div class="card tab-wrap" style="max-height:none"><table class="tab cg-tab"><thead><tr><th>Conta</th><th class="num-r">Débito</th><th class="num-r">Crédito</th><th class="num-r">Líquido</th></tr></thead><tbody>' +
    (r.contas || []).map((c) => '<tr><td><b>' + esc(c.codigo) + '</b> <span class="pp mut">' + esc(c.nome || '') + '</span>' + (c.ok === false ? '<div class="c-bad pp">saldo não confere com o movimento</div>' : '') + '</td><td class="nw num-r">' + fmoeda(c.debito) + '</td><td class="nw num-r">' + fmoeda(c.credito) + '</td><td class="nw num-r"><b>' + fmoeda(cgR2(c.credito - c.debito)) + '</b></td></tr>').join('') +
    '</tbody><tfoot><tr><td><b>Total a ratear</b></td><td></td><td></td><td class="nw num-r"><b>' + fmoeda(r.total) + '</b></td></tr></tfoot></table></div>';
}
const cgComp = (m) => { const [a, x] = String(m).split('-'); return CG_MC[+x - 1] + '/' + a; };
function cgKpis(r) {
  const kpi = (rot, val, sub) => '<div class="card kpi"><div class="rot">' + rot + '</div><div class="val" style="font-size:20px">' + val + '</div><div class="sub">' + sub + '</div></div>';
  const ben = r.itens.filter((i) => i.peso > 0);
  return '<div class="kpis cg-kpis">' + kpi('Total a ratear', fmoeda(r.total), 'Livro Razão de ' + cgComp(r.competencia)) + kpi('Cota cheia (100%)', fmoeda(cgR2(r.cota_cheia)), 'total ÷ ' + String(r.soma_quotas).replace('.', ',')) +
    kpi('Beneficiários', ben.length, (r.itens.length - ben.length) ? (r.itens.length - ben.length) + ' sem quota' : 'todos com quota') + kpi('Pagamento', cgComp(r.mes), 'até o 5º dia útil (art. 8º)') + '</div>';
}
function htmlCghsRateio(d) {
  const rs = d.rateios || [], pr = d.procuradores || [], r = S.cgRascunho;
  let h = '<div class="card aviso" style="margin-top:14px"><div class="ico">' + ic('cghs', 's') + '</div><div><b>Rateio mensal dos honorários</b><p>Envie o Livro Razão do mês (PDF do Atende.Net) e, se quiser, junto os extratos das contas 04.001781.0-4 e 04.263706.0-3 (PDF do Banrisul): os resgates de depósito judicial vão para "Ingressos judiciais". O app lê o total das contas de sucumbência, aplica as quotas da Lei 3.487/2023 a cada procurador e divide o valor. Confira, ajuste se preciso e salve: o mês entra também no comparativo.</p>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><label class="btn pri sm" style="cursor:pointer">' + ic('doc', 's') + '<span>Enviar Livro Razão e extratos (PDF)</span><input type="file" accept="application/pdf,.pdf" multiple data-cgpdf hidden></label>' +
    '<button class="btn sm" data-cgproc>' + ic('lista', 's') + '<span>Procuradores (' + pr.length + ')</span></button>' +
    '<button class="btn sm fant" data-cgman>' + ic('editar', 's') + '<span>Informar total manualmente</span></button></div></div></div>';
  if (r) {
    const ja = rs.find((x) => x.mes === r.mes);
    h += '<div class="sec-tit">Conferência · competência ' + esc(cgComp(r.competencia)) + (r.arquivo ? ' <span class="chip">' + esc(r.arquivo) + '</span>' : '') + '</div>' +
      (ja ? '<div class="card aviso" style="margin-bottom:12px"><div class="ico">' + ic('alerta', 's') + '</div><div><p>Já existe rateio salvo para o pagamento de ' + esc(cgComp(r.mes)) + '. Salvar vai substituí-lo.</p></div></div>' : '') +
      cgKpis(r) + (r.contas && r.contas.length ? '<div class="sec-tit">Contas do Livro Razão</div>' + cgContas(r) : '') +
      '<div class="sec-tit">Rateio por procurador <span class="pp mut" style="font-weight:400">quota e dias podem ser ajustados</span></div>' + cgTabela(r, true) +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;margin:12px 0"><button class="btn sm fant" data-cgdesc>' + ic('x', 's') + '<span>Descartar</span></button><button class="btn sm" data-cgcsvr>' + ic('tabela', 's') + '<span>Exportar planilha</span></button><button class="btn sm pri" data-cgsalvar>' + ic('check', 's') + '<span>Salvar rateio de ' + esc(cgComp(r.mes)) + '</span></button></div>';
  }
  h += '<div class="sec-tit">Rateios salvos <span class="bdg">' + rs.length + '</span></div><div class="card tab-wrap" style="max-height:none"><table class="tab cg-tab"><thead><tr><th>Pagamento</th><th>Competência</th><th class="num-c">Total</th><th class="num-c">Cota cheia</th><th class="num-c">Beneficiários</th></tr></thead><tbody>' +
    (rs.map((x) => '<tr class="clic" data-cgr="' + esc(x.mes) + '"><td class="nw"><b>' + esc(cgComp(x.mes)) + '</b></td><td class="nw">' + esc(cgComp(x.competencia)) + '</td><td class="nw num-c"><b>' + fmoeda(x.total) + '</b></td><td class="nw num-c">' + fmoeda(cgR2(x.cota_cheia)) + '</td><td class="nw num-c">' + (x.itens || []).filter((i) => i.peso > 0).length + '</td></tr>').join('') ||
      '<tr><td colspan="5">' + vazio('Nenhum rateio salvo ainda. Envie o Livro Razão do mês.', 'cghs') + '</td></tr>') + '</tbody></table></div>';
  return h;
}
function cgVerRateio(x) {
  const corpo = cgKpis(x) + (x.contas && x.contas.length ? '<div class="sec-tit">Contas do Livro Razão</div>' + cgContas(x) : '') + '<div class="sec-tit">Rateio por procurador</div>' + cgTabela(x, false) +
    '<p class="pp mut" style="margin:10px 2px">' + (x.arquivo ? 'Arquivo: ' + esc(x.arquivo) + ' · ' : '') + 'salvo por ' + esc(x.atualizado_por || '–') + ' em ' + esc(new Date(x.atualizado_em).toLocaleString('pt-BR')) + '</p>';
  modal({ titulo: 'Rateio de ' + cgComp(x.mes) + ' (comp. ' + cgComp(x.competencia) + ')', largo: true, corpo, botoes: [
    { txt: 'Excluir', ic: 'lixo', cls: 'fant perigo esq', acao: async () => { if (!(await confirmar('Excluir rateio', 'Excluir o rateio de ' + cgComp(x.mes) + '? O comparativo mensal não é alterado.', 'Excluir', true))) return false; await api('cghs_rateio_excluir', { mes: x.mes }); S.cgRat.rateios = S.cgRat.rateios.filter((y) => y.mes !== x.mes); VIEWS.cghs(); toast('Rateio excluído.'); } },
    { txt: 'Exportar planilha', ic: 'tabela', acao: () => { cgCsv(x); return false; } },
    { txt: 'Fechar', cls: 'pri', valor: null }] });
}
function cgEditarProc(p) {
  p = p || {};
  const corpo = '<form class="form" id="fcp" autocomplete="off">' +
    '<label class="full">Nome<input class="inp" name="nome" value="' + esc(p.nome || '') + '" required></label>' +
    '<label>Matrícula<input class="inp" name="matricula" value="' + esc(p.matricula || '') + '"></label>' +
    '<label>Contrato<input class="inp" name="contrato" value="' + esc(p.contrato || '1') + '"></label>' +
    '<label>Início do exercício<input class="inp" type="date" name="exercicio" value="' + esc(p.exercicio || '') + '"><span class="pp mut">em branco = mais de 2 anos (100%)</span></label>' +
    '<label>Aposentadoria<input class="inp" type="date" name="aposentadoria" value="' + esc(p.aposentadoria || '') + '"></label>' +
    '<label>Saída (exoneração, demissão, fim do PG)<input class="inp" type="date" name="saida" value="' + esc(p.saida || '') + '"></label>' +
    '<label>Ordem na lista<input class="inp" type="number" name="ordem" value="' + esc(p.ordem ?? '') + '"></label>' +
    '<label class="full">Observações<textarea class="inp" name="obs" style="min-height:60px">' + esc(p.obs || '') + '</textarea></label></form>';
  const bts = [{ txt: 'Cancelar', valor: null }, { txt: 'Salvar', cls: 'pri', ic: 'check', acao: async (v) => {
    const d = Object.fromEntries(new FormData($('#fcp', v)).entries()); d.id = p.id || null;
    if (!String(d.nome || '').trim()) { toast('Informe o nome.', true); return false; }
    const r = await api('cghs_proc_salvar', { procurador: d });
    S.cgRat.procuradores = S.cgRat.procuradores.filter((x) => x.id !== r.id).concat([r]).sort((a, b) => (a.ordem ?? 1e9) - (b.ordem ?? 1e9) || a.nome.localeCompare(b.nome));
    toast('Procurador salvo.'); setTimeout(cgListaProc, 50);
  } }];
  if (p.id) bts.unshift({ txt: 'Excluir', ic: 'lixo', cls: 'fant perigo esq', acao: async () => { if (!(await confirmar('Excluir procurador', 'Excluir ' + p.nome + ' da lista do rateio? Os rateios já salvos não mudam.', 'Excluir', true))) return false; await api('cghs_proc_excluir', { id: p.id }); S.cgRat.procuradores = S.cgRat.procuradores.filter((x) => x.id !== p.id); toast('Procurador excluído.'); setTimeout(cgListaProc, 50); } });
  modal({ titulo: p.id ? p.nome : 'Novo procurador', corpo, botoes: bts });
}
function cgListaProc() {
  const comp = S.cgRascunho ? S.cgRascunho.competencia : cgMesMais(hoje().slice(0, 7), -1);
  const corpo = '<p class="pp mut" style="margin:0 0 10px">Quota calculada para a competência ' + esc(cgComp(comp)) + '. Clique para editar datas de exercício, aposentadoria ou saída.</p><div class="lista">' +
    S.cgRat.procuradores.map((p) => { const g = cgRegra(p, comp); return '<a class="item clic" data-cgp="' + esc(p.id) + '"><div class="mid"><div class="t">' + esc(p.nome) + '</div><div class="d">mat. ' + esc(p.matricula || '–') + ' · ' + esc(g.regra) + '</div></div><span class="chip' + (g.quota === 1 ? '' : ' ouro') + '">' + cgPct(g.quota) + '</span></a>'; }).join('') + '</div>';
  const v = modal({ titulo: 'Procuradores do rateio (' + S.cgRat.procuradores.length + ')', largo: true, corpo, botoes: [{ txt: '+ Novo procurador', cls: 'esq', acao: () => { setTimeout(() => cgEditarProc(), 50); } }, { txt: 'Fechar', cls: 'pri', valor: null }] });
  setTimeout(() => $$('[data-cgp]').forEach((a) => { a.onclick = () => { const p = S.cgRat.procuradores.find((x) => x.id === a.dataset.cgp); const f = $('.veu [data-f]'); if (f) f.click(); setTimeout(() => cgEditarProc(p), 60); }; }), 30);
  v.then(() => { if (location.hash.startsWith('#/cghs')) VIEWS.cghs(); });
}
function cgTotalManual() {
  const comp0 = cgMesMais(hoje().slice(0, 7), -1);
  const corpo = '<form class="form" id="fcman" autocomplete="off"><label>Competência (mês do Livro Razão)<input class="inp" type="month" name="comp" value="' + comp0 + '" required></label>' +
    '<label>Total a ratear (R$)<input class="inp" name="total" inputmode="decimal" required></label></form>';
  modal({ titulo: 'Rateio com total informado', corpo, botoes: [{ txt: 'Cancelar', valor: null }, { txt: 'Calcular', cls: 'pri', ic: 'check', acao: (v) => {
    const d = Object.fromEntries(new FormData($('#fcman', v)).entries()); const t = cgNum(String(d.total || '').includes(',') ? d.total : String(d.total || '').replace('.', ','));
    if (!/^\d{4}-\d{2}$/.test(d.comp || '') || !(t > 0)) { toast('Informe competência e total.', true); return false; }
    S.cgRascunho = cgNovoRateio(d.comp, t, [], 'total informado manualmente'); VIEWS.cghs();
  } }] });
}
async function cgSalvarRascunho() {
  const r = S.cgRascunho;
  const sai = await api('cghs_rateio_salvar', { rateio: { mes: r.mes, competencia: r.competencia, periodo_ini: r.periodo_ini, periodo_fim: r.periodo_fim, contas: r.contas, total: r.total, soma_quotas: r.soma_quotas, cota_cheia: r.cota_cheia, arquivo: r.arquivo,
    itens: r.itens.map((i) => ({ id: i.id, nome: i.nome, matricula: i.matricula, contrato: i.contrato, situacao: i.situacao, regra: i.regra + (i.quota !== i.quota_lei || i.dias !== i.dias_lei ? ' · ajustado manualmente' : ''), quota: i.quota, fator: i.fator, peso: i.peso, valor: i.valor, ajuste: i.ajuste })) } });
  S.cgRat.rateios = S.cgRat.rateios.filter((x) => x.mes !== sai.mes).concat([sai]).sort((a, b) => b.mes.localeCompare(a.mes));
  S.cghsMensal = null; S.cgRascunho = null; VIEWS.cghs(); toast('Rateio de ' + cgComp(sai.mes) + ' salvo.');
}
function cgLigarRateio() {
  const f = $('[data-cgpdf]');
  // aceita o Livro Razão e os extratos Banrisul juntos (08/12/2026)
  if (f) f.onchange = async () => {
    const files = [...(f.files || [])]; f.value = ''; if (!files.length) return;
    toast(files.length > 1 ? 'Lendo ' + files.length + ' arquivos…' : 'Lendo o arquivo…');
    const res = []; let z = null, zNome = '';
    for (const file of files) {
      try {
        const ex = cgLerExtrato(await cgLinhasPdf(file));
        if (ex) {
          if (!ex.itens.length) { res.push(['', file.name, 'extrato da conta ' + ex.conta + ' sem resgates de depósito judicial']); continue; }
          const r = await api('cghs_ing_importar', { conta: ex.conta, arquivo: file.name, itens: ex.itens });
          res.push(['ok', file.name, 'extrato da conta ' + ex.conta + ': ' + r.lidos + ' resgate(s) de depósito judicial, ' + r.inseridos + ' novo(s)' + (r.inseridos ? ' (' + fmoeda(r.valor_inserido) + ') incluídos em Ingressos judiciais' : ' – já estavam lançados')]);
          S.cgIng = null; continue;
        }
        z = await cgLerRazao(file); zNome = file.name;
        res.push(['ok', file.name, 'Livro Razão de ' + fdata(z.periodo[0]) + ' a ' + fdata(z.periodo[1]) + ' – total a ratear ' + fmoeda(z.total)]);
      } catch (e) { res.push(['erro', file.name, e.message || 'não consegui ler o PDF']); }
    }
    if (z) {
      const comp = z.periodo[0].slice(0, 7);
      if (z.periodo[1].slice(0, 7) !== comp) res.push(['erro', zNome, 'o período do Livro Razão abrange mais de um mês']);
      if (z.contas.some((c) => !c.ok)) res.push(['erro', zNome, 'o saldo de alguma conta não bate com o movimento – confira']);
      S.cgRascunho = cgNovoRateio(comp, z.total, z.contas, zNome, z.periodo);
    }
    VIEWS.cghs();
    if (res.length === 1 && res[0][0] === 'ok' && z) return toast('Livro Razão lido.');
    modal({ titulo: 'Arquivos lidos', corpo: '<div class="lista">' + res.map((x) => '<div class="item"><span class="dot ' + (x[0] === 'ok' ? 'ok' : x[0] === 'erro' ? 'bad' : '') + '"></span><div class="mid"><div class="t">' + esc(x[1]) + '</div><div class="d">' + esc(x[2]) + '</div></div></div>').join('') + '</div>', botoes: [{ txt: 'OK', cls: 'pri', valor: null }] });
  };
  const on = (s, fn) => { const e = $(s); if (e) e.onclick = fn; };
  on('[data-cgproc]', cgListaProc);
  on('[data-cgman]', cgTotalManual);
  on('[data-cgdesc]', () => { S.cgRascunho = null; VIEWS.cghs(); });
  on('[data-cgcsvr]', () => cgCsv(S.cgRascunho));
  on('[data-cgsalvar]', async (e) => { const b = e.currentTarget; b.disabled = true; try { await cgSalvarRascunho(); } catch (err) { toast(err.message, true); b.disabled = false; } });
  $$('.cg-q').forEach((s) => { s.onchange = () => { S.cgRascunho.itens[+s.dataset.k].quota = +s.value; cgCalcular(S.cgRascunho); VIEWS.cghs(); }; });
  $$('.cg-d').forEach((s) => { s.onchange = () => { const dm = cgDiasMes(S.cgRascunho.competencia); S.cgRascunho.itens[+s.dataset.k].dias = Math.min(dm, Math.max(0, Math.round(+s.value || 0))); cgCalcular(S.cgRascunho); VIEWS.cghs(); }; });
  $$('[data-cgr]').forEach((tr) => { tr.onclick = () => cgVerRateio(S.cgRat.rateios.find((x) => x.mes === tr.dataset.cgr)); });
}
document.head.insertAdjacentHTML('beforeend', '<style>.cg-kpis{margin-bottom:4px}.cg-tab select.inp,.cg-tab input.inp{height:32px;padding:0 8px;width:auto;min-width:78px;text-align:right}.cg-tab tfoot td{border-top:2px solid var(--line-2)}.cg-mud td{background:color-mix(in srgb,var(--gold) 10%,transparent)}.ing-mh th{white-space:normal!important;vertical-align:bottom;line-height:1.25}.ing-mh th .mut{font-weight:400;text-transform:none;letter-spacing:0;font-size:11px}.ing-tot td{border-top:1px solid var(--line-2)!important;background:color-mix(in srgb,var(--gold) 6%,transparent)}.ing-tot tr:first-child td{border-top:2px solid var(--line-2)!important}.ing-ord{cursor:pointer;user-select:none;white-space:nowrap}.ing-ord .seta{opacity:.45;font-size:10px}.ing-ord.on .seta{opacity:1;color:var(--gold)}</style>');
// ---------- CGHS – Ingressos judiciais (extratos Banrisul) ----------
// Créditos "RESGATE/PAGAMENTO DEPOSITO JUDICIAL" das contas 04.001781.0-4 (PMNH) e 04.263706.0-3 (Sucumbência CPC), lidos dos extratos mensais.
const ING_CONTA = { '04.001781.0-4': 'Conta movimento PMNH', '04.263706.0-3': 'Sucumbência CPC' };
const ING_SIT = { A_IDENTIFICAR: 'A identificar', AGUARDA_MEMO: 'Aguardando memorando', HONORARIOS: 'Com honorários', SEM_HONORARIOS: 'Sem honorários', RATEADO: 'Já rateado' };
const ING_COR = { A_IDENTIFICAR: 'warn', AGUARDA_MEMO: 'info', HONORARIOS: 'ouro', SEM_HONORARIOS: '', RATEADO: 'ok' };
const ingF = () => { if (!S.ingF) S.ingF = LS.get('ingF', { mes: '', conta: '', sit: '', q: '' }); if (S.ingF.proc === undefined) S.ingF.proc = ''; if (!S.ingF.ord) { S.ingF.ord = 'data'; S.ingF.dir = 'desc'; } return S.ingF; };
function ingOrdenar(l) {
  const f = ingF(), k = f.ord || 'data', m = f.dir === 'asc' ? 1 : -1;
  const val = (g) => k === 'data' ? String(g.data || '') : k === 'situacao' ? (ING_SIT[g.situacao] || String(g.situacao || '')) : (g[k] === null || g[k] === undefined || g[k] === '' ? null : +g[k]);
  return l.slice().sort((a, b) => { const x = val(a), y = val(b); if (x === null && y === null) return 0; if (x === null) return 1; if (y === null) return -1;
    const c = typeof x === 'string' ? x.localeCompare(y, 'pt-BR') : x - y; return c * m || String(a.data).localeCompare(String(b.data)) * m || (+a.valor - +b.valor) * m; });
}
function ingFiltrar(l) {
  const f = ingF(), q = String(f.q || '').trim().toLowerCase();
  return ingOrdenar(l.filter((g) => (!f.mes || String(g.data).slice(0, 7) === f.mes) && (!f.conta || g.conta === f.conta) && (!f.sit || g.situacao === f.sit) && (!f.proc || (f.proc === '__sem' ? !g.procurador : g.procurador === f.proc)) &&
    (!q || [g.processo, g.documento, g.alvara, g.memorando, g.obs, g.procurador, String(g.valor).replace('.', ',')].some((x) => String(x || '').toLowerCase().includes(q)))));
}
function htmlIngressos(l) {
  const f = ingF(), lf = ingFiltrar(l);
  const soma = (a, k) => a.reduce((s, g) => s + (+g[k] || 0), 0);
  const meses = [...new Set(l.map((g) => String(g.data).slice(0, 7)))].sort().reverse();
  const kpi = (rot, val, sub) => '<div class="card kpi"><div class="rot">' + rot + '</div><div class="val" style="font-size:17px;white-space:nowrap">' + val + '</div><div class="sub">' + sub + '</div></div>';
  const aId = lf.filter((g) => g.situacao === 'A_IDENTIFICAR');
  const comH = lf.filter((g) => g.honorarios !== null && g.honorarios !== undefined);
  // quadro mês × conta
  const linhaMes = (a, rot, attrs, neg) => { const b = (x) => neg ? '<b>' + x + '</b>' : x, ai = a.filter((g) => g.situacao === 'A_IDENTIFICAR');
    return '<tr' + attrs + '><td class="nw"><b>' + rot + '</b></td><td class="nw num-r">' + b(fmoeda(soma(a, 'valor'))) + '<div class="pp mut">' + a.length + ' lanç.</div></td><td class="nw num-r">' + b(fmoeda(soma(a.filter((g) => g.honorarios !== null && g.honorarios !== undefined), 'honorarios'))) + '</td><td class="nw num-r">' + b(fmoeda(soma(a.filter((g) => g.situacao === 'RATEADO'), 'honorarios'))) + '</td><td class="nw num-r">' + b(fmoeda(soma(ai, 'valor'))) + '<div class="pp mut">' + ai.length + ' lanç.</div></td></tr>'; };
  const porMes = meses.slice().reverse().map((m) => linhaMes(l.filter((g) => String(g.data).slice(0, 7) === m), esc(cgComp(m)), ' class="clic' + (f.mes === m ? ' cg-mud' : '') + '" data-ingm="' + m + '"', false)).join('');
  const sel = (nome, opts, v) => '<select class="inp" data-ingf="' + nome + '" style="height:36px;width:auto">' + opts.map((o) => '<option value="' + esc(o[0]) + '"' + (o[0] === v ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select>';
  const procs = [...new Set(l.map((g) => g.procurador).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const mt = '<span class="mut">–</span>';
  const linhas = lf.slice(0, 400).map((g, i) => '<tr class="clic" data-ing="' + esc(g.id) + '"><td class="nw num-r mut">' + (i + 1) + '</td><td class="nw">' + fdata(g.data) + '</td><td class="nw pp">' + esc(ING_CONTA[g.conta] || g.conta) + '<div class="mut">doc. ' + esc(g.documento) + '</div></td><td class="nw num-r"><b>' + fmoeda(g.valor) + '</b></td>' +
    '<td class="pp nw">' + (g.processo ? esc(g.processo) : mt) + '</td><td class="pp nw">' + (g.alvara ? esc(g.alvara) : mt) + '</td><td class="pp nw">' + (g.memorando ? esc(g.memorando) : mt) + '</td>' +
    '<td class="pp">' + (g.procurador ? '<b>' + esc(g.procurador) + '</b>' + (g.mes_controle ? '<div class="mut">controle de ' + esc(cgComp(g.mes_controle)) + '</div>' : '') : mt) + '</td>' +
    '<td class="nw num-r">' + (g.honorarios === null || g.honorarios === undefined ? mt : fmoeda(g.honorarios)) + '</td>' +
    '<td class="nw"><span class="chip ' + (ING_COR[g.situacao] || '') + '">' + esc(ING_SIT[g.situacao] || g.situacao) + '</span>' + (g.mes_rateio ? '<div class="pp mut">rateio ' + esc(cgComp(g.mes_rateio)) + '</div>' : '') + '</td></tr>').join('');
  const th = (k, rot, cls) => '<th class="ing-ord' + (cls ? ' ' + cls : '') + (f.ord === k ? ' on' : '') + '" data-ingo="' + k + '" title="Ordenar por ' + rot.toLowerCase() + '">' + rot + ' <span class="seta">' + (f.ord === k ? (f.dir === 'asc' ? '▲' : '▼') : '↕') + '</span></th>';
  return '<div class="card aviso" style="margin-top:14px"><div class="ico">' + ic('martelo', 's') + '</div><div><b>Ingressos de processos judiciais</b><p>Créditos de alvarás judiciais ("Resgate/pagamento depósito judicial") nas contas do Banrisul 04.001781.0-4 (PMNH) e 04.263706.0-3 (Sucumbência CPC), lidos dos extratos mensais da pasta do CGHS. Clique num lançamento para informar processo, alvará, memorando e honorários.</p></div></div>' +
    '<div class="kpis cg-kpis" style="margin-top:14px">' + kpi('Ingressos', fmoeda(soma(lf, 'valor')), lf.length + ' lançamento(s)') + kpi('A identificar', fmoeda(soma(aId, 'valor')), aId.length + ' lançamento(s)') +
    kpi('Honorários identificados', fmoeda(soma(comH, 'honorarios')), comH.length + ' lançamento(s)') + kpi('Já rateados', fmoeda(soma(lf.filter((g) => g.situacao === 'RATEADO'), 'honorarios')), lf.filter((g) => g.situacao === 'RATEADO').length + ' lançamento(s)') + kpi('Aguardando memorando', fmoeda(soma(lf.filter((g) => g.situacao === 'AGUARDA_MEMO'), 'valor')), lf.filter((g) => g.situacao === 'AGUARDA_MEMO').length + ' lançamento(s)') + '</div>' +
    '<div class="sec-tit">Por mês <span class="pp mut" style="font-weight:400">clique para filtrar</span></div><div class="card tab-wrap" style="max-height:none"><table class="tab cg-tab"><thead class="ing-mh"><tr><th>Mês</th><th>Valores recebidos<div class="mut">PMNH + Sucumbência CPC</div></th><th>Honorários<br>identificados</th><th>Honorários<br>pagos (rateados)</th><th>A<br>identificar</th></tr></thead><tbody>' + (porMes || '<tr><td colspan="5">' + vazio('Nenhum extrato lido ainda.', 'doc') + '</td></tr>') + '</tbody>' + (meses.length ? (() => {
      const tot = (rot, a) => linhaMes(a, rot, '', true);
      const anos = [...new Set(meses.map((m) => m.slice(0, 4)))].sort();
      return '<tfoot class="ing-tot">' + anos.map((y) => tot('Total ' + y, l.filter((g) => String(g.data).slice(0, 4) === y))).join('') + (anos.length > 1 ? tot('Total geral', l) : '') + '</tfoot>'; })() : '') + '</table></div>' +
    '<div class="sec-tit">Lançamentos <span class="bdg">' + lf.length + '</span><button class="btn sm" data-ingcsv style="margin-left:auto">' + ic('tabela', 's') + '<span>Exportar planilha</span></button></div>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:0 0 10px">' + sel('mes', [['', 'Todos os meses']].concat(meses.map((m) => [m, cgComp(m)])), f.mes) + sel('conta', [['', 'As duas contas'], ['04.001781.0-4', 'PMNH 04.001781.0-4'], ['04.263706.0-3', 'Sucumbência 04.263706.0-3']], f.conta) +
    sel('sit', [['', 'Todas as situações']].concat(Object.entries(ING_SIT)), f.sit) + sel('proc', [['', 'Todos os procuradores']].concat(procs.map((p) => [p, p]), [['__sem', '(sem procurador)']]), f.proc) + '<input class="inp" data-ingq placeholder="Buscar processo, alvará, memorando, valor…" value="' + esc(f.q || '') + '" style="height:36px;flex:1;min-width:180px"></div>' +
    '<div class="card tab-wrap" style="max-height:none"><table class="tab cg-tab"><thead><tr><th class="num-r">#</th>' + th('data', 'Data') + '<th>Conta</th>' + th('valor', 'Valor', 'num-r') + '<th>Processo</th><th>Alvará</th><th>Memorando</th><th>Procurador</th>' + th('honorarios', 'Honorários', 'num-r') + th('situacao', 'Situação') + '</tr></thead><tbody>' +
    (linhas || '<tr><td colspan="10">' + vazio('Nenhum lançamento com esses filtros.', 'check') + '</td></tr>') + '</tbody>' + (lf.length ? (() => { const am = lf.filter((g) => g.situacao === 'AGUARDA_MEMO'), ai = lf.filter((g) => g.situacao === 'A_IDENTIFICAR'), ra = lf.filter((g) => g.situacao === 'RATEADO');
      const rt = (rot, n, vV, vH) => '<tr><td></td><td colspan="2"><b>' + rot + '</b> <span class="pp mut">' + n + ' lançamento(s)</span></td><td class="nw num-r">' + (vV === null ? '' : '<b>' + fmoeda(vV) + '</b>') + '</td><td colspan="4"></td><td class="nw num-r">' + (vH === null ? '' : '<b>' + fmoeda(vH) + '</b>') + '</td><td></td></tr>';
      return '<tfoot class="ing-tot">' + rt('Soma dos valores' + (f.mes ? ' de ' + esc(cgComp(f.mes)) : ''), lf.length, soma(lf, 'valor'), null) + rt('Honorários já rateados', ra.length, null, soma(ra, 'honorarios')) + rt('Aguardando memorando', am.length, soma(am, 'valor'), null) + rt('A identificar', ai.length, soma(ai, 'valor'), null) + '</tfoot>'; })() : '') + '</table></div>' +
    (lf.length > 400 ? '<p class="pp mut" style="margin:8px 2px">Mostrando 400 de ' + lf.length + '. Use os filtros ou exporte a planilha.</p>' : '');
}
function ingEditar(g) {
  const corpo = '<p class="mut" style="margin:0 0 10px">' + fdata(g.data) + ' · ' + esc(ING_CONTA[g.conta] || g.conta) + ' (' + esc(g.conta) + ') · doc. ' + esc(g.documento) + ' · <b>' + fmoeda(g.valor) + '</b>' + (g.procurador ? '<br>Informado por ' + esc(g.procurador) + (g.mes_controle ? ' no controle de ' + esc(cgComp(g.mes_controle)) : '') + (g.controle_linha ? ' (linha ' + g.controle_linha + ')' : '') : '') + '</p><form class="form" id="fing" autocomplete="off">' +
    '<label>Processo<input class="inp" name="processo" value="' + esc(g.processo || '') + '" placeholder="5000000-00.0000.8.21.0019"></label>' +
    '<label>Nº do alvará<input class="inp" name="alvara" value="' + esc(g.alvara || '') + '"></label>' +
    '<label>Memorando<input class="inp" name="memorando" value="' + esc(g.memorando || '') + '" placeholder="0000/2026"></label>' +
    '<label>Honorários contidos (R$)<input class="inp" name="honorarios" inputmode="decimal" value="' + esc(g.honorarios === null || g.honorarios === undefined ? '' : Number(g.honorarios).toLocaleString('pt-BR', { minimumFractionDigits: 2 })) + '"></label>' +
    '<label>Situação<select class="inp" name="situacao">' + Object.entries(ING_SIT).map((o) => '<option value="' + o[0] + '"' + (o[0] === g.situacao ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select></label>' +
    '<label>Rateado no pagamento de<input class="inp" type="month" name="mes_rateio" value="' + esc(g.mes_rateio || '') + '"></label>' +
    '<label class="full">Observações<textarea class="inp" name="obs" style="min-height:60px">' + esc(g.obs || '') + '</textarea></label></form>' +
    '<p class="pp mut" style="margin:8px 0 0">Origem: extrato ' + esc(g.arquivo || '') + '</p>';
  modal({ titulo: 'Ingresso judicial', corpo, botoes: [
    { txt: 'Excluir', ic: 'lixo', cls: 'fant perigo esq', acao: async () => { if (!(await confirmar('Excluir lançamento', 'Excluir este lançamento da lista? Ele volta se o extrato for lido de novo.', 'Excluir', true))) return false; await api('cghs_ing_excluir', { id: g.id }); S.cgIng = S.cgIng.filter((x) => x.id !== g.id); VIEWS.cghs(); toast('Lançamento excluído.'); } },
    { txt: 'Cancelar', valor: null },
    { txt: 'Salvar', cls: 'pri', ic: 'check', acao: async (v) => {
      const d = Object.fromEntries(new FormData($('#fing', v)).entries()); d.id = g.id;
      if (d.honorarios && d.situacao === 'A_IDENTIFICAR') d.situacao = 'HONORARIOS';
      const r = await api('cghs_ing_salvar', { ingresso: d });
      S.cgIng = S.cgIng.map((x) => x.id === r.id ? r : x); VIEWS.cghs(); toast('Lançamento salvo.');
    } }] });
}
function ingCsv(l) {
  const n = (v) => v === null || v === undefined || v === '' ? '' : Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const q = (s) => '"' + String(s ?? '').replace(/"/g, '""') + '"';
  const ls = [['DATA', 'CONTA', 'DOCUMENTO', 'VALOR', 'PROCESSO', 'ALVARÁ', 'MEMORANDO', 'HONORÁRIOS', 'SITUAÇÃO', 'RATEIO', 'PROCURADOR', 'MÊS DO CONTROLE', 'OBS'].join(';')]
    .concat(l.map((g) => [fdata(g.data), q(g.conta), q(g.documento), n(g.valor), q(g.processo), q(g.alvara), q(g.memorando), n(g.honorarios), q(ING_SIT[g.situacao] || g.situacao), q(g.mes_rateio ? cgComp(g.mes_rateio) : ''), q(g.procurador), q(g.mes_controle ? cgComp(g.mes_controle) : ''), q(g.obs)].join(';')));
  const url = URL.createObjectURL(new Blob(['﻿' + ls.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  const f = ingF(), el = document.createElement('a'); el.href = url; el.download = 'Ingressos_judiciais' + (f.mes ? '_' + f.mes : '') + '.csv'; document.body.appendChild(el); el.click(); el.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function ingLigar() {
  const salvarF = () => { LS.set('ingF', S.ingF); VIEWS.cghs(); };
  $$('[data-ingf]').forEach((s) => { s.onchange = () => { ingF()[s.dataset.ingf] = s.value; salvarF(); }; });
  const q = $('[data-ingq]'); if (q) { let t; q.oninput = () => { clearTimeout(t); t = setTimeout(() => { ingF().q = q.value; LS.set('ingF', S.ingF); const p = q.selectionStart; VIEWS.cghs(); const n = $('[data-ingq]'); if (n) { n.focus(); n.setSelectionRange(p, p); } }, 350); }; }
  $$('[data-ingm]').forEach((tr) => { tr.onclick = () => { ingF().mes = ingF().mes === tr.dataset.ingm ? '' : tr.dataset.ingm; salvarF(); }; });
  $$('[data-ingo]').forEach((h) => { h.onclick = () => { const f = ingF(), k = h.dataset.ingo; if (f.ord === k) f.dir = f.dir === 'asc' ? 'desc' : 'asc'; else { f.ord = k; f.dir = k === 'situacao' ? 'asc' : 'desc'; } salvarF(); }; });
  $$('[data-ing]').forEach((tr) => { tr.onclick = () => ingEditar(S.cgIng.find((x) => x.id === tr.dataset.ing)); });
  const c = $('[data-ingcsv]'); if (c) c.onclick = () => ingCsv(ingFiltrar(S.cgIng));
}
VIEWS.cghs = function () {
  titulo('CGHS');
  if (S.cghsAba === undefined) S.cghsAba = LS.get('cghsAba', 'rateio');
  const aba = ['arquivos', 'mensal', 'ingressos'].includes(S.cghsAba) ? S.cghsAba : 'rateio';
  const seg = '<div class="seg cg-seg" role="group" aria-label="Seção">' + [['rateio', 'Rateio mensal', 'cghs'], ['ingressos', 'Ingressos judiciais', 'martelo'], ['mensal', 'Comparativo mensal', 'tabela'], ['arquivos', 'Arquivos do Drive', 'doc']].map((o) => '<button data-cga="' + o[0] + '" class="' + (aba === o[0] ? 'on' : '') + '">' + ic(o[2], 's') + '<span>' + o[1] + '</span></button>').join('') + '</div>';
  const ligar = () => {
    $$('[data-cga]').forEach((b) => { b.onclick = () => { S.cghsAba = b.dataset.cga; LS.set('cghsAba', S.cghsAba); VIEWS.cghs(); }; });
    $$('[data-cm]').forEach((tr) => { tr.onclick = () => editarCghsMes((S.cghsMensal || []).find((x) => x.mes === tr.dataset.cm)); });
    const n = $('[data-cmn]'); if (n) n.onclick = () => editarCghsMes();
  };
  const carregando = '<div class="carregando"><div class="spin"></div></div>';
  if (aba === 'rateio') {
    $('#conteudo').innerHTML = seg + (S.cgRat ? htmlCghsRateio(S.cgRat) : carregando); ligar(); if (S.cgRat) cgLigarRateio();
    if (!S.cgRat && !VIEWS.cghs.lendoR) {
      VIEWS.cghs.lendoR = true;
      api('cghs_rateio').then((d) => { S.cgRat = { procuradores: (d && d.procuradores) || [], rateios: (d && d.rateios) || [] }; if (location.hash.startsWith('#/cghs')) VIEWS.cghs(); })
        .catch((e) => { if (location.hash.startsWith('#/cghs')) { $('#conteudo').innerHTML = seg + '<div class="card" style="margin-top:14px">' + vazio(e.message || 'Erro ao ler o rateio.', 'alerta') + '</div>'; ligar(); } })
        .finally(() => { VIEWS.cghs.lendoR = false; });
    }
    return;
  }
  if (aba === 'ingressos') {
    $('#conteudo').innerHTML = seg + (S.cgIng ? htmlIngressos(S.cgIng) : carregando); ligar(); if (S.cgIng) ingLigar();
    if (!S.cgIng && !VIEWS.cghs.lendoI) {
      VIEWS.cghs.lendoI = true;
      api('cghs_ing_listar').then((d) => { S.cgIng = d || []; if (location.hash.startsWith('#/cghs')) VIEWS.cghs(); })
        .catch((e) => { if (location.hash.startsWith('#/cghs')) { $('#conteudo').innerHTML = seg + '<div class="card" style="margin-top:14px">' + vazio(e.message || 'Erro ao ler os ingressos.', 'alerta') + '</div>'; ligar(); } })
        .finally(() => { VIEWS.cghs.lendoI = false; });
    }
    return;
  }
  if (aba === 'mensal') {
    $('#conteudo').innerHTML = seg + (S.cghsMensal ? htmlCghsMensal(S.cghsMensal) : carregando); ligar();
    if (!S.cghsMensal && !VIEWS.cghs.lendoM) {
      VIEWS.cghs.lendoM = true;
      api('cghs_mensal').then((d) => { S.cghsMensal = d || []; if (location.hash.startsWith('#/cghs')) VIEWS.cghs(); })
        .catch((e) => { if (location.hash.startsWith('#/cghs')) { $('#conteudo').innerHTML = seg + '<div class="card" style="margin-top:14px">' + vazio(e.message || 'Erro ao ler o comparativo.', 'alerta') + '</div>'; ligar(); } })
        .finally(() => { VIEWS.cghs.lendoM = false; });
    }
    return;
  }
  $('#conteudo').innerHTML = seg + (S.cghs ? htmlCghs(S.cghs) : carregando); ligar();
  if (VIEWS.cghs.lendo || S.cghs) return;
  VIEWS.cghs.lendo = true;
  apiCghs().then((d) => { S.cghs = d; if (location.hash.startsWith('#/cghs') && S.cghsAba === 'arquivos') { $('#conteudo').innerHTML = seg + htmlCghs(d); ligar(); } })
    .catch((e) => { if (location.hash.startsWith('#/cghs') && !S.cghs) { $('#conteudo').innerHTML = seg + '<div class="card" style="margin-top:14px">' + vazio(e.message || 'Erro ao ler a pasta.', 'alerta') + '<div style="padding:0 16px 16px"><a class="btn sm" href="' + PASTA_CGHS + '" target="_blank" rel="noopener">' + ic('externo', 's') + '<span>Abrir pasta no Drive</span></a></div></div>'; ligar(); } })
    .finally(() => { VIEWS.cghs.lendo = false; });
};
// ---------- Tarefas e memorandos (aba unificada em 25/11/2026) ----------
const OBJ_MEMO = { INFORMAR_EXTINCAO: 'Informar decisão que extingue ou reduz a cobrança', INFORMAR_DECISAO: 'Informar decisão judicial', DOCS_DEFESA: 'Solicitar documentos para a defesa', DADOS_COBRANCA: 'Solicitar dados para a cobrança', CONDENACAO: 'Condenação do Município (cálculo, RPV, precatório)', CUSTAS: 'Custas e despesas processuais', ACORDO: 'Acordo ou parcelamento', OUTRO: 'Outro pedido à secretaria' };
function objetoMemo(p) {
  const k = tipoMemo(p), t = nrm([p.providencia, p.teor, p.observacoes].join(' '));
  if (LIM_RX([p.providencia, p.teor, p.intimacao, p.observacoes].join(' | ')) && !['CONDENACAO', 'CUSTAS', 'ACORDO'].includes(k)) return 'Informar liminar deferida';
  if (k === 'CONDENACAO' && /(rpv|precatorio|calculo|confer|planilha|demonstrativo)/.test(t)) return 'Solicitar conferência de cálculo ao contador';
  if (/(calculo|demonstrativo|planilha|atualizacao do debito|saldo remanescente)/.test(t) && ['DADOS_COBRANCA', 'OUTRO'].includes(k)) return 'Solicitar cálculo ao contador';
  return OBJ_MEMO[k];
}
const TM_CAT = { MEMO: 'Memorando', EMAIL: 'E-mail', RPV: 'RPV', ATEND: 'Atendenet', TAREFA: 'Tarefa' };
const catOrdem = (o) => { const t = nrm(o.titulo); if (/^(responder )?e-?mail/.test(t)) return 'EMAIL'; if (/\brpv\b|requisicao de pequeno valor|precatorio/.test(t)) return 'RPV'; return o.tipo === 'MEMORANDO' ? 'MEMO' : 'TAREFA'; };
const vencOrdem = (o) => (o.dados && o.dados.vencimento) || (String(o.instrucoes || '').match(/Vencimento: (\d{2})\/(\d{2})\/(\d{4})/) || []).slice(1).reverse().join('-') || '';
const RPV_RX = /\brpv\b|requisicao de pequeno valor|precatorio/;
function linhasTM() {
  const pz = prazos(), porProc = {}; pz.forEach((p) => { if (!porProc[p.processo] || aberto(p)) porProc[p.processo] = p; });
  const L = [];
  pz.filter((p) => aberto(p) && p.memo_status && p.memo_status !== 'NAO').forEach((p) => {
    const ret = p.memo_retorno || (p.fim ? addDias(p.fim, -7) : null);
    const prox = p.memo_status === 'A_ENVIAR' ? ['ENVIADO', '✓ Enviado'] : p.memo_status === 'ENVIADO' ? ['RESPONDIDO', '✓ Respondido'] : null;
    L.push({ cat: 'MEMO', obj: objetoMemo(p), p, destino: (p.memo_secretaria || 'Secretaria não informada') + (p.memo_numero ? ' · Memo ' + p.memo_numero : ''), sit: MEMO[p.memo_status], cls: { A_ENVIAR: 'bad', ENVIADO: 'warn', RESPONDIDO: 'ok' }[p.memo_status], pend: p.memo_status !== 'RESPONDIDO', data: ret, rotData: 'retorno', prazo: p.fim,
      attr: 'data-p="' + esc(p.id) + '"', bt: prox ? '<button class="btn sm tm-bt" data-ms="' + prox[0] + '" data-id="' + esc(p.id) + '">' + prox[1] + '</button>' : '' });
  });
  pz.filter((p) => aberto(p) && RPV_RX.test(nrm([p.providencia, p.teor].join(' ')))).forEach((p) => {
    L.push({ cat: 'RPV', obj: 'Analisar RPV protocolada' + (/precatorio/.test(nrm(p.providencia + ' ' + p.teor)) ? ' / precatório' : ''), p, destino: 'Setor de cálculos / Fazenda', sit: STATUS[p.status], cls: p.status === 'EM_ELABORACAO' ? 'info' : 'warn', pend: true, data: p.fim, rotData: 'prazo', prazo: p.fim, attr: 'data-p="' + esc(p.id) + '"', bt: '' });
  });
  pz.filter((p) => aberto(p) && p.atend_status && p.atend_status !== 'NAO').forEach((p) => {
    L.push({ cat: 'ATEND', obj: 'Despachar protocolo administrativo (Atendenet)', p, destino: p.atend_protocolo || 'Protocolo não informado', sit: ATEND[p.atend_status], cls: p.atend_status === 'DESPACHADO' ? 'ok' : 'bad', pend: p.atend_status === 'A_DESPACHAR', data: p.fim, rotData: 'prazo', prazo: p.fim, attr: 'data-p="' + esc(p.id) + '"',
      bt: p.atend_status === 'A_DESPACHAR' ? '<button class="btn sm tm-bt" data-as="DESPACHADO" data-id="' + esc(p.id) + '">✓ Despachado</button>' : '' });
  });
  ordensLista().forEach((o) => {
    const c = catOrdem(o), p = porProc[o.processo] || {}, ab = ordemAberta(o), v = vencOrdem(o);
    const obj = c === 'EMAIL' ? 'Responder e-mail' : c === 'RPV' ? 'Analisar RPV protocolada' : c === 'MEMO' ? 'Memorando (fila do agente)' : o.tipo === 'MINUTAIA' ? 'Gerar minuta no MinutaIA' : o.tipo === 'EPROC_DOCUMENTO' ? 'Ler ou baixar documento no eproc' : 'Tarefa';
    const det = String(o.titulo || '').replace(/^(Responder e-?mail|Analisar RPV protocolada|Memorando à [^–:]+|Minuta no MinutaIA|Documento no eproc|Tarefa|Ordem)\s*:?\s*/i, '').replace(/\s*–\s*\d{7}-\d{2}\.\S*$/, '').trim();
    L.push({ cat: c, obj: obj + (det ? ': ' + det : ''),
      p: Object.assign({}, p, { processo: o.processo || p.processo || '', parte: p.parte || (o.dados && o.dados.parte) || '' }), destino: (o.dados && o.dados.secretaria) || (c === 'EMAIL' ? 'E-mail' : ''), sit: OST[o.status], cls: o.status === 'AGUARDANDO_CONFIRMACAO' ? 'warn' : o.status === 'ERRO' ? 'bad' : o.status === 'CONCLUIDA' ? 'ok' : 'info',
      pend: ab, data: v || (o.dados && o.dados.fim) || p.fim || '', rotData: v ? 'previsão' : 'prazo', prazo: (o.dados && o.dados.fim) || p.fim || '', attr: 'data-o="' + esc(o.id) + '"',
      bt: ab && o.tipo === 'OUTRO' ? '<button class="btn sm tm-bt" data-oc="' + esc(o.id) + '">Concluir</button>' : '' });
  });
  return L;
}
S.ftm = S.ftm || LS.get('ftm', { sit: 'pend', cat: '', obj: '', q: '' });
VIEWS.ordens = function () {
  titulo('Tarefas e memorandos');
  const f = S.ftm;
  if (S.fms === 'A_ENVIAR' || S.fms === 'ENVIADO') { f.cat = 'MEMO'; f.sit = 'pend'; S.fms = ''; }
  const todos = linhasTM();
  const q = nrm(f.q || '').trim();
  const passa = (r, sem) => (sem === 'sit' || f.sit === 'todos' || (f.sit === 'pend' ? r.pend : !r.pend)) && (sem === 'cat' || !f.cat || r.cat === f.cat) && (sem === 'obj' || !f.obj || r.obj.split(':')[0] === f.obj) &&
    (!q || nrm([r.obj, r.p.processo, r.p.parte, r.p.classe, r.destino, r.sit].join(' ')).includes(q));
  const lista = todos.filter((r) => passa(r)).sort((a, b) => (b.pend - a.pend) || String(a.data || '9').localeCompare(String(b.data || '9')));
  const conta = (sem, fn) => todos.filter((r) => passa(r, sem) && fn(r)).length;
  const objs = {}; todos.filter((r) => passa(r, 'obj')).forEach((r) => { const k = r.obj.split(':')[0]; objs[k] = (objs[k] || 0) + 1; });
  const opt = (v, t, sel) => '<option value="' + esc(v) + '"' + (sel ? ' selected' : '') + '>' + esc(t) + '</option>';
  const nAEnv = todos.filter((r) => r.cat === 'MEMO' && r.p.memo_status === 'A_ENVIAR').length, nConf = ordensLista().filter((o) => o.status === 'AGUARDANDO_CONFIRMACAO').length;
  const cel = (v, cls) => v ? '<td class="' + cls + '" title="' + esc(v) + '">' + esc(v) + '</td>' : '<td class="' + cls + ' mut">—</td>';
  const linhas = lista.map((r, i) => { const n = dias(r.data); return '<tr ' + r.attr + ' class="clic">' +
    '<td class="mut">' + (i + 1) + '</td><td><span class="chip ' + (r.cat === 'MEMO' ? 'nav' : r.cat === 'EMAIL' ? 'info' : r.cat === 'RPV' ? 'ouro' : '') + '">' + TM_CAT[r.cat] + '</span></td>' +
    '<td class="tm-obj" title="' + esc(r.obj) + '"><b>' + esc(r.obj) + '</b></td>' +
    '<td class="tm-proc">' + (r.p.processo ? '<span class="num">' + esc(r.p.processo) + '</span>' : '<span class="mut">—</span>') + (r.p.tribunal ? ' <span class="tm-tr">' + esc(TRIB_CURTO[r.p.tribunal] || r.p.tribunal) + '</span>' : '') + '</td>' +
    cel(r.p.parte, 'tm-parte') +
    '<td class="tm-cl" title="' + esc([r.p.classe, r.cat !== 'TAREFA' ? r.p.providencia : ''].filter(Boolean).join(' – ')) + '">' + esc(r.p.classe || '—') + '</td>' +
    cel(r.destino, 'tm-dest') +
    '<td class="tm-sit"><span class="chip ' + (r.cls || '') + '" title="' + esc(r.sit || '') + '">' + esc(r.sit || '') + '</span>' + (r.bt || '') + '</td>' +
    '<td>' + (r.data ? '<b title="' + esc(r.rotData) + '">' + fdata(r.data) + '</b>' + (r.pend && n !== null ? ' <span class="c-' + (urg(n) || 'n') + '">' + rel(n).replace('vence hoje', 'hoje').replace('venceu há', 'atrasado') + '</span>' : '') : '<span class="mut">—</span>') + '</td>' +
    '<td>' + (r.prazo ? fdata(r.prazo) : '<span class="mut">—</span>') + '</td></tr>'; }).join('');
  $('#conteudo').classList.toggle('largo', true);
  $('#conteudo').innerHTML = '<p class="mut pq" style="margin:14px 2px 0">Tudo o que depende de você fora das peças: memorandos às secretarias (por objeto), e-mails a responder, RPVs protocoladas a analisar, protocolos do Atendenet e as tarefas da fila do agente.' +
      (nAEnv ? ' <b style="color:var(--bad)">' + nAEnv + ' memorando(s) a enviar.</b>' : '') + (nConf ? ' <b style="color:var(--warn)">' + nConf + ' tarefa(s) aguardando sua confirmação.</b>' : '') + '</p>' +
    '<div class="barra"><label class="busca">' + ic('busca', 's') + '<input id="qtm" placeholder="Buscar processo, parte, classe, secretaria…" value="' + esc(f.q || '') + '"></label></div>' +
    '<div class="f-linha tm-fl"><label class="f-nat">Situação<select class="sel" id="ftm-sit">' + opt('pend', 'Pendentes (' + conta('sit', (r) => r.pend) + ')', f.sit === 'pend') + opt('feitos', 'Concluídos (' + conta('sit', (r) => !r.pend) + ')', f.sit === 'feitos') + opt('todos', 'Todos (' + conta('sit', () => true) + ')', f.sit === 'todos') + '</select></label>' +
    '<label class="f-nat">Tipo<select class="sel" id="ftm-cat">' + opt('', 'Todos (' + conta('cat', () => true) + ')', !f.cat) + Object.keys(TM_CAT).map((k) => [k, conta('cat', (r) => r.cat === k)]).filter((x) => x[1] || f.cat === x[0]).map((x) => opt(x[0], TM_CAT[x[0]] + ' (' + x[1] + ')', f.cat === x[0])).join('') + '</select></label>' +
    '<label class="f-nat">Objeto<select class="sel" id="ftm-obj">' + opt('', 'Todos', !f.obj) + Object.keys(objs).sort((a, b) => objs[b] - objs[a]).map((k) => opt(k, k + ' (' + objs[k] + ')', f.obj === k)).join('') + '</select></label>' +
    '<button class="btn sm" id="tm-nova">' + ic('mais2', 's') + '<span>Nova tarefa</span></button>' + '</div>' +
    (lista.length ? '<div class="card tab-wrap tm-wrap"><table class="tab tm-tab"><thead><tr><th>#</th><th>Tipo</th><th>Objeto</th><th>Processo</th><th>Parte</th><th>Classe</th><th>Destino</th><th>Situação</th><th title="Retorno do memorando ou previsão da tarefa">Retorno</th><th>Prazo</th></tr></thead><tbody>' + linhas + '</tbody></table></div>'
      : '<div class="card">' + vazio('Nada com esses filtros.', 'fila') + '</div>') +
    '<p class="pp mut" style="margin:10px 2px">Memorandos, minutas e documentos do eproc da fila são executados pelo Claude no seu computador (diga “executar a fila da PGM”); nada é enviado sem a sua confirmação. Linhas de memorando abrem o prazo; linhas da fila abrem a tarefa.</p>';
  const salvar = () => { LS.set('ftm', f); VIEWS.ordens(); };
  $('#ftm-sit').onchange = (e) => { f.sit = e.target.value; salvar(); };
  $('#ftm-cat').onchange = (e) => { f.cat = e.target.value; f.obj = ''; salvar(); };
  $('#ftm-obj').onchange = (e) => { f.obj = e.target.value; salvar(); };
  $('#tm-nova').onclick = () => editarOrdem({ tipo: 'OUTRO' });
  const qi = $('#qtm'); let tm; qi.oninput = () => { clearTimeout(tm); tm = setTimeout(() => { f.q = qi.value; LS.set('ftm', f); const pos = qi.selectionStart; VIEWS.ordens(); const n2 = $('#qtm'); n2.focus(); n2.setSelectionRange(pos, pos); }, 250); };
  $$('[data-ms]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); mudarMemo(b.dataset.id, b.dataset.ms); }; });
  $$('[data-as]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); mudarAtend(b.dataset.id, b.dataset.as); }; });
  $$('[data-oc]').forEach((b) => { b.onclick = async (e) => { e.stopPropagation(); b.disabled = true; try { const r = await api('ordem_concluir', { id: b.dataset.oc, status: 'CONCLUIDA' }); if (r) substituir(S.dados.ordens, r); redesenhar(); toast('Tarefa concluída.'); } catch (er) { b.disabled = false; toast(er.message, true); } }; });
  $$('tr[data-o]').forEach((e) => { e.onclick = () => verOrdem(ordensLista().find((o) => o.id === e.dataset.o)); });
  ligarListas($('#conteudo'));
};
VIEWS.memorandos = function () { location.replace('#/ordens'); };
document.head.insertAdjacentHTML('beforeend', '<style>.tm-fl{margin-top:10px!important}.tm-wrap{max-height:none!important;overflow-x:auto}.tm-tab th{padding:6px 6px;font-size:11.5px;white-space:nowrap}.tm-tab td{padding:2px 6px;height:28px;vertical-align:middle;font-size:12px;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tm-tab tr.clic{cursor:pointer}.tm-tab tr.clic:hover td{background:var(--surface-2)}.tm-tab .chip{min-height:18px;height:18px;padding:0 7px;font-size:11px;line-height:18px}.tm-obj{max-width:175px}.tm-tab .tm-obj b{font-weight:600}.tm-proc .num{font-size:11.5px}.tm-tr{font-size:10.5px;font-weight:600;color:var(--mut);margin-left:3px}.tm-parte{max-width:130px}.tm-cl{max-width:125px}.tm-dest{max-width:110px}.tm-sit .chip{max-width:125px;overflow:hidden;text-overflow:ellipsis;vertical-align:middle}.tm-tab .tm-bt{height:20px;padding:0 7px;font-size:11px;margin:0 0 0 5px;vertical-align:middle}.tm-tab .c-n{color:var(--mut)}#tm-nova{height:32px}@media (max-width:760px){.tm-obj{max-width:170px}.tm-parte{max-width:130px}.tm-fl{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px!important}.tm-fl .f-nat{display:flex;flex-direction:column;align-items:stretch;gap:2px;font-size:11px;min-width:0}.tm-fl .sel{height:34px;font-size:13px;padding:0 24px 0 8px;width:100%;min-width:0}#tm-nova{display:none}}</style>');

function verOrdem(o) {
  if (!o) return;
  const L = (r, v) => v ? '<dt>' + r + '</dt><dd>' + v + '</dd>' : '';
  const dd = o.dados || {};
  const corpo = '<div class="tags" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px"><span class="chip nav">' + esc(OTIPO[o.tipo]) + '</span><span class="chip">' + esc(OST[o.status]) + '</span></div>' +
    '<dl class="det">' + L('Processo', esc(o.processo)) + L('Secretaria', esc(dd.secretaria)) + L('Anexar decisão', o.tipo === 'MEMORANDO' ? (dd.anexar_decisao ? 'Sim' : 'Não') : '') +
    L('Instruções', esc(o.instrucoes)) + L('Prompt do MinutaIA', esc(dd.prompt_minutaia)) + L('Comando original', o.comando ? '<i>“' + esc(o.comando) + '”</i>' : '') + L('Resultado', esc(o.resultado)) +
    L('Criada em', esc(new Date(o.criado_em).toLocaleString('pt-BR'))) + '</dl>' +
    (o.rascunho ? '<div class="sec-tit" style="margin-top:16px">Rascunho</div><div class="ementa-box">' + esc(o.rascunho) + '</div>' : '');
  const botoes = [{ txt: 'Fechar', valor: null }];
  if (o.rascunho) botoes.unshift({ txt: 'Copiar rascunho', ic: 'doc', cls: 'fant', acao: async () => { try { await navigator.clipboard.writeText(o.rascunho); toast('Rascunho copiado.'); } catch (e) { toast('Não foi possível copiar.', true); } return false; } });
  if (['NOVA', 'AGUARDANDO_CONFIRMACAO', 'ERRO'].includes(o.status)) botoes.unshift({ txt: 'Cancelar ordem', ic: 'x', cls: 'fant perigo esq', acao: async () => { if (!(await confirmar('Cancelar ordem', 'Cancelar "' + o.titulo + '"?', 'Cancelar ordem', true))) return false; const r = await apiAg('ordem_cancelar', { id: o.id }); if (r) substituir(S.dados.ordens, r); redesenhar(); toast('Ordem cancelada.'); } });
  modal({ titulo: 'Tarefa' + (o.numero ? ' nº ' + o.numero : ''), corpo, largo: true, botoes });
}
function editarOrdem(pre) {
  pre = pre || {}; const dd = pre.dados || {};
  const memo = pre.tipo === 'MEMORANDO', minuta = pre.tipo === 'MINUTAIA';
  const corpo = '<form class="form" id="fo" autocomplete="off">' +
    '<label>Processo<input class="inp" name="processo" value="' + esc(pre.processo || '') + '"></label>' +
    (!memo && !minuta ? '<label>Tipo de tarefa<select class="sel" name="cat"><option value="EMAIL">Responder e-mail</option><option value="RPV">Analisar RPV protocolada</option><option value="TAREFA" selected>Outra tarefa</option></select></label>' +
      '<label class="full">Assunto (resumo)<input class="inp" name="assunto" placeholder="Ex.: e-mail da Fazenda sobre o cálculo; RPV de honorários de R$ 3.900,00"></label>' +
      '<label>Previsão (data para fazer)<input class="inp" type="date" name="venc"></label>' : '') +
    (memo ? '<label>Secretaria<input class="inp" name="secretaria" list="secs2" value="' + esc(dd.secretaria || 'Fazenda') + '"><datalist id="secs2">' + SECRETARIAS.map((s) => '<option value="' + esc(s) + '">').join('') + '</datalist></label>' +
      '<label class="linha full"><input type="checkbox" name="anexar_decisao"' + (dd.anexar_decisao !== false ? ' checked' : '') + '> Anexar cópia da decisão (PDF do eproc)</label>' : '<span></span>') +
    (minuta ? '<label class="full">Prompt para o MinutaIA<textarea class="inp" name="prompt_minutaia" style="min-height:140px" placeholder="Ex.: elabore impugnação à exceção de pré-executividade sustentando…">' + esc(dd.prompt_minutaia || '') + '</textarea></label>' : '') +
    '<label class="full">' + (memo ? 'O que o memorando deve pedir (além do padrão)' : 'Instruções adicionais') + '<textarea class="inp" name="instrucoes" style="min-height:90px">' + esc(pre.instrucoes || '') + '</textarea></label></form>' +
    '<p class="pp mut">' + (memo || minuta ? 'A ordem vai para a fila e é executada pelo Claude no seu computador; nada é enviado sem a sua confirmação.' : 'A tarefa fica na aba Tarefas e memorandos até você marcar como concluída (e-mails e RPVs não são executados pela fila).') + '</p>';
  modal({ titulo: memo ? 'Pedir memorando' : minuta ? 'Pedir minuta no MinutaIA' : 'Nova tarefa', corpo, largo: true, botoes: [{ txt: 'Cancelar', valor: null }, { txt: memo || minuta ? 'Colocar na fila' : 'Salvar tarefa', cls: 'pri', ic: 'check', acao: async (v) => {
    const f = $('#fo', v), d = Object.fromEntries(new FormData(f).entries());
    if (minuta && !String(d.prompt_minutaia || '').trim()) { toast('Escreva o prompt para o MinutaIA.', true); return false; }
    if (!memo && !minuta && d.cat !== 'TAREFA') d.instrucoes = [d.instrucoes, 'Tarefa pessoal do Procurador – não executar pela fila.'].filter(Boolean).join('\n');
    if (!memo && !minuta && d.venc) d.instrucoes = [d.instrucoes, 'Vencimento: ' + d.venc.split('-').reverse().join('/') + '.'].filter(Boolean).join('\n');
    if (!memo && !minuta && !String(d.assunto || d.instrucoes || d.processo || '').trim()) { toast('Descreva a tarefa.', true); return false; }
    const ordem = { tipo: pre.tipo || 'OUTRO', processo: d.processo, prazo_id: pre.prazo_id || null, instrucoes: d.instrucoes,
      titulo: (memo ? 'Memorando à ' + (d.secretaria || 'Fazenda') : minuta ? 'Minuta no MinutaIA' : (d.cat === 'EMAIL' ? 'Responder e-mail' : d.cat === 'RPV' ? 'Analisar RPV protocolada' : 'Tarefa') + (d.assunto ? ': ' + d.assunto : '')) + (d.processo ? ' – ' + d.processo : ''),
      dados: { secretaria: memo ? d.secretaria : null, anexar_decisao: memo ? !!(f.anexar_decisao && f.anexar_decisao.checked) : false, prompt_minutaia: minuta ? d.prompt_minutaia : null } };
    const r = await apiAg('ordem_criar', { ordem });
    S.dados.ordens = [r].concat(ordensLista());
    if (memo && pre.prazo_id) { const p = prazos().find((x) => x.id === pre.prazo_id); if (p && p.memo_status === 'NAO') { try { const u = await api('prazo_salvar', { prazo: Object.assign({}, p, { memo_status: 'A_ENVIAR', memo_secretaria: d.secretaria || 'Fazenda', memo_retorno: p.memo_retorno || (p.fim ? addDias(p.fim, -7) : null) }) }); substituir(S.dados.prazos, u); } catch (e) {} } }
    redesenhar(); toast('Ordem colocada na fila.');
  } }] });
}

// ---------- ações ----------
// ---------- cumprimentos de sentença (honorários sucumbenciais a executar) ----------
const SIT_CS = { AGUARDANDO_TRANSITO: 'Aguardando trânsito', A_EXECUTAR: 'A executar', EM_EXECUCAO: 'Em execução', PAGO: 'Pago', ARQUIVADO: 'Arquivado' };
const COR_CS = { AGUARDANDO_TRANSITO: 'info', A_EXECUTAR: 'warn', EM_EXECUCAO: 'ouro', PAGO: 'ok', ARQUIVADO: '' };
const fmoeda = (v) => v === null || v === undefined || v === '' ? '' : Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
S.fc = S.fc || 'ativos'; S.qc = S.qc || '';
// ---------- E-mails institucionais (01/12/2026) ----------
// Lidos pelo Claude no Outlook Web do Mac (só os não lidos, sem abrir as mensagens) e gravados em pgm.emails.
const EM_SIT = { NOVO: 'Novo', A_RESPONDER: 'A responder', RESPONDIDO: 'Respondido', ARQUIVADO: 'Ciente' };
const EM_COR = { NOVO: 'bad', A_RESPONDER: 'warn', RESPONDIDO: 'ok', ARQUIVADO: '' };
const emails = () => (S.dados && S.dados.emails) || [];
const fdh = (v) => { const d = new Date(v); return isNaN(d) ? '' : d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' }).replace(',', ''); };
// prazo mais recente de cada processo citado e memorandos respondidos por este e-mail
function emLigacoes(m) {
  const pz = (m.prazos || []).slice().sort((a, b) => String(b.fim || '').localeCompare(String(a.fim || '')));
  const porProc = {}; pz.forEach((p) => { const k = p.processo; if (!porProc[k] || (aberto(p) && !aberto(porProc[k]))) porProc[k] = p; });
  const memo = pz.filter((p) => p.memo_numero && (m.memos || []).includes(String(p.memo_numero).replace(/\s/g, '')));
  return { procs: (m.processos || []).map((n) => porProc[n] || { processo: n }), memo };
}
async function emSituacao(id, st, obs) {
  try { await api('email_situacao', { id, situacao: st, obs: obs || '' }); const m = emails().find((x) => x.id === id); if (m) m.situacao = st; redesenhar(); toast('E-mail: ' + EM_SIT[st].toLowerCase() + '.'); }
  catch (e) { toast(e.message, true); }
}
function emResponder(m) {
  const l = emLigacoes(m), p = l.procs.find((x) => x.id) || l.procs[0] || {};
  editarOrdem({ tipo: 'OUTRO', processo: p.processo || '', prazo_id: p.id || null, instrucoes: 'E-mail de ' + (m.remetente_nome || m.remetente_email || '') + ' (' + (m.remetente_email || '') + ') recebido em ' + fdh(m.recebido_em) + ': ' + (m.assunto || '') });
  const v = $$('.veu').pop(); if (!v) return;
  const c = v.querySelector('[name=cat]'); if (c) c.value = 'EMAIL';
  const a = v.querySelector('[name=assunto]'); if (a) a.value = (m.remetente_nome ? m.remetente_nome.split(' ')[0] + ' – ' : '') + (m.assunto || '').slice(0, 120);
  const vc = v.querySelector('[name=venc]'); if (vc) vc.value = addDias(hoje(), 2);
  if (m.situacao === 'NOVO') emSituacao(m.id, 'A_RESPONDER');
}
function verEmail(m) {
  const l = emLigacoes(m);
  const corpo = '<dl class="det">' +
    '<dt>De</dt><dd><b>' + esc(m.remetente_nome || '') + '</b><br><span class="mut">' + esc(m.remetente_email || '') + '</span></dd>' +
    '<dt>Recebido</dt><dd>' + esc(fdh(m.recebido_em)) + (m.caixa === 'Outros' ? ' · caixa "Outros"' : '') + (m.tem_anexo ? ' · com anexo' : '') + (m.importancia === 'high' ? ' · <b style="color:var(--bad)">importante</b>' : '') + '</dd>' +
    '<dt>Assunto</dt><dd><b>' + esc(m.assunto || '(sem assunto)') + '</b></dd>' +
    '<dt>Início do texto</dt><dd>' + esc(m.previa || '') + '</dd>' +
    (l.procs.length ? '<dt>Processo(s)</dt><dd>' + l.procs.map((p) => p.id ? '<a href="#" data-emp="' + esc(p.id) + '">' + esc(p.processo) + '</a>' + (p.parte ? ' · ' + esc(p.parte) : '') : esc(p.processo) + ' <span class="mut">(sem prazo no app)</span>').join('<br>') + '</dd>' : '') +
    (l.memo.length ? '<dt>Memorando</dt><dd>' + l.memo.map((p) => '<b>Resposta ao memorando ' + esc(p.memo_numero) + '</b> – ' + esc(p.processo) + ' (' + esc(MEMO[p.memo_status] || '') + ')').join('<br>') + '</dd>' : '') +
    '<dt>Situação</dt><dd><span class="chip ' + EM_COR[m.situacao] + '">' + EM_SIT[m.situacao] + '</span></dd></dl>' +
    '<p class="pp mut" style="margin:8px 0 0">O texto completo e os anexos ficam no Outlook. O app mostra só o começo da mensagem, sem marcá-la como lida.</p>';
  const bt = [{ txt: 'Fechar', valor: null }, { txt: 'Abrir no Outlook', acao: () => { window.open('https://outlook.cloud.microsoft/mail/', '_blank', 'noopener'); return false; } }];
  if (m.situacao !== 'RESPONDIDO') bt.push({ txt: 'Responder (criar tarefa)', cls: 'pri', ic: 'check', acao: () => { setTimeout(() => emResponder(m), 50); } });
  modal({ titulo: 'E-mail', corpo, largo: true, botoes: bt });
  const v = $$('.veu').pop(); if (v) $$('[data-emp]', v).forEach((a) => { a.onclick = (e) => { e.preventDefault(); v.remove(); verPrazo(a.dataset.emp); }; });
}
S.fem = S.fem || LS.get('fem', { sit: 'abertos', q: '' });
VIEWS.emails = function () {
  titulo('E-mails institucionais');
  const f = S.fem, q = nrm(f.q || '').trim(), todos = emails();
  const okSit = (m) => f.sit === 'todos' || (f.sit === 'abertos' ? ['NOVO', 'A_RESPONDER'].includes(m.situacao) : m.situacao === f.sit);
  const lista = todos.filter((m) => okSit(m) && (!q || nrm([m.remetente_nome, m.remetente_email, m.assunto, m.previa, (m.processos || []).join(' '), (m.memos || []).join(' ')].join(' ')).includes(q)));
  const n = (fn) => todos.filter(fn).length;
  const ult = todos.reduce((a, m) => (m.criado_em > a ? m.criado_em : a), '');
  const opt = (v, t) => '<option value="' + v + '"' + (f.sit === v ? ' selected' : '') + '>' + t + '</option>';
  const linhas = lista.map((m, i) => {
    const l = emLigacoes(m);
    const acoes = (m.situacao === 'NOVO' ? '<button class="btn sm tm-bt" data-emr="' + esc(m.id) + '">Responder</button><button class="btn sm tm-bt" data-ems="ARQUIVADO" data-id="' + esc(m.id) + '">Ciente</button>' : '') +
      (m.situacao === 'A_RESPONDER' ? '<button class="btn sm tm-bt" data-ems="RESPONDIDO" data-id="' + esc(m.id) + '">✓ Respondido</button>' : '') +
      l.memo.filter((p) => p.memo_status === 'ENVIADO').map((p) => '<button class="btn sm tm-bt" data-emm="' + esc(p.id) + '">✓ Memo ' + esc(p.memo_numero) + ' respondido</button>').join('');
    return '<tr data-em="' + esc(m.id) + '" class="clic' + (m.situacao === 'NOVO' ? ' em-novo' : '') + '">' +
            '<td><b>' + esc(fdh(m.recebido_em)) + '</b></td>' +
      '<td class="em-de" title="' + esc(m.remetente_email || '') + '">' + esc(m.remetente_nome || m.remetente_email || '') + '</td>' +
      '<td class="em-as" title="' + esc((m.assunto || '') + ' — ' + (m.previa || '')) + '">' + (m.importancia === 'high' ? '<span class="chip bad">!</span> ' : '') + (m.tem_anexo ? '📎 ' : '') + '<b>' + esc(m.assunto || '(sem assunto)') + '</b> <span class="mut">' + esc((m.previa || '').slice(0, 140)) + '</span></td>' +
      '<td>' + (l.procs.length ? l.procs.map((p) => '<span class="num">' + esc(p.processo) + '</span>' + (p.id ? '' : ' <span class="mut">·</span>')).join('<br>') : '<span class="mut">—</span>') + '</td>' +
      '<td>' + (l.memo.length ? l.memo.map((p) => '<span class="chip ok">Memo ' + esc(p.memo_numero) + '</span>').join(' ') : (m.memos || []).length ? '<span class="mut">' + esc(m.memos.join(', ')) + '</span>' : '<span class="mut">—</span>') + '</td>' +
      '<td class="em-sit"><span class="chip ' + EM_COR[m.situacao] + '">' + EM_SIT[m.situacao] + '</span>' + acoes + '</td></tr>';
  }).join('');
  $('#conteudo').classList.toggle('largo', true);
  $('#conteudo').innerHTML = '<p class="mut pq" style="margin:14px 2px 0">E-mails novos da sua caixa do Outlook da Prefeitura, lidos pelo Claude no seu Mac (sem abrir nem marcar como lidos).' +
      (ult ? ' Última leitura: ' + esc(fdh(ult)) + '.' : '') + (n((m) => m.situacao === 'NOVO') ? ' <b style="color:var(--bad)">' + n((m) => m.situacao === 'NOVO') + ' novo(s).</b>' : '') + '</p>' +
    '<div class="barra"><label class="busca">' + ic('busca', 's') + '<input id="qem" placeholder="Buscar remetente, assunto, processo, memorando…" value="' + esc(f.q || '') + '"></label></div>' +
    '<div class="f-linha tm-fl"><label class="f-nat">Situação<select class="sel" id="fem-sit">' + opt('abertos', 'Novos e a responder (' + n((m) => ['NOVO', 'A_RESPONDER'].includes(m.situacao)) + ')') + opt('NOVO', 'Novos (' + n((m) => m.situacao === 'NOVO') + ')') + opt('A_RESPONDER', 'A responder (' + n((m) => m.situacao === 'A_RESPONDER') + ')') + opt('RESPONDIDO', 'Respondidos (' + n((m) => m.situacao === 'RESPONDIDO') + ')') + opt('ARQUIVADO', 'Ciente (' + n((m) => m.situacao === 'ARQUIVADO') + ')') + opt('todos', 'Todos (' + todos.length + ')') + '</select></label>' +
    '<a class="btn sm" href="https://outlook.cloud.microsoft/mail/" target="_blank" rel="noopener">' + ic('externo', 's') + '<span>Abrir o Outlook</span></a></div>' +
    (lista.length ? '<div class="card tab-wrap tm-wrap"><table class="tab tm-tab em-tab"><thead><tr><th>Recebido</th><th>De</th><th>Assunto / início do texto</th><th>Processo</th><th>Memorando</th><th>Situação</th></tr></thead><tbody>' + linhas + '</tbody></table></div>'
      : '<div class="card">' + vazio(todos.length ? 'Nada com esses filtros.' : 'Nenhum e-mail lido ainda. A leitura roda no seu Mac de hora em hora, nos dias úteis.', 'check') + '</div>') +
    '<p class="pp mut" style="margin:10px 2px">“Responder” cria a tarefa “Responder e-mail” na aba Tarefas/Memos. E-mails que citam o número de um memorando enviado aparecem como resposta ao memorando.</p>';
  const salvar = () => { LS.set('fem', f); VIEWS.emails(); };
  $('#fem-sit').onchange = (e) => { f.sit = e.target.value; salvar(); };
  const qi = $('#qem'); let tm; qi.oninput = () => { clearTimeout(tm); tm = setTimeout(() => { f.q = qi.value; LS.set('fem', f); const pos = qi.selectionStart; VIEWS.emails(); const n2 = $('#qem'); n2.focus(); n2.setSelectionRange(pos, pos); }, 250); };
  const achar = (id) => emails().find((m) => m.id === id);
  $$('tr[data-em]').forEach((e) => { e.onclick = () => verEmail(achar(e.dataset.em)); });
  $$('[data-emr]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); emResponder(achar(b.dataset.emr)); }; });
  $$('[data-ems]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); emSituacao(b.dataset.id, b.dataset.ems); }; });
  $$('[data-emm]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); mudarMemo(b.dataset.emm, 'RESPONDIDO'); }; });
};
document.head.insertAdjacentHTML('beforeend', '<style>.em-tab td{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.em-tab .em-de{max-width:150px}.em-tab .em-as{max-width:340px}.em-tab .num{font-size:11.5px}@media (max-width:1320px){.em-tab .em-as{max-width:120px}.em-tab .em-de{max-width:100px}.em-tab th,.em-tab td{padding-left:5px;padding-right:5px}}@media (max-width:1240px){.tn .tn-nav a{padding:0 5px;font-size:13px}}.em-tab tr.em-novo td{font-weight:500}.em-tab tr.em-novo td:first-child{box-shadow:inset 3px 0 0 var(--bad);padding-left:9px}.em-tab .em-sit .tm-bt{margin-left:5px}</style>');

VIEWS.cumprimentos = function () {
  titulo('Cumprimentos de sentença');
  const todos = cumprimentos();
  const ativo = (c) => !['PAGO', 'ARQUIVADO'].includes(c.situacao);
  const q = S.qc.trim().toLowerCase();
  const lista = todos.filter((c) => (S.fc === 'todos' || (S.fc === 'ativos' ? ativo(c) : c.situacao === S.fc)) &&
    (!q || [c.processo, c.devedor, c.classe, c.honorarios, c.observacoes, c.processo_cumprimento, c.hon_1g, c.hon_tj, c.hon_sup, c.base_calculo, c.inversao].join(' ').toLowerCase().includes(q)));
  const n = (k) => todos.filter((c) => c.situacao === k).length;
  const bt = (v, t, k) => '<button data-fc="' + v + '" class="' + (S.fc === v ? 'on' : '') + '">' + t + (k !== undefined ? '<span class="n">' + k + '</span>' : '') + '</button>';
  $('#conteudo').innerHTML = '<p class="mut pq" style="margin:14px 2px 0">Honorários sucumbenciais devidos aos procuradores do Município, em qualquer instância, observados na triagem (inclusive antes do trânsito em julgado e as inversões a favor ou contra). Executar após o trânsito.</p>' +
    '<div class="barra"><label class="busca">' + ic('busca', 's') + '<input id="qcs" placeholder="Buscar processo, devedor ou observação" value="' + esc(S.qc) + '"></label></div>' +
    '<div class="filtros">' + bt('ativos', 'Ativos', todos.filter(ativo).length) + bt('A_EXECUTAR', 'A executar', n('A_EXECUTAR')) + bt('AGUARDANDO_TRANSITO', 'Aguardando trânsito', n('AGUARDANDO_TRANSITO')) +
    bt('EM_EXECUCAO', 'Em execução', n('EM_EXECUCAO')) + bt('PAGO', 'Pagos', n('PAGO')) + bt('ARQUIVADO', 'Arquivados', n('ARQUIVADO')) + bt('todos', 'Todos') + '</div>' +
    (lista.length ? tabelaCumprimentos(lista) : '<div class="card">' + vazio('Nenhum processo nesta situação.', 'martelo') + '</div>');
  $('#conteudo').classList.toggle('largo', lista.length > 0);
  $$('[data-fc]').forEach((b) => { b.onclick = () => { S.fc = b.dataset.fc; VIEWS.cumprimentos(); }; });
  const qi = $('#qcs'); qi.oninput = () => { S.qc = qi.value; const pos = qi.selectionStart; VIEWS.cumprimentos(); const n2 = $('#qcs'); n2.focus(); n2.setSelectionRange(pos, pos); };
  $$('[data-cs]').forEach((e) => { e.onclick = (ev) => { if (ev.target.closest('[data-csn]') || ev.target.closest('a')) return; editarCumprimento(cumprimentos().find((c) => c.id === e.dataset.cs)); }; });
  $$('[data-csn]').forEach((b) => { b.onclick = async (ev) => {
    ev.stopPropagation(); b.disabled = true;
    try { const r = await api('cs_situacao', { id: b.dataset.id, situacao: b.dataset.csn }); substituir(S.dados.cumprimentos, r); redesenhar(); toast('Situação: ' + SIT_CS[r.situacao] + '.'); }
    catch (e) { b.disabled = false; toast(e.message, true); }
  }; });
};
function tabelaCumprimentos(lista) {
  const cel = (v, cls) => v ? '<div class="cs-cl' + (cls ? ' ' + cls : '') + '" title="' + esc(v) + '">' + esc(v) + '</div>' : '<span class="mut">—</span>';
  const inv = (v) => { if (!v) return '<span class="mut">—</span>'; const k = /contra/i.test(v) ? 'bad' : /favor/i.test(v) ? 'ok' : 'warn'; return '<span class="chip ' + k + '">' + (k === 'bad' ? 'Contra' : k === 'ok' ? 'A favor' : 'Verificar') + '</span><div class="cs-cl pp mut" title="' + esc(v) + '">' + esc(v) + '</div>'; };
  const linhas = lista.map((c, i) => {
    const prox = c.situacao === 'AGUARDANDO_TRANSITO' ? ['A_EXECUTAR', 'Transitou'] : c.situacao === 'A_EXECUTAR' ? ['EM_EXECUCAO', 'Execução iniciada'] : c.situacao === 'EM_EXECUCAO' ? ['PAGO', 'Marcar pago'] : null;
    const tr = c.transitado === 'SIM' || !!c.transito;
    return '<tr data-cs="' + esc(c.id) + '" class="clic">' +
      '<td class="nw mut">' + (i + 1) + '</td>' +
      '<td class="cs-proc"><b class="num">' + esc(c.processo) + '</b><div class="pp">' + esc(c.devedor || '—') + '</div>' + (c.processo_cumprimento ? '<div class="pp mut">cumprimento ' + esc(c.processo_cumprimento) + '</div>' : '') + '</td>' +
      '<td class="nw"><span class="chip nav">' + logoT(c.tribunal) + esc(TRIB_CURTO[c.tribunal] || c.tribunal) + '</span></td>' +
      '<td>' + cel(c.hon_1g) + '</td><td>' + cel(c.hon_tj) + '</td><td>' + cel(c.hon_sup) + '</td>' +
      '<td>' + cel(c.base_calculo) + '</td>' +
      '<td class="nw">' + (c.aliquota ? esc(c.aliquota) : '') + (c.valor ? '<div class="pp"><b>' + fmoeda(c.valor) + '</b></div>' : '') + (!c.aliquota && !c.valor ? '<span class="mut">—</span>' : '') + '</td>' +
      '<td>' + inv(c.inversao) + '</td>' +
      '<td class="nw"><span class="chip ' + (COR_CS[c.situacao] || '') + '">' + esc(SIT_CS[c.situacao] || c.situacao) + '</span>' + (prox ? '<div><button class="btn sm cs-bt" data-csn="' + prox[0] + '" data-id="' + esc(c.id) + '">' + prox[1] + '</button></div>' : '') + '</td>' +
      '<td class="nw">' + (tr ? '<span class="chip ok">Sim</span>' + (c.transito ? '<div class="pp mut">' + fdata(c.transito) + '</div>' : '') : '<span class="chip">Não</span>') + '</td></tr>';
  }).join('');
  return '<div class="card tab-wrap cs-wrap"><table class="tab cs-tab"><thead><tr><th>#</th><th>Processo / devedor</th><th>Tribunal</th><th>Honorários – 1º grau</th><th>TJRS / 2º grau</th><th>STJ / STF</th><th>Base de cálculo</th><th>Alíquota / valor</th><th>Inversão</th><th>Situação</th><th>Trânsito em julgado</th></tr></thead><tbody>' + linhas + '</tbody></table></div>';
}
document.head.insertAdjacentHTML('beforeend', '<style>.cs-wrap{max-height:none!important}.cs-tab th{padding:7px 9px;white-space:nowrap;font-size:12px}.cs-tab td{padding:5px 9px;vertical-align:top;font-size:12.5px;line-height:1.3}.cs-tab tr.clic{cursor:pointer}.cs-tab tr.clic:hover td{background:var(--surface-2)}.cs-tab .chip{min-height:20px;height:auto;padding:1px 8px;font-size:11.5px;line-height:1.3}.cs-tab .pp{margin-top:1px;font-size:11.5px}.cs-cl{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;min-width:105px;max-width:185px}.cs-proc{min-width:170px}.cs-proc .num{font-size:12px;white-space:nowrap}.cs-tab th:nth-child(n+4){white-space:normal;min-width:70px}.cs-wrap{overflow-x:auto}.cs-tab .cs-bt{height:22px;padding:0 8px;font-size:11.5px;margin-top:3px}</style>');
function itemCumprimento(c) {
  const prox = c.situacao === 'AGUARDANDO_TRANSITO' ? ['A_EXECUTAR', 'Transitou'] : c.situacao === 'A_EXECUTAR' ? ['EM_EXECUCAO', 'Execução iniciada'] : c.situacao === 'EM_EXECUCAO' ? ['PAGO', 'Marcar pago'] : null;
  const tags = ['<span class="chip nav">' + logoT(c.tribunal) + esc(TRIB_CURTO[c.tribunal] || c.tribunal) + '</span>', '<span class="chip ' + (COR_CS[c.situacao] || '') + '">' + esc(SIT_CS[c.situacao] || c.situacao) + '</span>'];
  if (c.transito) tags.push('<span class="chip">trânsito ' + fdata(c.transito) + '</span>');
  if (c.processo_cumprimento) tags.push('<span class="chip">cumprimento ' + esc(c.processo_cumprimento) + '</span>');
  return '<div class="item clic" data-cs="' + esc(c.id) + '"><span class="dot ' + (c.situacao === 'A_EXECUTAR' ? 'warn' : c.situacao === 'PAGO' ? 'ok' : '') + '"></span><div class="mid"><div class="t"><span class="num">' + esc(c.processo) + '</span>' + (c.devedor ? '<span class="par"><span class="sep-p"> · </span>' + esc(c.devedor) + '</span>' : '') + '</div>' +
    '<div class="d">' + esc(c.honorarios || c.titulo || c.classe || '') + '</div>' + (c.observacoes ? '<div class="d mut">' + esc(c.observacoes) + '</div>' : '') + '<div class="tags">' + tags.join('') + '</div></div>' +
    '<div class="dir">' + (c.valor ? '<span class="data">' + fmoeda(c.valor) + '</span>' : '') + (prox ? '<button class="btn sm" data-csn="' + prox[0] + '" data-id="' + esc(c.id) + '">' + prox[1] + '</button>' : '') + '</div></div>';
}
// ---------- Audiências e perícias ----------
const AUD_TIPO = { CONCILIACAO: 'Audiência de conciliação / mediação', INSTRUCAO: 'Audiência de instrução e julgamento', AUDIENCIA: 'Audiência', PERICIA: 'Perícia', SESSAO: 'Sessão de julgamento / sustentação oral', OUTRO: 'Outro ato' };
const AUD_SIT = { AGENDADA: 'Agendada', REALIZADA: 'Realizada', REDESIGNADA: 'Redesignada', CANCELADA: 'Cancelada' };
const AUD_MOD = { VIRTUAL: 'Virtual (videoconferência)', PRESENCIAL: 'Presencial', HIBRIDA: 'Híbrida' };
const horaAud = (a) => (a.hora_ini ? a.hora_ini.slice(0, 5) : '') + (a.hora_fim ? '–' + a.hora_fim.slice(0, 5) : '');
VIEWS.audiencias = function () {
  titulo('Audiências/Perícias');
  if (!['proximas', 'passadas', 'todas'].includes(S.fau)) S.fau = 'proximas';
  const h = hoje();
  const todas = audiencias().slice().sort((a, b) => String(a.data || '').localeCompare(String(b.data || '')) || String(a.hora_ini || '').localeCompare(String(b.hora_ini || '')));
  const ehProx = (a) => a.situacao === 'AGENDADA' && (!a.data || a.data >= h);
  const prox = todas.filter(ehProx), pass = todas.filter((a) => !ehProx(a)).reverse();
  const lista = S.fau === 'proximas' ? prox : S.fau === 'passadas' ? pass : todas;
  const bt = (v, t, n) => '<button data-fau="' + v + '" class="' + (S.fau === v ? 'on' : '') + '">' + t + '<span class="n">' + n + '</span></button>';
  const sem = prox.filter((a) => a.data && a.data <= addDias(h, 7)).length;
  $('#conteudo').innerHTML = '<p class="mut pq" style="margin:14px 2px 0">Audiências, perícias e sessões designadas nos processos, com data, hora, local ou link e as providências antes do ato.' + (sem ? ' <b style="color:var(--warn)">' + sem + ' nos próximos 7 dias.</b>' : '') + '</p>' +
    '<div class="filtros">' + bt('proximas', 'Próximas', prox.length) + bt('passadas', 'Realizadas e anteriores', pass.length) + bt('todas', 'Todas', todas.length) + '</div>' +
    '<div class="card"><div class="lista">' + (lista.map(itemAud).join('') || vazio(S.fau === 'proximas' ? 'Nenhuma audiência ou perícia agendada.' : 'Nada por aqui.', 'agenda')) + '</div></div>';
  $$('[data-fau]').forEach((b) => { b.onclick = () => { S.fau = b.dataset.fau; VIEWS.audiencias(); }; });
  $$('[data-aud]').forEach((e) => { e.onclick = () => verAud(e.dataset.aud); });
};
function itemAud(a) {
  const n = dias(a.data), ag = a.situacao === 'AGENDADA';
  const tags = ['<span class="chip nav">' + logoT(a.tribunal) + esc(TRIB_CURTO[a.tribunal] || a.tribunal || '') + '</span>'];
  if (a.modalidade) tags.push('<span class="chip">' + esc((AUD_MOD[a.modalidade] || a.modalidade).split(' ')[0]) + '</span>');
  if (!ag) tags.push('<span class="chip ' + (a.situacao === 'REALIZADA' ? 'ok' : 'warn') + '">' + esc(AUD_SIT[a.situacao] || a.situacao) + '</span>');
  if (a.providencias && ag) tags.push('<span class="chip ouro">Providências antes do ato</span>');
  return '<div class="item clic" data-aud="' + esc(a.id) + '"><span class="dot ' + (ag ? (urg(n) || 'info') : 'ok') + '"></span><div class="mid"><div class="t">' + esc(AUD_TIPO[a.tipo] || a.tipo) + ' · <span class="num">' + esc(a.processo) + '</span></div>' +
    '<div class="d">' + esc(a.parte || '') + (a.parte && (a.local || a.link) ? ' – ' : '') + esc(a.local || (a.link ? 'link de acesso cadastrado' : '')) + '</div><div class="tags">' + tags.join('') + '</div></div>' +
    '<div class="dir"><span class="data">' + fdata(a.data, true) + '</span><span class="pp mut">' + esc(horaAud(a)) + '</span>' + (ag && a.data ? '<span class="chip ' + (urg(n) || '') + '">' + rel(n).replace('vence hoje', 'hoje').replace('venceu', 'foi') + '</span>' : '') + '</div></div>';
}
function verAud(id) {
  const a = audiencias().find((x) => x.id === id); if (!a) return;
  const L = (k, v) => v ? '<dt>' + k + '</dt><dd>' + v + '</dd>' : '';
  const pz = prazos().find((p) => p.processo === a.processo && aberto(p));
  const corpo = '<dl class="det">' + L('Ato', '<b>' + esc(AUD_TIPO[a.tipo] || a.tipo) + '</b>') + L('Situação', esc(AUD_SIT[a.situacao] || a.situacao)) +
    L('Data e hora', '<b>' + fdata(a.data, true) + (horaAud(a) ? ' · ' + esc(horaAud(a)) : '') + '</b>' + (a.situacao === 'AGENDADA' && a.data ? ' <span class="mut">(' + rel(dias(a.data)).replace('vence hoje', 'hoje').replace('venceu', 'foi') + ')</span>' : '')) +
    L('Processo', esc(a.processo) + ' · ' + esc(TRIB[a.tribunal] || a.tribunal || '')) + L('Classe', esc(a.classe)) + L('Parte contrária', esc(a.parte)) + L('Modalidade', esc(AUD_MOD[a.modalidade] || a.modalidade)) +
    L('Local', esc(a.local)) + L('Link', a.link ? '<a href="' + esc(a.link) + '" target="_blank" rel="noopener">' + esc(a.link) + '</a>' : '') +
    L('Perito / conciliador', esc(a.perito)) + L('Pelo Município', esc(a.assistente)) + L('Providências antes do ato', esc(a.providencias)) + L('Observações', esc(a.observacoes)) + '</dl>';
  const bts = [{ txt: 'Excluir', cls: 'fant perigo', acao: async () => { if (!(await confirmar('Excluir', 'Excluir este registro de audiência/perícia?', 'Excluir', true))) return false; await api('aud_excluir', { id: a.id }); S.dados.audiencias = audiencias().filter((x) => x.id !== a.id); redesenhar(); toast('Registro excluído.'); } }];
  if (pz) bts.push({ txt: 'Ver prazo', acao: () => { setTimeout(() => verPrazo(pz.id), 50); } });
  if (a.situacao === 'AGENDADA') bts.push({ txt: 'Marcar realizada', ic: 'check', acao: async () => { const r = await api('aud_situacao', { id: a.id, situacao: 'REALIZADA' }); substituir(S.dados.audiencias, r); redesenhar(); toast('Marcada como realizada.'); } });
  bts.push({ txt: 'Editar', cls: 'pri', ic: 'editar', acao: () => { setTimeout(() => editarAud(a), 50); } });
  modal({ titulo: AUD_TIPO[a.tipo] || 'Audiência', corpo, largo: true, botoes: bts });
}
function editarAud(a) {
  a = a || { tipo: 'CONCILIACAO', situacao: 'AGENDADA', tribunal: 'TJRS1', modalidade: 'VIRTUAL' };
  const o = (v, sel) => '<option value="' + esc(v[0]) + '"' + (v[0] === sel ? ' selected' : '') + '>' + esc(v[1]) + '</option>';
  const inp = (n, rot, tipo, cls, extra) => '<label class="' + (cls || '') + '">' + rot + '<input class="inp" name="' + n + '" type="' + (tipo || 'text') + '" value="' + esc(a[n] ? String(a[n]).slice(0, tipo === 'time' ? 5 : 500) : '') + '"' + (extra || '') + '></label>';
  const corpo = '<form class="form" id="fa" autocomplete="off">' +
    '<label>Ato<select class="sel" name="tipo">' + Object.entries(AUD_TIPO).map((e) => o(e, a.tipo)).join('') + '</select></label>' +
    '<label>Situação<select class="sel" name="situacao">' + Object.entries(AUD_SIT).map((e) => o(e, a.situacao)).join('') + '</select></label>' +
    '<label>Tribunal / grau<select class="sel" name="tribunal">' + Object.entries(TRIB).map((e) => o(e, a.tribunal)).join('') + '</select></label>' +
    inp('processo', 'Processo', 'text', '', ' required placeholder="0000000-00.0000.0.00.0000"') +
    inp('parte', 'Parte contrária') + inp('classe', 'Classe') +
    inp('data', 'Data', 'date', '', ' required') + '<label>Modalidade<select class="sel" name="modalidade">' + Object.entries(AUD_MOD).map((e) => o(e, a.modalidade)).join('') + '</select></label>' +
    inp('hora_ini', 'Início', 'time') + inp('hora_fim', 'Término', 'time') +
    inp('local', 'Local (sala, endereço, CEJUSC)', 'text', 'full') + inp('link', 'Link de acesso', 'url', 'full', ' placeholder="https://"') +
    inp('perito', 'Perito / conciliador / mediador') + inp('assistente', 'Pelo Município (procurador, preposto, assistente técnico)') +
    '<label class="full">Providências antes do ato<textarea class="inp" name="providencias" style="min-height:60px" placeholder="Ex.: indicar assistente técnico e quesitos; levar proposta da Fazenda; credenciar preposto">' + esc(a.providencias || '') + '</textarea></label>' +
    '<label class="full">Observações<textarea class="inp" name="observacoes" style="min-height:60px">' + esc(a.observacoes || '') + '</textarea></label></form>';
  modal({ titulo: a.id ? 'Editar audiência / perícia' : 'Nova audiência / perícia', corpo, largo: true, botoes: [{ txt: 'Cancelar', valor: null }, { txt: 'Salvar', cls: 'pri', ic: 'check', acao: async (v) => {
    const d = Object.fromEntries(new FormData($('#fa', v)).entries()); d.id = a.id || null;
    if (!String(d.processo || '').trim() || !d.data) { toast('Informe o processo e a data.', true); return false; }
    const pz = prazos().find((p) => p.processo === d.processo.trim()); if (pz && !d.prazo_id) d.prazo_id = pz.id;
    const r = await api('aud_salvar', { audiencia: d });
    if (!S.dados.audiencias) S.dados.audiencias = [];
    substituir(S.dados.audiencias, r); redesenhar(); toast(a.id ? 'Audiência atualizada.' : 'Audiência cadastrada.');
  } }] });
}
function editarCumprimento(c) {
  c = c || {};
  const sel = (nome, op, atual) => '<select class="sel" name="' + nome + '">' + Object.entries(op).map(([k, t]) => '<option value="' + k + '"' + (atual === k ? ' selected' : '') + '>' + esc(t) + '</option>').join('') + '</select>';
  const corpo = '<form class="form" id="fcs" autocomplete="off">' +
    '<label>Processo<input class="inp" name="processo" value="' + esc(c.processo || '') + '" required></label>' +
    '<label>Tribunal' + sel('tribunal', TRIB, c.tribunal || 'TJRS1') + '</label>' +
    '<label class="full">Devedor dos honorários<input class="inp" name="devedor" value="' + esc(c.devedor || '') + '"></label>' +
    '<label class="full">Classe / ação<input class="inp" name="classe" value="' + esc(c.classe || '') + '"></label>' +
    '<label class="full">Título (sentença/acórdão, evento)<input class="inp" name="titulo" value="' + esc(c.titulo || '') + '"></label>' +
    '<label class="full">Resumo dos honorários<input class="inp" name="honorarios" value="' + esc(c.honorarios || '') + '"></label>' +
    '<div class="grupo full">Honorários devidos aos procuradores do Município, por instância</div>' +
    '<label class="full">1º grau (sentença)<textarea class="inp" name="hon_1g" style="min-height:44px" placeholder="Ex.: 10% sobre o valor da causa, a favor do Município">' + esc(c.hon_1g || '') + '</textarea></label>' +
    '<label class="full">TJRS / 2º grau (acórdão, majoração ou inversão)<textarea class="inp" name="hon_tj" style="min-height:44px">' + esc(c.hon_tj || '') + '</textarea></label>' +
    '<label class="full">STJ / STF<textarea class="inp" name="hon_sup" style="min-height:44px">' + esc(c.hon_sup || '') + '</textarea></label>' +
    '<label class="full">Base de cálculo<input class="inp" name="base_calculo" value="' + esc(c.base_calculo || '') + '" placeholder="Ex.: valor atualizado da causa / proveito econômico / valor da execução"></label>' +
    '<label>Alíquota ou valor fixado<input class="inp" name="aliquota" value="' + esc(c.aliquota || '') + '" placeholder="Ex.: 10% ou R$ 1.000,00"></label>' +
    '<label>Valor estimado (R$)<input class="inp" name="valor" inputmode="decimal" value="' + esc(c.valor ? String(c.valor).replace('.', ',') : '') + '"></label>' +
    '<label class="full">Inversão da sucumbência (a favor ou contra o Município)<textarea class="inp" name="inversao" style="min-height:44px">' + esc(c.inversao || '') + '</textarea></label>' +
    '<label>Transitou em julgado?' + sel('transitado', { NAO: 'Não', SIM: 'Sim' }, c.transitado || (c.transito ? 'SIM' : 'NAO')) + '</label>' +
    '<label>Data do trânsito<input class="inp" type="date" name="transito" value="' + esc(c.transito || '') + '"></label>' +
    '<label>Situação' + sel('situacao', SIT_CS, c.situacao || 'AGUARDANDO_TRANSITO') + '</label>' +
    '<label>Nº do cumprimento<input class="inp" name="processo_cumprimento" value="' + esc(c.processo_cumprimento || '') + '"></label>' +
    '<label class="full">Observações<textarea class="inp" name="observacoes" style="min-height:80px">' + esc(c.observacoes || '') + '</textarea></label></form>';
  const botoes = [{ txt: 'Cancelar', valor: null }, { txt: 'Salvar', cls: 'pri', ic: 'check', acao: async (v) => {
    const d = Object.fromEntries(new FormData($('#fcs', v)).entries()); d.id = c.id || null; d.prazo_id = c.prazo_id || null;
    if (!String(d.processo || '').trim()) { toast('Informe o número do processo.', true); return false; }
    const r = await api('cs_salvar', { cumprimento: d }); S.dados.cumprimentos = S.dados.cumprimentos || []; substituir(S.dados.cumprimentos, r); redesenhar(); toast(c.id ? 'Registro atualizado.' : 'Processo incluído.');
  } }];
  if (c.id) botoes.unshift({ txt: 'Excluir', ic: 'lixo', cls: 'fant perigo esq', acao: async () => { if (!(await confirmar('Excluir', 'Excluir ' + c.processo + ' dos cumprimentos de sentença?', 'Excluir', true))) return false; await api('cs_excluir', { id: c.id }); S.dados.cumprimentos = cumprimentos().filter((x) => x.id !== c.id); redesenhar(); toast('Registro excluído.'); } });
  modal({ titulo: c.id ? 'Cumprimento de sentença' : 'Novo cumprimento de sentença', corpo, botoes, largo: true });
}
function redesenhar() { ordenar(); rotaSemCarregar(); badges(); }
function rotaSemCarregar() { const [k, arg] = (location.hash.replace(/^#\//, '') || 'inicio').split('/'); (VIEWS[k] || VIEWS.inicio)(arg); }
function verPrazo(id) {
  const p = prazos().find((x) => x.id === id); if (!p) return;
  const n = dias(p.fim);
  const L = (r, v) => v ? '<dt>' + r + '</dt><dd>' + v + '</dd>' : '';
  const corpo = '<div class="tags" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px"><span class="chip nav">' + logoT(p.tribunal) + esc(TRIB[p.tribunal]) + '</span><span class="chip ' + (aberto(p) ? urg(n) : 'ok') + '">' + esc(STATUS[p.status]) + (p.fim && aberto(p) ? ' · ' + rel(n) : '') + '</span>' + (p.origem === 'TRIAGEM' ? '<span class="chip">da triagem</span>' : '') + '</div>' +
    '<dl class="det">' + L('Processo', esc(p.processo)) + L('Classe', esc(p.classe)) + L('Parte contrária', esc(p.parte)) + L('Órgão julgador', esc(p.orgao)) + L('Intimação', esc(p.intimacao)) +
    L('Prazo', (p.inicio ? fdata(p.inicio) + ' a ' : 'até ') + '<b>' + fdata(p.fim, true) + '</b>') + L('Providência / peça', '<b>' + esc(p.providencia) + '</b>') +
    (p.prompt_minutaia ? L('Prompt MinutaIA', '<div class="pr-det">' + esc(p.prompt_minutaia) + '</div><button class="btn sm" data-cpd>Copiar prompt</button>') : '') +
    L('Embargos de declaração', p.ed_cabivel ? 'Cabíveis' + (p.ed_prazo ? ' – prazo até <b>' + fdata(p.ed_prazo, true) + '</b>' : '') + (p.ed_obs ? '<br><span class="mut">' + esc(p.ed_obs) + '</span>' : '') : 'Não cabíveis') +
    L('Memorando', p.memo_status && p.memo_status !== 'NAO' ? '<b>' + esc(MEMO_TIPO[tipoMemo(p)][0]) + '</b><br>' + esc(p.memo_secretaria || 'Secretaria não informada') + ' – ' + esc(MEMO[p.memo_status]) + (p.memo_numero ? '<br><b>Memorando ' + esc(p.memo_numero) + '</b>' : '') + (p.memo_retorno ? '<br><span class="mut">retorno até ' + fdata(p.memo_retorno, true) + '</span>' : '') : 'Não é necessário') +
    (p.atend_status && p.atend_status !== 'NAO' ? L('Atendenet', '<span class="chip ' + (p.atend_status === 'DESPACHADO' ? 'ok' : 'bad') + '">' + esc(ATEND[p.atend_status]) + '</span>' + (p.atend_protocolo ? '<br><span class="mut">' + esc(p.atend_protocolo) + '</span>' : '') + '<br><button class="btn sm" data-asv="' + (p.atend_status === 'A_DESPACHAR' ? 'DESPACHADO">Marcar despachado' : 'A_DESPACHAR">Voltar para a despachar') + '</button>') : '') +
    L('Valor da causa', p.valor_causa ? fmoeda(p.valor_causa) : '') + L('Assunto', esc(p.assunto)) + L('Resultado', p.resultado && RESULT[p.resultado] ? esc(RESULT[p.resultado][0]) : '') +
    L('Teor', esc(p.teor)) + L('Observações', esc(p.observacoes)) + '</dl>' +
    '<div class="acoesrap">' + (aberto(p)
      ? (p.status === 'PENDENTE' ? '<button class="btn sm" data-st="EM_ELABORACAO">Minuta pronta</button>' : '<button class="btn sm" data-st="PENDENTE">Voltar para "a analisar"</button>') + '<button class="btn sm" data-st="PROTOCOLADO">' + ic('check', 's') + 'Protocolado</button><button class="btn sm" data-st="CIENCIA">CRP dado</button><button class="btn sm fant" data-st="ARQUIVADO">Arquivar</button>'
      : '<button class="btn sm" data-st="PENDENTE">Reabrir prazo</button>') +
    '<button class="btn sm fant" data-nt>' + ic('tarefa', 's') + 'Criar tarefa</button><button class="btn sm fant" data-om>' + ic('memo', 's') + 'Pedir memorando</button><button class="btn sm fant" data-omi>' + ic('ed', 's') + 'Pedir minuta (MinutaIA)</button></div>' +
    '<p class="pp mut" style="margin:10px 0 0">Atualizado em ' + esc(new Date(p.atualizado_em).toLocaleString('pt-BR')) + (p.atualizado_por ? ' por ' + esc(p.atualizado_por) : '') + '</p>';
  const pr = modal({ titulo: p.processo, corpo, largo: true, botoes: [
    { txt: 'Excluir', ic: 'lixo', cls: 'fant perigo esq', acao: async () => { if (!(await confirmar('Excluir prazo', 'Excluir definitivamente o prazo do processo ' + p.processo + '? Para apenas tirar da lista, use Arquivar.', 'Excluir', true))) return false; await api('prazo_excluir', { id: p.id }); S.dados.prazos = S.dados.prazos.filter((x) => x.id !== p.id); redesenhar(); toast('Prazo excluído.'); } },
    { txt: 'Fechar', valor: null },
    { txt: 'Editar', ic: 'editar', cls: 'pri', valor: 'editar' }
  ] });
  const v = $$('.veu').pop();
  const cpd = $('[data-cpd]', v); if (cpd) cpd.onclick = () => copiarPrompt(p);
  const asv = $('[data-asv]', v); if (asv) asv.onclick = async () => { asv.disabled = true; await mudarAtend(p.id, asv.dataset.asv); v.remove(); };
  $$('[data-st]', v).forEach((b) => { b.onclick = async () => { b.disabled = true; try { const r = await api('prazo_status', { id: p.id, status: b.dataset.st }); substituir(S.dados.prazos, r); redesenhar(); v.remove(); toast('Situação: ' + STATUS[r.status] + '.'); } catch (e) { b.disabled = false; toast(e.message, true); } }; });
  $('[data-nt]', v).onclick = () => { v.remove(); editarTarefa({ processo: p.processo, prazo_id: p.id, vencimento: p.fim ? addDias(p.fim, -2) : '' }); };
  $('[data-om]', v).onclick = () => { v.remove(); editarOrdem({ tipo: 'MEMORANDO', processo: p.processo, prazo_id: p.id, dados: { secretaria: p.memo_secretaria || 'Fazenda', anexar_decisao: true } }); };
  $('[data-omi]', v).onclick = () => { v.remove(); editarOrdem({ tipo: 'MINUTAIA', processo: p.processo, prazo_id: p.id, instrucoes: p.prompt_minutaia || (p.providencia ? 'Peça: ' + p.providencia : '') }); };
  pr.then((r) => { if (r === 'editar') editarPrazo(p); });
}
function editarPrazo(p) {
  p = p || { tribunal: 'TJRS1', status: 'PENDENTE', memo_status: 'NAO', atend_status: 'NAO' };
  const o = (v, sel) => '<option value="' + esc(v[0]) + '"' + (v[0] === sel ? ' selected' : '') + '>' + esc(v[1]) + '</option>';
  const inp = (n, rot, tipo, cls, extra) => '<label class="' + (cls || '') + '">' + rot + '<input class="inp" name="' + n + '" type="' + (tipo || 'text') + '" value="' + esc(p[n] || '') + '"' + (extra || '') + '></label>';
  const corpo = '<form class="form" id="fp" autocomplete="off">' +
    '<label>Tribunal / grau<select class="sel" name="tribunal">' + Object.entries(TRIB).map((e) => o(e, p.tribunal)).join('') + '</select></label>' +
    inp('processo', 'Processo', 'text', '', ' required placeholder="0000000-00.0000.0.00.0000"') +
    inp('classe', 'Classe') + inp('parte', 'Parte contrária') +
    inp('orgao', 'Órgão julgador') + inp('intimacao', 'Intimação / evento') +
    inp('inicio', 'Início do prazo', 'date') + inp('fim', 'Fim do prazo', 'date') +
    inp('providencia', 'Providência / peça a elaborar', 'text', 'full') +
    '<label>Situação<select class="sel" name="status">' + Object.entries(STATUS).map((e) => o(e, p.status)).join('') + '</select></label><span></span>' +
    '<div class="grupo">Embargos de declaração</div>' +
    '<label class="linha"><input type="checkbox" name="ed_cabivel"' + (p.ed_cabivel ? ' checked' : '') + '> Cabíveis</label>' + inp('ed_prazo', 'Prazo dos ED', 'date') +
    inp('ed_obs', 'Omissão / contradição a apontar', 'text', 'full') +
    '<div class="grupo">Memorando a secretaria municipal</div>' +
    '<label>Situação<select class="sel" name="memo_status">' + Object.entries(MEMO).map((e) => o(e, p.memo_status || 'NAO')).join('') + '</select></label>' +
    '<label>Secretaria<input class="inp" name="memo_secretaria" list="secs" value="' + esc(p.memo_secretaria || '') + '"><datalist id="secs">' + SECRETARIAS.map((s) => '<option value="' + esc(s) + '">').join('') + '</datalist></label>' +
    inp('memo_numero', 'Nº do memorando (gerado no site de memorandos – ex.: 12050/2026)', 'text', 'full') +
    '<label>Tipo de tarefa<select class="sel" name="memo_tipo"><option value="">Automático (pela providência)</option>' + Object.entries(MEMO_TIPO).map((e) => o([e[0], e[1][0]], p.memo_tipo || '')).join('') + '</select></label>' +
    inp('memo_retorno', 'Retorno até (uma semana antes do prazo)', 'date') +
    '<div class="grupo">Protocolo administrativo – Atendenet (cumprimento de sentença)</div>' +
    '<label>Situação<select class="sel" name="atend_status">' + Object.entries(ATEND).map((e) => o(e, p.atend_status || 'NAO')).join('') + '</select></label>' +
    inp('atend_protocolo', 'Nº do protocolo / data informados pela parte') +
    '<div class="grupo">Gestão do processo</div>' +
    inp('valor_causa', 'Valor da causa (R$)', 'text', '', ' inputmode="decimal" placeholder="0,00"') +
    '<label>Assunto / tema<input class="inp" name="assunto" list="assuntos" value="' + esc(p.assunto || '') + '"><datalist id="assuntos">' + ASSUNTOS.map((a) => '<option value="' + esc(a) + '">').join('') + '</datalist></label>' +
    '<label>Resultado da decisão<select class="sel" name="resultado"><option value="">Sem decisão de mérito / não classificado</option>' + Object.entries(RESULT).map((e) => o([e[0], e[1][0]], p.resultado || '')).join('') + '</select></label><span></span>' +
    '<div class="grupo">Anotações</div>' +
    '<label class="full">Teor da decisão / intimação<textarea class="inp" name="teor">' + esc(p.teor || '') + '</textarea></label>' +
    '<label class="full">Observações<textarea class="inp" name="observacoes" style="min-height:60px">' + esc(p.observacoes || '') + '</textarea></label></form>';
  modal({ titulo: p.id ? 'Editar prazo' : 'Novo prazo', corpo, largo: true, botoes: [{ txt: 'Cancelar', valor: null }, { txt: 'Salvar', cls: 'pri', ic: 'check', acao: async (v) => {
    const f = $('#fp', v), d = Object.fromEntries(new FormData(f).entries());
    d.ed_cabivel = !!f.ed_cabivel.checked; d.id = p.id || null;
    if (!String(d.processo || '').trim()) { toast('Informe o número do processo.', true); return false; }
    if (d.memo_status !== 'NAO' && !d.memo_retorno && d.fim) d.memo_retorno = addDias(d.fim, -7);
    const r = await api('prazo_salvar', { prazo: d });
    substituir(S.dados.prazos, r); redesenhar(); toast(p.id ? 'Prazo atualizado.' : 'Prazo cadastrado.');
  } }] });
  const v = $$('.veu').pop(), f = $('#fp', v);
  f.fim.onchange = () => { if (f.memo_status.value !== 'NAO' && !f.memo_retorno.value && f.fim.value) f.memo_retorno.value = addDias(f.fim.value, -7); };
  f.memo_status.onchange = f.fim.onchange;
}
async function mudarAtend(id, as) {
  try { const r = await api('prazo_atend', { id, atend_status: as }); substituir(S.dados.prazos, r); redesenhar(); toast('Atendenet: ' + ATEND[as].toLowerCase() + '.'); }
  catch (e) { toast(e.message, true); }
}
async function mudarMemo(id, ms) {
  if (ms === 'ENVIADO') {
    const p = prazos().find((x) => x.id === id) || {};
    modal({ titulo: 'Memorando enviado', corpo: '<div class="form"><label class="full">Nº do memorando (gerado no site de memorandos)<input class="inp" id="memo-n" placeholder="Ex.: 12050/2026" value="' + esc(p.memo_numero || '') + '"></label>' +
      '<p class="pp mut full" style="margin:0">' + esc(p.processo || '') + (p.memo_secretaria ? ' · ' + esc(p.memo_secretaria) : '') + '. Depois, crie no eproc o lembrete \u201cMemorando nº/ano\u201d para todos do Município.</p></div>',
      botoes: [{ txt: 'Cancelar', valor: null }, { txt: 'Marcar enviado', cls: 'pri', ic: 'check', acao: async (v) => {
        const n = $('#memo-n', v).value.trim();
        const r = await api('prazo_memo', { id, memo_status: 'ENVIADO', memo_numero: n }); substituir(S.dados.prazos, r); redesenhar(); toast('Memorando enviado' + (n ? ' (nº ' + n + ').' : '.'));
      } }] });
    return;
  }
  try { const r = await api('prazo_memo', { id, memo_status: ms }); substituir(S.dados.prazos, r); redesenhar(); toast('Memorando: ' + MEMO[ms].toLowerCase() + '.'); }
  catch (e) { toast(e.message, true); }
}
function editarTarefa(t) {
  t = t || {};
  const corpo = '<form class="form" id="ft" autocomplete="off">' +
    '<label class="full">Tarefa<input class="inp" name="titulo" value="' + esc(t.titulo || '') + '" required></label>' +
    '<label>Processo (opcional)<input class="inp" name="processo" value="' + esc(t.processo || '') + '"></label>' +
    '<label>Até<input class="inp" type="date" name="vencimento" value="' + esc(t.vencimento || '') + '"></label>' +
    '<label>Prioridade<select class="sel" name="prioridade">' + [['NORMAL', 'Normal'], ['ALTA', 'Alta'], ['BAIXA', 'Baixa']].map((x) => '<option value="' + x[0] + '"' + ((t.prioridade || 'NORMAL') === x[0] ? ' selected' : '') + '>' + x[1] + '</option>').join('') + '</select></label><span></span>' +
    '<label class="full">Notas<textarea class="inp" name="notas" style="min-height:70px">' + esc(t.notas || '') + '</textarea></label></form>';
  const botoes = [{ txt: 'Cancelar', valor: null }, { txt: 'Salvar', cls: 'pri', ic: 'check', acao: async (v) => {
    const d = Object.fromEntries(new FormData($('#ft', v)).entries()); d.id = t.id || null; d.prazo_id = t.prazo_id || null;
    if (!String(d.titulo || '').trim()) { toast('Descreva a tarefa.', true); return false; }
    const r = await api('tarefa_salvar', { tarefa: d }); substituir(S.dados.tarefas, r); redesenhar(); toast(t.id ? 'Tarefa atualizada.' : 'Tarefa criada.');
  } }];
  if (t.id) botoes.unshift({ txt: 'Excluir', ic: 'lixo', cls: 'fant perigo esq', acao: async () => { if (!(await confirmar('Excluir tarefa', 'Excluir a tarefa "' + t.titulo + '"?', 'Excluir', true))) return false; await api('tarefa_excluir', { id: t.id }); S.dados.tarefas = S.dados.tarefas.filter((x) => x.id !== t.id); redesenhar(); toast('Tarefa excluída.'); } });
  modal({ titulo: t.id ? 'Editar tarefa' : 'Nova tarefa', corpo, botoes });
}
async function alternarTarefa(id) {
  const t = tarefas().find((x) => x.id === id); if (!t) return;
  const novo = t.status === 'FEITA' ? 'ABERTA' : 'FEITA';
  t.status = novo; rotaSemCarregar();
  try { const r = await api('tarefa_status', { id, status: novo }); substituir(S.dados.tarefas, r); redesenhar(); if (novo === 'FEITA') toast('Tarefa concluída.'); }
  catch (e) { t.status = novo === 'FEITA' ? 'ABERTA' : 'FEITA'; rotaSemCarregar(); toast(e.message, true); }
}

// ---------- início ----------
aplicarTema(LS.get('tema', 'auto'));
if (S.token) setTimeout(iniciarApp); else telaLogin('');
document.head.insertAdjacentHTML('beforeend', '<style>/* Layout FCE: barra superior escura + cabeçalho de página + rodapé (24/11/2026) */:root{--tn:76px;--rp:92px;--tn-bg:#1d1f24}.side{display:none!important}.main{margin-left:0!important;min-height:calc(100vh - var(--tn))}.tn{position:sticky;top:0;z-index:40;background:linear-gradient(180deg,#25272d,#1b1d22);color:#e6e8ec;box-shadow:0 1px 0 rgba(255,255,255,.04) inset,0 10px 24px -14px rgba(0,0,0,.6)}.tn-in{display:flex;align-items:center;gap:16px;height:var(--tn);padding:0 28px}.tn-marca{display:flex;align-items:center;gap:10px;flex:none;color:#fff}.tn-marca img{height:44px;width:auto;filter:drop-shadow(0 2px 3px rgba(0,0,0,.5))}.tn-pgm{font:700 20px/1.1 var(--serif);letter-spacing:.1px;color:#fff;white-space:nowrap}.tn-sub{font-size:10.5px;font-weight:600;letter-spacing:2.6px;color:#a9aeb8;text-transform:uppercase;line-height:1.3}.tn-nav{display:flex;align-items:center;gap:2px;flex:1;min-width:0;overflow-x:auto;scrollbar-width:none}.tn-nav::-webkit-scrollbar{display:none}.tn-nav a{position:relative;display:flex;align-items:center;gap:6px;height:44px;padding:0 11px;border-radius:10px;color:#c8ccd3;font-size:15px;font-weight:500;white-space:nowrap;transition:background .15s,color .15s}.tn-nav a:hover{color:#fff;background:rgba(255,255,255,.05)}.tn-nav a.on{color:#fff;background:rgba(255,255,255,.09);box-shadow:inset 0 1px 0 rgba(255,255,255,.07),0 2px 6px rgba(0,0,0,.3)}.tn-nav a.on::after{content:"";position:absolute;left:32%;right:32%;bottom:4px;height:2px;border-radius:2px;background:var(--gold-2)}.tn-nav .bdg{height:19px;min-width:19px;font-size:11px;box-shadow:none}.tn-links{position:relative;flex:none}.tn-links summary{list-style:none;display:flex;align-items:center;justify-content:center;gap:6px;height:40px;width:40px;padding:0;border-radius:10px;color:#c8ccd3;font-size:14px;font-weight:500;cursor:pointer;white-space:nowrap}.tn-links summary::-webkit-details-marker{display:none}.tn-links summary:hover,.tn-links[open] summary{color:#fff;background:rgba(255,255,255,.06)}.tn-links .tn-dd{position:absolute;right:0;top:46px;min-width:280px;background:var(--surface);color:var(--txt);border:1px solid var(--line-2);border-radius:14px;box-shadow:var(--sh-lg);padding:6px;z-index:50}.tn-links .tn-dd a{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:10px;font-size:14px}.tn-links .tn-dd a:hover{background:var(--surface-2)}.tn-links .tn-dd small{display:block;color:var(--mut);font-size:12px}.tn-eu{display:flex;align-items:center;gap:12px;flex:none}.tn-eu .av{width:42px;height:42px;box-shadow:0 0 0 2px rgba(255,255,255,.12)}.tn-eu b{font-weight:600;font-size:16px;color:#fff;white-space:nowrap}.tn-sair{background:none;border:0;color:#a9aeb8;cursor:pointer;padding:7px;border-radius:9px;display:grid;place-items:center}.tn-sair:hover{color:#fff;background:rgba(255,255,255,.07)}.topo{position:relative!important;top:auto!important;height:98px!important;padding:0 44px!important;background:color-mix(in srgb,var(--surface) 55%,var(--bg))!important;color:var(--txt)!important;border-bottom:1px solid var(--line);box-shadow:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}.topo::after{display:none!important}.topo h1{font:700 30px var(--serif)!important;color:var(--txt)!important;letter-spacing:-.2px}.topo .acoes{gap:12px}.topo .btn.fant.ico{width:54px;height:54px;border-radius:15px;background:var(--surface);border:1px solid var(--line);color:var(--mut);box-shadow:inset 0 1px 0 var(--brilho-b),0 2px 4px rgba(16,24,40,.08),0 8px 16px -8px rgba(16,24,40,.25)}.topo .btn.fant.ico svg.i{width:24px;height:24px}.topo .btn.fant.ico:hover{color:var(--txt)}.topo .btn.pri.sm{height:46px;padding:0 20px;border-radius:12px;font-size:15px}.conteudo{max-width:1320px!important;margin:0 auto;padding:26px 44px calc(var(--rp) + 40px)!important}.conteudo.largo{max-width:none!important}.rp{position:fixed;left:0;right:0;bottom:0;z-index:25;min-height:var(--rp);display:flex;gap:56px;align-items:center;padding:12px 44px;background:color-mix(in srgb,var(--surface) 94%,transparent);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border-top:1px solid var(--line);font-size:13.5px;line-height:1.45;color:var(--mut)}.rp b{display:block;color:var(--txt);font-weight:650}.tab-wrap{max-height:calc(100vh - var(--tn) - 98px - var(--rp) - 120px)}.fab{bottom:calc(var(--rp) + 18px)}.toast{bottom:calc(var(--rp) + 18px)}.rodape-app{display:none}:root[data-tema="escuro"] .topo{background:color-mix(in srgb,var(--surface) 70%,var(--bg))!important}@media (max-width:1680px){.tn-nav a{padding:0 8px;font-size:14px}.tn-eu b{display:none}.tn-pgm{font-size:17px;white-space:normal;max-width:112px;line-height:1.05}.tn-in{gap:12px;padding:0 20px}}@media (max-width:1320px){.tn-sub{display:none}.tn-nav a{padding:0 6px;font-size:13.5px}.tn-pgm{font-size:15px;white-space:normal;max-width:92px;line-height:1.05}.tn-in{gap:10px;padding:0 16px}.tn-nav .bdg{height:17px;min-width:17px;font-size:10px;padding:0 4px}}@media (max-width:900px){  :root{--tn:58px}  .tn-in{height:calc(var(--tn) + env(safe-area-inset-top));padding:env(safe-area-inset-top) 16px 0}  .tn-nav,.tn-links{display:none}  .tn-marca{flex:1}.tn-marca img{height:36px}.tn-pgm{font-size:17px}.tn-sub{display:block;font-size:9px;letter-spacing:2px}  .tn-eu .av{width:34px;height:34px}  .topo{height:64px!important;padding:0 16px!important}  .topo h1{font-size:22px!important}  .topo .btn.fant.ico{width:42px;height:42px;border-radius:12px}  .topo .btn.pri.sm{height:38px;padding:0 12px;font-size:13px}  .conteudo{padding:12px 16px 32px!important}  .rp{display:none}  .fab{bottom:calc(var(--tab) + 14px + env(safe-area-inset-bottom))}  .toast{bottom:calc(var(--tab) + 14px + env(safe-area-inset-bottom))}  .tab-wrap{max-height:calc(100vh - 300px - var(--tab))}}@media (max-width:560px){.topo .btn.pri.sm span{display:none}.f-per input[type=date].sel{flex:1;min-width:130px}}.num-c{text-align:center!important}html,body{max-width:100%;overflow-x:hidden}.item .tags .chip{white-space:normal;height:auto;min-height:24px;padding:4px 11px;line-height:1.35;max-width:100%;overflow-wrap:anywhere;border-radius:13px;text-align:left}.item .tags{min-width:0;max-width:100%}@media (max-width:760px){.seg{max-width:100%;overflow-x:auto;scrollbar-width:none}.seg::-webkit-scrollbar{display:none}.seg button{flex:none}.g-top .seg,.gf-ctl .seg{width:100%}.g-top .seg button,.gf-ctl .seg button{flex:1;padding:0 6px;font-size:12px}}.modal .kpis{grid-template-columns:repeat(auto-fit,minmax(200px,1fr))!important;gap:12px}.modal .kpi .val{white-space:nowrap;font-size:21px}.modal .kpi .rot,.modal .kpi .sub{white-space:normal}.bgimg{position:fixed;inset:-60px;z-index:0;background:transparent center/cover no-repeat;filter:blur(14px) grayscale(.85) contrast(.95);opacity:.42;pointer-events:none;transition:opacity .3s}.bgveu{position:fixed;inset:0;z-index:0;pointer-events:none;background:linear-gradient(180deg,color-mix(in srgb,var(--bg) 20%,transparent),color-mix(in srgb,var(--bg) 55%,transparent))}.tn{z-index:40}.main{position:relative;z-index:1}.topo{background:color-mix(in srgb,var(--surface) 72%,transparent)!important;backdrop-filter:blur(10px)!important;-webkit-backdrop-filter:blur(10px)!important}:root[data-tema="escuro"] .bgimg{opacity:.28}@media (prefers-color-scheme:dark){:root:not([data-tema="claro"]) .bgimg{opacity:.28}}@media (max-width:900px){.bgimg{opacity:.3}}</style>');

// ---------- Início no layout do app do escritório: destaques na bolha escura com fotos e notícias à direita (25/11/2026) ----------
IC.jornal = '<path d="M4 5h13v14H6a2 2 0 0 1-2-2z"/><path d="M17 9h3v8a2 2 0 0 1-2 2"/><path d="M7 9h7M7 13h7M7 17h4"/>';
const FCE_IMG = 'https://fceadvogados.com.br/';
const FOTOS_HERO = ['img/saguao-fundo.jpg', 'img/recepcao-fundo.jpg', 'img/biblioteca-fundo.jpg'].map((f) => FCE_IMG + f);
const TEMAS_NT = [['', 'Todas'], ['EXECUCAO_FISCAL', 'Execução fiscal'], ['TRIBUTOS', 'Tributos municipais'], ['REFORMA', 'Reforma tributária'], ['TRIBUNAIS', 'Tribunais'], ['LEGISLACAO', 'Leis e normas'], ['MUNICIPIO', 'Novo Hamburgo e RS']];
const NOME_NT = Object.fromEntries(TEMAS_NT);
const COR_NT = { EXECUCAO_FISCAL: '#B5470F', TRIBUTOS: '#B38A45', REFORMA: '#7E62B5', TRIBUNAIS: '#1F6E8C', LEGISLACAO: '#4F7BC0', MUNICIPIO: '#2E7D57' };
const FOTO_NT = { EXECUCAO_FISCAL: 'biblioteca', TRIBUTOS: 'predio', REFORMA: 'lounge2', TRIBUNAIS: 'saguao', LEGISLACAO: 'balcao', MUNICIPIO: 'vista' };
S.ntTema = S.ntTema || ''; S.nxTema = S.nxTema || '';
function layoutInicio(h, ab) {
  return '<div class="ini2"><section class="hero3d ini-fases">' + FOTOS_HERO.map((f) => '<div class="hb" style="background-image:url(' + f + ')"></div>').join('') +
    '<div class="hero-in"><div class="hero-cab"><span>Destaques</span><em>o que pede ação antecipada</em></div><div class="fases3d">' + destaques(h, ab) + '</div></div></section>' +
    '<section class="nt-bolha" id="secNt" aria-label="Notícias"><div class="nt-bolha-in"><div id="ntConteudo"><div class="nt-cab"><h2>' + ic('jornal', 's') + ' Notícias que afetam o seu trabalho</h2></div><div class="esq-nt"></div><div class="esq-nt"></div><div class="esq-nt"></div></div></div></section></div>';
}
// Destaques em 2 colunas por flexbox: o Safari/WebKit deixava de pintar cartões dentro de CSS columns (26/11/2026)
function colunasDestaques() {
  const f = $('.fases3d'); if (!f || f.classList.contains('col2')) return;
  const cards = [...f.children]; if (cards.length < 2) return;
  const alt = cards.map((c) => c.offsetHeight + 12), tot = alt.reduce((a, b) => a + b, 0);
  const a = document.createElement('div'), b = document.createElement('div'); a.className = b.className = 'fcol';
  let acc = 0; cards.forEach((c, i) => { (acc + alt[i] / 2 <= tot / 2 ? a : b).appendChild(c); acc += alt[i]; });
  f.append(a, b); f.classList.add('col2');
}
function heroFotos() {
  colunasDestaques();
  const hb = $$('.hero3d .hb'); if (!hb.length) return;
  let i = 0; hb[0].classList.add('on');
  clearInterval(S.heroT); S.heroT = setInterval(() => { if (!document.body.contains(hb[0])) return clearInterval(S.heroT); hb[i].classList.remove('on'); i = (i + 1) % hb.length; hb[i].classList.add('on'); }, 7000);
}
function quandoNt(v) {
  if (!v) return '';
  const d = new Date(v); if (isNaN(d)) return '';
  const k = (x) => x.toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });
  const hj = k(new Date()), dk = k(d), ont = k(new Date(Date.now() - 864e5));
  const hm = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });
  const so = /T00:00:00(\.000)?(Z|[+-]00:?00)?$/.test(String(v));
  if (dk === hj) return so ? 'hoje' : 'hoje ' + hm;
  if (dk === ont) return so ? 'ontem' : 'ontem ' + hm;
  const n = Math.round((new Date(hj + 'T12:00:00') - new Date(dk + 'T12:00:00')) / 864e5);
  return n > 0 && n < 8 ? 'há ' + n + ' dias' : d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', timeZone: 'America/Sao_Paulo' });
}
function fotoNt(n, cls) {
  const reserva = FCE_IMG + 'app/fundos/' + (FOTO_NT[n.tema] || 'saguao') + '.jpg';
  return '<div class="nx-foto ' + (cls || '') + '" style="--nc:' + (COR_NT[n.tema] || '#7E858E') + '"><img loading="lazy" referrerpolicy="no-referrer" alt="" src="' + esc(n.imagem || reserva) + '" onerror="this.onerror=null;this.src=\'' + reserva + '\';this.parentNode.classList.add(\'reserva\')"' + (n.imagem ? '' : ' data-reserva') + '>' +
    '<span class="nx-selo">' + esc(NOME_NT[n.tema] || 'Notícia') + '</span></div>';
}
const ntTopo = (n) => '<span class="nt-top"><span class="nt-tema">' + esc(NOME_NT[n.tema] || 'Geral') + '</span><span class="pp mut">' + esc(n.fonte || '') + ' · ' + esc(quandoNt(n.publicada_em || n.created_at)) + '</span>' + (Number(n.relevancia) >= 5 ? '<span class="nt-imp">importante</span>' : '') + '</span>';
const ntImpacto = (n) => n.impacto ? '<span class="nt-i"><b>Para o seu trabalho:</b> ' + esc(n.impacto) + '</span>' : '';
function faixaVermelha(l) {
  const it = (l || []).slice().sort((a, b) => (Number(b.relevancia) - Number(a.relevancia)) || String(b.created_at).localeCompare(String(a.created_at))).slice(0, 14);
  if (!it.length) return '';
  const um = it.map((n) => '<a href="' + esc(n.url) + '" target="_blank" rel="noopener"><b>' + esc(NOME_NT[n.tema] || '') + '</b> ' + esc(n.titulo) + '</a>').join('<i>•</i>');
  return '<div class="nx-faixa" role="region" aria-label="Notícias em destaque"><span class="nx-ult">NEWS</span><div class="nx-rolo"><div class="nx-trilho" style="animation-duration:' + Math.max(60, it.length * 9) + 's">' + um + '<i>•</i>' + um + '</div></div></div>';
}
const pillsNt = (attr, sel) => '<div class="nt-pills" role="group" aria-label="Tema">' + TEMAS_NT.map(([k, t]) => '<button type="button" ' + attr + '="' + k + '" class="' + (sel === k ? 'on' : '') + '">' + t + '</button>').join('') + '</div>';
function linhaNt(n) {
  return '<a class="nt-lin" href="' + esc(n.url) + '" target="_blank" rel="noopener" style="--nc:' + (COR_NT[n.tema] || '#7E858E') + '">' + fotoNt(n, 'lin') +
    '<span class="nt-lin-t">' + ntTopo(n) + '<b>' + esc(n.titulo) + '</b>' + ntImpacto(n) + '</span></a>';
}
async function noticiasPgm(forcar) {
  if (!forcar && S.nt && Date.now() - S.ntEm < 10 * 60e3) return S.nt;
  const l = await api('noticias'); S.nt = Array.isArray(l) ? l : []; S.ntEm = Date.now(); return S.nt;
}
async function secaoNoticias() {
  const alvo = () => $('#ntConteudo');
  if (!alvo()) return;
  let l;
  try { l = await noticiasPgm(); } catch (e) { const c = alvo(); if (c) c.innerHTML = '<div class="nt-cab"><h2>' + ic('jornal', 's') + ' Notícias que afetam o seu trabalho</h2></div><div class="nt-vazio">Não foi possível carregar as notícias agora.</div>'; return; }
  const pintar = () => {
    const c = alvo(); if (!c) return;
    const lista = l.filter((n) => !S.ntTema || n.tema === S.ntTema).sort((a, b) => String(b.dia).localeCompare(String(a.dia)) || (Number(b.relevancia) - Number(a.relevancia)) || String(b.created_at).localeCompare(String(a.created_at)));
    c.innerHTML = '<div class="nt-cab"><h2>' + ic('jornal', 's') + ' Notícias que afetam o seu trabalho</h2><a class="btn sm" href="#/noticias">Abrir noticiário ›</a></div>' + pillsNt('data-nt', S.ntTema) +
      (lista.length ? '<div class="nt-linhas">' + lista.slice(0, 8).map(linhaNt).join('') + '</div><a class="nt-todas" href="#/noticias">Abrir noticiário completo ›</a>'
        : '<div class="nt-vazio">' + ic('jornal') + '<div>' + (l.length ? 'Nenhuma notícia deste tema nos últimos dias.' : 'As notícias aparecem aqui depois da primeira busca (às 6h20 e às 12h50).') + '</div></div>');
    $$('[data-nt]', c).forEach((b) => { b.onclick = () => { S.ntTema = b.dataset.nt; pintar(); }; });
  };
  pintar();
}
function cardNt(n, grande) {
  return '<article class="nx-card' + (grande ? ' grande' : '') + '" style="--nc:' + (COR_NT[n.tema] || '#7E858E') + '"><a class="nx-link" href="' + esc(n.url) + '" target="_blank" rel="noopener">' + fotoNt(n) + '</a><div class="nx-txt">' + ntTopo(n) +
    '<a class="nx-t" href="' + esc(n.url) + '" target="_blank" rel="noopener">' + esc(n.titulo) + '</a>' + (n.resumo ? '<p class="nt-r">' + esc(n.resumo) + '</p>' : '') + ntImpacto(n) + '</div></article>';
}
VIEWS.noticias = async function () {
  titulo('Notícias');
  const c = $('#conteudo'); c.innerHTML = '<div class="esq-nt" style="margin-top:16px"></div><div class="esq-nt"></div>';
  let l = [];
  try { l = await noticiasPgm(); } catch (e) { c.innerHTML = '<div class="card" style="margin-top:14px"><div class="lista">' + vazio('Não foi possível carregar as notícias agora.', 'alerta') + '</div></div>'; return; }
  const f = l.filter((n) => !S.nxTema || n.tema === S.nxTema).sort((a, b) => String(b.dia).localeCompare(String(a.dia)) || (Number(b.relevancia) - Number(a.relevancia)));
  const [m, ...resto] = f;
  let h = faixaVermelha(l) + pillsNt('data-nx', S.nxTema);
  if (!m) h += '<div class="nt-vazio">' + ic('jornal') + '<div>Nenhuma notícia deste tema nos últimos dias.</div></div>';
  else h += '<div class="nx-topo">' + cardNt(m, true) + '<div class="nx-lado">' + resto.slice(0, 4).map((n) => '<a class="nx-mini" href="' + esc(n.url) + '" target="_blank" rel="noopener" style="--nc:' + (COR_NT[n.tema] || '#7E858E') + '">' + fotoNt(n, 'mini') + '<span>' + ntTopo(n) + '<b>' + esc(n.titulo) + '</b></span></a>').join('') + '</div></div>' +
    (resto.length > 4 ? '<div class="sec-tit">Mais notícias</div><div class="nx-grade">' + resto.slice(4).map((n) => cardNt(n)).join('') + '</div>' : '');
  h += '<p class="pp mut" style="margin:16px 2px 0">Execução fiscal, tributos municipais, reforma tributária, tribunais (STF, STJ, TJRS, TRF4, CNJ), fontes oficiais e jornais municipais, regionais e nacionais, buscados às 6h20 e às 12h50. A seleção e a nota “Para o seu trabalho” são feitas por IA a partir do trecho da matéria: abra a fonte antes de citar.</p>';
  if (location.hash.indexOf('#/noticias') !== 0) return;
  c.innerHTML = h;
  $$('[data-nx]', c).forEach((b) => { b.onclick = () => { S.nxTema = b.dataset.nx; VIEWS.noticias(); }; });
};
// fundo com fotos (Início e Notícias) e listas compactas (Prazos, Prazos antigos, Tarefas, Memorandos)
{
  const COMPACTAS = ['prazos', 'antigos', 'ordens', 'tarefas', 'memorandos', 'cumprimentos', 'emails'];
  const FUNDO_V = { inicio: 'saguao', noticias: 'vista' };
  Object.keys(VIEWS).forEach((k) => {
    const f = VIEWS[k];
    VIEWS[k] = function () {
      const c = $('#conteudo'); if (c) c.classList.toggle('compacta', COMPACTAS.includes(k));
      document.body.dataset.fundo = FUNDO_V[k] || '';
      const r = f.apply(this, arguments);
      if (k === 'inicio' && $('#ntConteudo')) { heroFotos(); secaoNoticias(); }
      return r;
    };
  });
}
document.head.insertAdjacentHTML('beforeend', '<style>' +
  'body::before{content:"";position:fixed;inset:0;z-index:0;pointer-events:none;opacity:0;transition:opacity .4s;background:linear-gradient(color-mix(in srgb,var(--bg) 80%,transparent),color-mix(in srgb,var(--bg) 90%,transparent)),var(--fundo-img,none) center 45%/cover no-repeat}' +
  'body[data-fundo=saguao]{--fundo-img:url(' + FCE_IMG + 'app/fundos/saguao.jpg)}body[data-fundo=vista]{--fundo-img:url(' + FCE_IMG + 'app/fundos/vista.jpg)}body[data-fundo=saguao]::before,body[data-fundo=vista]::before{opacity:1}' +
  '.ini2{display:grid;grid-template-columns:minmax(380px,460px) minmax(0,1fr);gap:20px;align-items:start;margin:18px 0}' +
  '.hero3d{position:relative;border-radius:24px;overflow:hidden;color:#F2F2EE;isolation:isolate;box-shadow:0 1px 0 rgba(255,255,255,.08) inset,0 30px 60px -30px rgba(10,12,16,.75),0 12px 26px -14px rgba(10,12,16,.5)}' +
  '.hero3d .hb{position:absolute;inset:-20px;background-size:cover;background-position:center;filter:blur(3px) saturate(1.1) brightness(.95);transform:scale(1.04);opacity:0;transition:opacity 1.6s ease;z-index:-2}.hero3d .hb.on{opacity:1}' +
  '.hero3d::after{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(180deg,rgba(14,16,20,.42),rgba(18,21,25,.66) 45%,rgba(18,21,25,.86)),radial-gradient(900px 300px at 85% 0,rgba(209,174,108,.22),transparent 70%)}' +
  '.hero3d .hero-in{padding:16px}.hero-cab{display:flex;align-items:baseline;gap:8px;margin:2px 4px 12px}.hero-cab span{font:700 18px var(--serif);color:#F2F2EE}.hero-cab em{font-style:normal;font-size:12.5px;color:#B9BEC6}' +
  '.fases3d{columns:2;column-gap:12px}.fases3d .fase3d{break-inside:avoid;-webkit-column-break-inside:avoid;display:block;margin:0 0 12px}.fases3d.col2{columns:auto;display:flex;gap:12px;align-items:flex-start}.fases3d.col2>.fcol{flex:1 1 0;min-width:0}' +
  '.fase3d{position:relative;border-radius:18px;padding:13px 13px 9px;color:#F2F2EE;cursor:pointer;min-width:0;background:linear-gradient(160deg,rgba(255,255,255,.13),rgba(255,255,255,.04) 42%,rgba(0,0,0,.18)),rgba(34,39,45,.62);border:1px solid rgba(255,255,255,.14);backdrop-filter:blur(14px) saturate(1.2);-webkit-backdrop-filter:blur(14px) saturate(1.2);box-shadow:0 1px 0 rgba(255,255,255,.22) inset,0 -1px 0 rgba(0,0,0,.35) inset,0 18px 36px -18px rgba(0,0,0,.8),0 4px 10px -4px rgba(0,0,0,.5);transition:transform .2s ease,box-shadow .2s ease}' +
  '.fase3d:hover{transform:translateY(-2px)}.fase3d::before{content:"";position:absolute;left:16px;right:16px;top:0;height:3px;border-radius:0 0 4px 4px;background:var(--fc);box-shadow:0 0 18px var(--fc)}' +
  '.fase3d .fh{display:flex;align-items:center;gap:8px}.fase3d .fh i{width:9px;height:9px;border-radius:50%;background:var(--fc);box-shadow:0 0 0 4px color-mix(in srgb,var(--fc) 22%,transparent);flex:none}' +
  '.fase3d .fh span{font-size:11px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;color:#C9CDD3;flex:1;min-width:0;line-height:1.25}.fase3d .fh a{font-size:11.5px;color:#D6D9DE;flex:none}' +
  '.fase3d .fn{margin-top:6px}.fase3d .fn b{font:700 34px/1 var(--serif);text-shadow:0 6px 18px rgba(0,0,0,.45)}' +
  '.fase3d .fd{font-size:12.5px;color:#B9BEC6;margin-top:5px;line-height:1.35}' +
  '.fase3d .fsubs{margin-top:8px;border-top:1px solid rgba(255,255,255,.1);padding-top:4px;display:flex;flex-direction:column;gap:1px}' +
  '.fase3d .fsubs .ln{display:flex;justify-content:space-between;gap:8px;padding:3px 6px;border-radius:8px;font-size:12.5px;color:#E6E7E9;line-height:1.3}.fase3d .fsubs .ln:hover{background:rgba(255,255,255,.08)}.fase3d .fsubs .ln b{color:#fff;font-variant-numeric:tabular-nums}' +
  '.nt-bolha{position:relative;border-radius:24px;overflow:hidden;isolation:isolate;box-shadow:0 18px 40px rgba(0,0,0,.12);min-width:0}' +
  '.nt-bolha::before{content:"";position:absolute;inset:-20px;z-index:-2;background:url(' + FCE_IMG + 'app/fundos/lounge.jpg) center/cover;filter:blur(2px) saturate(1.05);transform:scale(1.04)}' +
  '.nt-bolha::after{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(180deg,color-mix(in srgb,var(--bg) 62%,transparent),color-mix(in srgb,var(--bg) 80%,transparent))}' +
  '.nt-bolha-in{padding:16px;display:grid;grid-template-columns:minmax(0,1fr);gap:12px}#ntConteudo{min-width:0}' +
  '.nt-cab{display:flex;align-items:center;gap:10px}.nt-cab h2{margin:0;flex:1;font-size:17px;display:flex;align-items:center;gap:8px}' +
  '.nx-faixa{display:flex;align-items:stretch;background:#B3121B;color:#fff;border-radius:10px;overflow:hidden;box-shadow:0 6px 18px rgba(179,18,27,.25);margin-top:12px;height:40px;max-width:100%}' +
  '.nx-ult{flex:none;display:flex;align-items:center;padding:0 14px;background:#7E0A10;font-weight:800;font-size:12.5px;letter-spacing:1.2px}.nx-ult::before{content:"";width:8px;height:8px;border-radius:50%;background:#fff;margin-right:8px;animation:nxp 1.4s infinite}@keyframes nxp{50%{opacity:.25}}' +
  '.nx-rolo{flex:1;overflow:hidden;position:relative;-webkit-mask-image:linear-gradient(90deg,transparent,#000 30px,#000 calc(100% - 30px),transparent);mask-image:linear-gradient(90deg,transparent,#000 30px,#000 calc(100% - 30px),transparent)}' +
  '.nx-trilho{display:flex;align-items:center;gap:18px;height:100%;white-space:nowrap;width:max-content;animation:nxr 90s linear infinite;padding-left:20px}.nx-faixa:hover .nx-trilho{animation-play-state:paused}' +
  '.nx-trilho a{color:#fff;font-size:14px;font-weight:500;text-decoration:none}.nx-trilho a:hover{text-decoration:underline}.nx-trilho a b{font-size:11px;letter-spacing:.6px;text-transform:uppercase;opacity:.8;margin-right:4px}.nx-trilho i{opacity:.6;font-style:normal}' +
  '@keyframes nxr{from{transform:translateX(0)}to{transform:translateX(-50%)}}@media (prefers-reduced-motion:reduce){.nx-trilho{animation:none}.nx-rolo{overflow-x:auto}.nx-ult::before{animation:none}}' +
  '.nt-pills{display:flex;flex-wrap:wrap;gap:2px;margin:10px 0 0;padding:4px;border-radius:14px;width:max-content;max-width:100%;background:color-mix(in srgb,var(--surface) 70%,transparent);backdrop-filter:blur(8px);box-shadow:inset 0 1px 3px rgba(0,0,0,.12)}' +
  '.nt-pills button{border:0;background:transparent;color:var(--mut);font:600 13px var(--sans);padding:7px 12px;border-radius:10px;cursor:pointer}.nt-pills button.on{background:var(--surface);color:var(--txt);box-shadow:0 1px 3px rgba(0,0,0,.12)}' +
  '.nt-linhas{display:grid;gap:10px;margin-top:12px}' +
  '.nt-lin{display:grid;grid-template-columns:150px minmax(0,1fr);gap:14px;background:var(--surface);border-radius:14px;overflow:hidden;color:var(--txt);text-decoration:none;box-shadow:0 1px 2px rgba(0,0,0,.05),0 8px 22px rgba(0,0,0,.06);transition:transform .15s,box-shadow .15s}' +
  '.nt-lin:hover{transform:translateY(-1px);box-shadow:0 2px 4px rgba(0,0,0,.06),0 14px 30px rgba(0,0,0,.10)}' +
  '.nx-foto{position:relative;overflow:hidden;background:color-mix(in srgb,var(--nc) 25%,#1F2328);aspect-ratio:16/9}.nx-foto img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .4s}.nx-foto img[data-reserva],.nx-foto.reserva img{filter:saturate(.7) brightness(.85)}' +
  '.nx-selo{position:absolute;left:10px;bottom:10px;background:var(--nc);color:#fff;font-size:11px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;border-radius:6px;padding:3px 8px;display:none}.nx-foto img[data-reserva]~.nx-selo,.nx-foto.reserva .nx-selo{display:block}a:hover .nx-foto img{transform:scale(1.03)}' +
  '.nt-lin .nx-foto{aspect-ratio:auto;height:100%;min-height:96px}.nt-lin .nx-selo{display:none!important}' +
  '.nt-lin-t{padding:11px 14px 12px 0;display:grid;gap:5px;align-content:start;min-width:0}.nt-lin-t>b{font-size:14.5px;line-height:1.33}.nt-lin:hover .nt-lin-t>b{color:var(--gold)}' +
  '.nt-top{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.nt-tema{font-size:10.5px;font-weight:700;letter-spacing:.4px;text-transform:uppercase;color:var(--nc)}.nt-imp{font-size:10.5px;font-weight:700;color:var(--bad);background:var(--bad-soft);border-radius:6px;padding:1px 6px}' +
  '.nt-i{display:block;margin:0;font-size:13px;line-height:1.45;background:color-mix(in srgb,var(--nc) 9%,transparent);border-radius:8px;padding:6px 9px;color:var(--txt)}.nt-r{margin:0;font-size:13.5px;line-height:1.5;color:var(--mut)}' +
  '.nt-todas{display:block;width:max-content;margin:12px auto 0;font-weight:600;font-size:13.5px;color:var(--gold);background:color-mix(in srgb,var(--surface) 80%,transparent);padding:7px 14px;border-radius:99px;text-decoration:none}' +
  '.nt-vazio{background:var(--surface);border-radius:14px;padding:22px;text-align:center;color:var(--mut);margin-top:12px}.nt-vazio svg{width:26px;height:26px;opacity:.5}' +
  '.esq-nt{height:96px;border-radius:14px;margin-top:10px;background:linear-gradient(90deg,var(--surface-2),var(--surface),var(--surface-2));background-size:200% 100%;animation:brilhoNt 1.2s linear infinite}@keyframes brilhoNt{to{background-position:-200% 0}}' +
  '.nx-topo{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:16px;margin-top:14px}.nx-lado{display:grid;gap:10px;align-content:start}' +
  '.nx-card{background:var(--surface);border-radius:16px;overflow:hidden;box-shadow:0 1px 2px rgba(0,0,0,.05),0 8px 22px rgba(0,0,0,.06);display:flex;flex-direction:column}.nx-card .nx-txt{padding:12px 14px 14px;display:grid;gap:7px}.nx-t{font-weight:650;font-size:15px;line-height:1.35;color:var(--txt);text-decoration:none}.nx-card.grande .nx-t{font:700 21px/1.25 var(--serif)}.nx-t:hover{color:var(--gold)}' +
  '.nx-mini{display:grid;grid-template-columns:110px minmax(0,1fr);gap:10px;background:var(--surface);border-radius:12px;overflow:hidden;color:var(--txt);text-decoration:none}.nx-mini .nx-foto{aspect-ratio:4/3;height:100%}.nx-mini>span{display:grid;gap:3px;padding:8px 8px 8px 0}.nx-mini b{font-size:13.5px;line-height:1.3}.nx-mini:hover b{color:var(--gold)}' +
  '.nx-grade{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:14px}' +
  '@media (max-width:1100px){.ini2{grid-template-columns:minmax(0,1fr)}.nx-topo{grid-template-columns:minmax(0,1fr)}}' +
  '@media (max-width:760px){.fases3d{column-gap:8px}.fases3d.col2{gap:8px}.fases3d .fase3d{margin-bottom:8px}.fase3d .fn b{font-size:28px}.nt-lin{grid-template-columns:96px minmax(0,1fr);gap:10px}.nt-lin-t>b{font-size:13.5px}.nt-bolha-in{padding:12px}.hero3d .hero-in{padding:12px}}' +
  '@media (max-width:480px){.fases3d{columns:1}.fases3d.col2{display:block}}' +
  // listas e tabelas compactas
  '.compacta .tab th{padding:7px 10px}.compacta .tab td{padding:4px 10px;line-height:1.25;font-size:13px}.compacta .tab td .pp{margin-top:0;font-size:11.5px}' +
  '.compacta .tab .chip{min-height:20px;height:auto;padding:1px 8px;font-size:11.5px;line-height:1.3}.compacta .tab td.xl{position:relative}.compacta .pr-cel{-webkit-line-clamp:1;min-width:200px}' +
  '.compacta .tab .pr-cp{position:absolute;right:6px;top:3px;margin:0;height:22px;padding:0 8px;font-size:11.5px;opacity:0;transition:opacity .15s}.compacta .tab tr:hover .pr-cp,.compacta .tab .pr-cp:focus{opacity:1}' +
  '.compacta .item{padding:6px 12px;gap:10px;align-items:center}.compacta .item .t{font-size:13.5px;line-height:1.25}.compacta .item .t .par{display:inline}.compacta .item .t .sep-p{display:inline}' +
  '.compacta .item .d{font-size:12.5px;margin-top:1px;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
  '.compacta .item .tags{margin-top:3px;gap:4px}.compacta .item .tags .chip{min-height:19px;padding:1px 8px;font-size:11px;line-height:1.3}' +
  '.compacta .item .dir{gap:3px}.compacta .item .data{font-size:13px}.compacta .item .btn.sm{height:24px;padding:0 9px;font-size:12px}' +
  '.compacta .pr-li{display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden;font-size:12px;margin-top:2px}.compacta .item .pr-cp{height:22px;padding:0 8px;font-size:11.5px;margin-top:3px}' +
  '.compacta .lista .item .dot{margin-top:0}.compacta .item .mid{display:flex;flex-wrap:wrap;align-items:center;column-gap:10px;row-gap:2px}.compacta .item .mid>.t,.compacta .item .mid>.pr-li{flex:1 0 100%}.compacta .item .mid>.d{flex:0 1 auto;max-width:62%;margin:0}.compacta .item .mid>.tags{margin:0;flex:0 1 auto}.compacta .item .dir{flex-direction:row;align-items:center;gap:8px;max-width:none}' +
  '</style>');
// linhas por tribunal e instância (Prazos abertos e Aguardando abertura), com STJ e STF (25/11/2026)
function linhasTrib(l) {
  return [['TJRS1', 'TJRS 1º grau'], ['TJRS2', 'TJRS 2º grau'], ['TRF41', 'TRF4 1º grau'], ['TRF42', 'TRF4 2º grau'], ['TJSC', 'TJSC'], ['STJ', 'STJ'], ['STF', 'STF']]
    .map((x) => '<span class="ln"><span>' + x[1] + '</span><b>' + l.filter((p) => p.tribunal === x[0]).length + '</b></span>').join('');
}
document.head.insertAdjacentHTML('beforeend', '<style>.kpis.k5{align-items:start}.kpis.k5 .kpi .sub{white-space:normal;line-height:1.35}.kpis.k5 .kpi .sub .ln{display:flex;justify-content:space-between;gap:8px}.kpis.k5 .kpi .sub .ln b{color:var(--txt);font-weight:650;font-variant-numeric:tabular-nums}</style>');
// TJSC como tribunal do app (filtros, formulário e etiquetas) – 25/11/2026
TRIB.TJSC = 'TJSC'; TRIB_CURTO.TJSC = 'TJSC';
