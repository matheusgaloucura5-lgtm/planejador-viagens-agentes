'use strict';
/* Pagina: Inicio. Busca (abre as perguntas ja preenchidas), proxima viagem e viagens salvas. */
(function () {
  const { esc, brl, icone } = P;

  // ---------- cartao de viagem (inicio e Viagens salvas) ----------
  const situacao = v => v.sem_dados ? 'Sem dados ainda' : v.rodando ? 'Agentes trabalhando' : v.etapa >= 4 ? 'Plano pronto' : v.etapa >= 1 && !v.destino_escolhido ? 'Escolha o destino' : v.etapa === 0 ? 'Briefing salvo' : P.etapaNome(v.tipo, v.etapa) + ' pronta';
  const rotaDe = v => v.etapa != null && v.etapa <= 1 && !v.destino_escolhido ? (v.tipo === 'day_use' ? 'day-use' : 'destinos') : 'visao-geral';
  P.cartaoViagem = v => {
    const c = P.contagem(v.datas), nome = v.destino_escolhido || v.nome;
    return `<button class="viagem entra" type="button" data-abrir="${esc(v.slug)}" data-rota="${rotaDe(v)}">${P.imagem(nome)}
      <span class="viagem-sit ${v.rodando ? 'viva' : ''}">${esc(situacao(v))}</span>${v.teste ? '<span class="viagem-sit dir">teste</span>' : ''}
      <span class="viagem-in"><b class="viagem-nome">${esc(nome)}</b><span class="viagem-li"><span>${esc(P.periodo(v.datas))}${v.pessoas ? `, ${esc(v.pessoas)} pessoa${v.pessoas > 1 ? 's' : ''}` : ''}<br>${!c ? 'Sem data' : c.n == null ? (c.agora ? 'É hoje' : 'Já foi') : c.agora ? `Hoje é o ${c.n} ${c.texto}` : `Falta${c.n > 1 ? 'm' : ''} ${c.n} dia${c.n > 1 ? 's' : ''}`}${v.tipo && v.tipo !== 'viagem' ? ' · ' + esc(P.NOMES_TIPO[v.tipo] || v.tipo) : ''}</span>${v.custo != null ? `<span class="viagem-pr">total<b>${brl(v.custo)}</b></span>` : ''}</span></span></button>`;
  };

  const proxima = () => {
    const h = P.isoLocal(new Date());
    return P.estado.viagens.filter(v => v.datas && v.datas[0] && (v.datas[1] || v.datas[0]) >= h).sort((a, b) => String(a.datas[0]).localeCompare(b.datas[0]))[0] || null;
  };
  function faixaProxima(v) {
    const c = P.contagem(v.datas), nome = v.destino_escolhido || v.nome, rota = rotaDe(v);
    return `<section class="larg proxima entra">${P.imagem(nome)}<div><h2>Sua próxima viagem: <span class="lugar">${esc(nome)}</span></h2>
      ${v.destino_escolhido ? `<div class="trecho" aria-hidden="true"><span>Betim</span><i><i class="ti ti-car"></i></i><span>${esc(nome)}</span></div>` : ''}<p>${esc(P.periodo(v.datas))}. ${esc(situacao(v))}.</p></div>
      ${c && c.n != null ? `<div class="proxima-ct"><b>${c.n}</b>${c.agora || c.n === 1 ? 'dia' : 'dias'}</div>` : ''}<button class="btn primario" type="button" data-abrir="${esc(v.slug)}" data-rota="${rota}">${rota === 'visao-geral' ? 'Abrir viagem' : 'Ver o ranking'}</button></section>`;
  }

  const CAMPOS = [['destino', 'Para onde'], ['quando', 'Quando'], ['quem', 'Quem vai'], ['teto', 'Teto da viagem']];
  P.paginas['inicio'] = {
    titulo: 'Início', icone: 'ti-home', secao: 'Planejar', minEtapa: null, larga: true,
    render() {
      const vs = P.estado.viagens, prox = proxima(), outras = vs.filter(v => v !== prox);
      const passos = [['map-search', 'Escolha o destino', 'Os agentes comparam os lugares por distância, custo, estilo, clima e variedade, e montam o ranking no mapa.'], ['users-group', 'Pesquisa em paralelo', 'Hospedagem, transporte, passeios e eventos ao mesmo tempo, com link e data em cada preço.'], ['receipt-2', 'Plano com as contas fechadas', 'Roteiro por dia, orçamento com 10% de reserva e a lista do que reservar.']];
      return `<section class="hero-inicio"><div class="hero-fundo" aria-hidden="true">${['canion', 'cipo', 'rua'].map((k, i) => { const f = P.fotoAcervo(k); return `<img src="${f.src}" alt="" class="${i ? '' : 'on'}">`; }).join('')}</div>
        <div class="larg"><h1>Para onde, saindo daqui?</h1><p class="hero-sub">Diga quando e quanto quer gastar. Os agentes pesquisam, comparam e montam a viagem inteira.</p>
        <div class="busca"><div class="busca-tipos" role="group" aria-label="Tipo de viagem">${P.TIPOS_NOVA.map(([v, t]) => `<button type="button" data-tipo="${v}">${t}</button>`).join('')}</div>
          <div class="busca-campos"><div class="bc bc-org"><div><small>Saindo de</small><strong>Betim, MG</strong></div></div>${CAMPOS.map(([k, t]) => `<div class="bc" data-c="${k}"><button type="button" aria-expanded="false" aria-haspopup="dialog"><small>${t}</small><strong></strong></button></div>`).join('')}<button class="btn primario busca-ir" type="button">Continuar ${icone('arrow-right')}</button></div></div></div></section>
        ${P.estado.erro && !vs.length ? `<div class="larg miolo">${P.vazio('ti-plug-off', 'Sem conexão com os dados', P.estado.erro, '<button class="btn primario" onclick="location.reload()">Tentar de novo</button>')}</div>` : ''}
        ${prox ? faixaProxima(prox) : ''}
        ${outras.length ? `<section class="larg secao-v"><div class="secao-v-cab"><h2>${prox ? 'Outras viagens' : 'Suas viagens'}</h2>${outras.length > 5 ? '<a class="btn" href="#/viagens-salvas">Ver todas</a>' : ''}</div><div class="viagens n${Math.min(5, outras.length)}">${outras.slice(0, 5).map(P.cartaoViagem).join('')}</div></section>` : ''}
        <section class="larg secao-v como"><div class="como-foto entra">${(f => `<img src="${f.src}" alt="${esc(f.alt)}">`)(P.fotoAcervo('serra'))}</div><div><h2 class="entra">Você decide. Os agentes fazem a pesquisa.</h2><ol>${passos.map(x => `<li class="entra">${icone(x[0])}<div><h3>${x[1]}</h3><p>${x[2]}</p></div></li>`).join('')}</ol></div></section>`;
    },
    depois(el) {
      const r = P.rascunho, busca = el.querySelector('.busca');
      const textos = () => {
        const t = { destino: r.tipo === 'day_use' ? 'Perto de casa' : r.modo === 'B' ? 'Quero sugestões' : r.destino || 'Escreva o destino', quando: P.textoDatas() || 'Escolha as datas', quem: `${r.pessoas} ${r.pessoas > 1 ? 'pessoas' : 'pessoa'}, ${r.perfil}`, teto: 'Até ' + brl(r.orcamento) };
        for (const k in t) busca.querySelector(`[data-c="${k}"] strong`).textContent = t[k];
        busca.querySelector('[data-c="destino"]').hidden = r.tipo === 'day_use';
        busca.querySelectorAll('[data-tipo]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tipo === r.tipo));
      };
      const fecha = volta => { const p = busca.querySelector('.pop'); if (!p) return; const b = p.parentElement.querySelector('button'); p.remove(); b.setAttribute('aria-expanded', 'false'); if (volta) b.focus(); };
      const pinta = (p, mes) => {
        const k = p.dataset.k;
        if (k === 'destino') p.innerHTML = `<div class="esc" role="group">${[['B', 'Quero sugestões'], ['A', 'Já tenho um destino'], ['C', 'Tenho um, quero comparar']].map(([v, t]) => `<button type="button" data-modo="${v}" aria-pressed="${r.modo === v}">${t}</button>`).join('')}</div>${r.modo !== 'B' ? `<label class="campo-g">Qual destino?<input type="text" data-destino maxlength="80" value="${esc(r.destino)}" placeholder="ex.: Tiradentes"></label>` : ''}`;
        if (k === 'quando') p.innerHTML = P.calendario(mes || P.mesInicial(), r.tipo !== 'viagem') + (r.tipo === 'viagem' ? `<p class="pop-nota">${r.ini && !r.fim ? 'Agora escolha a volta.' : 'Escolha a ida e a volta.'}</p>` : '');
        if (k === 'quem') p.innerHTML = `<div class="passo-num"><button type="button" data-soma="-1" aria-label="Menos uma pessoa">${icone('minus')}</button><b>${r.pessoas} ${r.pessoas > 1 ? 'pessoas' : 'pessoa'}</b><button type="button" data-soma="1" aria-label="Mais uma pessoa">${icone('plus')}</button></div><div class="esc" role="group">${P.PERFIS.map(x => `<button type="button" data-perfil="${x}" aria-pressed="${r.perfil === x}">${x[0].toUpperCase() + x.slice(1)}</button>`).join('')}</div>`;
        if (k === 'teto') p.innerHTML = `<b class="pop-valor">${brl(r.orcamento)}</b><input type="range" min="200" max="8000" step="100" value="${r.orcamento}" aria-label="Teto da viagem" style="--v:${Math.min(100, Math.max(0, (r.orcamento - 200) / 78))}%"><p class="pop-nota">Valor do grupo, com 10% de reserva dentro.</p>`;
      };
      const abre = k => {
        const c = busca.querySelector(`[data-c="${k}"]`), ja = c.querySelector('.pop'); fecha(); if (ja) return;
        c.querySelector('button').setAttribute('aria-expanded', 'true');
        const p = document.createElement('div'); p.className = 'pop'; p.dataset.k = k; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', CAMPOS.find(x => x[0] === k)[1]); c.append(p); pinta(p);
        if (window.innerWidth > 720 && c.getBoundingClientRect().bottom + p.offsetHeight + 16 > window.innerHeight) p.classList.add('cima');
      };
      busca.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return; const d = b.dataset, p = b.closest('.pop');
        if (d.tipo) { r.tipo = d.tipo; if (r.tipo !== 'viagem') r.fim = ''; fecha(); return textos(); }
        if (b.matches('.busca-ir')) return P.abrirPerguntas();
        if (!p) return abre(b.parentElement.dataset.c);
        let mes = null;
        if (d.modo) r.modo = d.modo; if (d.perfil) r.perfil = d.perfil; if (d.soma) r.pessoas = Math.min(20, Math.max(1, r.pessoas + +d.soma));
        if (d.mudames) mes = P.mudaMes(b.closest('.cal').dataset.mes, +d.mudames);
        const pronto = d.dia && P.marcaDia(d.dia); if (d.dia) mes = d.dia.slice(0, 7);
        pinta(p, mes); textos();
        if (pronto || d.modo === 'B') setTimeout(fecha, 260);
        else if (d.modo) p.querySelector('[data-destino]').focus();
        else if (d.dia) p.querySelector(`[data-dia="${d.dia}"]`).focus(); else if (d.soma) p.querySelector(`[data-soma="${d.soma}"]`).focus();
      });
      busca.addEventListener('input', e => {
        if (e.target.matches('[data-destino]')) r.destino = e.target.value;
        if (e.target.type === 'range') { r.orcamento = +e.target.value; e.target.style.setProperty('--v', (r.orcamento - 200) / 78 + '%'); busca.querySelector('.pop-valor').textContent = brl(r.orcamento); }
        textos();
      });
      const fora = e => { if (!e.target.closest('.bc')) fecha(); }, tecla = e => { if (e.key === 'Escape') fecha(true); if (e.key === 'Enter' && e.target.matches('[data-destino]')) fecha(true); };
      document.addEventListener('pointerdown', fora); document.addEventListener('keydown', tecla);
      el.addEventListener('click', e => { const b = e.target.closest('[data-abrir]'); if (b) P.abrirCartao(b.closest('.proxima') ? Object.assign(b, { querySelector: () => el.querySelector('.proxima img, .proxima .paisagem') }) : b); });
      const im = [...el.querySelectorAll('.hero-fundo img')]; let k = 0;
      const roda = P.reduzMovimento ? null : setInterval(() => { if (document.hidden || window.scrollY > window.innerHeight) return; im[k].classList.remove('on'); k = (k + 1) % im.length; im[k].classList.add('on'); }, 7000);
      P.limpezas.push(() => { clearInterval(roda); document.removeEventListener('pointerdown', fora); document.removeEventListener('keydown', tecla); });
      textos();
    }
  };
})();
