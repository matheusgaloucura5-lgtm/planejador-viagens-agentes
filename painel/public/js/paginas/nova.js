'use strict';
/* Pagina: Nova viagem. Uma pergunta por vez; o rascunho e o mesmo da busca do inicio. Nada e enviado antes do ultimo passo. */
(function () {
  const { esc, brl, icone } = P;
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const novo = () => ({ tipo: 'viagem', modo: 'B', destino: '', ini: '', fim: '', pessoas: 2, perfil: 'casal', orcamento: 1500, transporte: 'carro', aceita_onibus: false, distancia: 'fim_de_semana', estilos: [], prioridade: 'preco', lugares: '', nome: '', passo: 0 });
  P.rascunho = novo();
  const r = () => P.rascunho;
  P.TIPOS_NOVA = [['viagem', 'Com hospedagem', 'bed', 'Uma noite ou mais fora'], ['bate_volta', 'Bate-volta', 'arrow-back-up', 'Vai e volta no mesmo dia'], ['day_use', 'Day use', 'pool', 'Um dia em clube, pousada ou parque']];

  // ---------- calendario ----------
  const hoje = () => P.isoLocal(new Date());
  P.calendario = (mes, so1) => {
    const [a, m] = mes.split('-').map(Number), vazias = new Date(a, m - 1, 1).getDay(), n = new Date(a, m, 0).getDate(), h = hoje(), { ini, fim } = r();
    const dias = Array.from({ length: n }, (_, i) => {
      const iso = `${mes}-${String(i + 1).padStart(2, '0')}`, ponta = iso === ini || (!so1 && iso === fim), meio = !so1 && ini && fim && iso > ini && iso < fim;
      return `<button type="button" data-dia="${iso}" ${iso < h ? 'disabled' : ''} class="${ponta ? 'ponta' : meio ? 'meio' : ''}" aria-pressed="${ponta}" aria-label="${i + 1} de ${MESES[m - 1]}">${i + 1}</button>`;
    }).join('');
    return `<div class="cal" data-mes="${mes}"><header><button type="button" data-mudames="-1" aria-label="Mês anterior" ${mes <= h.slice(0, 7) ? 'disabled' : ''}>${icone('chevron-left')}</button><span>${MESES[m - 1]} de ${a}</span><button type="button" data-mudames="1" aria-label="Próximo mês">${icone('chevron-right')}</button></header>
      <div class="cal-grade">${['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map(x => `<b aria-hidden="true">${x}</b>`).join('')}${'<i></i>'.repeat(vazias)}${dias}</div></div>`;
  };
  P.mesInicial = () => (r().ini || hoje()).slice(0, 7);
  P.mudaMes = (mes, n) => { const [a, m] = mes.split('-').map(Number); return P.isoLocal(new Date(a, m - 1 + n, 1)).slice(0, 7); };
  // devolve true quando a escolha ficou completa
  P.marcaDia = iso => {
    const x = r();
    if (x.tipo !== 'viagem') { x.ini = iso; x.fim = ''; return true; }
    if (!x.ini || x.fim || iso <= x.ini) { x.ini = iso; x.fim = ''; return false; }
    x.fim = iso; return true;
  };
  P.textoDatas = () => { const x = r(); return !x.ini ? '' : x.tipo !== 'viagem' ? P.data(x.ini) : x.fim ? `${P.data(x.ini)} a ${P.data(x.fim)}` : `${P.data(x.ini)}, escolha a volta`; };
  P.PERFIS = ['casal', 'amigos', 'família', 'família com crianças', 'sozinho'];

  // ---------- passos ----------
  const opcoes = (campo, itens, atual) => `<div class="esc" role="group">${itens.map(([v, t, sub]) => `<button type="button" data-campo="${campo}" data-valor="${esc(v)}" aria-pressed="${[].concat(atual).includes(v)}">${esc(t)}${sub ? `<small>${esc(sub)}</small>` : ''}</button>`).join('')}</div>`;
  const PASSOS = {
    tipo: { t: 'Que tipo de viagem é?', h: x => opcoes('tipo', P.TIPOS_NOVA.map(([v, t, , s]) => [v, t, s]), x.tipo), auto: true },
    destino: { t: 'Já sabe para onde?', se: x => x.tipo !== 'day_use',
      h: x => opcoes('modo', [['B', 'Quero sugestões'], ['A', 'Já tenho um destino'], ['C', 'Tenho um, quero comparar']], x.modo) + (x.modo !== 'B' ? `<label class="campo-g">Qual destino?<input type="text" data-texto="destino" maxlength="80" value="${esc(x.destino)}" placeholder="ex.: Tiradentes"></label>` : ''),
      auto: x => x.modo === 'B', erro: x => x.modo !== 'B' && x.destino.trim().length < 2 ? 'Escreva o destino.' : '' },
    quando: { t: x => x.tipo === 'viagem' ? 'Quando vocês saem e voltam?' : 'Em que dia?', h: x => `<div class="cal-caixa">${P.calendario(mes || P.mesInicial(), x.tipo !== 'viagem')}</div><p class="resp" aria-live="polite">${esc(P.textoDatas())}</p>`,
      erro: x => !x.ini ? 'Escolha a data.' : x.tipo === 'viagem' && !x.fim ? 'Escolha também a data da volta.' : x.ini < hoje() ? 'A data de ida já passou.' : '' },
    quem: { t: 'Quem vai?', h: x => `<div class="passo-num"><button type="button" data-soma="-1" aria-label="Menos uma pessoa">${icone('minus')}</button><b aria-live="polite">${x.pessoas} ${x.pessoas > 1 ? 'pessoas' : 'pessoa'}</b><button type="button" data-soma="1" aria-label="Mais uma pessoa">${icone('plus')}</button></div>` + opcoes('perfil', P.PERFIS.map(p => [p, p[0].toUpperCase() + p.slice(1)]), x.perfil) },
    orcamento: { t: 'Até quanto quer gastar no total?', h: x => `<div class="esc valores">${[500, 1000, 1500, 2000, 3000, 5000].map(v => `<button type="button" data-campo="orcamento" data-valor="${v}" aria-pressed="${x.orcamento === v}">${brl(v)}</button>`).join('')}</div><label class="campo-g curto">Ou outro valor, em reais<input type="number" data-num="orcamento" min="1" max="1000000" step="any" value="${esc(x.orcamento)}"></label><p class="nota-p">É o valor para o grupo todo, com 10% de reserva dentro.</p>`,
      erro: x => x.orcamento >= 1 && x.orcamento <= 1e6 ? '' : 'Informe um valor de R$ 1 a R$ 1.000.000.' },
    transporte: { t: 'Como prefere ir?', se: x => x.tipo !== 'day_use', h: x => opcoes('transporte', [['carro', 'Uber ou carro alugado'], ['onibus', 'Ônibus'], ['aviao', 'Avião', 'saindo de Confins']], x.transporte) + (x.transporte !== 'onibus' ? `<label class="marca-g"><input type="checkbox" data-check="aceita_onibus" ${x.aceita_onibus ? 'checked' : ''}> Topo ir de ônibus também</label>` : '') },
    distancia: { t: 'Até onde dá para ir?', se: x => x.tipo === 'viagem', h: x => opcoes('distancia', [['bate_volta', 'Até 2 horas'], ['fim_de_semana', 'Até 4 horas', 'bom para fim de semana'], ['feriado', 'Até 7 horas', 'bom para feriado'], ['ferias', 'Qualquer distância', 'férias, inclusive voo']], x.distancia), auto: true },
    estilos: { t: 'O que querem fazer lá?', sub: 'Marque quantos quiser.', h: x => opcoes('estilos', Object.entries(P.NOMES_ESTILO), x.estilos), erro: x => x.estilos.length ? '' : 'Marque pelo menos um.' },
    prioridade: { t: 'O que pesa mais na escolha?', h: x => opcoes('prioridade', Object.entries(P.NOMES_PRIORIDADE), x.prioridade), auto: true },
    lugares: { t: 'Tem algum lugar em mente?', sub: 'Opcional. Até 5 nomes, um por linha. Eles entram no ranking.', se: x => x.tipo === 'day_use', h: x => `<label class="campo-g"><span class="sr">Lugares</span><textarea data-texto="lugares" rows="4" maxlength="430" placeholder="Um por linha">${esc(x.lugares)}</textarea></label>`,
      erro: x => { const l = listaLugares(x); return l.length > 5 ? 'Informe no máximo 5 lugares.' : l.some(y => y.length < 2 || y.length > 80) ? 'Cada lugar deve ter de 2 a 80 caracteres.' : ''; } },
    fim: { t: 'Tudo certo?', h: x => resumo(x) }
  };
  const listaLugares = x => x.lugares.split(/[\n;,]+/).map(y => y.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const passos = () => Object.keys(PASSOS).filter(k => !PASSOS[k].se || PASSOS[k].se(r()));
  const nomeSugerido = x => {
    const d = x.ini ? `${MESES[+x.ini.slice(5, 7) - 1]} ${x.ini.slice(0, 4)}` : '';
    const base = x.tipo === 'day_use' ? 'Day use' : x.modo !== 'B' && x.destino.trim() ? x.destino.trim() : x.tipo === 'bate_volta' ? 'Bate-volta' : 'Viagem';
    const nome = `${base} ${d}`.replace(/[^\p{L}\p{N} -]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 56);
    // ja existe uma com esse nome: Tiradentes marco 2027 2, 3...
    const usado = n => { const s = P.nomeNorm(n).replace(/[^a-z0-9]+/g, '-'); return P.estado.viagens.some(v => v.slug === s || v.slug === 'teste-' + s); };
    let n = nome, i = 2; while (usado(n) && i < 50) n = `${nome} ${i++}`;
    return n;
  };
  function resumo(x) {
    const DIST = { bate_volta: 'até 2 horas', fim_de_semana: 'até 4 horas', feriado: 'até 7 horas', ferias: 'qualquer distância' };
    const linhas = [['tipo', 'Tipo', P.TIPOS_NOVA.find(t => t[0] === x.tipo)[1]], x.tipo !== 'day_use' && ['destino', 'Destino', x.modo === 'B' ? 'Quero sugestões' : x.destino + (x.modo === 'C' ? ', comparando com outros' : '')], ['quando', 'Quando', P.textoDatas()], ['quem', 'Quem vai', `${x.pessoas}, ${x.perfil}`], ['orcamento', 'Teto', brl(x.orcamento)],
      x.tipo !== 'day_use' && ['transporte', 'Transporte', { carro: 'Uber ou carro alugado', onibus: 'Ônibus', aviao: 'Avião' }[x.transporte] + (x.transporte !== 'onibus' && x.aceita_onibus ? ', ou ônibus' : '')], x.tipo === 'viagem' && ['distancia', 'Distância', DIST[x.distancia]], ['estilos', 'Estilo', x.estilos.map(e => P.NOMES_ESTILO[e]).join(', ')], ['prioridade', 'Pesa mais', P.NOMES_PRIORIDADE[x.prioridade]], x.tipo === 'day_use' && listaLugares(x).length && ['lugares', 'Lugares', listaLugares(x).join(', ')]].filter(Boolean);
    return `<ul class="resumo">${linhas.map(([k, t, v]) => `<li><span>${t}</span><b>${esc(v)}</b><button type="button" data-vai="${k}" aria-label="Mudar ${t.toLowerCase()}">Mudar</button></li>`).join('')}</ul>
      <label class="campo-g">Nome da viagem<input type="text" data-texto="nome" maxlength="60" value="${esc(x.nome || nomeSugerido(x))}"><small>De 3 a 60 caracteres: letras, números, espaço ou hífen.</small></label>`;
  }

  // a busca do inicio ja respondeu ate o orcamento: abre na primeira pergunta que falta
  P.abrirPerguntas = () => {
    const l = passos(), ate = l.indexOf('orcamento'), falta = l.findIndex((k, i) => i <= ate && PASSOS[k].erro && PASSOS[k].erro(r()));
    r().passo = falta >= 0 ? falta : ate + 1; mes = null; location.hash = '#/nova-viagem';
  };
  let mes = null, enviando = false, erro = '', voltaAoFim = false;
  const FUNDOS = { tipo: 'canion', destino: 'op', quando: 'serra', quem: 'rua', orcamento: 'igreja', transporte: 'serra', distancia: 'canion', estilos: 'cipo', prioridade: 'op', lugares: 'agua', fim: 'flor' };
  function pinta(el, foco) {
    const x = r(), lista = passos(); x.passo = Math.min(x.passo, lista.length - 1);
    const k = lista[x.passo], p = PASSOS[k], ultimo = k === 'fim', f = P.fotoAcervo(FUNDOS[k]);
    const caixa = el.querySelector('.nova'), troca = caixa.dataset.k !== k; caixa.dataset.k = k;
    const img = caixa.querySelector('.nova-fundo img'); if (!img || img.getAttribute('src') !== f.src) caixa.querySelector('.nova-fundo').innerHTML = `<img src="${f.src}" alt="">`;
    caixa.querySelector('.nova-caixa').innerHTML = `<div class="nova-prog" role="progressbar" aria-label="Pergunta" aria-valuemin="1" aria-valuemax="${lista.length}" aria-valuenow="${x.passo + 1}"><i style="width:${(x.passo + 1) / lista.length * 100}%"></i></div>
      <h1 tabindex="-1">${typeof p.t === 'function' ? p.t(x) : p.t}</h1>${p.sub ? `<p class="nota-p">${p.sub}</p>` : ''}${p.h(x)}
      <p class="erro-n" role="alert">${esc(erro)}</p>
      <div class="nova-pe">${x.passo ? `<button type="button" class="liso" data-volta>${icone('arrow-left')} Voltar</button>` : ''}
        <button type="button" class="lamp" data-segue ${enviando ? 'disabled' : ''}>${ultimo ? (enviando ? 'Enviando' : esc(P.rotuloAcao(x.tipo === 'day_use' ? 'Buscar day use' : 'Buscar destinos'))) : voltaAoFim ? 'Pronto' : 'Continuar'}</button></div>
      ${ultimo ? `<p class="nota-p">${P.estado.simulacao ? 'Simulação: a viagem fica em viagens-teste.' : 'Os agentes pesquisam na internet e consomem o limite do seu plano. Nada é reservado.'}</p>` : ''}`;
    if (troca && !P.reduzMovimento) caixa.querySelector('.nova-caixa').animate([{ opacity: 0, transform: 'translateY(26px)' }, { opacity: 1, transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.22,.8,.22,1)' });
    if (foco) caixa.querySelector('h1').focus({ preventScroll: true });
    if (troca) window.scrollTo({ top: 0, behavior: 'instant' });
  }
  async function envia(el) {
    const x = r(), nome = (x.nome || nomeSugerido(x)).trim();
    if (!/^[\p{L}\p{N} -]{3,60}$/u.test(nome)) { erro = 'O nome precisa ter de 3 a 60 caracteres: letras, números, espaço ou hífen.'; return pinta(el); }
    const corpo = { tipo: x.tipo, nome, ini: x.ini, pessoas: x.pessoas, perfil: x.perfil, orcamento: x.orcamento, estilos: x.estilos, prioridade: x.prioridade };
    if (x.tipo === 'day_use') { const l = listaLugares(x); if (l.length) corpo.lugares = l; }
    else {
      Object.assign(corpo, { modo: x.modo, transporte: x.transporte, aceita_onibus: x.transporte !== 'onibus' && x.aceita_onibus });
      if (x.tipo === 'viagem') Object.assign(corpo, { fim: x.fim, distancia: x.distancia });
      if (x.modo !== 'B') corpo.destino = x.destino.trim();
    }
    enviando = true; erro = ''; pinta(el);
    try {
      const resp = await P.post('/api/viagens', corpo);
      P.rascunho = novo(); mes = null; enviando = false;
      P.iniciada(resp.slug, resp.execucao);
      await P.abrirViagem(resp.slug, 'destinos');
    } catch (e) { enviando = false; erro = e.message; if (el.isConnected) pinta(el); }
  }
  function segue(el) {
    const x = r(), k = passos()[x.passo], p = PASSOS[k];
    erro = p.erro ? p.erro(x) : ''; if (erro) return pinta(el);
    if (k === 'fim') return enviando ? null : envia(el);
    // mudou uma resposta pelo resumo: volta para o resumo, parando no que ainda faltar
    const falta = passos().findIndex(q => PASSOS[q].erro && PASSOS[q].erro(x));
    if (voltaAoFim) { voltaAoFim = falta >= 0; x.passo = falta >= 0 ? falta : passos().length - 1; } else x.passo++;
    pinta(el, true);
  }

  P.paginas['nova-viagem'] = {
    titulo: 'Nova viagem', icone: 'ti-plus', secao: 'Planejar', minEtapa: null, larga: true,
    render: () => '<div class="nova"><div class="nova-fundo" aria-hidden="true"></div><div class="nova-caixa"></div></div>',
    depois(el) {
      erro = ''; voltaAoFim = false; pinta(el);
      el.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b || enviando) return;
        const x = r(), d = b.dataset, k = passos()[x.passo], p = PASSOS[k];
        if (d.campo) {
          if (d.campo === 'estilos') { x.estilos = x.estilos.includes(d.valor) ? x.estilos.filter(v => v !== d.valor) : [...x.estilos, d.valor]; }
          else x[d.campo] = d.campo === 'orcamento' ? +d.valor : d.valor;
          if (d.campo === 'tipo' && x.tipo !== 'viagem') x.fim = '';
          erro = '';
          const auto = typeof p.auto === 'function' ? p.auto(x) : p.auto;
          pinta(el);
          if (auto) return setTimeout(() => { if (passos()[r().passo] === k && el.isConnected) segue(el); }, P.reduzMovimento ? 0 : 220);
          const t = el.querySelector(d.campo === 'modo' ? '[data-texto=destino]' : `[data-campo="${d.campo}"][data-valor="${CSS.escape(d.valor)}"]`); if (t) t.focus();
        } else if (d.soma) { x.pessoas = Math.min(20, Math.max(1, x.pessoas + +d.soma)); pinta(el); el.querySelector(`[data-soma="${d.soma}"]`).focus(); }
        else if (d.dia) { const pronto = P.marcaDia(d.dia); mes = d.dia.slice(0, 7); erro = ''; pinta(el); if (!pronto) el.querySelector(`[data-dia="${d.dia}"]`).focus(); }
        else if (d.mudames) { mes = P.mudaMes(b.closest('.cal').dataset.mes, +d.mudames); pinta(el); }
        else if (d.vai) { x.passo = passos().indexOf(d.vai); voltaAoFim = true; erro = ''; pinta(el, true); }
        else if ('volta' in d) { erro = ''; if (voltaAoFim) { voltaAoFim = false; x.passo = passos().length - 1; } else x.passo--; pinta(el, true); }
        else if ('segue' in d) segue(el);
      });
      el.addEventListener('input', e => { const t = e.target, x = r(); if (t.dataset.texto) x[t.dataset.texto] = t.value; if (t.dataset.num) { x[t.dataset.num] = Number(t.value); el.querySelectorAll('.valores button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.valor === x.orcamento)); } if (t.dataset.check) x[t.dataset.check] = t.checked; });
      el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input:not([type=checkbox])')) { e.preventDefault(); if (!enviando) segue(el); } });
    }
  };
})();
