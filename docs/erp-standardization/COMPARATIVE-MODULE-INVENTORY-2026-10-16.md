# Inventário comparativo de módulos — SYSNQRA ERP & SGQ INDUSTRIAL

**Revisão:** REV-CMP-MODULE-INVENTORY-20261213-01  
**Status:** inventário-base preenchido; comparação funcional detalhada continua pendente de evidência.

Este arquivo estava vazio. Para evitar inventar resultados de benchmark, ele passa a consolidar as fontes de evidência já existentes e os pontos que ainda exigem validação.

## Fontes de auditoria

- `docs/auditoria/BENCHMARK-OPEN-SOURCE-2026-11-08.md` — benchmark de manufatura, fiscal, QMS e SaaS.
- `docs/auditoria/CMP-002-003-004-20261108.md` — rotas, menu, permissões, IndustrialDataWorkspace, Auth/RBAC/RLS/Master.
- `docs/auditoria/PESQUISA-REFERENCIAS-TELAS-INDUSTRIAIS-2026-11-06.md` — referências para PCP, chão de fábrica, FMEA, plano de controle e SGQ.
- `docs/auditoria/GAP-ANALYSIS-VENDAS-2026-12-09.md` — gap comercial e fluxo de pedido.
- `docs/erp-standardization/BACKLOG.md` e `LOOP.md` — pendências e sequência de execução.

## Inventário-base confirmado nas auditorias

| Área | Evidência atual | Próxima prova necessária |
|---|---|---|
| Comercial/Vendas | Carteira e pedido com RPC transacional versionada | Pedido real por empresa, reserva/OP, total e impressão A4 |
| PCP/MES | Rotas de OP, programação, apontamento, setup e chão de fábrica | Fluxo ponta a ponta com operador autenticado e máquina real |
| Engenharia | BOM e fichas técnicas versionadas | Revisão, aprovação e consumo por OP |
| Estoque/Logística | Movimentos, lotes, separação e rastreabilidade | Saldo, reserva, endereço, expedição e bloqueio de lote |
| Fiscal | Documentos fiscais e IBS/CBS | Validação de schema, autorização e eventos fiscais em ambiente adequado |
| SGQ/Qualidade | Inspeção, RPNC, auditorias, documentos controlados e liberação de lote | Revisão, evidência, aprovação, eficácia e trilha auditável |
| Financeiro/Controladoria | Títulos, conciliação, custos e DRE | Fechamento por empresa e reconciliação contábil |
| RH/Manutenção | Funcionários, turnos e ordens de manutenção | Permissões, apontamentos e evidências de execução |

## Indicadores de rota registrados na auditoria CMP-002

- 322 declarações de rota na branch auditada.
- 114 rotas únicas no menu horizontal.
- 209 rotas sem link direto no menu; não são automaticamente órfãs.
- 11 rotas alcançáveis do IndustrialDataWorkspace classificadas no CMP-003.

Esses números são fotografia da auditoria de 08/11/2026, não substituem uma nova varredura no HEAD atual.

## Pendências de execução

- [ ] Atualizar contagem de rotas e menu no HEAD atual.
- [ ] Classificar cada rota por módulo, tela pai, ação, permissão e origem de navegação.
- [ ] Provar leitura e escrita real por tenant para cada CRUD ativo.
- [ ] Comparar cada módulo com os benchmarks sem copiar funcionalidades fora do escopo industrial.
- [ ] Registrar somente diferenças comprovadas, com migration, tela e teste associados.
