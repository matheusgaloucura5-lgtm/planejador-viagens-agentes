'use strict';
/* Utilidades compartilhadas. Tudo fica no objeto global P. */
const P = window.P = {
  estado: { viagens: [], slug: null, dados: null, erro: null, carregadoEm: null },
  paginas: {},          // id -> { titulo, icone, secao, minEtapa, render(d) }
  reduzMovimento: window.matchMedia('(prefers-reduced-motion: reduce)').matches
};

P.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// aceita so links http(s)
P.url = u => /^https?:\/\//i.test(String(u || '')) ? P.esc(u) : '';
P.link = (u, texto) => P.url(u) ? `<a href="${P.url(u)}" target="_blank" rel="noopener noreferrer">${P.esc(texto || 'Abrir')} <i class="ti ti-external-link"></i></a>` : '';

const brl0 = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const brl2 = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2 });
P.brl = n => n == null || isNaN(n) ? '-' : (Number.isInteger(+n) ? brl0 : brl2).format(n);
// folga/estouro: negativo com sinal de menos visivel; sem dado vira '-'
P.sinal = n => n == null || isNaN(n) ? '-' : (n < 0 ? '−' : '+') + P.brl(Math.abs(n));
P.folga = n => n == null || isNaN(n) ? '-' : (n < 0 ? '−' : '') + P.brl(Math.abs(n));
P.faixa = (a, b) => a == null && b == null ? '-' : (a === b || b == null ? P.brl(a) : a == null ? P.brl(b) : `${P.brl(a)} a ${P.brl(b)}`);
P.horas = min => { if (min == null) return '-'; const h = Math.floor(min / 60), m = Math.round(min % 60); return h ? (m ? `${h}h${String(m).padStart(2, '0')}` : `${h}h`) : `${m} min`; };
P.data = (iso, opc) => { if (!iso) return '-'; const d = new Date(String(iso).slice(0, 10) + 'T12:00:00'); return d.toLocaleDateString('pt-BR', opc || { day: '2-digit', month: 'short' }).replace('.', ''); };
P.diaSemana = iso => new Date(String(iso).slice(0, 10) + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long' });
P.hora = d => (d || new Date()).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

P.NOMES_ESTILO = { natureza: 'Natureza', praia: 'Praia', historica: 'Cidade histórica', gastronomia: 'Gastronomia', aventura: 'Aventura', romantico: 'Romântico', noturna: 'Vida noturna', descanso: 'Descanso' };
P.NOMES_PRIORIDADE = { preco: 'Preço', distancia: 'Distância', estilo: 'Estilo', clima: 'Clima' };
P.NOMES_STATUS = { confirmado: 'Confirmado', estimativa: 'Estimativa', antigo: 'Preço antigo' };
P.PERIODOS = { manha: 'Manhã', tarde: 'Tarde', noite: 'Noite' };

P.statusPreco = s => s ? `<span class="pilula ${s === 'confirmado' ? 'ok' : s === 'antigo' ? 'antigo' : 'aviso'}">${P.esc(P.NOMES_STATUS[s] || s)}</span>` : '';
P.variacao = (txt, tipo) => `<span class="variacao ${tipo || ''}">${P.esc(txt)}</span>`;

P.vazio = (icone, titulo, texto, extra) => `<div class="card vazio entra"><i class="ti ${icone}" aria-hidden="true"></i><h2>${P.esc(titulo)}</h2><p>${P.esc(texto)}</p>${extra || ''}</div>`;
P.placeholder = (id, texto, altura) => `<div id="${id}" class="placeholder" style="${altura ? 'min-height:' + altura + 'px' : ''}" data-grafico="${id}"><span>${P.esc(texto)}</span></div>`;
P.cabecalho = (titulo, sub, extra) => `<div class="cab entra"><div><h1 class="display-l">${P.esc(titulo)}</h1>${sub ? `<p>${P.esc(sub)}</p>` : ''}</div>${extra || ''}</div>`;

P.toast = msg => {
  const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('mostra');
  clearTimeout(P._t); P._t = setTimeout(() => t.classList.remove('mostra'), 3200);
};

// pega JSON da API; lanca Error com mensagem amigavel
P.api = async (caminho, opc) => {
  let r;
  try { r = await fetch(caminho, opc); } catch (e) { throw new Error('Não consegui falar com o servidor. Ele está aberto?'); }
  const tipo = r.headers.get('content-type') || '';
  const corpo = tipo.includes('json') ? await r.json() : await r.text();
  if (!r.ok) throw Object.assign(new Error((corpo && corpo.erro) || 'Erro ' + r.status), { status: r.status, codigo: corpo && corpo.codigo });
  return corpo;
};

P.post = (caminho, corpo) => P.api(caminho, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });

// fora da simulacao, todo botao que chama o Claude avisa que gasta o limite
P.rotuloAcao = texto => P.estado.simulacao ? texto : texto + ' (usa o limite do Claude)';

// markdown seguro: HTML cru vira texto; links so http(s)
P.markdown = texto => {
  if (!window.marked) return `<pre style="white-space:pre-wrap">${P.esc(texto)}</pre>`;
  const r = new window.marked.Renderer();
  r.html = h => P.esc(typeof h === 'string' ? h : (h && (h.raw || h.text)) || '');
  const bruto = window.marked.parse(String(texto), { renderer: r, gfm: true, breaks: false });
  const caixa = document.createElement('div'); caixa.innerHTML = bruto;
  caixa.querySelectorAll('a').forEach(a => {
    if (/^https?:\/\//i.test(a.getAttribute('href') || '')) { a.target = '_blank'; a.rel = 'noopener noreferrer'; } else a.removeAttribute('href');
  });
  caixa.querySelectorAll('img,script,iframe,object,embed').forEach(n => n.remove());
  caixa.querySelectorAll('*').forEach(n => [...n.attributes].forEach(at => { if (/^on/i.test(at.name)) n.removeAttribute(at.name); }));
  return caixa.innerHTML;
};

P.cacheMd = {};
P.arquivoMd = async (slug, nome) => {
  const k = slug + '/' + nome;
  if (!P.cacheMd[k]) P.cacheMd[k] = await P.api(`/api/viagens/${encodeURIComponent(slug)}/arquivo/${encodeURIComponent(nome)}`);
  return P.cacheMd[k];
};

// numeros grandes "contam" ate o valor final
P.animarNumeros = raiz => {
  (raiz || document).querySelectorAll('[data-conta]').forEach(el => {
    const alvo = parseFloat(el.dataset.conta), fmt = el.dataset.fmt || 'int', dec = +(el.dataset.dec || 0);
    const mostra = v => el.textContent = fmt === 'brl' ? P.brl(Math.round(v)) : fmt === 'folga' ? P.folga(Math.round(v)) : fmt === 'pct' ? Math.round(v) + '%' : fmt === 'horas' ? P.horas(Math.round(v)) : v.toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec });
    if (isNaN(alvo)) return;
    if (P.reduzMovimento) return mostra(alvo);
    const ini = performance.now(), dur = 600; mostra(0);
    const passo = t => { const p = Math.min(1, (t - ini) / dur), e = 1 - Math.pow(1 - p, 3); mostra(alvo * e); if (p < 1) requestAnimationFrame(passo); };
    requestAnimationFrame(passo);
  });
};
P.conta = (valor, fmt, dec) => `<span data-conta="${valor == null ? '' : P.esc(valor)}" data-fmt="${fmt || 'int'}" ${dec ? `data-dec="${dec}"` : ''}>${valor == null ? '-' : ''}</span>`;

// bloco de destaque da folga (um por tela). Sem dado, o bloco fica neutro.
P.blocoFolga = (folga, sub) => {
  const situacao = folga == null ? 'sem dado ainda' : folga < 0 ? 'estouro: acima do teto' : folga === 0 ? 'exatamente no teto' : 'abaixo do teto';
  return `<div class="kpi ${folga == null ? '' : 'kpi--destaque'} entra" id="kpi-folga"><span class="rotulo">Folga</span><span class="kpi-num">${P.conta(folga, 'folga')}</span><span class="mono">${P.esc(sub ? situacao + ' · ' + sub : situacao)}</span></div>`;
};

// cards entram em sequencia (40 ms)
// o que esta abaixo da tela so entra quando aparece; sem suporte, tudo ja nasce visivel
const olho = !P.reduzMovimento && 'IntersectionObserver' in window ? new IntersectionObserver(l => {
  l.filter(e => e.isIntersecting).forEach((e, n) => { e.target.style.setProperty('--i', n); e.target.classList.remove('espera'); olho.unobserve(e.target); });
}, { rootMargin: '0px 0px -40px' }) : null;
P.sequencia = raiz => {
  let i = 0;
  raiz.querySelectorAll('.entra').forEach(el => {
    if (!olho || el.getBoundingClientRect().top < window.innerHeight) el.style.setProperty('--i', olho ? Math.min(i++, 8) : 0);
    else { el.classList.add('espera'); olho.observe(el); }
  });
};
P.icone = n => `<i class="ti ti-${n}" aria-hidden="true"></i>`;
P.nota = n => n == null || isNaN(n) ? '-' : Number(n).toFixed(1).replace('.', ',');
P.isoLocal = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
P.dias = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5);
// quanto falta: { n, texto } | null sem datas
P.contagem = datas => {
  if (!datas || !datas[0]) return null;
  const h = P.isoLocal(new Date()), fim = datas[1] || datas[0], n = P.dias(h, datas[0]);
  const total = P.dias(datas[0], fim) + 1;
  return n > 0 ? { n, texto: n === 1 ? 'dia para sair' : 'dias para sair' } : h > fim ? { n: null, texto: 'Essa viagem já foi' } : total === 1 ? { n: null, texto: 'É hoje', agora: true } : { n: 1 - n + 'º', texto: `dia de ${total}`, agora: true };
};
P.periodo = datas => !datas || !datas[0] ? 'Datas a definir' : datas[1] && datas[1] !== datas[0] ? `${P.data(datas[0])} a ${P.data(datas[1])}` : P.data(datas[0]);

// o foco entra no modal ao abrir e volta para onde estava ao fechar
let focoAntes = null;
P.modal = (id, abrir) => {
  const m = document.getElementById(id), estava = m.classList.contains('aberto');
  if (abrir && !document.body.dataset.modal) focoAntes = document.activeElement;
  m.classList.toggle('aberto', abrir);
  if (abrir) {
    document.body.dataset.modal = id;
    const alvo = m.querySelector('[data-fechar]'); if (alvo) alvo.focus();
  } else if (estava) {
    delete document.body.dataset.modal;
    if (focoAntes && focoAntes.isConnected) focoAntes.focus();
    focoAntes = null;
  }
};

// ---------- tipo de viagem: viagem (padrao), bate_volta e day_use (DADOS.md) ----------
P.tipoDe = d => (d && d.tipo) || 'viagem';
P.NOMES_TIPO = { viagem: 'Viagem', bate_volta: 'Bate-volta', day_use: 'Day use' };
P.etapaNome = (tipo, etapa) => (['Briefing', tipo === 'day_use' ? 'Ranking' : 'Destinos', 'Pesquisa', 'Análise', 'Plano final'][etapa]) || '';
P.dayUseOpcoes = d => ((d && d.day_use && d.day_use.opcoes) || []).slice().sort((a, b) => (a.pos || 99) - (b.pos || 99));
P.dayUseEscolhidos = d => P.dayUseOpcoes(d).filter(o => o.escolhido);
// hospedagem e locomocao zeradas nao existem em bate-volta e day use
P.categorias = (d, cats) => Object.keys(cats || {}).filter(k => !(P.tipoDe(d) !== 'viagem' && !cats[k]));
// pagina que nao vale para este tipo de viagem: some do menu e mostra o motivo
P.naoSeAplica = (id, d) => {
  const tipo = P.tipoDe(d);
  const ir = '<a class="btn primario" href="#/day-use">Ver day use</a>';
  if (tipo === 'bate_volta' && id === 'hospedagem') return { titulo: 'Bate-volta não tem hospedagem', texto: 'Vocês voltam no mesmo dia.' };
  if (tipo !== 'day_use') return id === 'day-use' && d && !d.day_use ? { titulo: 'Esta viagem não tem day use', texto: 'Nenhum day use foi pesquisado para ela.' } : null;
  if (id === 'destinos') return { titulo: 'Esta viagem é um day use', texto: 'Os lugares estão na página Day use.', extra: ir };
  if (id === 'hospedagem') return { titulo: 'Day use não tem hospedagem', texto: 'Vocês voltam no mesmo dia.', extra: ir };
  if (id === 'roteiro' && !(d.roteiro || []).length) return { titulo: 'Day use não tem roteiro', texto: 'É um lugar só, por um dia. Os horários estão na página Day use.', extra: ir };
  if (id === 'eventos' && !(d.eventos || []).length) return { titulo: 'Day use não busca eventos', texto: 'Só o lugar escolhido entra no plano.', extra: ir };
  return null;
};

P.viagemAtual = () => P.estado.dados;
P.destinoEscolhido = d => (d.destinos || []).find(x => x.escolhido) || null;
