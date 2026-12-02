# Telas legadas não integradas

Arquivos preservados fora de `src/pages/` durante a consolidação do PCP/MES em 2026-12-02.

Essas telas não tinham rota nem alcançabilidade no grafo oficial do aplicativo. Permanecem arquivadas para consulta e eventual migração consciente; não fazem parte do bundle, do menu, das rotas nem do manifesto de telas ativas.

- `Financeiro/`: protótipos e duplicatas de central financeira, centros de custo, conciliação, custo padrão, DRE, fluxo de caixa, plano de contas, retificação e títulos.
- `Fiscal/`: protótipos e duplicatas de ano fiscal, auditoria, carteira NF-e, central fiscal, classificação, emissão, estorno, pendências, previsão de caixa, razão, regras tributárias e validação de compras.
- `Configuracoes/`: cópia não roteada de administração de acesso/empresa.
- `Estoque/`: cópia não roteada de movimentações e saldo de almoxarifado.

A restauração de qualquer item exige auditoria de contrato Supabase, sessão/RBAC, isolamento por empresa, rota e inclusão explícita no manifesto oficial.
