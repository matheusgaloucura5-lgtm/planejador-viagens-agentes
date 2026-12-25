'use strict';
/* Cards de hospedagem, passeio e evento: galeria, tela cheia, mapa e "onde comprar".
   Contrato: painel/DADOS.md (onde_comprar, fotos.json, funcionamento). */
(function () {
  const { esc, brl } = P;

  const SELOS = { economica: 'Mais em conta', custo_beneficio: 'Melhor custo-benefício', casal: 'Para o casal' };
  const TIPO_FOTO = { anuncio: 'foto do anúncio', oficial: 'foto oficial', livre: 'foto livre' };
  const TIPO_LINK = { oficial: 'oficial', revenda: 'revenda', comparador: 'comparador', app: 'app', bilheteria: 'bilheteria' };
  const UNIDADE = { pessoa: 'por pessoa', noite: 'por noite', pessoa_noite: 'por pessoa/noite', grupo: 'pelo grupo' };

  // ---------- nomes ----------
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
  // forma curta, para casar "Matriz do Pilar" com "Matriz Nossa Senhora do Pilar"
  const nucleo = s => norm(s).replace(/\bnossa senhora\b|\bn\. sra\./g, ' ').replace(/\b(de|do|da|dos|das)\b/g, ' ').replace(/\s+/g, ' ').trim();
  const partes = s => String(s || '').split(' + ').filter(Boolean);

  // ---------- fotos ----------
  const semFotos = { itens: [] };
  P.fotos = async slug => {
    const k = 'fotos:' + slug;           // P.cacheMd zera quando a viagem recarrega
    if (!P.cacheMd[k]) {
      try { P.cacheMd[k] = await P.api(`/api/viagens/${encodeURIComponent(slug)}/fotos`); }
      catch (e) { return semFotos; }
    }
    return P.cacheMd[k] && Array.isArray(P.cacheMd[k].itens) ? P.cacheMd[k] : semFotos;
  };
  const urlFoto = (slug, f) => {
    const [id, nome] = String(f.arquivo || '').split('/').slice(-2);
    return `/api/viagens/${encodeURIComponent(slug)}/foto/${encodeURIComponent(id || '')}/${encodeURIComponent(nome || '')}`;
  };
  const credito = f => {
    const texto = 'Foto: ' + [f.credito || 'autor não informado', f.licenca].filter(Boolean).join(', ');
    const u = P.url(f.fonte);
    return (u ? `<a href="${u}" target="_blank" rel="noopener noreferrer">${esc(texto)}</a>` : esc(texto)) + (f.verificar ? ' · <span class="amarelo">confirmar se é deste lugar</span>' : '');
  };

  // abas de cada tipo de card; abas vazias somem
  function abasDe(tipo, fotos) {
    if (fotos.length && fotos.every(f => f.categoria === 'capa')) return [{ nome: 'Capa', fotos }];
    if (tipo !== 'hospedagem' && tipo !== 'day_use') return fotos.length ? [{ nome: 'Fotos', fotos }] : [];
    const grupos = [['Quartos', ['quarto', 'banheiro']], ['Por dentro', ['por_dentro']], ['Por fora', ['por_fora']], ['Vista', ['vista']]];
    if (tipo === 'day_use') grupos.unshift(['Atrações', ['atracao']]);
    const usadas = new Set(grupos.flatMap(g => g[1]));
    const abas = grupos.map(([nome, cats]) => ({ nome, fotos: fotos.filter(f => cats.includes(f.categoria)) }));
    abas.push({ nome: 'Outras', fotos: fotos.filter(f => !usadas.has(f.categoria)) });
    return abas.filter(a => a.fotos.length);
  }

  // ---------- mapa ----------
  const coord = x => x && typeof x.lat === 'number' && typeof x.lon === 'number' && isFinite(x.lat) && isFinite(x.lon) && !(x.lat === 0 && x.lon === 0) ? `${x.lat},${x.lon}` : null;
  const buscaMapa = q => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
  function botoesMapa(lugar) {
    const c = coord(lugar.ponto), alvo = encodeURIComponent(c || lugar.busca);
    const b = (url, icone, texto) => `<a class="btn pequeno" href="${esc(url)}" target="_blank" rel="noopener noreferrer"><i class="ti ${icone}" aria-hidden="true"></i> ${texto}</a>`;
    // "Como chegar" vai sem origem de proposito: o Google usa a posicao atual e o endereco de casa nao sai daqui
    return `<div class="botoes-mapa">${b(buscaMapa(c || lugar.busca), 'ti-map-pin', 'Ver no mapa')}${b('https://www.google.com/maps/dir/?api=1&destination=' + alvo, 'ti-route', 'Como chegar')}${b('https://waze.com/ul?' + (c ? 'll=' : 'q=') + alvo + '&navigate=yes', 'ti-navigation', 'Waze')}</div>`;
  }

  // ---------- onde comprar ----------
  const whatsapp = n => { let d = String(n).split('/')[0].replace(/\D/g, ''); if (d.length === 10 || d.length === 11) d = '55' + d; return d.length >= 12 ? 'https://wa.me/' + d : ''; };
  function contatoHtml(c) {
    if (!c) return '';
    let h = '';
    if (c.whatsapp) { const u = whatsapp(c.whatsapp); h += `<span><i class="ti ti-brand-whatsapp" aria-hidden="true"></i> ${u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">WhatsApp ${esc(c.whatsapp)}</a>` : 'WhatsApp ' + esc(c.whatsapp)}</span>`; }
    if (c.telefone) h += `<span><i class="ti ti-phone" aria-hidden="true"></i> ${esc(c.telefone)}</span>`;
    return h;
  }
  const precoLink = l => `${l.preco != null ? `<b>${l.preco === 0 ? 'Grátis' : brl(l.preco)}</b> ${P.statusPreco(l.preco_status)}` : '<span class="mudo">sem preço</span>'}${l.preco_unitario != null ? ` <span class="mudo">${brl(l.preco_unitario)} ${esc(UNIDADE[l.unidade] || '')}</span>` : ''}`;
  function linkHtml(l, destaque) {
    const u = P.url(l.url), rot = esc(l.rotulo || 'Abrir');
    const titulo = u ? `<a class="${destaque ? 'btn primario pequeno' : 'oc-link'}" href="${u}" target="_blank" rel="noopener noreferrer">${rot} <i class="ti ti-external-link" aria-hidden="true"></i></a>` : `<b>${rot}</b>`;
    return `<li class="oc ${destaque ? 'oc-destaque' : ''}"><div class="oc-topo">${titulo}${l.tipo ? `<span class="mudo pequeno">${esc(TIPO_LINK[l.tipo] || l.tipo)}</span>` : ''}</div>
      <div class="oc-meta">${precoLink(l)}${contatoHtml(l.contato)}${l.so_bilheteria ? '<span class="pilula">só na bilheteria</span>' : ''}</div>
      ${l.alerta ? `<div class="amarelo pequeno"><i class="ti ti-alert-triangle" aria-hidden="true"></i> ${esc(l.alerta)}</div>` : ''}</li>`;
  }
  // o oficial vem primeiro e em destaque; o resto mantem a ordem do arquivo
  function ordenaLinks(lista) {
    const l = (lista || []).slice(), i = l.findIndex(x => x.tipo === 'oficial' && P.url(x.url));
    if (i > 0) l.unshift(l.splice(i, 1)[0]);
    return l;
  }
  function ondeHtml(titulo, lista) {
    const l = ordenaLinks(lista);
    return `<div class="onde"><span class="rotulo">${esc(titulo)}</span>${l.length ? `<ul class="oc-lista">${l.map((x, i) => linkHtml(x, i === 0)).join('')}</ul>` : '<p class="amarelo" style="margin:6px 0 0">confirmar</p>'}</div>`;
  }

  // ---------- card ----------
  const galerias = new Map();   // chave -> estado da galeria na pagina atual
  let serie = 0;

  const linkFotos = (c, texto) => `<a class="btn pequeno" href="${P.url(c.foto && c.foto.google_maps_fotos) || esc(buscaMapa(c.lugar.busca))}" target="_blank" rel="noopener noreferrer">${texto}</a>`;
  function galeriaHtml(c, abas) {
    const f = c.foto;
    const botao = linkFotos(c, `<i class="ti ti-photo-search" aria-hidden="true"></i> Ver fotos de ${c.tipo === 'hospedagem' ? 'hóspedes' : 'visitantes'}`);
    const id = 'gal' + (++serie);
    galerias.set(id, { slug: P.estado.slug, nome: c.nome, abas, aba: 0, i: 0 });
    return `<div class="galeria ${abas.length === 1 && abas[0].fotos.length === 1 ? 'uma' : ''}" data-gal="${id}">
      <div class="gal-principal"><button type="button" class="gal-foto" data-ampliar><img alt=""></button>
        <button type="button" class="nav-foto ant" data-passo="-1" aria-label="Foto anterior"><i class="ti ti-arrow-left" aria-hidden="true"></i></button>
        <button type="button" class="nav-foto prox" data-passo="1" aria-label="Próxima foto"><i class="ti ti-arrow-right" aria-hidden="true"></i></button><span class="gal-selo"></span><span class="gal-cont" aria-live="polite"></span></div>
      <div class="gal-abas" role="group" aria-label="Tipo de foto">${abas.map((a, i) => `<button type="button" data-aba="${i}" aria-pressed="${i === 0}">${esc(a.nome)}</button>`).join('')}</div>
      <div class="gal-minis"></div>
      <p class="gal-credito mudo pequeno"></p>
      <div>${botao}</div></div>`;
  }

  function pintaGaleria(el, trocouAba) {
    const g = galerias.get(el.dataset.gal); if (!g) return;
    const fotos = g.abas[g.aba].fotos, f = fotos[g.i];
    const img = el.querySelector('.gal-foto img');
    img.src = urlFoto(g.slug, f); img.alt = f.descricao || g.nome;
    el.querySelector('[data-ampliar]').setAttribute('aria-label', 'Ampliar foto: ' + (f.descricao || g.nome));
    const selo = el.querySelector('.gal-selo');
    selo.textContent = TIPO_FOTO[f.tipo_foto] || ''; selo.hidden = !TIPO_FOTO[f.tipo_foto];
    el.querySelector('.gal-cont').textContent = `${g.i + 1} / ${fotos.length}`;
    el.querySelector('.gal-credito').innerHTML = credito(f);
    el.querySelectorAll('[data-passo]').forEach(b => b.hidden = fotos.length < 2);
    const minis = el.querySelector('.gal-minis');
    if (trocouAba) {
      el.querySelectorAll('[data-aba]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.aba === g.aba)));
      minis.innerHTML = fotos.map((x, i) => `<button type="button" data-mini="${i}" aria-label="Foto ${i + 1}: ${esc(x.descricao || g.nome)}"><img src="${esc(urlFoto(g.slug, x))}" alt="" loading="lazy"></button>`).join('');
    }
    minis.querySelectorAll('[data-mini]').forEach(b => b.setAttribute('aria-current', String(+b.dataset.mini === g.i)));
    const atual = minis.children[g.i];
    if (atual) minis.scrollLeft = atual.offsetLeft - (minis.clientWidth - atual.offsetWidth) / 2;
  }

  /* c: { tipo, nome, marcas (html), preco (html), extra (html), endereco, lugar:{ponto,busca}, foto, tituloOnde, links,
          mini: dados do minimapa (P.minimapa), usado quando nao ha foto,
          opcionais: botoes (html no lugar dos botoes de mapa), classe, dest (nome usado na escolha) } */
  P.card = c => {
    const semEnd = !c.endereco || norm(c.endereco) === 'endereco a confirmar';
    const abas = abasDe(c.tipo, (c.foto && c.foto.fotos) || []);
    const cab = `${c.marcas ? `<div class="meta" style="margin:0">${c.marcas}</div>` : ''}
        <h3 class="item-nome">${esc(c.nome)}</h3>
        ${c.preco || ''}
        <div class="endereco ${semEnd ? 'amarelo' : ''}"><i class="ti ti-map-pin" aria-hidden="true"></i><span>${semEnd ? 'endereço a confirmar' : esc(c.endereco)}</span></div>
        ${c.botoes || botoesMapa(c.lugar)}`;
    const atrib = `class="card item-card entra ${abas.length ? '' : 'sem-foto'} ${c.classe || ''}" ${c.dest ? `data-dest="${esc(c.dest)}"` : ''}`;
    if (abas.length) return `<article ${atrib}>
      <div class="item-fotos">${galeriaHtml(c, abas)}</div>
      <div class="item-info">${cab}${c.extra || ''}${ondeHtml(c.tituloOnde, c.links)}</div></article>`;
    return `<article ${atrib}>
      <div class="sf-topo">${P.minimapa(c.mini)}<div class="sf-cab">${cab}</div></div>
      <div class="sf-corpo"><div class="sf-col">${c.extra || ''}</div>
        <div class="sf-col">${ondeHtml(c.tituloOnde, c.links)}<div>${linkFotos(c, 'Fotos de visitantes <i class="ti ti-external-link" aria-hidden="true"></i>')}</div></div></div></article>`;
  };

  // ---------- pontas do minimapa ----------
  const semParenteses = s => String(s || '').replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
  const consulta = (...p) => p.filter(Boolean).join(', ') + ', MG, Brasil';
  function casa(d) {
    const p = d.partida || {};
    return { rotulo: 'Casa', texto: p.rotulo || null, lat: p.lat, lon: p.lon, consultas: p.rotulo ? [consulta(p.rotulo)] : [] };
  }
  // no destino a linha sai da hospedagem escolhida (sem marcacao: a de custo-beneficio); sem hospedagem, de casa
  function base(d, menos) {
    const h = d.hospedagem || {}, ops = h.opcoes || [];
    const ind = (h.indicacoes || []).find(i => i.selo === 'custo_beneficio') || (h.indicacoes || [])[0];
    const o = ops.find(x => x.escolhido) || (ind && ops.find(x => norm(x.nome) === norm(ind.nome)));
    if (!o || norm(o.nome) === norm(menos)) return casa(d);
    return { rotulo: 'Hosp.', lat: o.lat, lon: o.lon, consultas: [consulta(semParenteses(o.nome), cidadeDe(d))] };
  }
  function miniNoDestino(d, nome, ponto, local) {
    return { nome, origem: base(d, nome), km: null, raioKm: null,
      destino: { lat: ponto && ponto.lat, lon: ponto && ponto.lon, consultas: [consulta(semParenteses(local || nome), cidadeDe(d))] },
      nota: ponto && typeof ponto.nota === 'number' ? 'nota ' + ponto.nota.toLocaleString('pt-BR') : null };
  }
  P.miniNoDestino = miniNoDestino;
  P.miniCasa = casa;
  P.miniBase = base;

  // liga as galerias desenhadas dentro de raiz
  P.ligaCards = raiz => {
    P.ligaMinimapas(raiz);
    raiz.querySelectorAll('[data-gal]').forEach(el => {
      pintaGaleria(el, true);
      const g = galerias.get(el.dataset.gal);
      const anda = n => { const t = g.abas[g.aba].fotos.length; g.i = (n + t) % t; pintaGaleria(el); };
      el.addEventListener('click', e => {
        const aba = e.target.closest('[data-aba]'), mini = e.target.closest('[data-mini]');
        if (aba) { g.aba = +aba.dataset.aba; g.i = 0; pintaGaleria(el, true); }
        else if (mini) anda(+mini.dataset.mini);
        else if (e.target.closest('[data-passo]')) anda(g.i + Number(e.target.closest('[data-passo]').dataset.passo));
        else if (e.target.closest('[data-ampliar]')) abreTela(g, () => pintaGaleria(el), e.target.closest('[data-ampliar]'));
      });
      el.addEventListener('keydown', e => {
        if ((e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || !e.target.closest('.gal-foto, .gal-minis, .nav-foto')) return;
        e.preventDefault();
        anda(g.i + (e.key === 'ArrowRight' ? 1 : -1));
        if (e.target.closest('.gal-minis')) el.querySelector(`[data-mini="${g.i}"]`).focus();
      });
    });
  };

  // ---------- tela cheia ----------
  let tela = null, aberto = null;
  function montaTela() {
    tela = document.createElement('div');
    tela.className = 'tela-cheia'; tela.hidden = true;
    tela.setAttribute('role', 'dialog'); tela.setAttribute('aria-modal', 'true');
    tela.innerHTML = `<button type="button" class="tc-btn tc-fechar" aria-label="Fechar"><i class="ti ti-x" aria-hidden="true"></i></button>
      <button type="button" class="tc-btn tc-ant" aria-label="Foto anterior"><i class="ti ti-chevron-left" aria-hidden="true"></i></button>
      <figure><img alt=""><figcaption aria-live="polite"></figcaption></figure>
      <button type="button" class="tc-btn tc-prox" aria-label="Próxima foto"><i class="ti ti-chevron-right" aria-hidden="true"></i></button>`;
    document.body.appendChild(tela);
    tela.querySelector('.tc-fechar').addEventListener('click', fechaTela);
    tela.querySelector('.tc-ant').addEventListener('click', () => passa(-1));
    tela.querySelector('.tc-prox').addEventListener('click', () => passa(1));
    tela.addEventListener('click', e => { if (e.target === tela || e.target.tagName === 'FIGURE') fechaTela(); });
    let x0 = null, y0 = 0;   // deslize no celular
    tela.addEventListener('touchstart', e => { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; y0 = e.touches[0].clientY; }, { passive: true });
    tela.addEventListener('touchend', e => {
      if (x0 == null) return;
      const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) passa(dx < 0 ? 1 : -1);
    }, { passive: true });
    // fase de captura: enquanto a tela cheia esta aberta, as teclas sao so dela
    document.addEventListener('keydown', e => {
      if (!aberto) return;
      const k = e.key;
      if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'k') e.preventDefault();
      else if (k === 'Escape') { e.preventDefault(); fechaTela(); }
      else if (k === 'ArrowLeft') { e.preventDefault(); passa(-1); }
      else if (k === 'ArrowRight') { e.preventDefault(); passa(1); }
      else if (k === 'Tab') {
        const bs = [...tela.querySelectorAll('button, a[href]')].filter(b => !b.hidden);
        const i = bs.indexOf(document.activeElement);
        e.preventDefault(); bs[(i + (e.shiftKey ? -1 : 1) + bs.length) % bs.length].focus();
      } else return;
      e.stopPropagation();
    }, true);
    window.addEventListener('hashchange', () => { if (aberto) fechaTela(); });
  }
  function pintaTela() {
    const g = aberto.g, fotos = g.abas[g.aba].fotos, f = fotos[g.i];
    const img = tela.querySelector('img');
    img.src = urlFoto(g.slug, f); img.alt = f.descricao || g.nome;
    tela.setAttribute('aria-label', 'Fotos de ' + g.nome);
    tela.querySelector('figcaption').innerHTML = `<b>${g.i + 1} / ${fotos.length}</b> · ${esc(f.descricao || g.nome)}${TIPO_FOTO[f.tipo_foto] ? ' · ' + TIPO_FOTO[f.tipo_foto] : ''}<br>${credito(f)}`;
    tela.querySelectorAll('.tc-ant, .tc-prox').forEach(b => b.hidden = fotos.length < 2);
  }
  function passa(n) {
    const g = aberto.g, t = g.abas[g.aba].fotos.length;
    g.i = (g.i + n + t) % t; pintaTela(); aberto.atualiza();
  }
  function abreTela(g, atualiza, origem) {
    if (!tela) montaTela();
    aberto = { g, atualiza, origem };
    tela.hidden = false; document.body.classList.add('sem-rolagem');
    pintaTela(); tela.querySelector('.tc-fechar').focus();
  }
  function fechaTela() {
    const { origem } = aberto; aberto = null;
    tela.hidden = true; document.body.classList.remove('sem-rolagem');
    (origem.isConnected ? origem : document.getElementById('pagina')).focus({ preventScroll: true });
  }

  // ---------- montagem dos cards a partir dos dados ----------
  const cidadeDe = d => d.destino_escolhido || d.nome || '';
  const comCidade = (d, nome) => `${nome}, ${cidadeDe(d)}, MG`;
  const fotoDe = (fotos, tipo, nome) => fotos.itens.find(i => i.tipo === tipo && norm(i.nome) === norm(nome)) || null;

  P.indicadas = d => {
    const h = d.hospedagem || {}, ops = h.opcoes || [];
    return (h.indicacoes || []).map(i => { const o = ops.find(x => norm(x.nome) === norm(i.nome)); return o ? { o, selo: i.selo } : null; }).filter(Boolean);
  };

  P.cardHospedagem = (d, fotos, o, selo) => {
    const h = d.hospedagem, s = SELOS[selo];
    const unit = (o.onde_comprar || []).find(l => l.preco_unitario != null);
    const total = o.total_min != null || o.total_max != null ? P.faixa(o.total_min, o.total_max) : o.total != null ? brl(o.total) : null;
    return P.card({
      tipo: 'hospedagem', nome: o.nome,
      marcas: s ? `<span class="pilula ind">${s}</span>` : '',
      preco: `<div><div class="preco" style="margin:0">${total || '<span class="mudo">sem preço</span>'} ${P.statusPreco(o.preco_status)}</div>
        <div class="mudo pequeno">total para ${esc(h.noites || '?')} noites${unit ? ` · ${brl(unit.preco_unitario)} ${esc(UNIDADE[unit.unidade] || '')}` : ''}</div></div>`,
      endereco: o.endereco,
      lugar: { ponto: o, busca: comCidade(d, o.nome) },
      extra: `${o.observacao ? `<p class="mudo pequeno" style="margin:0">${esc(o.observacao)}</p>` : ''}${P.url(o.link) ? `<div class="pequeno">${P.link(o.link, 'Fonte da pesquisa')}</div>` : ''}`,
      mini: miniNoDestino(d, o.nome, o),
      foto: fotoDe(fotos, 'hospedagem', o.nome), tituloOnde: 'Onde reservar', links: o.onde_comprar
    });
  };

  // linha curta para as opcoes que nao foram indicadas
  P.linhaHospedagem = (d, o) => `<li class="linha-hosp">
    <div><b>${esc(o.nome)}</b><div class="pequeno ${!o.endereco || norm(o.endereco) === 'endereco a confirmar' ? 'amarelo' : 'mudo'}">${esc(o.endereco || 'endereço a confirmar')}</div></div>
    <div><b>${P.faixa(o.total_min, o.total_max)}</b> ${P.statusPreco(o.preco_status)}</div>
    ${botoesMapa({ ponto: o, busca: comCidade(d, o.nome) })}
    <ul class="oc-lista">${ordenaLinks(o.onde_comprar).map((l, i) => linkHtml(l, i === 0)).join('') || '<li class="amarelo">onde reservar: confirmar</li>'}</ul></li>`;

  function diasDaViagem(d) {
    const dt = (d.briefing || {}).datas;
    if (!dt || !dt[0] || !dt[1]) return [...new Set((d.roteiro || []).map(r => r.data))].sort();
    const out = [], fim = new Date(dt[1] + 'T12:00:00Z');
    for (let x = new Date(dt[0] + 'T12:00:00Z'); x <= fim && out.length < 15; x.setUTCDate(x.getUTCDate() + 1)) out.push(x.toISOString().slice(0, 10));
    return out;
  }
  function horarioHtml(d, nome) {
    const dias = diasDaViagem(d);
    const blocos = partes(nome).map(p => ({ p, f: (d.funcionamento || []).find(x => nucleo(x.nome) === nucleo(p)) }));
    const tem = blocos.some(b => b.f);
    return `<div class="horario"><span class="rotulo">Funcionamento nos dias da viagem</span>${(tem ? blocos : blocos.slice(0, 1)).map(b => `
      ${tem && blocos.length > 1 ? `<div class="pequeno"><b>${esc(b.p)}</b></div>` : ''}
      <dl>${dias.map(dia => { const t = b.f && b.f.dias && b.f.dias[dia]; return `<div><dt>${esc(P.diaSemana(dia).replace('-feira', ''))}, ${P.data(dia)}</dt><dd class="${t ? '' : 'amarelo'}">${esc(t || 'confirmar')}</dd></div>`; }).join('')}</dl>`).join('')}</div>`;
  }

  // passeios e restaurantes: os que tem fotos e os que tem compra no roteiro, sem repetir
  P.cardsPasseios = (d, fotos) => {
    const roteiro = d.roteiro || [], top = ((d.destaques || {}).top5) || [];
    const compras = new Map();
    roteiro.forEach(r => (r.compras || []).forEach(c => { if (!compras.has(nucleo(c.item))) compras.set(nucleo(c.item), c); }));
    const lugares = roteiro.flatMap(r => r.lugares || []);
    const usadas = new Set();
    const lista = fotos.itens.filter(i => i.tipo === 'passeio').map(i => ({ nome: i.nome, foto: i }));
    lista.forEach(x => {
      const chaves = [nucleo(x.nome), ...partes(x.nome).map(nucleo)];
      const k = chaves.find(c => compras.has(c)); if (k) { x.compra = compras.get(k); usadas.add(k); }
    });
    compras.forEach((c, k) => { if (!usadas.has(k)) lista.push({ nome: c.item, foto: null, compra: c }); });
    lista.forEach(x => {
      x.top = top.find(t => norm(t.titulo) === norm(x.nome));
      x.restaurante = !!(x.compra && x.compra.categoria === 'restaurante');
    });
    lista.sort((a, b) => (a.top ? a.top.pos : 99) - (b.top ? b.top.pos : 99) || a.restaurante - b.restaurante);

    return lista.map(x => {
      const chaves = [nucleo(x.nome), ...partes(x.nome).map(nucleo)];
      const ponto = lugares.find(l => chaves.includes(nucleo(l.nome)) && coord(l));
      // sem coordenada: usa o termo de busca que o agente de fotos registrou
      let termo = null;
      try { termo = x.foto && new URL(x.foto.google_maps_fotos).searchParams.get('query'); } catch (e) {}
      const links = (x.compra && x.compra.onde_comprar) || [];
      const l = links.find(y => y.preco != null);
      const preco = l ? `<div><div class="preco" style="margin:0">${l.preco === 0 ? 'Grátis' : brl(l.preco)} ${P.statusPreco(l.preco_status)}</div><div class="mudo pequeno">total do grupo${l.preco_unitario != null ? ` · ${brl(l.preco_unitario)} ${esc(UNIDADE[l.unidade] || '')}` : ''}</div></div>`
        : x.top && x.top.custo_pp != null ? `<div><div class="preco" style="margin:0">${x.top.custo_pp === 0 ? 'Grátis' : brl(x.top.custo_pp)}</div><div class="mudo pequeno">${x.top.custo_pp === 0 ? 'sem ingresso no plano' : 'por pessoa, no plano final'}</div></div>`
          : '<div class="amarelo">preço a confirmar</div>';
      const soBilheteria = links.some(y => y.so_bilheteria), livre = links.length && links.every(y => y.gratuito);
      const comEnd = lugares.find(y => chaves.includes(nucleo(y.nome)) && y.endereco && norm(y.endereco) !== 'endereco a confirmar');
      return P.card({
        tipo: 'passeio', nome: x.nome,
        marcas: `${x.top ? `<span class="pilula ind">${esc(x.top.pos)}º no top 5</span>` : ''}<span class="pilula">${x.restaurante ? 'Restaurante' : 'Passeio'}</span>`,
        preco, endereco: comEnd ? comEnd.endereco : null,
        lugar: { ponto, busca: termo || comCidade(d, x.nome) },
        extra: `${x.top && x.top.detalhe ? `<p class="mudo pequeno" style="margin:0">${esc(x.top.detalhe)}</p>` : ''}${horarioHtml(d, x.nome)}`,
        foto: x.foto, mini: miniNoDestino(d, x.nome, ponto),
        tituloOnde: x.restaurante ? 'Onde reservar' : livre ? 'Entrada gratuita' : soBilheteria ? 'Ingresso só na bilheteria' : 'Onde comprar ingresso',
        links
      });
    });
  };

  P.cardEvento = (d, fotos, e) => {
    const hora = v => String(v || '').slice(11, 16);
    const links = e.onde_comprar || [];
    return P.card({
      tipo: 'evento', nome: e.nome,
      marcas: `${e.destaque ? '<span class="pilula ind">Destaque</span>' : ''}${e.comprar_antes ? '<span class="pilula aviso">comprar antes</span>' : ''}`,
      preco: `<div class="preco" style="margin:0">${e.preco == null ? '<span class="mudo">sem preço</span>' : e.preco === 0 ? 'Grátis' : brl(e.preco)} ${P.statusPreco(e.preco_status)}</div>`,
      endereco: e.endereco,
      lugar: { ponto: e, busca: comCidade(d, e.local || e.nome) },
      extra: `<div class="pequeno"><i class="ti ti-clock" aria-hidden="true"></i> ${esc(P.diaSemana(e.inicio))}, ${P.data(e.inicio)} ${hora(e.inicio) ? 'às ' + esc(hora(e.inicio)) : '· horário a confirmar'}${hora(e.fim) ? ' até ' + esc(hora(e.fim)) : ''}${e.local ? ' · ' + esc(e.local) : ''}</div>${P.url(e.link) ? `<div class="pequeno">${P.link(e.link, 'Página do evento')}</div>` : ''}`,
      foto: fotoDe(fotos, 'evento', e.nome), mini: miniNoDestino(d, e.nome, e, e.local),
      tituloOnde: links.length && links.every(y => y.so_bilheteria) ? 'Ingresso só na bilheteria' : 'Onde comprar ingresso',
      links
    });
  };

  // preenche um espaco da pagina com cards depois de ler o fotos.json
  P.preencheCards = async (alvo, d, monta) => {
    if (!alvo) return;
    const fotos = await P.fotos(P.estado.slug);
    if (!alvo.isConnected) return;
    alvo.innerHTML = monta(fotos).join('');
    P.sequencia(alvo); P.ligaCards(alvo);
  };
  P.contatoHtml = contatoHtml;
  P.botoesMapa = botoesMapa;
  P.fotoDe = fotoDe;
  P.urlFoto = urlFoto;
  P.nomeNorm = norm;
  P.precoLink = precoLink;
})();
