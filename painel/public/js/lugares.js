'use strict';
/* Imagens dos lugares: foto da viagem (fotos.json) > acervo livre em /fotos-lugares > paisagem desenhada.
   A paisagem e uma ilustracao: nunca se passa por foto do lugar. Creditos: fotos-lugares/CREDITOS.md */
(function () {
  const { esc } = P;
  const ACERVO = {
    rua: { l: 'tiradentes', d: 'Rua de pedra em Tiradentes', a: 'Boaventuravinicius', c: 'CC BY 4.0' },
    igreja: { l: 'tiradentes', d: 'Matriz de Santo Antônio vista de longe, em Tiradentes', a: 'Marinelson Almeida', c: 'CC BY 2.0' },
    serra: { l: 'tiradentes', d: 'Tiradentes com a serra ao fundo', a: 'Boaventuravinicius', c: 'CC BY 4.0' },
    matriz: { l: 'tiradentes', d: 'Fachada da Matriz de Santo Antônio, em Tiradentes', a: 'Brazildreams', c: 'CC BY 4.0', dica: /matriz|igreja/ },
    op: { l: 'ouro preto', d: 'Casario de Ouro Preto na neblina', a: 'Alvesgaspar', c: 'CC BY-SA 3.0' },
    cipo: { l: 'serra do cipo', d: 'Cachoeira Grande, na Serra do Cipó', a: 'Rodrigo Tetsuo Argenton', c: 'CC BY-SA 4.0' },
    flor: { l: 'serra do cipo', d: 'Campo de flores na Serra do Cipó', a: 'Elvio Gusmão Santos', c: 'CC BY-SA 4.0' },
    canion: { l: 'capitolio', d: 'Cânion de Furnas visto do mirante, em Capitólio', a: 'Ana Di Tullio', c: 'CC BY-SA 4.0' },
    agua: { l: 'capitolio', d: 'Água do cânion de Furnas, em Capitólio', a: 'Leonardo A. de Moura Martins', c: 'CC BY-SA 4.0' }
  };
  const doLugar = nome => { const n = P.nomeNorm(nome); return n ? Object.keys(ACERVO).filter(k => new RegExp('(^|[^a-z])' + ACERVO[k].l + '([^a-z]|$)').test(n)) : []; };
  const usadas = new Set();
  P.fotoAcervo = k => { usadas.add(k); return { src: `fotos-lugares/${k}.webp`, alt: ACERVO[k].d }; };

  /* paisagem: serras em camadas, sempre a mesma para o mesmo nome */
  const PALETAS = [['#f6d9a8', '#e9b98a', '#7fa79b', '#4b7f74', '#2b5b52', '#12352f'], ['#cfe6e6', '#a9d0cf', '#6fa9a4', '#3f827b', '#1f5a54', '#0d332f'], ['#f3cfa0', '#d99a74', '#8a7a74', '#566861', '#2f4d46', '#142d28'], ['#dfe9d8', '#b9d2b4', '#7ea986', '#4c8064', '#2a5a47', '#113229']];
  P.paisagem = nome => {
    let h = 7; for (const c of String(nome)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const r = () => (h = (h * 1664525 + 1013904223) >>> 0) / 4294967296;
    const p = PALETAS[Math.floor(r() * PALETAS.length)], id = 'pg' + h.toString(36), sx = 300 + r() * 1000, sy = 190 + r() * 120;
    let serras = '';
    for (let i = 0; i < 4; i++) {
      const base = 400 + i * 108, amp = 130 - i * 14, f1 = 2 + r() * 2, f2 = 6 + r() * 4, a = r() * 9, b = r() * 9; let d = `M0 900`;
      for (let x = 0; x <= 1600; x += 20) { const t = x / 1600 * 6.28; d += `L${x} ${Math.round(base - Math.abs(Math.sin(t * f1 / 2 + a)) * amp - Math.sin(t * f2 / 2 + b) * amp * .22 - Math.sin(t * f2 * 2.3 + a) * 7)}`; }
      serras += `<path d="${d}L1600 900Z" fill="${p[i + 2]}"/>`;
    }
    return `<svg class="paisagem" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Ilustração de serras"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p[1]}"/><stop offset=".62" stop-color="${p[0]}"/></linearGradient></defs><rect width="1600" height="900" fill="url(#${id})"/><circle cx="${Math.round(sx)}" cy="${Math.round(sy)}" r="62" fill="#fff6e0" opacity=".9"/>${serras}</svg>`;
  };

  // foto baixada pelos agentes para um lugar da viagem ativa (P.fotosViagem e preenchido em app.js)
  const baixada = nome => {
    const n = P.nomeNorm(nome); if (!n || !P.fotosViagem) return null;
    const it = P.fotosViagem.itens.find(i => (i.fotos || []).length && (P.nomeNorm(i.nome) === n || (n.length > 8 && P.nomeNorm(i.nome).length > 5 && n.includes(P.nomeNorm(i.nome)))));
    if (!it) return null;
    const f = it.fotos.find(x => x.categoria === 'capa') || it.fotos[0];
    return { src: P.urlFoto(P.fotosViagem.slug, f), alt: f.descricao || it.nome, credito: f.credito };
  };
  const img = (f, x) => `<img src="${esc(f.src)}" alt="${esc(f.alt)}" ${x || ''}>`;
  // n: qual foto do lugar usar quando houver mais de uma
  P.imagem = (nome, n) => {
    const b = baixada(nome); if (b) return img(b);
    const k = doLugar(nome); return k.length ? img(P.fotoAcervo(k[(n || 0) % k.length])) : P.paisagem(nome);
  };
  // foto de um dia do roteiro: um passeio do dia com foto > foto do destino > paisagem
  P.imagemDia = (itens, destino, i) => {
    const textos = itens.flatMap(x => [x.local, x.atividade, ...(x.lugares || []).map(l => l.nome || l)]).filter(t => typeof t === 'string');
    for (const t of textos) { const b = baixada(t); if (b) return img(b); }
    const k = doLugar(destino), junto = P.nomeNorm(textos.join(' '));
    const certa = k.find(x => ACERVO[x].dica && ACERVO[x].dica.test(junto));
    if (certa) return img(P.fotoAcervo(certa));
    const resto = k.filter(x => !ACERVO[x].dica);
    return resto.length ? img(P.fotoAcervo(resto[i % resto.length])) : P.paisagem(destino + ' dia ' + i);
  };
  // so os creditos do que apareceu na tela
  P.limpaCreditos = () => usadas.clear();
  P.creditos = () => usadas.size ? 'Fotos: Wikimedia Commons, recortadas. ' + [...usadas].map(k => `${ACERVO[k].d}: ${ACERVO[k].a} (${ACERVO[k].c})`).join(' · ') + '.' : '';
})();
