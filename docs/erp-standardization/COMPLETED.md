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

## RLS-RBAC-2026-12-13 — auditoria de policies permissivas (remediação pendente)

- Consulta somente-leitura ao Supabase identificou 139 policies permissivas em 117 tabelas sem chamada à função canônica `erp_has_permission`.
- 100 tabelas não têm policy que chame essa função; 17 tabelas têm policies RBAC específicas coexistindo com policies amplas permissivas.
- PostgreSQL combina policies permissivas por OR; as policies amplas podem contornar verificações de ação.
- Nenhuma policy foi alterada. Remediação será por tabela, com mapa de operações, testes por papel e migration aprovada.
- Relatório: `docs/auditoria/RLS-RBAC-POLICIES-PERMISSIVAS-20261213.md`.

## DRIFT-SGQ-FINANCEIRO-2026-12-13 — Custo Padrão

- Em `erp_financeiro_custo_padrao`, policy `erp_financeiro_custo_padrao_isolamento` é PERMISSIVE FOR ALL e exige somente empresa ativa, coexistindo com policies RBAC `finance.*`; a policy ampla pode contornar as verificações por ação.
- A migration version `20261110180000` existe no repositório, mas não consta no ledger remoto; o nome da policy no SQL versionado difere do estado remoto. Há drift a reconciliar.
- Nenhuma policy foi alterada. Não aplicar migration existente sem reconciliar o estado remoto e testar os fluxos.
- Detalhes em `docs/auditoria/RLS-RBAC-POLICIES-PERMISSIVAS-20261213.md`.
