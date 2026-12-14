'use strict';
/* Paginas: Hospedagem, Transporte, Roteiro, Eventos */
(function () {
  const { esc, brl, vazio, placeholder, cabecalho } = P;
  const FAIXAS = { economica: 'Econômica', custo_beneficio: 'Custo-benefício', especial: 'Especial' };

  // ---------- Hospedagem ----------
  P.paginas['hospedagem'] = {
    titulo: 'Hospedagem', icone: 'ti-bed', secao: 'Pesquisa', minEtapa: 2,
    render(d) {
      const h = d.hospedagem;
      if (!h || !(h.opcoes || []).length) return cabecalho('Hospedagem') + vazio('ti-bed', 'Hospedagem ainda não pesquisada', 'Escolha um destino para o agente de hospedagem rodar.');
      const ind = P.indicadas(d);
      const outras = h.opcoes.filter(o => !ind.some(i => i.o === o));
      const lista = ['economica', 'custo_beneficio', 'especial'].map(f => {
        const os = outras.filter(o => o.faixa === f);
        return os.length ? `<h4 class="rotulo faixa-titulo">${FAIXAS[f]}</h4><ul class="linhas-hosp">${os.map(o => P.linhaHospedagem(d, o)).join('')}</ul>` : '';
      }).join('');
      const conf = (h.confirmar_preco || []).map(c => `<li><i class="ti ti-circle-dashed mudo"></i><span style="flex:1">${esc(c.nome)}</span>${P.link(c.link, 'Conferir')}</li>`).join('');
      return `${cabecalho('Hospedagem', `${h.noites || '?'} noites${h.teto_referencia ? ` · referência ${brl(h.teto_referencia)} (${h.teto_referencia_obs || ''})` : ''}`)}
        <div class="card entra"><span class="rotulo">Melhor região para ficar</span><p class="h3" style="margin:var(--e-2) 0 0">${esc(h.regiao)}</p></div>
        <div class="itens mt" id="cards-hosp"><div class="esqueleto"></div></div>
        ${lista ? `<div class="card mt entra"><h3>${ind.length ? 'Outras opções pesquisadas' : 'Opções pesquisadas'}</h3>${lista}</div>` : ''}
        <div class="grade g2 mt">
          ${conf ? `<div class="card entra"><h3>Confirmar preço</h3><ul class="lista">${conf}</ul></div>` : ''}
          ${(h.alertas || []).length ? `<div class="card entra"><h3>Alertas</h3><ul class="lista">${h.alertas.map(a => `<li><i class="ti ti-alert-triangle amarelo"></i><span>${esc(a)}</span></li>`).join('')}</ul></div>` : ''}
        </div>
        ${h.aviso ? `<p class="mudo pequeno mt">${esc(h.aviso)}${h.consulta ? ' Consulta em ' + P.data(h.consulta, { day: '2-digit', month: '2-digit', year: 'numeric' }) + '.' : ''}</p>` : ''}`;
    },
    depois(el, d) {
      P.preencheCards(el.querySelector('#cards-hosp'), d, fotos => P.indicadas(d).map(i => P.cardHospedagem(d, fotos, i.o, i.selo)));
    }
  };

  // ---------- Transporte ----------
  P.paginas['transporte'] = {
    titulo: 'Transporte', icone: 'ti-car', secao: 'Pesquisa', minEtapa: 2,
    render(d) {
      const t = d.transporte;
      if (!t || !(t.opcoes || []).length) return cabecalho('Transporte') + vazio('ti-car', 'Transporte ainda não pesquisado', 'Escolha um destino para o agente de transporte rodar.');
      const linhas = t.opcoes.map(o => `<tr class="${o.tipo === t.recomendado ? 'destacada' : ''}">
        <td class="titulo"><b>${esc(o.nome || o.tipo)}</b> ${o.tipo === t.recomendado ? '<span class="pilula ok">recomendado</span>' : ''}${o.viavel === false ? ' <span class="pilula perigo">inviável</span>' : ''}
          <div class="mudo pequeno">${(o.pros || []).slice(0, 2).map(esc).join(' · ')}</div></td>
        <td class="num" data-rot="Total"><div>${o.total != null ? brl(o.total) : '-'}<div class="mudo pequeno">${o.total_min != null && o.total_min !== o.total_max ? P.faixa(o.total_min, o.total_max) : ''}</div></div></td>
        <td class="num" data-rot="Tempo por trecho">${o.tempo_min != null ? P.horas(o.tempo_min) : '-'}</td><td data-rot="Preço">${P.statusPreco(o.preco_status)}</td>
        <td class="mudo pequeno longo" data-rot="Contras">${(o.contras || []).slice(0, 2).map(esc).join(' · ')}</td></tr>`).join('');
      const loc = (t.locomocao_destino || []).map(l => `<tr><td class="titulo">${esc(l.trecho)}</td><td data-rot="Modo">${esc(String(l.modo || '').replace('_', '/'))}</td><td class="num" data-rot="Custo">${P.faixa(l.custo_min, l.custo_max)}</td><td data-rot="Preço">${P.statusPreco(l.preco_status)}</td><td class="mudo longo" data-rot="Conta">${esc(l.conta)}</td></tr>`).join('');
      const c = t.combustivel;
      return `${cabecalho('Transporte', t.rota ? `${t.rota}` : '')}
        <div class="grade">
          <div class="card entra"><h3>Comparação, ida e volta</h3><div class="tabela-rolagem"><table class="vira-cards"><thead><tr><th>Opção</th><th class="num">Total</th><th class="num">Tempo por trecho</th><th>Preço</th><th>Contras</th></tr></thead><tbody>${linhas}</tbody></table></div></div>
          <div class="card entra"><h3>Total ida e volta</h3>${placeholder('grafico-transporte', 'Gráfico de barras (etapa P4)', 220)}</div>
        </div>
        ${t.recomendacao_texto ? `<div class="card mt entra"><span class="rotulo">Recomendação</span><p style="margin:6px 0 0">${esc(t.recomendacao_texto)}</p>${c ? `<p class="mudo pequeno" style="margin:10px 0 0">Combustível: ${esc(c.km_total)} km · ${esc(String(c.consumo_kml).replace('.', ','))} km/l · ${brl(c.preco_litro)}/l = <b>${brl(c.custo)}</b> ${P.statusPreco(c.preco_status)}</p>` : ''}</div>` : ''}
        ${loc ? `<div class="card mt entra"><h3>Locomoção no destino (Uber, 99, táxi)</h3><div class="tabela-rolagem"><table class="vira-cards"><thead><tr><th>Trecho</th><th>Modo</th><th class="num">Custo</th><th>Preço</th><th>Conta</th></tr></thead><tbody>${loc}</tbody></table></div></div>` : ''}
        ${t.aviso ? `<p class="mudo pequeno mt">${esc(t.aviso)}</p>` : ''}`;
    }
  };

  // ---------- Roteiro ----------
  const CHUVA = { baixo: ['ok', 'chuva baixa'], medio: ['aviso', 'chuva média'], alto: ['perigo', 'chuva alta'] };
  P.detalheRoteiro = (data, periodo) => {
    const r = ((P.estado.dados || {}).roteiro || []).find(x => x.data === data && x.periodo === periodo);
    if (!r) return;
    const ch = CHUVA[r.chuva_nivel];
    document.getElementById('det-corpo').innerHTML = `<div class="modal-det">
      <button class="btn-icone fechar" type="button" data-fechar aria-label="Fechar"><i class="ti ti-x"></i></button>
      <span class="rotulo">${esc(P.diaSemana(r.data))}, ${P.data(r.data)} · ${esc(P.PERIODOS[r.periodo])}</span>
      <h2 id="det-titulo">${esc(r.atividade)}</h2>
      <div class="meta">${r.horario ? `<span class="pilula"><i class="ti ti-clock"></i> ${esc(r.horario)}</span>` : ''}${r.local ? `<span class="pilula"><i class="ti ti-map-pin"></i> ${esc(r.local)}</span>` : ''}
        ${ch ? `<span class="pilula ${ch[0]}"><i class="ti ti-cloud-rain"></i> ${ch[1]}</span>` : ''}${r.precisa_reservar ? '<span class="pilula aviso"><i class="ti ti-calendar-check"></i> reservar</span>' : ''}</div>
      <div><span class="rotulo">Custo (casal)</span><div class="kpi-num">${brl(r.custo)}</div>
        ${(r.itens || []).length ? `<ul class="lista mt">${r.itens.map(i => `<li><span style="flex:1">${esc(i.nome)}</span><b>${brl(i.custo)}</b></li>`).join('')}</ul>` : ''}</div>
      <div class="aviso-caixa"><i class="ti ti-umbrella"></i><span><b>Plano B de chuva.</b> ${esc(r.plano_b || 'Sem plano B definido.')}</span></div></div>`;
    P.modal('det-modal', true);
  };

  P.paginas['roteiro'] = {
    titulo: 'Roteiro', icone: 'ti-route', secao: 'Pesquisa', minEtapa: 2,
    render(d) {
      const r = d.roteiro || [];
      if (!r.length) return cabecalho('Roteiro') + vazio('ti-route', 'Roteiro ainda não montado', 'Escolha um destino para o agente de roteiro rodar.');
      const dias = [...new Set(r.map(x => x.data))].sort();
      const total = r.reduce((s, x) => s + (x.custo || 0), 0);
      const cards = dias.map(dia => {
        const doDia = r.filter(x => x.data === dia), soma = doDia.reduce((s, x) => s + (x.custo || 0), 0);
        return `<div class="card dia entra"><h3><span>${esc(P.diaSemana(dia))}, ${P.data(dia)}</span><span class="mudo">${brl(soma)}</span></h3>
          <div class="periodos">${['manha', 'tarde', 'noite'].map(p => { const c = doDia.find(x => x.periodo === p); if (!c) return `<div class="periodo-cel"><span class="rotulo">${P.PERIODOS[p]}</span><p class="mudo">Livre</p></div>`;
            const ch = CHUVA[c.chuva_nivel]; return `<button class="periodo-cel" type="button" data-dia="${esc(c.data)}" data-per="${p}"><span class="rotulo"><span>${P.PERIODOS[p]}</span><span>${brl(c.custo)}</span></span><p>${esc(c.atividade)}</p>${ch ? `<span class="pilula ${ch[0]}" style="justify-self:start">${ch[1]}</span>` : ''}</button>`; }).join('')}</div></div>`;
      }).join('');
      return `${cabecalho('Roteiro', `${dias.length} dias · ${brl(total)} em passeios e alimentação (casal). Clique num período para ver o detalhe.`)}
        <div class="grade g2">
          <div class="card entra"><h3>Dia × período <small>custo ou chuva</small></h3>
            <div class="alternancia no-print" id="alternar-heatmap" role="group" aria-label="Modo do heatmap"><button type="button" class="ativo" data-modo="custo">Custo</button><button type="button" data-modo="chuva">Chuva</button></div>
            <div class="mt">${placeholder('heatmap-roteiro', 'Heatmap entra na etapa P4', 190)}</div></div>
          <div class="card entra"><h3>Blocos 3D <small>arraste para girar</small></h3>${placeholder('blocos-3d', 'Blocos 3D entram na etapa P4', 240)}</div>
        </div>
        <div class="dias mt">${cards}</div>
        <h2 class="secao-titulo">Passeios e restaurantes</h2>
        <div class="itens" id="cards-passeios"><div class="esqueleto"></div></div>`;
    },
    depois(el, d) {
      P.preencheCards(el.querySelector('#cards-passeios'), d, fotos => P.cardsPasseios(d, fotos));
      el.addEventListener('click', e => { const b = e.target.closest('[data-dia]'); if (b) P.detalheRoteiro(b.dataset.dia, b.dataset.per); });
      const alt = el.querySelector('#alternar-heatmap');
      if (alt) alt.addEventListener('click', e => {
        const b = e.target.closest('button[data-modo]'); if (!b) return;
        alt.querySelectorAll('button').forEach(x => x.classList.toggle('ativo', x === b));
        document.dispatchEvent(new CustomEvent('heatmap:modo', { detail: { modo: b.dataset.modo } }));  // dev-graficos escuta
      });
    }
  };

  // ---------- Eventos ----------
  P.paginas['eventos'] = {
    titulo: 'Eventos', icone: 'ti-calendar-event', secao: 'Pesquisa', minEtapa: 2,
    render(d) {
      const ev = (d.eventos || []).slice().sort((a, b) => String(a.inicio).localeCompare(String(b.inicio)));
      const busca = (d.eventos_busca || []).map(b => `<li><i class="ti ti-search mudo"></i>${P.link(b.link, b.nome)}</li>`).join('');
      const fora = (d.eventos_fora_da_viagem || []).map(f => `<li><i class="ti ti-calendar-off mudo"></i><span style="flex:1"><b>${esc(f.nome)}</b> <span class="mudo">${esc(f.motivo || '')}</span></span>${P.link(f.link, 'Ver')}</li>`).join('');
      const extras = `${busca ? `<div class="card mt entra"><h3>Onde acompanhar a agenda</h3><ul class="lista">${busca}</ul></div>` : ''}${fora ? `<div class="card mt entra"><h3>Achados fora das datas</h3><ul class="lista">${fora}</ul></div>` : ''}`;
      if (!ev.length) return `${cabecalho('Eventos', 'Calendário por dia, com destaques e o que comprar antes.')}
        ${vazio('ti-calendar-off', d.eventos_status === 'agenda_nao_divulgada' ? 'Agenda ainda não divulgada' : 'Nenhum evento nas datas', d.eventos_obs || 'Nenhum evento confirmado nas datas da viagem. Volte a conferir mais perto da data.')}${extras}`;
      return `${cabecalho('Eventos', `${ev.length} evento(s) nas datas da viagem`)}<div class="itens" id="cards-eventos"><div class="esqueleto"></div></div>${extras}`;
    },
    depois(el, d) {
      const ev = (d.eventos || []).slice().sort((a, b) => String(a.inicio).localeCompare(String(b.inicio)));
      P.preencheCards(el.querySelector('#cards-eventos'), d, fotos => ev.map(e => P.cardEvento(d, fotos, e)));
    }
  };
})();
