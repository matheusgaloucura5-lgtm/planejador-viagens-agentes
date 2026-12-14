'use strict';
/* Pagina: Day use. Vale para tipo day_use (com escolha) e para day_use.origem "destino" numa viagem (so leitura).
   Contrato: painel/DADOS.md, "Day use". Todo texto vem de dados: passa por P.esc; links so http(s). */
(function () {
  const { esc, brl, vazio, cabecalho } = P;
  const TIPOS = { pousada: 'Pousada', hotel_fazenda: 'Hotel-fazenda', clube: 'Clube', sitio: 'Sítio', parque: 'Parque', resort: 'Resort' };
  const INCLUI = { piscina: 'Piscina', almoco: 'Almoço', cafe: 'Café', bebidas: 'Bebidas', cachoeira: 'Cachoeira', trilha: 'Trilha', area_kids: 'Área kids', quarto: 'Quarto', estacionamento: 'Estacionamento' };

  const num = v => typeof v === 'number' && isFinite(v);
  const dec = v => num(v) ? v.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : '-';
  const preco = v => v === 0 ? 'Grátis' : brl(v);
  const estrela = c => c ? '<span class="pilula" title="Lugar que você citou">★ citado</span>' : '';
  const escolhido = o => o.escolhido ? '<span class="pilula ok"><i class="ti ti-check" aria-hidden="true"></i> escolhido</span>' : '';

  function abre(o, data) {
    const quando = data ? ' em ' + P.data(data) : ' na data';
    if (o.abre_na_data === true) return `<span class="pilula ok">abre${esc(quando)}</span>`;
    if (o.abre_na_data === false) return `<span class="pilula perigo">não abre${esc(quando)}</span>`;
    return '<span class="pilula aviso">confirmar se abre</span>';
  }
  function reserva(o) {
    const r = o.reserva || {};
    return [r.precisa === true ? 'Precisa reservar' : r.precisa === false ? 'Não precisa reservar' : 'Reserva a confirmar',
      r.antecedencia ? 'antecedência: ' + r.antecedencia : null, r.vagas_limitadas ? 'vagas limitadas' : null,
      o.reservar_ate ? 'reservar até ' + P.data(o.reservar_ate) : null].filter(Boolean).join(' · ');
  }
  function avaliacao(o) {
    const a = o.avaliacao || {};
    if (!num(a.nota)) return 'sem avaliação';
    return `${dec(a.nota)} de 5${num(a.quantidade) ? ` · ${a.quantidade.toLocaleString('pt-BR')} avaliações` : ''}${a.fonte ? ' · ' + a.fonte : ''}`;
  }
  function regras(o) {
    const r = o.regras || {}, sn = (v, sim, nao) => v === true ? sim : v === false ? nao : null;
    return [sn(r.levar_comida, 'Pode levar comida', 'Não pode levar comida'), sn(r.pets, 'Aceita pets', 'Não aceita pets'),
      sn(r.levar_toalha, 'Levar toalha', 'Não precisa levar toalha'), num(r.idade_minima) ? `Idade mínima: ${r.idade_minima}` : null, r.obs].filter(Boolean).join(' · ');
  }

  // usa os links do ranking; sem eles, monta pelo ponto ou pelo nome (sem origem, para o endereco de casa nao sair daqui)
  const busca = o => [o.nome, o.cidade, 'MG'].filter(Boolean).join(', ');
  function botoes(o) {
    const b = (u, icone, texto) => P.url(u) ? `<a class="btn pequeno" href="${P.url(u)}" target="_blank" rel="noopener noreferrer"><i class="ti ${icone}" aria-hidden="true"></i> ${texto}</a>` : '';
    const h = b(o.link_mapa, 'ti-map-pin', 'Ver no mapa') + b(o.rota_maps, 'ti-route', 'Como chegar') + b(o.rota_waze || (num(o.lat) != null && num(o.lon) != null ? `https://waze.com/ul?ll=${o.lat},${o.lon}&navigate=yes` : ''), 'ti-navigation', 'Waze');
    return h ? `<div class="botoes-mapa">${h}</div>` : P.botoesMapa({ ponto: o, busca: busca(o) });
  }

  // endereco de rodovia ("BR-040, km 477") cairia em qualquer ponto da estrada: so vale o nome
  function mini(d, o) {
    const casa = d.day_use.origem !== 'destino';
    const rua = String(o.endereco || '').replace(/,?\s*CEP.*$/i, '');
    const consultas = [[o.nome.replace(/\([^)]*\)/g, '').trim(), o.cidade]];
    if (rua && !/a confirmar|\b(BR|MG)-?\d|\bkm\b/i.test(rua)) consultas.push([rua]);
    return {
      nome: o.nome, nota: num(o.nota_final) ? 'nota ' + dec(o.nota_final) : null,
      origem: casa ? P.miniCasa(d) : P.miniBase(d, o.nome),
      km: num(o.km) ? o.km : null, raioKm: num(o.km) ? o.km * 1.1 + 3 : 80, rota: casa ? o.rota_maps : null,
      destino: { lat: o.lat, lon: o.lon, consultas: consultas.map(p => p.filter(Boolean).join(', ') + ', MG, Brasil') }
    };
  }

  function card(d, fotos, o, podeEscolher, rodando) {
    const du = d.day_use, casa = du.origem !== 'destino';
    const fato = (rot, html) => html ? `<div><dt>${rot}</dt><dd>${html}</dd></div>` : '';
    const inclui = (o.inclui || []).map(i => `<span class="pilula">${esc(INCLUI[i] || i)}</span>`).join('');
    const porPessoa = [num(o.preco_adulto) ? `adulto ${preco(o.preco_adulto)}` : null,
      num(o.preco_crianca) ? `criança ${preco(o.preco_crianca)}${o.crianca_faixa ? ` (${o.crianca_faixa})` : ''}` : o.crianca_faixa].filter(Boolean).join(' · ');
    const dist = [num(o.km) ? `${o.km.toLocaleString('pt-BR')} km` : null, num(o.minutos) ? `${P.horas(o.minutos)} de ida` : null, casa ? null : 'a partir da hospedagem'].filter(Boolean).join(' · ');
    const extra = `<dl class="fatos">
        ${fato('Nota final', num(o.nota_final) ? `<b>${dec(o.nota_final)}</b> de 10` : '')}
        ${fato('Avaliação', esc(avaliacao(o)))}
        ${fato('Distância', esc(dist))}
        ${fato('Por pessoa', esc(porPessoa))}
        ${fato('Sobre o preço', esc(o.preco_obs))}
        ${fato('Na data', abre(o, du.data))}
        ${fato('Funcionamento', esc(o.funcionamento))}
        ${fato('Reserva', esc(reserva(o)))}
        ${fato('Inclui', (inclui ? `<div class="meta">${inclui}</div>` : '<span class="amarelo">confirmar</span>') + (o.inclui_obs ? `<div class="mudo">${esc(o.inclui_obs)}</div>` : ''))}
        ${fato('Não inclui', esc((o.nao_inclui || []).join(' · ')))}
        ${fato('Regras', esc(regras(o)))}
      </dl>
      ${o.motivo ? `<p class="mudo pequeno" style="margin:0">${esc(o.motivo)}</p>` : ''}
      ${(o.alertas || []).map(a => `<div class="amarelo pequeno"><i class="ti ti-alert-triangle" aria-hidden="true"></i> ${esc(a)}</div>`).join('')}
      ${P.url(o.link) ? `<div class="pequeno">${P.link(o.link, 'Fonte da pesquisa')}</div>` : ''}
      ${podeEscolher ? `<div><button class="btn ${o.escolhido ? '' : 'primario'}" type="button" data-escolher="${esc(o.nome)}" aria-pressed="false" ${rodando ? 'disabled' : ''}>${o.escolhido ? 'Escolher de novo' : 'Escolher'}</button></div>` : ''}`;
    const total = num(o.total_grupo) ? preco(o.total_grupo) : '<span class="mudo">sem preço</span>';
    return P.card({
      tipo: 'day_use', nome: o.nome, dest: podeEscolher ? o.nome : null, classe: o.escolhido ? 'escolhido' : '',
      marcas: `<span class="pilula ind">${esc(o.pos)}º lugar</span>${estrela(o.citado)}${escolhido(o)}<span class="pilula">${esc([TIPOS[o.tipo] || o.tipo, o.cidade].filter(Boolean).join(' · '))}</span>`,
      preco: `<div><div class="preco" style="margin:0">${total} ${P.statusPreco(o.preco_status)}</div>
        <div class="mudo pequeno">entradas do grupo · com combustível: <b>${num(o.custo_total) ? brl(o.custo_total) : 'a confirmar'}</b>${num(o.combustivel) ? ` (${brl(o.combustivel)} de combustível)` : ''}</div></div>`,
      endereco: o.endereco, lugar: { ponto: o, busca: busca(o) }, botoes: botoes(o), extra,
      mini: mini(d, o),
      foto: P.fotoDe(fotos, 'day_use', o.nome), tituloOnde: 'Onde comprar', links: o.onde_comprar
    });
  }

  function resumo(lista) {
    const linhas = lista.map(o => `<tr class="${o.escolhido ? 'escolhido' : ''}">
      <td class="titulo"><b>${esc(o.pos)}º ${esc(o.nome)}</b> ${estrela(o.citado)} ${escolhido(o)}</td>
      <td class="num" data-rot="Nota">${dec(o.nota_final)}</td>
      <td class="num" data-rot="Entradas">${num(o.total_grupo) ? preco(o.total_grupo) : '-'}</td>
      <td class="num" data-rot="Com combustível">${num(o.custo_total) ? brl(o.custo_total) : '-'}</td>
      <td data-rot="Na data">${abre(o, null)}</td>
      <td class="num" data-rot="Avaliação">${o.avaliacao && num(o.avaliacao.nota) ? dec(o.avaliacao.nota) + ' de 5' : '-'}</td></tr>`).join('');
    return `<div class="card entra"><h3>Ranking</h3><div class="tabela-rolagem"><table class="vira-cards du-resumo"><thead><tr><th>Lugar</th><th class="num">Nota</th><th class="num">Entradas do grupo</th><th class="num">Com combustível</th><th>Na data</th><th class="num">Avaliação</th></tr></thead><tbody>${linhas}</tbody></table></div></div>`;
  }

  function complementos(du) {
    const outras = (du.outras_opcoes || []).map(x => `<li><i class="ti ti-map-pin mudo" aria-hidden="true"></i><span style="flex:1"><b>${esc(x.nome)}</b> <span class="mudo">${esc([x.cidade, num(x.minutos) ? P.horas(x.minutos) : null, num(x.total_grupo) ? preco(x.total_grupo) : null, x.motivo].filter(Boolean).join(' · '))}</span></span>${P.link(x.link, 'Ver')}</li>`).join('');
    const conf = (du.confirmar_preco || []).map(c => `<li><i class="ti ti-circle-dashed mudo" aria-hidden="true"></i><span style="flex:1">${esc(c.nome)}</span>${P.contatoHtml(c.contato)}${P.link(c.link, 'Conferir')}</li>`).join('');
    const fontes = (du.fontes || []).map(f => `<li><i class="ti ti-link mudo" aria-hidden="true"></i><span style="flex:1">${P.link(f.url, f.rotulo || 'Fonte') || esc(f.rotulo)}</span><span class="mudo mono">${f.consultado_em ? esc(P.data(f.consultado_em)) : ''}</span></li>`).join('');
    const bloco = (t, l) => l ? `<div class="card mt entra"><h3>${t}</h3><ul class="lista">${l}</ul></div>` : '';
    return bloco('Outras opções', outras) + bloco('Confirmar preço', conf) + bloco('Fontes', fontes);
  }

  P.paginas['day-use'] = {
    titulo: 'Day use', icone: 'ti-pool', secao: 'Planejar', minEtapa: 0,
    render(d) {
      const du = d.day_use, eDayUse = P.tipoDe(d) === 'day_use', lista = P.dayUseOpcoes(d);
      const rodando = P.rodando(P.estado.slug);
      if (!du) {
        if (!eDayUse) return cabecalho('Day use') + vazio('ti-pool', 'Nenhum day use pesquisado', 'Esta viagem não tem opções de day use. Para escolher um lugar perto de casa, crie uma viagem do tipo Day use.', '<a class="btn primario" href="#/nova-viagem">Nova viagem</a>');
        if (rodando) return cabecalho('Day use') + vazio('ti-hourglass', 'Os agentes estão montando o ranking', 'Ele aparece aqui quando a busca terminar.');
        return cabecalho('Day use') + vazio('ti-pool', 'A busca não gerou o ranking', 'O briefing está salvo. Você pode pedir a busca outra vez.', `<button class="btn primario" type="button" data-acao="buscar">${esc(P.rotuloAcao('Buscar de novo'))}</button>`);
      }
      if (!lista.length) return cabecalho('Day use') + vazio('ti-pool', 'Nenhum lugar relevante', du.aviso || 'A pesquisa não encontrou opções que valham a pena.') + complementos(du);
      const casa = du.origem !== 'destino';
      const sub = [`${lista.length} ${lista.length > 1 ? 'opções' : 'opção'}`, casa ? 'saindo de casa' : 'no destino', du.data ? P.data(du.data) : null,
        eDayUse ? 'escolha até 2' : null].filter(Boolean).join(' · ');
      return `${cabecalho('Day use', sub)}
        ${du.aviso ? `<div class="aviso-caixa entra" style="margin-bottom:var(--calha)"><i class="ti ti-info-circle" aria-hidden="true"></i><span>${esc(du.aviso)}</span></div>` : ''}
        ${resumo(lista)}
        <div class="itens mt" id="cards-dayuse"><div class="esqueleto"></div></div>
        ${complementos(du)}
        ${eDayUse ? '<div class="barra-acao" id="barra-escolha" role="region" aria-label="Lugares selecionados" hidden></div>' : ''}`;
    },
    async depois(el, d) {
      const alvo = el.querySelector('#cards-dayuse'), lista = P.dayUseOpcoes(d);
      if (!alvo) return;
      const pode = P.tipoDe(d) === 'day_use', rodando = P.rodando(d.slug);
      await P.preencheCards(alvo, d, fotos => lista.map(o => card(d, fotos, o, pode, rodando)));
      if (pode && alvo.isConnected) P.ligaEscolha(el, d, { nomes: lista.map(o => o.nome), rota: 'day-use', um: 'Planejar este day use', dois: 'Planejar os 2 lugares', maximo: 'Escolha no máximo 2 lugares.' });
    }
  };
})();
