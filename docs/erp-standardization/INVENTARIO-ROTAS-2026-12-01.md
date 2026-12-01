# Inventário de rotas do SYSNQRA ERP Industrial — 2026-12-01

Gerado a partir de `src/AppEntryV2.tsx`. Registra as rotas declaradas e a situação de revisão. Uma rota cadastrada não comprova, sozinha, que a tela esteja funcional ou homologada.

- Declarações `<Route path>`: **342**
- Rotas únicas: **342**
- Rotas revisadas com selo laranja: **18**
- Rota utilitária fora de `<Route>`: `/scanner-mobile/:sessao_id` (resolvida pelo pathname no AppEntryV2, linha 305)

## Rotas revisadas com selo laranja

- `/pageprincipal/cadastros/produtos` — Revisada neste ciclo
- `/pageprincipal/estoque/validade` — Revisada neste ciclo
- `/pageprincipal/vendas/novo-pedido` — Revisada neste ciclo
- `/pageprincipal/vendas/carteira` — Revisada neste ciclo
- `/pageprincipal/pcp/pedidos-pendentes` — Revisada neste ciclo
- `/pageprincipal/financeiro` — Revisada neste ciclo
- `/pageprincipal/financeiro/fluxo-caixa` — Revisada neste ciclo
- `/pageprincipal/financeiro/centros-custos` — Revisada neste ciclo
- `/pageprincipal/qualidade/moagem-reaproveitamento` — Revisada neste ciclo
- `/pageprincipal/qualidade/mtr-coleta-borracha` — Revisada neste ciclo
- `/pageprincipal/qualidade/auditorias` — Revisada neste ciclo
- `/pageprincipal/qualidade/graficos-refugo` — Revisada neste ciclo
- `/pageprincipal/compras/rfq` — Revisada neste ciclo
- `/pageprincipal/estoque/mapa-enderecos` — Revisada neste ciclo
- `/pageprincipal/estoque/movimentacao-inventario` — Revisada neste ciclo
- `/pageprincipal/estoque/recebimento-lotes` — Revisada neste ciclo
- `/pageprincipal/recebimento-materiais` — Revisada neste ciclo
- `/pageprincipal/chao-de-fabrica/consumo-materia-prima` — Revisada neste ciclo

## Inventário completo do roteador

| # | Path declarado | Linha em AppEntryV2.tsx | Situação |
|---:|---|---:|---|
| 1 | `/cadastro-master` | 313 | Pendente de auditoria/homologação |
| 2 | `/pageprincipal` | 314 | Pendente de auditoria/homologação |
| 3 | `ajuda` | 315 | Pendente de auditoria/homologação |
| 4 | `financeiro` | 316 | Revisada · laranja |
| 5 | `compras` | 318 | Pendente de auditoria/homologação |
| 6 | `compras/solicitacao` | 319 | Pendente de auditoria/homologação |
| 7 | `compras/requisicoes` | 320 | Pendente de auditoria/homologação |
| 8 | `rh` | 321 | Pendente de auditoria/homologação |
| 9 | `rh/gestao-pessoas` | 322 | Pendente de auditoria/homologação |
| 10 | `rh/funcionarios` | 323 | Pendente de auditoria/homologação |
| 11 | `rh/ponto-presenca` | 324 | Pendente de auditoria/homologação |
| 12 | `rh/treinamentos` | 325 | Pendente de auditoria/homologação |
| 13 | `rh/avaliacoes` | 326 | Pendente de auditoria/homologação |
| 14 | `rh/ausencias` | 327 | Pendente de auditoria/homologação |
| 15 | `rh/acidentes` | 328 | Pendente de auditoria/homologação |
| 16 | `rh/documentos` | 329 | Pendente de auditoria/homologação |
| 17 | `rh/turnos` | 330 | Pendente de auditoria/homologação |
| 18 | `rh/turnos-escalas` | 331 | Pendente de auditoria/homologação |
| 19 | `rh/epis` | 332 | Pendente de auditoria/homologação |
| 20 | `rh/entrega-epis` | 333 | Pendente de auditoria/homologação |
| 21 | `rh/epis/entregas` | 334 | Pendente de auditoria/homologação |
| 22 | `pcp/fichas-processo` | 335 | Pendente de auditoria/homologação |
| 23 | `pcp/roteiro-producao` | 336 | Pendente de auditoria/homologação |
| 24 | `qualidade/rpnc` | 337 | Pendente de auditoria/homologação |
| 25 | `qualidade/rpnc-formulario` | 338 | Pendente de auditoria/homologação |
| 26 | `qualidade/formulario-rpnc` | 339 | Pendente de auditoria/homologação |
| 27 | `qualidade/rnc-capa` | 340 | Pendente de auditoria/homologação |
| 28 | `qualidade/auditorias` | 341 | Revisada · laranja |
| 29 | `comissoes` | 342 | Pendente de auditoria/homologação |
| 30 | `comissoes/regras` | 343 | Pendente de auditoria/homologação |
| 31 | `comissoes/calculo` | 344 | Pendente de auditoria/homologação |
| 32 | `comissoes/perfil` | 345 | Pendente de auditoria/homologação |
| 33 | `comissoes/auditoria` | 346 | Pendente de auditoria/homologação |
| 34 | `controladoria` | 347 | Pendente de auditoria/homologação |
| 35 | `controladoria/retificacao-assistente` | 348 | Pendente de auditoria/homologação |
| 36 | `controladoria/auditoria-comissoes` | 349 | Pendente de auditoria/homologação |
| 37 | `controladoria/cadastro-decimais` | 350 | Pendente de auditoria/homologação |
| 38 | `controladoria/lucratividade` | 351 | Pendente de auditoria/homologação |
| 39 | `controladoria/razao-geral` | 352 | Pendente de auditoria/homologação |
| 40 | `controladoria/retificacao-pedido/:pedidoId` | 353 | Pendente de auditoria/homologação |
| 41 | `financeiro/conciliacao-bancaria` | 354 | Pendente de auditoria/homologação |
| 42 | `financeiro/importar-extratos` | 355 | Pendente de auditoria/homologação |
| 43 | `financeiro/centros-custos` | 356 | Revisada · laranja |
| 44 | `vendas/lista-precos-cliente` | 357 | Pendente de auditoria/homologação |
| 45 | `financeiro/lista-precos-cliente` | 358 | Pendente de auditoria/homologação |
| 46 | `administracao-configuracoes` | 359 | Pendente de auditoria/homologação |
| 47 | `configuracoes-usuario` | 360 | Pendente de auditoria/homologação |
| 48 | `fiscal` | 361 | Pendente de auditoria/homologação |
| 49 | `fiscal/emissao` | 362 | Pendente de auditoria/homologação |
| 50 | `fiscal/bloco-k-custo-real` | 363 | Pendente de auditoria/homologação |
| 51 | `pcp` | 364 | Pendente de auditoria/homologação |
| 52 | `pcp/roteiros` | 365 | Pendente de auditoria/homologação |
| 53 | `pcp/capacidade` | 366 | Pendente de auditoria/homologação |
| 54 | `chao-de-fabrica/postos` | 367 | Pendente de auditoria/homologação |
| 55 | `chao-de-fabrica/portal-operador` | 368 | Pendente de auditoria/homologação |
| 56 | `chao-de-fabrica/apontamento-operador` | 369 | Pendente de auditoria/homologação |
| 57 | `chao-de-fabrica/consumo-materia-prima` | 370 | Revisada · laranja |
| 58 | `paquimetro` | 371 | Pendente de auditoria/homologação |
| 59 | `qualidade/ged` | 372 | Pendente de auditoria/homologação |
| 60 | `estoque/auditoria-saldos` | 373 | Pendente de auditoria/homologação |
| 61 | `estoque/balanco` | 374 | Pendente de auditoria/homologação |
| 62 | `estoque/depreciacao` | 375 | Pendente de auditoria/homologação |
| 63 | `financeiro/conciliacao` | 377 | Pendente de auditoria/homologação |
| 64 | `financeiro/extrato` | 378 | Pendente de auditoria/homologação |
| 65 | `financeiro/lista-precos` | 379 | Pendente de auditoria/homologação |
| 66 | `financeiro/comissoes` | 380 | Pendente de auditoria/homologação |
| 67 | `financeiro/comissoes/regras` | 381 | Pendente de auditoria/homologação |
| 68 | `financeiro/comissoes/perfil` | 382 | Pendente de auditoria/homologação |
| 69 | `financeiro/auditoria-comissoes` | 383 | Pendente de auditoria/homologação |
| 70 | `financeiro/decimais` | 384 | Pendente de auditoria/homologação |
| 71 | `financeiro/lucratividade` | 385 | Pendente de auditoria/homologação |
| 72 | `financeiro/retificacao` | 386 | Pendente de auditoria/homologação |
| 73 | `financeiro/retificacao-assistente` | 387 | Pendente de auditoria/homologação |
| 74 | `financeiro/notas-debito` | 388 | Pendente de auditoria/homologação |
| 75 | `financeiro/notas-debito-clientes` | 389 | Pendente de auditoria/homologação |
| 76 | `financeiro/notas-debito/configuracoes` | 390 | Pendente de auditoria/homologação |
| 77 | `financeiro/notas-debito/:id/pod` | 391 | Pendente de auditoria/homologação |
| 78 | `fiscal/ano` | 392 | Pendente de auditoria/homologação |
| 79 | `fiscal/classificacao` | 393 | Pendente de auditoria/homologação |
| 80 | `fiscal/auditoria-documental` | 394 | Pendente de auditoria/homologação |
| 81 | `fiscal/estorno` | 395 | Pendente de auditoria/homologação |
| 82 | `fiscal/razao` | 396 | Pendente de auditoria/homologação |
| 83 | `master` | 397 | Pendente de auditoria/homologação |
| 84 | `cadastros/produtos` | 401 | Revisada · laranja |
| 85 | `cadastros/produtos/imprimir` | 402 | Pendente de auditoria/homologação |
| 86 | `cadastros/produtos/fiscal` | 403 | Pendente de auditoria/homologação |
| 87 | `cadastros/produtos/ficha-tecnica` | 404 | Pendente de auditoria/homologação |
| 88 | `cadastros/produtos/parametros-codigo` | 405 | Pendente de auditoria/homologação |
| 89 | `cadastros/ajuda/ficha-tecnica` | 406 | Pendente de auditoria/homologação |
| 90 | `cadastros/ajuda/listagem-produtos` | 407 | Pendente de auditoria/homologação |
| 91 | `cadastros/ajuda/parametros-codigo` | 408 | Pendente de auditoria/homologação |
| 92 | `recuperar-senha` | 409 | Pendente de auditoria/homologação |
| 93 | `tablet/dashboard` | 410 | Pendente de auditoria/homologação |
| 94 | `tablet/home` | 411 | Pendente de auditoria/homologação |
| 95 | `vendas` | 412 | Pendente de auditoria/homologação |
| 96 | `vendas/dashboard` | 413 | Pendente de auditoria/homologação |
| 97 | `vendas/pdv` | 414 | Pendente de auditoria/homologação |
| 98 | `vendas/tablet` | 415 | Pendente de auditoria/homologação |
| 99 | `vendas/novo-pedido` | 416 | Revisada · laranja |
| 100 | `vendas/carteira` | 417 | Revisada · laranja |
| 101 | `vendas/orcamentos` | 418 | Pendente de auditoria/homologação |
| 102 | `vendas/reajuste` | 419 | Pendente de auditoria/homologação |
| 103 | `financeiro/fluxo-caixa` | 420 | Revisada · laranja |
| 104 | `financeiro/contas-pagar` | 421 | Pendente de auditoria/homologação |
| 105 | `financeiro/contas-receber` | 422 | Pendente de auditoria/homologação |
| 106 | `financeiro/caixa` | 423 | Pendente de auditoria/homologação |
| 107 | `vendas/status` | 424 | Pendente de auditoria/homologação |
| 108 | `vendas/pedido/:id` | 425 | Pendente de auditoria/homologação |
| 109 | `vendas/catalogo-digital/gestao` | 426 | Pendente de auditoria/homologação |
| 110 | `vendas/clientes` | 427 | Pendente de auditoria/homologação |
| 111 | `cadastros/clientes` | 428 | Pendente de auditoria/homologação |
| 112 | `cadastros/fornecedores` | 429 | Pendente de auditoria/homologação |
| 113 | `vendas/catalogo-digital` | 430 | Pendente de auditoria/homologação |
| 114 | `vendas/analise-custos` | 431 | Pendente de auditoria/homologação |
| 115 | `vendas/dashboard-graficos` | 432 | Pendente de auditoria/homologação |
| 116 | `vendas/metas` | 433 | Pendente de auditoria/homologação |
| 117 | `vendas/relatorios` | 434 | Pendente de auditoria/homologação |
| 118 | `vendas/configuracoes` | 435 | Pendente de auditoria/homologação |
| 119 | `vendas/estoque` | 436 | Pendente de auditoria/homologação |
| 120 | `vendas/expedicao` | 437 | Pendente de auditoria/homologação |
| 121 | `vendas/engenharia` | 438 | Pendente de auditoria/homologação |
| 122 | `vendas/materiais` | 439 | Pendente de auditoria/homologação |
| 123 | `vendas/mrp` | 440 | Pendente de auditoria/homologação |
| 124 | `vendas/chao-de-fabrica` | 441 | Pendente de auditoria/homologação |
| 125 | `operacao-industrial` | 442 | Pendente de auditoria/homologação |
| 126 | `vendas/qualidade` | 443 | Pendente de auditoria/homologação |
| 127 | `vendas/sgq` | 444 | Pendente de auditoria/homologação |
| 128 | `vendas/fluxo-caixa` | 445 | Pendente de auditoria/homologação |
| 129 | `engenharia/produtos` | 446 | Pendente de auditoria/homologação |
| 130 | `engenharia/bom` | 447 | Pendente de auditoria/homologação |
| 131 | `engenharia/roteiros` | 448 | Pendente de auditoria/homologação |
| 132 | `estoque/enderecos` | 449 | Pendente de auditoria/homologação |
| 133 | `estoque/movimentacoes` | 450 | Pendente de auditoria/homologação |
| 134 | `qualidade/especificacoes` | 451 | Pendente de auditoria/homologação |
| 135 | `qualidade/fmea` | 452 | Pendente de auditoria/homologação |
| 136 | `qualidade/ishikawa` | 453 | Pendente de auditoria/homologação |
| 137 | `qualidade/capa` | 454 | Pendente de auditoria/homologação |
| 138 | `qualidade/cep` | 455 | Pendente de auditoria/homologação |
| 139 | `qualidade/ged-documentos` | 456 | Pendente de auditoria/homologação |
| 140 | `qualidade/certificados` | 457 | Pendente de auditoria/homologação |
| 141 | `qualidade/ged-documentos/nova` | 458 | Pendente de auditoria/homologação |
| 142 | `qualidade/ged-documentos/:id` | 459 | Pendente de auditoria/homologação |
| 143 | `pcp/ordens-industriais` | 460 | Pendente de auditoria/homologação |
| 144 | `pcp/apontamentos` | 461 | Pendente de auditoria/homologação |
| 145 | `fiscal/parametros` | 462 | Pendente de auditoria/homologação |
| 146 | `fiscal/nfe-entradas` | 463 | Pendente de auditoria/homologação |
| 147 | `fiscal/custos-industriais` | 464 | Pendente de auditoria/homologação |
| 148 | `pcp/ordens` | 465 | Pendente de auditoria/homologação |
| 149 | `pcp/pedidos-pendentes` | 466 | Revisada · laranja |
| 150 | `pcp/valida-fluxo` | 467 | Pendente de auditoria/homologação |
| 151 | `pcp/paradas` | 468 | Pendente de auditoria/homologação |
| 152 | `pcp/sequenciamento` | 469 | Pendente de auditoria/homologação |
| 153 | `pcp/planejamento` | 470 | Pendente de auditoria/homologação |
| 154 | `pcp/programacao-gantt` | 471 | Pendente de auditoria/homologação |
| 155 | `pcp/agenda-maquinas` | 472 | Pendente de auditoria/homologação |
| 156 | `ajuda/pcp-fichas-processo` | 473 | Pendente de auditoria/homologação |
| 157 | `pcp/mrp-ii` | 474 | Pendente de auditoria/homologação |
| 158 | `pcp/execucao-industrial` | 475 | Pendente de auditoria/homologação |
| 159 | `pcp/dashboard-oee` | 476 | Pendente de auditoria/homologação |
| 160 | `pcp/tablet-operador` | 477 | Pendente de auditoria/homologação |
| 161 | `pcp/auditoria` | 478 | Pendente de auditoria/homologação |
| 162 | `qualidade/industrial` | 479 | Pendente de auditoria/homologação |
| 163 | `qualidade` | 480 | Pendente de auditoria/homologação |
| 164 | `qualidade/auditorias-planta` | 481 | Pendente de auditoria/homologação |
| 165 | `qualidade/instrumentos` | 482 | Pendente de auditoria/homologação |
| 166 | `qualidade/liberacao-lote` | 483 | Pendente de auditoria/homologação |
| 167 | `qualidade/dashboard-rnc` | 484 | Pendente de auditoria/homologação |
| 168 | `qualidade/pfmea` | 485 | Pendente de auditoria/homologação |
| 169 | `qualidade/plano-controle` | 486 | Pendente de auditoria/homologação |
| 170 | `qualidade/mapa-processo` | 487 | Pendente de auditoria/homologação |
| 171 | `qualidade/documentos` | 488 | Pendente de auditoria/homologação |
| 172 | `qualidade/inspecao-processo` | 489 | Pendente de auditoria/homologação |
| 173 | `qualidade/templates-inspecao` | 490 | Pendente de auditoria/homologação |
| 174 | `qualidade/fichas-processo` | 491 | Pendente de auditoria/homologação |
| 175 | `qualidade/inspecoes` | 492 | Pendente de auditoria/homologação |
| 176 | `qualidade/tablet` | 493 | Pendente de auditoria/homologação |
| 177 | `qualidade/metodologia-8d` | 494 | Pendente de auditoria/homologação |
| 178 | `qualidade/auditoria-5s` | 495 | Pendente de auditoria/homologação |
| 179 | `qualidade/lista-mestre` | 496 | Pendente de auditoria/homologação |
| 180 | `qualidade/relatorios-documentos` | 497 | Pendente de auditoria/homologação |
| 181 | `qualidade/metrologia` | 498 | Pendente de auditoria/homologação |
| 182 | `qualidade/calibracao` | 499 | Pendente de auditoria/homologação |
| 183 | `qualidade/editor-it` | 500 | Pendente de auditoria/homologação |
| 184 | `qualidade/procedimentos` | 501 | Pendente de auditoria/homologação |
| 185 | `qualidade/assinatura-it` | 502 | Pendente de auditoria/homologação |
| 186 | `qualidade/genealogia-lote` | 503 | Pendente de auditoria/homologação |
| 187 | `qualidade/controle-desenhos` | 504 | Pendente de auditoria/homologação |
| 188 | `qualidade/moagem-reaproveitamento` | 505 | Revisada · laranja |
| 189 | `qualidade/mtr-coleta-borracha` | 506 | Revisada · laranja |
| 190 | `qualidade/quarentena` | 507 | Pendente de auditoria/homologação |
| 191 | `estoque` | 508 | Pendente de auditoria/homologação |
| 192 | `almoxarifado` | 509 | Pendente de auditoria/homologação |
| 193 | `estoque/saldos` | 510 | Pendente de auditoria/homologação |
| 194 | `estoque/movimentacao-inventario` | 511 | Revisada · laranja |
| 195 | `estoque/mapa-enderecos` | 512 | Revisada · laranja |
| 196 | `estoque/ajustes` | 513 | Pendente de auditoria/homologação |
| 197 | `estoque/separacao` | 514 | Pendente de auditoria/homologação |
| 198 | `estoque/etiquetas` | 515 | Pendente de auditoria/homologação |
| 199 | `estoque/recebimento-lotes` | 516 | Revisada · laranja |
| 200 | `estoque/validade` | 517 | Revisada · laranja |
| 201 | `almoxarifado/inventario-mestre` | 518 | Pendente de auditoria/homologação |
| 202 | `estoque/rastreabilidade` | 519 | Pendente de auditoria/homologação |
| 203 | `almoxarifado/saida-material` | 520 | Pendente de auditoria/homologação |
| 204 | `ajuda/estoque-recebimento` | 521 | Pendente de auditoria/homologação |
| 205 | `estoque/curva-abc` | 522 | Pendente de auditoria/homologação |
| 206 | `ajuda/backups` | 523 | Pendente de auditoria/homologação |
| 207 | `moldes-injecao` | 524 | Pendente de auditoria/homologação |
| 208 | `ficha-engenharia` | 525 | Pendente de auditoria/homologação |
| 209 | `mrp` | 526 | Pendente de auditoria/homologação |
| 210 | `qualidade/refugos` | 527 | Pendente de auditoria/homologação |
| 211 | `qualidade/graficos-refugo` | 528 | Revisada · laranja |
| 212 | `central-custos-industrial` | 529 | Pendente de auditoria/homologação |
| 213 | `expedicao/roteirizacao` | 530 | Pendente de auditoria/homologação |
| 214 | `expedicao/portaria` | 531 | Pendente de auditoria/homologação |
| 215 | `logistica/expedicao-nfe` | 532 | Pendente de auditoria/homologação |
| 216 | `logistica/romaneio-carga` | 533 | Pendente de auditoria/homologação |
| 217 | `logistica/impressao-etiquetas` | 534 | Pendente de auditoria/homologação |
| 218 | `engenharia` | 535 | Pendente de auditoria/homologação |
| 219 | `engenharia/revisoes-bom` | 536 | Pendente de auditoria/homologação |
| 220 | `engenharia/ficha` | 537 | Pendente de auditoria/homologação |
| 221 | `engenharia/fichas-processo` | 538 | Pendente de auditoria/homologação |
| 222 | `financeiro/grafico-desvios` | 539 | Pendente de auditoria/homologação |
| 223 | `financeiro/custo-padrao` | 540 | Pendente de auditoria/homologação |
| 224 | `financeiro/custo-op` | 541 | Pendente de auditoria/homologação |
| 225 | `admin/logs` | 542 | Pendente de auditoria/homologação |
| 226 | `administracao/central-evolucao` | 543 | Pendente de auditoria/homologação |
| 227 | `outlook/configuracao` | 544 | Pendente de auditoria/homologação |
| 228 | `outlook/caixa-entrada` | 545 | Pendente de auditoria/homologação |
| 229 | `fornecedores` | 546 | Pendente de auditoria/homologação |
| 230 | `clientes` | 547 | Pendente de auditoria/homologação |
| 231 | `tabela-precos` | 548 | Pendente de auditoria/homologação |
| 232 | `tabelas-preco` | 549 | Pendente de auditoria/homologação |
| 233 | `catalogo` | 550 | Pendente de auditoria/homologação |
| 234 | `relatorios` | 551 | Pendente de auditoria/homologação |
| 235 | `fiscal/previsao-caixa` | 552 | Pendente de auditoria/homologação |
| 236 | `fiscal/carteira-nfe` | 553 | Pendente de auditoria/homologação |
| 237 | `fiscal/impostos` | 554 | Pendente de auditoria/homologação |
| 238 | `fiscal/pendencias` | 555 | Pendente de auditoria/homologação |
| 239 | `teste-erp` | 556 | Pendente de auditoria/homologação |
| 240 | `usuarios-admin` | 557 | Pendente de auditoria/homologação |
| 241 | `usuarios` | 558 | Pendente de auditoria/homologação |
| 242 | `configuracoes-adm/*` | 559 | Pendente de auditoria/homologação |
| 243 | `documentos-qualidade` | 560 | Pendente de auditoria/homologação |
| 244 | `recebimento-materiais` | 561 | Revisada · laranja |
| 245 | `manual-usuario` | 562 | Pendente de auditoria/homologação |
| 246 | `industrial/modulo-mestre` | 563 | Pendente de auditoria/homologação |
| 247 | `module-overview` | 564 | Pendente de auditoria/homologação |
| 248 | `configuracao-lote` | 565 | Pendente de auditoria/homologação |
| 249 | `configuracao-lote-pcp` | 566 | Pendente de auditoria/homologação |
| 250 | `custos` | 567 | Pendente de auditoria/homologação |
| 251 | `ajuda/assistente` | 568 | Pendente de auditoria/homologação |
| 252 | `compras-solicitacao` | 569 | Pendente de auditoria/homologação |
| 253 | `manutencao` | 570 | Pendente de auditoria/homologação |
| 254 | `manutencao/cronograma` | 571 | Pendente de auditoria/homologação |
| 255 | `manutencao/plano-mestre` | 572 | Pendente de auditoria/homologação |
| 256 | `manutencao/indicadores` | 573 | Pendente de auditoria/homologação |
| 257 | `manutencao/ordens` | 574 | Pendente de auditoria/homologação |
| 258 | `fiscal/carteira` | 575 | Pendente de auditoria/homologação |
| 259 | `qualidade/rnc` | 576 | Pendente de auditoria/homologação |
| 260 | `qualidade/sala-rnc` | 577 | Pendente de auditoria/homologação |
| 261 | `pcp/controle-injetora` | 578 | Pendente de auditoria/homologação |
| 262 | `estoque/recebimento` | 579 | Pendente de auditoria/homologação |
| 263 | `fichas-processo` | 580 | Pendente de auditoria/homologação |
| 264 | `processos/injecao` | 581 | Pendente de auditoria/homologação |
| 265 | `processos/prensados` | 582 | Pendente de auditoria/homologação |
| 266 | `processos/estamparia` | 583 | Pendente de auditoria/homologação |
| 267 | `processos/ferramentaria` | 584 | Pendente de auditoria/homologação |
| 268 | `processos/extrusao` | 585 | Pendente de auditoria/homologação |
| 269 | `processos/usinagem` | 586 | Pendente de auditoria/homologação |
| 270 | `processos/soldagem` | 587 | Pendente de auditoria/homologação |
| 271 | `processos/montagem` | 588 | Pendente de auditoria/homologação |
| 272 | `processos/corte` | 589 | Pendente de auditoria/homologação |
| 273 | `processos/pintura` | 590 | Pendente de auditoria/homologação |
| 274 | `qualidade/acompanhamento-rnc` | 591 | Pendente de auditoria/homologação |
| 275 | `compras/suprimentos` | 592 | Pendente de auditoria/homologação |
| 276 | `compras/ajuda` | 593 | Pendente de auditoria/homologação |
| 277 | `compras/analise-precos` | 594 | Pendente de auditoria/homologação |
| 278 | `compras/industrial` | 595 | Pendente de auditoria/homologação |
| 279 | `compras/relatorios` | 596 | Pendente de auditoria/homologação |
| 280 | `compras/rfq` | 597 | Revisada · laranja |
| 281 | `engenharia/bom-mestre` | 598 | Pendente de auditoria/homologação |
| 282 | `fiscal/compras` | 599 | Pendente de auditoria/homologação |
| 283 | `pcp/fichas-processo-mestre` | 600 | Pendente de auditoria/homologação |
| 284 | `pcp/industrial` | 601 | Pendente de auditoria/homologação |
| 285 | `compras/pedido` | 602 | Pendente de auditoria/homologação |
| 286 | `qualidade/rpnc-multiorigem` | 603 | Pendente de auditoria/homologação |
| 287 | `*` | 604 | Pendente de auditoria/homologação |
| 288 | `/ajuda` | 606 | Pendente de auditoria/homologação |
| 289 | `/financeiro` | 607 | Pendente de auditoria/homologação |
| 290 | `/financeiro/fluxo-caixa` | 608 | Pendente de auditoria/homologação |
| 291 | `/compras` | 609 | Pendente de auditoria/homologação |
| 292 | `/rh` | 610 | Pendente de auditoria/homologação |
| 293 | `/pcp/fichas-processo` | 611 | Pendente de auditoria/homologação |
| 294 | `/compras/solicitacao` | 612 | Pendente de auditoria/homologação |
| 295 | `/compras/requisicoes` | 613 | Pendente de auditoria/homologação |
| 296 | `/qualidade/rpnc` | 614 | Pendente de auditoria/homologação |
| 297 | `/qualidade/rpnc-formulario` | 615 | Pendente de auditoria/homologação |
| 298 | `/qualidade/auditorias` | 616 | Pendente de auditoria/homologação |
| 299 | `/comissoes` | 617 | Pendente de auditoria/homologação |
| 300 | `/comissoes/regras` | 618 | Pendente de auditoria/homologação |
| 301 | `/comissoes/calculo` | 619 | Pendente de auditoria/homologação |
| 302 | `/comissoes/perfil` | 620 | Pendente de auditoria/homologação |
| 303 | `/comissoes/auditoria` | 621 | Pendente de auditoria/homologação |
| 304 | `/controladoria` | 622 | Pendente de auditoria/homologação |
| 305 | `/controladoria/retificacao-assistente` | 623 | Pendente de auditoria/homologação |
| 306 | `/controladoria/auditoria-comissoes` | 624 | Pendente de auditoria/homologação |
| 307 | `/controladoria/cadastro-decimais` | 625 | Pendente de auditoria/homologação |
| 308 | `/controladoria/lucratividade` | 626 | Pendente de auditoria/homologação |
| 309 | `/controladoria/razao-geral` | 627 | Pendente de auditoria/homologação |
| 310 | `/controladoria/retificacao-pedido/:pedidoId` | 628 | Pendente de auditoria/homologação |
| 311 | `/financeiro/conciliacao-bancaria` | 629 | Pendente de auditoria/homologação |
| 312 | `/financeiro/importar-extratos` | 630 | Pendente de auditoria/homologação |
| 313 | `/financeiro/lista-precos-cliente` | 631 | Pendente de auditoria/homologação |
| 314 | `/configuracoes-adm` | 632 | Pendente de auditoria/homologação |
| 315 | `/administracao-configuracoes` | 633 | Pendente de auditoria/homologação |
| 316 | `/erp-industrial` | 634 | Pendente de auditoria/homologação |
| 317 | `/cadastros` | 635 | Pendente de auditoria/homologação |
| 318 | `/produtos` | 636 | Pendente de auditoria/homologação |
| 319 | `/produtos-vendas` | 637 | Pendente de auditoria/homologação |
| 320 | `/produtos-vendas/imprimir` | 638 | Pendente de auditoria/homologação |
| 321 | `/cadastro-produtos` | 639 | Pendente de auditoria/homologação |
| 322 | `/cadastro-produtos/parametros-codigo` | 640 | Pendente de auditoria/homologação |
| 323 | `/ajuda/ficha-tecnica` | 641 | Pendente de auditoria/homologação |
| 324 | `/ajuda/listagem-produtos` | 642 | Pendente de auditoria/homologação |
| 325 | `/ajuda/parametros-codigo` | 643 | Pendente de auditoria/homologação |
| 326 | `/fiscal` | 644 | Pendente de auditoria/homologação |
| 327 | `/fiscal/emissao` | 645 | Pendente de auditoria/homologação |
| 328 | `/pcp` | 646 | Pendente de auditoria/homologação |
| 329 | `/paquimetro` | 647 | Pendente de auditoria/homologação |
| 330 | `/qualidade/paquimetro` | 648 | Pendente de auditoria/homologação |
| 331 | `/qualidade/ged-documentos` | 649 | Pendente de auditoria/homologação |
| 332 | `/qualidade/documentos` | 650 | Pendente de auditoria/homologação |
| 333 | `/documentos-qualidade` | 651 | Pendente de auditoria/homologação |
| 334 | `/pcp/roteiros` | 652 | Pendente de auditoria/homologação |
| 335 | `/pcp/capacidade` | 653 | Pendente de auditoria/homologação |
| 336 | `/pcp/portal-operador` | 654 | Pendente de auditoria/homologação |
| 337 | `/chao-de-fabrica/apontamento-operador` | 655 | Pendente de auditoria/homologação |
| 338 | `/tablet/dashboard` | 656 | Pendente de auditoria/homologação |
| 339 | `/diretoria/dashboard` | 657 | Pendente de auditoria/homologação |
| 340 | `/area-funcionario` | 658 | Pendente de auditoria/homologação |
| 341 | `/master` | 659 | Pendente de auditoria/homologação |
| 342 | `/*` | 660 | Pendente de auditoria/homologação |

## Rotas especiais fora de `<Route>`

| Path | Linha | Componente | Situação |
|---|---:|---|---|
| `/scanner-mobile/:sessao_id` | 305 | `MobileScannerQRScreen` | Rota utilitária; validar câmera, token de uso único, sessão e permissões |

## Critérios de homologação

- Rota acessível pelo menu correto, sem duplicidade ou rota órfã.
- Dados reais do tenant autenticado, RLS e permissões testados.
- Estados vazios, validações, gravações e erros testados.
- Campos, botões, tabelas, modais e impressão validados em desktop, tablet e mobile.
- Build e regressões aprovados; só então marcar Disponível no README e na capa principal.
