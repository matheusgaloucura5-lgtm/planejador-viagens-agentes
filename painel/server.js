'use strict';
// Servidor do painel de viagens. Node puro, sem dependencias. Escuta so em 127.0.0.1.
const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');
const agentes = require('./agentes');
const acoes = require('./acoes');

// A simulação usa outra porta para nunca se confundir com o painel real.
const PORTA = Number(process.env.PAINEL_PORTA) || (agentes.SIMULACAO ? 3738 : 3737);
const HOST = '127.0.0.1';
const RAIZ = path.resolve(__dirname, '..');
const PUBLIC = path.join(__dirname, 'public');
const VIAGENS = acoes.VIAGENS; // viagens/ ou, na simulação, viagens-teste/

const RE_SLUG = /^[a-z0-9-]{3,60}$/;
const RE_ARQUIVO = /^0[0-9]b?-[a-z0-9-]+\.md$/;

const RE_FOTO_ID = /^[a-z0-9-]{2,80}$/;
const RE_FOTO_ARQUIVO = /^[0-9]{2}\.(jpg|png|webp)$/;

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.md': 'text/markdown; charset=utf-8', '.txt': 'text/plain; charset=utf-8'
};

function json(res, status, obj) {
  const corpo = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  });
  res.end(corpo);
}
const erro = (res, status, msg) => json(res, status, { erro: msg });

function lerJson(arquivo) {
  return JSON.parse(fs.readFileSync(arquivo, 'utf8').replace(/^\uFEFF/, ''));
}

function listarSlugs() {
  if (!fs.existsSync(VIAGENS)) return [];
  return fs.readdirSync(VIAGENS, { withFileTypes: true })
    .filter(d => d.isDirectory() && RE_SLUG.test(d.name)).map(d => d.name);
}

function resumo(slug) {
  const extra = { rodando: acoes.ocupada(slug) };
  if (agentes.SIMULACAO) extra.teste = true;
  return Object.assign(resumoDados(slug), extra);
}

function resumoDados(slug) {
  const pasta = path.join(VIAGENS, slug);
  const arq = path.join(pasta, 'dados.json');
  if (!fs.existsSync(arq)) {
    return { slug, nome: slug, etapa: null, sem_dados: true };
  }
  try {
    const d = lerJson(arq);
    const o = d.orcamento || {};
    return {
      slug, tipo: d.tipo || 'viagem', nome: d.nome || slug, etapa: d.etapa, destino_escolhido: d.destino_escolhido || null,
      datas: d.briefing && d.briefing.datas || null, pessoas: d.briefing && d.briefing.pessoas || null,
      custo: o.base != null ? o.base : null, teto: o.teto != null ? o.teto : (d.briefing && d.briefing.orcamento) || null,
      atualizado_em: d.atualizado_em || null
    };
  } catch (e) {
    return { slug, nome: slug, etapa: null, erro: 'dados.json inválido' };
  }
}

// ---------- Geocodificação (Nominatim / OpenStreetMap), regras em painel/DADOS.md ----------
const GEO_AGENTE = 'PlanejadorViagensPainel/1.0 (uso pessoal)'; // genérico: sem nome nem e-mail
const GEO_INTERVALO_MS = 1100; // política de uso: no máximo 1 pedido por segundo
const GEO_MAX_Q = 200;
const GEO_MAX_FILA = 60;

let geoFila = Promise.resolve();
let geoUltimoFim = 0;
const geoPendentes = new Map(); // "slug|chave" -> promessa (evita consulta repetida em paralelo)

const geoChave = q => q.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

function geoLerCache(arq) {
  const mapa = Object.create(null);
  if (fs.existsSync(arq)) Object.assign(mapa, lerJson(arq));
  return mapa;
}

function geoGravarCache(arq, chave, valor) {
  const mapa = geoLerCache(arq);
  mapa[chave] = valor;
  fs.writeFileSync(arq + '.tmp', JSON.stringify(mapa, null, 2));
  fs.renameSync(arq + '.tmp', arq);
}

function geoPedir(q) {
  const url = 'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&countrycodes=br&q=' + encodeURIComponent(q);
  return new Promise((ok, falha) => {
    const pedido = https.get(url, { headers: { 'User-Agent': GEO_AGENTE, 'Accept-Language': 'pt-BR' } }, r => {
      if (r.statusCode !== 200) { r.resume(); return falha(new Error('HTTP ' + r.statusCode)); }
      let corpo = '';
      r.setEncoding('utf8');
      r.on('data', p => { corpo += p; if (corpo.length > 500000) pedido.destroy(new Error('resposta grande demais')); });
      r.on('end', () => {
        try {
          const lista = JSON.parse(corpo);
          if (!Array.isArray(lista)) throw new Error('resposta inesperada');
          ok(lista);
        } catch (e) { falha(e); }
      });
      r.on('error', falha);
    });
    pedido.setTimeout(10000, () => pedido.destroy(new Error('tempo esgotado')));
    pedido.on('error', falha);
  });
}

// Fila global: um pedido por vez, com intervalo mínimo desde o fim do anterior.
function geoNaFila(q) {
  const vez = geoFila.then(async () => {
    const espera = geoUltimoFim + GEO_INTERVALO_MS - Date.now();
    if (espera > 0) await new Promise(r => setTimeout(r, espera));
    try { return await geoPedir(q); }
    finally { geoUltimoFim = Date.now(); }
  });
  geoFila = vez.catch(() => {});
  return vez;
}

async function geocodificar(res, req, params) {
  // Esta rota grava arquivo e chama um serviço externo: só aceita pedidos do próprio painel.
  const hosts = [`localhost:${PORTA}`, `127.0.0.1:${PORTA}`];
  const origem = req.headers['sec-fetch-site'];
  if (!hosts.includes(req.headers.host) || (origem && origem !== 'same-origin' && origem !== 'none')) {
    return erro(res, 403, 'Acesso negado.');
  }

  const slug = params.get('slug') || '';
  if (!RE_SLUG.test(slug)) return erro(res, 400, 'Slug inválido. Use letras minúsculas, números e hífen (3 a 60 caracteres).');
  const q = (params.get('q') || '').replace(/\s+/g, ' ').trim();
  if (q.length < 3 || q.length > GEO_MAX_Q) return erro(res, 400, `Informe q com 3 a ${GEO_MAX_Q} caracteres.`);
  if (/[\u0000-\u001f\u007f\\<>]|\.\./.test(q)) return erro(res, 400, 'O texto da busca tem caracteres não permitidos.');
  const pasta = path.join(VIAGENS, slug);
  if (!fs.existsSync(pasta) || !fs.statSync(pasta).isDirectory()) return erro(res, 404, 'Viagem não encontrada.');

  const arq = path.join(pasta, 'geo-cache.json');
  const chave = geoChave(q);
  const responder = (v, doCache) => json(res, 200, Object.assign({ q, encontrado: v.lat != null, do_cache: doCache }, v));

  let cache;
  try { cache = geoLerCache(arq); }
  catch (e) { return erro(res, 500, 'O geo-cache.json desta viagem está com formato inválido.'); }
  if (cache[chave]) return responder(cache[chave], true);

  const id = slug + '|' + chave;
  let promessa = geoPendentes.get(id);
  if (!promessa) {
    if (geoPendentes.size >= GEO_MAX_FILA) return erro(res, 429, 'Muitas buscas na fila. Tente de novo em instantes.');
    promessa = geoNaFila(q).then(lista => {
      const candidatos = lista
        .map(c => ({
          lat: Number(c.lat), lon: Number(c.lon), nome_encontrado: String(c.display_name || ''),
          categoria: c.category || null, tipo: c.type || null
        }))
        .filter(c => Number.isFinite(c.lat) && Number.isFinite(c.lon));
      const p = candidatos[0];
      const valor = { lat: p ? p.lat : null, lon: p ? p.lon : null, consultado_em: new Date().toLocaleDateString('sv-SE'), candidatos };
      geoGravarCache(arq, chave, valor); // "não encontrado" também fica gravado
      return valor;
    }).finally(() => geoPendentes.delete(id));
    geoPendentes.set(id, promessa);
  }

  try { responder(await promessa, false); }
  catch (e) {
    console.error('Geocodificação:', e.message); // falha de rede não vai para o cache
    erro(res, 502, 'Não foi possível consultar o mapa agora. Tente de novo mais tarde.');
  }
}

// ---------- Fotos (painel/PLANO-FOTOS-LINKS.md, seção 3) ----------
function fotosLista(res, pasta) {
  const arq = path.join(pasta, 'fotos.json');
  // Viagem sem fotos.json não é erro: o front recebe a lista vazia com sem_fotos.
  if (!fs.existsSync(arq)) return json(res, 200, { atualizado_em: null, itens: [], sem_fotos: true });
  try { return json(res, 200, lerJson(arq)); }
  catch (e) { return erro(res, 500, 'O fotos.json desta viagem está com formato inválido.'); }
}

function fotoImagem(res, pasta, id, nome) {
  if (!RE_FOTO_ID.test(id)) return erro(res, 400, 'Identificador de foto inválido.');
  if (!RE_FOTO_ARQUIVO.test(nome)) return erro(res, 400, 'Nome de imagem inválido. Só são aceitos arquivos como 01.jpg, 01.png ou 01.webp.');
  const alvo = path.join(pasta, 'fotos', id, nome);
  let conteudo;
  try {
    // Atalhos (link simbólico ou junção) não podem levar para fora da pasta da viagem.
    const esperado = path.join(fs.realpathSync(pasta), 'fotos', id, nome);
    if (fs.realpathSync(alvo).toLowerCase() !== esperado.toLowerCase() || !fs.statSync(alvo).isFile()) throw new Error('fora da pasta');
    conteudo = fs.readFileSync(alvo);
  } catch (e) { return erro(res, 404, 'Foto não encontrada.'); }
  res.writeHead(200, {
    'Content-Type': MIME[path.extname(nome)], 'Content-Length': conteudo.length,
    'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff'
  });
  res.end(conteudo);
}

function falhou(res, e) {
  if (!(e instanceof acoes.Falha)) console.error(e);
  if (res.headersSent) return;
  const conhecido = e instanceof acoes.Falha;
  const cabecalhos = e.status === 413 ? { Connection: 'close' } : undefined;
  acoes.json(res, conhecido ? e.status : 500,
    Object.assign({ erro: conhecido ? e.message : 'Erro interno no servidor.' }, e.extra), cabecalhos);
}

function api(req, res, partes, params) {
  // partes: ['api','viagens', slug?, sub?, nome?] ou ['api','geocodificar']
  if (req.method === 'POST') return acoes.post(req, res, partes, PORTA).catch(e => falhou(res, e));
  if (req.method !== 'GET') return erro(res, 405, 'Método não permitido nesta rota.');
  if (partes[1] === 'status' && partes.length === 2) return json(res, 200, { ok: true, simulacao: agentes.SIMULACAO });
  if (partes[1] === 'viagens' && partes.length === 4 && partes[3] === 'progresso') {
    try { return acoes.progresso(req, res, partes[2]); }
    catch (e) { return falhou(res, e); }
  }
  if (partes[1] === 'geocodificar' && partes.length === 2) {
    return geocodificar(res, req, params).catch(e => {
      console.error(e);
      if (!res.headersSent) erro(res, 500, 'Erro interno no servidor.');
    });
  }
  if (partes[1] !== 'viagens') return erro(res, 404, 'Rota não encontrada.');

  if (partes.length === 2) return json(res, 200, listarSlugs().map(resumo));

  const slug = partes[2];
  if (!RE_SLUG.test(slug)) return erro(res, 400, 'Slug inválido. Use letras minúsculas, números e hífen (3 a 60 caracteres).');
  const pasta = path.join(VIAGENS, slug);
  if (!fs.existsSync(pasta) || !fs.statSync(pasta).isDirectory()) return erro(res, 404, 'Viagem não encontrada.');

  if (partes.length === 3) {
    const arq = path.join(pasta, 'dados.json');
    if (!fs.existsSync(arq)) return erro(res, 404, 'Esta viagem ainda não tem dados.json.');
    try { return json(res, 200, acoes.sobrepor(slug, lerJson(arq))); }
    catch (e) { return erro(res, 500, 'O dados.json desta viagem está com formato inválido.'); }
  }

  if (partes.length === 5 && partes[3] === 'arquivo') {
    const nome = partes[4];
    if (!RE_ARQUIVO.test(nome)) return erro(res, 400, 'Nome de arquivo inválido. Só são aceitos arquivos como 05-analise.md.');
    const arq = path.join(pasta, nome);
    if (!fs.existsSync(arq)) return erro(res, 404, 'Arquivo não encontrado nesta viagem.');
    res.writeHead(200, { 'Content-Type': MIME['.md'], 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    return res.end(fs.readFileSync(arq));
  }

  if (partes.length === 4 && partes[3] === 'fotos') return fotosLista(res, pasta);

  if (partes.length === 6 && partes[3] === 'foto') return fotoImagem(res, pasta, partes[4], partes[5]);

  return erro(res, 404, 'Rota não encontrada.');
}

function estatico(req, res, pathname) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return erro(res, 405, 'Método não permitido.');
  let rel = pathname === '/' ? '/index.html' : pathname;
  const alvo = path.resolve(PUBLIC, '.' + rel);
  if (alvo !== PUBLIC && !alvo.startsWith(PUBLIC + path.sep)) return erro(res, 403, 'Acesso negado.');
  fs.stat(alvo, (e, st) => {
    if (e || !st.isFile()) return erro(res, 404, 'Página não encontrada.');
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(alvo).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff'
    });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(alvo).pipe(res);
  });
}

const servidor = http.createServer((req, res) => {
  try {
    // Só responde a quem chamou pelo endereço local (barra DNS rebinding).
    const host = String(req.headers.host || '').toLowerCase();
    if (host !== `localhost:${PORTA}` && host !== `127.0.0.1:${PORTA}`) return erro(res, 403, 'Acesso negado.');
    const u = new URL(req.url, 'http://localhost');
    let pathname;
    try { pathname = decodeURIComponent(u.pathname); } catch (e) { return erro(res, 400, 'Endereço inválido.'); }
    if (pathname.includes('\0')) return erro(res, 400, 'Endereço inválido.');
    if (pathname === '/api' || pathname.startsWith('/api/')) {
      const partes = pathname.split('/').filter(Boolean);
      return api(req, res, partes, u.searchParams);
    }
    return estatico(req, res, pathname);
  } catch (e) {
    console.error(e);
    if (!res.headersSent) erro(res, 500, 'Erro interno no servidor.');
  }
});

servidor.listen(PORTA, HOST, () => {
  console.log(`Painel de viagens rodando em http://localhost:${PORTA}`);
  if (agentes.SIMULACAO) console.log('MODO SIMULAÇÃO: nenhum agente de verdade roda; viagens de teste ficam em viagens-teste/.');
  else if (!agentes.resolverClaude()) console.log('Aviso: não encontrei o Claude Code; as rotas que chamam os agentes vão falhar.');
});
servidor.on('error', e => {
  console.error(e.code === 'EADDRINUSE' ? `A porta ${PORTA} já está em uso. O painel já pode estar aberto.` : e.message);
  process.exit(1);
});

// Não deixa agentes rodando quando o painel fecha.
for (const sinal of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK']) {
  process.on(sinal, () => { agentes.encerrarTodos(); process.exit(0); });
}
