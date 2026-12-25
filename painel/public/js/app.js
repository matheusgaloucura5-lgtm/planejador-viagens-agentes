'use strict';
/* Casca do painel: topo, capa da viagem, abas, rotas por #hash, transicoes, busca Ctrl+K, sincronia.
   Duas areas: planejar (clara) e a viagem (escura, com a foto do lugar na capa). */
(function () {
  const { esc, estado } = P;
  const ABAS = ['visao-geral', 'destinos', 'day-use', 'roteiro', 'hospedagem', 'transporte', 'eventos', 'orcamento', 'comprar', 'plano-final', 'agentes'];
  const CURTO = { 'visao-geral': 'Viagem', comprar: 'Reservas', agentes: 'Conversar' };
  const PLANEJAR = ['inicio', 'nova-viagem', 'viagens-salvas', 'destinos', 'day-use'];   // paginas claras, sem capa
  const $ = s => document.querySelector(s);
  const ROTAS = Object.keys(P.paginas);
  let paginaAtual = null;

  // ---------- topo, capa e abas ----------
  const naViagem = id => !!estado.dados && !PLANEJAR.includes(id);
  function desenhaMenu() {
    const d = estado.dados, dentro = naViagem(paginaAtual);
    document.body.dataset.area = dentro ? 'viagem' : paginaAtual === 'inicio' ? 'inicio' : 'planejar';
    aplicaTema();
    const link = (id, txt) => `<a href="#/${id}" ${paginaAtual === id ? 'aria-current="page"' : ''}>${txt}</a>`;
    $('#topo-nav').innerHTML = link('inicio', 'Início') + link('viagens-salvas', 'Viagens <span class="so-g">salvas</span>');
    const abas = $('#abas'), tem = d && ABAS.includes(paginaAtual);
    abas.hidden = !tem;
    if (tem) {
      const nEv = (d.eventos || []).length;
      abas.innerHTML = `<div class="larg"><label class="sr" for="sel-viagem">Viagem aberta</label>
        <select id="sel-viagem">${estado.viagens.map(v => `<option value="${esc(v.slug)}" ${v.slug === estado.slug ? 'selected' : ''}>${esc(v.destino_escolhido || v.nome)}${estado.viagens.some(x => x !== v && (x.destino_escolhido || x.nome) === (v.destino_escolhido || v.nome)) ? ` (${esc(v.slug)})` : ''}</option>`).join('')}</select>
        <nav aria-label="Páginas da viagem">${ABAS.filter(id => P.paginas[id] && !P.naoSeAplica(id, d) && (id !== 'day-use' || d.day_use || P.tipoDe(d) === 'day_use')).map(id => `<a href="#/${id}" ${paginaAtual === id ? 'aria-current="page"' : ''}>${esc(CURTO[id] || P.paginas[id].titulo)}${id === 'eventos' && nEv ? ` <b class="conta">${nEv}</b>` : ''}</a>`).join('')}</nav></div>`;
      abas.querySelector('select').addEventListener('change', e => P.trocarViagem(e.target.value));
      const nav = abas.querySelector('nav'), atual = nav.querySelector('[aria-current]');
      if (atual) nav.scrollLeft += atual.getBoundingClientRect().left - nav.getBoundingClientRect().left - (nav.clientWidth - atual.offsetWidth) / 2;
    }
    P.desenhaAoVivo();
  }
  function desenhaCapa() {
    const capa = $('#capa'), dentro = naViagem(paginaAtual);
    capa.hidden = !dentro;
    if (!dentro) { capa.innerHTML = ''; return; }
    capa.className = paginaAtual === 'visao-geral' ? 'capa' : 'capa faixa';
    capa.innerHTML = P.capaViagem(estado.dados, paginaAtual === 'visao-geral');
  }
  function desenhaTopo(pg) { document.title = `${pg.titulo} · daqui`; }

  // ---------- temas ----------
  // o planejamento e claro; as paginas da viagem comecam escuras e podem ser clareadas
  let temaViagem = 'escuro'; try { if (localStorage.getItem('daqui.tema.viagem') === 'claro') temaViagem = 'claro'; } catch (e) {}
  function aplicaTema() {
    const dentro = naViagem(paginaAtual), t = dentro ? temaViagem : 'claro', antes = document.documentElement.dataset.tema, b = $('#tema-btn');
    b.hidden = !dentro;
    b.innerHTML = `<i class="ti ${temaViagem === 'escuro' ? 'ti-sun' : 'ti-moon'}" aria-hidden="true"></i>`;
    b.title = temaViagem === 'escuro' ? 'Clarear as páginas da viagem' : 'Escurecer as páginas da viagem';
    b.setAttribute('aria-label', b.title);
    if (t === antes) return;
    document.documentElement.dataset.tema = t;
    document.dispatchEvent(new CustomEvent('tema:mudou', { detail: { tema: t } }));  // graficos.js escuta
  }

  // ---------- dados ----------
  async function carregaLista() {
    try { estado.viagens = await P.api('/api/viagens'); estado.erro = null; }
    catch (e) { estado.viagens = []; estado.erro = e.message; }
  }
  async function carregaDados(slug) {
    estado.slug = slug; estado.dados = null; P.cacheMd = {}; P.fotosViagem = null;
    if (!slug) return;
    try { estado.dados = await P.api('/api/viagens/' + encodeURIComponent(slug)); estado.carregadoEm = Date.now(); estado.erro = null; await leFotos(slug); }
    catch (e) { estado.erro = e.status === 404 ? null : e.message; }
  }
  async function leFotos(slug) { const f = await P.fotos(slug); if (slug === estado.slug) P.fotosViagem = { slug, itens: f.itens }; }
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
      estado.dados = novo; estado.carregadoEm = Date.now(); estado.erro = null; P.cacheMd = {}; await leFotos(slug);
    } catch (e) {}
  }
  // formulario e conversa nao podem ser redesenhados enquanto o Matheus digita
  const redesenha = () => ['nova-viagem', 'agentes', 'inicio'].includes(paginaAtual) ? desenhaMenu() : render(true);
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
    return P.cabecalho(pg.titulo) + P.vazio('ti-folder-question', 'Esta viagem ainda não tem dados', 'O coordenador grava o dados.json ao fim de cada etapa. Escolha outra em Viagens salvas.');
  }
  function aguardaEtapa(pg, d) {
    if (P.tipoDe(d) === 'day_use') {
      if (P.rodando(estado.slug)) return P.vazio('ti-hourglass', 'Os agentes estão trabalhando', 'Esta página aparece quando terminarem.');
      return P.vazio('ti-hourglass', 'Falta o plano do day use', 'Esta página aparece depois que você escolher um lugar e o plano ficar pronto.', '<a class="btn primario" href="#/day-use">Ver day use</a>');
    }
    return P.vazio('ti-hourglass', 'Esta etapa ainda não rodou', `A viagem está na etapa "${P.etapaNome(d.tipo, d.etapa)}". Esta página aparece quando a etapa "${P.etapaNome(d.tipo, pg.minEtapa)}" terminar.`);
  }
  /* troca de tela com View Transitions; sem suporte (ou com movimento reduzido), troca direto */
  let cartao = null;   // foto clicada que vira a capa
  P.abrirCartao = b => { cartao = b.querySelector('img, svg.paisagem'); P.abrirViagem(b.dataset.abrir, b.dataset.rota || 'visao-geral'); };
  async function troca(faz, anima) {
    if (!anima || P.reduzMovimento || !document.startViewTransition || document.hidden) { cartao = null; return faz(); }
    const i = cartao && cartao.isConnected ? cartao : null; cartao = null;
    if (i) i.style.viewTransitionName = 'foto';
    document.documentElement.classList.toggle('com-foto', !!i);
    const vt = document.startViewTransition(() => { if (i) i.style.viewTransitionName = ''; faz(); });
    vt.finished.catch(() => {}).then(() => document.documentElement.classList.remove('com-foto'));
    vt.ready.catch(() => {});
    await vt.updateCallbackDone;
  }
  P.limpezas = [];     // o que cada pagina precisa desligar ao sair (rolagem, mapa em relevo)
  let slugAtual = null, vez = 0;

  async function render() {
    const id = location.hash.replace(/^#\//, '').split('?')[0];
    const pg = P.paginas[id];
    if (!pg) { location.hash = '#/inicio'; return; }
    const el = $('#pagina'), minha = ++vez;
    const mudou = id !== paginaAtual || slugAtual !== estado.slug, y = window.scrollY;
    const d = estado.dados, filho = document.createElement('div');
    let completo = false;
    await troca(() => {
      if (minha !== vez) return;
      P.limpezas.splice(0).forEach(f => { try { f(); } catch (e) { console.error(e); } });
      P.limpaCreditos();
      paginaAtual = id; slugAtual = estado.slug;
      let html;
      desenhaMenu(); desenhaTopo(pg); desenhaCapa();
      if (pg.minEtapa == null) { html = pg.render(d); completo = true; }
      else if (!d) html = vazioDe(pg);
      else if (P.naoSeAplica(id, d)) { const n = P.naoSeAplica(id, d); html = P.cabecalho(pg.titulo) + P.vazio('ti-circle-off', n.titulo, n.texto, n.extra); }
      else if (d.etapa < pg.minEtapa && !(pg.libera && pg.libera(d))) html = P.cabecalho(pg.titulo) + aguardaEtapa(pg, d);
      else { html = pg.render(d); completo = true; }
      const progresso = ['inicio', 'nova-viagem', 'viagens-salvas', 'agentes'].includes(id) ? '' : `<div class="larg no-print" id="prog-area">${P.cartaoProgresso(estado.slug)}</div>`;
      filho.innerHTML = progresso + (pg.larga && completo ? html : `<div class="larg miolo">${html}</div>`);
      el.dataset.pagina = id;
      el.replaceChildren(filho);
      $('#creditos').textContent = P.creditos();
      window.scrollTo({ top: mudou ? 0 : y, behavior: 'instant' });
    }, mudou);
    if (minha !== vez) return;
    if (pg.depois && completo) { try { await pg.depois(filho, d); } catch (e) { console.error(e); } }
    if (minha !== vez) return;
    P.sequencia(filho); P.animarNumeros(filho); P.animarNumeros($('#capa'));
    $('#creditos').textContent = P.creditos();
    rolou();
    document.dispatchEvent(new CustomEvent('pagina:renderizada', { detail: { id, dados: d } }));  // graficos.js escuta
  }
  // o topo fica transparente sobre a foto e ganha fundo ao rolar
  const rolou = () => $('#topo').classList.toggle('cheio', window.scrollY > ($('.hero-inicio') ? window.innerHeight * .6 : 40));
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
        estado.dados = novo; P.cacheMd = {}; await leFotos(estado.slug); P.toast('A viagem foi atualizada.');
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
    else P.abrirViagem(r.id, 'visao-geral');
  }

  // ---------- inicio ----------
  async function iniciar() {
    // eventos globais
    $('#tema-btn').addEventListener('click', () => {
      temaViagem = temaViagem === 'escuro' ? 'claro' : 'escuro';
      try { localStorage.setItem('daqui.tema.viagem', temaViagem); } catch (e) {}
      troca(aplicaTema, true);
    });
    window.addEventListener('scroll', rolou, { passive: true });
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
    $('#pagina').addEventListener('click', e => {
      const b = e.target.closest('[data-acao]'); if (!b) return;
      if (b.dataset.acao === 'buscar') P.buscarDeNovo(estado.slug, b);
      if (b.dataset.acao === 'fechar-progresso') P.fecharProgresso(estado.slug);
    });
    $('#ao-vivo-card').addEventListener('click', e => { const b = e.target.closest('[data-viagem]'); if (b) P.abrirViagem(b.dataset.viagem, 'destinos'); });

    // sem resposta do status, trata como execucao real (mais cauteloso)
    try { estado.simulacao = (await P.api('/api/status')).simulacao === true; } catch (e) { estado.simulacao = false; }
    $('#faixa-sim').hidden = !estado.simulacao;
    await carregaLista();
    let slug = null; try { slug = localStorage.getItem('painel.slug'); } catch (e) {}
    if (!estado.viagens.some(v => v.slug === slug)) { const comDados = estado.viagens.find(v => !v.sem_dados); slug = (comDados || estado.viagens[0] || {}).slug || null; }
    await carregaDados(slug);
    P.acompanhar(slug); P.sincronizarFontes();
    if (!location.hash) { try { history.replaceState(null, '', '#/inicio'); } catch (e) { location.hash = '#/inicio'; } }
    await render();
    setInterval(atualizaSync, 1000); setInterval(confere, 15000); atualizaSync();
  }
  iniciar();
})();
