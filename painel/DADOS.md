# Contrato de dados: `viagens/<slug>/dados.json`

Quem escreve: o **coordenador**, ao fim de cada etapa (veja a regra no `CLAUDE.md`).
Quem lê: o painel (`painel/server.js` e `painel/public/`). O painel lê **só** este arquivo para números e gráficos, e os `.md` para as telas de texto (as galerias usam também o `fotos.json`, descrito no fim).
Exemplo fictício usado abaixo: viagem `fds-marco-2027` (as pastas de viagem ficam fora do repositório). Versão do contrato: `schema_versao = 1`.

## Regras gerais

| Regra | Detalhe |
|---|---|
| Datas | ISO: `2027-03-10`. Data e hora: `2026-12-11T15:00:00-03:00` |
| Dinheiro | Número em reais, sem símbolo (`1421`, `6.33`). Nunca texto |
| Tempo | Minutos (`120`) |
| Notas | 0 a 10. Risco de chuva: 0 a 1 |
| Dado que falta | `null` (nunca `0`, nunca texto vazio) e registre em `lacunas` |
| Faixa de valores | Campos `*_min` e `*_max` guardam a faixa do `.md`. O campo sem sufixo guarda o valor **usado no orçamento do `05-analise.md`**; se o 05 não usa, o limite superior da faixa |
| Não apagar | Ao atualizar numa etapa nova, mantenha o que as etapas anteriores já gravaram |
| Texto | Português, igual aos `.md` |

## Valores fixos

### `etapa` (0 a 4)

| Valor | Etapa | O que já existe na pasta | Campos que ficam preenchidos |
|---|---|---|---|
| 0 | Briefing | `00` | `briefing` |
| 1 | Destinos | `00`, `01` | + `destinos`, `destinos_descartados` |
| 2 | Pesquisa | `00` a `04b` | + `hospedagem`, `transporte`, `roteiro` (rascunho do 04), `eventos` |
| 3 | Análise | `00` a `05` | + `orcamento`, `confianca_precos`, `pendencias`; `roteiro` passa a ter os custos do 05 |
| 4 | Plano final | `00` a `06` | + `destaques`, `levar`, `agentes` completos |

Antes da etapa 2, os campos das etapas futuras ficam ausentes ou `null` (listas vazias `[]`).
Viagens com `tipo: "day_use"` usam só as etapas 0, 1 e 4 (ver "Day use").

### `tipo` (tipo da viagem)

| Valor | O que é | Fluxo |
|---|---|---|
| `viagem` | Viagem com pernoite. **Chave ausente = `viagem`** (dados antigos continuam válidos) | etapas 0 a 4 |
| `bate_volta` | Vai e volta no mesmo dia para um destino. `briefing.noites = 0`, sem `hospedagem` (chave ausente) | etapas 0 a 4 |
| `day_use` | Escolha de um lugar que vende o dia, perto de casa | etapas 0, 1 e 4 |

`tipo` é o da viagem (raiz). Não confundir com `briefing.distancia_max = "bate_volta"`, que é só o raio da busca, nem com o `tipo` de uma opção.

### `preco_status`

| Valor | Quando usar |
|---|---|
| `confirmado` | O preço foi visto em fonte oficial ou de venda, para as datas da viagem ou de data recente |
| `estimativa` | O `.md` marca "estimativa", ou o valor foi calculado ou suposto (ex.: diária de blog x 2 noites) |
| `antigo` | O `.md` traz um preço de fonte real, mas de data antiga (ex.: ingresso de 2023) e sem atualização |

### `periodo`

`manha`, `tarde`, `noite`. O **almoço entra em `tarde`** (o 05 separa o almoço, o painel não).

### `chuva_nivel` e `chuva_risco`

| `chuva_nivel` | `chuva_risco` | Critério (04, seção 8) |
|---|---|---|
| `baixo` | 0.2 | Atividade coberta ou centro histórico |
| `medio` | 0.5 | Depende do clima (cachoeiras, mirantes, estrada, Bichinho ao ar livre) |
| `alto` | 0.8 | Trilha da Serra de São José, cachoeiras com trilha longa |
| `null` | `null` | Sem atividade (ex.: "em casa") |

Os `.md` só dizem baixo, médio ou alto. O número é derivado desta tabela.

### Outros vocabulários

| Campo | Valores |
|---|---|
| `briefing.estilos[]` | `natureza`, `praia`, `historica`, `gastronomia`, `aventura`, `romantico`, `noturna`, `descanso` |
| `briefing.prioridade` | `preco`, `distancia`, `estilo`, `clima` |
| `briefing.distancia_max` | `bate_volta` (2h), `fim_de_semana` (4h), `feriado` (7h), `ferias` |
| `briefing.modo_destino` | `A`, `B`, `C` |
| `hospedagem.opcoes[].faixa` | `economica`, `custo_beneficio`, `especial` |
| `hospedagem.indicacoes[].selo` | `economica` (💰), `custo_beneficio` (⭐), `casal` (💕) |
| `transporte.opcoes[].tipo` | `carro`, `onibus`, `trem`, `aviao`, `aluguel`, `carona` |
| `agentes[].status` | `ok`, `rodando`, `erro`, `pendente` |
| `pendencias[].tipo` | `reservar`, `confirmar` |
| `onde_comprar[].tipo` | `oficial`, `revenda`, `comparador`, `app`, `bilheteria` |
| `fotos.json`: `itens[].tipo` | `hospedagem`, `passeio`, `evento`, `day_use`, `destino` |
| `fotos.json`: `itens[].status` | `ok`, `sem_fotos`, `bloqueado` |
| `fotos.json`: `fotos[].categoria` | `quarto`, `banheiro`, `por_dentro`, `por_fora`, `vista`, `atracao`, `capa` |
| `fotos.json`: `fotos[].tipo_foto` | `anuncio`, `livre`, `oficial` |

## Campos da raiz

| Campo | Tipo | Vem de | Exemplo |
|---|---|---|---|
| `schema_versao` | número | fixo | `1` |
| `tipo` (opcional) | `viagem`/`bate_volta`/`day_use`; ausente = `viagem` | `00-briefing.md` | `"day_use"` |
| `day_use` (opcional) | objeto | `01b-dayuse.md` (`tipo = day_use`) ou `04-roteiro.md`, categoria "Day use no destino" | ver "Day use" |
| `slug` | texto | nome da pasta | `"fds-marco-2027"` |
| `nome` | texto | destino escolhido (ou nome da viagem antes da escolha) | `"Tiradentes"` |
| `etapa` | inteiro 0 a 4 | última etapa concluída | `4` |
| `atualizado_em` | data e hora | momento da gravação | `"2026-12-11T15:00:00-03:00"` |
| `consulta` | data | "Consulta feita em" dos `.md` | `"2026-12-11"` |
| `partida` (opcional) | objeto `{rotulo, lat, lon}` | `00` e `03`; ver "Coordenadas e mapa" | `{"rotulo":"Betim, MG","lat":null,"lon":null}` |
| `destino_escolhido` | texto ou `null` | `01` + escolha do Matheus | `"Tiradentes"` |
| `briefing` | objeto | `00-briefing.md` | abaixo |
| `destinos` | lista | `01-destinos.md` | abaixo |
| `destinos_descartados` | lista | `01`, "Descartados na triagem" | `[{"nome":"Carrancas","motivo":"..."}]` |
| `hospedagem` | objeto | `02-hospedagem.md` | abaixo |
| `transporte` | objeto | `03-transporte.md` | abaixo |
| `roteiro` | lista | `04-roteiro.md` e `05-analise.md` seção 3 | abaixo |
| `destaques` | objeto | `06-plano-final.md` seção 4 | abaixo |
| `eventos` | lista | `04b-eventos.md` | abaixo |
| `eventos_status` | texto | `04b` | `"agenda_nao_divulgada"` ou `"ok"` |
| `eventos_obs` | texto | `04b` | `"Nenhum evento confirmado nas datas..."` |
| `eventos_fora_da_viagem` | lista | `04b` | abaixo |
| `eventos_busca` | lista | `04b` seção 6 | `[{"nome":"Sympla, Tiradentes","link":"https://..."}]` |
| `orcamento` | objeto | `05-analise.md` seções 4 e 5 | abaixo |
| `confianca_precos` | número 0 a 1 | calculado do `orcamento.itens` | `0.02` |
| `pendencias` | lista | `05` seção 7 e `06` seção 5 | abaixo |
| `levar` | lista de texto | `05` seção 7 | `["Capa de chuva"]` |
| `agentes` | lista | arquivos existentes | abaixo |
| `fotos` (opcional) | texto | `fotos.json`, gravado pelo agente `fotos` (Etapa 2b; `etapa` continua `2`) | `"fotos.json"` |
| `lacunas` | lista | gerado pelo coordenador | `[{"campo":"agentes[].fim","motivo":"..."}]` |

## `briefing` (`00-briefing.md`)

| Campo | Tipo | Exemplo |
|---|---|---|
| `criado_em` | data | `"2026-12-11"` |
| `origem` | texto | `"Betim (MG)"` |
| `modo_destino` | `A`/`B`/`C` | `"B"` |
| `datas` | `[início, fim]` | `["2027-03-10","2027-03-12"]` |
| `dias`, `noites` | inteiros | `3`, `2` |
| `pessoas` | inteiro | `2` |
| `perfil` | texto | `"casal"` |
| `orcamento` | número (R$) | `1500` |
| `transporte` | `carro`, `onibus`, `aviao` | `"carro"` |
| `aceita_onibus` | booleano | `true` |
| `distancia_max` | texto (tabela acima) | `"fim_de_semana"` |
| `distancia_max_horas` | número | `4` |
| `estilos` | lista | `["natureza","gastronomia","romantico"]` |
| `prioridade` | texto | `"preco"` |
| `pesos` | objeto `custo, distancia, estilo, clima, variedade` (soma 1) | `{"custo":0.4,"distancia":0.2,...}` |

## `destinos[]` (`01-destinos.md`, tabela do ranking)

| Campo | Tipo | Exemplo |
|---|---|---|
| `pos` | inteiro | `3` |
| `nome` | texto | `"Tiradentes"` |
| `km` | número | `120` (em intervalo, usa o **maior** valor) |
| `minutos` | número | `112` (`1h52`; em intervalo, o maior) |
| `distancia_texto` | texto | `"120 km / 1h52"` (original do `.md`) |
| `custo` | número (R$) | `1325` |
| `custo_obs` | texto ou `null` | `"Sem pedágios (MG-050)..."` |
| `custo_itens` | objeto `combustivel, hospedagem, alimentacao, passeios` | `{"combustivel":155,"hospedagem":600,"alimentacao":450,"passeios":120}` |
| `acima_do_teto` | booleano | `false` (`custo` > `briefing.orcamento`) |
| `notas` | objeto `custo, distancia, estilo, clima, variedade` (0 a 10) | `{"custo":6,"distancia":8,"estilo":8,"clima":6,"variedade":10}` |
| `nota_final` | número | `7.1` |
| `motivo` | texto | `"Mais coisas para fazer..."` |
| `escolhido` | booleano | `true` |

## `hospedagem` (`02-hospedagem.md`)

| Campo | Tipo | Exemplo |
|---|---|---|
| `regiao` | texto | melhor região para ficar |
| `noites` | inteiro | `2` |
| `teto_referencia` | número | `600` (40% do orçamento) |
| `teto_referencia_obs` | texto | `"40% de R$ 1.500"` |
| `consulta`, `aviso` | data, texto | aviso de que os preços são estimativa |
| `opcoes[]` | lista | abaixo |
| `indicacoes[]` | lista `{selo, nome, total_min, total_max, link}` | 3 indicações finais |
| `escolha_analise` | texto | recomendação do `05` |
| `confirmar_preco[]` | lista `{nome, link}` | lista "Confirmar preço" |
| `alertas[]` | lista de texto | seção "Alertas" |

`opcoes[]`:

| Campo | Tipo | Exemplo |
|---|---|---|
| `endereco` (opcional) | texto do `02`; `"endereço a confirmar"` quando não houver fonte segura | `"R. Exemplo, 100, Tiradentes"` |
| `faixa` | texto | `"economica"` |
| `nome`, `local` | texto | `"Pousada Vila Real (Pilar)"` |
| `diaria_min`, `diaria_max` | número ou `null` | `180`, `288` |
| `total_min`, `total_max` | número | `360`, `440` (2 noites) |
| `total` | número | `440` (valor usado no orçamento do 05, ou o máximo) |
| `nota` | número ou `null` | `8.8` (Booking; em intervalo, o maior) |
| `estacionamento` | booleano ou `null` | `true` (`null` = não confirmado) |
| `cancelamento` | texto ou `null` | `null` |
| `preco_status` | texto | `"estimativa"` |
| `link` | texto | `"https://..."` |
| `observacao` | texto ou `null` | notas do `.md` |

## `transporte` (`03-transporte.md`)

| Campo | Tipo | Exemplo |
|---|---|---|
| `consulta`, `aviso` | data, texto | |
| `opcoes[]` | lista | abaixo |
| `recomendado` | `tipo` | `"carro"` |
| `recomendacao_texto` | texto | seção 6 do 03 |
| `combustivel` | objeto `km_total, consumo_kml, litros, preco_litro, custo, preco_status, obs, link` | `{"km_total":260,"consumo_kml":11,"preco_litro":6.33,"custo":150}` |
| `rota`, `distancia_km` | texto, número | `"... BR-356 ..."`, `110` |
| `locomocao_destino[]` | lista `{trecho, modo, custo_min, custo_max, preco_status, conta}` | Uber/99/táxi/ônibus por trecho, com a conta em texto |

`opcoes[]`:

| Campo | Tipo | Exemplo |
|---|---|---|
| `tipo`, `nome` | texto | `"carro"`, `"Uber ou carro alugado"` |
| `total` | número ou `null` | `150` (usado no orçamento; ônibus usa o máximo) |
| `total_min`, `total_max` | número ou `null` | `150`, `270` |
| `tempo_min` | minutos ou `null` | `120` (por trecho) |
| `viavel` | booleano ou `null` | `false` para avião |
| `preco_status` | texto ou `null` | `"estimativa"` |
| `detalhe` | objeto ou `null` | `{"combustivel":150,"pedagio":0,...}` |
| `pros`, `contras` | listas de texto | |
| `observacao`, `link` | texto ou `null` | |

## `roteiro[]` (`04-roteiro.md` + `05-analise.md` seção 3)

Uma linha por dia e período (3 por dia). Custos são do **casal**, sem combustível, hospedagem e locomoção.

| Campo | Tipo | Exemplo |
|---|---|---|
| `data` | data | `"2027-03-11"` |
| `dia_semana` | texto | `"segunda"` |
| `periodo` | `manha`/`tarde`/`noite` | `"manha"` |
| `atividade` | texto | `"Parque das Andorinhas..."` |
| `local` | texto | `"Parque das Andorinhas"` |
| `horario` | texto | `"Chegar às 8h"` |
| `custo` | número | `0` (soma de `itens`) |
| `itens` | lista `{nome, custo}` | `[{"nome":"Almoço self-service (2 x R$ 40)","custo":80}]` |
| `chuva_nivel` | `baixo`/`medio`/`alto`/`null` | `"medio"` |
| `chuva_risco` | 0 a 1 ou `null` | `0.5` |
| `plano_b` | texto ou `null` | `"Museu de Sant'Ana + Museu do Oratório"` |
| `precisa_reservar` | booleano | `true` (jantar de segunda) |

## `destaques` (`06-plano-final.md` seção 4)

| Campo | Tipo |
|---|---|
| `top5[]` | `{pos, titulo, detalhe, custo_pp}` (`custo_pp` em R$ por pessoa) |
| `date[]` | lista de texto (opções de date) |
| `fora_do_plano[]` | lista de texto |

## `eventos[]` (`04b-eventos.md`)

Só eventos **dentro das datas** e que servem ao perfil (o painel usa o tamanho desta lista no contador vermelho). Lista vazia = estado vazio amigável.

| Campo | Tipo | Exemplo |
|---|---|---|
| `nome` | texto | |
| `inicio`, `fim` | data e hora | `"2027-03-11T20:00"` |
| `local` | texto | |
| `preco` | número ou `null` | `40` |
| `preco_status` | texto | `"confirmado"` |
| `destaque` | booleano | ⭐ |
| `comprar_antes` | booleano | |
| `link` | texto | |

`eventos_fora_da_viagem[]` (itens achados mas descartados): `{nome, inicio, fim, preco, preco_obs, motivo, link}`.

## `orcamento` (`05-analise.md`)

| Campo | Tipo | Exemplo |
|---|---|---|
| `base`, `pessimista` | número | `1421`, `1615` (totais com reserva) |
| `teto` | número | `1500` |
| `subtotal_base`, `subtotal_pessimista` | número | `1292`, `1468` |
| `reserva_base`, `reserva_pessimista` | número | `129`, `147` (10%, arredondado) |
| `folga_base`, `folga_pessimista` | número (negativo = estouro) | `79`, `-115` |
| `categorias` | objeto `transporte, hospedagem, alimentacao, passeios, locomocao, reserva` | `{"transporte":150,"hospedagem":440,...}` |
| `categorias_pessimista` | idem | hospedagem `616`, reserva `147` |
| `cenario_pessimista_regra` | texto | `"+40% na hospedagem (diária R$ 308)"` |
| `itens[]` | `{categoria, item, base, pessimista, preco_status, link}` | cada linha do orçamento; a soma por categoria bate com `categorias` |
| `gasto_por_dia[]` | `{data, total}` | `{"data":"2027-03-11","total":320}` (só passeios e alimentação) |
| `gasto_por_dia_obs` | texto | |
| `enxuto` | `{ajustes[{item, economia}], economia_total, subtotal, reserva, total, folga, base_de_calculo}` | `total 1450`, `folga 50` |
| `limite_diaria` | `{padrao, enxuto}` | `{"padrao":255,"enxuto":330}` |
| `cafe_nao_incluso_extra` | número | `80` |
| `comparacao_hospedagem[]` | `{opcao, diaria_min, diaria_max, total_min, total_max, folga_min, folga_max, pessimista_total, pessimista_folga}` | |
| `fora_do_plano[]` | `{item, custo}` (custo em texto) | |

Conferência obrigatória antes de gravar: soma de `itens[].base` = `subtotal_base`; `reserva` = 10% do subtotal; `base` = subtotal + reserva; `folga` = `teto` - total; soma de `gasto_por_dia` = passeios + alimentação.

## `confianca_precos`

Fração do subtotal base coberta por preços confiáveis, de 0 a 1, com 2 casas:

```
confianca_precos = soma(item.base x peso) / subtotal_base
peso: confirmado = 1, antigo = 0.5, estimativa = 0
```

Usa `orcamento.itens`. Exemplo: só R$ 42 de ingressos de 2023 (`antigo`) em R$ 1.292 dá `0.02`.

## `pendencias[]` (`05` seção 7 e `06` seção 5)

`{ordem, tipo, texto, contato}`. `tipo` é `reservar` ou `confirmar`. `contato` é telefone em texto ou `null`.

## `agentes[]`

`{nome, arquivo, status, fim}`. `fim` é horário `"HH:MM"` ou `null`. Durante uma execução ao vivo o servidor sobrepõe o `status` pelo progresso real; este campo guarda o registro final.

## `lacunas[]`

`{campo, motivo}`. Todo campo `null` por falta de dado deve aparecer aqui com o motivo.
Exceção: `preco` e `preco_status` de um link sem preço, `url` de link com `contato` ou `so_bilheteria`, `reservar_ate` sem prazo e `lat`/`lon` não precisam de lacuna.

## Coordenadas e mapa (opcionais)

Todos os campos desta seção são opcionais. `dados.json` antigos continuam válidos (`schema_versao` segue `1`).

### Campos

| Onde | Campo | Tipo | Vem de |
|---|---|---|---|
| raiz | `partida.rotulo` | texto, só bairro e cidade (`"Betim, MG"`) | `00`, `03` |
| raiz | `partida.lat`, `partida.lon` | número ou `null` | geocodificação do bairro |
| `destinos[]` | `lat`, `lon` | número ou `null` | colunas latitude e longitude do `01` |
| `hospedagem.opcoes[]` | `lat`, `lon` | número ou `null` | `02` |
| `roteiro[]` | `lugares[]` | lista `{nome, lat, lon}` | `04` (e `05`, se trocar o passeio) |
| `eventos[]` | `lat`, `lon` | número ou `null` | `04b` (local do evento) |

`lat` e `lon` são graus decimais (WGS84) em número, com ponto: `-21.1102`, `-44.1781`. Vêm sempre em par: os dois com valor ou os dois `null`. No `.md`, "não encontrado" vira `null`.

**Privacidade:** `partida` nunca leva rua, número, CEP nem a coordenada de um endereço. O rótulo é só bairro e cidade, e a coordenada é a do bairro. Isso vale também para o `geo-cache.json` e para o que é enviado ao geocodificador.

### `roteiro[].lugares[]`

Os lugares visitados naquele `data` + `periodo`, na ordem da visita. O `roteiro[]` em si não tem `lat`/`lon`: a posição está só em `lugares[]`.

| Campo | Tipo | Exemplo |
|---|---|---|
| `nome` | texto: um único lugar físico, com nome que dê para procurar no mapa | `"Museu de Sant'Ana"` |
| `lat`, `lon` | número ou `null` | `null` |

- Um item por lugar. Texto como `"Centro / Antônio Dias / Carmo"` (campo `local`) não é um lugar.
- Se o lugar também está em `compras[]`, use o mesmo texto em `nome` e `item`.
- Opções alternativas (`"Casa do Ouvidor ou O Passo"`) entram as duas.
- Não entram: deslocamentos, a hospedagem, a casa (`partida`) e os lugares do `plano_b`.
- Sem lugar (ex.: "em casa"): `[]`.

### Minimapa dos cards sem foto

Se faltar coordenada, o front pede `/api/geocodificar` quando o card aparece na tela (nome + cidade; no day use, depois o endereço) e o resultado fica só no `geo-cache.json`. No day use, descarta ponto a mais de `km` × 1,1 + 3 da partida em linha reta. A distância da etiqueta é o `km` de estrada no day use; nos demais, a linha reta. "Hospedagem escolhida" = `hospedagem.opcoes[].escolhido`; sem marcação, a indicação `custo_beneficio`.

### Geocodificação (`painel`, backend)

Preenche o que estiver ausente ou `null` no `dados.json`. Ordem de preferência: coordenada que já está no `dados.json` (vinda do `.md`), depois o `geo-cache.json`, depois o Nominatim. Nunca sobrescreve um par já preenchido.

| Regra | Detalhe |
|---|---|
| Consulta | `nome` sem o trecho entre parênteses + cidade do destino + `MG, Brasil`. Para `partida`, o `rotulo` + `MG, Brasil` |
| Nominatim | No máximo 1 pedido por segundo; `User-Agent` genérico (ex.: `painel-viagens/1.0`), sem nome nem e-mail |
| Conferência | Lugar do destino (hospedagem, passeio, evento): descartar resultado a mais de 40 km do destino escolhido. Destino: descartar se a distância em linha reta da partida passar do `km` de estrada (+10% de margem) |
| Não achou | Mantém `null`, sem estimar, e grava no cache para não repetir a busca |

`viagens/<slug>/geo-cache.json` é um objeto cuja chave é a consulta em minúsculas e sem acentos:

```json
{
  "museu de sant'ana, tiradentes, mg, brasil": { "lat": null, "lon": null, "consultado_em": "2026-12-12" }
}
```

O coordenador, ao regravar o `dados.json`, mantém `partida`, `lat`, `lon` e `lugares[]` que já existem (casando pelo `nome`).

### Mapa (`painel`, gráficos)

| Modo | Pontos | Sem coordenada |
|---|---|---|
| Região | `partida` + `destinos[]` do ranking; destaque em `escolhido: true` | o destino fica fora do mapa e aparece na lista "sem localização" |
| Destino | `hospedagem.opcoes[]` (destaque nas de `indicacoes[]`, pelo `nome`), `roteiro[].lugares[]` e `eventos[]` | idem, por item |

- Campo ausente e `null` são iguais: não desenhe o ponto e nunca use `0, 0` nem o centro da cidade no lugar.
- Lugar repetido em vários períodos vira um só ponto, com os dias e períodos no detalhe.
- Sem `partida` com coordenada, o modo Região enquadra só os destinos.
- Sem nenhum ponto no modo, mostre um estado vazio ("Sem coordenadas para este mapa"). O resto da página funciona normalmente.

## `onde_comprar` e `reservar_ate` (opcionais)

Onde comprar ou reservar cada item. Os agentes nunca compram nem reservam; o painel só aponta o link.
Ausentes em `dados.json` antigos, que continuam válidos (`schema_versao` segue `1`): o painel trata campo ausente como lista vazia ou `null`.

### De onde vem

Seção `## Onde comprar / reservar` de cada `.md`, um único bloco `json`: `[{ "item": "<nome igual ao das tabelas>", "onde_comprar": [...] }]`.

| Arquivo | Vai para |
|---|---|
| `02-hospedagem.md` | `hospedagem.opcoes[]` |
| `03-transporte.md` | `transporte.opcoes[]` e `transporte.locomocao_destino[]` |
| `04-roteiro.md` | `roteiro[].compras[]` |
| `04b-eventos.md` | `eventos[]` |
| `05-analise.md` | os mesmos objetos: substitui a lista dos itens que o 05 cita e acrescenta `reservar_ate` |

Item que o 05 não cita mantém a lista do arquivo de origem. Não grave a lista em `hospedagem.indicacoes[]`, `orcamento.itens[]` nem `destaques`: o painel chega à hospedagem indicada pelo `nome` em `opcoes[]`.
`item` do `.md` que não corresponde a nenhum objeto do `dados.json` (ex.: passeio fora do plano) não é gravado; se ele faz parte do plano, registre em `lacunas`.

### Campos no objeto

| Objeto | Campos novos | Exemplo |
|---|---|---|
| `hospedagem.opcoes[]` | `onde_comprar`, `reservar_ate` | `"reservar_ate": "2026-12-20"` |
| `transporte.opcoes[]` | `onde_comprar`, `reservar_ate` | ônibus: viação, ClickBus, Buser |
| `transporte.locomocao_destino[]` | `onde_comprar`, `reservar_ate` | app Uber, táxi local |
| `eventos[]` | `onde_comprar`, `reservar_ate` | Sympla |
| `roteiro[]` | `compras[]`: `{item, onde_comprar, reservar_ate}` | um período pode ter vários passeios ou restaurantes |

| Campo | Tipo | Vem de | Exemplo |
|---|---|---|---|
| `item` (só em `compras[]`) | texto | `item` do bloco `json` | `"Museu de Sant'Ana"` |
| `onde_comprar` | lista, do mais confiável para o menos (a ordem é mantida; o primeiro é o destaque) | bloco `json` | abaixo |
| `reservar_ate` | data ou `null` | `05` | `"2026-12-20"` |

### Cada link de `onde_comprar[]`

| Campo | Tipo | Exemplo |
|---|---|---|
| `rotulo` | texto | `"Reservar no site oficial"` |
| `url` | texto `http(s)` ou `null` (sem link na web) | `"https://exemplo.com.br/reservas"` |
| `contato` (opcional) | objeto `{whatsapp, telefone}`, só os que existirem; quando `url` é `null` | `{"telefone": "(31) 0000-0000"}` |
| `so_bilheteria` (opcional) | `true` quando a venda é só presencial (`url` `null`) | `true` |
| `gratuito` (opcional) | `true` quando não há ingresso (`preco` `0`); o item não entra no checklist | `true` |
| `tipo` | `oficial`/`revenda`/`comparador`/`app`/`bilheteria` | `"oficial"` |
| `preco` | número ou `null`: **total do grupo para as datas** | `440` |
| `preco_unitario` (opcional) | número, quando a fonte der | `220` |
| `unidade` (opcional) | unidade do `preco_unitario`: `pessoa`, `noite`, `pessoa_noite`, `grupo` | `"noite"` |
| `preco_status` | `confirmado`/`estimativa`/`antigo` ou `null` (sem preço) | `"confirmado"` |
| `consultado_em` | data | `"2026-12-12"` |
| `alerta` (opcional) | texto; ausente quando não há | `"confirmar CNPJ e avaliações antes de pagar"` |

Exemplo (valores ilustrativos):

```json
{
  "nome": "Pousada Exemplo",
  "reservar_ate": "2026-12-20",
  "onde_comprar": [
    { "rotulo": "Reservar no site oficial", "url": "https://exemplo.com.br/reservas", "tipo": "oficial",
      "preco": 440, "preco_unitario": 220, "unidade": "noite", "preco_status": "confirmado", "consultado_em": "2026-12-12" },
    { "rotulo": "Booking", "url": "https://www.booking.com/", "tipo": "revenda",
      "preco": null, "preco_status": null, "consultado_em": "2026-12-12" }
  ]
}
```

### Página "Comprar e reservar"

O grupo vem do lugar onde o item está, não do `tipo` do link.

| Grupo | Lê de | O que entra |
|---|---|---|
| Hospedagem | `hospedagem.opcoes[]` | as que estão em `indicacoes[]` (alternativas: escolhe-se uma) |
| Transporte | `transporte.opcoes[]` e `locomocao_destino[]` | a opção de `recomendado` e os trechos com `onde_comprar` |
| Passeios e restaurantes | `roteiro[].compras[]` | todos; item repetido em dois períodos aparece uma vez |
| Eventos | `eventos[]` | os com `onde_comprar` |
| Day use | `day_use.opcoes[]` | as com `escolhido: true` (nenhuma escolhida = grupo vazio) |

| Coluna | Valor |
|---|---|
| Melhor link | `onde_comprar[0]`; com `url` `null`, mostra o `contato` ou "só na bilheteria" |
| Preço e status | `preco` (total do grupo) e `preco_status` de `onde_comprar[0]`; com `preco_unitario`, mostra também "R$ X por `unidade`"; `null` aparece como "sem preço" |
| Prazo | `reservar_ate`; data dentro da viagem aparece como "no dia" |
| Marcação "já fiz" | fica só no `localStorage`, com chave `slug + grupo + nome do item`; não vai para o `dados.json` |

## `fotos` e `fotos.json` (opcionais)

No `dados.json`, `"fotos": "fotos.json"` só indica que existe `viagens/<slug>/fotos.json`. Chave ausente = viagem sem fotos.
As imagens ficam em `viagens/<slug>/fotos/<id>/` e são de uso pessoal. O painel lê o arquivo por `GET /api/viagens/:slug/fotos`.
Galeria: na hospedagem, abas Quartos (`quarto` + `banheiro`), Por dentro, Por fora e Vista; nos passeios, uma aba só.

| Campo do `fotos.json` | Tipo | Vem de | Exemplo |
|---|---|---|---|
| `atualizado_em` | data e hora | momento da coleta | `"2026-12-12T13:00:00-03:00"` |
| `itens[].id` | texto `^[a-z0-9-]{2,80}$`, nome da pasta | nome do lugar | `"pousada-exemplo"` |
| `itens[].tipo` | `hospedagem`/`passeio`/`evento`/`day_use`/`destino` | origem do item | `"hospedagem"` |
| `itens[].nome` | texto | `01b`, `02`, `04` ou `04b` | `"Pousada Exemplo"` |
| `itens[].indicacao` | selo da hospedagem; `null` ou ausente nos demais | `02` | `"economica"` |
| `itens[].pagina_fonte` | texto | página de onde vieram as fotos | `"https://..."` |
| `itens[].google_maps_fotos` | texto | busca no Google Maps ("Ver fotos de hóspedes") | `"https://www.google.com/maps/search/?api=1&query=..."` |
| `itens[].status` | `ok`/`sem_fotos`/`bloqueado` | resultado da coleta | `"ok"` |
| `itens[].fotos[]` | lista, até 8 | `coletar-fotos.js` + classificação | abaixo |

| Campo de `fotos[]` | Tipo | Exemplo |
|---|---|---|
| `arquivo` | caminho a partir da raiz do projeto; nome `NN.jpg`, `.png` ou `.webp` | `"viagens/<slug>/fotos/pousada-exemplo/01.jpg"` |
| `categoria` | ver "Outros vocabulários" | `"quarto"` |
| `descricao` | texto | `"Quarto casal com varanda"` |
| `fonte` | texto | `"https://..."` |
| `credito` | texto | `"exemplo.com.br"` |
| `licenca` | texto ou `null` | `null` |
| `tipo_foto` | `anuncio`/`livre`/`oficial` (selo na galeria) | `"oficial"` |
| `verificar` | booleano (`true` = não há certeza de que é do lugar) | `false` |

### Foto de capa do ranking (`--capa`)

Depois do ranking de day use, de destinos e de hospedagem, o coordenador baixa **1 foto** de cada opção com site oficial:

```
node painel/ferramentas/coletar-fotos.js pagina --capa --url "<site oficial>" --saida viagens/<slug>/fotos/<id> --nome "<nome no dados.json>" --item day_use|hospedagem|destino
```

- Usa `og:image` e, na falta, a imagem do JSON-LD. Sem nenhuma, não grava nada (o card mostra o minimapa).
- O próprio script grava o item no `fotos.json` (`categoria: "capa"`, `tipo_foto: "oficial"`, sem classificação) e a chave `fotos` no `dados.json`. Item que já tem foto não é alterado.
- A galeria completa continua só depois da escolha e **substitui** a capa daquele lugar. Os outros itens são mantidos.

### Ligação entre `fotos.json` e `dados.json`

Pelo `nome`, comparado sem maiúsculas, acentos e trecho entre parênteses (ex.: `Pousada Exemplo (Centro)` = `Pousada Exemplo`).

| `itens[].tipo` | Procurar em |
|---|---|
| `hospedagem` | `hospedagem.opcoes[].nome` (`indicacao` = `indicacoes[].selo`) |
| `passeio` | `roteiro[].compras[].item`, `roteiro[].local` ou `destaques.top5[].titulo` (o agente `fotos` cobre os destaques do `04` e do `06`, sem repetir) |
| `evento` | `eventos[].nome` |
| `day_use` | `day_use.opcoes[].nome` |
| `destino` | `destinos[].nome` (guardada; o painel ainda não mostra card de destino) |

Sem correspondência, o painel não mostra galeria nesse card. A imagem é servida por `id` + nome do arquivo (`/api/viagens/:slug/foto/:id/:arquivo`).

## Horários por dia e categoria das compras (opcionais)

| Campo | Tipo | Vem de | Exemplo |
|---|---|---|---|
| `funcionamento[]` | lista `{nome, dias: {"AAAA-MM-DD": texto}}`; `nome` igual ao de `roteiro[].lugares[]` | calendário do `04` | `{"nome":"Museu de Sant'Ana","dias":{"2027-03-10":"8h-17h"}}` |
| `roteiro[].compras[].categoria` | `passeio` ou `restaurante` | coordenador | `"restaurante"` |

Lugar ou dia sem registro em `funcionamento`: o painel mostra "confirmar".

`roteiro[].lugares[].endereco` (opcional): texto com endereço de site oficial, prefeitura ou Google Maps; `"endereço a confirmar"` sem fonte segura.
`orcamento.sem_mina` (opcional): versão do orçamento sem o passeio cortado.
No checklist, se `onde_comprar[0]` não tem preço, o painel mostra o do primeiro link que tiver, com o rótulo de origem.

## Day use (chave `day_use`, opcional)

Um único formato de card para os dois usos:

| Uso | `tipo` da viagem | `day_use.origem` | Vem de | `km`, `minutos` e rota partem de |
|---|---|---|---|---|
| A viagem é um day use | `day_use` | `casa` | `01b-dayuse.md` (agente `day-use`) | `partida` |
| "Day use no destino", dentro de uma viagem | `viagem` ou `bate_volta` | `destino` | `04-roteiro.md`, categoria "Day use no destino" (agente `roteiro-local`) | hospedagem ou centro do destino |

O coordenador grava em `day_use` também o segundo caso (não vai para `roteiro[]` nem para chave própria). Se a opção entrar no plano, aparece **também** em `roteiro[]`, com o mesmo nome em `lugares[].nome` e `compras[].item` (`categoria: "passeio"`), e é marcada com `escolhido: true`.
Chave ausente = não pesquisado. `opcoes: []` = pesquisado e nada relevante (explique em `aviso`).

### `day_use`

| Campo | Tipo | Exemplo |
|---|---|---|
| `origem` | `casa`/`destino` | `"casa"` |
| `consulta` | data | `"2026-12-13"` |
| `data` | data avaliada (base de `abre_na_data` e dos preços); `null` no uso `destino` com vários dias | `"2027-03-10"` |
| `aviso` | texto ou `null` | chuva, lotação |
| `raio_minutos` | minutos (só ida) | `90` |
| `pesos` | objeto `custo, estrutura, avaliacao, distancia, estilo` (soma 1); `null` sem notas | `{"custo":0.3,"estrutura":0.25,"avaliacao":0.2,"distancia":0.15,"estilo":0.1}` |
| `combustivel_base` | objeto `{consumo_kml, preco_litro, preco_status, link}` ou `null` | consumo vem do `perfil.md` |
| `opcoes[]` | lista, **até 8**, na ordem de `pos` | abaixo |
| `outras_opcoes[]` | lista `{nome, cidade, minutos, total_grupo, motivo, link}` | `[]` |
| `confirmar_preco[]` | lista `{nome, link, contato}` | mesmo `contato` de `onde_comprar` |
| `fontes[]` | lista `{rotulo, url, consultado_em}` | |

### `day_use.opcoes[]`

Todos os campos estão sempre presentes (`null` ou `[]` quando não há dado), exceto `reservar_ate` e `onde_comprar`, que seguem a seção própria.

| Campo | Tipo | Exemplo |
|---|---|---|
| `pos` | inteiro (por `nota_final`) | `1` |
| `nome` | texto, único na lista (chave das fotos) | `"Sítio Exemplo"` |
| `tipo` | `pousada`/`hotel_fazenda`/`clube`/`sitio`/`parque`/`resort` | `"sitio"` |
| `cidade` | texto | `"Igarapé"` |
| `km` | número, só ida | `25` |
| `minutos` | número, só ida | `40` |
| `preco_adulto` | R$ por adulto na `data` | `90` |
| `preco_crianca` | R$ por criança na `data`; `0` = não paga | `45` |
| `crianca_faixa` | texto | `"6 a 12 anos; até 5 não paga"` |
| `preco_obs` | texto (mudança em fim de semana ou feriado) | `"Feriado: R$ 110"` |
| `total_grupo` | entradas de todo o grupo, sem transporte | `180` |
| `combustivel` | custo de ida e volta de Uber ou carro alugado, em R$ (o nome da chave foi mantido) | `35.17` |
| `custo_total` | `total_grupo` + `combustivel` + pedágio; `null` se faltar parcela | `215.17` |
| `preco_status` | `confirmado`/`estimativa`/`antigo`/`null` | `"estimativa"` |
| `inclui[]` | códigos: `piscina`, `almoco`, `cafe`, `bebidas`, `cachoeira`, `trilha`, `area_kids`, `quarto`, `estacionamento` (só o que a fonte confirma) | `["piscina","almoco"]` |
| `inclui_obs` | texto | `"Bebidas à parte"` |
| `nao_inclui[]` | lista de texto | `["Toalha"]` |
| `regras` | objeto `{levar_comida, pets, levar_toalha, idade_minima, obs}`: `levar_comida` e `pets` = permitido (booleano ou `null`); `levar_toalha` = precisa levar (booleano ou `null`); `idade_minima` número ou `null`; `obs` texto ou `null` | `{"levar_comida":false,"pets":null,"levar_toalha":true,"idade_minima":null,"obs":null}` |
| `funcionamento` | texto (dias e horários) | `"Sáb, dom e feriados, 9h-17h"` |
| `abre_na_data` | `true`/`false`/`null` (`null` = confirmar) | `true` |
| `reserva` | objeto `{precisa, antecedencia, vagas_limitadas}`: booleano ou `null`, texto ou `null`, booleano ou `null` | `{"precisa":true,"antecedencia":"3 dias","vagas_limitadas":true}` |
| `reservar_ate` (opcional) | data ou `null` | `"2027-03-07"` |
| `avaliacao` | objeto `{nota, quantidade, fonte}`; `nota` na escala do Google, **0 a 5** | `{"nota":4.6,"quantidade":320,"fonte":"Google Maps"}` |
| `endereco` | texto; `"endereço a confirmar"` sem fonte segura | |
| `lat`, `lon` | número ou `null`, sempre em par | `-20.0700` |
| `link_mapa` | URL do lugar no Google Maps | |
| `rota_maps`, `rota_waze` | URL da rota; origem só com bairro (se o perfil tiver) e cidade (nunca rua e número) | |
| `onde_comprar` (opcional) | lista, mesmo formato da seção "`onde_comprar` e `reservar_ate`"; `preco` = total do grupo | venda só na portaria: `url: null`, `so_bilheteria: true`, `tipo: "bilheteria"` |
| `link` | página fonte da pesquisa ou `null` | |
| `notas` | objeto `custo, estrutura, avaliacao, distancia, estilo` (0 a 10) ou `null` | obrigatório com `origem: "casa"` |
| `nota_final` | 0 a 10 ou `null` | `7.8` |
| `motivo` | texto | |
| `alertas[]` | lista de texto | `["Cachoeira: risco em dia de chuva"]` |
| `citado` | booleano (⭐, citado pelo Matheus; entra sempre nas 8) | `false` |
| `escolhido` | booleano | `false` |

Com `origem: "destino"`, `pos` é a ordem de recomendação, `notas`, `nota_final` e `pesos` podem ser `null` (sem lacuna), e `combustivel` é o trecho a partir da hospedagem.

### Como o day use usa as chaves existentes (`tipo = day_use`)

| Etapa | Arquivos | O que fica no `dados.json` |
|---|---|---|
| 0 Briefing | `00` | `tipo`, `briefing`, `partida`, `destinos: []` |
| 1 Ranking | `01b-dayuse.md` | + `day_use`. Os lugares **não** vão para `destinos[]` |
| 4 Plano final | `06-plano-final.md` | + escolha, `transporte`, `orcamento`, `confianca_precos`, `pendencias`, `levar`, `roteiro` |

| Chave | Uso no day use |
|---|---|
| `briefing` | Mesmos campos, com `dias: 1`, `noites: 0`, `datas: [d, d]`, `distancia_max: "bate_volta"`, `distancia_max_horas: 1.5` se não informado. Novos e opcionais: `adultos`, `criancas` (inteiros; `pessoas` = soma), `idades_criancas[]`, `datas_possiveis[]`, `lugares_citados[]`. `modo_destino` pode ficar ausente |
| `destino_escolhido`, `nome` | Antes da escolha: `null` e o nome da viagem. Depois: o `nome` da opção, que também recebe `escolhido: true` |
| `destinos`, `destinos_descartados` | `[]` |
| `hospedagem` | Ausente |
| `transporte` | Etapa 4: `opcoes[]` com `tipo: "carro"`, `recomendado: "carro"`, `combustivel` e `distancia_km` (só ida) do lugar escolhido. Antes disso, o combustível de cada opção está em `day_use.opcoes[].combustivel` |
| `orcamento` | Etapa 4, mesmo formato e mesmas conferências. Entradas em `categorias.passeios`; combustível em `transporte`; comida não incluída em `alimentacao`; `hospedagem` e `locomocao` = `0` (não há esse custo); 10% em `reserva`. `teto` = `briefing.orcamento` |
| `roteiro` | Etapa 4, mesmo formato, só o dia escolhido; pode ser `[]` |
| `eventos` | `[]` |
| `agentes` | `{"nome":"day-use","arquivo":"01b-dayuse.md",...}` |

Campos que não se aplicam ao day use não precisam de lacuna.

### Fotos do day use

Mesmo `fotos.json` e mesmas pastas: `viagens/<slug>/fotos/<id>/NN.jpg`, um item por lugar com `tipo: "day_use"`, `indicacao: null`, `nome` igual ao de `day_use.opcoes[]`, até 8 fotos, mesmas `categoria` e `tipo_foto`. Vale para os dois usos (`casa` e `destino`). No `dados.json`, `"fotos": "fotos.json"`; coletar fotos não muda a `etapa`.
