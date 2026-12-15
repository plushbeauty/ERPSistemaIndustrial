# Auditoria inicial — organização do módulo Vendas

**Data:** 2026-12-13  
**Repositório:** `plushbeauty/ERPSistemaIndustrial`  
**Base auditada:** `main` — `ba29da1f405e2721db3208dd9839f1bf28228c4d`  
**Branch de trabalho:** `feat/organizar-pages-vendas-20261213`  
**Escopo:** primeira tela de Vendas, sem alteração visual ou de regras de negócio.

## 1. Inventário confirmado

- `src/pages` contém 143 arquivos TSX diretamente na raiz em `main`.
- `src/modules/vendas` continha somente o README.
- `docs/archive/pending-pages` possui diretórios Financeiro, Fiscal, configurações, Engenharia, Estoque, Manutenção e PCP; não possui pasta ou arquivo de Vendas.
- `ComercialPedidosFaturamento` está em `src/pages/comercial/pedidos-faturamento` e é uma funcionalidade separada.
- `VendasLayout.tsx` é compartilhado e não pode ser removido enquanto houver consumidores.

## 2. Tela escolhida: VendasCentral

**Rota:** `/pageprincipal/vendas/status`  
**Origem:** `src/pages/VendasCentral.tsx`  
**Destino:** `src/modules/vendas/VendasCentral.tsx`

### Código e dados
- Obtém empresa ativa por `erp_current_empresa_id()`.
- Consulta `erp_pedidos_venda` com `empresa_id` e paginação por `fetchAllPages`.
- Consulta ordens de produção, inspeções, expedições e liberações fiscais com o mesmo escopo empresarial.
- É uma tela de acompanhamento/status, sem CRUD; não adicionar ações artificiais.
- Abre o detalhe pela rota existente.

### Visual e interação
- Preserva o `VendasLayout` compartilhado.
- Mantém cards de filtro por status, legenda, pesquisa, contador, tabela com etapas industriais e paginação.
- Nenhuma alteração de cores, dimensões, tipografia, conteúdo ou comportamento.

### Comparação
- `ComercialPedidosFaturamento` tem formulário de novo pedido, validação RBAC e gravação por `erp_finalizar_pedido_venda`; não é duplicata do painel.
- `DashboardComercial` é o dashboard de faturamento; `VendasPedidoStatus` é o detalhe de um pedido.
- Nenhuma versão arquivada de Vendas foi encontrada em `docs/archive/pending-pages`.

## 3. Segurança
- Rota lazy atualizada para o módulo canônico.
- Manifesto oficial atualizado com caminho e hash real do blob; aprovação visual original preservada.
- Arquivo antigo removido na mesma alteração Git que cria o destino.
- Nenhum verificador foi desativado ou enfraquecido.
- As demais telas e o layout compartilhado permanecem intocados.

## 4. Pendências
- Validar type-check, lint, auditorias, imports lazy, rotas, build, CI e Vercel Preview.
- Testar visualmente a rota no Preview autenticado.
- Continuar Vendas tela por tela. Não marcar UI-010 nem o módulo como concluídos até fechar toda a fila.
