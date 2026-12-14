# Plano de design — "Pôster ousado"

Direção escolhida pelo Matheus em 13/12/2026, inspirada no método do vídeo de referência
(nível 2: primeiro um **Design System**, depois as telas). Este arquivo é a fonte da verdade do visual.
Substitui as seções 3 e 6 do `PLANO-PAINEL.md` (cores, tipografia e movimento). Dados, rotas e páginas
continuam iguais.

## 1. Conceito

Painel com cara de **pôster de viagem**: tipografia gigante e condensada em caixa alta, contraste forte
preto × papel, blocos com borda grossa e **uma única cor viva** (laranja sinal). Números são protagonistas.
Fotos entram grandes, sem moldura arredondada. Nada de vidro, brilho ou gradiente.

## 2. Cores (tokens)

| Token | Claro (padrão) | Escuro | Uso |
|---|---|---|---|
| `--papel` | `#EDEDEA` | `#0E0E0E` | fundo da página |
| `--superficie` | `#FFFFFF` | `#1A1A1A` | cards |
| `--superficie-2` | `#F6F6F3` | `#232322` | linhas alternadas, áreas internas |
| `--tinta` | `#111111` | `#F2F2EE` | texto, bordas fortes, blocos pretos |
| `--tinta-2` | `#5A5A55` | `#9A9A94` | texto secundário |
| `--linha` | `#CFCFCA` | `#2C2C2A` | divisórias finas |
| `--destaque` | `#FF4D1F` | `#FF5A2E` | **a única cor viva**: 1 CTA por tela, item ativo, valor em foco |
| `--sobre-destaque` | `#111111` | `#111111` | texto sobre o laranja |
| `--ok` | `#1F8A4C` | `#3DBE75` | só em selos de status |
| `--atencao` | `#B88A00` | `#E8B820` | "estimativa", "a confirmar" |
| `--erro` | `#C4281C` | `#FF6B5E` | erros |

Regra: no máximo **um** bloco laranja grande por tela. Status usam selo pequeno, nunca blocos.

**Ajustes de contraste (etapa D0).** No tema claro, os selos não chegavam a 4,5:1, então os tokens
foram escurecidos: `--ok` `#1F8A4C` -> `#176E3B`, `--atencao` `#B88A00` -> `#7A5B00`,
`--erro` `#C4281C` -> `#B8241A`. Token novo `--sobre-tinta-2` (claro `#B4B4AE`, escuro `#4F4F4A`): texto
secundário dentro de blocos `--tinta`, onde `--tinta-2` não passa. `--destaque` não é usado como cor de texto.
Os valores em vigor estão em `painel/public/css/tokens.css`.

**Menu lateral (ajuste do Matheus na D0).** O menu tem tokens próprios, para não inverter no tema escuro.
O tema claro segue como bloco `--tinta`.

| Token | Claro | Escuro | Uso |
|---|---|---|---|
| `--menu-fundo` | `--tinta` | `#000000` | fundo do menu |
| `--menu-texto` | `--papel` | `#F2F2EE` | itens e número do rodapé |
| `--menu-texto-2` | `--sobre-tinta-2` | `#9A9A94` | rótulos apagados |
| `--menu-linha` | `--sobre-tinta-2` | `#2C2C2A` | linha acima do rodapé |
| `--menu-ativo` | `--destaque` | `--destaque` | barra do item ativo |
| `--menu-divisoria` | transparente | `--linha` | divisória de 1px na borda direita do menu (preto sobre `--papel` dá só 1,09:1) |

## 3. Tipografia (Google Fonts)

- **Display:** `Archivo` (eixo de largura 62–125): `font-stretch: 75%`, peso 800, **caixa alta**,
  `letter-spacing: -0.02em`, `line-height: 0.9`.
- **Texto:** `Inter` 400/500.
- **Dados e rótulos:** `JetBrains Mono` 500, números tabulares.

| Nível | Tamanho | Fonte |
|---|---|---|
| `display-xl` | clamp(56px, 7vw, 104px) | Archivo condensada (nome do destino) |
| `display-l` | 64px | Archivo condensada (título de página) |
| `display-m` | 40px | Archivo condensada (números de KPI) |
| `h3` | 22px | Archivo 700, sem condensar |
| `corpo` | 15px / 1.6 | Inter |
| `pequeno` | 13px | Inter |
| `rotulo` | 11px, caixa alta, `letter-spacing: 0.08em` | JetBrains Mono |

## 4. Forma e espaço

- Grade de 12 colunas, espaço entre colunas de 16px, margem de 32px (16px no celular).
- Espaçamento em múltiplos de 4: 4, 8, 12, 16, 24, 32, 48, 64.
- **Bordas:** 1.5px sólida `--tinta` nos cards principais; 1px `--linha` nas divisórias.
- **Cantos:** 6px nos cards, 4px nos botões, 999px só em selos.
- **Sombras:** nenhuma. No hover de botões e cards clicáveis: sombra dura `4px 4px 0 var(--tinta)`
  e deslocamento de -2px.

## 5. Componentes

| Componente | Visual |
|---|---|
| **Menu lateral** | bloco `--menu-fundo` (claro: `--tinta`; escuro: preto `#000`) com textos `--menu-texto` claros em caixa alta (rótulo mono); item ativo com barra laranja de 4px à esquerda; rodapé com "Orçamento usado" em número grande, nas mesmas cores do menu; no escuro, divisória de 1px `--linha` à direita |
| **Topo** | faixa fina com caminho (mono), busca Ctrl+K com borda 1.5px, selo de sincronização, botão de tema |
| **Faixa rolante** | logo abaixo do topo: `TIRADENTES — 10.03—12.03 — CASAL — R$ 1.396 —` em mono, rolando devagar (parada com reduced-motion) |
| **Cabeçalho da viagem** | nome do destino em `display-xl`, linha de dados em mono |
| **KPI** | bloco com rótulo mono, número `display-m`; o KPI principal em bloco `--tinta` (texto papel), invertido nos dois temas (claro no tema escuro); a folga em bloco `--destaque` |
| **Card** | `--superficie`, borda 1.5px, título `h3`, rótulos mono |
| **Botão primário** | fundo `--tinta`, texto papel, caixa alta, seta `→` |
| **Botão destaque (1 por tela)** | fundo `--destaque`, texto `--sobre-destaque` |
| **Botão secundário** | borda 1.5px, fundo transparente |
| **Selo** | pílula pequena em mono: `ESTIMATIVA` (atencao), `CONFIRMADO` (ok), `ANTIGO` (tinta-2) |
| **Tabela** | cabeçalho em rótulo mono com linha de 1.5px embaixo; linhas com divisória fina; números alinhados à direita |
| **Galeria** | foto grande sem cantos arredondados, contador em mono no canto, abas em rótulo mono sublinhadas no ativo, miniaturas quadradas |
| **Chat** | balões retos com borda 1.5px; mensagem do Matheus em `--tinta` com texto papel; botão enviar quadrado laranja |
| **Card sem foto** | vale para day use, hospedagem, passeio e evento; ver abaixo |
| **Estados vazios** | frase grande em display-m ("NADA POR AQUI AINDA") + ação |

### Card sem foto (opção B, escolhida pelo Matheus em 13/12/2026)

- No lugar da foto, um **minimapa** quadrado de 120px; no celular (até 640px) vira uma faixa de 100% × 120px no topo.
- Leaflet com os tiles cinza do mapa principal. Partida = quadrado preto, lugar = quadrado laranja, linha tracejada entre os dois.
- Etiqueta mono no canto: `CASA → 18 KM`. Hospedagem, passeio e evento partem da hospedagem escolhida (`HOSP. → 2 KM`);
  sem hospedagem na viagem, ou no card da própria hospedagem escolhida, partem de casa.
- Estático (sem zoom nem arrastar); o clique abre a rota no Google Maps. Carrega só quando o card aparece na tela.
- Sem coordenadas: **cartaz** (opção A), bloco preto com o nome em display condensado, distância e nota.
- Card sem a coluna de foto: minimapa ao lado do cabeçalho; abaixo, dados em 2 colunas e, na largura toda, "onde comprar" com as lojas lado a lado.
  O botão `Fotos de visitantes ↗` (Google Maps) fica junto dos botões de reservar.

## 6. Gráficos e mapa

- Tudo em `--tinta` e cinzas; **só o valor em foco** em `--destaque` (ex.: destino escolhido, dia mais caro).
- Barras retas (sem cantos), linhas de 2px, sem preenchimento em gradiente.
- Heatmap: escala de `--superficie-2` até `--tinta`, com a célula máxima em `--destaque`.
- Blocos 3D: faces em tons de cinza com bordas `--tinta`; bloco em foco laranja.
- Gauge: arco grosso, número no meio em `display-m`.
- Mapa: tiles do OpenStreetMap em escala de cinza (tema claro) e invertidos (tema escuro);
  pinos quadrados pretos com número; escolhido em laranja; tooltip em bloco preto com texto mono.

## 7. Movimento

- Troca de página: corte rápido + deslize de 16px (180 ms, `cubic-bezier(.2,.8,.2,1)`).
- Títulos display entram subindo por máscara (cada linha, 60 ms de atraso).
- Números contam até o valor (600 ms).
- Hover: sombra dura aparece em 120 ms.
- Faixa rolante: 40 s por volta.
- Tudo desligado com `prefers-reduced-motion`.

## 8. Etapas

| Etapa | Agente | Entrega | Como conferir |
|---|---|---|---|
| D0 | `dev-design` | `painel/public/css/tokens.css` e `painel/public/design-system.html` (vitrine de cores, fontes e todos os componentes, nos dois temas) | Abrir `localhost:3737/design-system.html` |
| D1 | `dev-frontend` | Esqueleto com o novo visual: menu, topo, faixa rolante, tipografia, temas, transições | Navegar entre páginas |
| D2 | `dev-frontend` | Todas as páginas e cards (incluindo galeria, Comprar e reservar, chat) | Percorrer as páginas nos dois temas |
| D3 | `dev-graficos` | Gráficos, heatmap, blocos 3D, gauges e mapa no novo estilo | Passar o mouse e girar |
| D4 | `dev-testes` | Capturas de todas as páginas (claro, escuro, celular) + lista do que destoa do Design System | Relatório `painel/TESTES-DESIGN.md` |
