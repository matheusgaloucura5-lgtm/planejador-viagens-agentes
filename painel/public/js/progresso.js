'use strict';
/* Progresso ao vivo dos agentes (SSE). Uma conexao por viagem rodando; fecha quando termina ou a aba some.
   Nomes, mensagens e horas vem do servidor/agentes: tudo passa por P.esc. */
(function () {
  const { esc, estado } = P;
  const exec = {};     // slug -> ultima execucao conhecida nesta aba
  const fontes = {};   // slug -> EventSource

  const TITULOS = {
    destinos: ['Buscando destinos', 'Destinos prontos', 'A busca de destinos falhou'],
    planejamento: ['Pesquisando e montando o plano', 'Plano final pronto', 'O planejamento falhou']
  };
  const STATUS = { pendente: 'na fila', rodando: 'rodando', ok: 'concluído', erro: 'erro' };
  const TITULOS_DAY_USE = {
    destinos: ['Buscando day use', 'Ranking pronto', 'A busca de day use falhou'],
    planejamento: ['Montando o plano do day use', 'Plano final pronto', 'O planejamento falhou']
  };
  const titulos = (ex, d) => { const t = P.tipoDe(d) === 'day_use' ? TITULOS_DAY_USE : TITULOS; return t[ex.execucao] || t.planejamento; };

  const listaDiz = slug => estado.viagens.some(v => v.slug === slug && v.rodando);
  P.rodando = slug => exec[slug] ? exec[slug].status === 'rodando' : listaDiz(slug);
  const rodandoTodas = () => [...new Set([...Object.keys(exec), ...estado.viagens.map(v => v.slug)])].filter(P.rodando);

  function fecha(slug) { if (fontes[slug]) { fontes[slug].close(); delete fontes[slug]; } }

  // atualiza so o que mostra progresso, sem redesenhar a pagina
  function mudou(slug) {
    const area = document.getElementById('prog-area');
    if (area && slug === estado.slug) area.innerHTML = P.cartaoProgresso(slug);
    P.desenhaAoVivo();
  }

  function terminou(slug, dados) {
    const acompanhava = !!exec[slug] && exec[slug].status === 'rodando' || listaDiz(slug);
    fecha(slug);
    if (dados.status === 'erro') exec[slug] = dados;
    else if (dados.status === 'ok' && acompanhava) exec[slug] = dados;
    else delete exec[slug];   // nada novo: execucao antiga ou painel reiniciado
    if (acompanhava) {
      estado.viagens.forEach(v => { if (v.slug === slug) v.rodando = false; });
      const ex = exec[slug];
      P.toast(ex ? titulos(ex, slug === estado.slug ? estado.dados : estado.viagens.find(v => v.slug === slug))[ex.status === 'ok' ? 1 : 2] + '.' : 'A execução não está mais ativa.');
      P.aoTerminar(slug);
    }
    mudou(slug);
  }

  P.acompanhar = slug => {
    if (!slug || fontes[slug] || document.hidden || !window.EventSource) return;
    const es = fontes[slug] = new EventSource(`/api/viagens/${encodeURIComponent(slug)}/progresso`);
    const ouve = (nome, fn) => es.addEventListener(nome, e => {
      if (fontes[slug] !== es) return;
      let d; try { d = JSON.parse(e.data); } catch (x) { return; }
      fn(d);
    });
    const comeca = d => {
      const antes = P.rodando(slug);
      exec[slug] = d; mudou(slug);
      if (!antes) P.aoComecar(slug);
    };
    ouve('estado', d => d.status === 'rodando' ? comeca(d) : terminou(slug, d));
    ouve('inicio', comeca);
    ouve('fim', d => terminou(slug, d));
    ouve('agente', d => {
      const ex = exec[slug]; if (!ex) return;
      let a = ex.agentes.find(x => x.nome === d.nome);
      if (!a) ex.agentes.push(a = { nome: d.nome });
      a.status = d.status;
      if (d.status === 'rodando') a.inicio = a.inicio || d.hora; else a.fim = d.hora;
      mudou(slug);
    });
    es.onerror = () => { if (es.readyState === EventSource.CLOSED) fecha(slug); };
  };

  // chamado logo depois de um POST aceito (202)
  P.iniciada = (slug, tipo) => {
    fecha(slug);
    exec[slug] = { execucao: tipo, status: 'rodando', iniciado_em: new Date().toISOString(), agentes: [] };
    estado.viagens.forEach(v => { if (v.slug === slug) v.rodando = true; });
    P.acompanhar(slug);
    P.desenhaAoVivo();
  };

  P.sincronizarFontes = () => rodandoTodas().forEach(P.acompanhar);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) Object.keys(fontes).forEach(fecha);
    else P.sincronizarFontes();
  });

  // ---------- desenho ----------
  const decorrido = iso => {
    const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
    return isNaN(s) ? '' : s < 60 ? `${s}s` : `${Math.floor(s / 60)} min ${s % 60}s`;
  };
  P.tiqueProgresso = () => {
    const t = document.getElementById('prog-tempo');
    if (t && P.rodando(estado.slug)) t.textContent = decorrido(t.dataset.desde);
  };

  P.cartaoProgresso = slug => {
    let ex = exec[slug];
    if (!ex) {
      if (!listaDiz(slug)) return '';
      ex = { status: 'rodando', agentes: [] };
    }
    const rodando = ex.status === 'rodando', falhou = ex.status === 'erro';
    const d = estado.slug === slug ? estado.dados : null;
    const semRanking = d && d.etapa === 0 && !(d.destinos || []).length;
    const ranking = P.tipoDe(d) === 'day_use' ? 'day-use' : 'destinos';
    const acao = falhou && semRanking && !P.dayUseOpcoes(d).length
      ? `<button class="btn primario" type="button" data-acao="buscar">${esc(P.rotuloAcao('Buscar de novo'))}</button>`
      : falhou && ex.execucao === 'planejamento' ? `<a class="btn" href="#/${ranking}">Escolher de novo</a>`
      : !rodando && !falhou ? `<a class="btn primario" href="#/${ex.execucao === 'destinos' ? ranking : 'plano-final'}">${ex.execucao === 'destinos' ? 'Ver ranking' : 'Ver plano final'}</a>` : '';
    const linhas = (ex.agentes || []).map(a => `<li><span class="ponto ${esc(a.status)}"></span><span style="flex:1">${esc(a.nome)}</span><span class="mudo pequeno">${esc(STATUS[a.status] || a.status)}${a.fim ? ' · ' + esc(String(a.fim).slice(0, 5)) : ''}</span></li>`).join('');
    return `<div class="card progresso ${esc(ex.status)}" role="status">
      <div class="progresso-topo">
        <h3>${esc(titulos(ex, d)[rodando ? 0 : falhou ? 2 : 1])}</h3>
        ${rodando ? `<span class="pilula aviso">rodando · <span id="prog-tempo" data-desde="${esc(ex.iniciado_em || '')}">${esc(ex.iniciado_em ? decorrido(ex.iniciado_em) : '')}</span></span>`
          : '<button class="btn-icone" type="button" data-acao="fechar-progresso" aria-label="Fechar aviso"><i class="ti ti-x"></i></button>'}
      </div>
      ${falhou ? `<p class="erro-txt">${esc(ex.erro || 'Os agentes terminaram com erro.')}</p>` : ''}
      ${linhas ? `<ul class="lista agentes-vivo">${linhas}</ul>` : ''}
      ${rodando ? '<p class="mudo pequeno">Pode levar vários minutos. Você pode navegar pelo painel enquanto isso.</p>' : ''}
      ${acao ? `<div>${acao}</div>` : ''}
    </div>`;
  };

  P.fecharProgresso = slug => { delete exec[slug]; mudou(slug); };

  // card "Agentes ao vivo" do rodape do menu
  P.desenhaAoVivo = () => {
    const card = document.getElementById('ao-vivo-card'); if (!card) return;
    const rodando = rodandoTodas(), conversa = [...P.respondendo];
    const ativo = rodando.length || conversa.length;
    const linhas = rodando.map(slug => {
      const ags = (exec[slug] && exec[slug].agentes) || [];
      const agora = ags.filter(a => a.status === 'rodando').map(a => a.nome);
      const prontos = ags.filter(a => a.status === 'ok').length;
      return `<button type="button" class="vivo-linha" data-viagem="${esc(slug)}"><b>${esc(slug)}</b><span>${esc(agora.join(', ') || 'iniciando')}${ags.length > 1 ? ` · ${prontos} de ${ags.length}` : ''}</span></button>`;
    }).join('') + conversa.map(slug => `<div class="vivo-linha"><b>${esc(slug)}</b><span>respondendo no chat</span></div>`).join('');
    card.innerHTML = `<h4><span>Agentes ao vivo</span><span class="pequeno">${rodando.length ? 'rodando' : conversa.length ? 'respondendo' : 'em espera'}</span></h4>
      <div class="ao-vivo ${ativo ? 'rodando' : ''}"><b></b><b></b><b></b><b></b><b></b></div>${linhas}`;
  };
  P.respondendo = new Set();  // slugs com pergunta aguardando resposta

  // ---------- repetir a busca de destinos ----------
  P.buscarDeNovo = async (slug, botao) => {
    if (botao.disabled) return;
    botao.disabled = true;
    try {
      await P.post(`/api/viagens/${encodeURIComponent(slug)}/buscar`, {});
      P.iniciada(slug, 'destinos');
      P.render(true);
    } catch (e) { botao.disabled = false; P.toast(e.message); }
  };
})();
