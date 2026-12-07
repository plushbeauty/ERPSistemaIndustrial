# Matriz de testes e homologação — SYSNQRA ERP Industrial

**Revisão:** TEST-MATRIX-SYSNQRA-20261206-01  
**Data:** 2026-12-06  
**Base de execução:** PR #362 · SHA `8cb8019edf709febc43b58311a6492db4956d5c7`  
**Regra:** CI verde e Preview READY não substituem homologação funcional autenticada. Não marcar cenários manuais como aprovados sem evidência.

## Gates automatizados

| Verificação | Comando / evidência | Estado no SHA 8cb8019 |
|---|---|---|
| Instalação determinística | `npm ci --legacy-peer-deps --no-audit --no-fund` | PASS — GitHub Actions |
| TypeScript | `npm run type-check` | PASS — GitHub Actions |
| ESLint | `npm run lint:check` | PASS — GitHub Actions |
| Auditoria global/brutal/interações | `npm run audit:all` | PASS — GitHub Actions |
| Imports dinâmicos | `npm run verify:lazy-imports` | PASS — GitHub Actions |
| Contrato SQL/migrations | `npm run verify:migrations-sql` | PASS — GitHub Actions |
| Rotas | `npm run verify-routes` | PASS — GitHub Actions |
| Locks oficiais | `npm run verify:official-screens-lock` | PASS — manifesto preservado |
| Approved UI locks/contracts | `verify:approved-ui-lock` e `verify:approved-ui-contract` | PASS — GitHub Actions |
| Build | `npm run build` | PASS — GitHub Actions e Vercel |
| Vercel Preview | Deployment `dpl_ECQavYcvXuk5jjuRQYFBPtGS5toG` | READY |
| Central route HTTP | `GET /pageprincipal/administracao/central-evolucao` | HTTP 200 |
| Runtime errors/fatal | Logs do deployment Preview | Nenhum registro encontrado |
| RPC exige evidência | DO block SQL com nota vazia; esperado SQLSTATE 22023 | PASS — Supabase |

## Cobertura de testes existente

- `src/tests/financeiroTitulos.test.mjs`: testes Node nativos de datas, parcelamento e filtro de vencimentos.
- `src/tests/qualidade_fluxo.test.ts`: integração Supabase RNC → 8D e metrologia; depende de variáveis de ambiente e usuário de teste.
- `src/tests/rls_security.test.ts`: isolamento Empresa A/B; depende de usuários e registros de teste.
- **Gap:** `package.json` não define script `test` e não há runner de testes configurado para esses arquivos no pipeline atual. Não declarar esses testes como executados pelo CI.
- A PR #361 removeu `docs/engineering/TEST_MATRIX.md`; esta matriz substitui o documento perdido e deve ser atualizada em cada ciclo.

## Homologação funcional pendente

| Área | Cenários mínimos | Estado |
|---|---|---|
| Home | arte aprovada, card azul, sem carrossel não autorizado, todos hotspots e janelas flutuantes | PENDENTE |
| Login/Auth | modal central, sessão, returnTo, erro, logout e sessão expirada | PENDENTE |
| Shell | barra inferior, Ajuda, notificações, usuário e responsividade | PENDENTE |
| RBAC/RLS | Master, perfis permitidos/negados e Empresa A/B | PENDENTE |
| PCP/MRP/OP | cálculo, reservas, requisições, lote econômico, capacidade e sequenciamento | PENDENTE |
| MES/Terminal | boas, refugo, parada, operador/crachá e troca de operador | PENDENTE |
| Estoque | entradas, saídas, transferência, inventário, lotes e saldo negativo | PENDENTE |
| Financeiro | contas a pagar/receber, conciliação, estorno e trilha de auditoria | PENDENTE |
| Fiscal | IBS/CBS, permissões, migrations e fluxos fiscais existentes | PENDENTE |
| Tablets | catálogos por setor, rotas, permissão e operação touch | PENDENTE |

## Regra de aprovação

1. Reproduzir o cenário no Preview do SHA em análise.
2. Registrar evidência objetiva (rota, usuário/perfil de teste, resultado e commit/deployment).
3. Corrigir a causa raiz sem alterar telas protegidas sem autorização.
4. Reexecutar os gates relacionados.
5. Só então marcar o item correspondente como concluído na Central de Evolução.

**Não aplicável** e **bloqueado** devem ser estados explícitos com justificativa; nunca converter falta de acesso ou ausência de teste em aprovação.
