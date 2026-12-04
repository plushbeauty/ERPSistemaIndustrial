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

## Entrega parcial — Fiscal IBS/CBS NT 2026.005 (2026-12-04)
- Código preparado em branch isolada: tela FiscalIbsCbsScreen, migration aditiva, rota e item no menu Fiscal.
- Escopo de código: KPIs derivados dos registros da empresa ativa; paginação integral; filtros; lançamento/retificação; edição individual/em lote de parâmetros fiscais de produtos; parâmetros CRT/regime do emitente; exportação CSV.
- Segurança: a migration preserva as policies RLS existentes; gravações são escopadas por empresa_id e continuam submetidas às permissões do banco.
- **Status: NÃO CONCLUÍDO / NÃO HOMOLOGADO.** Build, type-check, lint, CI, teste autenticado/RLS e deployment ainda não foram executados. Esta entrada não representa aceite de produção.
