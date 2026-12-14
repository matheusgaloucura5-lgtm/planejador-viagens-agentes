'use strict';
// Ligacao do painel com o Claude Code em modo headless (claude -p). Sem dependencias.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

const SIMULACAO = process.env.PAINEL_SIMULACAO === '1';
const RAIZ = path.resolve(__dirname, '..');

// Com shell:false o Windows so inicia executaveis de verdade (.exe), nunca claude.cmd.
function resolverClaude() {
  if (SIMULACAO) return [process.execPath, path.join(__dirname, 'simulador.js')];
  const forcado = process.env.PAINEL_CLAUDE; // caminho alternativo (.exe ou .js)
  if (forcado) {
    if (!fs.existsSync(forcado)) return null;
    return /\.[cm]?js$/i.test(forcado) ? [process.execPath, forcado] : [forcado];
  }
  const win = process.platform === 'win32';
  const nome = win ? 'claude.exe' : 'claude';
  const pastas = (process.env.PATH || '').split(path.delimiter).filter(p => p && path.isAbsolute(p));
  pastas.push(path.join(os.homedir(), '.local', 'bin'));
  for (const p of pastas) {
    const alvo = path.join(p, nome);
    if (fs.existsSync(alvo)) return [alvo];
  }
  // Instalacao antiga pelo npm
  if (win && process.env.APPDATA) {
    const pacote = path.join(process.env.APPDATA, 'npm', 'node_modules', '@anthropic-ai', 'claude-code');
    const exe = path.join(pacote, 'bin', 'claude.exe');
    if (fs.existsSync(exe)) return [exe];
    const cli = path.join(pacote, 'cli.js');
    if (fs.existsSync(cli)) return [process.execPath, cli];
  }
  return null;
}

// --tools limita o que EXISTE para o agente; --allowedTools diz o que roda sem perguntar;
// --permission-mode dontAsk nega todo o resto. Leitura dentro do projeto ja e liberada.
// Argumentos 100% fixos: texto do usuario so entra pelo stdin.
const PERFIS = {
  etapa: {
    // Bash existe so para o coletor de fotos: a unica regra Bash liberada e a desse script.
    tools: 'WebSearch,WebFetch,Read,Write,Edit,Glob,Grep,Agent,Bash',
    // Regras Edit(...) valem tambem para a ferramenta Write.
    permitidas: pasta => `WebSearch,WebFetch,Agent,Read(./**),Edit(./${pasta}/**),Bash(node painel/ferramentas/coletar-fotos.js:*)`
  },
  chat: {
    tools: 'Read,Glob,Grep,WebSearch,WebFetch',
    permitidas: () => 'WebSearch,WebFetch,Read(./**)'
  }
};

function argumentos(perfil, pastaViagens) {
  const p = PERFIS[perfil];
  return [
    '-p', '--output-format', 'stream-json', '--verbose',
    '--tools', p.tools,
    '--allowedTools', p.permitidas(pastaViagens),
    '--permission-mode', 'dontAsk',
    '--strict-mcp-config',            // sem --mcp-config: nenhum servidor MCP (Gmail, Drive etc.)
    '--setting-sources', 'project',   // ignora permissoes e plugins das configuracoes do usuario
    '--disable-slash-commands', '--no-chrome', '--no-session-persistence'
  ];
}

const ativos = new Set();
const hora = () => new Date().toTimeString().slice(0, 8);

/**
 * Roda o Claude uma vez.
 * o = { perfil, pastaViagens, prompt, log, limiteMs, env, aoAgente({id,nome,status,hora}) }
 * Resolve sempre com { ok, texto, erro }.
 */
function executar(o) {
  return new Promise(resolver => {
    const cmd = resolverClaude();
    if (!cmd) return resolver({ ok: false, erro: 'Não encontrei o Claude Code neste computador.' });

    const args = [...cmd.slice(1), ...argumentos(o.perfil, o.pastaViagens)];
    const log = fs.createWriteStream(o.log, { flags: 'a' });
    log.on('error', e => console.error('Log:', e.message));
    log.write(`\n===== ${new Date().toISOString()} =====\n[args] ${args.join(' ')}\n[prompt]\n${o.prompt}\n[saida]\n`);

    const env = Object.assign({}, process.env, o.env, { CLAUDE_CODE_DISABLE_BACKGROUND_TASKS: '1' });
    let filho;
    try {
      filho = spawn(cmd[0], args, { cwd: RAIZ, shell: false, windowsHide: true, env });
    } catch (e) {
      log.end(`[erro] ${e.message}\n`);
      return resolver({ ok: false, erro: 'Não foi possível iniciar o Claude Code.' });
    }
    ativos.add(filho);

    const agentes = new Map(); // tool_use_id -> nome
    let resultado = null, resto = '', erros = '', falhaInicio = null, estourou = false, terminou = false;

    const avisar = (id, status) => {
      if (o.aoAgente) o.aoAgente({ id, nome: agentes.get(id), status, hora: hora() });
      if (status !== 'rodando') agentes.delete(id);
    };

    function linha(texto) {
      let ev;
      try { ev = JSON.parse(texto); } catch (e) { return; }
      if (!ev || typeof ev !== 'object') return;
      if (ev.type === 'result') { resultado = ev; return; }
      if (ev.type === 'system' && ev.subtype === 'task_notification' && agentes.has(ev.tool_use_id)) {
        return avisar(ev.tool_use_id, ev.status === 'completed' ? 'ok' : 'erro');
      }
      const blocos = ev.message && Array.isArray(ev.message.content) ? ev.message.content : [];
      if (ev.parent_tool_use_id) return; // mensagens internas de um subagente
      for (const b of blocos) {
        if (ev.type === 'assistant' && b.type === 'tool_use' && (b.name === 'Agent' || b.name === 'Task')) {
          const tipo = String((b.input && b.input.subagent_type) || 'agente');
          agentes.set(b.id, /^[a-z0-9-]{1,40}$/i.test(tipo) ? tipo : 'agente');
          avisar(b.id, 'rodando');
        } else if (ev.type === 'user' && b.type === 'tool_result' && agentes.has(b.tool_use_id)) {
          const inicioTexto = Array.isArray(b.content) ? String((b.content[0] && b.content[0].text) || '') : String(b.content || '');
          const emSegundoPlano = (ev.tool_use_result && ev.tool_use_result.status === 'async_launched') ||
            inicioTexto.startsWith('Async agent launched');
          if (!emSegundoPlano) avisar(b.tool_use_id, b.is_error ? 'erro' : 'ok');
        }
      }
    }

    filho.stdout.setEncoding('utf8');
    filho.stdout.on('data', pedaco => {
      log.write(pedaco);
      resto += pedaco;
      const linhas = resto.split('\n');
      resto = linhas.pop();
      linhas.forEach(linha);
    });
    filho.stderr.setEncoding('utf8');
    filho.stderr.on('data', p => { log.write('[stderr] ' + p); erros = (erros + p).slice(-2000); });
    filho.stdin.on('error', () => {}); // o processo pode morrer antes de ler o prompt
    filho.stdin.end(o.prompt, 'utf8');

    const relogio = setTimeout(() => { estourou = true; filho.kill(); }, o.limiteMs);

    function fim(codigo) {
      if (terminou) return;
      terminou = true;
      clearTimeout(relogio);
      ativos.delete(filho);
      if (resto) linha(resto);
      const ok = !falhaInicio && !estourou && codigo === 0 && !!resultado && !resultado.is_error && resultado.subtype === 'success';
      for (const id of [...agentes.keys()]) avisar(id, ok ? 'ok' : 'erro');
      let erro = null;
      if (!ok) {
        const detalhe = String((resultado && resultado.result) || erros || '').replace(/\s+/g, ' ').trim().slice(0, 400);
        if (falhaInicio) erro = 'Não foi possível iniciar o Claude Code.';
        else if (estourou) erro = 'O Claude Code passou do tempo limite e foi encerrado.';
        else erro = 'O Claude Code terminou com erro' + (detalhe ? `: ${detalhe}` : '. Veja o log.');
      }
      log.end(`\n[fim] codigo=${codigo} ok=${ok}${erro ? ' erro=' + erro : ''}\n`);
      resolver({ ok, texto: resultado && typeof resultado.result === 'string' ? resultado.result : '', erro });
    }
    filho.on('error', e => { falhaInicio = e; log.write(`[erro] ${e.message}\n`); fim(null); });
    filho.on('close', fim);
  });
}

function encerrarTodos() { for (const f of ativos) f.kill(); }

module.exports = { SIMULACAO, resolverClaude, argumentos, executar, encerrarTodos, hora };
