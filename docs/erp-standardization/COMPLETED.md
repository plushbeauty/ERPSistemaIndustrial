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


## WMS — Mapa visual de prateleiras e endereços (2026-12-01)
- Criada e roteada a tela `EstoqueMapaEnderecos`, com acesso no menu Estoque e hash incluído no contrato de telas oficiais e manifesto.
- Implementada leitura tenant-scoped das posições, saldos, lotes, produtos e RNCs; filtros por setor/busca, KPIs e painel de detalhes.
- Não declarar o fluxo WMS completo: reservas de pedido, C.C.P.P., FRT-GQ-004 e mutações transacionais continuam bloqueadas até confirmação do contrato de banco/RPC.

## Produção & Qualidade — Controle de Moagem IT-AC-001 (2026-12-01) — entrega parcial

- Criada src/pages/ControleMoagemReaproveitamento.tsx com layout baseado no wireframe, leitura tenant-scoped da fila erp_rpnc, classificação local de origem/polímero/cor, seleção múltipla e cálculo preliminar do balanço de massa.
- Rota registrada: /pageprincipal/qualidade/moagem-reaproveitamento; item adicionado ao menu Engenharia e PCP e selo laranja ATUALIZADO.
- Hash da tela registrado em scripts/verify-official-screens-lock.mjs e scripts/telas-oficiais-manifest.json.
- Segurança: botões de efetivação, etiqueta, MTR e relatório não gravam nem simulam sucesso; permanecem bloqueados porque ainda não há contrato transacional confirmado para genealogia, ledger, custo de sucata e MTR.
- Não homologar o fluxo operacional nesta etapa. MOAG-001 a MOAG-009 continuam pendentes até persistência, RPC, migration/RLS e Vercel READY.

## Qualidade & Meio Ambiente — Tela MTR e coleta de borracha (2026-12-01) — interface inicial

- Criada src/pages/ManifestoAmbientalMTR.tsx, com layout do wireframe, filtros, fila tenant-scoped de RPNCs com disposição AMB-COLETA, formulário de licenças, transportador/destinador, pesagem, manifesto e CDF.
- Rota /pageprincipal/qualidade/mtr-coleta-borracha registrada sob QualityPlanGate e módulo incluído no tablet Sistema SGQ.
- Nova rota adicionada ao conjunto de telas novas em laranja; hash registrado no lock oficial e manifesto.
- Verificação do schema Supabase conectado: não existem tabelas/colunas/funções de MTR, CDF, transportadores/destinadores ou licenças ambientais. A tabela erp_rpnc existe, mas não possui elastômero nem campo de peso em kg; quantidade não foi reinterpretada como kg.
- Por segurança, emissão de PDF, confirmação de coleta/baixa, anexos CDF e etiquetas não persistem nem simulam sucesso. Permanecem bloqueados até MTR-001 a MTR-008.

## Estoque — correção de contrato de separação (2026-12-01)

- Corrigido o consumo do retorno real de public.erp_estoque_separar_material: a RPC retorna TABLE(separacao_id, codigo_rastreabilidade), não o objeto JSON presumido pela tela.
- Cartão de rastreabilidade agora é montado com o identificador/código retornado pelo banco e os dados da seleção local.
- A ação "Confirmar consumo" foi desabilitada com aviso explícito porque public.erp_confirmar_consumo_op não existe no Supabase conectado. Nenhuma baixa fictícia ou chamada a RPC inexistente é apresentada como concluída.
- Hash do arquivo atualizado no manifesto oficial. A confirmação de consumo continua pendente até migration validada e aplicada.

## Recebimento NF-e — proteção contra RPC ausente (2026-12-01)

- A tela XML não chama mais public.erp_confirmar_recebimento_nfe quando o banco conectado não possui essa função e as tabelas erp_recebimento_*.
- O botão de confirmação fica desabilitado e a tela orienta o usuário ao recebimento real de lotes com certificado, que utiliza fn_receber_lote_almoxarifado.
- A importação XML continua como pré-conferência local; persistência fiscal completa permanece pendente de migration transacional validada.


## Estoque / PCP — primeiras telas operacionais integradas (2026-12-01) — entrega parcial

- Criada `src/pages/EstoqueMovimentacaoInventario.tsx`, rota `/pageprincipal/estoque/movimentacao-inventario`: leitor de SKU/código de barras; abertura do inventário via `erp_estoque_inventario_iniciar_v3`; contagem via `erp_estoque_inventario_contar_v3`; aprovação com justificativa via `erp_estoque_inventario_aprovar_v3`; ajuste via `erp_estoque_inventario_aplicar_ajuste_v3`. Transferência fica bloqueada até existir RPC dedicada.
- Criada `src/pages/PCPConsumoMateriaPrima.tsx`, rota `/pageprincipal/chao-de-fabrica/consumo-materia-prima`: seleção de OP, máquina vinculada à OP, lote produzido, leitura do lote de insumo, BOM e consumo por `erp_registrar_consumo_lote_producao_endereco_v2`. O banco faz a validação transacional de qualidade, BOM, reserva, saldo, endereço e genealogia.
- Menu Estoque recebeu Movimentação/Inventário, recebimento com certificado e pré-conferência NF-e/XML. Menu Chão de Fábrica recebeu Consumo de Matéria-Prima na Máquina.
- Shell redesenhado para barra superior azul fixa com navegação horizontal por módulo e submenus; Ajuda no topo; barra inferior removida; novas rotas destacadas em laranja.
- Removidos os identificadores da instrução de trabalho dos títulos e textos visíveis das telas de moagem e MTR, preservando as regras de segurança ambiental.
- **Estado:** implementação inicial integrada ao roteador/menu; ainda não homologada. Transferência, FEFO/câmera, perdas/retornos/reprocesso, integração fiscal XML e persistência MTR/CDF permanecem no backlog. Aguardar CI e Vercel READY.


## SGQ — Auditoria interna, IT vigente e 5W2H (2026-12-01) — integração parcial

- Tela atualizada: src/pages/QualityAuditsList.tsx, rota existente de auditorias SGQ.
- Schema ativo consultado diretamente no Supabase zsklkydlawgvwgnvxwwx. Tabelas efetivamente usadas: erp_planos_auditoria, erp_auditorias, erp_setores, erp_rpnc, erp_qualidade_acoes, erp_documentos_qualidade e erp_documentos_qualidade_leituras.
- Painel contém programa anual, formulário de item de checklist (critério, evidência, resultado, auditor, setor e data), KPIs calculados de dados existentes, revisão/validade de Instruções de Trabalho, contagem de distribuição/leitura por revisão, RPNCs e ações 5W2H com O quê/Por quê/Onde/Quando/Quem/Como/Quanto/eficácia.
- A tela não chama mais tabelas SGQ que não existem no banco conectado. A leitura das ITs considera a revisão atual (revisao) e não soma recibos de revisões antigas.
- Limite: o schema ativo não possui relacionamento transacional item de auditoria ↔ RPNC; o painel declara essa lacuna e não inventa vínculo. Nenhuma migration foi aplicada diretamente ao banco nesta etapa.
- Revisão de tela autorizada pelo proprietário em 2026-12-01; hash atualizado no lock e manifesto oficiais.
- Commits: painel final 01f43732dfe8543a3e6804f3b93f20d3927e6d6a; catálogo tablet 505d75f3a431fbbc08ba18ef3be15b0234801ac5; lock final f7ddd6f8d48d9661db253151917c11f666091546; manifesto final 7ebfba4c31ec97ea39420b76d51b5459c78e252e.
- Validação pendente: type-check, lint, auditorias, build, rotas, navegador e Vercel. Não homologar/publicar até CI concluído. A conta Vercel vinha retornando limite de build de 24 horas.

## Qualidade — Indicadores de refugo, RPNC e retrabalho (2026-12-01) — entrega parcial

- Revisada `src/pages/QualidadeGraficosRefugo.tsx`, rota `/pageprincipal/qualidade/graficos-refugo`, para deixar de consultar `erp_qualidade_refugos` e `erp_qualidade_defeitos_motivos`, que não existem no Supabase conectado.
- Fontes reais agora consultadas por `empresa_id`: `erp_apontamentos_processo`, `erp_producao_defeitos`, `erp_rpnc`, `erp_refugos_retrabalhos`, `erp_qualidade_indicadores`, `erp_ordens_producao`, `erp_maquinas`, `erp_moldes`, `erp_qualidade_processos` e `erp_produtos`.
- Painel calculado sem dados simulados: FTT, refugo %, retrabalho %, RPNCs abertas, Pareto de defeitos, evolução mensal, ranking por máquina/molde/processo e custo efetivamente registrado.
- Metas são lidas do cadastro `erp_qualidade_indicadores`; quando ausentes, a tela informa que a meta não está cadastrada. Não estima kg nem classifica recuperação/descarte sem campos correspondentes no banco.
- Catálogo do tablet SGQ renomeado para “Indicadores da Qualidade”; selo laranja NOVO adicionado às telas de auditoria e indicadores. Hashes do catálogo, modal e manifesto sincronizados.
- **Pendente:** type-check, lint, CI completo, Vercel READY e validação visual/funcional com sessão autenticada. Não homologar ainda.

## README — catálogo de módulos e telas

- Adicionada seção de registro no `README.md` com rotas, arquivos, situação e critérios para exibição futura na capa principal.
- O catálogo separa telas integradas de interfaces parciais e bloqueios de schema; não afirma que todos os módulos estejam prontos.

## Compras / Suprimentos — Mapa de Cotação RFQ (2026-12-01) — revisão visual parcial

- Revisada `src/pages/ComprasRFQ.tsx`, rota `/pageprincipal/compras/rfq`: removido cabeçalho local duplicado, ações movidas ao título padrão do módulo, incluídos indicadores calculados a partir das propostas globais em edição e removidos overrides quadrados de 3px (controles arredondados em 8px).
- A tela deixa explícito que o schema atual registra somente valor global, prazo e condição comercial. Não exibe IQF fictício, preço unitário por item, vencedor dividido ou geração automática de pedidos.
- A rota RFQ passou a receber o selo laranja ATUALIZADO no menu global. Hash registrado no manifesto.
- **Pendente:** migration aditiva/RLS para resposta por item e avaliação IQF, RPC transacional para geração de pedidos, type-check, CI, Vercel READY e inspeção visual/funcional em navegador.

## Verificação técnica — ciclo de 2026-12-01

- `npm run verify:production` passou no sandbox Vercel isolado: TypeScript, lint, contratos, auditorias, imports lazy, lock de telas oficiais, build de produção, output gate e rota gate. O gate verificou 340 rotas e 198 imports lazy.
- Passaram também `verify:logo-assets`, `verify:compras-rfq-premium-lock`, `verify:nfe-contract` e `audit:security`.
- Contrato do selo laranja expandido e validado para 18 rotas novas/revisadas, com MTR, Auditorias e Indicadores destacados no tablet SGQ.
- Isso é uma validação técnica de build/gates, não homologação visual. Ainda faltam execução GitHub Actions P0 no HEAD, deploy Vercel do HEAD e inspeção real em navegador.

## GitHub Actions P0 — aprovação técnica confirmada (2026-12-01)

- Run `46724793826`, job `142919787854`, commit `ebec3000af4cc06036778b6ace0b0b20c288d464`: **34/34 etapas concluídas com success**.
- Passaram: TypeScript, ESLint, auditorias global/brutal/interações, lazy imports, build de produção, output gate, rotas, regressão do tablet SGQ, shell global, contrato de logo, lock imutável das telas aprovadas e política de segurança sem bypass.
- Resultado estrutural: 195 páginas auditadas, 0 falhas bloqueantes e 10 avisos; lint com 84 warnings e 0 errors.
- Status Vercel é independente: o commit HEAD continua sem novo Preview por quota diária (100 deployments/dia; retry em 24h). O deployment READY existente é anterior (`38b6334`).

## Inventário completo de rotas — 2026-12-01

- Gerado `docs/erp-standardization/INVENTARIO-ROTAS-2026-12-01.md` com as 340 declarações do roteador, linha de origem e situação de auditoria. As 17 rotas revisadas aparecem identificadas; as demais permanecem pendentes até validação visual/funcional.


## Execução direta — Comercial, Bloco K e Scanner Mobile (2026-12-01)

- Criada carteira `PedidosVendaScreen.tsx` em `/pageprincipal/vendas/carteira`, com dados reais por empresa, clientes, itens, reservas e status MRP.
- `NovoPedido.tsx` pesquisa SKU e código do cliente na tabela real `erp_desenhos_codigos`; código do cliente é persistido em `produto_cliente`.
- Migration `mobile_scanner_and_sales_mrp_atomic`: tabela de sessões, token SHA-256, expiração, uso único, RLS e Supabase Realtime.
- Migration `sales_mrp_inherited_permission`: finalização de pedido e explosões MRP atômicas sob autorização comercial.
- Migration `sales_mrp_sector_notifications`: notificações para PCP e Almoxarifado no sino global.
- Migration `block_k_sector_alerts`: RPC segura para enviar inconsistências de Bloco K ao sino do Financeiro.
- Migrations complementares aplicadas: `20261201190000_mobile_scanner_read_permissions`, `20261201193000_sales_portfolio_status_rpc` e `20261201200000_fix_sector_notification_reference_types` (ajuste aos CHECKs reais de `erp_notificacoes_setor`).
- Criadas `MobileScannerQRScreen.tsx`, `MobileScannerPairingButton.tsx` e `BlocoKCustoRealScreen.tsx`.
- Pareamento integrado a Financeiro, etiquetas de estoque, identificação de operador e Novo Pedido.

**Pendências de homologação:** K250/K255 sem origem de dados confirmada; exportação TXT permanece prévia técnica. Testes TypeScript/lint/build, câmera real Android/iOS, teste E2E de Realtime e Preview Vercel não foram executados nesta sessão.
## Execução — Romaneio e compatibilidade Master (2026-12-01)

- Preparada na branch feat/moagem-reaproveitamento-it-ac-001-20261201 a migration aditiva 20261201220000_erp_expedicao_romaneio_fila_nfe_autorizada.sql: fila de romaneio idempotente por documento fiscal, RLS por erp_current_empresa_id() com exceção estrita de erp_is_master(), sem INSERT/UPDATE direto do cliente autenticado; escrita feita pelo trigger SECURITY DEFINER. A fila só recebe NF-e modelo 55 na transição para autorizada e com dados fiscais/logísticos válidos. Arquivo preparado; não aplicado ao Supabase.
- src/AppBootstrap.tsx agora reconhece MASTER e SUPER_ADMIN no AccessGate, preservando o cadastro Master atual; scripts/verify-reset-contract.mjs atualizado para proteger o contrato retrocompatível.
- O banco confirmou uma conta Master ativa com perfil MASTER; o helper SQL erp_is_master() já aceita MASTER e SUPER_ADMIN, com is_master=true, nivel_admin>=100 e empresa_id IS NULL.
- K200 e crédito de moagem/terceiros permanecem pendentes: as três tabelas de movimentação consultadas estão vazias e não foram encontradas tabelas de origem para moagem/terceiros. Nenhum saldo ou crédito foi inventado.
- Não foram executados typecheck, lint, build, E2E ou deploy nesta atualização.


## Implementação complementar — K200, moagem, terceiros e expedição (2026-12-01)

- Aplicadas ao Supabase as migrations: `erp_expedicao_romaneio_fila_nfe_autorizada_20261201`, `erp_k200_moagem_terceiros_op_20261201`, `erp_expedicao_romaneio_validacao_nfe_20261201`, `erp_k200_indicador_propriedade_20261201`, `erp_custo_op_status_concluido_20261201` e `erp_aproveitamento_documento_terceiro_check_20261201`.
- NF-e: trigger AFTER UPDATE em `erp_documentos_fiscais` alimenta `erp_expedicao_romaneio_fila` apenas na transição para autorizada/autorizado/authorized, tipo NFe, modelo 55, CFOP de saída 5/6/7, chave de 44 dígitos, destinatário e logística preenchidos. Fila idempotente e RLS tenant/Master. O RPC existente de romaneio e a policy de vínculo fiscal agora validam o mesmo contrato. As telas `RomaneioCarga.tsx` e `ExpedicaoRoteirizacao.tsx` filtram apenas NF-e de saída completa e autorizada.
- K200: criadas tabelas de fechamento/itens, RPC de snapshot e classificação IND_EST/COD_PART. Fechamento só ocorre no último dia da competência, com itens fiscais reais e propriedade/participante classificados. Banco consultado está sem linhas em `erp_bloco_k_estoque` e nos livros de estoque; nenhum K200 foi fechado e nenhum saldo histórico foi inventado.
- Moagem/terceiros: criada `erp_producao_aproveitamento`, ligada a `erp_ordens_producao`, produtos e lotes, com idempotência, validação tenant, CPF/CNPJ do terceiro, aprovação por `production.update` e trilha de auditoria. A RPC de custo real agora soma custo de serviço de terceiros e deduz crédito real de moagem confirmado, bloqueando custo negativo. Reconhecimento do status real `CONCLUIDO` corrigido.
- UI: `FinanceiroCustoOP.tsx` recebeu formulário de moagem/terceiros e aprovação por OP; `BlocoKCustoRealScreen.tsx` recebeu fechamento K200 e leitura de snapshot/terceiros. Exportação continua prévia técnica, não homologada como SPED/PVA.
- Scanner mobile: câmera traseira preferencial via `facingMode: environment`, fallback por lista de dispositivos; o elemento já utiliza `autoPlay`, `muted` e `playsInline`.
- AccessGate: aceita `MASTER` e `SUPER_ADMIN`, mantendo os demais critérios de segurança. Conta Master atual conferida no banco.
- Homologação pendente: typecheck, lint, build, testes E2E, câmera em aparelhos reais, teste com NF-e autorizada e operações reais de moagem/terceiros. Não houve deploy de produção.


## Validação Vercel e contrato visual (2026-12-02)

- O build Vercel executou os gates de ambiente Supabase, identidade Master e contrato de reset com PASS. Parou em `verify:approved-ui-lock`, que exigia exatamente 18 rotas revisadas no selo laranja; faltava `/pageprincipal/vendas/carteira`.
- Corrigido `src/components/layout/ERPHorizontalShell.tsx` para incluir a carteira de vendas no conjunto oficial de 18 rotas. Commit: `cfbdd6e516892b469ecf1cc6f2815a7453e13cf8`.
- A repetição do build/preview foi bloqueada pela quota diária da Vercel (`api-deployments-free-per-day`, aguardar 24 horas). A correção do gate ainda não tem evidência de build PASS.
- Não foi aberto PR porque a branch base histórica `prod-telas-novas` não está disponível no repositório conectado; nenhuma branch de produção foi alterada.


## Fechamento da fila e integridade do K200 (2026-12-02)

- Aplicada migration `erp_romaneio_reavaliar_dados_autorizados_20261201`: o trigger reavalia a NF-e também quando dados fiscais/logísticos são preenchidos após a autorização, mantendo idempotência por documento.
- Aplicada migration `erp_romaneio_fila_status_backfill_20261201`: backfill idempotente de NF-e já autorizadas e completas; adiciona `expedicao_id` à fila e move o status para `ROMANEADO` quando `erp_expedicao_notas` recebe o vínculo da NF-e ao romaneio. As telas de expedição agora consomem diretamente a fila PENDENTE.
- Aplicada migration `erp_k200_snapshot_integridade_20261201`: K200 não ignora itens com metadados incompletos, consolida saldos por item e indicador de propriedade e valida divergências de unidade/descrição/tipo.
- `BlocoKCustoRealScreen.tsx` agora permite classificar IND_EST/COD_PART por item com a permissão RLS existente `inventory.update`; o fechamento segue bloqueado até o último dia da competência.
- O banco confirmou zero linhas na fila, zero fechamentos K200 e zero operações de aproveitamento; isso é ausência de dados elegíveis, não falha de migration.
- A lista de 18 rotas revisadas foi conferida contra `verify-approved-ui-lock.mjs`: 18/18 presentes após inclusão de `/pageprincipal/vendas/carteira`. Build não repetido porque a Vercel bloqueou novas implantações por quota diária de 24 horas.


- Aplicada migration `erp_rbac_k200_romaneio_20261201`: SELECT da fila exige `expedicao.ver`; políticas de escrita preservam tenant e permissões específicas; snapshots K200 exigem `inventory.update` para fechamento, com leitura restrita a `inventory.read`/ `finance.read` ou Master.


## Integração dos seis módulos fiscais enviados — 2026-12-02

- Arquivos ativos: `src/drafts/fiscal/AnoFiscal.tsx`, `AuditoriaDocumental.tsx`, `ClassificacaoFiscal.tsx`, `EstornoLancamentos.tsx`, `PainelRazaoGeral.tsx` e `src/pages/FiscalPrevisaoCaixa.tsx`.
- Navegação: `src/components/fiscal/FiscalSidebar.tsx` aponta para as rotas canônicas em `/pageprincipal/fiscal/*`; as rotas continuam renderizando os cinco componentes aprovados em `src/features/fiscal/` e a Previsão de Caixa em `src/pages/FiscalPrevisaoCaixa.tsx`. Os novos componentes ficam preparados, mas não substituem telas travadas sem autorização de revisão do manifesto.
- Segurança: auditoria documental e solicitações de estorno consultam somente `erp_current_empresa_id()`; Master sem empresa selecionada não recebe listagem global. A exclusão permanente de documentos sem pedido foi retirada porque o fluxo atual não registra trilha de auditoria específica para a exclusão.
- Razão Geral: usa o helper `loadFiscalLedger` para obter saldo pela RPC e lista os movimentos recentes; não cria lançamentos.
- Estorno: registra solicitação via `erp_fiscal_estornar_documento`; não é apresentado como reversão contábil ou cancelamento NF-e.
- Limite de evidência: integração de código e rotas não significa homologação completa. TypeScript, lint, build, CI e testes com registros reais ainda precisam ser executados; não há dados de teste inventados.
