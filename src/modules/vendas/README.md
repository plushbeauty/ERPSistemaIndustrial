# Vendas

## Organização canônica em andamento

- **Tela migrada:** `VendasCentral.tsx` — rota `/pageprincipal/vendas/status`.
- **Tela migrada:** `VendasClientes.tsx` — rotas `/pageprincipal/vendas/clientes` e alias `/pageprincipal/cadastros/clientes`.
- **Origem anterior:** `src/pages/VendasCentral.tsx` e `src/pages/VendasClientes.tsx`.
- **Implementação atual:** `src/modules/vendas/VendasCentral.tsx` e `src/modules/vendas/VendasClientes.tsx`.
- **Aprovações originais:** datas/status de aprovação preservados; a mudança funcional de clientes fica registrada na revisão `REV-VENDAS-CLIENTES-PAGINACAO-20261213-01`.
- **Consultas:** Supabase real, empresa obtida por `erp_current_empresa_id()`, filtros `empresa_id` e `fetchAllPages` para evitar truncamento das listas.
- **Clientes:** filtro por status, pesquisa e paginação de 25 registros por página; os dados continuam carregados por empresa.
- **Dependência compartilhada temporária:** `src/pages/VendasLayout.tsx` continua no caminho atual porque as demais telas de Vendas ainda o importam. Será movido quando todos os consumidores forem migrados.

## Auditoria de versões

- Não existe pasta de Vendas em `docs/archive/pending-pages` na árvore auditada; nenhuma versão arquivada de Vendas foi encontrada para substituir estas telas.
- `src/pages/comercial/pedidos-faturamento/ComercialPedidosFaturamento.tsx` é outra funcionalidade e outra rota, com gravação via RPC; não é duplicata do painel de status ou do cadastro de clientes.
- `DashboardComercial` é o dashboard de faturamento; `VendasPedidoStatus` é o detalhe de um pedido.
- Não excluir nem substituir páginas restantes até comparar código, rotas, menus, permissões, dados, impressão e UI.

## Próximas telas da fila

`DashboardComercial`, `VendasPedidoStatus`, `VendasPDV`, `VendasTablet`, `VendasAnaliseCustos`, `VendasCatalogoDigital`, `VendasCatalogoDigitalGestao`, `VendasDashboardGraficos`, `VendasMetas` e `VendasRelatorios`.

A migração só será considerada concluída após validação dos gates oficiais, rotas, CI e Preview Vercel READY.
