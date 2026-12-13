# Links de consulta de todas as telas — medido no SHA publicado

**Quando:** 06/11/2026, 10:35:12 · **Branch:** `prod-telas-novas` · **SHA:** `40d2dcedacd4a63641ccd51f57e432b7585d46b3`
**Link base:** rota / (URL histórica de Preview removida) (alias da branch — sempre aponta para o último commit publicado de `prod-telas-novas`)
**Prova de banco:** `npm run db:contract` (somente GET, sem chave secreta, sem escrita) sobre o projeto real.

> **Antes de abrir qualquer link:** os previews da Vercel estão atrás da Vercel Authentication. Quem
> não estiver logado na Vercel recebe 302 para o login da Vercel — isso NÃO é falha do sistema. Entre
> primeiro nesse link base, depois abra as telas. O domínio de produção
> (domínio de produção histórico (host removido)) hoje builda `main`, não esta branch: as telas desta branch
> só são vistas pelos links abaixo.

## 1. Resposta direta: todas as telas foram aplicadas?

**Não — e a diferença está medida, não estimada.** Das **314 rotas** do roteador:

| Situação | Telas | O que significa |
|---|---|---|
| BANCO OK | 0 | o código chama tabela/coluna que existe no banco vivo |
| REDIRECIONAMENTO | 75 | rota antiga que só leva à rota nova (não é tela) |
| SEM CONSULTA AO SUPABASE | 210 | tela existe, é navegação/ajuda/configuração local — nada a provar no banco |
| ARQUIVO NÃO RESOLVIDO PELO PARSE | 0 | a rota aponta para um componente que não abre em arquivo de página; precisa de conferência manual |
| COMPONENTE LOCAL (sem página própria) | 8 | workspace/portal montado dentro do roteador (ComprasRoute, PCPWorkspace, PagePrincipal…) |
| **PENDENTE DE BANCO** | 21 | **a tela está pronta no código, mas a tabela ainda não existe no banco** |
| Com link de menu | 0 | um link por tela, sem duplicação |

O gargalo é um só: **25 tabelas que existem no código e não existem no banco**. Todas as 25 já têm
migration escrita neste repo — não falta programação, falta colar o pacote SQL no Supabase
(`supabase/diagnosticos/20261104_pacote_aplicar_migrations_pendidas.sql`, 27 migrations, 4.292 linhas,
0 statements destrutivos fora de corpo de função). É ação sua, no SQL Editor; eu não executo migração
nem mexo em RLS sem sua ordem.

## 2. Telas com link de menu (as 0 que aparecem no menu)

| MÓDULO | PÁGINA | ARQUIVO | MENU | SITUAÇÃO | LINK DE CONSULTA |
|---|---|---|---|---|---|


## 3. Telas alcançáveis por URL, sem link de menu (314)

São rotas reais, mas sem entrada no menu — a maioria é aba interna, versão legada de rota com
parâmetro ou tela de outro módulo. Se você quiser alguma delas no menu, é decisão sua (mexer no menu
é mudança global).

| MÓDULO | PÁGINA | ARQUIVO | MENU | SITUAÇÃO | LINK DE CONSULTA |
|---|---|---|---|---|---|
| — | AccessControlSettings.tsx | src/pages/AccessControlSettings.tsx | 0 | SEM CONSULTA AO SUPABASE | /configuracoes-usuario (rota /configuracoes-usuario, URL histórica de Preview removida) |
| — | AcompanhamentoNaoConformidade.tsx | src/pages/AcompanhamentoNaoConformidade.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /qualidade/acompanhamento-rnc (rota /qualidade/acompanhamento-rnc, URL histórica de Preview removida) |
| — | AdministracaoConfiguracoesGlobais.tsx | src/pages/AdministracaoConfiguracoesGlobais.tsx | 0 | SEM CONSULTA AO SUPABASE | /administracao-configuracoes (rota /administracao-configuracoes, URL histórica de Preview removida) |
| — | AdminLogs.tsx | src/pages/AdminLogs.tsx | 0 | SEM CONSULTA AO SUPABASE | /admin/logs (rota /admin/logs, URL histórica de Preview removida) |
| — | AjusteGlobal.tsx | src/pages/AjusteGlobal.tsx | 0 | SEM CONSULTA AO SUPABASE | /tabela-precos (rota /tabela-precos, URL histórica de Preview removida) |
| — | AjusteGlobal.tsx | src/pages/AjusteGlobal.tsx | 0 | SEM CONSULTA AO SUPABASE | /tabelas-preco (rota /tabelas-preco, URL histórica de Preview removida) |
| — | AlmoxarifadoInventario.tsx | src/pages/AlmoxarifadoInventario.tsx | 0 | SEM CONSULTA AO SUPABASE | /almoxarifado/inventario-mestre (rota /almoxarifado/inventario-mestre, URL histórica de Preview removida) |
| — | AlmoxarifadoSaidaMaterial.tsx | src/pages/AlmoxarifadoSaidaMaterial.tsx | 0 | SEM CONSULTA AO SUPABASE | /almoxarifado/saida-material (rota /almoxarifado/saida-material, URL histórica de Preview removida) |
| — | AnoFiscal.tsx | src/features/fiscal/AnoFiscal.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /fiscal/ano (rota /fiscal/ano, URL histórica de Preview removida) |
| — | AssistenteAjudaERP.tsx | src/pages/AssistenteAjudaERP.tsx | 0 | SEM CONSULTA AO SUPABASE | /ajuda/assistente (rota /ajuda/assistente, URL histórica de Preview removida) |
| — | AssistenteRetificacao.tsx | src/features/controladoria/AssistenteRetificacao.tsx | 0 | SEM CONSULTA AO SUPABASE | /controladoria/retificacao-assistente (rota /controladoria/retificacao-assistente, URL histórica de Preview removida) |
| — | AuditoriaComissoes.tsx | src/features/controladoria/AuditoriaComissoes.tsx | 0 | SEM CONSULTA AO SUPABASE | /controladoria/auditoria-comissoes (rota /controladoria/auditoria-comissoes, URL histórica de Preview removida) |
| — | AuditoriaDocumental.tsx | src/features/fiscal/AuditoriaDocumental.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /fiscal/auditoria-documental (rota /fiscal/auditoria-documental, URL histórica de Preview removida) |
| — | AuditoriaSaldos.tsx | src/features/inventario/AuditoriaSaldos.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /estoque/auditoria-saldos (rota /estoque/auditoria-saldos, URL histórica de Preview removida) |
| — | BalancoEstoque.tsx | src/features/inventario/BalancoEstoque.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /estoque/balanco (rota /estoque/balanco, URL histórica de Preview removida) |
| — | BankReconciliation.tsx | src/features/banking/BankReconciliation.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /financeiro/conciliacao-bancaria (rota /financeiro/conciliacao-bancaria, URL histórica de Preview removida) |
| — | BankStatementImporter.tsx | src/features/banking/BankStatementImporter.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /financeiro/importar-extratos (rota /financeiro/importar-extratos, URL histórica de Preview removida) |
| — | CadastroDecimais.tsx | src/features/controladoria/CadastroDecimais.tsx | 0 | SEM CONSULTA AO SUPABASE | /controladoria/cadastro-decimais (rota /controladoria/cadastro-decimais, URL histórica de Preview removida) |
| — | CadastroRegras.tsx | src/features/comissoes/CadastroRegras.tsx | 0 | SEM CONSULTA AO SUPABASE | /comissoes/regras (rota /comissoes/regras, URL histórica de Preview removida) |
| — | CalculoComissao.tsx | src/features/comissoes/CalculoComissao.tsx | 0 | SEM CONSULTA AO SUPABASE | /comissoes/calculo (rota /comissoes/calculo, URL histórica de Preview removida) |
| — | CalibracaoIndustrial.tsx | src/pages/CalibracaoIndustrial.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /qualidade/calibracao (rota /qualidade/calibracao, URL histórica de Preview removida) |
| — | CatalogoDigital.tsx | src/pages/CatalogoDigital.tsx | 0 | SEM CONSULTA AO SUPABASE | /catalogo (rota /catalogo, URL histórica de Preview removida) |
| — | CentraisIndustriais.tsx | src/pages/CentraisIndustriais.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /vendas/materiais (rota /vendas/materiais, URL histórica de Preview removida) |
| — | CentraisIndustriais.tsx | src/pages/CentraisIndustriais.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /qualidade/metrologia (rota /qualidade/metrologia, URL histórica de Preview removida) |
| — | CentralAjuda.tsx | src/pages/CentralAjuda.tsx | 0 | SEM CONSULTA AO SUPABASE | /ajuda (rota /ajuda, URL histórica de Preview removida) |
| — | CentralCustosIndustrial.tsx | src/pages/CentralCustosIndustrial.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /fiscal/custos-industriais (rota /fiscal/custos-industriais, URL histórica de Preview removida) |
| — | CentralCustosIndustrial.tsx | src/pages/CentralCustosIndustrial.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /central-custos-industrial (rota /central-custos-industrial, URL histórica de Preview removida) |
| — | CentralCustosIndustrial.tsx | src/pages/CentralCustosIndustrial.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /custos (rota /custos, URL histórica de Preview removida) |
| — | CEP.tsx | src/pages/qualidade/CEP.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /qualidade/cep (rota /qualidade/cep, URL histórica de Preview removida) |
| — | CertificadoQualidade.tsx | src/pages/CertificadoQualidade.tsx *(embrulhado por QualityPlanGate)* | 0 | PENDENTE DE BANCO — tabela ausente: erp_qualidade_certificado_cotas | /qualidade/certificados (rota /qualidade/certificados, URL histórica de Preview removida) |
| — | ChaoDeFabricaApontamento.tsx | src/pages/ChaoDeFabricaApontamento.tsx | 0 | SEM CONSULTA AO SUPABASE | /chao-de-fabrica/apontamento-operador (rota /chao-de-fabrica/apontamento-operador, URL histórica de Preview removida) |
| — | ClassificacaoFiscal.tsx | src/features/fiscal/ClassificacaoFiscal.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /fiscal/classificacao (rota /fiscal/classificacao, URL histórica de Preview removida) |
| — | ClientesIndustrial.tsx | src/pages/ClientesIndustrial.tsx | 0 | SEM CONSULTA AO SUPABASE | /clientes (rota /clientes, URL histórica de Preview removida) |
| — | ComercialSuprimentos.tsx | src/pages/ComercialSuprimentos.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /compras/suprimentos (rota /compras/suprimentos, URL histórica de Preview removida) |
| — | ComprasRequisicoes.tsx | src/pages/ComprasRequisicoes.tsx | 0 | SEM CONSULTA AO SUPABASE | /compras/requisicoes (rota /compras/requisicoes, URL histórica de Preview removida) |
| — | ComprasRoute | ComprasRoute | 0 | COMPONENTE LOCAL — conferir manualmente | /compras/ajuda (rota /compras/ajuda, URL histórica de Preview removida) |
| — | ComprasRoute | ComprasRoute | 0 | COMPONENTE LOCAL — conferir manualmente | /compras/analise-precos (rota /compras/analise-precos, URL histórica de Preview removida) |
| — | ComprasRoute | ComprasRoute | 0 | COMPONENTE LOCAL — conferir manualmente | /compras/industrial (rota /compras/industrial, URL histórica de Preview removida) |
| — | ComprasRoute | ComprasRoute | 0 | COMPONENTE LOCAL — conferir manualmente | /compras/relatorios (rota /compras/relatorios, URL histórica de Preview removida) |
| — | ComprasRoute | ComprasRoute | 0 | COMPONENTE LOCAL — conferir manualmente | /compras/rfq (rota /compras/rfq, URL histórica de Preview removida) |
| — | ComprasRoute | ComprasRoute *(embrulhado por QualityPlanGate)* | 0 | COMPONENTE LOCAL — conferir manualmente | /fiscal/compras (rota /fiscal/compras, URL histórica de Preview removida) |
| — | ComprasRoute | ComprasRoute | 0 | COMPONENTE LOCAL — conferir manualmente | /compras/pedido (rota /compras/pedido, URL histórica de Preview removida) |
| — | ComprasSolicitacaoManual.tsx | src/pages/ComprasSolicitacaoManual.tsx | 0 | SEM CONSULTA AO SUPABASE | /compras-solicitacao (rota /compras-solicitacao, URL histórica de Preview removida) |
| — | ComprasWorkspace.tsx | src/pages/ComprasWorkspace.tsx | 0 | SEM CONSULTA AO SUPABASE | /compras (rota /compras, URL histórica de Preview removida) |
| — | ConfiguracaoLote.tsx | src/pages/ConfiguracaoLote.tsx | 0 | SEM CONSULTA AO SUPABASE | /configuracao-lote (rota /configuracao-lote, URL histórica de Preview removida) |
| — | ConfiguracaoLotePCP.tsx | src/pages/ConfiguracaoLotePCP.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /configuracao-lote-pcp (rota /configuracao-lote-pcp, URL histórica de Preview removida) |
| — | ConfiguracoesADM.tsx | src/pages/configuracoes/ConfiguracoesADM.tsx | 0 | SEM CONSULTA AO SUPABASE | /vendas/configuracoes (rota /vendas/configuracoes, URL histórica de Preview removida) |
| — | ConfiguracoesADM.tsx | src/pages/configuracoes/ConfiguracoesADM.tsx | 0 | SEM CONSULTA AO SUPABASE | (rota com parâmetro: abrir por dentro da tela) |
| — | ControleProcessoInjetora.tsx | src/pages/pcp/ControleProcessoInjetora.tsx | 0 | SEM CONSULTA AO SUPABASE | /pcp/controle-injetora (rota /pcp/controle-injetora, URL histórica de Preview removida) |
| — | CustomerDnList.tsx | src/pages/CustomerDnList.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /financeiro/notas-debito (rota /financeiro/notas-debito, URL histórica de Preview removida) |
| — | CustomerDnPod.tsx | src/pages/CustomerDnPod.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | (rota com parâmetro: abrir por dentro da tela) |
| — | CustomerDnSettings.tsx | src/pages/CustomerDnSettings.tsx *(embrulhado por QualityPlanGate)* | 0 | PENDENTE DE BANCO — tabela ausente: erp_clientes_dn_config | /financeiro/notas-debito/configuracoes (rota /financeiro/notas-debito/configuracoes, URL histórica de Preview removida) |
| — | DashboardComercial.tsx | src/pages/DashboardComercial.tsx | 0 | SEM CONSULTA AO SUPABASE | /vendas (rota /vendas, URL histórica de Preview removida) |
| — | DashboardComercial.tsx | src/pages/DashboardComercial.tsx | 0 | SEM CONSULTA AO SUPABASE | /vendas/dashboard (rota /vendas/dashboard, URL histórica de Preview removida) |
| — | DiretoriaDashboard.tsx | src/pages/DiretoriaDashboard.tsx | 0 | SEM CONSULTA AO SUPABASE | /relatorios (rota /relatorios, URL histórica de Preview removida) |
| — | DocumentosQualidadeControle.tsx | src/pages/DocumentosQualidadeControle.tsx *(embrulhado por QualityPlanGate)* | 0 | PENDENTE DE BANCO — tabela ausente: erp_documentos_qualidade_distribuicoes, erp_documentos_qualidade_revisoes, erp_documentos_qualidade_aprovacoes, erp_documentos_qualidade_solicitacoes, erp_permissoes_modulos | /qualidade/documentos (rota /qualidade/documentos, URL histórica de Preview removida) |
| — | DocumentosQualidadeControle.tsx | src/pages/DocumentosQualidadeControle.tsx *(embrulhado por QualityPlanGate)* | 0 | PENDENTE DE BANCO — tabela ausente: erp_documentos_qualidade_distribuicoes, erp_documentos_qualidade_revisoes, erp_documentos_qualidade_aprovacoes, erp_documentos_qualidade_solicitacoes, erp_permissoes_modulos | /documentos-qualidade (rota /documentos-qualidade, URL histórica de Preview removida) |
| — | EngenhariaBOM.tsx | src/pages/EngenhariaBOM.tsx *(embrulhado por QualityPlanGate)* | 0 | PENDENTE DE BANCO — tabela ausente: erp_engenharia_bom | /engenharia/bom-mestre (rota /engenharia/bom-mestre, URL histórica de Preview removida) |
| — | EngenhariaCentral.tsx | src/pages/EngenhariaCentral.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /vendas/engenharia (rota /vendas/engenharia, URL histórica de Preview removida) |
| — | EngenhariaCentral.tsx | src/pages/EngenhariaCentral.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /engenharia (rota /engenharia, URL histórica de Preview removida) |
| — | EngenhariaRevisoesBOM.tsx | src/pages/EngenhariaRevisoesBOM.tsx *(embrulhado por QualityPlanGate)* | 0 | PENDENTE DE BANCO — tabela ausente: erp_bom_revisoes | /engenharia/revisoes-bom (rota /engenharia/revisoes-bom, URL histórica de Preview removida) |
| — | EstoqueAjustes.tsx | src/pages/EstoqueAjustes.tsx | 0 | SEM CONSULTA AO SUPABASE | /estoque/ajustes (rota /estoque/ajustes, URL histórica de Preview removida) |
| — | EstoqueAlmoxarifadoCompact.tsx | src/pages/EstoqueAlmoxarifadoCompact.tsx | 0 | SEM CONSULTA AO SUPABASE | /estoque/saldos (rota /estoque/saldos, URL histórica de Preview removida) |
| — | EstoqueCurvaABC.tsx | src/pages/EstoqueCurvaABC.tsx | 0 | SEM CONSULTA AO SUPABASE | /estoque/curva-abc (rota /estoque/curva-abc, URL histórica de Preview removida) |
| — | EstoqueEtiquetas.tsx | src/pages/EstoqueEtiquetas.tsx | 0 | SEM CONSULTA AO SUPABASE | /estoque/etiquetas (rota /estoque/etiquetas, URL histórica de Preview removida) |
| — | EstoqueRastreabilidadeLotes.tsx | src/pages/EstoqueRastreabilidadeLotes.tsx | 0 | PENDENTE DE BANCO — tabela ausente: erp_estoque_separacoes, erp_qualidade_genealogia_lotes | /estoque/rastreabilidade (rota /estoque/rastreabilidade, URL histórica de Preview removida) |
| — | EstoqueRecebimentoLotes.tsx | src/pages/estoque/EstoqueRecebimentoLotes.tsx | 0 | SEM CONSULTA AO SUPABASE | /estoque/recebimento-lotes (rota /estoque/recebimento-lotes, URL histórica de Preview removida) |
| — | EstoqueSeparacao.tsx | src/pages/EstoqueSeparacao.tsx | 0 | PENDENTE DE BANCO — tabela ausente: erp_estoque_separacoes | /estoque/separacao (rota /estoque/separacao, URL histórica de Preview removida) |
| — | EstornoLancamentos.tsx | src/features/fiscal/EstornoLancamentos.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /fiscal/estorno (rota /fiscal/estorno, URL histórica de Preview removida) |
| — | ExpedicaoNFe.tsx | src/pages/logistica/ExpedicaoNFe.tsx | 0 | PENDENTE DE BANCO — tabela ausente: erp_expedicao_nfe | /logistica/expedicao-nfe (rota /logistica/expedicao-nfe, URL histórica de Preview removida) |
| — | ExpedicaoPortaria.tsx | src/pages/ExpedicaoPortaria.tsx | 0 | SEM CONSULTA AO SUPABASE | /vendas/expedicao (rota /vendas/expedicao, URL histórica de Preview removida) |
| — | ExpedicaoPortaria.tsx | src/pages/ExpedicaoPortaria.tsx | 0 | SEM CONSULTA AO SUPABASE | /expedicao/portaria (rota /expedicao/portaria, URL histórica de Preview removida) |
| — | ExpedicaoRoteirizacao.tsx | src/pages/ExpedicaoRoteirizacao.tsx | 0 | SEM CONSULTA AO SUPABASE | /expedicao/roteirizacao (rota /expedicao/roteirizacao, URL histórica de Preview removida) |
| — | FichaEngenharia.tsx | src/pages/FichaEngenharia.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /ficha-engenharia (rota /ficha-engenharia, URL histórica de Preview removida) |
| — | FichaEngenharia.tsx | src/pages/FichaEngenharia.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /engenharia/ficha (rota /engenharia/ficha, URL histórica de Preview removida) |
| — | FichaProcesso.tsx | src/features/pcp/FichaProcesso.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /pcp/roteiro-producao (rota /pcp/roteiro-producao, URL histórica de Preview removida) |
| — | FichasProcesso.tsx | src/pages/FichasProcesso.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /pcp/fichas-processo (rota /pcp/fichas-processo, URL histórica de Preview removida) |
| — | FichasProcesso.tsx | src/pages/qualidade/FichasProcesso.tsx *(embrulhado por QualityPlanGate)* | 0 | PENDENTE DE BANCO — tabela ausente: erp_historico_ajustes_maquina | /qualidade/fichas-processo (rota /qualidade/fichas-processo, URL histórica de Preview removida) |
| — | FichasProcesso.tsx | src/pages/FichasProcesso.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /engenharia/fichas-processo (rota /engenharia/fichas-processo, URL histórica de Preview removida) |
| — | FichasProcesso.tsx | src/pages/FichasProcesso.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /fichas-processo (rota /fichas-processo, URL histórica de Preview removida) |
| — | FileTreeGED.tsx | src/pages/FileTreeGED.tsx *(embrulhado por QualityPlanGate)* | 0 | PENDENTE DE BANCO — tabela ausente: erp_qualidade_rpnc_evidencias | /qualidade/ged (rota /qualidade/ged, URL histórica de Preview removida) |
| — | FinancasContasPagar.tsx | src/pages/FinancasContasPagar.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /financeiro/contas-pagar (rota /financeiro/contas-pagar, URL histórica de Preview removida) |
| — | FinanceiroCustoPadrao.tsx | src/pages/FinanceiroCustoPadrao.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /financeiro/custo-padrao (rota /financeiro/custo-padrao, URL histórica de Preview removida) |
| — | FinanceiroDashboardCaixa.tsx | src/pages/FinanceiroDashboardCaixa.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /financeiro/caixa (rota /financeiro/caixa, URL histórica de Preview removida) |
| — | FinanceiroFluxoCaixa.tsx | src/pages/FinanceiroFluxoCaixa.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /financeiro/fluxo-caixa (rota /financeiro/fluxo-caixa, URL histórica de Preview removida) |
| — | FinanceiroGraficoDesvios.tsx | src/pages/FinanceiroGraficoDesvios.tsx *(embrulhado por QualityPlanGate)* | 0 | PENDENTE DE BANCO — tabela ausente: erp_financeiro_apuracao_custos | /financeiro/grafico-desvios (rota /financeiro/grafico-desvios, URL histórica de Preview removida) |
| — | FinanceiroTitulos.tsx | src/pages/FinanceiroTitulos.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /financeiro/contas-receber (rota /financeiro/contas-receber, URL histórica de Preview removida) |
| — | FinanceiroWorkspace.tsx | src/modules/financeiro/pages/FinanceiroWorkspace.tsx | 0 | SEM CONSULTA AO SUPABASE | /financeiro (rota /financeiro, URL histórica de Preview removida) |
| — | Fiscal.tsx | src/pages/Fiscal.tsx *(embrulhado por QualityPlanGate)* | 0 | PENDENTE DE BANCO — tabela ausente: erp_fiscal_liberacoes_pedido_item | /fiscal (rota /fiscal, URL histórica de Preview removida) |
| — | FiscalCarteiraNFe.tsx | src/pages/FiscalCarteiraNFe.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /fiscal/carteira-nfe (rota /fiscal/carteira-nfe, URL histórica de Preview removida) |
| — | FiscalCarteiraNFe.tsx | src/pages/FiscalCarteiraNFe.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /fiscal/carteira (rota /fiscal/carteira, URL histórica de Preview removida) |
| — | FiscalImpostos.tsx | src/pages/FiscalImpostos.tsx *(embrulhado por QualityPlanGate)* | 0 | PENDENTE DE BANCO — tabela ausente: erp_regras_fiscais | /fiscal/impostos (rota /fiscal/impostos, URL histórica de Preview removida) |
| — | FiscalPendencias.tsx | src/pages/FiscalPendencias.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /fiscal/pendencias (rota /fiscal/pendencias, URL histórica de Preview removida) |
| — | FiscalPrevisaoCaixa.tsx | src/pages/FiscalPrevisaoCaixa.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /fiscal/previsao-caixa (rota /fiscal/previsao-caixa, URL histórica de Preview removida) |
| — | FlatWorkspaceRedirect | FlatWorkspaceRedirect | 0 | COMPONENTE LOCAL — conferir manualmente | (rota com parâmetro: abrir por dentro da tela) |
| — | FMEA.tsx | src/pages/qualidade/FMEA.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /qualidade/fmea (rota /qualidade/fmea, URL histórica de Preview removida) |
| — | FornecedoresIndustrial.tsx | src/pages/FornecedoresIndustrial.tsx | 0 | SEM CONSULTA AO SUPABASE | /cadastros/fornecedores (rota /cadastros/fornecedores, URL histórica de Preview removida) |
| — | FornecedoresIndustrial.tsx | src/pages/FornecedoresIndustrial.tsx | 0 | SEM CONSULTA AO SUPABASE | /fornecedores (rota /fornecedores, URL histórica de Preview removida) |
| — | GEDDocumentos.tsx | src/pages/qualidade/GEDDocumentos.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /qualidade/ged-documentos (rota /qualidade/ged-documentos, URL histórica de Preview removida) |
| — | GEDDocumentos.tsx | src/pages/qualidade/GEDDocumentos.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /qualidade/ged-documentos/nova (rota /qualidade/ged-documentos/nova, URL histórica de Preview removida) |
| — | GEDDocumentos.tsx | src/pages/qualidade/GEDDocumentos.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | (rota com parâmetro: abrir por dentro da tela) |
| — | HelpBackups.tsx | src/pages/configuracoes/HelpBackups.tsx | 0 | SEM CONSULTA AO SUPABASE | /ajuda/backups (rota /ajuda/backups, URL histórica de Preview removida) |
| — | HelpEstoqueRecebimento.tsx | src/pages/estoque/HelpEstoqueRecebimento.tsx | 0 | SEM CONSULTA AO SUPABASE | /ajuda/estoque-recebimento (rota /ajuda/estoque-recebimento, URL histórica de Preview removida) |
| — | HelpFichaTecnica.tsx | src/pages/cadastro-produtos/HelpFichaTecnica.tsx | 0 | SEM CONSULTA AO SUPABASE | /cadastros/ajuda/ficha-tecnica (rota /cadastros/ajuda/ficha-tecnica, URL histórica de Preview removida) |
| — | HelpListagemProdutos.tsx | src/pages/cadastro-produtos/HelpListagemProdutos.tsx | 0 | SEM CONSULTA AO SUPABASE | /cadastros/ajuda/listagem-produtos (rota /cadastros/ajuda/listagem-produtos, URL histórica de Preview removida) |
| — | HelpParametrosCodigo.tsx | src/pages/cadastro-produtos/HelpParametrosCodigo.tsx | 0 | SEM CONSULTA AO SUPABASE | /cadastros/ajuda/parametros-codigo (rota /cadastros/ajuda/parametros-codigo, URL histórica de Preview removida) |
| — | HelpPCPFichas.tsx | src/pages/HelpPCPFichas.tsx | 0 | SEM CONSULTA AO SUPABASE | /ajuda/pcp-fichas-processo (rota /ajuda/pcp-fichas-processo, URL histórica de Preview removida) |
| — | ImpressaoEtiquetas.tsx | src/pages/logistica/ImpressaoEtiquetas.tsx | 0 | PENDENTE DE BANCO — tabela ausente: erp_log_etiquetas | /logistica/impressao-etiquetas (rota /logistica/impressao-etiquetas, URL histórica de Preview removida) |
| — | IndustrialDataWorkspace.tsx | src/pages/IndustrialDataWorkspace.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /engenharia/produtos (rota /engenharia/produtos, URL histórica de Preview removida) |
| — | IndustrialDataWorkspace.tsx | src/pages/IndustrialDataWorkspace.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /engenharia/bom (rota /engenharia/bom, URL histórica de Preview removida) |
| — | IndustrialDataWorkspace.tsx | src/pages/IndustrialDataWorkspace.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /engenharia/roteiros (rota /engenharia/roteiros, URL histórica de Preview removida) |
| — | IndustrialDataWorkspace.tsx | src/pages/IndustrialDataWorkspace.tsx | 0 | SEM CONSULTA AO SUPABASE | /estoque/enderecos (rota /estoque/enderecos, URL histórica de Preview removida) |
| — | IndustrialDataWorkspace.tsx | src/pages/IndustrialDataWorkspace.tsx | 0 | SEM CONSULTA AO SUPABASE | /estoque/movimentacoes (rota /estoque/movimentacoes, URL histórica de Preview removida) |
| — | IndustrialDataWorkspace.tsx | src/pages/IndustrialDataWorkspace.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /fiscal/parametros (rota /fiscal/parametros, URL histórica de Preview removida) |
| — | IndustrialDataWorkspace.tsx | src/pages/IndustrialDataWorkspace.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /fiscal/nfe-entradas (rota /fiscal/nfe-entradas, URL histórica de Preview removida) |
| — | IndustrialDataWorkspace.tsx | src/pages/IndustrialDataWorkspace.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /rh/funcionarios (rota /rh/funcionarios, URL histórica de Preview removida) |
| — | IndustrialDataWorkspace.tsx | src/pages/IndustrialDataWorkspace.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /rh/turnos (rota /rh/turnos, URL histórica de Preview removida) |
| — | IndustrialDataWorkspace.tsx | src/pages/IndustrialDataWorkspace.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /rh/epis (rota /rh/epis, URL histórica de Preview removida) |
| — | IndustrialDataWorkspace.tsx | src/pages/IndustrialDataWorkspace.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /rh/epis/entregas (rota /rh/epis/entregas, URL histórica de Preview removida) |
| — | InjecaoIndustrial.tsx | src/pages/InjecaoIndustrial.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /processos/injecao (rota /processos/injecao, URL histórica de Preview removida) |
| — | InventarioValidade.tsx | src/pages/estoque/InventarioValidade.tsx | 0 | SEM CONSULTA AO SUPABASE | /estoque/validade (rota /estoque/validade, URL histórica de Preview removida) |
| — | ListaPrecosCliente.tsx | src/features/banking/ListaPrecosCliente.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /financeiro/lista-precos-cliente (rota /financeiro/lista-precos-cliente, URL histórica de Preview removida) |
| — | ManualUsuario.tsx | src/pages/ManualUsuario.tsx | 0 | SEM CONSULTA AO SUPABASE | /manual-usuario (rota /manual-usuario, URL histórica de Preview removida) |
| — | ManutencaoCentral.tsx | src/pages/ManutencaoCentral.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /manutencao (rota /manutencao, URL histórica de Preview removida) |
| — | ManutencaoCronograma.tsx | src/pages/ManutencaoCronograma.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /manutencao/cronograma (rota /manutencao/cronograma, URL histórica de Preview removida) |
| — | ManutencaoIndicadores.tsx | src/pages/manutencao/ManutencaoIndicadores.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /manutencao/indicadores (rota /manutencao/indicadores, URL histórica de Preview removida) |
| — | ManutencaoOrdens.tsx | src/pages/ManutencaoOrdens.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /manutencao/ordens (rota /manutencao/ordens, URL histórica de Preview removida) |
| — | ManutencaoPlanoMestre.tsx | src/pages/ManutencaoPlanoMestre.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /manutencao/plano-mestre (rota /manutencao/plano-mestre, URL histórica de Preview removida) |
| — | Master.tsx | src/pages/Master.tsx | 0 | SEM CONSULTA AO SUPABASE | /master (rota /master, URL histórica de Preview removida) |
| — | ModuleOverviewIndustrial.tsx | src/pages/ModuleOverviewIndustrial.tsx | 0 | SEM CONSULTA AO SUPABASE | /module-overview (rota /module-overview, URL histórica de Preview removida) |
| — | ModuloCadastroProdutos.tsx | src/pages/cadastro-produtos/ModuloCadastroProdutos.tsx | 0 | SEM CONSULTA AO SUPABASE | /cadastros/produtos (rota /cadastros/produtos, URL histórica de Preview removida) |
| — | ModuloMestreIndustrial.tsx | src/pages/layout/ModuloMestreIndustrial.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /industrial/modulo-mestre (rota /industrial/modulo-mestre, URL histórica de Preview removida) |
| — | MoldesFerramentaria.tsx | src/pages/MoldesFerramentaria.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /moldes-injecao (rota /moldes-injecao, URL histórica de Preview removida) |
| — | MRPIndustrial.tsx | src/pages/MRPIndustrial.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /vendas/mrp (rota /vendas/mrp, URL histórica de Preview removida) |
| — | MRPIndustrial.tsx | src/pages/MRPIndustrial.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /pcp/mrp-ii (rota /pcp/mrp-ii, URL histórica de Preview removida) |
| — | MRPIndustrial.tsx | src/pages/MRPIndustrial.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /mrp (rota /mrp, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/qualidade/rpnc | /qualidade/rpnc-formulario (rota /qualidade/rpnc-formulario, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/qualidade/rpnc | /qualidade/formulario-rpnc (rota /qualidade/formulario-rpnc, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/qualidade/rpnc | /qualidade/rnc-capa (rota /qualidade/rnc-capa, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/comissoes/regras | /comissoes (rota /comissoes, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/controladoria/auditoria-comissoes | /comissoes/auditoria (rota /comissoes/auditoria, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/controladoria/lucratividade | /controladoria (rota /controladoria, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/financeiro/conciliacao-bancaria | /financeiro/conciliacao (rota /financeiro/conciliacao, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/financeiro/importar-extratos | /financeiro/extrato (rota /financeiro/extrato, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/financeiro/lista-precos-cliente | /financeiro/lista-precos (rota /financeiro/lista-precos, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/comissoes/calculo | /financeiro/comissoes (rota /financeiro/comissoes, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/comissoes/regras | /financeiro/comissoes/regras (rota /financeiro/comissoes/regras, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/comissoes/perfil | /financeiro/comissoes/perfil (rota /financeiro/comissoes/perfil, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/controladoria/auditoria-comissoes | /financeiro/auditoria-comissoes (rota /financeiro/auditoria-comissoes, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/controladoria/cadastro-decimais | /financeiro/decimais (rota /financeiro/decimais, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/controladoria/lucratividade | /financeiro/lucratividade (rota /financeiro/lucratividade, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/controladoria/retificacao-assistente | /financeiro/retificacao-assistente (rota /financeiro/retificacao-assistente, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/cadastros/produtos?aba=ficha | /cadastros/produtos/ficha-tecnica (rota /cadastros/produtos/ficha-tecnica, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/cadastros/produtos?aba=regras | /cadastros/produtos/parametros-codigo (rota /cadastros/produtos/parametros-codigo, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/estoque/saldos | /vendas/estoque (rota /vendas/estoque, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/financeiro/fluxo-caixa | /vendas/fluxo-caixa (rota /vendas/fluxo-caixa, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/estoque/saldos | /estoque (rota /estoque, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/almoxarifado/inventario-mestre | /almoxarifado (rota /almoxarifado, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/estoque/recebimento-lotes | /estoque/recebimento (rota /estoque/recebimento, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/qualidade/rpnc | /qualidade/rpnc-multiorigem (rota /qualidade/rpnc-multiorigem, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal | (rota com parâmetro: abrir por dentro da tela) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/ajuda | /ajuda (rota /ajuda, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/financeiro | /financeiro (rota /financeiro, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/compras | /compras (rota /compras, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/rh | /rh (rota /rh, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/pcp/fichas-processo | /pcp/fichas-processo (rota /pcp/fichas-processo, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/compras/solicitacao | /compras/solicitacao (rota /compras/solicitacao, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/compras/requisicoes | /compras/requisicoes (rota /compras/requisicoes, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/qualidade/rpnc | /qualidade/rpnc (rota /qualidade/rpnc, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/qualidade/rpnc-formulario | /qualidade/rpnc-formulario (rota /qualidade/rpnc-formulario, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/qualidade/auditorias | /qualidade/auditorias (rota /qualidade/auditorias, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/comissoes | /comissoes (rota /comissoes, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/comissoes/regras | /comissoes/regras (rota /comissoes/regras, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/comissoes/calculo | /comissoes/calculo (rota /comissoes/calculo, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/comissoes/perfil | /comissoes/perfil (rota /comissoes/perfil, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/comissoes/auditoria | /comissoes/auditoria (rota /comissoes/auditoria, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/controladoria | /controladoria (rota /controladoria, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/controladoria/retificacao-assistente | /controladoria/retificacao-assistente (rota /controladoria/retificacao-assistente, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/controladoria/auditoria-comissoes | /controladoria/auditoria-comissoes (rota /controladoria/auditoria-comissoes, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/controladoria/cadastro-decimais | /controladoria/cadastro-decimais (rota /controladoria/cadastro-decimais, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/controladoria/lucratividade | /controladoria/lucratividade (rota /controladoria/lucratividade, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/controladoria/razao-geral | /controladoria/razao-geral (rota /controladoria/razao-geral, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/financeiro/conciliacao-bancaria | /financeiro/conciliacao-bancaria (rota /financeiro/conciliacao-bancaria, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/financeiro/importar-extratos | /financeiro/importar-extratos (rota /financeiro/importar-extratos, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/financeiro/lista-precos-cliente | /financeiro/lista-precos-cliente (rota /financeiro/lista-precos-cliente, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/administracao-configuracoes | /configuracoes-adm (rota /configuracoes-adm, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/administracao-configuracoes | /administracao-configuracoes (rota /administracao-configuracoes, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal | /erp-industrial (rota /erp-industrial, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/cadastros/produtos | /cadastros (rota /cadastros, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/cadastros/produtos | /produtos (rota /produtos, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/cadastros/produtos | /produtos-vendas (rota /produtos-vendas, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/cadastros/produtos/imprimir | /produtos-vendas/imprimir (rota /produtos-vendas/imprimir, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/cadastros/produtos/ficha-tecnica | /cadastro-produtos (rota /cadastro-produtos, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/cadastros/produtos/parametros-codigo | /cadastro-produtos/parametros-codigo (rota /cadastro-produtos/parametros-codigo, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/cadastros/ajuda/ficha-tecnica | /ajuda/ficha-tecnica (rota /ajuda/ficha-tecnica, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/cadastros/ajuda/listagem-produtos | /ajuda/listagem-produtos (rota /ajuda/listagem-produtos, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/cadastros/ajuda/parametros-codigo | /ajuda/parametros-codigo (rota /ajuda/parametros-codigo, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/fiscal | /fiscal (rota /fiscal, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/fiscal/emissao | /fiscal/emissao (rota /fiscal/emissao, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/pcp | /pcp (rota /pcp, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/paquimetro | /paquimetro (rota /paquimetro, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/paquimetro | /qualidade/paquimetro (rota /qualidade/paquimetro, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/qualidade/ged | /qualidade/ged-documentos (rota /qualidade/ged-documentos, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/qualidade/ged | /qualidade/documentos (rota /qualidade/documentos, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/qualidade/ged | /documentos-qualidade (rota /documentos-qualidade, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/pcp/roteiros | /pcp/roteiros (rota /pcp/roteiros, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/pcp/capacidade | /pcp/capacidade (rota /pcp/capacidade, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/chao-de-fabrica/portal-operador | /pcp/portal-operador (rota /pcp/portal-operador, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/chao-de-fabrica/apontamento-operador | /chao-de-fabrica/apontamento-operador (rota /chao-de-fabrica/apontamento-operador, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/chao-de-fabrica/portal-operador | /area-funcionario (rota /area-funcionario, URL histórica de Preview removida) |
| — | Navigate | Navigate | 0 | REDIRECIONA — para /pageprincipal/master | /master (rota /master, URL histórica de Preview removida) |
| — | NFeEmissao.tsx | src/pages/NFeEmissao.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /fiscal/emissao (rota /fiscal/emissao, URL histórica de Preview removida) |
| — | NovoPedido.tsx | src/pages/NovoPedido.tsx | 0 | SEM CONSULTA AO SUPABASE | /vendas/novo-pedido (rota /vendas/novo-pedido, URL histórica de Preview removida) |
| — | OperacaoIndustrial.tsx | src/pages/OperacaoIndustrial.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /vendas/chao-de-fabrica (rota /vendas/chao-de-fabrica, URL histórica de Preview removida) |
| — | OperacaoIndustrial.tsx | src/pages/OperacaoIndustrial.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /operacao-industrial (rota /operacao-industrial, URL histórica de Preview removida) |
| — | OutlookCaixaEntrada.tsx | src/pages/OutlookCaixaEntrada.tsx | 0 | SEM CONSULTA AO SUPABASE | /outlook/caixa-entrada (rota /outlook/caixa-entrada, URL histórica de Preview removida) |
| — | OutlookConfiguracao.tsx | src/pages/OutlookConfiguracao.tsx | 0 | SEM CONSULTA AO SUPABASE | /outlook/configuracao (rota /outlook/configuracao, URL histórica de Preview removida) |
| — | PagePrincipal.tsx | src/pages/PagePrincipal.tsx | 0 | SEM CONSULTA AO SUPABASE | /pageprincipal (rota /pageprincipal, URL histórica de Preview removida) |
| — | PainelLucratividade.tsx | src/features/controladoria/PainelLucratividade.tsx | 0 | SEM CONSULTA AO SUPABASE | /controladoria/lucratividade (rota /controladoria/lucratividade, URL histórica de Preview removida) |
| — | PainelRazaoGeral.tsx | src/features/controladoria/PainelRazaoGeral.tsx | 0 | SEM CONSULTA AO SUPABASE | /controladoria/razao-geral (rota /controladoria/razao-geral, URL histórica de Preview removida) |
| — | PainelRazaoGeral.tsx | src/features/fiscal/PainelRazaoGeral.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /fiscal/razao (rota /fiscal/razao, URL histórica de Preview removida) |
| — | PCPAgendaMaquinas.tsx | src/pages/PCPAgendaMaquinas.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /pcp/agenda-maquinas (rota /pcp/agenda-maquinas, URL histórica de Preview removida) |
| — | PCPAreaFuncionario.tsx | src/pages/PCPAreaFuncionario.tsx | 0 | SEM CONSULTA AO SUPABASE | /chao-de-fabrica/portal-operador (rota /chao-de-fabrica/portal-operador, URL histórica de Preview removida) |
| — | PCPAuditoria.tsx | src/pages/pcp/PCPAuditoria.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /pcp/auditoria (rota /pcp/auditoria, URL histórica de Preview removida) |
| — | PCPCapacidade.tsx | src/pages/PCPCapacidade.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /pcp/capacidade (rota /pcp/capacidade, URL histórica de Preview removida) |
| — | PCPDashboardOEE.tsx | src/pages/PCPDashboardOEE.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /pcp/dashboard-oee (rota /pcp/dashboard-oee, URL histórica de Preview removida) |
| — | PCPExecucaoIndustrial.tsx | src/pages/PCPExecucaoIndustrial.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /pcp/ordens-industriais (rota /pcp/ordens-industriais, URL histórica de Preview removida) |
| — | PCPExecucaoIndustrial.tsx | src/pages/PCPExecucaoIndustrial.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /pcp/apontamentos (rota /pcp/apontamentos, URL histórica de Preview removida) |
| — | PCPExecucaoIndustrial.tsx | src/pages/PCPExecucaoIndustrial.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /pcp/execucao-industrial (rota /pcp/execucao-industrial, URL histórica de Preview removida) |
| — | PCPFichasProcesso.tsx | src/pages/PCPFichasProcesso.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /pcp/fichas-processo-mestre (rota /pcp/fichas-processo-mestre, URL histórica de Preview removida) |
| — | PCPIndustrial.tsx | src/pages/PCPIndustrial.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /pcp/industrial (rota /pcp/industrial, URL histórica de Preview removida) |
| — | PCPOrdens.tsx | src/pages/PCPOrdens.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /pcp/ordens (rota /pcp/ordens, URL histórica de Preview removida) |
| — | PCPParadasMaquina.tsx | src/pages/PCPParadasMaquina.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /pcp/paradas (rota /pcp/paradas, URL histórica de Preview removida) |
| — | PCPPedidosPendentes.tsx | src/pages/PCPPedidosPendentes.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /pcp/pedidos-pendentes (rota /pcp/pedidos-pendentes, URL histórica de Preview removida) |
| — | PCPPlanejamentoIndustrial.tsx | src/pages/PCPPlanejamentoIndustrial.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /pcp/planejamento (rota /pcp/planejamento, URL histórica de Preview removida) |
| — | PCPProgramacaoGantt.tsx | src/pages/PCPProgramacaoGantt.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /pcp/programacao-gantt (rota /pcp/programacao-gantt, URL histórica de Preview removida) |
| — | PCPSequenciamento.tsx | src/pages/PCPSequenciamento.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /pcp/sequenciamento (rota /pcp/sequenciamento, URL histórica de Preview removida) |
| — | PCPTabletOperador.tsx | src/pages/PCPTabletOperador.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /pcp/tablet-operador (rota /pcp/tablet-operador, URL histórica de Preview removida) |
| — | PCPValidaFluxo.tsx | src/pages/PCPValidaFluxo.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /pcp/valida-fluxo (rota /pcp/valida-fluxo, URL histórica de Preview removida) |
| — | PCPWorkspace.tsx | src/pages/PCPWorkspace.tsx | 0 | SEM CONSULTA AO SUPABASE | /pcp (rota /pcp, URL histórica de Preview removida) |
| — | PerfilVendedor.tsx | src/features/comissoes/PerfilVendedor.tsx | 0 | SEM CONSULTA AO SUPABASE | /comissoes/perfil (rota /comissoes/perfil, URL histórica de Preview removida) |
| — | PostosTrabalho.tsx | src/features/pcp/PostosTrabalho.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /chao-de-fabrica/postos (rota /chao-de-fabrica/postos, URL histórica de Preview removida) |
| — | ProcessoIndustrialPage.tsx | src/pages/ProcessoIndustrialPage.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /processos/prensados (rota /processos/prensados, URL histórica de Preview removida) |
| — | ProcessoIndustrialPage.tsx | src/pages/ProcessoIndustrialPage.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /processos/estamparia (rota /processos/estamparia, URL histórica de Preview removida) |
| — | ProcessoIndustrialPage.tsx | src/pages/ProcessoIndustrialPage.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /processos/ferramentaria (rota /processos/ferramentaria, URL histórica de Preview removida) |
| — | ProcessoIndustrialPage.tsx | src/pages/ProcessoIndustrialPage.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /processos/extrusao (rota /processos/extrusao, URL histórica de Preview removida) |
| — | ProcessoIndustrialPage.tsx | src/pages/ProcessoIndustrialPage.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /processos/usinagem (rota /processos/usinagem, URL histórica de Preview removida) |
| — | ProcessoIndustrialPage.tsx | src/pages/ProcessoIndustrialPage.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /processos/soldagem (rota /processos/soldagem, URL histórica de Preview removida) |
| — | ProcessoIndustrialPage.tsx | src/pages/ProcessoIndustrialPage.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /processos/montagem (rota /processos/montagem, URL histórica de Preview removida) |
| — | ProcessoIndustrialPage.tsx | src/pages/ProcessoIndustrialPage.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /processos/corte (rota /processos/corte, URL histórica de Preview removida) |
| — | ProcessoIndustrialPage.tsx | src/pages/ProcessoIndustrialPage.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /processos/pintura (rota /processos/pintura, URL histórica de Preview removida) |
| — | ProdutosVendasIndustrial.tsx | src/pages/ProdutosVendasIndustrial.tsx | 0 | SEM CONSULTA AO SUPABASE | /cadastros/produtos/imprimir (rota /cadastros/produtos/imprimir, URL histórica de Preview removida) |
| — | ProdutosVendasIndustrial.tsx | src/pages/ProdutosVendasIndustrial.tsx | 0 | SEM CONSULTA AO SUPABASE | /cadastros/produtos/fiscal (rota /cadastros/produtos/fiscal, URL histórica de Preview removida) |
| — | QualidadeAssinaturaIT.tsx | src/pages/qualidade/QualidadeAssinaturaIT.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /qualidade/assinatura-it (rota /qualidade/assinatura-it, URL histórica de Preview removida) |
| — | QualidadeAuditoria5S.tsx | src/pages/QualidadeAuditoria5S.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /qualidade/auditoria-5s (rota /qualidade/auditoria-5s, URL histórica de Preview removida) |
| — | QualidadeAuditoriasPlanta.tsx | src/pages/QualidadeAuditoriasPlanta.tsx *(embrulhado por QualityPlanGate)* | 0 | PENDENTE DE BANCO — tabela ausente: erp_qualidade_auditorias_planta | /qualidade/auditorias-planta (rota /qualidade/auditorias-planta, URL histórica de Preview removida) |
| — | QualidadeCentralTablet.tsx | src/pages/QualidadeCentralTablet.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /qualidade/tablet (rota /qualidade/tablet, URL histórica de Preview removida) |
| — | QualidadeDashboardRNC.tsx | src/pages/QualidadeDashboardRNC.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /qualidade/dashboard-rnc (rota /qualidade/dashboard-rnc, URL histórica de Preview removida) |
| — | QualidadeDashboardSGQ.tsx | src/pages/QualidadeDashboardSGQ.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /qualidade (rota /qualidade, URL histórica de Preview removida) |
| — | QualidadeEditorIT.tsx | src/pages/qualidade/QualidadeEditorIT.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /qualidade/editor-it (rota /qualidade/editor-it, URL histórica de Preview removida) |
| — | QualidadeEspecificacoesTecnicas.tsx | src/pages/QualidadeEspecificacoesTecnicas.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /qualidade/especificacoes (rota /qualidade/especificacoes, URL histórica de Preview removida) |
| — | QualidadeGenealogiaLote.tsx | src/pages/qualidade/QualidadeGenealogiaLote.tsx *(embrulhado por QualityPlanGate)* | 0 | PENDENTE DE BANCO — tabela ausente: erp_qualidade_genealogia_lotes | /qualidade/genealogia-lote (rota /qualidade/genealogia-lote, URL histórica de Preview removida) |
| — | QualidadeGraficosRefugo.tsx | src/pages/QualidadeGraficosRefugo.tsx *(embrulhado por QualityPlanGate)* | 0 | PENDENTE DE BANCO — tabela ausente: erp_qualidade_defeitos_motivos, erp_qualidade_refugos | /qualidade/graficos-refugo (rota /qualidade/graficos-refugo, URL histórica de Preview removida) |
| — | QualidadeIndustrial.tsx | src/pages/QualidadeIndustrial.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /vendas/qualidade (rota /vendas/qualidade, URL histórica de Preview removida) |
| — | QualidadeIndustrial.tsx | src/pages/QualidadeIndustrial.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /qualidade/industrial (rota /qualidade/industrial, URL histórica de Preview removida) |
| — | QualidadeInspecaoProcesso.tsx | src/pages/QualidadeInspecaoProcesso.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /qualidade/inspecao-processo (rota /qualidade/inspecao-processo, URL histórica de Preview removida) |
| — | QualidadeInspecoesIndustrial.tsx | src/pages/QualidadeInspecoesIndustrial.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /qualidade/inspecoes (rota /qualidade/inspecoes, URL histórica de Preview removida) |
| — | QualidadeInstrumentosCadastro.tsx | src/pages/QualidadeInstrumentosCadastro.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /qualidade/instrumentos (rota /qualidade/instrumentos, URL histórica de Preview removida) |
| — | QualidadeLiberacaoLotes.tsx | src/pages/qualidade/QualidadeLiberacaoLotes.tsx *(embrulhado por QualityPlanGate)* | 0 | PENDENTE DE BANCO — tabela ausente: erp_qualidade_liberacao_lotes | /qualidade/liberacao-lote (rota /qualidade/liberacao-lote, URL histórica de Preview removida) |
| — | QualidadeListaMestre.tsx | src/pages/QualidadeListaMestre.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /qualidade/lista-mestre (rota /qualidade/lista-mestre, URL histórica de Preview removida) |
| — | QualidadeMetodologia8D.tsx | src/pages/QualidadeMetodologia8D.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /qualidade/metodologia-8d (rota /qualidade/metodologia-8d, URL histórica de Preview removida) |
| — | QualidadePaquimetroDigital.tsx | src/pages/QualidadePaquimetroDigital.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /paquimetro (rota /paquimetro, URL histórica de Preview removida) |
| — | QualidadePFMEA.tsx | src/pages/QualidadePFMEA.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /qualidade/pfmea (rota /qualidade/pfmea, URL histórica de Preview removida) |
| — | QualidadeProcedimentos.tsx | src/pages/qualidade/QualidadeProcedimentos.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /qualidade/procedimentos (rota /qualidade/procedimentos, URL histórica de Preview removida) |
| — | QualidadeQuarentena.tsx | src/pages/qualidade/QualidadeQuarentena.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /qualidade/quarentena (rota /qualidade/quarentena, URL histórica de Preview removida) |
| — | QualidadeRefugos.tsx | src/pages/QualidadeRefugos.tsx *(embrulhado por QualityPlanGate)* | 0 | PENDENTE DE BANCO — tabela ausente: erp_qualidade_defeitos_motivos, erp_qualidade_refugos | /qualidade/refugos (rota /qualidade/refugos, URL histórica de Preview removida) |
| — | QualidadeRelatoriosDocumentos.tsx | src/pages/QualidadeRelatoriosDocumentos.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /qualidade/relatorios-documentos (rota /qualidade/relatorios-documentos, URL histórica de Preview removida) |
| — | QualidadeRNC.tsx | src/pages/QualidadeRNC.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /vendas/sgq (rota /vendas/sgq, URL histórica de Preview removida) |
| — | QualidadeRNC.tsx | src/pages/QualidadeRNC.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /qualidade/ishikawa (rota /qualidade/ishikawa, URL histórica de Preview removida) |
| — | QualidadeRNC.tsx | src/pages/QualidadeRNC.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /qualidade/capa (rota /qualidade/capa, URL histórica de Preview removida) |
| — | QualityAuditsList.tsx | src/pages/QualityAuditsList.tsx *(embrulhado por QualityPlanGate)* | 0 | PENDENTE DE BANCO — tabela ausente: erp_sgq_auditorias | /qualidade/auditorias (rota /qualidade/auditorias, URL histórica de Preview removida) |
| — | QualityRpncUnified.tsx | src/pages/QualityRpncUnified.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /qualidade/rpnc (rota /qualidade/rpnc, URL histórica de Preview removida) |
| — | RecebimentoMateriais.tsx | src/pages/RecebimentoMateriais.tsx | 0 | SEM CONSULTA AO SUPABASE | /recebimento-materiais (rota /recebimento-materiais, URL histórica de Preview removida) |
| — | RecuperarSenha.tsx | src/pages/RecuperarSenha.tsx | 0 | SEM CONSULTA AO SUPABASE | /recuperar-senha (rota /recuperar-senha, URL histórica de Preview removida) |
| — | RegrasDepreciacao.tsx | src/features/inventario/RegrasDepreciacao.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /estoque/depreciacao (rota /estoque/depreciacao, URL histórica de Preview removida) |
| — | RetificacaoPedido.tsx | src/features/controladoria/RetificacaoPedido.tsx | 0 | SEM CONSULTA AO SUPABASE | (rota com parâmetro: abrir por dentro da tela) |
| — | RetificacaoPedido.tsx | src/features/controladoria/RetificacaoPedido.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /financeiro/retificacao (rota /financeiro/retificacao, URL histórica de Preview removida) |
| — | RetificacaoPedido.tsx | src/features/controladoria/RetificacaoPedido.tsx | 0 | SEM CONSULTA AO SUPABASE | (rota com parâmetro: abrir por dentro da tela) |
| — | RHIndustrial.tsx | src/pages/RHIndustrial.tsx | 0 | SEM CONSULTA AO SUPABASE | /rh (rota /rh, URL histórica de Preview removida) |
| — | RomaneioCarga.tsx | src/pages/logistica/RomaneioCarga.tsx | 0 | SEM CONSULTA AO SUPABASE | /logistica/romaneio-carga (rota /logistica/romaneio-carga, URL histórica de Preview removida) |
| — | RoteiroOperacoes.tsx | src/features/pcp/RoteiroOperacoes.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /pcp/roteiros (rota /pcp/roteiros, URL histórica de Preview removida) |
| — | sala-rnc.tsx | src/pages/qualidade/sala-rnc.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /qualidade/rnc (rota /qualidade/rnc, URL histórica de Preview removida) |
| — | sala-rnc.tsx | src/pages/qualidade/sala-rnc.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /qualidade/sala-rnc (rota /qualidade/sala-rnc, URL histórica de Preview removida) |
| — | SetupADMInicial.tsx | src/pages/SetupADMInicial.tsx | 0 | SEM CONSULTA AO SUPABASE | /cadastro-master (rota /cadastro-master, URL histórica de Preview removida) |
| — | SolicitacaoCompra.tsx | src/pages/SolicitacaoCompra.tsx | 0 | SEM CONSULTA AO SUPABASE | /compras/solicitacao (rota /compras/solicitacao, URL histórica de Preview removida) |
| — | TabelaPrecos.tsx | src/pages/TabelaPrecos.tsx | 0 | SEM CONSULTA AO SUPABASE | /vendas/reajuste (rota /vendas/reajuste, URL histórica de Preview removida) |
| — | TabletDashboard.tsx | src/pages/TabletDashboard.tsx | 0 | SEM CONSULTA AO SUPABASE | /tablet/dashboard (rota /tablet/dashboard, URL histórica de Preview removida) |
| — | TabletDashboard.tsx | src/pages/TabletDashboard.tsx | 0 | SEM CONSULTA AO SUPABASE | /tablet/home (rota /tablet/home, URL histórica de Preview removida) |
| — | TesteERP.tsx | src/pages/TesteERP.tsx | 0 | SEM CONSULTA AO SUPABASE | /teste-erp (rota /teste-erp, URL histórica de Preview removida) |
| — | UsuariosAdmin.tsx | src/pages/UsuariosAdmin.tsx | 0 | SEM CONSULTA AO SUPABASE | /usuarios-admin (rota /usuarios-admin, URL histórica de Preview removida) |
| — | UsuariosAdmin.tsx | src/pages/UsuariosAdmin.tsx | 0 | SEM CONSULTA AO SUPABASE | /usuarios (rota /usuarios, URL histórica de Preview removida) |
| — | VendasAnaliseCustos.tsx | src/pages/VendasAnaliseCustos.tsx | 0 | SEM CONSULTA AO SUPABASE | /vendas/orcamentos (rota /vendas/orcamentos, URL histórica de Preview removida) |
| — | VendasAnaliseCustos.tsx | src/pages/VendasAnaliseCustos.tsx *(embrulhado por QualityPlanGate)* | 0 | SEM CONSULTA AO SUPABASE | /vendas/analise-custos (rota /vendas/analise-custos, URL histórica de Preview removida) |
| — | VendasCatalogoDigital.tsx | src/pages/VendasCatalogoDigital.tsx | 0 | SEM CONSULTA AO SUPABASE | /vendas/catalogo-digital (rota /vendas/catalogo-digital, URL histórica de Preview removida) |
| — | VendasCatalogoDigitalGestao.tsx | src/pages/VendasCatalogoDigitalGestao.tsx | 0 | SEM CONSULTA AO SUPABASE | /vendas/catalogo-digital/gestao (rota /vendas/catalogo-digital/gestao, URL histórica de Preview removida) |
| — | VendasCentral.tsx | src/pages/VendasCentral.tsx | 0 | SEM CONSULTA AO SUPABASE | /vendas/status (rota /vendas/status, URL histórica de Preview removida) |
| — | VendasClientes.tsx | src/pages/VendasClientes.tsx | 0 | SEM CONSULTA AO SUPABASE | /vendas/clientes (rota /vendas/clientes, URL histórica de Preview removida) |
| — | VendasClientes.tsx | src/pages/VendasClientes.tsx | 0 | SEM CONSULTA AO SUPABASE | /cadastros/clientes (rota /cadastros/clientes, URL histórica de Preview removida) |
| — | VendasDashboardGraficos.tsx | src/pages/VendasDashboardGraficos.tsx | 0 | SEM CONSULTA AO SUPABASE | /vendas/dashboard-graficos (rota /vendas/dashboard-graficos, URL histórica de Preview removida) |
| — | VendasMetas.tsx | src/pages/VendasMetas.tsx | 0 | SEM CONSULTA AO SUPABASE | /vendas/metas (rota /vendas/metas, URL histórica de Preview removida) |
| — | VendasPDV.tsx | src/pages/VendasPDV.tsx | 0 | SEM CONSULTA AO SUPABASE | /vendas/pdv (rota /vendas/pdv, URL histórica de Preview removida) |
| — | VendasPedidoStatus.tsx | src/pages/VendasPedidoStatus.tsx | 0 | SEM CONSULTA AO SUPABASE | (rota com parâmetro: abrir por dentro da tela) |
| — | VendasRelatorios.tsx | src/pages/VendasRelatorios.tsx | 0 | SEM CONSULTA AO SUPABASE | /vendas/relatorios (rota /vendas/relatorios, URL histórica de Preview removida) |
| — | VendasTablet.tsx | src/pages/VendasTablet.tsx | 0 | SEM CONSULTA AO SUPABASE | /vendas/tablet (rota /vendas/tablet, URL histórica de Preview removida) |

## 4. As 21 telas travadas por banco (nenhuma mudança de código resolve)

| MÓDULO | PÁGINA | ARQUIVO | MENU | SITUAÇÃO | LINK DE CONSULTA |
|---|---|---|---|---|---|
| — | QualityAuditsList.tsx | src/pages/QualityAuditsList.tsx *(embrulhado por QualityPlanGate)* | 0 | PENDENTE DE BANCO — tabela ausente: erp_sgq_auditorias | /qualidade/auditorias (rota /qualidade/auditorias, URL histórica de Preview removida) |
| — | Fiscal.tsx | src/pages/Fiscal.tsx *(embrulhado por QualityPlanGate)* | 0 | PENDENTE DE BANCO — tabela ausente: erp_fiscal_liberacoes_pedido_item | /fiscal (rota /fiscal, URL histórica de Preview removida) |
| — | FileTreeGED.tsx | src/pages/FileTreeGED.tsx *(embrulhado por QualityPlanGate)* | 0 | PENDENTE DE BANCO — tabela ausente: erp_qualidade_rpnc_evidencias | /qualidade/ged (rota /qualidade/ged, URL histórica de Preview removida) |
| — | CustomerDnSettings.tsx | src/pages/CustomerDnSettings.tsx *(embrulhado por QualityPlanGate)* | 0 | PENDENTE DE BANCO — tabela ausente: erp_clientes_dn_config | /financeiro/notas-debito/configuracoes (rota /financeiro/notas-debito/configuracoes, URL histórica de Preview removida) |
| — | CertificadoQualidade.tsx | src/pages/CertificadoQualidade.tsx *(embrulhado por QualityPlanGate)* | 0 | PENDENTE DE BANCO — tabela ausente: erp_qualidade_certificado_cotas | /qualidade/certificados (rota /qualidade/certificados, URL histórica de Preview removida) |
| — | QualidadeAuditoriasPlanta.tsx | src/pages/QualidadeAuditoriasPlanta.tsx *(embrulhado por QualityPlanGate)* | 0 | PENDENTE DE BANCO — tabela ausente: erp_qualidade_auditorias_planta | /qualidade/auditorias-planta (rota /qualidade/auditorias-planta, URL histórica de Preview removida) |
| — | QualidadeLiberacaoLotes.tsx | src/pages/qualidade/QualidadeLiberacaoLotes.tsx *(embrulhado por QualityPlanGate)* | 0 | PENDENTE DE BANCO — tabela ausente: erp_qualidade_liberacao_lotes | /qualidade/liberacao-lote (rota /qualidade/liberacao-lote, URL histórica de Preview removida) |
| — | DocumentosQualidadeControle.tsx | src/pages/DocumentosQualidadeControle.tsx *(embrulhado por QualityPlanGate)* | 0 | PENDENTE DE BANCO — tabela ausente: erp_documentos_qualidade_distribuicoes, erp_documentos_qualidade_revisoes, erp_documentos_qualidade_aprovacoes, erp_documentos_qualidade_solicitacoes, erp_permissoes_modulos | /qualidade/documentos (rota /qualidade/documentos, URL histórica de Preview removida) |
| — | FichasProcesso.tsx | src/pages/qualidade/FichasProcesso.tsx *(embrulhado por QualityPlanGate)* | 0 | PENDENTE DE BANCO — tabela ausente: erp_historico_ajustes_maquina | /qualidade/fichas-processo (rota /qualidade/fichas-processo, URL histórica de Preview removida) |
| — | QualidadeGenealogiaLote.tsx | src/pages/qualidade/QualidadeGenealogiaLote.tsx *(embrulhado por QualityPlanGate)* | 0 | PENDENTE DE BANCO — tabela ausente: erp_qualidade_genealogia_lotes | /qualidade/genealogia-lote (rota /qualidade/genealogia-lote, URL histórica de Preview removida) |
| — | EstoqueSeparacao.tsx | src/pages/EstoqueSeparacao.tsx | 0 | PENDENTE DE BANCO — tabela ausente: erp_estoque_separacoes | /estoque/separacao (rota /estoque/separacao, URL histórica de Preview removida) |
| — | EstoqueRastreabilidadeLotes.tsx | src/pages/EstoqueRastreabilidadeLotes.tsx | 0 | PENDENTE DE BANCO — tabela ausente: erp_estoque_separacoes, erp_qualidade_genealogia_lotes | /estoque/rastreabilidade (rota /estoque/rastreabilidade, URL histórica de Preview removida) |
| — | QualidadeRefugos.tsx | src/pages/QualidadeRefugos.tsx *(embrulhado por QualityPlanGate)* | 0 | PENDENTE DE BANCO — tabela ausente: erp_qualidade_defeitos_motivos, erp_qualidade_refugos | /qualidade/refugos (rota /qualidade/refugos, URL histórica de Preview removida) |
| — | QualidadeGraficosRefugo.tsx | src/pages/QualidadeGraficosRefugo.tsx *(embrulhado por QualityPlanGate)* | 0 | PENDENTE DE BANCO — tabela ausente: erp_qualidade_defeitos_motivos, erp_qualidade_refugos | /qualidade/graficos-refugo (rota /qualidade/graficos-refugo, URL histórica de Preview removida) |
| — | ExpedicaoNFe.tsx | src/pages/logistica/ExpedicaoNFe.tsx | 0 | PENDENTE DE BANCO — tabela ausente: erp_expedicao_nfe | /logistica/expedicao-nfe (rota /logistica/expedicao-nfe, URL histórica de Preview removida) |
| — | ImpressaoEtiquetas.tsx | src/pages/logistica/ImpressaoEtiquetas.tsx | 0 | PENDENTE DE BANCO — tabela ausente: erp_log_etiquetas | /logistica/impressao-etiquetas (rota /logistica/impressao-etiquetas, URL histórica de Preview removida) |
| — | EngenhariaRevisoesBOM.tsx | src/pages/EngenhariaRevisoesBOM.tsx *(embrulhado por QualityPlanGate)* | 0 | PENDENTE DE BANCO — tabela ausente: erp_bom_revisoes | /engenharia/revisoes-bom (rota /engenharia/revisoes-bom, URL histórica de Preview removida) |
| — | FinanceiroGraficoDesvios.tsx | src/pages/FinanceiroGraficoDesvios.tsx *(embrulhado por QualityPlanGate)* | 0 | PENDENTE DE BANCO — tabela ausente: erp_financeiro_apuracao_custos | /financeiro/grafico-desvios (rota /financeiro/grafico-desvios, URL histórica de Preview removida) |
| — | FiscalImpostos.tsx | src/pages/FiscalImpostos.tsx *(embrulhado por QualityPlanGate)* | 0 | PENDENTE DE BANCO — tabela ausente: erp_regras_fiscais | /fiscal/impostos (rota /fiscal/impostos, URL histórica de Preview removida) |
| — | DocumentosQualidadeControle.tsx | src/pages/DocumentosQualidadeControle.tsx *(embrulhado por QualityPlanGate)* | 0 | PENDENTE DE BANCO — tabela ausente: erp_documentos_qualidade_distribuicoes, erp_documentos_qualidade_revisoes, erp_documentos_qualidade_aprovacoes, erp_documentos_qualidade_solicitacoes, erp_permissoes_modulos | /documentos-qualidade (rota /documentos-qualidade, URL histórica de Preview removida) |
| — | EngenhariaBOM.tsx | src/pages/EngenhariaBOM.tsx *(embrulhado por QualityPlanGate)* | 0 | PENDENTE DE BANCO — tabela ausente: erp_engenharia_bom | /engenharia/bom-mestre (rota /engenharia/bom-mestre, URL histórica de Preview removida) |

Aplicado o pacote do item 1, estas telas passam a ter contrato completo sem tocar no código.

## 5. Como ler isto sem se perder

1. Abra a **home** (rota /pageprincipal (URL histórica de Preview removida)) — é onde o item 4 dos benchmarks entrou agora: alertas do
   PCP, inspeções da Qualidade, RNC aberta ligada à OP em andamento.
2. Abra **rota /pageprincipal/pcp/planejamento** (URL histórica de Preview removida) → aba EXCEÇÕES. Esta é a tela que ainda quebra a
   carga inteira porque lê a coluna `criado_em` (não existe; o banco tem `created_at`). A correção são
   3 linhas e está **segurada** porque a tela está travada pelo manifesto de aprovação e depende da sua
   ordem.
3. Abra **rota /pageprincipal/estoque/rastreabilidade** (URL histórica de Preview removida) e **rota /pageprincipal/estoque/separacao** (URL histórica de Preview removida) —
   as duas que só destravam com o pacote SQL no Supabase.
4. Confira o **Chão de Fábrica** (rota /pageprincipal/chao-de-fabrica/portal-operador (URL histórica de Preview removida) e
   rota /pageprincipal/chao-de-fabrica/apontamento-operador (URL histórica de Preview removida)): a sigla + código de acesso + PIN
   individual que você pediu ainda **não existe** — dependem da migration e da decisão
   senha compartilhada × PIN por funcionário.

## 6. O que eu vi para melhoria (fora do que você já pediu)

Nada aqui foi feito; é a leitura medida, em ordem de dano:

1. **Autenticação tem caminho morto.** `src/AppBootstrap.tsx:96` consulta a tabela legada `usuarios`
   (não existe → PGRST205). Hoje só entra quem já tem linha em `erp_usuarios`; o acesso de admin global
   falha com HTTP 400 no Network. Correção: ler só `erp_usuarios`. Precisa da sua ordem porque é
   autenticação.
2. **Tela travada com coluna errada.** `PCPPlanejamentoIndustrial` (item 2 do passo a passo acima).
3. **19 telas sem consulta ao Supabase** entram como "prontas" em qualquer leitura apressada. São
   páginas de ajuda/navegação, mas entre elas há formulários que ainda não gravam. Vale uma varredura
   tela a tela antes de dizer que o módulo está fechado.
4. **7 rotas montadas por helper** (`ComprasRoute`, `FlatWorkspaceRedirect`) escapam do parse
   automático: o contrato delas não é provado por este relatório, e as 4 rotas de Compras
   (pedido, relatórios, rfq, industrial) precisam de conferência manual.
5. **RLS provada só para `anon`.** 30 tabelas devolvem 42501: existe, mas só sessão autenticada lê.
   O isolamento por `empresa_id` com login real ainda não foi medido tela a tela — sem isso não dá para
   dizer "acesso integral confirmado".
6. **Relatórios A4:** a fila do `window.print()` → relatório A4 continua aberta (lote B de Qualidade,
   Estoque, Compras/Vendas).
7. **CI:** `verify:carousel-artes` ainda não está em `.github/workflows/ci.yml` (o token da sessão não
   tem escopo `workflow`; dá para colar pelo editor web do GitHub).
