#!/usr/bin/env node
// Coleta fotos de uma página (site oficial, anúncio) ou do Wikimedia Commons.
// Uso:
//   node painel/ferramentas/coletar-fotos.js pagina  --url <https://...> --saida viagens/<slug>/fotos/<id> [--max 12] [--tipo oficial|anuncio]
//   node painel/ferramentas/coletar-fotos.js commons --busca "Matriz de Santo Antônio Tiradentes" --saida viagens/<slug>/fotos/<id> [--max 8]
//   node painel/ferramentas/coletar-fotos.js pagina --capa --url <site oficial> --saida viagens/<slug>/fotos/<id> --nome "<nome>" --item day_use|hospedagem|destino
// Saída: JSON no stdout com as fotos baixadas, e o mesmo conteúdo em <saida>/fontes.json.
'use strict';

const fs = require('fs');
const path = require('path');

const RAIZ = path.resolve(__dirname, '..', '..');
const PASTA_VIAGENS = path.join(RAIZ, 'viagens');
const UA_NAVEGADOR = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const UA_WIKIMEDIA = 'PlanejadorViagensPessoal/1.0 (uso pessoal, sem fins comerciais)';
const MIN_BYTES = 15 * 1024;
const MAX_BYTES = 8 * 1024 * 1024;
const TIPOS = { 'image/jpeg': '.jpg', 'image/jpg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };
const IGNORAR = /(logo|icon|icone|favicon|sprite|avatar|flag|bandeira|pixel|tracking|placeholder|loader|spinner|blank|badge|selo|whatsapp|facebook|instagram|tripadvisor-logo|qrcode|mapa|map[-_]|staticmap|emoji)/i;
const EXT_IMG = /\.(jpe?g|png|webp)(\?|#|$)/i;

function args(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--capa') out.capa = true;
    else if (a.startsWith('--')) { out[a.slice(2)] = argv[i + 1]; i++; } else out._.push(a);
  }
  return out;
}

function pastaSegura(saida) {
  if (!saida) throw new Error('Informe --saida (ex.: viagens/<slug>/fotos/<id>)');
  const abs = path.resolve(RAIZ, saida);
  const rel = path.relative(PASTA_VIAGENS, abs);
  if (rel.startsWith('..') || path.isAbsolute(rel)) throw new Error('A pasta de saída precisa ficar dentro de viagens/');
  fs.mkdirSync(abs, { recursive: true });
  return abs;
}

function urlValida(u) {
  try { const x = new URL(u); return x.protocol === 'https:' || x.protocol === 'http:'; } catch { return false; }
}

function decodificar(s) {
  return String(s).replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#x2F;/gi, '/').replace(/\\\//g, '/');
}

function semTags(s) {
  return String(s || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
}

// Extrai candidatos de imagem do HTML, em ordem de relevância.
function extrairCandidatos(html, base) {
  const vistos = new Set();
  const lista = [];
  const add = (u, origem) => {
    if (!u) return;
    u = decodificar(u.trim());
    if (u.startsWith('data:')) return;
    let abs;
    try { abs = new URL(u, base).href; } catch { return; }
    if (!urlValida(abs)) return;
    if (/\.(svg|gif)(\?|#|$)/i.test(abs)) return;
    if (IGNORAR.test(abs)) return;
    const chave = (() => { try { const x = new URL(abs); return x.host + x.pathname; } catch { return abs; } })();
    if (vistos.has(chave)) return;
    vistos.add(chave);
    lista.push({ url: abs, origem });
  };

  // 1) Meta tags (og:image, twitter:image)
  for (const m of html.matchAll(/<meta[^>]+>/gi)) {
    const tag = m[0];
    if (/(property|name)\s*=\s*["'](og:image(:secure_url)?|twitter:image)["']/i.test(tag)) {
      const c = tag.match(/content\s*=\s*["']([^"']+)["']/i);
      if (c) add(c[1], 'meta');
    }
  }

  // 2) JSON-LD (schema.org Hotel, LodgingBusiness, TouristAttraction...)
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const dado = JSON.parse(m[1].trim());
      const andar = (n) => {
        if (!n) return;
        if (Array.isArray(n)) return n.forEach(andar);
        if (typeof n !== 'object') return;
        for (const [k, v] of Object.entries(n)) {
          if (/^(image|photo|photos|contentUrl|thumbnailUrl)$/i.test(k)) {
            const vals = Array.isArray(v) ? v : [v];
            for (const x of vals) {
              if (typeof x === 'string') add(x, 'json-ld');
              else if (x && typeof x === 'object') add(x.url || x.contentUrl, 'json-ld');
            }
          } else if (typeof v === 'object') andar(v);
        }
      };
      andar(dado);
    } catch { /* JSON-LD inválido: ignora */ }
  }

  // 3) Links diretos para imagens (galerias e lightbox)
  for (const m of html.matchAll(/<a[^>]+href\s*=\s*["']([^"']+)["']/gi)) {
    if (EXT_IMG.test(m[1])) add(m[1], 'galeria');
  }

  // 4) <img> com src, data-src, data-lazy-src e srcset (maior largura)
  for (const m of html.matchAll(/<img[^>]*>/gi)) {
    const tag = m[0];
    const srcset = tag.match(/(?:data-)?srcset\s*=\s*["']([^"']+)["']/i);
    if (srcset) {
      const partes = srcset[1].split(',').map(s => s.trim().split(/\s+/)).filter(p => p[0]);
      partes.sort((a, b) => (parseInt(b[1]) || 0) - (parseInt(a[1]) || 0));
      if (partes[0]) { add(partes[0][0], 'img'); continue; }
    }
    for (const attr of ['data-src', 'data-lazy-src', 'data-original', 'data-full', 'src']) {
      const r = tag.match(new RegExp(attr + '\\s*=\\s*["\']([^"\']+)["\']', 'i'));
      if (r) { add(r[1], 'img'); break; }
    }
  }

  // 5) background-image inline
  for (const m of html.matchAll(/background(?:-image)?\s*:\s*url\(\s*["']?([^"')]+)["']?\s*\)/gi)) add(m[1], 'css');

  return lista;
}

async function baixarTexto(url, ua) {
  const r = await fetch(url, { headers: { 'User-Agent': ua, 'Accept-Language': 'pt-BR,pt;q=0.9' }, redirect: 'follow', signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`A página respondeu ${r.status}`);
  return { texto: await r.text(), urlFinal: r.url };
}

async function baixarImagem(url, destinoSemExt, ua, referer) {
  const headers = { 'User-Agent': ua, Accept: 'image/avif,image/webp,image/*,*/*;q=0.8' };
  if (referer) headers.Referer = referer;
  const r = await fetch(url, { headers, redirect: 'follow', signal: AbortSignal.timeout(20000) });
  if (!r.ok) return null;
  const tipo = (r.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  const ext = TIPOS[tipo];
  if (!ext) return null;
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.length < MIN_BYTES || buf.length > MAX_BYTES) return null;
  const arquivo = destinoSemExt + ext;
  fs.writeFileSync(arquivo, buf);
  return { arquivo, bytes: buf.length };
}

async function modoPagina(o) {
  if (!urlValida(o.url)) throw new Error('Informe --url com http(s)://');
  const tipoFoto = o.tipo === undefined ? 'anuncio' : o.tipo;
  if (tipoFoto !== 'oficial' && tipoFoto !== 'anuncio') throw new Error('--tipo precisa ser oficial ou anuncio');
  const pasta = pastaSegura(o.saida);
  const max = Math.min(parseInt(o.max) || 12, 20);
  const { texto, urlFinal } = await baixarTexto(o.url, UA_NAVEGADOR);
  const candidatos = extrairCandidatos(texto, urlFinal);
  const fotos = [];
  let n = 0;
  for (const c of candidatos) {
    if (fotos.length >= max || n >= max * 3) break;
    n++;
    try {
      const nome = String(fotos.length + 1).padStart(2, '0');
      const res = await baixarImagem(c.url, path.join(pasta, nome), UA_NAVEGADOR, urlFinal);
      if (res) fotos.push({ arquivo: path.relative(RAIZ, res.arquivo).split(path.sep).join('/'), url: c.url, origem: c.origem, bytes: res.bytes, fonte: urlFinal, credito: new URL(urlFinal).hostname, licenca: null, tipo_foto: tipoFoto });
    } catch { /* falha numa imagem: segue para a próxima */ }
  }
  return { modo: 'pagina', pagina: urlFinal, candidatos: candidatos.length, baixadas: fotos.length, fotos };
}

// Capa do ranking: 1 foto do site oficial (og:image, depois JSON-LD), sem classificacao. Grava no fotos.json.
const TIPOS_ITEM = ['day_use', 'hospedagem', 'destino'];
async function modoCapa(o) {
  if (!urlValida(o.url)) throw new Error('Informe --url com http(s)://');
  if (!o.nome) throw new Error('Informe --nome "nome igual ao do dados.json"');
  if (!TIPOS_ITEM.includes(o.item)) throw new Error('--item precisa ser ' + TIPOS_ITEM.join(', '));
  const pasta = pastaSegura(o.saida), id = path.basename(pasta), pastaViagem = path.dirname(path.dirname(pasta));
  if (!/^[a-z0-9-]{2,80}$/.test(id) || path.basename(path.dirname(pasta)) !== 'fotos') throw new Error('--saida precisa ser viagens/<slug>/fotos/<id>');
  const arq = path.join(pastaViagem, 'fotos.json');
  const ler = () => fs.existsSync(arq) ? JSON.parse(fs.readFileSync(arq, 'utf8')) : { itens: [] };
  const tem = ler().itens.find(i => i.id === id);
  if (tem && (tem.fotos || []).length) return { modo: 'capa', id, baixadas: 0, motivo: 'já tem fotos', fotos: [] };

  const limpa = () => { try { fs.rmdirSync(pasta); } catch { /* tem arquivos: fica */ } };
  const { texto, urlFinal } = await baixarTexto(o.url, UA_NAVEGADOR).catch(e => { limpa(); throw e; });
  const candidatos = extrairCandidatos(texto, urlFinal).filter(c => c.origem === 'meta' || c.origem === 'json-ld').slice(0, 4);
  let foto = null;
  for (const c of candidatos) {
    try {
      const res = await baixarImagem(c.url, path.join(pasta, '01'), UA_NAVEGADOR, urlFinal);
      if (res) { foto = { arquivo: path.relative(RAIZ, res.arquivo).split(path.sep).join('/'), categoria: 'capa', descricao: o.nome, fonte: urlFinal, credito: new URL(urlFinal).hostname, licenca: null, tipo_foto: 'oficial', verificar: false }; break; }
    } catch { /* tenta a proxima */ }
  }
  if (!foto) limpa();
  if (!foto) return { modo: 'capa', id, baixadas: 0, motivo: 'a página não tem og:image nem imagem no JSON-LD que sirva', fotos: [] };

  const base = ler();   // le de novo: outra coleta pode ter gravado enquanto esta baixava
  base.itens = base.itens.filter(i => i.id !== id).concat({
    id, tipo: o.item, nome: o.nome, indicacao: null, pagina_fonte: urlFinal,
    google_maps_fotos: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(o.nome), status: 'ok', fotos: [foto]
  });
  base.atualizado_em = new Date().toISOString();
  fs.writeFileSync(arq, JSON.stringify(base, null, 2));
  const dados = path.join(pastaViagem, 'dados.json');
  if (fs.existsSync(dados)) {
    const d = JSON.parse(fs.readFileSync(dados, 'utf8'));
    if (d.fotos !== 'fotos.json') { d.fotos = 'fotos.json'; fs.writeFileSync(dados, JSON.stringify(d, null, 2)); }
  }
  return { modo: 'capa', id, baixadas: 1, fotos: [foto] };
}

async function modoCommons(o) {
  if (!o.busca) throw new Error('Informe --busca "nome do lugar cidade"');
  const pasta = pastaSegura(o.saida);
  const max = Math.min(parseInt(o.max) || 8, 15);
  const api = new URL('https://commons.wikimedia.org/w/api.php');
  Object.entries({ action: 'query', format: 'json', generator: 'search', gsrsearch: o.busca, gsrnamespace: '6', gsrlimit: String(max * 2), prop: 'imageinfo', iiprop: 'url|extmetadata|mime', iiurlwidth: '1600' })
    .forEach(([k, v]) => api.searchParams.set(k, v));
  const { texto } = await baixarTexto(api.href, UA_WIKIMEDIA);
  const paginas = Object.values((JSON.parse(texto).query || {}).pages || {}).sort((a, b) => (a.index || 0) - (b.index || 0));
  const fotos = [];
  for (const p of paginas) {
    if (fotos.length >= max) break;
    const info = (p.imageinfo || [])[0];
    if (!info || !/^image\/(jpeg|png)$/.test(info.mime)) continue;
    const meta = info.extmetadata || {};
    try {
      const nome = String(fotos.length + 1).padStart(2, '0');
      const res = await baixarImagem(info.thumburl || info.url, path.join(pasta, nome), UA_WIKIMEDIA);
      if (res) fotos.push({
        arquivo: path.relative(RAIZ, res.arquivo).split(path.sep).join('/'),
        url: info.thumburl || info.url, origem: 'wikimedia', bytes: res.bytes,
        fonte: info.descriptionurl, titulo: p.title,
        credito: semTags(meta.Artist && meta.Artist.value) || 'Wikimedia Commons',
        licenca: semTags(meta.LicenseShortName && meta.LicenseShortName.value) || null,
        tipo_foto: 'livre'
      });
    } catch { /* segue */ }
  }
  return { modo: 'commons', busca: o.busca, encontradas: paginas.length, baixadas: fotos.length, fotos };
}

async function main() {
  const o = args(process.argv.slice(2));
  const modo = o._[0];
  let res;
  if (modo === 'pagina' && o.capa) res = await modoCapa(o);
  else if (modo === 'pagina') res = await modoPagina(o);
  else if (modo === 'commons') res = await modoCommons(o);
  else throw new Error('Modo inválido. Use: pagina --url ... | commons --busca ...');
  if (!o.capa) fs.writeFileSync(path.join(pastaSegura(o.saida), 'fontes.json'), JSON.stringify(res, null, 2));
  process.stdout.write(JSON.stringify(res, null, 2) + '\n');
}

if (require.main === module) {
  main().catch(e => { process.stdout.write(JSON.stringify({ erro: e.message }) + '\n'); process.exit(1); });
}

module.exports = { extrairCandidatos };
