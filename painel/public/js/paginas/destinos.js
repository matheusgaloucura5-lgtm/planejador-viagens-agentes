'use strict';
/* Pagina: Destinos. O ranking no mapa em relevo ou em lista. A escolha usa P.ligaEscolha (geral.js). */
(function () {
  const { esc, brl, icone, vazio, cabecalho } = P;
  const CRIT = { distancia: 'Distância', custo: 'Custo', estilo: 'Estilo', clima: 'Clima', variedade: 'Variedade' };
  const ponto = x => !!x && typeof x.lat === 'number' && typeof x.lon === 'number' && isFinite(x.lat) && isFinite(x.lon) && !(x.lat === 0 && x.lon === 0);
  let modo = null, chave = null, horas = null;   // sobrevivem a atualizacao dos dados

  const notas = x => `<ul class="crit">${Object.keys(CRIT).map(k => { const v = x.notas ? x.notas[k] : null; return `<li><span>${CRIT[k]}</span><u><i style="width:${Number(v) * 10 || 0}%"></i></u><b>${v == null ? '-' : esc(v)}</b></li>`; }).join('')}</ul>`;
  const estrada = x => x.distancia_texto || [x.km != null ? x.km + ' km' : null, x.minutos != null ? P.horas(x.minutos) : null].filter(Boolean).join(' / ');
  const botao = x => `<button class="btn ${x.escolhido ? '' : 'primario'}" data-escolher="${esc(x.nome)}" type="button" aria-pressed="false" ${P.rodando(P.estado.slug) ? 'disabled' : ''}>Escolher</button>`;
  const selo = x => x.escolhido ? `<span class="pilula ok">${icone('check')} escolhido</span>` : '';

  P.paginas['destinos'] = {
    titulo: 'Destinos', icone: 'ti-map-pin', secao: 'Planejar', minEtapa: 0, larga: true,
    render(d) {
      const lista = (d.destinos || []).slice().sort((a, b) => a.pos - b.pos), rodando = P.rodando(P.estado.slug), so = h => `<div class="larg miolo">${cabecalho('Destinos')}${h}</div>`;
      if (!lista.length && rodando) return so(vazio('ti-hourglass', 'Os agentes estão montando o ranking', 'Ele aparece aqui quando a busca terminar.'));
      if (!lista.length && d.etapa === 0) return so(vazio('ti-map-search', 'A busca não gerou o ranking', 'O briefing está salvo. Você pode pedir a busca outra vez.', `<button class="btn primario" type="button" data-acao="buscar">${esc(P.rotuloAcao('Buscar de novo'))}</button>`));
      if (!lista.length) return so(vazio('ti-map-search', 'Nenhum destino ainda', 'Comece uma nova viagem para os agentes montarem o ranking.', '<a class="btn primario" href="#/nova-viagem">Nova viagem</a>'));
      const temMapa = ponto(d.partida) && lista.some(ponto);
      if (chave !== d.slug) { chave = d.slug; modo = null; horas = null; }
      if (!modo || !temMapa) modo = temMapa ? 'mapa' : 'fotos';
      const desc = (d.destinos_descartados || []).length ? `<div class="card mt entra"><h3>Descartados na triagem</h3><ul class="lista">${d.destinos_descartados.map(x => `<li><i class="ti ti-x mudo" aria-hidden="true"></i><span><b>${esc(x.nome)}</b> <span class="mudo">${esc(x.motivo)}</span></span></li>`).join('')}</ul></div>` : '';
      return `<div class="larg dest-cab"><div><h1>${lista.length > 1 ? 'Escolha até onde ir' : 'O destino avaliado'}</h1><p>${lista.length > 1 ? `${lista.length} destinos no ranking. Escolha até 2 para os agentes pesquisarem.` : 'Escolha para os agentes pesquisarem.'}</p></div>
          ${temMapa ? `<div class="modo" role="group" aria-label="Ver em">${[['mapa', 'map-2', 'Mapa'], ['fotos', 'list-details', 'Lista']].map(x => `<button type="button" data-modo="${x[0]}" aria-pressed="${modo === x[0]}">${icone(x[1])}${x[2]}</button>`).join('')}</div>` : ''}</div>
        ${temMapa ? `<div class="relevo" ${modo === 'mapa' ? '' : 'hidden'}><div class="relevo-mapa"><p class="relevo-cr">Relevo ilustrativo. As posições das cidades são reais.</p></div><aside class="relevo-pan"><div class="rola"></div></aside></div>` : ''}
        <div class="larg dest-lista" ${modo === 'fotos' ? '' : 'hidden'}>${lista.map(x => `<article class="dest-l entra ${x.escolhido ? 'escolhido' : ''}" data-dest="${esc(x.nome)}"><div class="dest-foto">${P.imagem(x.nome)}<span>${esc(x.pos)}º</span></div>
          <div class="dest-in"><h2>${esc(x.nome)} ${selo(x)}</h2><p class="mudo">${esc(estrada(x))}</p><p>${esc(x.motivo)}</p>${notas(x)}</div>
          <div class="dest-dir"><small>Nota</small><b class="dest-nota">${P.nota(x.nota_final)}</b><small>Custo estimado</small><b>${brl(x.custo)}</b>${x.acima_do_teto ? '<span class="pilula perigo">acima do teto</span>' : ''}${botao(x)}</div></article>`).join('')}</div>
        <div class="larg">${desc}</div><div class="barra-acao" id="barra-escolha" role="region" aria-label="Destinos selecionados" hidden></div>`;
    },
    depois(el, d) {
      const lista = (d.destinos || []).slice().sort((a, b) => a.pos - b.pos); if (!lista.length) return;
      P.ligaEscolha(el, d, { nomes: lista.map(x => x.nome), rota: 'destinos', um: 'Pesquisar este destino', dois: 'Pesquisar os 2 destinos', maximo: 'Escolha no máximo 2 destinos.' });
      const caixa = el.querySelector('.relevo'); if (!caixa) return;
      const rola = el.querySelector('.rola'), mapa = el.querySelector('.relevo-mapa'), mob = () => window.innerWidth <= 800;
      const teto = (d.briefing || {}).orcamento, tempos = lista.map(x => x.minutos).filter(m => m > 0), max = Math.ceil(Math.max(60, ...tempos) / 15) * 15, min = Math.max(15, Math.floor(Math.min(...tempos, max) / 15) * 15 - 15), temRegua = tempos.length > 1 && max - min >= 45;
      if (horas == null || horas > max) horas = max;
      let foco = null, G = null;
      const alcance = x => !temRegua || !x.minutos ? 1 : Math.min(1, horas / x.minutos), dentro = x => alcance(x) >= 1;
      const pintaLista = () => {
        const n = lista.filter(dentro).length;
        el.querySelector('.rel-lista').innerHTML = (n ? '' : '<p class="rel-nada">Nenhum destino neste tempo de estrada. Aumente o tempo.</p>') + lista.slice().sort((a, b) => dentro(b) - dentro(a) || a.pos - b.pos).map(x => `<button type="button" data-d="${lista.indexOf(x)}" data-dest="${esc(x.nome)}" class="${dentro(x) ? '' : 'fora'}"><span class="ph">${P.imagem(x.nome)}</span><span><b>${esc(x.nome)}</b><small>${esc(dentro(x) ? (x.minutos != null ? P.horas(x.minutos) + ' de estrada' : estrada(x)) : 'Fora do alcance, ' + P.horas(x.minutos))}</small></span><span class="rel-pr"><b>${brl(x.custo)}</b><small class="${x.acima_do_teto ? 'caro' : ''}">${x.acima_do_teto ? 'acima do teto' : x.escolhido ? 'escolhido' : 'nota ' + P.nota(x.nota_final)}</small></span></button>`).join('');
        el.dispatchEvent(new CustomEvent('escolha:pinta'));
      };
      const inicio = () => {
        foco = null;
        rola.innerHTML = (temRegua ? `<div class="regua"><div><b>${P.horas(horas)}</b><span>de estrada, saindo de ${esc(((d.partida || {}).rotulo || 'casa').split(',')[0])}</span></div><input type="range" min="${min}" max="${max}" step="15" value="${horas}" style="--v:${(horas - min) / (max - min) * 100}%" aria-label="Tempo máximo de estrada"></div>` : '') + '<div class="rel-lista"></div>';
        pintaLista(); if (G) G.foco(null);
      };
      const detalhe = i => {
        const x = foco = lista[i];
        rola.innerHTML = `<div class="rel-det ${x.escolhido ? 'escolhido' : ''}"><div class="rel-capa">${P.imagem(x.nome)}<button type="button" data-todos>${icone('arrow-left')} Todos os destinos</button><h2>${esc(x.nome)}</h2></div><div class="rel-cx"><div class="rel-fatos"><div><small>Estrada</small><b>${x.minutos != null ? P.horas(x.minutos) : '-'}</b></div><div><small>Custo${(d.briefing || {}).pessoas ? ` para ${esc(d.briefing.pessoas)}` : ''}</small><b>${brl(x.custo)}</b></div><div><small>Nota</small><b>${P.nota(x.nota_final)}</b></div></div>
          ${x.acima_do_teto ? `<p class="caro">Acima do teto${teto ? ' de ' + brl(teto) : ''}.</p>` : ''}<p>${esc(x.motivo)}</p>${notas(x)}${x.custo_obs ? `<p class="mudo pequeno">${esc(x.custo_obs)}</p>` : ''}</div><div class="rel-ac">${botao(x)}${x.escolhido ? '<a class="btn primario" href="#/visao-geral">Abrir a viagem</a>' : ''}</div></div>`;
        rola.scrollTop = 0; if (G) G.foco(String(i)); el.dispatchEvent(new CustomEvent('escolha:pinta'));
      };
      const anda = f => { f(); if (!P.reduzMovimento) rola.animate([{ opacity: 0, transform: 'translateX(18px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.22,.8,.22,1)' }); if (mob()) { const t = caixa.getBoundingClientRect().top; if (t < 60) window.scrollTo({ top: window.scrollY + t - 116, behavior: 'instant' }); } };
      el.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.d) anda(() => detalhe(+b.dataset.d));
        if ('todos' in b.dataset) anda(inicio);
        if (b.dataset.modo) { modo = b.dataset.modo; el.querySelectorAll('[data-modo]').forEach(x => x.setAttribute('aria-pressed', x === b)); caixa.hidden = modo !== 'mapa'; el.querySelector('.dest-lista').hidden = modo !== 'fotos'; P.sequencia(el); }
      });
      rola.addEventListener('input', e => { horas = +e.target.value; e.target.style.setProperty('--v', (horas - min) / (max - min) * 100 + '%'); rola.querySelector('.regua b').textContent = P.horas(horas); pintaLista(); if (G) G.ajusta(); });
      const tecla = e => { if (e.key === 'Escape' && foco && !document.body.dataset.modal) anda(inicio); }; document.addEventListener('keydown', tecla);
      const pedido = lista.findIndex(x => x.nome === P.destinoNoMapa); P.destinoNoMapa = null;
      if (pedido >= 0) detalhe(pedido); else inicio();
      let ve = true, fim = false; const io = new IntersectionObserver(l => { ve = l[l.length - 1].isIntersecting; }); io.observe(caixa);
      P.limpezas.push(() => { fim = true; io.disconnect(); document.removeEventListener('keydown', tecla); if (G) G.fim(); });
      // nao espera: a pagina ja funciona enquanto o relevo carrega
      P.relevo(mapa, { partida: { nome: ((d.partida || {}).rotulo || 'Casa').split(',')[0], lat: d.partida.lat, lon: d.partida.lon }, lugares: lista.map((x, i) => ({ id: String(i), nome: x.nome, nota: x.nota_final, lat: x.lat, lon: x.lon, texto: x.motivo, x })).filter(ponto), mob, alcance: o => alcance(o.x), visivel: () => ve && modo === 'mapa' })
        .then(g => { if (fim) return g.fim(); G = g; el.__relevo = g; if (foco) g.foco(String(lista.indexOf(foco))); })
        .catch(e => { console.warn('Relevo:', e.message); if (fim) return; const b = el.querySelector('[data-modo=fotos]'); if (b && modo === 'mapa') b.click(); });
    }
  };
})();
