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
