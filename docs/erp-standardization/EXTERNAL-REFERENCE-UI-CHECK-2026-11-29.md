<!--
@REVISAO: REV-REFERENCIAS-UI-20261129-01
@DATA_REVISAO: 2026-11-29
@ESCOPO: leitura de artefatos fonte para checklist funcional; sem copiar código e sem alteração de banco.
-->
# Complemento da auditoria de referências — comparação de telas SYSNQRA

## Método e limite

Em 29/11/2026 consultei metadados, HEADs e arquivos-fonte/configuração nas referências abaixo via GitHub. Os links abaixo apontam para os commits examinados. Esta é uma comparação de rotas e modelos de tela para formar um checklist; não equivale a uma revisão integral de cada ERP nem prova equivalência dos contratos Supabase. Não foi copiado código.

## Referências efetivamente lidas

| Projeto e HEAD observado | Licença consultada | Arquivos/artefatos examinados | Aprendizado aplicável |
| --- | --- | --- | --- |
| [Carbon, main `ef19352`](https://github.com/crbnos/carbon/tree/ef19352a5ca837ac2d0d4714e911f9f97293962f) | [LICENSE](https://github.com/crbnos/carbon/blob/ef19352a5ca837ac2d0d4714e911f9f97293962f/LICENSE): AGPL-3.0, com exceção comercial para `packages/ee` e arquivos `.ee.`; confirmar licença de cada terceiro | README, LICENSE, árvore de `apps/erp/app/modules`, `production.models.ts`, `purchasing.approval.test.ts`, `quality.models.ts`, `items.models.ts` | Separação por domínio entre models, services, UI e testes; item com rastreamento por lote/série e método de custeio explícito; produção com KPIs condicionados a acesso; compra com bloqueios de edição/recebimento/faturamento por estado e aprovação. Usar apenas como checklist arquitetural por causa da licença copyleft. |
| [ERPNext, develop `a75b577`](https://github.com/frappe/erpnext/tree/a75b5770a0d68cbe1764f50e5ede192ae956aaa1) | [license.txt](https://github.com/frappe/erpnext/blob/a75b5770a0d68cbe1764f50e5ede192ae956aaa1/license.txt): GPL-3.0 | `stock/doctype/item/item.json`, `buying/doctype/purchase_order/purchase_order.json`, `selling/doctype/sales_order/sales_order.json`, `manufacturing/doctype/bom/bom.json`, `manufacturing/doctype/work_order/work_order.json`, `quality_management/doctype/non_conformance/non_conformance.json`, `quality_action/quality_action.json`, `quality_procedure/quality_procedure.json` | Os formulários modelam cabeçalho, itens, empresa, endereços, moeda/câmbio, datas, impostos, totais, aprovação, BOM, operações, depósitos, refugo e lote. Item cobre barcode, validade, lote/série, unidade de compra, fornecedor e reposição. Qualidade associa procedimento, dono, detalhe, status e ações corretivas/preventivas. Não reutilizar trechos sem análise GPL. |
| [OCA Manufacture, 19.0 `d59454f`](https://github.com/OCA/manufacture/tree/d59454fa89c2b8e78422092123e21490eff248a3) | [README do addon](https://github.com/OCA/manufacture/blob/d59454fa89c2b8e78422092123e21490eff248a3/mrp_lot_number_propagation/README.rst) e manifesto: AGPL-3 | README do repositório; `mrp_lot_number_propagation/README.rst` e `__manifest__.py`; raiz lista addons de hierarquia BOM, propagação de lote, produção e subcontratação | Propagar lote entre componente e produto acabado é regra de genealogia que precisa de vínculo explícito e transação; não inferir por código textual de lote. Addons têm maturidades e dependências próprias, não são módulos prontos intercambiáveis com SYSNQRA. |
| [OCA Purchase Workflow, 19.0 `c03d825`](https://github.com/OCA/purchase-workflow/tree/c03d8253e21c8dd948681c83f77b8b0492807fcc) | [README do addon](https://github.com/OCA/purchase-workflow/blob/c03d8253e21c8dd948681c83f77b8b0492807fcc/purchase_order_approved/README.rst): AGPL-3 | README; `purchase_order_approved/README.rst`; `purchase_delivery_split_date/README.rst`; lista de addons da raiz | Aprovação é estado explícito anterior à confirmação; entregas agendadas podem originar remessas parciais. Checklist para fluxo de aprovação e recebimento parcial. Não copiar código AGPL. |
| [Awesome Manufacturing Quality Management, main `e485a8d`](https://github.com/ishandutta2007/Awesome-Manufacturing-Quality-Management/tree/e485a8dc157df2ca6d04b7cc35285af6c8279826) | Metadata e badge do README indicam MIT; repositório é uma curadoria | README (seções de QMS, SPC, FMEA, NCR/CAPA e compliance), licença consultada por metadados | Serve para localizar categorias e projetos de qualidade; não é uma aplicação única nem fonte de formulário pronta. Cada projeto listado exige análise de licença e maturidade própria. |
| [MCP Fiscal Brasil, main `9fefc1c`](https://github.com/DeHor-Labs/mcp-fiscal-brasil/tree/9fefc1c2b41976d66e1f38e956beefa0837555ba) | Metadata/README indicam MIT | README e metadados do projeto | É servidor MCP de ferramentas fiscais Python, não componente React do ERP. Não integra ou autoriza transmissão fiscal no SYSNQRA por si só; avaliar cada contrato e execução antes de integração. |
| [Brasil Fiscal NF-e, main `52dc6df`](https://github.com/brasil-fiscal/nfe/tree/52dc6df2fd02c7a96ba8b37b071c702291da2fae) | [LICENSE](https://github.com/brasil-fiscal/nfe/blob/52dc6df2fd02c7a96ba8b37b071c702291da2fae/LICENSE): MIT | README, `nfe-schema.ts`, `emitente-schema.ts`, `produto-schema.ts`, `transporte-schema.ts`, `pagamento-schema.ts` | Schemas separam emitente, destinatário, produtos/tributos, transporte, pagamento, cobrança e referências. A biblioteca declara XML/XSD, assinatura A1, mTLS, transmissão e eventos; isso é referência de domínio, não validação da configuração fiscal ou autorização de produção do SYSNQRA. |
| [Brasil Fiscal NFS-e, main `9a4451e`](https://github.com/brasil-fiscal/nfse/tree/9a4451ed2f7b626d9344273d93a518ad345434e5) | README declara MIT | Página/README público do repositório e resumo do projeto | Referência separada para o padrão nacional NFS-e; o README informa pontos de leiaute ainda a validar em ambiente restrito. Não tratar o projeto como autoridade normativa. |

## Confronto com as rotas do SYSNQRA

A árvore local de `src/AppEntryV2.tsx` registra rotas para Compras, Vendas/pedido, PCP, Estoque, Engenharia, Qualidade/RPNC, Financeiro e Manutenção. Os verificadores locais reportaram 335 rotas registradas e 193 imports lazy sem falha. Também foram lidos os workspaces `ComprasWorkspace.tsx`, `PCPWorkspace.tsx`, `EstoqueAlmoxarifadoCompact.tsx`, `FichaEngenharia.tsx`, `QualidadeRPNC.tsx`, `FinanceiroWorkspace.tsx` e `ManutencaoCentral.tsx`.

Achados verificáveis nesta passada:

- Compras tem abas para requisições, alertas MRP, cotações, pedidos, recebimentos e fornecedores; o resumo expõe comprador, OP, prazo/urgência, condição de pagamento, fornecedor, previsão, total e status. Isso não prova que todos os campos fiscais/logísticos do pedido detalhado existam.
- PCP apresenta central, capacidade/roteiro, fichas de processo, prensados, injetados, acabamento/montagem, apontamento/CPP, BOM e apuração de turno.
- Estoque apresenta saldo/endereço, consulta/scanner, inventário, entrada, saída, transferência, almoxarifado, conferência de produção e histórico. A revisão anterior específica apontou que `EstoqueEtiquetas.tsx` não pagina o catálogo e que a genealogia em `EstoqueRastreabilidadeLotes.tsx` ainda precisa validar vínculos estáveis e expansão multinível contra as FKs reais.
- Vendas, qualidade, financeiro, engenharia e manutenção têm rotas/componentes reais; esta passada não levantou todos os campos nem testou CRUD de cada subrota. Não declarar auditoria página-a-página concluída com este recorte.

## Matriz de decisão e segurança

| Área | Próxima melhoria candidata | Critério obrigatório antes de implementar |
| --- | --- | --- |
| Produtos/Estoque | Checklist de barcode, lote/série, validade, unidade, fornecedor, reposição e ledger | Confirmar colunas, filtros por empresa, paginação, RPCs e RLS no contrato existente. |
| Compras/Vendas | Conferir referência externa, endereços, datas, pagamento, moeda, frete/impostos, linhas e recebimento parcial | Comparar tela detalhada e payload do RPC; só expor campos persistidos no contrato atual. |
| PCP/Engenharia | Comparar BOM, componente alternativo, operações, quantidades/perdas, OP, material transferido, datas e lote | Confirmar FKs e transações; manter as telas protegidas sem alteração visual/hash não autorizada. |
| Qualidade | Conferir origem, procedimento, responsável, evidências, status, ações e revisão de eficácia | Mapear a RNC/RPNC ao schema e regras reais de aprovação; sem inventar etapas. |
| Fiscal/Financeiro | Separar geração XML, prova de autorização, cancelamento, contas a pagar e efeitos financeiros | Exigir resposta fiscal comprovável, tenant e permissões; sem produção real, credencial ou ambiente, manter como pendência. |
| Manutenção | Levantar preventiva/corretiva, ativo, máquina, causa, peças, tempo e histórico | Auditar formulário e contrato do banco antes de concluir cobertura. |

Nenhum campo foi adicionado por analogia com os projetos externos. Nenhum contrato Supabase (schema, RPC, FK ou RLS) foi alterado. Os exemplos de telas/fontes permanecem referências; sem licença compatível, não copiar código. O repositório Carbon é AGPL-3 exceto arquivos Enterprise sob licença comercial, então nenhuma reutilização de código foi aprovada.

## Divergência da entrega local

O worktree local foi lido no HEAD `c47d4f7d`, enquanto o PR #332 remoto está no HEAD `1424404e`. A comparação indica seis commits exclusivos em cada lado. A versão local altera o manifesto/hash de telas protegidas (CentralAjuda, EstoqueAlmoxarifadoCompact e RecebimentoMateriais) e contém outras diferenças que o PR filtrado não leva. A ordem exige preservar hashes; portanto, o resultado local do lock gate não autoriza enviar esses arquivos. O PR #332 permanece draft e seu status Vercel observado é failure; o PR #331 da home estava pending no momento da consulta. Nenhum deles pode ser descrito como implantado.

### Validação independente nesta revisão

- `tsc --noEmit`: exit 0.
- ESLint do repositório: 0 erros, 77 avisos.
- `verify-routes`: 335 rotas válidas; `verify-lazy-imports`: 193 imports, 0 falhas.
- `node --test` no worktree: exit 1. O runner tentou executar um teste que exige `SUPABASE_URL`, dois arquivos de outro runner que usam `describe`, e testes TS com imports sem extensão que o loader local não resolveu. Não é evidência de falha funcional no Supabase, mas também não comprova 94/94 nesta revisão.
- Não foi feita leitura do Supabase remoto nem teste autenticado; não foram usados segredos. A execução Vercel do PR #332 falhou e o motivo completo requer os logs autenticados daquele deployment.

## Escopo ainda aberto

Completar comparação de campos/CRUD/estados por subrota e conferir cada campo contra migrations/contratos Supabase; resolver divergência de branches sem reintroduzir telas protegidas; obter logs do Vercel failure; validar Preview real e fluxos autenticados. O pedido de verificar as telas continua em andamento.
