'use strict';
/* Escolha de destino (Destinos e Day use) e a pagina Viagens salvas */
(function () {
  const { esc, vazio, cabecalho } = P;

  const statusTxt = s => ({ ok: 'concluído', rodando: 'rodando', erro: 'erro', pendente: 'pendente' }[s] || s);
  P.statusTxt = statusTxt;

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
    el.addEventListener('escolha:pinta', atualiza);   // detalhe do mapa e redesenhado a cada clique
    atualiza();
  };

  // ---------- Viagens salvas ----------
  P.paginas['viagens-salvas'] = {
    titulo: 'Viagens salvas', icone: 'ti-bookmarks', secao: 'Salvas', minEtapa: null,
    render() {
      const v = P.estado.viagens;
      if (!v.length) return cabecalho('Viagens salvas') + vazio('ti-suitcase', 'Nenhuma viagem salva', 'Quando você planejar uma viagem, ela aparece aqui.', '<a class="btn primario" href="#/nova-viagem">Nova viagem</a>');
      return `${cabecalho('Viagens salvas', `${v.length} viagem(ns) salva(s)`)}<div class="viagens">${v.map(P.cartaoViagem).join('')}</div>`;
    },
    depois(el) {
      el.addEventListener('click', e => { const b = e.target.closest('[data-abrir]'); if (b) { P.abrirCartao(b); } });
    }
  };
})();
