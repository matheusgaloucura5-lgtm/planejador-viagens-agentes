# Plano do Painel de Viagens

Este documento é a especificação do painel web do planejador de viagens do Matheus.
Os agentes `dev-*` em `.claude/agents/` constroem o painel seguindo este plano, **uma etapa por vez**.
Não mexa nos agentes de viagem (destinos, hospedagem, transporte, roteiro-local, eventos, analista)
a não ser quando uma etapa pedir.

---

## 1. O que o painel faz

- Mostra as viagens planejadas com os dados que os agentes de viagem já geram em `viagens/<slug>/`.
- Permite **começar uma viagem nova** por um formulário (o briefing), **escolher o destino** num clique
  e **conversar com os agentes**, sem abrir o terminal.
- Roda só no notebook do Matheus (Windows, Node.js v26), em `http://localhost:3737`.

## 2. Tecnologia (manter simples)

- **Servidor:** Node.js puro (`http`, `fs`, `path`, `child_process`), **sem dependências npm**.
  Escuta só em `127.0.0.1`.
- **Front-end:** HTML + CSS + JavaScript puro, uma única página com rotas por `#hash`.
- **Gráficos:** Chart.js via CDN (cdn.jsdelivr.net). Mapa radial, heatmap, blocos 3D e gauge em SVG/CSS próprios.
- **Fonte:** Inter (Google Fonts). Ícones: Tabler Icons (webfont via CDN).
- **Chamar os agentes:** o servidor roda `claude -p` na raiz do projeto (veja a seção 6).
- Tudo do painel fica em `painel/`. Atalho de abrir: `iniciar-painel.bat` na raiz do projeto.

## 3. Visual (base da opção A + heatmap da B + chat da C)

**Tema escuro (padrão)**
- Fundo azul-marinho bem escuro `#0B1220`; cards em vidro: fundo `rgba(17,27,46,0.72)`,
  `backdrop-filter: blur(14px)`, borda fina `1px solid rgba(55,138,221,0.18)`, brilho sutil no hover.
- **Uma cor de destaque:** ciano `#5DCAA5`. Azul `#378ADD` só nos gráficos.
- Texto principal `#E6F1FB`, secundário `#8FA8C8`.

**Tema claro**
- Fundo cinza bem claro `#F3F3F1`, cards brancos, sem vidro.
- **Cores, letras e movimento:** ver `PLANO-DESIGN.md` (visual "daqui", 25/12/2026).
- Texto principal `#1F1F1F`, secundário `#6B6B6B`.

**Comum aos dois**
- Cantos bem arredondados (cards 18px, botões 12px, pílulas 999px). Bastante espaço em branco.
- Botão de alternar tema no topo; a escolha fica salva em `localStorage`.
- Números grandes nos KPIs, sempre com uma pequena variação ao lado (ex.: "+R$ 79 de folga").
- Passar o mouse em qualquer gráfico mostra o valor (tooltip).

## 4. Estrutura da tela

**Menu lateral (esquerda), por seções:**
- *Planejar:* Visão geral · Nova viagem · Destinos
- *Pesquisa:* Hospedagem · Transporte · Roteiro · Eventos (contador vermelho = nº de eventos)
- *Resultado:* Orçamento · Plano final · Falar com os agentes
- *Salvas:* Viagens salvas
- **Rodapé do menu:** barra "Orçamento usado" (% do teto) e card "Agentes ao vivo" com mini barras
  animadas enquanto algum agente está rodando; quando nada roda, mostra "em espera".

**Topo:** breadcrumb (Viagens › Tiradentes), busca central com atalho **Ctrl+K** (procura páginas e
viagens), selo "Sincronizado há Xs" com bolinha verde, botão de tema, avatar "M" + "Matheus".

**Seletor de viagem:** no topo do conteúdo, para trocar a viagem ativa.

## 5. Páginas

| Página | Conteúdo |
|---|---|
| **Visão geral** | Card grande "Custo total estimado" com o **mapa radial** atrás (Betim no centro, anéis de 1h, 2h e 4h, um ponto por destino do ranking, escolhido em destaque). À direita: 3 mini KPIs (nota, tempo de estrada, diárias) e gráfico de área "Gasto por dia". Rodapé: barras "Custo por categoria", lista "Atividade dos agentes" e gauge "Confiança nos preços" (% de preços confirmados × estimativas). |
| **Nova viagem** | Formulário com as 8 perguntas do briefing (estilos e prioridade como pílulas clicáveis) e o nome da viagem. Botão "Buscar destinos" → mostra o progresso dos agentes ao vivo. |
| **Destinos** | Ranking em cards: posição, nota final grande, barrinhas das 5 notas, km/tempo, custo, motivo. Botão "Escolher" em cada card (aceita até 2) → dispara a Etapa 2. |
| **Hospedagem** | Melhor região; três faixas (econômica, custo-benefício, especial); 3 indicações finais (💰 ⭐ 💕); lista "Confirmar preço" com links. |
| **Transporte** | Tabela comparando carro, ônibus, avião, aluguel e carona + gráfico de barras do total ida e volta; estimativas de Uber/99/táxi por trecho com a conta. |
| **Roteiro** | **Heatmap dia × período** (manhã, tarde, noite) com alternância **Custo / Chuva**; linha de média no fim. Ao lado, os mesmos dados em **blocos 3D** que giram arrastando com o mouse. Clicar numa célula abre o detalhe (atividade, horário, plano B de chuva). |
| **Eventos** | Calendário por dia, destaques ⭐ e o que precisa comprar antes. Estado vazio amigável quando não houver eventos. |
| **Orçamento** | Cenário base × pessimista, tabela com a coluna "Conta", gauge do orçamento usado, sugestões de corte. |
| **Plano final** | O `06-plano-final.md` renderizado bonito, com botão "Imprimir / salvar PDF". |
| **Falar com os agentes** | Chat no estilo da opção C: balões discretos, horário pequeno, campo de texto no rodapé com botão de enviar redondo. As respostas vêm do Claude Code com o contexto da viagem ativa. |
| **Viagens salvas** | Cards de cada pasta em `viagens/`, com destino, datas, custo e etapa atual. |

## 6. Transições e movimento

- Trocar de página: o conteúdo sai com fade + deslize de 12px e a página nova entra igual (250 ms).
- Cards entram em sequência (atraso de 40 ms entre eles).
- Números grandes "contam" até o valor final ao abrir a página.
- Mapa radial: os pontos aparecem do centro para fora.
- Barras "Agentes ao vivo" pulsam enquanto há agente rodando.
- Respeitar `prefers-reduced-motion` (sem animação para quem desativou).

## 7. Dados: contrato `dados.json`

Cada viagem ganha `viagens/<slug>/dados.json`, escrito pelo **coordenador** ao fim de cada etapa.
O painel lê **só** esse arquivo (e os `.md` para as telas de texto). Formato mínimo
(o agente `dev-dados` detalha e documenta em `painel/DADOS.md`):

```json
{
  "slug": "fds-marco-2027",
  "etapa": 4,
  "atualizado_em": "2026-12-11T15:00:00-03:00",
  "briefing": { "datas": ["2027-03-10","2027-03-12"], "pessoas": 2, "perfil": "casal",
                "orcamento": 1500, "estilos": ["natureza","gastronomia","date"], "prioridade": "preco" },
  "destinos": [ { "pos": 1, "nome": "Macacos", "km": 43, "minutos": 60, "custo": 1103,
                  "notas": {"distancia":10,"custo":8,"estilo":8,"clima":6,"variedade":5},
                  "nota_final": 7.5, "motivo": "...", "escolhido": false } ],
  "hospedagem": { "regiao": "...", "opcoes": [ { "faixa": "economica", "nome": "...", "total": 440,
                  "preco_status": "estimativa|confirmado|antigo", "link": "..." } ] },
  "transporte": { "opcoes": [ { "tipo": "carro", "total": 210, "tempo_min": 120 } ], "recomendado": "carro" },
  "roteiro": [ { "data": "2027-03-10", "periodo": "manha", "atividade": "...", "custo": 0,
                 "chuva_risco": 0.3, "plano_b": "..." } ],
  "eventos": [ ],
  "orcamento": { "base": 1421, "pessimista": 1615, "teto": 1500,
                 "categorias": {"hospedagem":440,"transporte":210,"alimentacao":500,"passeios":142,"reserva":129} },
  "confianca_precos": 0.58,
  "agentes": [ { "nome": "hospedagem", "status": "ok", "fim": "14:55" } ]
}
```

## 8. API do servidor (`painel/server.js`)

| Método e rota | O que faz |
|---|---|
| `GET /` e arquivos de `painel/public/` | Serve a página |
| `GET /api/viagens` | Lista as viagens (resumo de cada `dados.json`) |
| `GET /api/viagens/:slug` | Devolve o `dados.json` |
| `GET /api/viagens/:slug/arquivo/:nome` | Devolve um `.md` da pasta (só nomes `0x-*.md`) |
| `POST /api/viagens` | Recebe o briefing, cria a pasta e `00-briefing.md`, roda a **Etapa 1** |
| `POST /api/viagens/:slug/escolher` | Recebe 1 ou 2 destinos e roda as **Etapas 2 a 4** |
| `POST /api/viagens/:slug/chat` | Pergunta aos agentes com o contexto da viagem; devolve a resposta |
| `GET /api/viagens/:slug/progresso` | Server-Sent Events com o andamento (agente, status, hora) |

**Como chamar o Claude Code:** `spawn('claude', ['-p', '--output-format', 'stream-json', '--verbose',
'--allowedTools', 'WebSearch,WebFetch,Read,Write,Edit,Glob,Grep,Agent'], { cwd: raiz, shell: false })`,
com o prompt enviado pelo **stdin** (nunca montado dentro de um comando de shell).
Os prompts dizem que o briefing já está salvo, que é para pular a Etapa 0 e não fazer perguntas.
O log de cada execução vai para `viagens/<slug>/log-<etapa>.txt`.

**Segurança:** só `127.0.0.1`; `slug` validado por `^[a-z0-9-]{3,60}$`; nomes de arquivo validados;
limite de tamanho no corpo das requisições; uma execução por viagem de cada vez.

## 9. Ordem de construção (uma etapa por vez)

| Etapa | Agente | Entrega | Como conferir |
|---|---|---|---|
| P1 | `dev-dados` | `painel/DADOS.md`, regra no `CLAUDE.md` para gerar `dados.json`, e o `dados.json` da viagem `fds-marco-2027` montado a partir dos `.md` | Abrir o JSON e ver os números batendo com o plano final |
| P2 | `dev-backend` | `painel/server.js` e `iniciar-painel.bat` | Dar dois cliques no `.bat` e abrir `localhost:3737/api/viagens` |
| P3 | `dev-frontend` | Estrutura: menu, topo, rotas, temas, transições, todas as páginas com dados reais | Navegar por todas as páginas nos dois temas |
| P4 | `dev-graficos` | Mapa radial, área, barras, gauge, heatmap + blocos 3D, gráfico do transporte | Passar o mouse e girar os blocos |
| P5 | `dev-backend` | Nova viagem, escolher destino, progresso ao vivo e chat ligados ao `claude -p` | Rodar uma viagem curta pelo painel |
| P6 | `dev-testes` | Verificação geral e lista de problemas | Relatório `painel/TESTES.md` |
