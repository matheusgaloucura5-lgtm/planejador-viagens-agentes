'use strict';
/* Paginas: Visao geral, Nova viagem, Destinos, Viagens salvas */
(function () {
  const { esc, brl, conta, vazio, placeholder, cabecalho } = P;

  const CAT = { transporte: 'Transporte', hospedagem: 'Hospedagem', alimentacao: 'Alimentação', passeios: 'Passeios', locomocao: 'Locomoção', reserva: 'Reserva' };

  // ---------- Visao geral ----------
  P.paginas['visao-geral'] = {
    titulo: 'Visão geral', icone: 'ti-layout-dashboard', secao: 'Planejar', minEtapa: 0,
    render(d) {
      const o = d.orcamento || null, b = d.briefing || {}, tipo = P.tipoDe(d), dayUse = tipo === 'day_use';
      // no day use o "destino" e o lugar escolhido do ranking
      const lugar = dayUse ? P.dayUseEscolhidos(d)[0] : null;
      const esc_ = dayUse ? (lugar ? Object.assign({}, lugar, { custo: lugar.custo_total }) : null) : P.destinoEscolhido(d);
      const custo = o ? o.base : (esc_ ? esc_.custo : null);
      const teto = o && o.teto != null ? o.teto : b.orcamento;
      const folga = o && o.folga_base != null ? o.folga_base : (!o && esc_ && esc_.custo != null && teto != null ? teto - esc_.custo : null);
      const pess = o && o.pessimista != null ? `pessimista ${brl(o.pessimista)}${o.folga_pessimista != null ? ` (${P.sinal(o.folga_pessimista)})` : ''}` : (o ? 'com 10% de reserva' : !esc_ && dayUse ? 'sem lugar escolhido' : 'estimativa do ranking');
      const hosp = o && o.categorias ? o.categorias.hospedagem : null;
      const titulo = String(d.destino_escolhido || d.nome || d.slug);
      const linhaDados = [d.destino_escolhido && d.nome && d.nome !== d.destino_escolhido ? d.nome : null,
        b.datas && b.datas[0] ? (b.datas[1] && b.datas[1] !== b.datas[0] ? `${P.data(b.datas[0])} a ${P.data(b.datas[1])}` : P.data(b.datas[0])) : 'Datas a definir',
        tipo !== 'viagem' ? P.NOMES_TIPO[tipo] : null,
        tipo === 'viagem' && b.dias ? `${b.dias} dias` : null, tipo === 'viagem' && b.noites != null ? `${b.noites} noites` : null,
        `${b.pessoas || '?'} pessoa(s)`, b.perfil].filter(Boolean).join(' · ');
      const ida = esc_ ? esc_.minutos : null;
      const aviso = dayUse
        ? (lugar ? 'O plano final ainda não saiu. O valor abaixo é a estimativa do ranking de day use.' : 'Nenhum lugar escolhido ainda. <a href="#/day-use">Escolher em Day use</a>')
        : 'A análise de custos ainda não rodou. O valor abaixo é a estimativa do ranking de destinos.';
      const estado = o ? '' : `<div class="aviso-caixa entra"><i class="ti ti-info-circle"></i><span>${aviso}</span></div>`;
      const gastos = o && o.gasto_por_dia || [];
      const ag = d.agentes || [];
      const conf = d.confianca_precos;
      // terceiro KPI e terceiro numero mudam quando nao ha pernoite
      const kpi3 = (rot, v, sub) => `<div class="kpi entra"><span class="rotulo">${rot}</span><span class="kpi-num">${conta(v, 'brl')}</span><span class="mono sec">${sub}</span></div>`;
      const cats = (o && o.categorias) || {};
      const terceiro = tipo === 'viagem' ? kpi3('Hospedagem', hosp, hosp == null ? 'depois da análise' : b.noites != null ? esc(b.noites) + ' noites' : 'estadia')
        : dayUse ? kpi3('Entradas', o ? cats.passeios : lugar ? lugar.total_grupo : null, 'para o grupo')
          : kpi3('Transporte', o ? cats.transporte : null, o ? 'ida e volta' : 'depois da análise');
      return `<header class="cab cab-viagem entra"><div><h1 class="display-xl ${titulo.length > 22 ? 'longo' : ''}">${esc(titulo)}</h1><p>${esc(linhaDados)}</p></div><span class="pilula">${dayUse ? esc(P.etapaNome(tipo, d.etapa)) : `Etapa ${esc(d.etapa)} de 4: ${P.etapaNome(tipo, d.etapa)}`}</span></header>
      ${estado}
      <div class="kpis4 ${estado ? 'mt' : ''}">
        <div class="kpi kpi--tinta entra"><span class="rotulo">Total estimado</span><span class="kpi-num">${conta(custo, 'brl')}</span><span class="mono sec">${esc(pess)}</span></div>
        <div class="kpi entra"><span class="rotulo">Teto</span><span class="kpi-num">${conta(teto, 'brl')}</span><span class="mono sec">para ${esc(b.pessoas || '?')} pessoa(s)</span></div>
        ${terceiro}
        ${P.blocoFolga(folga)}
      </div>
      <div class="grade g-visao">
        <div class="card hero entra">
          ${placeholder('grafico-mapa', 'Mapa da viagem', 320)}
        </div>
        <div class="hero-dir">
          <div class="kpis3">
            <div class="card entra"><span class="rotulo">Nota</span><div class="kpi-num">${esc_ ? conta(esc_.nota_final, 'int', 1) : '-'}</div>${P.variacao(esc_ ? `${esc_.pos}º lugar` : dayUse ? 'sem lugar' : 'sem destino', 'neutra')}</div>
            <div class="card entra"><span class="rotulo">Estrada</span><div class="kpi-num">${ida != null ? conta(ida, 'horas') : '-'}</div>${P.variacao(esc_ ? `${esc_.km} km` : dayUse ? 'sem lugar' : 'sem destino', 'neutra')}</div>
            ${tipo === 'viagem'
              ? `<div class="card entra"><span class="rotulo">Diárias</span><div class="kpi-num">${b.noites != null ? conta(b.noites) : '-'}</div>${P.variacao(b.dias ? `${b.dias} dias` : '-', 'neutra')}</div>`
              : `<div class="card entra"><span class="rotulo">Grupo</span><div class="kpi-num">${b.pessoas != null ? conta(b.pessoas) : '-'}</div>${P.variacao(b.perfil || 'pessoas', 'neutra')}</div>`}
          </div>
          ${gastos.length === 1 ? '' : `<div class="card entra"><h3>Gasto por dia</h3>
            ${gastos.length ? placeholder('grafico-area', 'Gráfico de área entra na etapa P4', 150) : `<div class="placeholder" id="grafico-area">Sem gasto por dia ainda.</div>`}
            ${gastos.length ? `<div class="meta">${gastos.map(g => `<span class="pilula">${P.data(g.data)} · ${brl(g.total)}</span>`).join('')}</div>` : ''}
          </div>`}
        </div>
      </div>
      <div class="grade g3 mt">
        <div class="card entra"><h3>Custo por categoria</h3>${o ? placeholder('grafico-barras', 'Barras por categoria (etapa P4)', 150) : '<div class="placeholder" id="grafico-barras">Disponível depois da análise.</div>'}
          ${o ? `<div class="meta">${P.categorias(d, o.categorias).map(k => `<span class="pilula">${esc(CAT[k] || k)} · ${brl(o.categorias[k])}</span>`).join('')}</div>` : ''}</div>
        <div class="card entra"><h3>Atividade dos agentes</h3>
          ${ag.length ? `<ul class="lista">${ag.map(a => `<li><span class="ponto ${esc(a.status)}"></span><span style="flex:1">${esc(a.nome)}</span><span class="mudo mono">${esc(a.fim ? a.fim : statusTxt(a.status))}</span></li>`).join('')}</ul>` : '<p class="mudo">Nenhum agente rodou ainda.</p>'}</div>
        <div class="card entra"><h3>Confiança nos preços</h3>
          ${conf != null ? '<p class="mudo pequeno">Parte do orçamento com preço confirmado. O resto é estimativa.</p>' : '<p class="mudo">Disponível depois da análise.</p>'}
          ${placeholder('grafico-gauge', 'Gauge (etapa P4)', 90)}</div>
      </div>`;
    }
  };
  const statusTxt = s => ({ ok: 'concluído', rodando: 'rodando', erro: 'erro', pendente: 'pendente' }[s] || s);
  P.statusTxt = statusTxt;

  // ---------- Nova viagem ----------
  P.paginas['nova-viagem'] = {
    titulo: 'Nova viagem', icone: 'ti-plus', secao: 'Planejar', minEtapa: null,
    render() {
      const est = Object.entries(P.NOMES_ESTILO).map(([k, v]) => `<label><input type="checkbox" name="estilos" value="${k}"><span>${v}</span></label>`).join('');
      const pri = Object.entries(P.NOMES_PRIORIDADE).map(([k, v], i) => `<label><input type="radio" name="prioridade" value="${k}" ${i === 0 ? 'checked' : ''}><span>${v}</span></label>`).join('');
      const radio = (nome, itens) => itens.map(([v, t], i) => `<label><input type="radio" name="${nome}" value="${v}" ${(nome === 'distancia' ? v === 'fim_de_semana' : i === 0) ? 'checked' : ''}><span>${t}</span></label>`).join('');
      const num = '<span class="num"></span>';   // numeracao refeita conforme o tipo
      return `${cabecalho('Nova viagem', 'Responda o briefing e os agentes pesquisam.')}
      <form id="form-nova" class="card entra" autocomplete="off">
        <div class="form-grade">
          <div class="campo larga"><span class="rotulo-campo">Tipo</span><div class="opcoes pilulas" role="group" aria-label="Tipo de viagem">${radio('tipo', Object.entries(P.NOMES_TIPO))}</div></div>
          <div class="campo larga"><label for="f-nome">Nome da viagem</label><input type="text" id="f-nome" name="nome" maxlength="60" placeholder="ex.: feriado carnaval 2027" required><span class="dica">De 3 a 60 caracteres: letras, números, espaço ou hífen.</span></div>
          <div class="campo larga" data-so="viagem bate_volta"><span class="rotulo-campo">${num}Destino</span><div class="opcoes">${radio('modo', [['A', 'Já tenho um e quero planejar'], ['B', 'Quero sugestões'], ['C', 'Tenho um, mas quero comparar']])}</div>
            <input type="text" name="destino" id="f-destino" placeholder="Qual destino?" maxlength="80" style="max-width:380px"></div>
          <div class="campo"><label for="f-ini">${num}<span id="rot-ini">Data de ida</span></label><input type="date" id="f-ini" name="ini" required></div>
          <div class="campo" data-so="viagem"><label for="f-fim">Data de volta</label><input type="date" id="f-fim" name="fim" required></div>
          <div class="campo"><label for="f-pessoas">${num}Quantas pessoas</label><input type="number" id="f-pessoas" name="pessoas" min="1" max="20" value="2" required></div>
          <div class="campo"><label for="f-perfil">Perfil</label><select id="f-perfil" name="perfil"><option>casal</option><option>amigos</option><option>família</option><option>família com crianças</option><option>sozinho</option></select></div>
          <div class="campo"><label for="f-orc">${num}Orçamento total (R$)</label><input type="number" id="f-orc" name="orcamento" min="1" max="1000000" step="any" value="1500" required></div>
          <div class="campo" data-so="viagem bate_volta"><span class="rotulo-campo">${num}Transporte</span><div class="opcoes">${radio('transporte', [['carro', 'Uber ou carro alugado'], ['onibus', 'Ônibus'], ['aviao', 'Avião (Confins)']])}</div>
            <label class="marcar" id="l-onibus"><input type="checkbox" name="aceita_onibus"> Topo ir de ônibus também</label></div>
          <div class="campo larga" data-so="viagem"><span class="rotulo-campo">${num}Distância máxima</span><div class="opcoes">${radio('distancia', [['bate_volta', 'Bate-volta (até 2h)'], ['fim_de_semana', 'Fim de semana (até 4h)'], ['feriado', 'Feriado (até 7h)'], ['ferias', 'Férias (qualquer)']])}</div></div>
          <div class="campo larga"><span class="rotulo-campo">${num}Estilo (marque vários)</span><div class="opcoes">${est}</div></div>
          <div class="campo larga"><span class="rotulo-campo">${num}O que pesa mais</span><div class="opcoes">${pri}</div></div>
          <div class="campo larga" data-so="day_use"><label for="f-lugares">${num}Lugares que já tem em mente</label><textarea id="f-lugares" name="lugares" rows="3" maxlength="430" placeholder="Um por linha (opcional)"></textarea><span class="dica">Até 5 nomes. Eles entram no ranking.</span></div>
        </div>
        <div class="form-rodape">
          <button class="btn btn--destaque" type="submit" id="nova-enviar"><i class="ti ti-search"></i> <span id="nova-rotulo">${esc(P.rotuloAcao('Buscar destinos'))}</span></button>
          <span class="mudo pequeno">${P.estado.simulacao ? 'Simulação: a viagem fica em viagens-teste.' : 'Os agentes pesquisam na internet e consomem o limite do seu plano.'}</span>
        </div>
        <div id="nova-status" class="mt" aria-live="assertive"></div>
      </form>`;
    },
    depois(el) {
      const f = el.querySelector('#form-nova'), btn = el.querySelector('#nova-enviar'), status = el.querySelector('#nova-status');
      const campo = n => f.elements[n];
      campo('ini').min = campo('fim').min = new Date().toLocaleDateString('sv-SE');
      const ajusta = () => {
        const tipo = campo('tipo').value, dayUse = tipo === 'day_use';
        f.querySelectorAll('[data-so]').forEach(c => { c.hidden = !c.dataset.so.split(' ').includes(tipo); });
        f.querySelectorAll('.campo:not([hidden]) .num').forEach((n, i) => { n.textContent = `${i + 1}. `; });
        el.querySelector('#rot-ini').textContent = tipo === 'viagem' ? 'Data de ida' : 'Data';
        el.querySelector('#nova-rotulo').textContent = P.rotuloAcao(dayUse ? 'Buscar day use' : 'Buscar destinos');
        campo('fim').required = tipo === 'viagem';   // campo escondido nao pode travar o envio
        const semDestino = dayUse || campo('modo').value === 'B';
        campo('destino').hidden = semDestino; campo('destino').required = !semDestino;
        el.querySelector('#l-onibus').hidden = campo('transporte').value === 'onibus';
        if (campo('ini').value) campo('fim').min = campo('ini').value;
      };
      const erro = msg => { status.innerHTML = `<div class="aviso-caixa"><i class="ti ti-alert-triangle"></i><span>${esc(msg)}</span></div>`; };
      f.addEventListener('change', ajusta); ajusta();
      btn.disabled = enviando;
      f.addEventListener('submit', async e => {
        e.preventDefault();
        if (enviando) return;
        const estilos = [...f.querySelectorAll('[name=estilos]:checked')].map(x => x.value);
        if (!estilos.length) return erro('Marque pelo menos um estilo.');
        const tipo = campo('tipo').value;
        const corpo = {
          tipo, nome: campo('nome').value, ini: campo('ini').value,
          pessoas: Number(campo('pessoas').value), perfil: campo('perfil').value, orcamento: Number(campo('orcamento').value),
          estilos, prioridade: campo('prioridade').value
        };
        if (tipo === 'day_use') {
          const lugares = campo('lugares').value.split(/[\n;,]+/).map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean);
          if (lugares.length > 5) return erro('Informe no máximo 5 lugares.');
          if (lugares.some(x => x.length < 2 || x.length > 80)) return erro('Cada lugar deve ter de 2 a 80 caracteres.');
          if (lugares.length) corpo.lugares = lugares;
        } else {
          Object.assign(corpo, { modo: campo('modo').value, transporte: campo('transporte').value, aceita_onibus: campo('transporte').value !== 'onibus' && campo('aceita_onibus').checked });
          if (tipo === 'viagem') Object.assign(corpo, { fim: campo('fim').value, distancia: campo('distancia').value });
          if (corpo.modo !== 'B') corpo.destino = campo('destino').value.trim();
        }
        enviando = btn.disabled = true; status.innerHTML = '<p class="mudo">Enviando o briefing.</p>';
        try {
          const r = await P.post('/api/viagens', corpo);
          P.iniciada(r.slug, r.execucao);
          await P.abrirViagem(r.slug, 'destinos');
        } catch (err) { erro(err.message); btn.disabled = false; }
        finally { enviando = false; }
      });
    }
  };
  let enviando = false;   // evita criar a mesma viagem duas vezes

  // ---------- Destinos ----------
  // selecao de 1 ou 2 itens do ranking + POST .../escolher (Destinos e Day use)
  const selecionados = new Set();
  let selChave = null, confirmando = false, enviandoEscolha = false, erroEscolha = '';
  P.ligaEscolha = (el, d, c) => {   // c: { nomes, rota, um, dois, maximo }
    const chave = d.slug + '|' + c.rota;
    if (selChave !== chave) { selecionados.clear(); selChave = chave; confirmando = false; erroEscolha = ''; }
    const barra = el.querySelector('#barra-escolha');
    if (!barra) return;
    [...selecionados].forEach(n => { if (!c.nomes.includes(n)) selecionados.delete(n); });
    if (P.rodando(d.slug)) selecionados.clear();
    const atualiza = () => {
      el.querySelectorAll('[data-dest]').forEach(x => x.classList.toggle('selecionado', selecionados.has(x.dataset.dest)));
      el.querySelectorAll('[data-escolher]').forEach(b => {
        const sel = selecionados.has(b.dataset.escolher);
        b.textContent = sel ? 'Selecionado' : b.closest('.escolhido') ? 'Escolher de novo' : 'Escolher';
        b.setAttribute('aria-pressed', sel);
      });
      barra.hidden = !selecionados.size;
      const resumo = `${selecionados.size} de 2: ${[...selecionados].join(' e ')}`;
      const trava = enviandoEscolha ? 'disabled' : '';
      barra.innerHTML = confirmando
        ? `<div><b>Esta viagem já tem plano final.</b><div class="mudo pequeno">Pesquisar ${esc([...selecionados].join(' e '))} de novo substitui o plano. Uma cópia dos arquivos atuais fica guardada.</div></div>
           <div class="barra-botoes"><button class="btn" id="escolha-nao" type="button" ${trava}>Cancelar</button><button class="btn btn--destaque" id="escolha-refazer" type="button" ${trava}>${esc(P.rotuloAcao('Pesquisar de novo'))}</button></div>`
        : `<div><span class="mono">${esc(resumo)}</span>${erroEscolha ? `<div class="erro-txt pequeno">${esc(erroEscolha)}</div>` : ''}</div>
           <button class="btn btn--destaque" id="escolha-ok" type="button" ${trava}>${esc(P.rotuloAcao(selecionados.size > 1 ? c.dois : c.um))}</button>`;
    };
    const envia = async refazer => {
      if (enviandoEscolha) return;
      enviandoEscolha = true; erroEscolha = ''; atualiza();
      const corpo = { destinos: [...selecionados] };
      if (refazer) corpo.refazer = true;
      try {
        const r = await P.post(`/api/viagens/${encodeURIComponent(d.slug)}/escolher`, corpo);
        selecionados.clear(); confirmando = false; enviandoEscolha = false;
        P.iniciada(r.slug, r.execucao);
        await P.abrirViagem(r.slug, c.rota);
      } catch (err) {
        enviandoEscolha = false;
        confirmando = err.codigo === 'ja_pesquisada';
        if (!confirmando) { erroEscolha = err.message; P.toast(err.message); }
        atualiza();
      }
    };
    el.addEventListener('click', e => {
      if (e.target.closest('#escolha-ok')) return envia(false);
      if (e.target.closest('#escolha-refazer')) return envia(true);
      if (e.target.closest('#escolha-nao')) { confirmando = false; return atualiza(); }
      const b = e.target.closest('[data-escolher]'); if (!b || enviandoEscolha) return;
      const n = b.dataset.escolher;
      if (selecionados.has(n)) selecionados.delete(n);
      else if (selecionados.size >= 2) return P.toast(c.maximo);
      else selecionados.add(n);
      confirmando = false; erroEscolha = '';
      atualiza();
    });
    atualiza();
  };

  P.paginas['destinos'] = {
    titulo: 'Destinos', icone: 'ti-map-pin', secao: 'Planejar', minEtapa: 0,
    render(d) {
      const lista = (d.destinos || []).slice().sort((a, b) => a.pos - b.pos);
      const rodando = P.rodando(P.estado.slug);
      if (!lista.length && rodando) return cabecalho('Destinos') + vazio('ti-hourglass', 'Os agentes estão montando o ranking', 'Ele aparece aqui quando a busca terminar.');
      if (!lista.length && d.etapa === 0) return cabecalho('Destinos') + vazio('ti-map-search', 'A busca não gerou o ranking', 'O briefing está salvo. Você pode pedir a busca outra vez.', `<button class="btn primario" type="button" data-acao="buscar">${esc(P.rotuloAcao('Buscar de novo'))}</button>`);
      if (!lista.length) return cabecalho('Destinos') + vazio('ti-map-search', 'Nenhum destino ainda', 'Comece uma nova viagem para os agentes montarem o ranking.', '<a class="btn primario" href="#/nova-viagem">Nova viagem</a>');
      const nomes = { distancia: 'Distância', custo: 'Custo', estilo: 'Estilo', clima: 'Clima', variedade: 'Variedade' };
      const cards = lista.map(x => `
        <div class="card destino entra ${x.escolhido ? 'escolhido' : ''}" data-dest="${esc(x.nome)}">
          <div class="posicao">${esc(x.pos)}</div>
          <div>
            <h3>${esc(x.nome)} ${x.escolhido ? '<span class="pilula ok"><i class="ti ti-check"></i> escolhido</span>' : ''}</h3>
            <div class="mudo">${esc(x.distancia_texto || `${x.km} km / ${P.horas(x.minutos)}`)} · custo estimado <b style="color:var(--tinta)">${brl(x.custo)}</b> ${x.acima_do_teto ? '<span class="pilula perigo">acima do teto</span>' : ''}</div>
            <p style="margin:6px 0 0">${esc(x.motivo)}</p>
            <div class="notas">${Object.keys(nomes).map(k => { const v = x.notas ? x.notas[k] : null; return `<div class="nota-item">${nomes[k]} <b>${v == null ? '-' : esc(v)}</b><div class="barra"><span data-larg="${Number(v) * 10 || 0}"></span></div></div>`; }).join('')}</div>
          </div>
          <div class="destino-dir"><span class="rotulo">Nota final</span><span class="nota-final">${x.nota_final != null && !isNaN(x.nota_final) ? Number(x.nota_final).toFixed(1).replace('.', ',') : '-'}</span>
            <button class="btn ${x.escolhido ? '' : 'primario'}" data-escolher="${esc(x.nome)}" type="button" aria-pressed="false" ${rodando ? 'disabled' : ''}>${x.escolhido ? 'Escolher de novo' : 'Escolher'}</button></div>
        </div>`).join('');
      const desc = (d.destinos_descartados || []).length ? `<div class="card mt entra"><h3>Descartados na triagem</h3><ul class="lista">${d.destinos_descartados.map(x => `<li><i class="ti ti-x mudo"></i><span><b>${esc(x.nome)}</b> <span class="mudo">${esc(x.motivo)}</span></span></li>`).join('')}</ul></div>` : '';
      return `${cabecalho('Destinos', `${lista.length} destinos no ranking. Escolha até 2 para seguir.`)}${cards}${desc}
        <div class="barra-acao" id="barra-escolha" role="region" aria-label="Destinos selecionados" hidden></div>`;
    },
    depois(el, d) {
      requestAnimationFrame(() => el.querySelectorAll('.barra > span[data-larg]').forEach(s => s.style.width = s.dataset.larg + '%'));
      P.ligaEscolha(el, d, { nomes: (d.destinos || []).map(x => x.nome), rota: 'destinos', um: 'Pesquisar este destino', dois: 'Pesquisar os 2 destinos', maximo: 'Escolha no máximo 2 destinos.' });
    }
  };

  // ---------- Viagens salvas ----------
  P.paginas['viagens-salvas'] = {
    titulo: 'Viagens salvas', icone: 'ti-bookmarks', secao: 'Salvas', minEtapa: null,
    render() {
      const v = P.estado.viagens;
      if (!v.length) return cabecalho('Viagens salvas') + vazio('ti-suitcase', 'Nenhuma viagem salva', 'Quando você planejar uma viagem, ela aparece aqui.', '<a class="btn primario" href="#/nova-viagem">Nova viagem</a>');
      return `${cabecalho('Viagens salvas', `${v.length} viagem(ns) salva(s)`)}<div class="grade g3">${v.map(x => {
        const et = x.etapa;
        return `<button class="card card--clicavel entra" style="text-align:left" data-abrir="${esc(x.slug)}" type="button">
          <span class="rotulo">${esc(x.slug)}</span><span class="display-m" style="display:block;margin:var(--e-3) 0">${esc(x.destino_escolhido || x.nome)}</span>
          <div class="mudo">${x.datas ? P.data(x.datas[0]) + (x.datas[1] !== x.datas[0] ? ' a ' + P.data(x.datas[1]) : '') : x.sem_dados ? 'Sem dados.json' : 'Datas a definir'}${x.pessoas ? ' · ' + esc(x.pessoas) + ' pessoas' : ''}</div>
          <div class="h3" style="margin:var(--e-3) 0 var(--e-1)">${x.custo != null ? brl(x.custo) : '-'}</div>
          <div class="meta">${et != null ? `<span class="pilula">Etapa ${esc(et)}: ${P.etapaNome(x.tipo, et)}</span>` : '<span class="pilula aviso">sem dados</span>'}${x.slug === P.estado.slug ? '<span class="pilula ok">ativa</span>' : ''}${x.rodando ? '<span class="pilula aviso">agentes rodando</span>' : ''}${x.tipo && x.tipo !== 'viagem' ? `<span class="pilula">${esc(P.NOMES_TIPO[x.tipo] || x.tipo)}</span>` : ''}${x.teste ? '<span class="pilula">teste</span>' : ''}</div>
        </button>`;
      }).join('')}</div>`;
    },
    depois(el) {
      el.addEventListener('click', e => { const b = e.target.closest('[data-abrir]'); if (b) { P.trocarViagem(b.dataset.abrir); location.hash = '#/visao-geral'; } });
    }
  };
})();
