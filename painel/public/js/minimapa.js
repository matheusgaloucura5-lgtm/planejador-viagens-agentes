'use strict';
/* Minimapa dos cards sem foto (PLANO-DESIGN.md, "Card sem foto"). O card nasce com o "cartaz" (bloco preto);
   quando aparece na tela, busca as coordenadas que faltam e, se achar as duas pontas, troca pelo mapa. */
(function () {
  const { esc } = P;
  const TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
  const pendentes = new Map();   // id -> dados do card
  const mapas = new Map();       // elemento -> mapa do Leaflet
  let serie = 0;

  const temCoord = p => !!p && typeof p.lat === 'number' && typeof p.lon === 'number' && isFinite(p.lat) && isFinite(p.lon) && !(p.lat === 0 && p.lon === 0);
  const retaKm = (a, b) => {
    const r = v => v * Math.PI / 180;
    const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lon - a.lon) / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(h));
  };
  const km = v => `${v < 10 ? v.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) : Math.round(v)} km`;

  // tenta as consultas em ordem; "aceita" descarta homonimo longe demais (DADOS.md, "Geocodificacao")
  async function localiza(slug, ponto, aceita) {
    if (temCoord(ponto)) return ponto;
    for (const q of (ponto && ponto.consultas) || []) {
      try {
        const r = await P.api(`/api/geocodificar?slug=${encodeURIComponent(slug)}&q=${encodeURIComponent(q.slice(0, 200))}`);
        if (temCoord(r) && (!aceita || aceita(r))) return { lat: r.lat, lon: r.lon };
      } catch (e) { /* sem rede ou fila cheia: fica o cartaz */ }
    }
    return null;
  }

  async function monta(el) {
    const c = pendentes.get(el.dataset.mini); if (!c || !window.L) return;
    pendentes.delete(el.dataset.mini);
    const origem = await localiza(c.slug, c.origem);
    if (!origem) return;
    const destino = await localiza(c.slug, c.destino, c.raioKm ? p => retaKm(origem, p) <= c.raioKm : null);
    if (!destino || !el.isConnected) return;
    const dist = c.km != null ? c.km : retaKm(origem, destino);
    const origemQ = c.origem.texto || `${origem.lat},${origem.lon}`;
    const rota = P.url(c.rota) || esc(`https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(origemQ)}&destination=${encodeURIComponent(`${destino.lat},${destino.lon}`)}`);
    const rotulo = `${c.origem.rotulo} → ${km(dist)}`;
    el.classList.add('com-mapa');
    el.innerHTML = `<div class="mini-tela" aria-hidden="true"></div>
      <span class="mini-etiqueta" aria-hidden="true">${esc(rotulo)}</span><span class="mini-credito">© OSM</span>
      <a class="mini-link" href="${rota}" target="_blank" rel="noopener noreferrer" title="${c.km != null ? 'Abrir a rota no Google Maps' : 'Distância em linha reta. Abrir a rota no Google Maps'}" aria-label="${esc(`${rotulo}. Abrir a rota até ${c.nome} no Google Maps`)}"></a>`;
    const L = window.L;
    const mapa = L.map(el.querySelector('.mini-tela'), {
      zoomControl: false, attributionControl: false, dragging: false, touchZoom: false, scrollWheelZoom: false,
      doubleClickZoom: false, boxZoom: false, keyboard: false, tap: false, zoomAnimation: false, fadeAnimation: false, zoomSnap: .25
    });
    L.tileLayer(TILES, { className: 'mapa-tiles', maxZoom: 19 }).addTo(mapa);
    const a = [origem.lat, origem.lon], b = [destino.lat, destino.lon];
    mapa.fitBounds([a, b], { padding: [18, 18], maxZoom: 15, animate: false });
    L.polyline([a, b], { className: 'mini-linha', interactive: false }).addTo(mapa);
    [[a, 'mini-origem'], [b, 'mini-destino']].forEach(([p, classe]) =>
      L.marker(p, { icon: L.divIcon({ className: 'mini-pino ' + classe, iconSize: [10, 10] }), interactive: false, keyboard: false }).addTo(mapa));
    mapas.set(el, mapa);
    new ResizeObserver(() => { if (el.clientWidth) { mapa.invalidateSize({ animate: false }); mapa.fitBounds([a, b], { padding: [18, 18], maxZoom: 15, animate: false }); } }).observe(el);
  }

  const olho = new IntersectionObserver(vistos => vistos.forEach(v => {
    if (!v.isIntersecting) return;
    olho.unobserve(v.target); monta(v.target);
  }), { rootMargin: '100px' });

  /* c: { nome, nota, km (estrada, ou null), raioKm, rota, origem: {rotulo, texto, lat, lon, consultas}, destino: {lat, lon, consultas} } */
  P.minimapa = c => {
    const id = 'mini' + (++serie);
    pendentes.set(id, Object.assign({ slug: P.estado.slug }, c));
    const linhas = [c.km != null ? km(c.km) : null, c.nota].filter(Boolean);
    // nome comprido ou palavra longa nao cabe em 120px no corpo grande
    const longo = c.nome.length > 22 || c.nome.split(/\s+/).some(p => p.length > 8);
    return `<div class="minimapa" data-mini="${id}"><div class="cartaz ${longo ? 'longo' : ''}"><b>${esc(c.nome)}</b><span>${linhas.map(esc).join('<br>')}</span></div></div>`;
  };

  P.ligaMinimapas = raiz => {
    mapas.forEach((m, el) => { if (!el.isConnected) { m.remove(); mapas.delete(el); } });
    raiz.querySelectorAll('.minimapa[data-mini]').forEach(el => olho.observe(el));
  };
})();
