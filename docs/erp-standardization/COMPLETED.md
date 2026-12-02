# Histórico de itens concluídos — padronização ERP

- Data inicial: 2026-10-16
- Revisão: UI-DONE-R1

Nenhuma tela foi marcada como integralmente concluída por esta nova fila. Tokens compartilhados e ajustes anteriores em páginas específicas são evidência parcial, não comprovação de varredura completa ou padronização global.

## Formato por item concluído

- ID e módulo/rota;
- arquivo(s) realmente renderizado(s);
- resumo da correção e exceções justificadas;
- checks executados e resultados exatos;
- evidência visual/funcional;
- commit GitHub;
- bloqueios remanescentes.

## UI-001 — Auditoria estática de padronização (2026-11-11)

- Workflow: `ERP Industrial CI`, run `43044102410`, commit `a895eb88bc89c6b16408865388d5cfcbfb17967d` — concluído com sucesso.
- Etapas confirmadas: instalação determinística; auditoria estática; hash lock das telas aprovadas; type-check; lint; auditorias global, brutal e de interações; build; verificação do build; rotas; publicação do artefato.
- Artefato: `erp-ui-standardization-audit` (ID `13865828141`), gerado em 2026-11-11 15:01 UTC e inspecionado.
- Métricas: 244 arquivos analisados; 334 declarações de rota; 3 arquivos importam tokens compartilhados; 94 apresentam estilos locais; 208 possuem controles sem altura estática detectada.
- Limites: a análise é estática por regex; não comprova altura renderizada, responsividade, alinhamento, comportamento de negócio ou correspondência rota-componente. Essas verificações permanecem no backlog.


## Central de Custos Industrial — implementação da revisão autorizada (2026-12-02)

- Arquivo: src/pages/CentralCustosIndustrial.tsx.
- Revisão: REV-CENTRAL-CUSTOS-INDUSTRIAL-20261202-01.
- Implementação versionada na branch fix/central-custos-industrial-completa-20261202.
- Alterações: CRUD com inativação lógica de centros e custos fixos; hierarquia; observações; vigência e competência; rateio proporcional com bloqueio de base inválida e de unidade incompatível; materiais consultados da BOM real em erp_pcp_bom_itens com filtro de empresa e bloqueio de componentes sem custo; custo das operações consultado pelas duas RPCs técnicas; confronto de custo unitário, preço sugerido e preço praticado; histórico determinístico; resumo de confirmação.
- Contratos preservados: tabelas e RPCs existentes; sem migration, alteração de schema, FK ou política RLS.
- Lock: atualizado somente o hash da Central de Custos no manifesto oficial, em razão da autorização específica desta revisão. As demais entradas permaneceram intactas.
- Validação ainda pendente: type-check, lint, build, gate do lock oficial, teste autenticado/RLS e inspeção visual em deployment. Esta anotação registra a implementação, não declara a tela homologada nem a Frente 1 concluída.


## Financeiro — Engenharia de Custo Padrão / MRP real (2026-12-02)

- Arquivo: `src/pages/FinanceiroCustoPadrao.tsx`; revisão `REV-FIN-CUSTO-PADRAO-MRP-REAL-20261202-01`.
- A tela segue independente na rota `/financeiro/custo-padrao`; o `AppEntryV2.tsx` e a rota existente não foram alterados.
- A explosão `erp_mrp_explodir` recebe quantidade positiva e grava `quantidade_bruta` já escalada. A tela divide pela quantidade projetada apenas para obter o custo unitário.
- Componentes de subconjuntos com ficha técnica ativa continuam visíveis para rastreabilidade, mas são excluídos do subtotal material para evitar somar pai e filhos em duplicidade. Somente componentes de último nível entram no custo material.
- Os custos de componentes são consultados por IDs dentro do `empresa_id` atual. Componentes de último nível sem `custo_ultimo` positivo bloqueiam a gravação.
- Custo de máquina exige ciclo em segundos positivo; margem informada é margem sobre preço de venda (`custo / (1 - margem)`) e não markup.
- Proteção contra respostas MRP obsoletas, histórico ordenado por `created_at DESC, id DESC`, exportação CSV com neutralização de fórmulas e layout institucional compacto.
- O preço do produto continua sujeito à política RLS existente `financeiro.custo_padrao.editar`; se o histórico for gravado mas a atualização do produto for negada, a tela informa explicitamente o estado parcial.
- Sem migration, alteração de schema/RPC/FK/RLS, alteração de rota ou alteração da Central de Custos.
- Manifesto oficial atualizado apenas para o hash desta tela autorizada. Type-check, lint, build e teste autenticado permanecem pendentes até execução do CI.


## Financeiro — Plano de Contas, Retificação e Contas a Pagar (2026-12-02)

- Arquivos: `src/pages/FinanceiroPlanoContas.tsx`, `src/pages/FinanceiroRetificacao.tsx`, `src/pages/FinancasContasPagar.tsx`, `src/AppEntryV2.tsx`, `src/components/layout/ERPHorizontalShell.tsx`.
- Novas rotas: `/pageprincipal/financeiro/plano-contas` e `/pageprincipal/financeiro/retificacao-titulos`; rota anterior de Retificação de Pedido mantida sem alteração.
- Plano de Contas: migration aditiva aplicada ao banco real, com colunas hierárquicas e classificação; FK composta protege o parent_id dentro da mesma empresa; trigger valida pai sintético, nível e ciclos.
- Retificação: usa RPC já existente `erp_financeiro_retificar_parcela`, que bloqueia períodos fechados, parcela liquidada, valor inferior ao já pago e empresa divergente; a trilha guarda dados_antes/dados_depois e usuário.
- Contas a pagar: consulta paginada e inclui parcelas parcialmente pagas; não altera rotina de criação ou baixa.
- Menu: novas rotinas e Contas a pagar com destaque laranja.
- Manifesto oficial atualizado apenas para as duas telas novas e a tela Contas a pagar alterada.
- Estado: implementação e migration aplicadas; type-check, lint, build, lock oficial e teste autenticado/RLS ainda precisam de CI e sessão real. Não declarar homologação até obter essas evidências.

## Auditoria Financeiro e Fiscal — 2026-12-02

- Arquivos revisados: `src/pages/FinanceiroTitulos.tsx` e `src/pages/FiscalCarteiraNFe.tsx`.
- Financeiro: data local corrigida; concorrência de consultas protegida; dados antigos limpos na troca de empresa; validação de valor/data/forma/tenant antes da RPC de baixa; leitor de boleto continua apenas preenchendo campos, sem pagar automaticamente.
- Fiscal: Master agora seleciona explicitamente a empresa; consulta de documentos e notas permanece tenant-scoped; metadados duplicados priorizam a nota mais recente; seleção respeita o filtro; abertura de XML/DANFE não depende de pop-up após await e neutraliza `window.opener`; foco, labels e estados de erro/vazio melhorados.
- Supabase: RLS confirmada habilitada em títulos, parcelas, baixas, documentos fiscais e notas fiscais; policies RBAC/tenant preservadas. RPCs existentes confirmadas `SECURITY DEFINER`, com validação de permissão, empresa, parceiro, saldo e idempotência.
- Sem migration, sem alteração de schema/RPC/FK/RLS/Storage e sem dados fictícios.
- Validação: revisão estática e introspecção read-only do Supabase realizadas; type-check, lint, build e teste autenticado/RLS ainda pendentes até execução do CI e sessão real. Não homologado e sem deploy declarado.

## Central Fiscal — trilha real de liberação (2026-12-02)

- Arquivo: `src/pages/Fiscal.tsx`.
- Corrigida a consulta da trilha de liberação para a tabela real `erp_liberacoes_fiscais`, usando `pedido_venda_id`, `pedido_item_id`, `quantidade_liberada` e `status` existentes; não foi criada tabela paralela.
- Mensagem de sucesso agora calcula o total liberado cumulativo e usa o saldo retornado pela RPC existente `erp_liberar_item_fiscal`; assinatura preservada.
- O shell global evita sidebar e cabeçalho duplicados.
- Banco consultado em modo somente leitura: tabela e colunas confirmadas; RPC `erp_liberar_item_fiscal(p_pedido_item_id uuid, p_quantidade numeric, p_tipo text, p_observacao text)` confirmada como `SECURITY DEFINER`.
- Pendência de segurança identificada: Master ainda não tem contexto explícito de empresa nesta tela; `erp_current_empresa_id()` retorna NULL para Master e a RPC rejeita esse valor, apesar do ramo de permissão Master. Nenhuma alteração de RPC foi feita nesta revisão.

## Resumo de Contas a Pagar — integração de tenant (2026-12-02)

- Arquivos: `src/pages/FinanceiroTitulos.tsx` e `src/pages/FinancasContasPagar.tsx`.
- O wrapper agora recebe a empresa ativa efetivamente escolhida na tela de títulos, incluindo o fluxo Master, sem chamar `erp_current_empresa_id()` de forma isolada.
- KPIs exibem estado de carregamento, erro e aguardam a seleção de empresa; dados antigos são limpos ao trocar tenant.
- Vencidos agora comparam datas ISO locais; o vencimento de hoje não é contado como atraso. Limites anuais de pagamentos usam timestamps de início/fim do ano no fuso local.
- Consultas dos KPIs filtram empresa tanto na parcela/baixa quanto na relação do título.
- Nenhuma alteração de tabela, RPC, FK, policy ou migration.


- KPI renomeado para “Parcelas abertas”, coerente com a contagem da tabela `erp_financeiro_parcelas`.

- KPI “Vencido” agora considera parcelas em aberto/parciais de anos anteriores; “A pagar em [ano]” permanece limitado ao ano corrente. A consulta continua paginada integralmente.
