'use strict';
/* Graficos do painel. Escuta os eventos da casca (pagina:renderizada, tema:mudou,
   heatmap:modo, orcamento:cenario) e preenche os espacos reservados nas paginas.
   SVG e CSS usam var(--...) e trocam de tema sozinhos; so o Chart.js e redesenhado. */
(function () {
  const { esc, brl } = P;
  const CAT = { transporte: 'Transporte', hospedagem: 'Hospedagem', alimentacao: 'Alimentação', passeios: 'Passeios', locomocao: 'Locomoção', reserva: 'Reserva' };
  const PERIODOS = ['manha', 'tarde', 'noite'];
  const NIVEL = { baixo: 'baixa', medio: 'média', alto: 'alta' };

  let graficos = [], desmontaMapa = null, pagina = null, dados = null, cenario = 'base';
  // na Visao geral e no Orcamento o unico laranja grande e o bloco da folga: os outros focos ficam em tinta ou bem pequenos
  const sobrio = () => pagina === 'visao-geral' || pagina === 'orcamento';

  const num = v => typeof v === 'number' && isFinite(v) ? v : null;
  const valor = v => num(v) == null ? 'sem dado' : brl(v);
  const css = nome => getComputedStyle(document.documentElement).getPropertyValue(nome).trim();
  const rgba = (hex, a) => { const n = parseInt(hex.replace('#', ''), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };

  // ---------- tooltip unico (SVG, heatmap, blocos e gauges) ----------
  const tip = document.createElement('div');
  tip.className = 'g-tip'; tip.setAttribute('role', 'tooltip'); tip.hidden = true;
  document.body.appendChild(tip);
  const escondeTip = () => { tip.hidden = true; };
  function mostraTip(html, x, y) {
    tip.innerHTML = html; tip.hidden = false;
    const w = tip.offsetWidth, h = tip.offsetHeight, vw = document.documentElement.clientWidth;
    tip.style.left = Math.max(8, Math.min(vw - w - 8, x - w / 2)) + 'px';
    tip.style.top = (y - h - 12 < 8 ? y + 16 : y - h - 12) + 'px';
  }
  // liga o tooltip a todo elemento com [data-tip] dentro da raiz
  function comTooltip(raiz, textoDe) {
    const alvo = e => e.target.closest && e.target.closest('[data-tip]');
    raiz.addEventListener('pointermove', e => { const a = alvo(e); if (a) mostraTip(textoDe(a.dataset.tip), e.clientX, e.clientY); else escondeTip(); });
    raiz.addEventListener('pointerdown', e => { const a = alvo(e); if (a) mostraTip(textoDe(a.dataset.tip), e.clientX, e.clientY); });
    raiz.addEventListener('pointerleave', escondeTip);
    raiz.addEventListener('focusin', e => { const a = alvo(e); if (!a) return; const r = a.getBoundingClientRect(); mostraTip(textoDe(a.dataset.tip), r.left + r.width / 2, r.top); });
    raiz.addEventListener('focusout', escondeTip);
  }

  // troca o espaco reservado (.placeholder) pela area do grafico
  function area(raiz, id, classe) {
    const el = raiz.querySelector('#' + id);
    if (!el) return null;
    el.className = 'grafico ' + (classe || ''); el.removeAttribute('style'); el.textContent = '';
    return el;
  }
  const semDado = (el, txt) => { el.className = 'placeholder'; el.textContent = txt; };

  // ========== Mapa (Leaflet, em mapa.js) ==========
  function mapa(raiz, d) {
    const el = area(raiz, 'grafico-mapa', 'g-mapa'); if (!el) return;
    if (!window.L || !P.mapa) return semDado(el, 'Não consegui carregar o mapa (Leaflet). Confira a internet e recarregue a página.');
    desmontaMapa = P.mapa(el, d, { mostra: mostraTip, esconde: escondeTip });
  }

  // ========== Chart.js ==========
  // um canvas dentro de uma caixa de altura fixa; "config" e refeita a cada troca de tema
  function chart(raiz, id, altura, rotulo, config) {
    const el = area(raiz, id); if (!el) return;
    if (!window.Chart) return semDado(el, 'Não consegui carregar o Chart.js. Confira a internet e recarregue a página.');
    el.style.height = altura + 'px';
    el.innerHTML = `<canvas role="img" aria-label="${esc(rotulo)}"></canvas>`;
    const item = { canvas: el.firstChild, config, c: null };
    item.desenha = animar => {
      if (item.c) { item.c.destroy(); escondeTip(); }
      const cfg = item.config();
      cfg.options = Object.assign({ responsive: true, maintainAspectRatio: false }, cfg.options);
      cfg.options.animation = animar && !P.reduzMovimento ? { duration: 500 } : false;
      item.c = new window.Chart(item.canvas, cfg);
    };
    item.desenha(true); graficos.push(item);
    return item;
  }
  const fonte = () => ({ family: css('--fonte-mono') || 'monospace', size: 11, weight: 500 });
  // o Chart.js usa o mesmo bloco preto dos outros graficos (.g-tip)
  const tooltip = rotulo => ({
    enabled: false, callbacks: { label: rotulo },
    external: ({ chart, tooltip: t }) => {
      if (!t.opacity) return escondeTip();
      const r = chart.canvas.getBoundingClientRect(), linhas = (t.body || []).flatMap(b => b.lines);
      mostraTip(`<b>${esc((t.title || []).join(' ').replace(/,/g, ' '))}</b>` + linhas.map(l => `<span>${esc(l)}</span>`).join(''), r.left + t.caretX, r.top + t.caretY);
    }
  });
  const eixo = (grade, fmt) => ({
    grid: { display: grade, color: css('--linha') }, border: { display: false },
    ticks: Object.assign({ color: css('--tinta-2'), font: fonte() }, fmt ? { callback: v => brl(v), maxTicksLimit: 5 } : {})
  });
  // indices do maior valor (o "em foco", em laranja)
  const maiores = v => { const m = Math.max(...v.map(x => num(x) || 0)); return v.map(x => m > 0 && num(x) === m); };
  // valor escrito na ponta de cada barra horizontal
  const rotulosBarra = {
    id: 'rotulosBarra',
    afterDatasetsDraw(c) {
      const { ctx } = c, v = c.data.datasets[0].data;
      ctx.save(); ctx.fillStyle = css('--tinta'); ctx.font = '500 11px ' + fonte().family; ctx.textBaseline = 'middle';
      c.getDatasetMeta(0).data.forEach((b, i) => ctx.fillText(valor(v[i]), (v[i] == null ? c.chartArea.left : b.x) + 6, b.y));
      ctx.restore();
    }
  };
  // barras retas; a em foco e laranja com contorno em tinta (o laranja sozinho tem pouco contraste no fundo claro)
  const barrasH = (rotulos, valores, foco, dica, apagada = []) => {
    const tinta = css('--tinta'), cinza = css('--tinta-2');
    const emFoco = sobrio() ? tinta : css('--destaque'), resto = sobrio() ? cinza : tinta;
    return {
      type: 'bar',
      data: { labels: rotulos, datasets: [{
        data: valores, borderRadius: 0, borderSkipped: false, maxBarThickness: 18,
        backgroundColor: valores.map((v, i) => foco[i] ? emFoco : apagada[i] ? rgba(cinza, .25) : resto),
        borderColor: valores.map((v, i) => foco[i] ? tinta : apagada[i] ? cinza : resto),
        borderWidth: valores.map((v, i) => v == null ? 0 : 1.5)
      }] },
      options: {
        indexAxis: 'y', layout: { padding: { right: 76 } }, interaction: { mode: 'index', axis: 'y', intersect: false },
        plugins: { legend: { display: false }, tooltip: tooltip(dica) },
        scales: { x: Object.assign(eixo(false), { display: false, beginAtZero: true }), y: eixo(false) }
      },
      plugins: [rotulosBarra]
    };
  };

  function gastoPorDia(raiz, d) {
    const g = (d.orcamento && d.orcamento.gasto_por_dia) || [];
    if (!g.length) return;
    chart(raiz, 'grafico-area', 160, 'Gasto por dia: ' + g.map(x => `${P.data(x.data)} ${valor(x.total)}`).join(', '), () => {
      const tinta = css('--tinta'), mais = maiores(g.map(x => x.total)), foco = mais.map((m, i) => m && mais.indexOf(true) === i);   // empate: so o primeiro
      return {
        type: 'line',
        data: {
          labels: g.map(x => P.data(x.data)),
          datasets: [{
            data: g.map(x => num(x.total)), borderColor: tinta, borderWidth: 2, borderJoinStyle: 'miter', fill: true, tension: 0,
            backgroundColor: rgba(tinta, .1), pointStyle: 'rect', clip: false,
            pointRadius: foco.map(f => f ? 5 : 4), pointHoverRadius: foco.map(f => f ? 7 : 6), pointBorderWidth: 2, pointHoverBorderWidth: 2,
            pointBackgroundColor: foco.map(f => f ? css('--destaque') : tinta), pointBorderColor: tinta,
            pointHoverBackgroundColor: foco.map(f => f ? css('--destaque') : tinta), pointHoverBorderColor: tinta
          }]
        },
        options: {
          layout: { padding: { top: 10, right: 10 } }, interaction: { mode: 'index', intersect: false },
          plugins: { legend: { display: false }, tooltip: tooltip(c => valor(g[c.dataIndex].total) + (foco[c.dataIndex] ? ' (dia mais caro)' : '')) },
          scales: { x: eixo(false), y: Object.assign(eixo(true, true), { beginAtZero: true }) }
        }
      };
    });
  }

  function categorias(raiz, d, altura) {
    const o = d.orcamento; if (!o) return;
    const atual = () => (cenario === 'pessimista' ? o.categorias_pessimista : o.categorias) || {};
    const chaves = P.categorias(d, o.categorias);
    const el = raiz.querySelector('#grafico-barras');
    if (!chaves.length) { if (el) semDado(el, 'Sem categorias no orçamento.'); return; }
    return chart(raiz, 'grafico-barras', altura, 'Custo por categoria: ' + chaves.map(k => `${CAT[k] || k} ${valor(o.categorias[k])}`).join(', '), () => {
      const v = chaves.map(k => num(atual()[k]));
      return barrasH(chaves.map(k => CAT[k] || k), v, maiores(v), c => valor(v[c.dataIndex]));
    });
  }

  function transporte(raiz, d) {
    const t = d.transporte, ops = (t && t.opcoes) || [];
    if (!ops.length) return;
    const curto = o => String(o.nome || o.tipo || '?').split(' (')[0];
    // quebra o nome em linhas curtas: em tela estreita o eixo cortava o comeco
    const linhas = s => s.match(/\S.{0,15}(?=\s|$)|\S+/g) || [s];
    const nome = o => [...linhas(curto(o)), o.tipo === t.recomendado ? '(recomendado)' : o.viavel === false ? '(inviável)' : ''].filter(Boolean);
    chart(raiz, 'grafico-transporte', Math.max(220, ops.length * 48), 'Total ida e volta: ' + ops.map(o => `${curto(o)} ${valor(o.total)}`).join(', '), () => {
      const cfg = barrasH(ops.map(nome), ops.map(o => num(o.total)), ops.map(o => o.tipo === t.recomendado),
        c => {
          const o = ops[c.dataIndex], linhas = [num(o.total) == null ? 'Sem preço' : 'Ida e volta: ' + brl(o.total)];
          if (num(o.total_min) != null && num(o.total_max) != null && o.total_min !== o.total_max) linhas.push('Faixa: ' + P.faixa(o.total_min, o.total_max));
          if (o.preco_status) linhas.push(P.NOMES_STATUS[o.preco_status] || o.preco_status);
          if (o.tipo === t.recomendado) linhas.push('Recomendado');
          if (o.viavel === false) linhas.push('Inviável');
          return linhas;
        }, ops.map(o => o.viavel === false));
      cfg.options.scales.y.afterFit = e => { e.width = Math.max(e.width, 100); };
      return cfg;
    });
  }

  // ========== Gauges ==========
  // meio anel cheio (centro 100,100; raios 98 e 70), com contorno em tinta
  const anel = f => {
    const a = Math.PI * (1 - f), p = r => `${(100 + r * Math.cos(a)).toFixed(2)} ${(100 - r * Math.sin(a)).toFixed(2)}`;
    return `M 2 100 A 98 98 0 0 1 ${p(98)} L ${p(70)} A 70 70 0 0 0 30 100 Z`;
  };
  // estouro: hachura + texto, para nao depender so da cor
  function gauge(el, fracao, texto, legenda, dica, estouro) {
    const f = Math.max(0, Math.min(1, fracao || 0));
    el.innerHTML = `<div class="g-arco" data-tip="0" tabindex="0" role="img" aria-label="${esc(texto)}, ${esc(legenda)}">
      <svg viewBox="0 0 200 102" aria-hidden="true">
      ${estouro ? '<defs><pattern id="g-hachura" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect class="g-h-fundo" width="10" height="10"/><rect class="g-h-risco" width="4" height="10"/></pattern></defs>' : ''}
      <path class="g-trilho" d="${anel(1)}"/>${f > 0 ? `<path class="g-valor ${estouro ? 'estouro' : ''} ${P.reduzMovimento ? '' : 'anima'}" style="--giro:${-f * 180}deg" d="${anel(f)}"/>` : ''}</svg>
      <span class="g-num display-m">${esc(texto)}</span></div>
      <div class="g-leg rotulo ${estouro ? 'estouro' : ''}">${estouro ? '<i class="ti ti-alert-triangle" aria-hidden="true"></i> ' : ''}${esc(legenda)}</div>`;
    el._dica = dica;
    if (!el._ligado) { el._ligado = true; comTooltip(el, () => el._dica); }
  }
  function gaugeConfianca(raiz, d) {
    const el = area(raiz, 'grafico-gauge', 'g-gauge'); if (!el) return;
    const c = num(d.confianca_precos), itens = (d.orcamento && d.orcamento.itens) || [];
    if (c == null) return gauge(el, 0, '-', 'sem dados', 'Disponível depois da análise.');
    const soma = s => itens.filter(i => i.preco_status === s).reduce((t, i) => t + (num(i.base) || 0), 0);
    const dica = itens.length
      ? `<b>Preços do orçamento base</b><span>Confirmado: ${brl(soma('confirmado'))}</span><span>Preço antigo (vale metade): ${brl(soma('antigo'))}</span><span>Estimativa: ${brl(soma('estimativa'))}</span>`
      : `<b>Confiança: ${Math.round(c * 100)}%</b>`;
    gauge(el, c, Math.round(c * 100) + '%', 'preços confirmados', dica);
  }
  function gaugeOrcamento(raiz, d) {
    const el = area(raiz, 'gauge-orcamento', 'g-gauge'); if (!el) return;
    const o = d.orcamento || {}, tot = num(cenario === 'pessimista' ? o.pessimista : o.base), teto = num(o.teto);
    const pct = tot != null && teto ? tot / teto : null;
    const estouro = pct > 1;
    gauge(el, pct, pct == null ? '-' : Math.round(pct * 100) + '%', estouro ? `estouro de ${brl(tot - teto)}` : 'do teto',
      `<b>${cenario === 'pessimista' ? 'Cenário pessimista' : 'Cenário base'}</b><span>Total: ${valor(tot)}</span><span>Teto: ${valor(teto)}</span>${estouro ? `<span>Acima do teto: ${brl(tot - teto)}</span>` : ''}`, estouro);
  }

  // ========== Heatmap e blocos 3D ==========
  function grade(d) {
    const r = d.roteiro || [], dias = [...new Set(r.map(x => x.data))].sort();
    const cel = (dia, per) => r.find(x => x.data === dia && x.periodo === per) || null;
    const maxCusto = Math.max(1, ...r.map(x => num(x.custo) || 0));
    return { dias, cel, maxCusto };
  }
  const medida = (c, modo) => c ? num(modo === 'chuva' ? c.chuva_risco : c.custo) : null;
  const intensidade = (v, modo, max) => v == null ? null : Math.max(0, Math.min(1, modo === 'chuva' ? v : v / max));
  // escala --superficie-2 -> --tinta. O salto no meio evita os cinzas em que nenhum texto fica legivel.
  const degrau = t => t <= .5 ? t * .7 : .65 + (t - .5) * .7;
  const cor = t => t == null ? 'var(--heat-vazio)' : `color-mix(in srgb, var(--tinta) ${Math.round(degrau(t) * 100)}%, var(--superficie-2))`;
  // maior valor do modo atual (empates entram todos)
  const maximo = (g, modo) => Math.max(0, ...g.dias.flatMap(dia => PERIODOS.map(p => medida(g.cel(dia, p), modo) || 0)));
  // chave "dia:periodo" da primeira celula com o maior valor (em empate, so ela fica em destaque)
  const primeiraMaxima = (g, modo) => {
    const max = maximo(g, modo);
    if (max <= 0) return null;
    for (let i = 0; i < g.dias.length; i++) { const p = PERIODOS.find(x => medida(g.cel(g.dias[i], x), modo) === max); if (p) return `${i}:${p}`; }
    return null;
  };
  const textoMedida = (c, modo) => {
    const v = medida(c, modo);
    if (v == null) return '-';
    return modo === 'chuva' ? NIVEL[c.chuva_nivel] || Math.round(v * 100) + '%' : brl(v);
  };
  function dicaCelula(g, chave) {
    const [i, per] = chave.split(':'), dia = g.dias[+i], c = g.cel(dia, per);
    const titulo = `<b>${esc(P.data(dia))} · ${esc(P.PERIODOS[per])}</b>`;
    if (!c) return titulo + '<span>Livre</span>';
    const risco = num(c.chuva_risco) == null ? 'sem dado' : `${NIVEL[c.chuva_nivel] || ''} (${Math.round(c.chuva_risco * 100)}%)`;
    return `${titulo}<span>${esc(c.atividade || '')}</span><span>Custo: ${valor(c.custo)}</span><span>Risco de chuva: ${esc(risco)}</span>`;
  }

  function heatmap(raiz, d) {
    const el = area(raiz, 'heatmap-roteiro', 'g-heat'); if (!el) return null;
    const g = grade(d);
    if (!g.dias.length) { semDado(el, 'Sem roteiro ainda.'); return null; }
    el.innerHTML = `<div class="heat-grade"><span></span>${PERIODOS.map(p => `<span class="heat-rot">${P.PERIODOS[p]}</span>`).join('')}
      ${g.dias.map((dia, i) => `<span class="heat-rot heat-dia">${esc(P.diaSemana(dia).slice(0, 3))} ${esc(P.data(dia))}</span>` + PERIODOS.map(p => `<button type="button" class="heat-cel" data-tip="${i}:${p}" data-i="${i}" data-p="${p}"></button>`).join('')).join('')}
      <span class="heat-rot heat-dia">Média</span>${PERIODOS.map(p => `<span class="heat-media" data-media="${p}" data-tip="media:${p}" tabindex="0"></span>`).join('')}</div>
      <div class="heat-legenda"><span data-leg="min"></span>${[0, .25, .5, .75, 1].map(x => `<i style="background:${cor(x)}"></i>`).join('')}<span data-leg="max"></span><i class="maior"></i><span>maior valor</span></div>`;
    let modo = 'custo';
    const media = per => { const v = g.dias.map(dia => medida(g.cel(dia, per), modo)).filter(x => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
    const fmtMedia = v => v == null ? '-' : modo === 'chuva' ? Math.round(v * 100) + '%' : brl(Math.round(v * 100) / 100);
    const pinta = novo => {
      modo = novo;
      const max = maximo(g, modo), primeira = primeiraMaxima(g, modo);
      el.querySelectorAll('.heat-cel').forEach(b => {
        const c = g.cel(g.dias[+b.dataset.i], b.dataset.p), v = medida(c, modo), t = intensidade(v, modo, g.maxCusto);
        b.style.backgroundColor = cor(t);
        const topo = `${b.dataset.i}:${b.dataset.p}` === primeira;
        b.classList.toggle('forte', t != null && t > .5); b.classList.toggle('maxima', topo); b.classList.toggle('vazia', t == null);
        b.textContent = textoMedida(c, modo);
        b.setAttribute('aria-label', `${P.data(g.dias[+b.dataset.i])}, ${P.PERIODOS[b.dataset.p]}: ${b.textContent}${topo ? ' (maior valor)' : ''}`);
      });
      el.querySelectorAll('[data-media]').forEach(s => s.textContent = fmtMedia(media(s.dataset.media)));
      el.querySelector('[data-leg="min"]').textContent = modo === 'chuva' ? '0% de chuva' : brl(0);
      el.querySelector('[data-leg="max"]').textContent = modo === 'chuva' ? '100%' : max ? brl(max) : 'sem dado';
    };
    comTooltip(el, k => k.startsWith('media:')
      ? `<b>Média · ${P.PERIODOS[k.slice(6)]}</b><span>${modo === 'chuva' ? 'Risco de chuva' : 'Custo'}: ${fmtMedia(media(k.slice(6)))}</span>`
      : dicaCelula(g, k));
    el.addEventListener('click', e => { const b = e.target.closest('.heat-cel'); if (b) { escondeTip(); P.detalheRoteiro(g.dias[+b.dataset.i], b.dataset.p); } });
    pinta('custo');
    return pinta;
  }

  function blocos(raiz, d) {
    const el = area(raiz, 'blocos-3d', 'g-3d'); if (!el) return null;
    const g = grade(d);
    if (!g.dias.length) { semDado(el, 'Sem roteiro ainda.'); return null; }
    const P_ = 56, ESP = 9, larg = 3 * P_ + 2 * ESP, alt = g.dias.length * P_ + (g.dias.length - 1) * ESP;
    const faces = ['topo', 'frente', 'tras', 'esq', 'dir'];
    el.innerHTML = `<div class="cena" tabindex="0" role="application" aria-label="Blocos 3D do roteiro. Arraste ou use as setas para girar. Os valores também estão no heatmap ao lado.">
      <div class="piso" style="width:${larg}px;height:${alt}px;margin:${-alt / 2}px 0 0 ${-larg / 2}px">
      ${PERIODOS.map((p, j) => `<span class="rot3d" style="left:${j * (P_ + ESP)}px;top:${alt + 6}px;width:${P_}px">${P.PERIODOS[p]}</span>`).join('')}
      ${g.dias.map((dia, i) => `<span class="rot3d rot3d-dia" style="left:-52px;top:${i * (P_ + ESP) + P_ / 2 - 8}px">${esc(P.diaSemana(dia).slice(0, 3))}</span>` + PERIODOS.map((p, j) => `<div class="bloco" data-i="${i}" data-p="${p}" style="left:${j * (P_ + ESP)}px;top:${i * (P_ + ESP)}px;width:${P_}px;height:${P_}px">${faces.map(f => `<i class="face ${f}" data-tip="${i}:${p}"></i>`).join('')}</div>`).join('')).join('')}
      </div></div><button type="button" class="btn centralizar"><i class="ti ti-focus-centered"></i> Centralizar</button>`;
    const cena = el.querySelector('.cena'), piso = el.querySelector('.piso');
    const INI = { rx: 55, rz: -35 };
    let { rx, rz } = INI, arrasto = null, arrastou = false;
    const gira = () => { piso.style.transform = `rotateX(${rx}deg) rotateZ(${rz}deg)`; };
    const pinta = modo => {
      const primeira = primeiraMaxima(g, modo);
      el.querySelectorAll('.bloco').forEach(b => {
        const v = medida(g.cel(g.dias[+b.dataset.i], b.dataset.p), modo), t = intensidade(v, modo, g.maxCusto);
        b.style.setProperty('--h', (t == null ? 2 : 6 + t * 74) + 'px');
        b.style.setProperty('--cinza', cor(t));
        b.classList.toggle('maximo', `${b.dataset.i}:${b.dataset.p}` === primeira);
      });
    };
    // o bloco sob o ponteiro vira o foco (laranja); sem ponteiro, o foco e o maior valor
    const foca = b => {
      piso.classList.toggle('tem-foco', !!b);
      el.querySelectorAll('.bloco').forEach(x => x.classList.toggle('foco', x === b));
    };
    cena.addEventListener('pointerover', e => { if (!arrasto) foca(e.target.closest('.bloco')); });
    cena.addEventListener('pointerleave', () => foca(null));
    cena.addEventListener('pointerdown', e => { arrasto = { x: e.clientX, y: e.clientY, rx, rz, id: e.pointerId }; arrastou = false; });
    cena.addEventListener('pointermove', e => {
      if (!arrasto || e.pointerId !== arrasto.id) return;
      const dx = e.clientX - arrasto.x, dy = e.clientY - arrasto.y;
      if (!arrastou) {
        if (Math.hypot(dx, dy) < 5) return;
        arrastou = true; cena.setPointerCapture(e.pointerId); cena.classList.add('girando');
      }
      rz = arrasto.rz - dx * .5; rx = Math.max(0, Math.min(80, arrasto.rx - dy * .4)); gira(); escondeTip();
    });
    const solta = () => { arrasto = null; cena.classList.remove('girando'); };
    cena.addEventListener('pointerup', solta); cena.addEventListener('pointercancel', solta);
    cena.addEventListener('click', e => {
      if (arrastou) { arrastou = false; return; }
      const b = e.target.closest('.bloco'); if (b) { escondeTip(); P.detalheRoteiro(g.dias[+b.dataset.i], b.dataset.p); }
    });
    cena.addEventListener('keydown', e => {
      const passo = { ArrowLeft: [0, 15], ArrowRight: [0, -15], ArrowUp: [8, 0], ArrowDown: [-8, 0] }[e.key];
      if (!passo) return;
      e.preventDefault(); rx = Math.max(0, Math.min(80, rx + passo[0])); rz += passo[1]; gira();
    });
    el.querySelector('.centralizar').addEventListener('click', () => { ({ rx, rz } = INI); gira(); });
    comTooltip(cena, k => dicaCelula(g, k));
    gira(); pinta('custo');
    return pinta;
  }

  // ========== ligacao com as paginas ==========
  let pintores = [], barrasOrc = null;
  function limpa() {
    graficos.forEach(g => g.c && g.c.destroy()); graficos = [];
    if (desmontaMapa) { seguro(desmontaMapa); desmontaMapa = null; }
    pintores = []; barrasOrc = null; escondeTip();
  }
  const seguro = fn => { try { return fn(); } catch (e) { console.error('graficos:', e); return null; } };

  document.addEventListener('pagina:renderizada', e => {
    limpa();
    pagina = e.detail.id; dados = e.detail.dados; cenario = 'base';
    const raiz = document.getElementById('pagina'), d = dados;
    if (!d) return;
    if (pagina === 'visao-geral') {
      [mapa, gastoPorDia, gaugeConfianca].forEach(f => seguro(() => f(raiz, d)));
      seguro(() => categorias(raiz, d, 190));
    } else if (pagina === 'orcamento') {
      seguro(() => gaugeOrcamento(raiz, d));
      barrasOrc = seguro(() => categorias(raiz, d, 220));
    } else if (pagina === 'transporte') seguro(() => transporte(raiz, d));
    else if (pagina === 'roteiro') pintores = [seguro(() => heatmap(raiz, d)), seguro(() => blocos(raiz, d))].filter(Boolean);
  });
  document.addEventListener('heatmap:modo', e => pintores.forEach(p => p(e.detail.modo)));
  document.addEventListener('orcamento:cenario', e => {
    cenario = e.detail.cenario;
    if (pagina !== 'orcamento' || !dados) return;
    seguro(() => gaugeOrcamento(document.getElementById('pagina'), dados));
    if (barrasOrc) barrasOrc.desenha(true);
  });
  document.addEventListener('tema:mudou', () => graficos.forEach(g => seguro(() => g.desenha(false))));
  // o Chart.js mede o texto no canvas: redesenha quando a fonte Inter termina de carregar
  if (document.fonts) document.fonts.addEventListener('loadingdone', () => graficos.forEach(g => seguro(() => g.desenha(false))));
  window.addEventListener('hashchange', escondeTip);
  window.addEventListener('scroll', escondeTip, { passive: true });
})();
