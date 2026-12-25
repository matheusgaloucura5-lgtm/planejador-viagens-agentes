'use strict';
/* Pagina: Comprar e reservar. Regras de agrupamento em painel/DADOS.md. */
(function () {
  const { esc, vazio, cabecalho } = P;

  const chaveFeito = (grupo, nome) => `painel.feito.${P.estado.slug}|${grupo}|${nome}`;
  const memoria = {};   // usada quando o navegador bloqueia o localStorage
  const feito = k => { try { return localStorage.getItem(k) === '1'; } catch (e) { return !!memoria[k]; } };
  const marca = (k, v) => { memoria[k] = v; try { if (v) localStorage.setItem(k, '1'); else localStorage.removeItem(k); } catch (e) {} };

  // cada tarefa: { nome, titulo, opcoes: [{ nome, links, ate }] }; varias opcoes = escolhe-se uma
  function grupos(d) {
    const t = d.transporte || {}, um = (nome, x) => ({ nome, titulo: nome, opcoes: [{ links: x.onde_comprar, ate: x.reservar_ate }] });
    const varias = (chave, titulo, lista) => lista.length === 1 ? um(lista[0].nome, lista[0])
      : { nome: chave, titulo, opcoes: lista.map(x => ({ nome: x.nome, links: x.onde_comprar, ate: x.reservar_ate })) };

    const hosp = P.indicadas(d).map(i => i.o);
    const recomendadas = (t.opcoes || []).filter(o => o.tipo === t.recomendado);
    const transporte = recomendadas.length ? [varias('transporte', 'Transporte (escolher 1)', recomendadas.map(o => Object.assign({}, o, { nome: o.nome || o.tipo })))] : [];
    (t.locomocao_destino || []).filter(l => (l.onde_comprar || []).length).forEach(l => transporte.push(um(l.trecho, l)));

    const passeios = new Map(), restaurantes = new Map();
    (d.roteiro || []).forEach(r => (r.compras || []).forEach(c => {
      if (gratuito(c.onde_comprar)) return;   // nada a comprar
      const m = c.categoria === 'restaurante' ? restaurantes : passeios;
      if (!m.has(c.item)) m.set(c.item, um(c.item, c));
    }));

    // o day use escolhido aparece so no grupo dele, nao de novo em Passeios
    const du = P.dayUseEscolhidos(d);
    du.forEach(o => [...passeios.keys()].forEach(k => { if (P.nomeNorm(k) === P.nomeNorm(o.nome)) passeios.delete(k); }));

    const lista = [
      { id: 'hospedagem', nome: 'Hospedagem', icone: 'ti-bed', vazio: 'Nenhuma hospedagem indicada ainda.', tarefas: hosp.length ? [{ ...varias('hospedagem', '', hosp), nome: 'hospedagem', titulo: hosp.length > 1 ? 'Reservar a hospedagem (escolher 1)' : hosp[0].nome }] : [] },
      { id: 'transporte', nome: 'Transporte', icone: 'ti-car', vazio: 'Nada de transporte para comprar.', tarefas: transporte },
      { id: 'passeios', nome: 'Passeios', icone: 'ti-camera', vazio: 'Nenhum ingresso no roteiro.', tarefas: [...passeios.values()] },
      { id: 'eventos', nome: 'Eventos', icone: 'ti-calendar-event', vazio: 'Nenhum evento para comprar.', tarefas: (d.eventos || []).filter(e => (e.onde_comprar || []).length).map(e => um(e.nome, e)) },
      { id: 'restaurantes', nome: 'Restaurantes', icone: 'ti-tools-kitchen-2', vazio: 'Nenhum restaurante para reservar.', tarefas: [...restaurantes.values()] }
    ];
    if (d.day_use) lista.unshift({ id: 'dayuse', nome: 'Day use', icone: 'ti-pool', vazio: 'Nenhum lugar escolhido ainda.', tarefas: du.filter(o => !gratuito(o.onde_comprar)).map(o => um(o.nome, o)) });
    // grupos que o tipo da viagem nao tem so aparecem se houver algo neles
    const tipo = P.tipoDe(d), fica = tipo === 'day_use' ? ['dayuse', 'transporte'] : tipo === 'bate_volta' ? ['dayuse', 'transporte', 'passeios', 'eventos', 'restaurantes'] : null;
    return fica ? lista.filter(g => g.tarefas.length || fica.includes(g.id)) : lista;
  }

  // prazo dentro das datas da viagem = comprar na hora
  function prazoTexto(ate, datas) {
    if (!ate) return 'sem prazo definido';
    const dm = P.data(ate, { day: '2-digit', month: '2-digit' });
    return datas && ate >= datas[0] && ate <= datas[1] ? `no dia (${dm})` : `reservar até ${dm}`;
  }
  const gratuito = links => !!(links || []).length && links.every(l => l.gratuito);

  // link principal sem preco (ex.: site oficial): mostra a estimativa de outro link e diz de onde vem
  function precoHtml(links) {
    const l = (links || [])[0];
    if (l && l.preco != null) return P.precoLink(l);
    const outro = (links || []).find(x => x.preco != null);
    return outro ? `${P.precoLink(outro)}<div class="mudo pequeno">estimativa de total vinda de: ${esc(outro.rotulo || 'outro link')}</div>` : '<span class="mudo">sem preço</span>';
  }

  function opcaoHtml(o, datas) {
    const l = (o.links || [])[0];
    let link = '<span class="amarelo">link: confirmar</span>', extra = '';
    if (l) {
      const u = P.url(l.url);
      if (u) link = `<a href="${u}" target="_blank" rel="noopener noreferrer">${esc(l.rotulo || 'Abrir')} <i class="ti ti-external-link" aria-hidden="true"></i></a>`;
      else {
        link = `<span>${esc(l.rotulo || '')}</span>`;
        extra = P.contatoHtml(l.contato) + (l.so_bilheteria ? '<span class="pilula">só na bilheteria</span>' : '');
      }
    }
    return `<div class="compra-opcao">
      ${o.nome ? `<b>${esc(o.nome)}</b>` : ''}
      <div class="compra-link">${link}${extra}${l && l.alerta ? `<span class="amarelo pequeno">${esc(l.alerta)}</span>` : ''}</div>
      <div class="compra-preco">${precoHtml(o.links)}</div>
      <div class="pequeno ${o.ate ? '' : 'mudo'}"><i class="ti ti-calendar-due" aria-hidden="true"></i> ${prazoTexto(o.ate, datas)}</div></div>`;
  }

  // a visao geral mostra as mesmas tarefas e as mesmas marcacoes
  P.compras = { grupos, chave: chaveFeito, feito, marca, prazo: prazoTexto };

  P.paginas['comprar'] = {
    titulo: 'Comprar e reservar', icone: 'ti-shopping-cart', secao: 'Resultado', minEtapa: 2,
    libera: d => P.dayUseEscolhidos(d).length > 0,   // day use pula as etapas 2 e 3
    render(d) {
      const gs = grupos(d), total = gs.reduce((s, g) => s + g.tarefas.length, 0);
      if (!total) return cabecalho('Comprar e reservar') + vazio('ti-shopping-cart', 'Nada para comprar ainda', 'Os itens aparecem depois da pesquisa dos agentes.');
      return `${cabecalho('Comprar e reservar', 'Marque o que já fez. A marcação fica salva neste navegador.')}
        <div class="card entra"><div class="progresso-txt"><b id="progresso-txt" aria-live="polite"></b></div>
          <div class="barra" role="progressbar" id="progresso" aria-label="Itens feitos" aria-valuemin="0" aria-valuemax="${total}"><span></span></div></div>
        ${gs.map(g => `<section class="card mt entra"><h3><i class="ti ${g.icone}" aria-hidden="true"></i> ${g.nome}</h3>
          ${g.tarefas.length ? `<ul class="compras">${g.tarefas.map(t => { const k = chaveFeito(g.id, t.nome); return `<li class="compra ${feito(k) ? 'feito' : ''}">
            <label class="compra-titulo"><input type="checkbox" data-feito="${esc(k)}" ${feito(k) ? 'checked' : ''}><span>${esc(t.titulo)}</span></label>
            ${t.opcoes.map(o => opcaoHtml(o, (d.briefing || {}).datas)).join('')}</li>`; }).join('')}</ul>` : `<p class="mudo" style="margin:0">${g.vazio}</p>`}</section>`).join('')}`;
    },
    depois(el) {
      const caixas = [...el.querySelectorAll('[data-feito]')];
      if (!caixas.length) return;
      const conta = () => {
        const n = caixas.filter(c => c.checked).length;
        el.querySelector('#progresso-txt').textContent = `${n} de ${caixas.length} feitos`;
        const b = el.querySelector('#progresso');
        b.setAttribute('aria-valuenow', n); b.firstElementChild.style.width = (n / caixas.length * 100) + '%';
      };
      el.addEventListener('change', e => {
        const c = e.target.closest('[data-feito]'); if (!c) return;
        marca(c.dataset.feito, c.checked); c.closest('.compra').classList.toggle('feito', c.checked); conta();
      });
      conta();
    }
  };
})();
