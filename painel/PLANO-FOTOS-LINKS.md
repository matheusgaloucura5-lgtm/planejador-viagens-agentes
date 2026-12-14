# Plano complementar: fotos e links de compra

Complementa o `painel/PLANO-PAINEL.md`. Vale para os agentes de viagem e para o painel.

## 1. Links "onde comprar / reservar" (todos os agentes)

Todo item que se compra ou reserva ganha uma lista `onde_comprar`, do mais confiável para o menos:

| Item | Fontes, nesta ordem |
|---|---|
| **Hospedagem** | Site oficial (reserva direta) · WhatsApp/telefone oficial · Booking · Airbnb · Decolar · Hoteis.com · Expedia |
| **Ônibus** | Site da viação · ClickBus · Buser · Guichê Virtual · bilheteria da rodoviária |
| **Avião** | Site da companhia (Latam, Gol, Azul) · Google Flights (comparar) · Decolar |
| **Aluguel de carro** | Localiza · Movida · Unidas · Rentcars (comparador) |
| **Carona** | BlaBlaCar |
| **Na cidade** | App Uber · App 99 · táxi (telefone da cooperativa local) |
| **Passeios e atrações** | Site oficial da atração · bilheteria oficial online · Sympla · GetYourGuide · Civitatis · "só na bilheteria" quando não houver venda online |
| **Eventos** | Sympla · Ingresse · Eventim · Ticket360 · Bilheteria Digital · site oficial do evento |
| **Restaurantes** | Site ou Instagram oficial (cardápio) · reserva por WhatsApp · Google Maps |

Cada link registra:
```json
{ "rotulo": "Reservar no site oficial", "url": "https://...", "tipo": "oficial | revenda | comparador | app | bilheteria",
  "preco": 440, "preco_unitario": 220, "unidade": "pessoa | noite | pessoa_noite | grupo",
  "preco_status": "confirmado | estimativa | antigo", "consultado_em": "2026-12-12" }
```

- `preco`: **total do grupo para as datas**. Quando a fonte der o valor unitário, grave também
  `preco_unitario` e `unidade`: `pessoa`, `noite`, `pessoa_noite` ou `grupo`.
- Sem link na web: `"url": null` e `"contato": { "whatsapp": "...", "telefone": "..." }` (só os que existirem).
  Venda apenas presencial: `"url": null` e `"so_bilheteria": true`.

**Regras de segurança dos links**
- Só domínios conhecidos da lista acima ou o site oficial encontrado pelo Google Maps ou pela prefeitura.
- Nunca indicar perfil de rede social desconhecido, link encurtado ou "promoção" que peça PIX direto
  a pessoa física. Se só houver esse caminho, marque `"alerta": "confirmar CNPJ e avaliações antes de pagar"`.
- Quando não der para ler o preço, o link é a **busca já preenchida** com destino, datas e pessoas.
- Os agentes nunca compram nem reservam. Só apontam onde.

## 2. Fotos

- Agente `fotos` (Etapa 2b, depois de hospedagem e roteiro-local, antes do analista).
- Script `painel/ferramentas/coletar-fotos.js` (site oficial/anúncio e Wikimedia Commons).
- Só as 3 indicações de hospedagem, os destaques do 04 e do 06 (sem repetir) e até 2 eventos ⭐; no máximo 8 fotos por lugar.
- Selo: o script recebe `--tipo oficial|anuncio` (padrão `anuncio`); `oficial` quando a página é o site oficial.
- Categorias: quarto, banheiro, por_dentro, por_fora, vista, atracao.
- Saída: `viagens/<slug>/fotos.json` + imagens em `viagens/<slug>/fotos/<id>/`.
- Uso pessoal: as fotos ficam no notebook; o painel não é publicado na internet.

## 3. No painel

- **Rota nova do servidor:** `GET /api/viagens/:slug/foto/:id/:arquivo` serve só imagens de
  `viagens/<slug>/fotos/<id>/` (nomes `^[0-9]{2}\.(jpg|png|webp)$`, `id` `^[a-z0-9-]{2,80}$`).
- **Rota nova do servidor:** `GET /api/viagens/:slug/fotos` devolve o `viagens/<slug>/fotos.json`.
- **Galeria** nos cards de hospedagem e de passeio: na hospedagem, abas *Quartos (`quarto` + `banheiro`) · Por dentro · Por fora · Vista*;
  nos passeios, uma aba só;
  clicar abre em tela cheia com setas; crédito embaixo ("Foto: site da Pousada X" ou autor + licença);
  selo **"foto do anúncio"**, **"foto oficial"** ou **"foto livre"**; botão **"Ver fotos de hóspedes"** (Google Maps).
  Antes de construir, mostrar **3 opções de visual** da galeria ao Matheus.
- **Botões "Onde comprar"** em cada card (o primeiro é o oficial, em destaque).
- **Página nova "Comprar e reservar"** (seção Resultado): checklist de tudo que precisa ser comprado
  ou reservado, agrupado por tipo, com o melhor link, preço, status do preço e prazo sugerido
  (ex.: "reservar até 20/12"). O Matheus marca o que já fez; a marcação fica salva em `localStorage`.

## 4. Ordem de construção (encaixa no plano principal)

| Etapa | Quem | Entrega |
|---|---|---|
| L1 | agentes de viagem | `onde_comprar` em hospedagem, transporte, roteiro-local, eventos e analista |
| L2 | `dev-dados` | `onde_comprar` e `fotos` no `painel/DADOS.md` e no `dados.json` |
| F1 | `fotos` | Fotos da viagem de teste (`fds-marco-2027`) |
| P4 | `dev-graficos` | Gráficos (como no plano principal) |
| P4b | `dev-backend` + `dev-frontend` | Rota de fotos, galeria (após escolha de 1 das 3 opções), botões e página "Comprar e reservar" |
| P5, P6 | como no plano principal | |
