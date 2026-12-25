# Plano de design: "daqui"

Visual escolhido pelo Matheus em 25/12/2026, juntando três opções (Partida, Relevo e Travessia). Pedido dele: página tão
profissional quanto a de uma companhia aérea, **sem copiar nenhuma**. Substitui o "Pôster ousado" (13/12/2026).
Este arquivo é a fonte da verdade do visual. Dados, rotas da API e regras dos agentes não mudaram.
"daqui" é um nome provisório: aparece em `index.html` (marca e título) e em `app.js` (título da aba).

## 1. Ideia

Viajar por Minas saindo de casa. O planejamento é claro e aberto, com a cor da água do cânion. A viagem é escura, como
cinema, com luz de lampião, e a foto do lugar manda na tela. Entre os dois, um mapa em relevo mostra até onde dá para ir.

| Área | Páginas | Tema |
|---|---|---|
| Planejar | Início, Nova viagem, Viagens salvas, Destinos, Day use | claro, fixo |
| A viagem | Viagem, Roteiro, Hospedagem, Transporte, Eventos, Orçamento, Reservas, Plano final, Conversar | escuro; o botão do sol clareia |

## 2. Cores (`css/tokens.css`)

| Token | Claro | Escuro | Uso |
|---|---|---|---|
| `--papel` | `#FFFFFF` | `#0C1A17` | fundo |
| `--superficie` / `--superficie-2` | `#FFFFFF` / `#EFF7F5` | `#13251F` / `#1A3029` | cards, áreas internas |
| `--tinta` / `--tinta-2` | `#0D2320` / `#52665F` | `#F1F2EC` / `#A9B9B3` | texto principal e secundário |
| `--linha` | `#D5E1DE` | `#2B443C` | bordas e divisórias, sempre 1px |
| `--acao` / `--sobre-acao` | `#0A6E66` / `#FFFFFF` | `#F3C57C` / `#221803` | botão, selecionado, aba atual |
| `--suave` | `#E4F3F0` | `#1F3831` | fundo de item selecionado ou sob o mouse |
| `--destaque` | igual a `--acao` | igual a `--acao` | bloco principal: **um por tela** |
| `--ok`, `--atencao`, `--erro` | `#176E3B` `#7A5B00` `#A12D14` | `#6FD39A` `#F0C45A` `#FF8F7A` | só em selos e avisos |

Todo par de texto e fundo tem pelo menos 4,5:1. Não use azul, laranja ou vermelho como cor principal: são das companhias aéreas.

## 3. Letras (Google Fonts)

- **Literata** 500: nome de lugar, título de página, número muito grande. Espaço entre letras negativo.
- **Figtree** 400 a 750: todo o resto. Valores com números alinhados (`tabular-nums`).
- Corpo 16px, apoio 14,5px, rótulo 13,5px. Nada em caixa alta e nada em letra de código.

## 4. Forma

Margem de 28px (16px no celular), largura máxima de 1240px. Cards com canto de 18px, botões de 11px, fotos grandes de 10 a 24px.
Botões e campos com 44px ou mais de altura. Sombra suave só no que flutua (busca, mapa, aviso).

## 5. Peças

| Peça | Onde | Como é |
|---|---|---|
| Topo | todas | transparente sobre a foto; ganha fundo branco ao rolar no Início |
| Capa | `P.capaViagem` | foto do lugar com o nome gigante e os dias que faltam; nas páginas internas vira uma faixa |
| Abas | `#abas` | presas no topo, com a troca de viagem à esquerda |
| Busca | Início | preenche as perguntas da Nova viagem; não chama os agentes |
| Perguntas | `paginas/nova.js` | uma por vez, com resumo no fim. **Só o último botão gasta o limite do Claude** |
| Mapa em relevo | `relevo.js`, Destinos | posições reais, relevo ilustrativo (dito na tela). A régua de tempo pinta as estradas e aproxima o mapa |
| Dias | Viagem | a foto fica presa e troca conforme o dia que está na tela |
| Conta e reservas | Viagem | as mesmas marcações de Comprar e reservar |

### Imagens (`lugares.js`)

Ordem: foto baixada pelos agentes (`fotos.json`) > acervo livre em `public/fotos-lugares` > paisagem desenhada.
Nunca use a foto de um lugar para ilustrar outro. Os créditos do que aparece saem no rodapé.

### Card sem foto

Minimapa de 120px com a linha da partida até o lugar; sem coordenada, bloco escuro com o nome. O clique abre a rota no Google Maps.

## 6. Gráficos

Barras e células em `--tinta` e tons dela; só o valor em foco usa `--destaque`. Tooltip sempre escuro.

## 7. Movimento

- Troca de página: a foto do cartão cresce e vira a capa (View Transitions). Sem suporte, troca direto.
- Letras do destino sobem uma a uma; estradas se pintam; a câmera voa até a cidade escolhida.
- Conteúdo abaixo da tela entra ao aparecer (`P.sequencia`); números contam até o valor.
- Curva padrão `cubic-bezier(.22, .8, .22, 1)`. Tudo desligado com `prefers-reduced-motion`.

## 8. Se algo faltar

- Sem 3D ou sem internet para o three.js: Destinos abre na lista.
- Ranking sem coordenadas ou sem `partida`: só a lista.
- `localStorage` bloqueado: tema e marcações valem até fechar a página.

Antes de entregar qualquer mudança: conferir em 1366 e 390 de largura, nos dois temas, em simulação.
