---
AUTOR: Engenharia SYSNQRA
DATA_REVISAO: 2026-12-06
REVISAO: PLAN-CENTRAL-ENGENHARIA-LOOP-20261206-01
STATUS: EM EXECUCAO
BASE: PR #361 / d5e567de74e92f1f0ad58f37d92b1f91afff1f71
BRANCH: feat/central-engenharia-loop-pr361-20261206
---

# Plano de execução — Central de Engenharia e correção global

## Contratos globais
- Página operacional: `src/pages/CentralEvolucao.tsx`.
- Rota: `/pageprincipal/administracao/central-evolucao`.
- Menu: `Central de Evolução` no shell horizontal, mínimo nível 8.
- Persistência: `erp_central_evolucao_item`, `erp_central_evolucao_evento`.
- RPCs existentes: `erp_central_evolucao_resumo`, `erp_central_evolucao_mudar_situacao`.
- Migration original: `20261106150000_erp_central_evolucao_v1.sql`.
- Nova migration: `20261206225052_erp_central_engenharia_loop_v1.sql`.
- RLS existente: itens globais com `empresa_id IS NULL` visíveis/editáveis somente pelo Master; não relaxar policy.
- Manifesto/locks oficiais: consultar `scripts/telas-oficiais-manifest.json` e verificadores existentes; não recalcular nem remover entradas.

## Fase 1 — Instrumentar o ciclo no sistema
1. Confirmar a página, rota, menu, guards e RPCs existentes.
2. Acrescentar backlog idempotente da auditoria global por migration.
3. Confirmar SQL estático, unicidade dos códigos, idempotência e compatibilidade com o schema original.
4. Aplicar a migration no Supabase correto e confirmar itens carregados na Central. Se não houver acesso autorizado, manter como bloqueio externo.
5. Atualizar o Registro Mestre com migration, branch, SHA e evidências reais.

## Fase 2 — Auditoria de código e limpeza segura
1. Revisar os 263 arquivos alterados na PR #361 e todos os commits exclusivos.
2. Revisar os 144 arquivos removidos: imports, rotas, assets, scripts, documentação, histórico e dependências.
3. Corrigir somente problemas reproduzidos e causas raiz.
4. Excluir somente arquivos comprovadamente órfãos e fora dos locks/manifests; manter documentação útil ou migrar seu conteúdo para o Registro Mestre.
5. Comparar a PR com a base de integração e registrar divergências.

## Fase 3 — Requisitos visuais e navegação
1. Home: arte aprovada, card azul, sem carrossel não autorizado.
2. Hotspots: todos os setores abrem o detalhe flutuante correto, teclado/foco e mobile.
3. Login: modal central, acesso direto, returnTo, Supabase Auth, sessão e logout.
4. Shell: barra inferior Windows 11 consistente em todas as rotas autenticadas.
5. Menus, rotas, lazy imports, guards, páginas órfãs e redirects.

## Fase 4 — Módulos e dados reais
1. RBAC, Master canônico, tenant isolation e RLS.
2. PCP, MRP, OP, capacidade, Gantt, sequenciamento e programação.
3. MES, terminal de máquina, boas/refugo/parada, crachá e troca de operador.
4. Estoque/Almoxarifado, inventário, movimentação, lote e saldo negativo.
5. Financeiro: equivalência dos wrappers, contas a pagar/receber, caixa, conciliação e estornos.
6. Fiscal: IBS/CBS, NF-e, permissões, migrations e cálculos.
7. Tablets por setor: catálogos, rotas, permissões e uso touch.

## Fase 5 — Testes e homologação
1. Repor matriz de testes e adicionar testes de regressão/E2E para fluxos críticos.
2. Rodar `npm ci --legacy-peer-deps --no-audit --no-fund`.
3. Rodar `npm run type-check`, `npm run lint:check`, `npm run verify:release`, `npm run build`, `npm run verify:build`, `npm run verify-routes`, `npm run verify:lazy-imports` e locks oficiais.
4. Corrigir falhas e repetir até os gates passarem.
5. Confirmar GitHub Actions no SHA exato.
6. Confirmar Vercel Preview READY e testar o Preview real, com sessão autenticada autorizada.
7. Não fazer merge nem publicar em produção sem autorização e sem cumprimento dos gates.

## Regra do loop
Para cada item:
- reproduzir e registrar evidência;
- marcar em andamento;
- corrigir causa raiz com teste RED → GREEN;
- executar verificações relacionadas;
- revisar diff e regressões;
- marcar concluído somente com evidência persistente;
- se falhar, voltar para correção;
- se depender de acesso externo, marcar bloqueado com motivo objetivo.

## Estado inicial
A página/rota/menu já existem na base da PR #361. A migration nova foi versionada na branch. A aplicação remota da migration, execução de testes e Preview ainda NÃO estão confirmados nesta etapa.
