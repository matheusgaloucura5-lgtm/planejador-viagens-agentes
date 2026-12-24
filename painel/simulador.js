'use strict';
// Claude FALSO para o modo simulacao: nao usa internet nem limite do plano.
// Le o prompt do stdin, emite stream-json parecido com o do Claude Code e grava dados ficticios,
// somente dentro de viagens-teste/.
// Para testar erros: nome da viagem com "falhar" (Etapa 1) ou "quebrar-plano" (Etapas 2 a 4);
// no chat, mensagem com "falhar". PAINEL_SIM_ATRASO_MS muda a velocidade (padrao 1200).
const fs = require('fs');
const path = require('path');

const ACAO = process.env.PAINEL_SIM_ACAO;
const PASTA = path.resolve(process.env.PAINEL_SIM_PASTA || '.');
const ATRASO = Number(process.env.PAINEL_SIM_ATRASO_MS || 1200);
const slug = path.basename(PASTA);
if (path.basename(path.dirname(PASTA)) !== 'viagens-teste') {
  console.error('Simulador só grava dentro de viagens-teste/.');
  process.exit(2);
}

const dormir = (n = 1) => new Promise(r => setTimeout(r, ATRASO * n));
const emitir = o => process.stdout.write(JSON.stringify(Object.assign({ session_id: 'simulacao' }, o)) + '\n');
const gravar = (nome, texto) => fs.writeFileSync(path.join(PASTA, nome), texto);
const AVISO = '> DADOS FICTÍCIOS gerados pelo modo simulação. Não use para planejar.\n';
const resultado = (ok, texto) => emitir({ type: 'result', subtype: ok ? 'success' : 'error_during_execution', is_error: !ok, result: texto, total_cost_usd: 0, num_turns: 1 });

let n = 0;
const chamar = nome => {
  const id = `toolu_sim_${++n}`;
  emitir({ type: 'assistant', parent_tool_use_id: null, message: { role: 'assistant', content: [{ type: 'tool_use', id, name: 'Agent', input: { subagent_type: nome, description: 'simulação', prompt: '...' } }] } });
  return id;
};
const concluir = (id, erro = false) => emitir({ type: 'user', parent_tool_use_id: null, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, is_error: erro, content: [{ type: 'text', text: erro ? 'falhou' : 'concluído' }] }] } });

function destinos() {
  const dados = JSON.parse(fs.readFileSync(path.join(PASTA, 'dados.json'), 'utf8'));
  const teto = dados.briefing.orcamento;
  dados.destinos = [['Serra Fictícia', 60, 70, 0.6, 8.4], ['Vila de Teste', 120, 115, 0.8, 7.6], ['Cachoeira Exemplo', 190, 170, 1.1, 6.2]]
    .map(([nome, km, minutos, f, nota], i) => ({
      pos: i + 1, nome, km, minutos, distancia_texto: `${km} km (simulado)`, custo: Math.round(teto * f), custo_obs: 'Valor fictício',
      acima_do_teto: f > 1, notas: { distancia: 9 - i, custo: 8 - i, estilo: 8, clima: 6, variedade: 7 - i },
      nota_final: nota, motivo: 'Destino fictício do modo simulação.', escolhido: false
    }));
  dados.etapa = 1;
  dados.atualizado_em = new Date().toISOString();
  gravar('dados.json', JSON.stringify(dados, null, 2));
  gravar('01-destinos.md', `# Destinos (TESTE)\n\n${AVISO}\n| Pos | Destino | Nota |\n|---|---|---|\n${dados.destinos.map(x => `| ${x.pos} | ${x.nome} | ${x.nota_final} |`).join('\n')}\n`);
}

function arquivoSimples(nome, titulo) { gravar(nome, `# ${titulo} (TESTE)\n\n${AVISO}\nConteúdo fictício para ${slug}.\n`); }

function rankingDayUse() {
  const d = JSON.parse(fs.readFileSync(path.join(PASTA, 'dados.json'), 'utf8'));
  const b = d.briefing, citados = b.lugares_citados || [];
  const nomes = [...citados, 'Recanto Fictício', 'Clube de Teste', 'Sítio Exemplo'].slice(0, 6);
  d.day_use = {
    origem: 'casa', consulta: b.criado_em, data: b.datas[0], aviso: 'Dados fictícios', raio_minutos: 90,
    pesos: { custo: 0.3, estrutura: 0.25, avaliacao: 0.2, distancia: 0.15, estilo: 0.1 }, combustivel_base: null,
    opcoes: nomes.map((nome, i) => ({
      pos: i + 1, nome, tipo: 'clube', cidade: 'Cidade Fictícia', km: 20 + i * 12, minutos: 30 + i * 10,
      preco_adulto: 60 + i * 15, preco_crianca: null, total_grupo: (60 + i * 15) * b.pessoas, combustivel: 30 + i * 8,
      custo_total: (60 + i * 15) * b.pessoas + 30 + i * 8, preco_status: 'estimativa', inclui: ['piscina', 'almoco'], nao_inclui: [],
      regras: {}, funcionamento: 'Fictício', abre_na_data: true, reserva: { precisa: true, antecedencia: '7 dias' },
      avaliacao: { nota: 4.5, quantidade: 100, fonte: 'simulação' }, endereco: 'Endereço fictício', lat: null, lon: null,
      onde_comprar: [{ rotulo: 'Site de teste', url: 'https://example.com/dayuse', tipo: 'oficial', preco: null, preco_status: null, consultado_em: b.criado_em }],
      link: 'https://example.com/dayuse', notas: { custo: 9 - i, estrutura: 7, avaliacao: 8, distancia: 9 - i, estilo: 8 },
      nota_final: Math.round((8.6 - i * 0.5) * 10) / 10, motivo: 'Lugar fictício do modo simulação.', alertas: [], citado: citados.includes(nome), escolhido: false
    })),
    outras_opcoes: [], confirmar_preco: [], fontes: []
  };
  d.etapa = 1;
  d.atualizado_em = new Date().toISOString();
  gravar('dados.json', JSON.stringify(d, null, 2));
}

function planoDayUse() {
  const d = JSON.parse(fs.readFileSync(path.join(PASTA, 'dados.json'), 'utf8'));
  const teto = d.briefing.orcamento, o = d.day_use.opcoes.find(x => x.escolhido) || d.day_use.opcoes[0];
  const cat = { transporte: o.combustivel, hospedagem: 0, alimentacao: 0, passeios: o.total_grupo, locomocao: 0 };
  const sub = cat.transporte + cat.passeios;
  cat.reserva = Math.round(sub * 0.1);
  const base = sub + cat.reserva;
  d.transporte = { opcoes: [{ tipo: 'carro', nome: 'Uber ou carro alugado', total: cat.transporte, tempo_min: o.minutos, viavel: true, preco_status: 'estimativa', pros: [], contras: [] }], recomendado: 'carro', recomendacao_texto: 'Fictício', locomocao_destino: [] };
  d.orcamento = {
    teto, base, pessimista: base, subtotal_base: sub, reserva_base: cat.reserva, folga_base: teto - base, folga_pessimista: teto - base, categorias: cat,
    itens: [{ categoria: 'passeios', item: 'Entradas (fictício)', base: cat.passeios, pessimista: cat.passeios, preco_status: 'estimativa' },
      { categoria: 'transporte', item: 'Uber ou aluguel (fictício)', base: cat.transporte, pessimista: cat.transporte, preco_status: 'estimativa' }],
    gasto_por_dia: [{ data: d.briefing.datas[0], total: cat.passeios }]
  };
  d.roteiro = []; d.eventos = []; d.pendencias = []; d.levar = []; d.confianca_precos = 0;
  d.agentes = ['day-use', 'transporte', 'fotos'].map(nome => ({ nome, status: 'ok', fim: new Date().toTimeString().slice(0, 5) }));
  d.etapa = 4;
  d.atualizado_em = new Date().toISOString();
  gravar('dados.json', JSON.stringify(d, null, 2));
  gravar('06-plano-final.md', `# Day use (TESTE): ${o.nome}\n\n${AVISO}\nTotal fictício: R$ ${base}.\n`);
}

function plano() {
  const d = JSON.parse(fs.readFileSync(path.join(PASTA, 'dados.json'), 'utf8'));
  const b = d.briefing, teto = b.orcamento;
  const cat = { transporte: Math.round(teto * 0.1), hospedagem: d.tipo === 'bate_volta' ? 0 : Math.round(teto * 0.35), alimentacao: Math.round(teto * 0.3), passeios: Math.round(teto * 0.08), locomocao: 0 };
  const sub = Object.values(cat).reduce((a, v) => a + v, 0);
  cat.reserva = Math.round(sub * 0.1);
  const base = sub + cat.reserva;
  const dias = Array.from({ length: Math.min(b.dias, 10) }, (_, i) => new Date(Date.parse(b.datas[0]) + i * 86400000).toISOString().slice(0, 10));
  const porDia = Math.floor((cat.alimentacao + cat.passeios) / dias.length);
  const escolhido = d.destinos.find(x => x.escolhido) || d.destinos[0];

  if (d.tipo !== 'bate_volta') d.hospedagem = {
    regiao: 'Centro fictício', noites: b.noites,
    opcoes: [{ faixa: 'economica', nome: 'Pousada Teste', local: escolhido.nome, total: cat.hospedagem, total_min: cat.hospedagem, total_max: cat.hospedagem, preco_status: 'estimativa', link: 'https://example.com/pousada', observacao: 'Fictícia' }],
    indicacoes: [{ selo: 'economica', nome: 'Pousada Teste', total_min: cat.hospedagem, total_max: cat.hospedagem, link: 'https://example.com/pousada' }],
    confirmar_preco: [], alertas: ['Dados fictícios']
  };
  d.transporte = { opcoes: [{ tipo: 'carro', nome: 'Uber ou carro alugado', total: cat.transporte, tempo_min: escolhido.minutos, viavel: true, preco_status: 'estimativa', pros: [], contras: [] }], recomendado: 'carro', recomendacao_texto: 'Fictício', locomocao_destino: [] };
  d.roteiro = dias.flatMap(data => ['manha', 'tarde', 'noite'].map((periodo, i) => ({
    data, periodo, atividade: `Atividade de teste (${periodo})`, local: escolhido.nome, custo: i === 1 ? porDia : 0,
    itens: i === 1 ? [{ nome: 'Item fictício', custo: porDia }] : [], chuva_nivel: 'medio', chuva_risco: 0.5, plano_b: 'Plano B fictício', precisa_reservar: false, lugares: []
  })));
  d.eventos = [];
  d.eventos_status = 'agenda_nao_divulgada';
  d.eventos_obs = 'Simulação: nenhum evento.';
  d.destaques = { top5: [{ pos: 1, titulo: 'Destaque de teste', detalhe: 'Fictício', custo_pp: 0 }], date: [], fora_do_plano: [] };
  d.orcamento = {
    teto, base, pessimista: Math.round(base * 1.14), subtotal_base: sub, reserva_base: cat.reserva, folga_base: teto - base,
    folga_pessimista: teto - Math.round(base * 1.14), categorias: cat,
    itens: Object.entries(cat).filter(([k]) => k !== 'reserva').map(([categoria, v]) => ({ categoria, item: `${categoria} (fictício)`, base: v, pessimista: v, preco_status: 'estimativa' })),
    gasto_por_dia: dias.map(data => ({ data, total: porDia }))
  };
  d.confianca_precos = 0;
  d.pendencias = [];
  d.levar = [];
  d.agentes = ['destinos', 'hospedagem', 'transporte', 'roteiro-local', 'eventos', 'fotos', 'analista'].filter(n => d.tipo !== 'bate_volta' || n !== 'hospedagem').map(nome => ({ nome, status: 'ok', fim: new Date().toTimeString().slice(0, 5) }));
  d.etapa = 4;
  d.atualizado_em = new Date().toISOString();
  gravar('dados.json', JSON.stringify(d, null, 2));
  gravar('06-plano-final.md', `# Plano final (TESTE): ${escolhido.nome}\n\n${AVISO}\nTotal fictício: R$ ${base}.\n`);
}

async function main(prompt) {
  emitir({ type: 'system', subtype: 'init', tools: [], mcp_servers: [] });
  if (ACAO === 'chat') {
    await dormir();
    const pergunta = prompt.trim().split('\n').pop();
    if (/falhar/i.test(pergunta)) { resultado(false, 'Falha simulada no chat.'); process.exitCode = 1; return; }
    resultado(true, `[SIMULAÇÃO] Recebi sua pergunta sobre ${slug}: ${pergunta}`);
    return;
  }
  const tipo = JSON.parse(fs.readFileSync(path.join(PASTA, 'dados.json'), 'utf8')).tipo;
  if (tipo === 'day_use') {
    for (const nome of ACAO === 'destinos' ? ['day-use'] : ['transporte', 'fotos']) {
      const id = chamar(nome);
      await dormir();
      if (slug.includes(ACAO === 'destinos' ? 'falhar' : 'quebrar-plano')) { concluir(id, true); resultado(false, 'Falha simulada.'); process.exitCode = 1; return; }
      if (nome === 'day-use') { arquivoSimples('01b-dayuse.md', 'Day use'); rankingDayUse(); }
      if (nome === 'transporte') arquivoSimples('03-transporte.md', 'Transporte');
      concluir(id);
    }
    if (ACAO !== 'destinos') planoDayUse();
    resultado(true, 'Day use simulado pronto.');
    return;
  }
  if (ACAO === 'destinos') {
    const id = chamar('destinos');
    await dormir(2);
    if (slug.includes('falhar')) { concluir(id, true); resultado(false, 'Falha simulada: limite de uso atingido.'); process.exitCode = 1; return; }
    arquivoSimples('01-destinos.md', 'Destinos');
    destinos();
    concluir(id);
    resultado(true, 'Ranking simulado pronto.');
    return;
  }
  // planejamento: quatro em paralelo, um deles no formato "segundo plano"
  const ids = ['hospedagem', 'transporte', 'roteiro-local', 'eventos'].map(chamar);
  await dormir();
  emitir({ type: 'user', parent_tool_use_id: null, tool_use_result: { status: 'async_launched' }, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: ids[3], content: [{ type: 'text', text: 'Async agent launched successfully.' }] }] } });
  arquivoSimples('02-hospedagem.md', 'Hospedagem'); concluir(ids[0]);
  await dormir();
  if (slug.includes('quebrar-plano')) { concluir(ids[1], true); resultado(false, 'Falha simulada no meio do planejamento.'); process.exitCode = 1; return; }
  arquivoSimples('03-transporte.md', 'Transporte'); concluir(ids[1]);
  arquivoSimples('04-roteiro.md', 'Roteiro'); concluir(ids[2]);
  await dormir();
  arquivoSimples('04b-eventos.md', 'Eventos');
  emitir({ type: 'system', subtype: 'task_notification', tool_use_id: ids[3], status: 'completed' });
  const fotos = chamar('fotos'); await dormir(); concluir(fotos);
  const analista = chamar('analista'); await dormir();
  arquivoSimples('05-analise.md', 'Análise'); concluir(analista);
  plano();
  resultado(true, 'Plano simulado pronto.');
}

let entrada = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', p => { entrada += p; });
process.stdin.on('end', () => main(entrada).catch(e => { console.error(e); process.exit(1); }));
