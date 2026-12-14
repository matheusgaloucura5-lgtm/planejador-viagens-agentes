# Planejador de Viagens

Agentes do Claude pesquisam a viagem e um painel no seu computador mostra o resultado.
Nada é reservado nem comprado: só pesquisa.

## Como abrir o painel

1. Clique duas vezes no atalho **Painel de Viagens** na Área de Trabalho (ou em `iniciar-painel.bat`).
2. O painel abre no Google Chrome, numa janela própria (sem abas nem barra de endereço), em `http://localhost:3737`.
   Sem o Chrome instalado, abre no navegador padrão. Se aparecer erro, espere uns segundos e aperte F5.
3. **Deixe a janela preta aberta.** Fechar a janela desliga o painel.

Para treinar sem gastar o limite do Claude, use `iniciar-painel-simulacao.bat` (porta 3738, agentes e dados falsos,
gravados em `viagens-teste\`).

## O que cada página faz

| Página | O que mostra |
|---|---|
| Visão geral | Resumo da viagem, gráficos e mapa |
| Nova viagem | O formulário que começa uma pesquisa |
| Destinos | Ranking com nota; aqui você escolhe 1 ou 2 |
| Day use | Ranking de lugares perto de casa; aqui você escolhe 1 ou 2 |
| Hospedagem | Opções, preços, fotos e onde reservar |
| Transporte | Carro, ônibus, trem, avião, aluguel, carona e como andar no destino |
| Roteiro | Dia a dia e os passeios |
| Eventos | O que acontece nas datas |
| Orçamento | Total, reserva de 10% e folga ou estouro |
| Plano final | O documento fechado |
| Comprar e reservar | Lista do que falta comprar, com links; marque o que já fez |
| Falar com os agentes | Perguntas sobre a viagem (cada pergunta usa o limite) |
| Viagens salvas | Todas as viagens guardadas |

`Ctrl+K` procura páginas e viagens. O botão no canto troca entre tema claro e escuro.

**Cards sem foto:** mostram um minimapa (clique abre a rota) ou, sem coordenadas, um bloco preto com o nome.
No ranking, o painel tenta baixar 1 foto de capa do site oficial de cada lugar.

## Como funciona cada tipo de viagem

**Viagem (com hospedagem)**
1. Nova viagem: responda o formulário.
2. O agente monta o ranking de destinos e **para**. Você escolhe 1 ou 2.
3. Hospedagem, transporte, passeios e eventos são pesquisados juntos; depois vêm as fotos, a análise e o plano final.

**Bate-volta:** igual, mas sem hospedagem.

**Day use**
1. Nova viagem, tipo Day use.
2. O agente monta o ranking de lugares e **para**. Você escolhe.
3. Só transporte (ida e volta), fotos e um plano final curto.

Também dá para planejar conversando no Claude Code, aberto nesta pasta: peça "quero planejar uma viagem".

## Os agentes

| Agente | O que faz |
|---|---|
| `destinos` | Ranqueia destinos (distância, custo, estilo, clima, variedade) |
| `day-use` | Ranqueia lugares de day use perto de casa |
| `hospedagem` | Hotéis, pousadas, chalés e a melhor região |
| `transporte` | Todas as formas de ir e voltar, inclusive trem |
| `roteiro-local` | Passeios, trens turísticos, comida, date e dia de chuva |
| `eventos` | Shows, festas e feiras nas datas |
| `fotos` | Galeria de fotos das hospedagens e passeios escolhidos |
| `analista` | Confere preços, monta o roteiro e o orçamento |

Para mexer no próprio painel: `dev-backend` (servidor), `dev-frontend` (telas), `dev-graficos` (gráficos e mapa),
`dev-design` (visual), `dev-dados` (formato do `dados.json`) e `dev-testes` (testes).

## Quanto limite cada pesquisa gasta

Só há **uma medição real**: o ranking de day use de 13/12/2026 levou **5 minutos**, fez **31 buscas** e o registro
apontou cerca de **US$ 1,37** em preço de API. Na assinatura isso não vira cobrança; conta no seu limite de uso.

| Pesquisa | Gasto esperado (estimativa, sem medição) |
|---|---|
| Pergunta no chat | baixo |
| Ranking de day use ou de destinos | médio (a referência acima) |
| Plano final de day use | médio |
| Viagem completa depois de escolher o destino (vários agentes) | alto: várias vezes um ranking |

Para ver o gasto de uma execução, abra o `log-*.txt` dela e procure `total_cost_usd` na última linha.
Para economizar: escolha 1 destino em vez de 2 e evite "Pesquisar de novo" sem precisar.

## Onde ficam os arquivos

Cada viagem tem a sua pasta em `viagens\<nome-da-viagem>\`:

| Arquivo | Conteúdo |
|---|---|
| `00-briefing.md` | Suas respostas |
| `01-destinos.md` ou `01b-dayuse.md` | Ranking |
| `02` a `04b` | Hospedagem, transporte, roteiro e eventos |
| `05-analise.md` | Preços conferidos e orçamento |
| `06-plano-final.md` | Plano final |
| `dados.json` | O que o painel usa nos números e gráficos |
| `fotos.json` e `fotos\` | Fotos |
| `geo-cache.json` | Coordenadas já procuradas |
| `log-*.txt` | Registro de cada execução |

A cidade de partida e o carro ficam em `perfil.md`. Para usar o endereço completo, crie `perfil.local.md` (mesmo formato, fora do Git); ele tem prioridade. As buscas usam só o bairro e a cidade.

## Se travar

1. Espere. Uma pesquisa completa pode levar bastante; o limite de cada execução é de **1 hora** (chat: 5 minutos).
2. Abra o registro na pasta da viagem: `log-etapa1.txt` (ranking), `log-etapas2a4.txt` (resto) ou `log-chat.txt`.
   O erro costuma estar nas últimas linhas.
3. Feche a janela preta e abra o atalho de novo. A execução em andamento é interrompida; o que já foi salvo fica.
4. No painel, use "Buscar de novo" ou "Escolher de novo".
5. Se a mensagem falar em limite do Claude, espere o limite renovar.
6. Porta ocupada: já existe uma janela do painel aberta. Use ela ou feche antes.

## Como pedir mudanças

Abra o Claude Code nesta pasta e escreva em português o que quer. Exemplos:

- "No agente hospedagem, mostre também se aceita pet."
- "Na página Transporte, deixe o mais barato em destaque." (`dev-frontend`)
- "O transporte da viagem X está com preço errado, refaça só o transporte."

Dicas: diga **qual viagem** ou **qual página**, um exemplo do que está errado e se pode gastar limite
("sem rodar viagem real"). As regras gerais estão em `CLAUDE.md`, cada agente em `.claude\agents\`,
e o visual em `painel\PLANO-DESIGN.md`. Depois de mudar o servidor, feche e abra o painel.
