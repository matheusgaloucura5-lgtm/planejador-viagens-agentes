# Planejador de Viagens com Agentes de IA

Sistema de agentes para o [Claude Code](https://claude.com/claude-code) que planeja viagens, bate-voltas e day use partindo de **Betim (MG)**, com um painel web local para acompanhar os resultados.

## Objetivo

Reunir em um só lugar o que normalmente exige dezenas de abas: onde ir, como chegar, onde ficar, o que fazer e quanto vai custar. Todo preço precisa ter fonte e data da consulta, e o que não tem preço oficial é marcado como estimativa. O sistema **só pesquisa e organiza**: não reserva nem compra nada.

## Arquitetura

Um arquivo `CLAUDE.md` funciona como **coordenador**. Ele faz o briefing, delega as pesquisas aos subagentes de `.claude/agents/` e junta os resultados.

Os 5 agentes principais:

| Agente | O que faz |
|---|---|
| `destinos` | Ranqueia destinos com nota de 0 a 10 |
| `hospedagem` | Hotéis, pousadas, chalés e a melhor região |
| `transporte` | Carro, ônibus, trem, avião, aluguel e carona |
| `roteiro-local` | O que fazer na cidade: passeios, comida e programas para chuva |
| `analista` | Confere preços, monta o roteiro e o orçamento |

Agentes de apoio:

| Agente | O que faz |
|---|---|
| `day-use` | Ranqueia lugares de day use perto de casa |
| `eventos` | Shows, festas e feiras nas datas |
| `fotos` | Galeria das hospedagens e passeios escolhidos |

Há ainda 6 agentes de desenvolvimento (`dev-backend`, `dev-frontend`, `dev-graficos`, `dev-design`, `dev-dados` e `dev-testes`), usados para construir e manter o painel em `painel/`.

## Como os agentes trabalham juntos

1. **Briefing:** o coordenador pergunta tipo de viagem, datas, grupo, orçamento, transporte, distância máxima, estilo e prioridade.
2. **Ranking:** `destinos` avalia distância (25%), custo (25%), estilo (25%), clima (15%) e variedade (10%). Se você indicar uma prioridade, o peso dela sobe para 40%. O fluxo **para** até você escolher.
3. **Pesquisa em paralelo:** `hospedagem`, `transporte`, `roteiro-local` e `eventos` trabalham ao mesmo tempo.
4. **Fotos e análise:** `fotos` monta as galerias e `analista` confere os valores e fecha o orçamento com 10% de reserva.
5. **Plano final:** o coordenador revisa as somas, resolve divergências e gera o roteiro com a lista do que comprar e reservar.

No **day use** o caminho é mais curto: ranking, escolha, transporte, fotos e plano final.

Cada viagem é gravada em `viagens/<nome>/` (arquivos `.md` e um `dados.json` que alimenta o painel). Essa pasta fica fora do repositório.

## Fontes pesquisadas

- **Hospedagem:** site oficial, Booking, Airbnb, Google Hotéis, Decolar, Hoteis.com, Trivago, Expedia e TripAdvisor
- **Transporte:** Google Maps, sites das viações, ClickBus, Buser, Guichê Virtual, Latam, Gol, Azul, Google Flights, Decolar, Rentcars e BlaBlaCar
- **Passeios:** sites oficiais de turismo, Google Maps, TripAdvisor, blogs de viagem, GetYourGuide e Civitatis
- **Eventos:** Sympla, Ingresse, Eventim, Ticket360, Bilheteria Digital e agendas das prefeituras

## Como usar

Requisitos: [Claude Code](https://claude.com/claude-code) instalado e logado, e [Node.js](https://nodejs.org) para o painel.

```bash
git clone https://github.com/matheusgaloucura5-lgtm/planejador-viagens-agentes.git
cd planejador-viagens-agentes
```

Ajuste o `perfil.md` com a sua cidade de partida e os dados do seu carro. Para calcular as distâncias a partir do seu endereço sem publicá-lo, copie o arquivo para `perfil.local.md` (ignorado pelo Git) e preencha lá: os agentes dão prioridade a ele.

**Conversando no Claude Code:**

```bash
claude
```

Depois peça: *"quero planejar uma viagem"*.

**Pelo painel web:**

```bash
node painel/server.js
```

Abra `http://localhost:3737`. No Windows, também dá para usar o `iniciar-painel.bat`. Para testar sem consumir o limite do Claude, use o `iniciar-painel-simulacao.bat` (dados falsos, porta 3738). Mais detalhes no [LEIA-ME.md](LEIA-ME.md).

## Autor

**Matheus Almeida** · [LinkedIn](https://www.linkedin.com/in/matheus-almeida-73477715b/)
