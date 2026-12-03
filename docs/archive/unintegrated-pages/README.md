# Telas legadas não integradas

Arquivos preservados fora de `src/pages/` durante a consolidação do PCP/MES em 2026-12-02.

Essas telas não tinham rota nem alcançabilidade no grafo oficial do aplicativo. Permanecem arquivadas para consulta e eventual migração consciente; não fazem parte do bundle, do menu, das rotas nem do manifesto de telas ativas.

- `Financeiro/`: protótipos e duplicatas de central financeira, centros de custo, conciliação, custo padrão, DRE, fluxo de caixa, plano de contas, retificação e títulos.
- `Fiscal/`: protótipos e duplicatas de ano fiscal, auditoria, carteira NF-e, central fiscal, classificação, emissão, estorno, pendências, previsão de caixa, razão, regras tributárias e validação de compras.
- `Configuracoes/`: cópia não roteada de administração de acesso/empresa.
- `Estoque/`: cópia não roteada de movimentações e saldo de almoxarifado.

A restauração de qualquer item exige auditoria de contrato Supabase, sessão/RBAC, isolamento por empresa, rota e inclusão explícita no manifesto oficial.

## Arquivos incorporados de commits recentes de `main` (2026-12-02)

Também foram preservadas fora de `src/pages/` as 12 páginas recém-adicionadas sem rota/alcançabilidade oficial:
- Financeiro: baixa de título, centros de custo, conciliação bancária, custo padrão, DRE gerencial e plano de contas.
- Comercial: pedidos e faturamento.
- Compras: pedidos e recebimento.
- Estoque: movimentação e saldo.
- PCP: controle de moagem/mistura e explosão MRP.
- Qualidade: inspeção de processo.

Nenhum desses componentes foi apagado; foram retirados do bundle ativo até que cada módulo receba rota, menu, contrato Supabase/RBAC e homologação próprios.

Os 12 protótipos mais recentes continham JSX incompleto e foram arquivados como `.tsx.txt` para preservar o conteúdo sem incluí-los no TypeScript/ESLint. Para reativá-los, primeiro corrigir sintaxe, contratos de banco, RBAC, rotas e manifesto.
