'use strict';
/* Mapa real da Visao geral (Leaflet + tiles do OpenStreetMap). Contrato: DADOS.md, "Coordenadas e mapa".
   Chamado por graficos.js, que tambem empresta o tooltip (.g-tip) e a limpeza entre paginas. */
(function () {
  const { esc, brl } = P;
  // politica de uso: https://operations.osmfoundation.org/policies/tiles/ (sem pre-carregar areas)
  const TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
  const CREDITO = '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>';
  const SELOS = { economica: 'Econômica', custo_beneficio: 'Custo-benefício', casal: 'Para casal' };
  const FAIXAS = { economica: 'Econômica', custo_beneficio: 'Custo-benefício', especial: 'Especial' };

  let modoSalvo = 'regiao';   // sobrevive a re-renderizacao (atualizacao dos dados)

  const num = v => typeof v === 'number' && isFinite(v) ? v : null;
  const valor = v => num(v) == null ? 'sem dado' : brl(v);
  const temCoord = x => !!x && num(x.lat) != null && num(x.lon) != null && !(x.lat === 0 && x.lon === 0) && Math.abs(x.lat) <= 90 && Math.abs(x.lon) <= 180;
  const chave = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const nota = v => num(v) == null ? 'sem dado' : v.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const linhas = (titulo, itens) => `<b>${esc(titulo)}</b>` + itens.filter(Boolean).map(t => `<span>${esc(t)}</span>`).join('');

  // ---------- pontos de cada modo: { pontos, sem, legenda } ----------
  function regiao(d) {
    const pontos = [], sem = [];
    const p = d.partida;
    if (p) {
      const nome = p.rotulo || 'Ponto de partida';
      if (temCoord(p)) pontos.push({ nome, lat: p.lat, lon: p.lon, tipo: 'partida', icone: 'ti-home', tam: 30, resumo: 'ponto de partida', dica: linhas(nome, ['Ponto de partida']) });
      else sem.push(`${nome} (partida)`);
    }
    const dayUse = P.tipoDe(d) === 'day_use';
    // no day use os pontos sao os lugares do ranking
    const ranking = dayUse ? P.dayUseOpcoes(d).map(o => Object.assign({}, o, { custo: o.custo_total })) : (d.destinos || []).slice().sort((a, b) => (a.pos || 99) - (b.pos || 99));
    ranking.forEach(x => {
      if (!temCoord(x)) return sem.push(x.nome);
      const info = [x.escolhido ? (dayUse ? 'Lugar escolhido' : 'Destino escolhido') : null, `Tempo: ${P.horas(x.minutos)}`, `Custo: ${valor(x.custo)}`, `Nota: ${nota(x.nota_final)}`];
      pontos.push({
        nome: x.nome, lat: x.lat, lon: x.lon, tipo: 'destino', destaque: !!x.escolhido,
        texto: num(x.nota_final) == null ? '?' : nota(x.nota_final), tam: x.escolhido ? 42 : 30,
        rotulo: x.escolhido ? String(x.nome || '').split(/ \(|:| \+/)[0] : null,
        resumo: info.filter(Boolean).join(', '), dica: linhas(x.nome, info)
      });
    });
    const legenda = [['amostra t-destino', `${dayUse ? 'Lugar' : 'Destino'} (o número é a nota)`], ['amostra escolhido', 'Escolhido'], ['amostra t-partida ti ti-home', 'Partida']];
    return { pontos, sem, legenda };
  }

  function destino(d) {
    const pontos = [], sem = [];
    const h = d.hospedagem || {}, selos = new Map((h.indicacoes || []).map(i => [chave(i.nome), i.selo]));
    (h.opcoes || []).forEach(x => {
      if (!temCoord(x)) return sem.push(`${x.nome} (hospedagem)`);
      const selo = selos.get(chave(x.nome));
      const info = [
        'Hospedagem' + (FAIXAS[x.faixa] ? ` · ${FAIXAS[x.faixa]}` : ''),
        selo ? `Indicada: ${SELOS[selo] || selo}` : null,
        `Total da estadia: ${valor(x.total)}${x.preco_status ? ` (${(P.NOMES_STATUS[x.preco_status] || x.preco_status).toLowerCase()})` : ''}`,
        num(x.nota) != null ? `Nota: ${nota(x.nota)}` : null
      ];
      pontos.push({ nome: x.nome, lat: x.lat, lon: x.lon, tipo: 'hospedagem', icone: 'ti-bed', destaque: !!selo, tam: selo ? 34 : 28, resumo: info.filter(Boolean).join(', '), dica: linhas(x.nome, info) });
    });

    // lugar repetido em varios periodos vira um ponto so
    const lugares = new Map();
    (d.roteiro || []).forEach(r => (r.lugares || []).forEach(l => {
      const k = chave(l.nome); if (!k) return;
      const g = lugares.get(k) || lugares.set(k, { nome: l.nome, coord: null, quando: new Set() }).get(k);
      if (!g.coord && temCoord(l)) g.coord = l;
      g.quando.add(`${r.data ? P.data(r.data) : 'sem data'}, ${(P.PERIODOS[r.periodo] || r.periodo || '').toLowerCase()}`);
    }));
    lugares.forEach(g => {
      if (!g.coord) return sem.push(`${g.nome} (passeio)`);
      const info = ['Passeio', ...g.quando];
      pontos.push({ nome: g.nome, lat: g.coord.lat, lon: g.coord.lon, tipo: 'passeio', icone: 'ti-camera', tam: 28, resumo: info.join(', '), dica: linhas(g.nome, info) });
    });

    (d.eventos || []).forEach(x => {
      if (!temCoord(x)) return sem.push(`${x.nome} (evento)`);
      const quando = x.inicio ? `${P.data(x.inicio)}${String(x.inicio).length > 10 ? ', ' + String(x.inicio).slice(11, 16) : ''}` : null;
      const info = ['Evento', quando, x.local, `Preço: ${valor(x.preco)}`];
      pontos.push({ nome: x.nome, lat: x.lat, lon: x.lon, tipo: 'evento', icone: 'ti-calendar-event', tam: 30, resumo: info.filter(Boolean).join(', '), dica: linhas(x.nome, info) });
    });

    const legenda = [['amostra t-hospedagem ti ti-bed', 'Hospedagem'], ['amostra escolhido ti ti-bed', 'Hospedagem indicada'], ['amostra t-passeio ti ti-camera', 'Passeio'], ['amostra t-evento ti ti-calendar-event', 'Evento']];
    return { pontos, sem, legenda };
  }

  // ---------- pinos sobrepostos ----------
  // afasta em pixels ate ninguem encobrir ninguem, puxando de volta para o lugar real
  function separa(pos, caixa) {
    const atual = pos.map((p, i) => ({ x: p.x + Math.cos(i * 2.4) * .5, y: p.y + Math.sin(i * 2.4) * .5, ox: p.x, oy: p.y, r: p.r }));
    for (let volta = 0; volta < 300; volta++) {
      let mexeu = false;
      if (volta < 200) atual.forEach(a => { a.x += (a.ox - a.x) * .02; a.y += (a.oy - a.y) * .02; });
      for (let i = 0; i < atual.length; i++) for (let j = i + 1; j < atual.length; j++) {
        const a = atual[i], b = atual[j], min = a.r + b.r + 2;
        let dx = b.x - a.x, dy = b.y - a.y, dist = Math.hypot(dx, dy);
        if (dist >= min) continue;
        if (dist < .01) { dx = 1; dy = 0; dist = 1; }
        const e = (min - dist) / 2 / dist;
        a.x -= dx * e; a.y -= dy * e; b.x += dx * e; b.y += dy * e; mexeu = true;
      }
      // quem esta na vista nao pode ser empurrado para fora dela
      atual.forEach(a => {
        if (a.ox < caixa.min.x || a.ox > caixa.max.x || a.oy < caixa.min.y || a.oy > caixa.max.y) return;
        a.x = Math.max(caixa.min.x + a.r, Math.min(caixa.max.x - a.r, a.x));
        a.y = Math.max(caixa.min.y + a.r, Math.min(caixa.max.y - a.r, a.y));
      });
      if (!mexeu && volta >= 200) break;
    }
    return atual;
  }

  // ---------- montagem ----------
  function monta(el, d, tip) {
    const dayUse = P.tipoDe(d) === 'day_use';   // um modo so: os lugares do ranking
    el.innerHTML = `<div class="mapa-barra" ${dayUse ? 'hidden' : ''}><div class="alternancia" role="group" aria-label="Modo do mapa">
        <button type="button" data-modo="regiao">Região</button><button type="button" data-modo="destino">Destino</button></div></div>
      <div class="mapa-caixa"><div class="mapa-tela" role="region"></div><div class="mapa-vazio" hidden></div></div>
      <ul class="mapa-legenda" aria-label="Legenda"></ul>
      <p class="mapa-sem" hidden></p>`;
    const q = s => el.querySelector(s);
    const tela = q('.mapa-tela'), vazio = q('.mapa-vazio'), legenda = q('.mapa-legenda'), semLocal = q('.mapa-sem');
    const L = window.L, calmo = P.reduzMovimento;
    const mapa = L.map(tela, {
      zoomAnimation: !calmo, fadeAnimation: !calmo, markerZoomAnimation: !calmo, inertia: !calmo,
      scrollWheelZoom: false, zoomSnap: .25, zoomDelta: .5, maxZoom: 19
    });
    if (calmo) { const pan = mapa.panBy.bind(mapa); mapa.panBy = (o, opc) => pan(o, Object.assign({}, opc, { animate: false })); }
    mapa.attributionControl.setPrefix(false);
    mapa.zoomControl.setPosition('topright');
    mapa.zoomControl._zoomInButton.title = 'Aproximar'; mapa.zoomControl._zoomOutButton.title = 'Afastar';
    // o escurecimento no tema escuro e so CSS (.mapa-tiles), entao troca junto com o tema
    L.tileLayer(TILES, { attribution: CREDITO, className: 'mapa-tiles', maxZoom: 19 }).addTo(mapa);
    // a roda do mouse so da zoom depois de um clique, para nao prender a rolagem da pagina
    mapa.on('click focus', () => mapa.scrollWheelZoom.enable());
    tela.addEventListener('mouseleave', () => mapa.scrollWheelZoom.disable());

    const soltos = L.layerGroup().addTo(mapa), guias = L.layerGroup().addTo(mapa);
    // Destino: pinos proximos viram um grupo (leaflet.markercluster). Sem o CDN, segue o afastamento de separa().
    const grupos = L.markerClusterGroup ? L.markerClusterGroup({
      maxClusterRadius: 52, showCoverageOnHover: false, spiderfyOnMaxZoom: true, zoomToBoundsOnClick: true,
      animate: !calmo, spiderfyDistanceMultiplier: 1.6, spiderLegPolylineOptions: { className: 'mapa-guia', interactive: false },
      iconCreateFunction: c => {
        const n = c.getChildCount(), foco = c.getAllChildMarkers().some(m => m.options.destaque);
        return L.divIcon({ className: 'pino-area', iconSize: [36, 36], html: `<span class="pino grupo-pinos${foco ? ' destaque' : ''}"><span aria-hidden="true">${n}</span><span class="sr">${n} lugares próximos, abrir</span></span>` });
      }
    }) : null;
    if (grupos) grupos.addTo(mapa);
    let pinos = soltos, agrupado = false;
    let itens = [], info = null;

    function espalha() {
      if (!itens.length || agrupado) return;
      guias.clearLayers();
      const reais = itens.map(it => mapa.latLngToLayerPoint(it.real));
      const vista = L.bounds(mapa.containerPointToLayerPoint([0, 0]), mapa.containerPointToLayerPoint(mapa.getSize()));
      const novos = separa(reais.map((p, i) => ({ x: p.x, y: p.y, r: itens[i].p.tam * .58 })), vista);
      novos.forEach((n, i) => {
        const longe = Math.hypot(n.x - reais[i].x, n.y - reais[i].y) > 6;
        const onde = mapa.layerPointToLatLng(L.point(n.x, n.y));   // a guia so aparece se o desvio for visivel
        itens[i].marca.setLatLng(onde);
        if (!longe) return;
        L.polyline([itens[i].real, onde], { className: 'mapa-guia', interactive: false }).addTo(guias);
        L.circleMarker(itens[i].real, { className: 'mapa-guia-ponto', radius: 2.5, interactive: false }).addTo(guias);
      });
      ladoRotulo(novos);
    }

    // o nome do destino escolhido vai para o lado que encobre menos pinos
    function ladoRotulo(pos) {
      const min = mapa.containerPointToLayerPoint([0, 0]), max = mapa.containerPointToLayerPoint(mapa.getSize());
      itens.forEach((it, i) => {
        const rot = it.marca.getElement().querySelector('.pino-rot'); if (!rot) return;
        const c = pos[i], w = rot.offsetWidth, h = rot.offsetHeight, d = c.r + 6;
        const lados = { baixo: [c.x - w / 2, c.y + d], cima: [c.x - w / 2, c.y - d - h], direita: [c.x + d, c.y - h / 2], esquerda: [c.x - d - w, c.y - h / 2] };
        const bate = ([x, y]) => pos.filter((o, j) => j !== i && o.x + o.r > x && o.x - o.r < x + w && o.y + o.r > y && o.y - o.r < y + h).length
          + (x < min.x || y < min.y || x + w > max.x || y + h > max.y ? 100 : 0);   // nome cortado pela borda e o pior caso
        rot.dataset.lado = Object.keys(lados).reduce((melhor, l) => bate(lados[l]) < bate(lados[melhor]) ? l : melhor, 'baixo');
      });
    }

    function enquadra() {
      const alvo = info.pontos;   // todos os pontos do modo cabem na vista
      mapa.invalidateSize({ animate: false });
      if (alvo.length) mapa.fitBounds(alvo.map(p => [p.lat, p.lon]), { padding: [40, 40], maxZoom: !dayUse && modoSalvo === 'destino' ? 16 : 12, animate: false });
      else mapa.setView([-19.9, -44], 6, { animate: false });   // so o fundo, atras do estado vazio
      espalha();
    }

    function ver(el_, p) {
      const r = el_.getBoundingClientRect();
      tip.mostra(p.dica, r.left + r.width / 2, r.top);
    }

    function pino(p, i) {
      const icone = L.divIcon({
        className: 'pino-area', iconSize: [p.tam, p.tam],
        html: `<span class="pino t-${p.tipo}${p.destaque ? ' destaque' : ''}${calmo ? '' : ' surge'}" style="animation-delay:${i * 70}ms">${p.icone ? `<i class="ti ${p.icone}" aria-hidden="true"></i>` : esc(p.texto)}</span>${p.rotulo ? `<span class="pino-rot">${esc(p.rotulo)}</span>` : ''}`
      });
      const marca = L.marker([p.lat, p.lon], { icon: icone, keyboard: true, riseOnHover: true, autoPanOnFocus: false, zIndexOffset: p.destaque ? 500 : 0, destaque: !!p.destaque });
      // o elemento do pino e recriado quando sai de um grupo: liga os eventos a cada entrada no mapa
      marca.on('add', () => liga(marca, p));
      marca.on('click', () => { const no = marca.getElement(); if (no) ver(no, p); });
      pinos.addLayer(marca);
      return { p, marca, real: L.latLng(p.lat, p.lon) };
    }

    function liga(marca, p) {
      const no = marca.getElement();
      if (!no) return;
      no.setAttribute('aria-label', `${p.nome}: ${p.resumo}`);
      no.addEventListener('pointerenter', () => ver(no, p));
      no.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') tip.esconde(); });
      no.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); ver(no, p); }
        if (e.key === 'Escape') tip.esconde();
      });
      no.addEventListener('focus', () => {
        if (!no.matches(':focus-visible')) return;
        // o navegador pode rolar o proprio mapa para mostrar o pino: desfaz e move pelo Leaflet
        tela.scrollTop = 0; tela.scrollLeft = 0;
        mapa.panInside(marca.getLatLng(), { padding: [44, 44], animate: !calmo });
        no.style.zIndex = 2000;
        requestAnimationFrame(() => ver(no, p));
        if (!calmo) mapa.once('moveend', () => { if (document.activeElement === no) ver(no, p); });
      });
      no.addEventListener('blur', tip.esconde);
    }

    function mostra(modo) {
      if (dayUse) modo = 'regiao'; else modoSalvo = modo;
      tip.esconde();
      el.querySelectorAll('[data-modo]').forEach(b => { const on = b.dataset.modo === modo; b.classList.toggle('ativo', on); b.setAttribute('aria-pressed', on); });
      info = modo === 'destino' ? destino(d) : regiao(d);
      tela.setAttribute('aria-label', dayUse ? 'Mapa dos lugares de day use' : modo === 'destino' ? `Mapa de ${d.destino_escolhido || 'destino'}: hospedagem, passeios e eventos` : 'Mapa da região: partida e destinos do ranking');
      soltos.clearLayers(); if (grupos) grupos.clearLayers();
      guias.clearLayers(); itens = [];
      agrupado = !!grupos && modo === 'destino';
      pinos = agrupado ? grupos : soltos;
      enquadra();
      itens = info.pontos.map(pino);
      espalha();
      vazio.hidden = !!itens.length;
      vazio.textContent = modo === 'destino' && !d.destino_escolhido && !itens.length ? 'Sem coordenadas para este mapa. Escolha um destino primeiro.' : 'Sem coordenadas para este mapa';
      legenda.innerHTML = info.legenda.concat(agrupado ? [['amostra grupo', 'Grupo (clique para abrir)']] : []).map(([c, t]) => `<li><i class="${c}" aria-hidden="true"></i>${esc(t)}</li>`).join('');
      semLocal.hidden = !info.sem.length;
      semLocal.innerHTML = `<b>Sem localização (${info.sem.length}):</b> ${info.sem.map(esc).join('; ')}`;
    }
    el.querySelector('.alternancia').addEventListener('click', e => { const b = e.target.closest('[data-modo]'); if (b) mostra(b.dataset.modo); });
    mapa.on('zoomend', espalha);
    mapa.on('movestart zoomstart', tip.esconde);
    const fora = e => { if (!e.target.closest || !e.target.closest('.pino-area')) tip.esconde(); };
    document.addEventListener('pointerdown', fora);

    mostra(modoSalvo);
    let largura = tela.clientWidth;
    const ro = new ResizeObserver(() => { if (tela.clientWidth && tela.clientWidth !== largura) { largura = tela.clientWidth; enquadra(); } });
    ro.observe(tela);

    return () => {
      ro.disconnect(); tip.esconde();
      document.removeEventListener('pointerdown', fora);
      mapa.remove();
    };
  }

  P.mapa = monta;
})();
