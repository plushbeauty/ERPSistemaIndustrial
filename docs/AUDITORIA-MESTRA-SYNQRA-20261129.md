<!--
@REVISAO: REV-AUDITORIA-MESTRA-20261129-02
@DATA_REVISAO: 2026-11-29
@ALTERACOES: atualiza a matriz e as verificações com as correções de dashboard, shell e ajuda e a suíte final de 63 testes.
@STATUS_APROVACAO: PENDENTE_VALIDACAO
-->
# Auditoria mestra — SYSNQRA ERP Industrial

- Branch: `fix/consolidacao-global-padrao-ouro-20261124`
- PR: `#329`
- Base local inspecionada: `dff07f5d`
- Escopo desta rodada: sino de notificações, shell e dashboard principal, ajuda contextual, estoque/scanner, recebimento NF-e e proteções de release.

## Matriz de recuperação e execução

| Classificação | Requisito / item | Evidência atual | Situação |
|---|---|---|---|
| RECUPERADO | Corrigir o sino único com empresa, setor, usuário ativo, RLS, filtro, expiração, contador, Realtime e leitura confirmada antes de navegar | `src/components/layout/NotificacoesSetorBell.tsx`; `src/lib/sectorNotifications.ts`; 22 testes específicos | Implementado e validado localmente |
| RECUPERADO | Ajuda real por módulo e rota, sem duplicar cabeçalho | `src/help/workspaceHelp.ts`; `src/pages/CentralAjuda.tsx`; `scripts/verify-contextual-help.mjs`; 5 testes de ajuda/workspace | Implementado e validado localmente |
| RECUPERADO | Shell compacta do Padrão Ouro com sino único e sem segundo cabeçalho | `src/components/layout/ERPHorizontalShell.tsx`; `src/styles/erp-horizontal-shell-2026.css`; 5 testes de shell/ajuda | Implementado e validado localmente |
| RECUPERADO | Dashboard sem precisão inventada, com relógio do servidor, fuso, paginação exata e OEE ausente quando não sustentado | `src/lib/dashboardMetrics.ts`; `src/lib/fetchCompleteRows.ts`; `src/components/IndustrialCommandDashboard.tsx`; 13 testes de métricas, 3 de paginação e 3 de contrato do dashboard | Implementado e validado localmente |
| RECUPERADO | Leitura de código de barras no estoque por HID e câmera, somente leitura | `src/components/StockScanner.tsx`; `src/lib/barcodeMetadata.ts`; 4 testes de scanner | Implementado e validado localmente |
| RECUPERADO | Entrada NF-e pela implementação única de recebimento | Alias `/pageprincipal/recebimento-nfe`; ação `IMPORTAR NOTA FISCAL`; `src/lib/nfeAccessKey.ts`; 6 testes | Implementado e validado localmente |
| JÁ EXISTIA | Tabela `erp_notificacoes_setor`, colunas `lida`, `lida_em`, `expira_em`, RLS e grants | `supabase/migrations/20261127_erp_notificacoes_setor.sql` | Contrato preservado; não houve DDL remoto |
| JÁ EXISTIA | RPC `erp_confirmar_recebimento_nfe` | `src/pages/RecebimentoMateriais.tsx`; `scripts/verify-nfe-contract.mjs` | Contrato preservado |
| PARCIAL | Recebimento NF-e completo | Parser atual cobre cabeçalho, itens, protocolo e lotes; faltam NCM/CFOP, descontos, frete, impostos, parcelas, de-para e conferência física/qualidade | Não homologado |
| PARCIAL | Estoque WMS | Scanner e consulta implementados; faltam inventário por bin, justificativa, aprovação e histórico imutável completos | Não homologado |
| PARCIAL | Etiquetas térmicas | Estrutura existente; falta prova real Argox PPLA/PPLB/ZPL/TSPL e validação de impressão | Não homologado |
| INEXISTENTE | Rota operacional própria para notificações | O sino é um painel global da shell; não foi criada rota artificial | Correto não criar |
| BLOQUEADO | Runtime autenticado do sino e da NF-e no Supabase | Gate local: `Mode: LOCAL`, `Public key configured: false`; cliente: `CRITICAL_ENV_ERROR: configure VITE_SUPABASE_URL e uma chave pública Supabase no ambiente.` | Validação real pendente |
| BLOQUEADO | Evidência visual desktop/tablet/mobile e WCAG 2.2 AA | Não foi iniciado ambiente fictício; o cliente Supabase lança `CRITICAL_ENV_ERROR` sem configuração | Pendente |
| BLOQUEADO | CI/Vercel Preview READY e publicação | A confirmação depende da consulta ao deployment do SHA final após o push | Pendente |

## Verificações executadas

| Verificação | Resultado |
|---|---|
| Suíte Node com loader TypeScript | 63 testes, 63 passaram, 0 falharam |
| Testes específicos do sino | 22 passaram |
| TypeScript `--noEmit` | Passou sem diagnósticos |
| ESLint completo | 0 erros; 77 avisos, incluindo o import `FichasProcesso` exigido pelo gate de alcançabilidade |
| Build Vite | Passou; 3.460 módulos transformados |
| `verify:build` | Passou; `dist/index.html` e 315 assets |
| `verify:lazy-imports` | Passou; 329 arquivos, 0 falhas |
| `verify:routes` | Passou; 335 rotas e 193 imports lazy |
| `verify:official-screens-lock` | Passou após atualizar somente hashes autorizados |
| `verify:approved-ui-lock` / `verify:approved-ui-contract` | Passaram |
| `verify:global-horizontal-shell` / `verify:contextual-help` | Passaram |
| `verify:auth-master-contract` / `verify:reset-contract` | Passaram |
| `verify:supabase-guard` / `verify:erp-usuarios-columns` | Passaram |
| `verify:deploy-integrity` / `verify:release-lineage` | Passaram |
| `verify:lockfile` / `verify:vercel-config` / `verify:ci-policy` | Passaram |
| `verify:public-naming` / `verify:carousel-artes` / `verify:logo-assets` | Passaram |
| `verify:migrations-sql` | Passou; 327 arquivos |
| `verify:nfe-contract` / `verify:quality-tablet-contract` | Passaram |
| Auditorias global, brutal, interações e UI | Passaram sem bloqueadores; auditoria UI gera relatório de deriva |
| `verify:supabase-env` | Passou somente como contrato estrutural em modo LOCAL; não comprova conexão |

## Conclusão desta rodada

A implementação local e os verificadores estáticos estão concluídos. A entrega não está homologada nem publicada: faltam conexão Supabase real, sessão autenticada, teste de RLS/Realtime/gravação, evidência visual responsiva, CI e Vercel Preview READY no SHA final.

