'use strict';
/* Casca do painel: menu, topo, rotas por #hash, temas, transicoes, busca Ctrl+K, sincronia. */
(function () {
  const { esc, estado } = P;
  const SECOES = [
    ['Planejar', ['visao-geral', 'nova-viagem', 'destinos', 'day-use']],
    ['Pesquisa', ['hospedagem', 'transporte', 'roteiro', 'eventos']],
    ['Resultado', ['orcamento', 'plano-final', 'comprar', 'agentes']],
    ['Salvas', ['viagens-salvas']]
  ];
  const $ = s => document.querySelector(s);
  const ROTAS = Object.keys(P.paginas);
  let paginaAtual = null;

  // ---------- menu ----------
  function desenhaMenu() {
    const d = estado.dados, o = d && d.orcamento;
    const nEv = d && d.eventos ? d.eventos.length : 0;
    const pct = o && o.teto ? Math.round(o.base / o.teto * 100) : null;
    $('#menu').innerHTML = `
      <div class="marca">Painel de Viagens</div>
      <nav>${SECOES.map(([sec, ids]) => `<div class="menu-secao rotulo">${sec}</div>${ids.filter(id => !P.naoSeAplica(id, d)).map(id => {
        const pg = P.paginas[id];
        return `<a class="item rotulo ${paginaAtual === id ? 'ativo' : ''}" href="#/${id}" ${paginaAtual === id ? 'aria-current="page"' : ''}><span>${esc(pg.titulo)}</span>${id === 'eventos' ? `<span class="contador ${nEv ? '' : 'zero'}" title="Eventos nas datas">${nEv}</span>` : ''}</a>`;
      }).join('')}`).join('')}</nav>
      <div class="menu-rodape">
        <div class="mini-card"><h4><span>Orçamento usado</span></h4>
          <span class="display-m">${pct != null ? pct + '%' : '-'}</span>
          ${pct != null ? `<div class="barra"><span class="${pct > 100 ? 'estouro' : ''}" style="width:${Math.min(100, pct)}%"></span></div>` : ''}
          <div class="mudo mono" style="margin-top:6px">${pct != null ? `${P.brl(o.base)} de ${P.brl(o.teto)}` : o && o.teto ? 'Sem total ainda' : o ? 'sem teto definido' : d && d.briefing && d.briefing.orcamento ? 'Sem orçamento ainda' : 'sem teto definido'}</div></div>
        <div class="mini-card" id="ao-vivo-card"></div>
      </div>`;
    P.desenhaAoVivo();
    desenhaFaixa();
    // tela estreita: o menu e uma faixa horizontal, entao deixa o item atual visivel
    const faixa = $('#menu nav'), atual = faixa.querySelector('.ativo');
    if (atual) faixa.scrollLeft += atual.getBoundingClientRect().left - faixa.getBoundingClientRect().left - (faixa.clientWidth - atual.offsetWidth) / 2;
  }

  // ---------- faixa rolante com os dados da viagem ativa ----------
  let faixaAtual = '';
  function desenhaFaixa() {
    const el = $('#faixa-viagem'), d = estado.dados;
    const partes = [];
    if (d) {
      const b = d.briefing || {}, o = d.orcamento, dest = P.destinoEscolhido(d);
      const dm = iso => String(iso).slice(8, 10) + '.' + String(iso).slice(5, 7);
      const du = P.tipoDe(d) === 'day_use' ? P.dayUseEscolhidos(d)[0] : null;
      const custo = o && o.base != null ? o.base : du ? du.custo_total : dest ? dest.custo : null;
      partes.push(d.destino_escolhido || d.nome || d.slug);
      if (P.tipoDe(d) !== 'viagem') partes.push(P.NOMES_TIPO[d.tipo] || d.tipo);
      if (b.datas && b.datas[0]) partes.push(b.datas[1] && b.datas[1] !== b.datas[0] ? `${dm(b.datas[0])}—${dm(b.datas[1])}` : dm(b.datas[0]));
      if (b.perfil) partes.push(b.perfil); else if (b.pessoas) partes.push(`${b.pessoas} pessoa(s)`);
      if (custo != null) partes.push(P.brl(custo));
    }
    el.hidden = !partes.length;
    if (!partes.length) { faixaAtual = ''; el.textContent = ''; return; }
    const texto = partes.join(' — '), largura = el.clientWidth, chave = texto + '|' + largura;
    if (chave === faixaAtual) return;   // redesenhar reiniciaria a rolagem
    faixaAtual = chave;
    el.setAttribute('aria-label', partes.join(', '));
    el.innerHTML = `<div class="faixa-trilho" aria-hidden="true"><span>${esc(texto)} —</span></div>`;
    if (P.reduzMovimento) return;       // parada: o texto aparece uma vez
    // duas metades iguais, cada uma mais larga que a faixa, para a volta nao ter buraco
    const trilho = el.firstChild, n = Math.ceil(largura / Math.max(1, trilho.firstChild.offsetWidth)) || 1;
    const metade = `<span>${esc(Array(n).fill(texto + ' —').join(' '))}</span>`;
    trilho.innerHTML = metade + metade;
  }

  function desenhaTopo(pg) {
    const nome = estado.dados ? (estado.dados.nome || estado.slug) : null;
    $('#migalhas').innerHTML = `<a href="#/viagens-salvas" style="color:inherit">Viagens</a><i class="ti ti-chevron-right pequeno"></i>${nome ? `<span>${esc(nome)}</span><i class="ti ti-chevron-right pequeno"></i>` : ''}<b>${esc(pg.titulo)}</b>`;
    document.title = `${pg.titulo} · Painel de Viagens`;
  }

  // ---------- temas ----------
  function aplicaTema(t) {
    document.documentElement.dataset.tema = t;
    try { localStorage.setItem('painel.tema', t); } catch (e) {}
    $('#tema-btn').innerHTML = `<i class="ti ${t === 'escuro' ? 'ti-sun' : 'ti-moon'}"></i>`;
    $('#tema-btn').title = t === 'escuro' ? 'Mudar para o tema claro' : 'Mudar para o tema escuro';
    document.dispatchEvent(new CustomEvent('tema:mudou', { detail: { tema: t } }));  // dev-graficos escuta
  }

  // ---------- dados ----------
  async function carregaLista() {
    try { estado.viagens = await P.api('/api/viagens'); estado.erro = null; }
    catch (e) { estado.viagens = []; estado.erro = e.message; }
  }
  async function carregaDados(slug) {
    estado.slug = slug; estado.dados = null; P.cacheMd = {};
    if (!slug) return;
    try { estado.dados = await P.api('/api/viagens/' + encodeURIComponent(slug)); estado.carregadoEm = Date.now(); estado.erro = null; }
    catch (e) { estado.erro = e.message; }
  }
  P.trocarViagem = async slug => {
    try { localStorage.setItem('painel.slug', slug); } catch (e) {}
    await carregaDados(slug); P.acompanhar(slug); await render(true);
  };

  // abre uma viagem (talvez recem-criada) direto numa pagina
  P.abrirViagem = async (slug, rota) => {
    try { localStorage.setItem('painel.slug', slug); } catch (e) {}
    await atualizaLista();
    await carregaDados(slug); P.acompanhar(slug);
    if (rota === 'destinos' && P.tipoDe(estado.dados) === 'day_use') rota = 'day-use';
    if (location.hash === '#/' + rota) await render(true); else location.hash = '#/' + rota;
  };

  // releituras sem apagar o que ja esta na tela se o servidor falhar
  async function atualizaLista() {
    try { estado.viagens = await P.api('/api/viagens'); } catch (e) {}
    P.sincronizarFontes();
  }
  async function releDados(slug) {
    try {
      const novo = await P.api('/api/viagens/' + encodeURIComponent(slug));
      if (slug !== estado.slug) return;
      estado.dados = novo; estado.carregadoEm = Date.now(); estado.erro = null; P.cacheMd = {};
    } catch (e) {}
  }
  // formulario e conversa nao podem ser redesenhados enquanto o Matheus digita
  const redesenha = () => ['nova-viagem', 'agentes'].includes(paginaAtual) ? desenhaMenu() : render(true);
  P.aoComecar = slug => { if (slug === estado.slug && ['destinos', 'day-use'].includes(paginaAtual)) render(true); };
  P.aoTerminar = async slug => {
    await atualizaLista();
    if (slug !== estado.slug) return desenhaMenu();
    await releDados(slug);
    await redesenha();
  };

  // ---------- paginas ----------
  function vazioDe(pg) {
    if (estado.erro && !estado.dados) return P.cabecalho(pg.titulo) + P.vazio('ti-plug-off', 'Sem conexão com os dados', estado.erro, '<button class="btn primario" onclick="location.reload()">Tentar de novo</button>');
    if (!estado.viagens.length) return P.cabecalho(pg.titulo) + P.vazio('ti-suitcase', 'Nenhuma viagem ainda', 'Comece uma viagem nova e os agentes montam o planejamento.', '<a class="btn primario" href="#/nova-viagem">Nova viagem</a>');
    return P.cabecalho(pg.titulo) + P.vazio('ti-folder-question', 'Esta viagem ainda não tem dados', 'O coordenador grava o dados.json ao fim de cada etapa. Escolha outra viagem no seletor.');
  }
  function aguardaEtapa(pg, d) {
    if (P.tipoDe(d) === 'day_use') {
      if (P.rodando(estado.slug)) return P.vazio('ti-hourglass', 'Os agentes estão trabalhando', 'Esta página aparece quando terminarem.');
      return P.vazio('ti-hourglass', 'Falta o plano do day use', 'Esta página aparece depois que você escolher um lugar e o plano ficar pronto.', '<a class="btn primario" href="#/day-use">Ver day use</a>');
    }
    return P.vazio('ti-hourglass', 'Esta etapa ainda não rodou', `A viagem está na etapa "${P.etapaNome(d.tipo, d.etapa)}". Esta página aparece quando a etapa "${P.etapaNome(d.tipo, pg.minEtapa)}" terminar.`);
  }
  function seletor() {
    if (!estado.viagens.length) return '';
    return `<div class="seletor no-print" style="margin-bottom:18px"><label for="sel-viagem"><i class="ti ti-suitcase"></i> Viagem ativa</label><select id="sel-viagem">${estado.viagens.map(v => `<option value="${esc(v.slug)}" ${v.slug === estado.slug ? 'selected' : ''}>${esc(v.destino_escolhido || v.nome)} (${esc(v.slug)})</option>`).join('')}</select></div>`;
  }

  async function render(forca) {
    const id = location.hash.replace(/^#\//, '').split('?')[0];
    const pg = P.paginas[id];
    if (!pg) { location.hash = '#/visao-geral'; return; }
    const el = $('#pagina');
    const mudou = id !== paginaAtual || forca;
    paginaAtual = id;
    desenhaMenu(); desenhaTopo(pg);
    const d = estado.dados, filho = document.createElement('div');
    let html, completo = false;
    if (pg.minEtapa == null) { html = pg.render(d); completo = true; }
    else if (!d) html = vazioDe(pg);
    else if (P.naoSeAplica(id, d)) { const n = P.naoSeAplica(id, d); html = P.cabecalho(pg.titulo) + P.vazio('ti-circle-off', n.titulo, n.texto, n.extra); }
    else if (d.etapa < pg.minEtapa && !(pg.libera && pg.libera(d))) html = P.cabecalho(pg.titulo) + aguardaEtapa(pg, d);
    else { html = pg.render(d); completo = true; }
    filho.innerHTML = (id === 'nova-viagem' ? '' : id === 'agentes' ? seletor() : `${seletor()}<div id="prog-area" class="no-print">${P.cartaoProgresso(estado.slug)}</div>`) + html;
    el.dataset.pagina = id;
    el.replaceChildren(filho);
    const sel = filho.querySelector('#sel-viagem'); if (sel) sel.addEventListener('change', () => P.trocarViagem(sel.value));
    if (pg.depois && completo) { try { await pg.depois(filho, d); } catch (e) { console.error(e); } }
    P.sequencia(filho); P.animarNumeros(filho);
    // troca de pagina: corte rapido e deslize curto (CSS)
    if (mudou) { el.classList.remove('entrando'); void el.offsetWidth; el.classList.add('entrando'); }
    window.scrollTo(0, 0);
    document.dispatchEvent(new CustomEvent('pagina:renderizada', { detail: { id, dados: d } }));  // dev-graficos escuta
  }
  P.render = render;

  // ---------- sincronia ----------
  function atualizaSync() {
    P.tiqueProgresso();
    const s = $('#sync'), t = $('#sync-texto');
    if (!estado.carregadoEm) { s.classList.add('off'); t.textContent = estado.erro ? 'Sem conexão' : 'Sem dados'; return; }
    s.classList.remove('off');
    const seg = Math.round((Date.now() - estado.carregadoEm) / 1000);
    t.textContent = `Sincronizado há ${seg < 60 ? seg + 's' : Math.floor(seg / 60) + ' min'}`;
  }
  async function confere() {
    if (document.hidden) return;
    await atualizaLista(); P.desenhaAoVivo();
    if (!estado.slug) return;
    try {
      const novo = await P.api('/api/viagens/' + encodeURIComponent(estado.slug));
      estado.carregadoEm = Date.now(); estado.erro = null;
      if (estado.dados && novo.atualizado_em !== estado.dados.atualizado_em) {
        estado.dados = novo; P.cacheMd = {}; P.toast('A viagem foi atualizada.');
        redesenha();
      }
    } catch (e) { estado.erro = e.message; estado.carregadoEm = null; }
  }

  // ---------- busca Ctrl+K ----------
  let resultados = [], ativo = 0;
  function itensBusca(q) {
    const sem = t => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    q = sem(q.trim());
    const pgs = ROTAS.filter(id => !P.naoSeAplica(id, estado.dados)).map(id => ({ tipo: 'pagina', id, rot: P.paginas[id].titulo, sub: P.paginas[id].secao, icone: P.paginas[id].icone }));
    const vs = estado.viagens.map(v => ({ tipo: 'viagem', id: v.slug, rot: v.destino_escolhido || v.nome, sub: 'Viagem · ' + v.slug, icone: 'ti-suitcase' }));
    return [...pgs, ...vs].filter(i => !q || sem(i.rot + ' ' + i.sub).includes(q));
  }
  function desenhaBusca() {
    const q = $('#busca-input').value;
    resultados = itensBusca(q); ativo = Math.min(ativo, Math.max(0, resultados.length - 1));
    $('#busca-resultados').innerHTML = resultados.length ? resultados.map((r, i) => `<div class="resultado ${i === ativo ? 'ativo' : ''}" data-i="${i}" role="option"><i class="ti ${r.icone}"></i><div style="flex:1"><div>${esc(r.rot)}</div><div class="mudo pequeno">${esc(r.sub)}</div></div>${i === ativo ? '<span class="tecla">Enter</span>' : ''}</div>`).join('') : '<p class="mudo" style="padding:18px">Nada encontrado. Tente outra palavra.</p>';
  }
  // setas: a lista acompanha o item selecionado
  const mostraAtivo = () => { const el = $('#busca-resultados .resultado.ativo'); if (el) el.scrollIntoView({ block: 'nearest' }); };
  function abreBusca() { P.modal('busca-modal', true); $('#busca-input').value = ''; ativo = 0; desenhaBusca(); $('#busca-input').focus(); }
  function vaiPara(r) {
    P.modal('busca-modal', false);
    if (r.tipo === 'pagina') location.hash = '#/' + r.id;
    else { P.trocarViagem(r.id); if (paginaAtual === 'viagens-salvas') location.hash = '#/visao-geral'; }
  }

  // ---------- inicio ----------
  async function iniciar() {
    // eventos globais
    $('#tema-btn').addEventListener('click', () => aplicaTema(document.documentElement.dataset.tema === 'escuro' ? 'claro' : 'escuro'));
    aplicaTema(document.documentElement.dataset.tema || 'claro');
    $('#busca-abrir').addEventListener('click', abreBusca);
    $('#busca-input').addEventListener('input', () => { ativo = 0; desenhaBusca(); });
    $('#busca-resultados').addEventListener('click', e => { const r = e.target.closest('[data-i]'); if (r) vaiPara(resultados[+r.dataset.i]); });
    document.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); abreBusca(); return; }
      const aberta = document.body.dataset.modal;
      if (!aberta) return;
      if (e.key === 'Escape') P.modal(aberta, false);
      // Tab fica dentro do modal aberto
      if (e.key === 'Tab') {
        const m = document.getElementById(aberta), f = [...m.querySelectorAll('button, a[href], input, select, textarea')].filter(x => !x.disabled && x.offsetParent);
        if (f.length) { e.preventDefault(); const i = f.indexOf(document.activeElement); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); }
      }
      if (aberta === 'busca-modal') {
        if (e.key === 'ArrowDown') { e.preventDefault(); ativo = Math.min(ativo + 1, resultados.length - 1); desenhaBusca(); mostraAtivo(); }
        if (e.key === 'ArrowUp') { e.preventDefault(); ativo = Math.max(ativo - 1, 0); desenhaBusca(); mostraAtivo(); }
        if (e.key === 'Enter' && resultados[ativo]) { e.preventDefault(); vaiPara(resultados[ativo]); }
      }
    });
    ['busca-modal', 'det-modal'].forEach(id => document.getElementById(id).addEventListener('click', e => { if (e.target.id === id || e.target.closest('[data-fechar]')) P.modal(id, false); }));
    window.addEventListener('hashchange', () => { if (document.body.dataset.modal) P.modal(document.body.dataset.modal, false); render(); });
    window.addEventListener('resize', desenhaFaixa);
    if (document.fonts) document.fonts.ready.then(() => { faixaAtual = ''; desenhaFaixa(); });
    $('#pagina').addEventListener('click', e => {
      const b = e.target.closest('[data-acao]'); if (!b) return;
      if (b.dataset.acao === 'buscar') P.buscarDeNovo(estado.slug, b);
      if (b.dataset.acao === 'fechar-progresso') P.fecharProgresso(estado.slug);
    });
    $('#menu').addEventListener('click', e => { const b = e.target.closest('[data-viagem]'); if (b) P.abrirViagem(b.dataset.viagem, 'destinos'); });

    // sem resposta do status, trata como execucao real (mais cauteloso)
    try { estado.simulacao = (await P.api('/api/status')).simulacao === true; } catch (e) { estado.simulacao = false; }
    $('#faixa-sim').hidden = !estado.simulacao;
    await carregaLista();
    let slug = null; try { slug = localStorage.getItem('painel.slug'); } catch (e) {}
    if (!estado.viagens.some(v => v.slug === slug)) { const comDados = estado.viagens.find(v => !v.sem_dados); slug = (comDados || estado.viagens[0] || {}).slug || null; }
    await carregaDados(slug);
    P.acompanhar(slug); P.sincronizarFontes();
    if (!location.hash) location.hash = '#/visao-geral';
    await render();
    setInterval(atualizaSync, 1000); setInterval(confere, 15000); atualizaSync();
  }
  iniciar();
})();
