'use strict';
/* Capa da viagem (todas as paginas dela) e a pagina Viagem (visao-geral): dias, conta, reservas e detalhes. */
(function () {
  const { esc, brl, conta, placeholder, icone } = P;
  const CAT = { transporte: 'Transporte', hospedagem: 'Hospedagem', alimentacao: 'Alimentação', passeios: 'Passeios', locomocao: 'Locomoção', reserva: 'Reserva de 10%' };

  // no day use o "destino" e o lugar escolhido do ranking
  const lugarDe = d => { if (P.tipoDe(d) !== 'day_use') return P.destinoEscolhido(d); const l = P.dayUseEscolhidos(d)[0]; return l ? Object.assign({}, l, { custo: l.custo_total }) : null; };
  const nomeDe = d => String(d.destino_escolhido || (lugarDe(d) || {}).nome || d.nome || d.slug);

  P.capaViagem = (d, grande) => {
    const nome = nomeDe(d), b = d.briefing || {}, l = lugarDe(d), c = P.contagem(b.datas);
    const partida = ((d.partida || {}).rotulo || b.origem || 'Betim').split(/[,(]/)[0].trim();
    if (!grande) return `<div class="capa-img">${P.imagem(nome, 1)}</div><div class="larg"><a class="capa-nome" href="#/visao-geral">${esc(nome)}</a><p>${esc(P.periodo(b.datas))}</p></div>`;
    let n = 0; const letras = nome.split(' ').map(p => `<span class="palavra">${[...p].map(x => `<span class="lt"><i style="--l:${Math.min(n++, 26)}">${esc(x)}</i></span>`).join('')}</span>`).join(' ');
    const maior = Math.max(...nome.split(' ').map(p => p.length));
    const linha = [l && l.km != null ? `De ${partida}, ${l.km} km` : `Saindo de ${partida}`, P.periodo(b.datas), P.tipoDe(d) !== 'viagem' ? P.NOMES_TIPO[P.tipoDe(d)] : null].filter(Boolean).join('. ');
    return `<div class="capa-img">${P.imagem(nome, 1)}</div><div class="larg"><div><p>${esc(linha)}.</p><h1 aria-label="${esc(nome)}" class="${nome.length > 16 || maior > 11 ? 'longo' : ''} ${nome.length > 34 ? 'muito' : ''}"><span aria-hidden="true">${letras}</span></h1></div>
      ${c ? `<div class="capa-ct">${c.n != null ? `<b>${c.n}</b>` : ''}${esc(c.texto)}</div>` : ''}</div>`;
  };

  function dias(d) {
    const r = d.roteiro || [], ds = [...new Set(r.map(x => x.data))].sort(); if (!ds.length) return '';
    const it = ds.map((dia, i) => ({ dia, i, itens: ['manha', 'tarde', 'noite'].map(p => r.find(x => x.data === dia && x.periodo === p)).filter(Boolean) }));
    const titulo = x => { const m = x.itens.slice().sort((a, b) => (b.custo || 0) - (a.custo || 0)).find(y => y.local) || x.itens[0]; const t = String(m.local || m.atividade).split(/[(;:]/)[0].trim(); return t.length > 34 ? `Dia ${x.i + 1}` : t; };
    return `<section class="dias-v"><div class="larg dias-g"><div class="dias-foto"><div class="dias-pal">${it.map(x => `<div class="df ${x.i ? '' : 'on'}">${P.imagemDia(x.itens, nomeDe(d), x.i)}</div>`).join('')}<div class="dias-n">${it.map(x => `<button type="button" data-pula="${x.i}" aria-label="Dia ${x.i + 1}" aria-current="${!x.i}">${ds.length > 4 ? x.i + 1 : 'Dia ' + (x.i + 1)}</button>`).join('')}</div></div></div>
      <div>${it.map(x => `<article class="dia-v"><h2>${esc(titulo(x))}</h2><p>${esc(P.diaSemana(x.dia))}, ${P.data(x.dia, { day: 'numeric', month: 'long' })}. ${brl(x.itens.reduce((s, y) => s + (y.custo || 0), 0))} no dia.</p>
        <ul>${x.itens.map(y => `<li><button type="button" data-dia="${esc(y.data)}" data-per="${esc(y.periodo)}"><span>${P.PERIODOS[y.periodo]}</span><span>${esc(y.atividade)}</span><b>${y.custo == null ? '' : y.custo === 0 ? '' : brl(y.custo)}</b></button></li>`).join('')}</ul></article>`).join('')}</div></div></section>`;
  }

  function contaHtml(d) {
    const o = d.orcamento; if (!o || o.base == null) return '';
    const pct = o.teto ? Math.round(o.base / o.teto * 100) : null, cats = P.categorias(d, o.categorias).filter(k => o.categorias[k]).sort((a, b) => o.categorias[b] - o.categorias[a]);
    return `<div class="entra"><h2>A conta inteira</h2><div class="total-v">${conta(o.base, 'brl')}</div>
      ${pct != null ? `<div class="barra-v ${pct > 100 ? 'estouro' : ''}"><i style="width:${Math.min(100, pct)}%"></i></div><p class="barra-l"><span>${pct}% do teto</span><span>${brl(o.teto)}</span></p>` : ''}
      <ul class="cats">${cats.map(k => `<li>${esc(CAT[k] || k)}<b>${brl(o.categorias[k])}</b></li>`).join('')}</ul><a class="btn" href="#/orcamento">Ver a conta completa</a></div>`;
  }

  const precoDe = t => { for (const o of t.opcoes) for (const l of o.links || []) if (l.preco != null) return l.preco === 0 ? 'Grátis' : (t.opcoes.length > 1 ? 'desde ' : '') + brl(l.preco); return ''; };
  function tarefas(d) { return P.compras.grupos(d).flatMap(g => g.tarefas.map(t => ({ t, k: P.compras.chave(g.id, t.nome), icone: g.icone }))); }
  function reservas(d) {
    const l = tarefas(d); if (!l.length) return '';
    const feitas = l.filter(x => P.compras.feito(x.k)).length;
    return `<div class="reservas-v entra"><h2>O que reservar</h2>${l.slice(0, 6).map(({ t, k }) => `<label><input type="checkbox" data-feito-v="${esc(k)}" ${P.compras.feito(k) ? 'checked' : ''}><span class="bola">${icone('check')}</span><span><strong>${esc(t.titulo)}</strong><small>${esc(P.compras.prazo(t.opcoes[0].ate, (d.briefing || {}).datas))}</small></span><b>${esc(precoDe(t))}</b></label>`).join('')}
      <p class="reservas-n" data-total="${l.length}" aria-live="polite">${feitas} de ${l.length} feitas.</p><a class="btn" href="#/comprar">${l.length > 6 ? `Ver as ${l.length} reservas e os links` : 'Ver os links'}</a></div>`;
  }

  function semPlano(d, l) {
    const du = P.tipoDe(d) === 'day_use', rk = du ? P.dayUseOpcoes(d) : (d.destinos || []).slice().sort((a, b) => a.pos - b.pos), rota = du ? 'day-use' : 'destinos';
    if (P.rodando(P.estado.slug)) return '';
    if (l) return `<section class="larg passo-v entra"><div><h2>${du ? 'O plano deste lugar ainda não saiu' : 'A pesquisa deste destino ainda não terminou'}</h2><p>O valor acima é a estimativa do ranking.</p></div><a class="btn primario" href="#/${rota}">Ver o ranking</a></section>`;
    if (!rk.length) return `<section class="larg passo-v entra"><div><h2>O briefing está salvo</h2><p>A busca ainda não gerou o ranking.</p></div><a class="btn primario" href="#/${rota}">Ir para o ranking</a></section>`;
    return `<section class="larg passo-v entra"><div><h2>O ranking está pronto. Falta escolher.</h2><p>${rk.length} ${du ? 'lugares comparados' : 'destinos comparados'}. O primeiro é ${esc(rk[0].nome)}, com nota ${P.nota(rk[0].nota_final)}.</p></div><a class="btn primario" href="#/${rota}">${du ? 'Escolher o lugar' : 'Escolher no mapa'}</a></section>`;
  }

  P.paginas['visao-geral'] = {
    titulo: 'Viagem', icone: 'ti-map-2', secao: 'Viagem', minEtapa: 0, larga: true,
    render(d) {
      const o = d.orcamento || null, b = d.briefing || {}, l = lugarDe(d), tipo = P.tipoDe(d);
      const custo = o ? o.base : l ? l.custo : null, teto = o && o.teto != null ? o.teto : b.orcamento;
      const folga = o && o.folga_base != null ? o.folga_base : custo != null && teto != null ? teto - custo : null;
      const fatos = [l && l.minutos != null ? ['Estrada', P.horas(l.minutos)] : ['Quando', P.periodo(b.datas)],
        ['Quem vai', b.pessoas ? `${b.perfil && b.pessoas <= 2 ? b.perfil[0].toUpperCase() + b.perfil.slice(1) : b.pessoas + ' pessoas'}` : '-'],
        custo != null ? [o ? 'Total previsto' : 'Estimativa', brl(custo)] : ['Teto', teto != null ? brl(teto) : '-'],
        folga != null ? [folga < 0 ? 'Passa do teto' : 'Sobra do teto', brl(Math.abs(folga))] : ['Etapa', P.etapaNome(tipo, d.etapa) || '-']];
      const ct = contaHtml(d), rs = o ? reservas(d) : '', ag = d.agentes || [], gastos = (o && o.gasto_por_dia) || [], conf = d.confianca_precos;
      const outros = tipo === 'day_use' ? [] : (d.destinos || []).filter(x => !x.escolhido).sort((a, c) => a.pos - c.pos).slice(0, 3);
      const temPonto = x => x && typeof x.lat === 'number';
      const mapa = temPonto(d.partida) || (d.destinos || []).some(temPonto) || P.dayUseOpcoes(d).some(temPonto);
      return `<section class="fatos-v"><div class="larg">${fatos.map(f => `<div><small>${f[0]}</small><b>${esc(f[1])}</b></div>`).join('')}</div></section>
        ${o ? '' : semPlano(d, l)}${dias(d)}
        ${ct || rs ? `<section class="conta-v"><div class="larg conta-g ${ct && rs ? '' : 'so'}">${ct}${rs}</div></section>` : ''}
        ${mapa || gastos.length > 1 || ag.length ? `<section class="larg secao-v"><div class="secao-v-cab"><h2>Por dentro da viagem</h2></div><div class="grade g-visao">
          ${mapa ? `<div class="card hero entra">${placeholder('grafico-mapa', 'Mapa da viagem', 320)}</div>` : ''}
          <div class="hero-dir">${gastos.length > 1 ? `<div class="card entra"><h3>Gasto por dia</h3>${placeholder('grafico-area', 'Gasto por dia', 150)}</div>` : ''}
            ${conf != null ? `<div class="card entra"><h3>Confiança nos preços</h3><p class="mudo pequeno">Parte do orçamento com preço confirmado. O resto é estimativa.</p>${placeholder('grafico-gauge', 'Confiança', 90)}</div>` : ''}
            ${ag.length ? `<div class="card entra"><h3>Quem pesquisou</h3><ul class="lista">${ag.map(a => `<li><span class="ponto ${esc(a.status)}"></span><span style="flex:1">${esc(a.nome)}</span><span class="mudo pequeno">${esc(a.fim ? a.fim : P.statusTxt(a.status))}</span></li>`).join('')}</ul></div>` : ''}</div></div></section>` : ''}
        ${outros.length && l ? `<section class="larg secao-v"><div class="secao-v-cab"><h2>Para outra folga</h2><a class="btn" href="#/destinos">Ver no mapa</a></div><div class="fita">${outros.map((x, i) => `<button type="button" class="${i ? '' : 'on'}" data-outro="${esc(x.nome)}">${P.imagem(x.nome)}<span class="fita-t"><b>${esc(x.nome)}</b><span>${P.horas(x.minutos)} de estrada, ${brl(x.custo)}</span></span></button>`).join('')}</div></section>` : ''}`;
    },
    depois(el) {
      el.addEventListener('click', e => {
        const dia = e.target.closest('[data-dia]'); if (dia) return P.detalheRoteiro(dia.dataset.dia, dia.dataset.per);
        const outro = e.target.closest('[data-outro]'); if (outro) { P.destinoNoMapa = outro.dataset.outro; location.hash = '#/destinos'; }
      });
      el.addEventListener('pointerover', e => { const b = e.target.closest('.fita button'); if (b && e.pointerType === 'mouse') el.querySelectorAll('.fita button').forEach(x => x.classList.toggle('on', x === b)); });
      el.addEventListener('change', e => {
        const c = e.target.closest('[data-feito-v]'); if (!c) return; P.compras.marca(c.dataset.feitoV, c.checked);
        const n = el.querySelector('.reservas-n'), f = tarefas(P.estado.dados).filter(x => P.compras.feito(x.k)).length; n.textContent = `${f} de ${n.dataset.total} feitas.`;
      });
      // a foto acompanha o dia que esta na tela
      const ds = [...el.querySelectorAll('.dia-v')], fs = [...el.querySelectorAll('.df')], ns = [...el.querySelectorAll('[data-pula]')], img = document.querySelector('#capa .capa-img');
      let atual = 0;
      const rola = () => {
        const y = window.scrollY; if (!P.reduzMovimento && img && y < window.innerHeight) img.style.transform = `translateY(${y * .22}px)`;
        let k = 0; ds.forEach((x, i) => { if (x.getBoundingClientRect().top < window.innerHeight * (window.innerWidth < 861 ? .78 : .55)) k = i; });
        if (k !== atual) { atual = k; fs.forEach((f, i) => f.classList.toggle('on', i <= k)); ns.forEach((b, i) => b.setAttribute('aria-current', i === k)); }
      };
      window.addEventListener('scroll', rola, { passive: true }); P.limpezas.push(() => window.removeEventListener('scroll', rola));
      ns.forEach((b, i) => b.addEventListener('click', () => window.scrollTo({ top: ds[i].getBoundingClientRect().top + window.scrollY - (window.innerWidth < 861 ? window.innerHeight * .34 + 76 : 90), behavior: P.reduzMovimento ? 'auto' : 'smooth' })));
      rola();
    }
  };
})();
