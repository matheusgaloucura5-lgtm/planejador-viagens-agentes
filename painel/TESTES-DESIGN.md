# Testes de design (D4 e complemento) - 13/12/2026

> Este relatório é do visual anterior. Em 25/12/2026 o painel ganhou o visual "daqui" (ver `PLANO-DESIGN.md`).

Testado em simulação, porta 3748, com cópias de `fds-marco-2027` e viagens de teste (viagem e day use),
no Chrome sem janela em 1440px e 390px, nos temas claro (1440) e escuro (390), com os dois temas em mapa,
Orçamento e card "Agentes ao vivo". O Claude de verdade não foi chamado. Nenhum código foi alterado.

**Resultado:** das 15 pendências da D4, 12 corrigidas e 3 abertas. 6 achados novos (3 médios, 3 leves).
Em aberto: 0 graves, 3 médios, 6 leves.

## Em aberto

Nada em aberto da lista (conferido em 13/12/2026, sem rodar o dev-testes completo).

| # | Situação | Como foi conferida |
|---|---|---|
| N1 | Já estava corrigido no código | Só no código |
| N2 | Corrigido (Tab preso e nome acessível; o resto já estava) | Navegador |
| N3 | Já estava corrigido no código | Só no código |
| N4 | Corrigido | Navegador |
| N5 | Corrigido | Navegador |
| N6 | Corrigido | Só no código |
| 11 | Corrigido (botões "Tipo" com `--canto-btn`) | Só no código |
| 13 | Corrigido nos textos; tamanhos de ícone continuam fora da escala de propósito | Só no código |
| 14 | Corrigido (seção "Componentes do painel" na vitrine) | Navegador |

## Pendências da D4 corrigidas

| # | Correção | Como foi conferida |
|---|---|---|
| 1 | Orçamento: só a folga em laranja grande; barras e gauge em tinta, base e pessimista (resta a barra de 6px do menu no estouro) | Navegador |
| 2 | Menu sem orçamento ou sem teto: "sem teto definido", sem barra | Navegador |
| 3 | Grupos de pinos sem sobreposição (1440, 1024, 390; fechados e abertos) | Navegador, medido |
| 4 | Rótulo do escolhido cortado com reticências no desktop; oculto no celular, e o tooltip abre no toque e fecha no toque fora | Navegador, com nome longo |
| 5 | Grupo com hospedagem indicada aparece marcado | Navegador |
| 6 | Selo "ABRE NA DATA" em uma linha | Navegador |
| 7 | Day use: "Como chegar" e "Waze" em todos | Só no código |
| 8 | "Gasto por dia" escondido com um só dia | Navegador (categorias zeradas: só no código) |
| 9 | "Day use" fora do menu em viagem sem day use | Navegador |
| 10 | Distância padrão "Fim de semana"; campo "Qual destino?" | Navegador |
| 12 | Alvos de 36px no celular | Só no código |
| 15 | "Viagens salvas" sem o caminho `viagens/` | Só no código |

## Interações

| Interação | Resultado |
|---|---|
| Nova viagem (viagem e day use) até o ranking | OK |
| Escolher destino: 1 ou 2, aviso no 3º, desmarcar, Enter e espaço | OK (ressalva N5) |
| "Já tem plano final": Cancelar e "Pesquisar de novo" | OK (o 409 no console é esperado) |
| Escolher day use: 1 ou 2, aviso no 3º, planejar 1 | OK |
| Progresso ao vivo: fila, rodando, concluído, contador, botões travados, troca de página, fechar aviso | OK (ressalva N1) |
| Falha simulada na busca | Mensagem clara (ressalva N6) |
| Chat: vazio, "digitando", resposta, erro com texto devolvido, sair e voltar, mensagem longa, HTML na pergunta | OK, nada executou nem vazou a tela |
| Ctrl+K: atalho, botão, busca sem acento, Enter, Esc, clique fora, trocar de viagem | OK (ressalvas N3 e N4) |
| Galeria em tela cheia: abrir, setas, volta ao início, Tab preso, Esc, X, devolver foco, deslize no celular, troca de página, Ctrl+K bloqueado | OK |
| Modal do roteiro: abrir por card, heatmap, bloco 3D e teclado; Esc, X, fundo; cabe nas duas larguras | Abre e fecha; foco com defeito (N2) |
| `prefers-reduced-motion` (Visão geral, Orçamento, Roteiro, chat, busca, progresso) | OK: nenhuma animação rodando (sem a preferência, até 25) |
| Erros de JavaScript no console | Nenhum (só o `favicon.ico` do script de teste, 409 e 502 provocados) |

## A confirmar

- Roteiro: célula máxima do heatmap e bloco 3D em laranja ao mesmo tempo. Decisão de design.

## Observações de dados (não são de design)

Na viagem de teste `fds-marco-2027`, as hospedagens indicadas aparecem "Sem fotos salvas" e Casa no Centro e
Pousada Exemplo não têm coordenadas, então não entram no mapa.

## Não testado

- Enviar a pesquisa com 2 destinos ou 2 day uses marcados; falha no meio do planejamento; clicar em "Buscar de novo".
- Deslize nas animações do mapa e do Leaflet com movimento reduzido (zoom e arraste).
- Escape com dados hostis em tooltips, modal, busca e na página Day use (só o chat foi executado).
- Contraste em gráficos (canvas e SVG), mapa e texto sobre fotos.
- Leitor de tela, celular real, Firefox e Edge.
