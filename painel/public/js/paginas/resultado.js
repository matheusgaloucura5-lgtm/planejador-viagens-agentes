'use strict';
/* Paginas: Orcamento, Plano final, Falar com os agentes */
(function () {
  const { esc, brl, conta, vazio, placeholder, cabecalho } = P;
  const CAT = { transporte: 'Transporte', hospedagem: 'Hospedagem', alimentacao: 'Alimentação', passeios: 'Passeios', locomocao: 'Locomoção', reserva: 'Reserva (10%)' };

  // ---------- Orcamento ----------
  P.paginas['orcamento'] = {
    titulo: 'Orçamento', icone: 'ti-wallet', secao: 'Resultado', minEtapa: 3,
    render(d) {
      const o = d.orcamento;
      if (!o) return cabecalho('Orçamento') + vazio('ti-wallet', 'Orçamento ainda não calculado', 'O analista monta o orçamento depois da pesquisa de hospedagem, transporte e roteiro.');
      const situacao = f => f == null ? P.variacao('sem dado', 'neutra') : f >= 0 ? P.variacao(`${P.sinal(f)} de folga`) : P.variacao(`${brl(Math.abs(f))} de estouro`, 'neg');
      const kpi = (rot, v, folga, principal) => `<div class="kpi entra ${principal ? 'kpi--tinta' : ''}"><span class="rotulo">${rot}</span><span class="kpi-num">${conta(v, 'brl')}</span>${situacao(folga)}</div>`;
      const faixaFolga = (a, b) => a == null && b == null ? '-' : a === b || b == null ? P.folga(a) : a == null ? P.folga(b) : `${P.folga(a)} a ${P.folga(b)}`;
      const corte = o.enxuto ? `<div class="card entra"><h3>Sugestões de corte <small>plano enxuto: ${brl(o.enxuto.total)}</small></h3>
        <ul class="lista">${(o.enxuto.ajustes || []).map(a => `<li><i class="ti ti-scissors"></i><span style="flex:1">${esc(a.item)}</span><b>-${brl(a.economia)}</b></li>`).join('')}</ul>
        <p class="mt">${P.variacao(`Economia de ${brl(o.enxuto.economia_total)}`)} ${situacao(o.enxuto.folga)}</p></div>` : '';
      const comp = (o.comparacao_hospedagem || []).length ? `<div class="card mt entra"><h3>Comparação de hospedagem</h3><div class="tabela-rolagem"><table class="vira-cards"><thead><tr><th>Opção</th><th class="num">Diária</th><th class="num">Total da viagem</th><th class="num">Folga</th><th class="num">Pessimista</th></tr></thead><tbody>${o.comparacao_hospedagem.map(c => `<tr><td class="titulo">${esc(c.opcao)}</td><td class="num" data-rot="Diária">${P.faixa(c.diaria_min, c.diaria_max)}</td><td class="num" data-rot="Total da viagem">${P.faixa(c.total_min, c.total_max)}</td><td class="num" data-rot="Folga">${faixaFolga(c.folga_min, c.folga_max)}</td><td class="num" data-rot="Pessimista"><div>${c.pessimista_total == null ? '<span class="mudo">sem dado</span>' : `${brl(c.pessimista_total)}${c.pessimista_folga == null ? '' : ` <span class="mudo">(${P.sinal(c.pessimista_folga)})</span>`}`}</div></td></tr>`).join('')}</tbody></table></div></div>` : '';
      const fora = (o.fora_do_plano || []).length ? `<div class="card mt entra"><h3>Fora do plano</h3><ul class="lista">${o.fora_do_plano.map(f => `<li><i class="ti ti-ban mudo"></i><span><b>${esc(f.item)}</b> <span class="mudo">${esc(f.custo)}</span></span></li>`).join('')}</ul></div>` : '';
      return `${cabecalho('Orçamento', `Teto de ${brl(o.teto)} · reserva de 10% incluída`, `<div class="alternancia no-print" id="alt-cenario"><button type="button" class="ativo" data-cen="base">Base</button><button type="button" data-cen="pessimista">Pessimista</button></div>`)}
        <div class="kpis4">${kpi('Cenário base', o.base, o.folga_base, true)}${kpi('Cenário pessimista', o.pessimista, o.folga_pessimista)}
          ${P.blocoFolga(o.folga_base, 'cenário base')}
          <div class="kpi entra"><span class="rotulo">Orçamento usado</span>${placeholder('gauge-orcamento', 'Gauge (etapa P4)', 60)}</div></div>
        <div class="card entra mt"><h3>Custo por categoria <small id="rotulo-cat"></small></h3>${placeholder('grafico-barras', 'Barras por categoria', 220)}</div>
        <div class="grade g-visao mt">
          <div class="card entra"><h3>Itens e conta <small id="rotulo-cen"></small></h3><div class="tabela-rolagem" id="tab-orc"></div>
            ${o.cenario_pessimista_regra ? `<p class="mudo pequeno" style="margin:10px 0 0">Pessimista: ${esc(o.cenario_pessimista_regra)}</p>` : ''}</div>
          ${corte}
        </div>${comp}${fora}`;
    },
    depois(el, d) {
      const o = d.orcamento; if (!o) return;
      // o bloco de destaque acompanha o cenario escolhido
      const folgaBloco = cen => {
        const atual = el.querySelector('#kpi-folga'); if (!atual) return;
        const p = cen === 'pessimista', caixa = document.createElement('div');
        caixa.innerHTML = P.blocoFolga(p ? o.folga_pessimista : o.folga_base, p ? 'cenário pessimista' : 'cenário base');
        const novo = caixa.firstElementChild; novo.classList.remove('entra');
        atual.replaceWith(novo); P.animarNumeros(novo);
      };
      const desenha = cen => {
        const p = cen === 'pessimista', tot = p ? o.pessimista : o.base, sub = p ? o.subtotal_pessimista : o.subtotal_base, res = p ? o.reserva_pessimista : o.reserva_base;
        const itens = (o.itens || []).map(i => `<tr><td data-rot="Categoria">${esc(CAT[i.categoria] || i.categoria)}</td><td class="titulo">${esc(i.item)} ${i.link ? P.link(i.link, '') : ''}</td><td class="num" data-rot="Valor">${brl(p ? i.pessimista : i.base)}</td><td data-rot="Preço">${P.statusPreco(i.preco_status)}</td></tr>`).join('');
        el.querySelector('#tab-orc').innerHTML = `<table class="vira-cards"><thead><tr><th>Categoria</th><th>Conta</th><th class="num">Valor</th><th>Preço</th></tr></thead><tbody>${itens}
          <tr class="total"><td colspan="2">Subtotal</td><td class="num">${brl(sub)}</td><td></td></tr><tr class="soma"><td colspan="2">Reserva de 10%</td><td class="num">${brl(res)}</td><td></td></tr>
          <tr class="total"><td colspan="2">Total</td><td class="num">${brl(tot)}</td><td></td></tr></tbody></table>`;
        el.querySelector('#rotulo-cen').textContent = p ? 'cenário pessimista' : 'cenário base';
        el.querySelector('#rotulo-cat').textContent = p ? 'cenário pessimista' : 'cenário base';
        document.dispatchEvent(new CustomEvent('orcamento:cenario', { detail: { cenario: cen } }));  // dev-graficos escuta
      };
      desenha('base');
      el.querySelector('#alt-cenario').addEventListener('click', e => {
        const b = e.target.closest('[data-cen]'); if (!b) return;
        el.querySelectorAll('#alt-cenario button').forEach(x => x.classList.toggle('ativo', x === b)); desenha(b.dataset.cen); folgaBloco(b.dataset.cen);
      });
    }
  };

  // ---------- Plano final ----------
  P.paginas['plano-final'] = {
    titulo: 'Plano final', icone: 'ti-file-text', secao: 'Resultado', minEtapa: 4,
    render(d) {
      return `${cabecalho('Plano final', d.nome || '', '<button class="btn no-print" id="imprimir" type="button"><i class="ti ti-printer"></i> Imprimir / salvar PDF</button>')}
        <div class="card entra"><div class="md" id="md-plano"><div class="esqueleto"></div></div></div>`;
    },
    async depois(el, d) {
      const alvo = el.querySelector('#md-plano');
      el.querySelector('#imprimir').addEventListener('click', () => window.print());
      try { alvo.innerHTML = P.markdown(await P.arquivoMd(d.slug, '06-plano-final.md')); }
      catch (e) { alvo.innerHTML = `<p class="mudo">Não consegui abrir o 06-plano-final.md. ${esc(e.message)}</p>`; }
    }
  };

  // ---------- Falar com os agentes ----------
  const historico = {};   // slug -> [{de, texto, hora, erro}]
  const rascunho = {};    // slug -> texto ainda nao enviado

  // desenha so se a conversa aberta for a da viagem pedida (a resposta pode chegar minutos depois)
  function desenhaChat(slug) {
    const chat = document.querySelector('.chat'); if (!chat || chat.dataset.slug !== slug) return;
    const caixa = chat.querySelector('#chat-msgs');
    const espera = P.respondendo.has(slug) ? '<div class="balao agente digitando"><span></span><span></span><span></span><em class="mudo pequeno">Pode levar alguns minutos.</em></div>' : '';
    caixa.innerHTML = historico[slug].map(m => `<div class="balao ${m.de === 'eu' ? 'eu' : 'agente'} ${m.erro ? 'erro' : ''}">${esc(m.texto)}<time>${esc(m.hora)}</time></div>`).join('') + espera;
    caixa.scrollTop = caixa.scrollHeight;
    chat.querySelector('.enviar').disabled = P.respondendo.has(slug);
  }

  async function pergunta(slug, texto) {
    historico[slug].push({ de: 'eu', texto, hora: P.hora() });
    P.respondendo.add(slug); desenhaChat(slug); P.desenhaAoVivo();
    try {
      const r = await P.post(`/api/viagens/${encodeURIComponent(slug)}/chat`, { mensagem: texto });
      historico[slug].push({ de: 'agente', texto: r.resposta, hora: r.hora || P.hora() });
    } catch (err) {
      historico[slug].push({ de: 'agente', texto: err.message, hora: P.hora(), erro: true });
      const input = document.querySelector(`.chat[data-slug="${CSS.escape(slug)}"] #chat-in`);
      if (input && !input.value) input.value = rascunho[slug] = texto;   // para tentar de novo
    }
    P.respondendo.delete(slug); desenhaChat(slug); P.desenhaAoVivo();
  }

  P.paginas['agentes'] = {
    titulo: 'Falar com os agentes', icone: 'ti-messages', secao: 'Resultado', minEtapa: 0,
    render(d) {
      return `${cabecalho('Falar com os agentes', `Contexto da viagem: ${d.nome || d.slug}`)}
        <div class="card chat entra" data-slug="${esc(d.slug)}"><div class="chat-msgs" id="chat-msgs" aria-live="polite"></div>
          <form class="chat-form" id="chat-form"><input type="text" id="chat-in" placeholder="Pergunte algo sobre a viagem" maxlength="2000" autocomplete="off" aria-label="Mensagem"><button class="enviar" type="submit" aria-label="${esc(P.rotuloAcao('Enviar'))}" title="${esc(P.rotuloAcao('Enviar'))}"><i class="ti ti-send"></i></button></form>
          <p class="chat-nota mudo pequeno">${P.estado.simulacao ? 'Simulação: as respostas são falsas.' : 'Cada pergunta consome o limite do Claude.'}</p></div>`;
    },
    depois(el, d) {
      historico[d.slug] = historico[d.slug] || [{ de: 'agente', texto: `Oi, Matheus. Posso responder sobre a viagem ${d.nome || d.slug}. O que você quer saber?`, hora: P.hora() }];
      const input = el.querySelector('#chat-in');
      input.value = rascunho[d.slug] || '';
      input.addEventListener('input', () => { rascunho[d.slug] = input.value; });
      // o el ja esta na pagina: desenhaChat encontra a conversa por data-slug
      desenhaChat(d.slug);
      el.querySelector('#chat-form').addEventListener('submit', e => {
        e.preventDefault();
        const texto = input.value.trim(); if (!texto || P.respondendo.has(d.slug)) return;
        input.value = rascunho[d.slug] = ''; input.focus();
        pergunta(d.slug, texto);
      });
    }
  };
})();
