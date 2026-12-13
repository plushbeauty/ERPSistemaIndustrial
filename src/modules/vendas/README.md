# Vendas

## Organização canônica em andamento

- **Primeira tela migrada:** `VendasCentral.tsx` — rota `/pageprincipal/vendas/status`.
- **Origem anterior:** `src/pages/VendasCentral.tsx`.
- **Implementação atual:** `src/modules/vendas/VendasCentral.tsx`.
- **Aprovação visual original:** preservada; esta etapa altera somente localização e imports.
- **Consultas:** Supabase real, tenant obtido por `erp_current_empresa_id()`, paginação completa e filtros `empresa_id` nas consultas de pedidos, OP, inspeções, expedição e liberação fiscal.
- **Dependência compartilhada temporária:** `src/pages/VendasLayout.tsx` continua no caminho atual porque as demais telas de Vendas ainda o importam. Será movido quando todos os consumidores forem migrados.

## Auditoria de versões

- Não existe pasta de Vendas em `docs/archive/pending-pages` na árvore atual de `main`; portanto, nenhuma versão arquivada de Vendas foi encontrada para substituir esta tela.
- `src/pages/comercial/pedidos-faturamento/ComercialPedidosFaturamento.tsx` é outra funcionalidade e outra rota (`/pageprincipal/vendas/pedidos-faturamento`), com gravação via RPC e autorização RBAC; não é duplicata do painel de status.
- Não excluir nem substituir páginas restantes até comparar código, rotas, menus, permissões, dados, impressão e UI.

## Próximas telas da fila

`DashboardComercial`, `VendasClientes`, `VendasPedidoStatus`, `VendasPDV`, `VendasTablet`, `VendasAnaliseCustos`, `VendasCatalogoDigital`, `VendasCatalogoDigitalGestao`, `VendasDashboardGraficos`, `VendasMetas` e `VendasRelatorios`.

A migração só será considerada concluída após validação dos gates oficiais, rotas, CI e Preview Vercel READY.
