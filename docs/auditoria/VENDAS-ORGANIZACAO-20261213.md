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


## 5. Segunda tela auditada: VendasClientes

**Rota principal:** `/pageprincipal/vendas/clientes`  
**Alias preservado:** `/pageprincipal/cadastros/clientes`  
**Origem:** `src/pages/VendasClientes.tsx`  
**Destino:** `src/modules/vendas/VendasClientes.tsx`  
**Revisão:** `REV-VENDAS-CLIENTES-PAGINACAO-20261213-01`

### Comparação funcional
- Cadastro com dados fiscais, contato, endereço, condição comercial/tabela de preço, De/Para de produto e transportadoras é uma tela de cadastro mestre; não deve ser confundida com CRM de leads/oportunidades nem com pedidos.
- Foram mantidas as seis abas e as integrações públicas de consulta CNPJ/CEP; elas apenas preenchem sugestões e exigem conferência humana.
- A listagem agora filtra por texto e status e apresenta paginação de 25 registros.
- As seis fontes consultadas (clientes, produtos, De/Para, tabelas de preço, transportadoras e vínculos) usam `fetchAllPages`, com escopo da empresa ativa e ordenação estável, eliminando a dependência de uma única página REST.

### Segurança e banco
- `erp_current_empresa_id()` é obtido antes das consultas; todas as leituras e gravações mantêm `empresa_id`.
- A migration `20260916174000_harden_erp_operational_rbac_permissions.sql` define RLS de clientes com permissões separadas de visualizar, criar, editar e excluir.
- A migration `20261002160000_vendas_transportadoras_pedido_padrao.sql` define RLS de transportadoras e vínculos com permissões `sales.read`, `sales.create`, `sales.update` e `sales.cancel`.
- A migration `20260927083000_vendas_order_reservation_flow.sql` registra policies de De/Para com isolamento por empresa. Não foi identificada nessa migration uma permissão granular por ação para De/Para; revalidar todas as migrations e o banco remoto antes de considerar esse controle suficiente.
- A exclusão de cliente permanece uma operação física protegida por RLS. Antes de recomendar uso operacional, verificar FKs/histórico no banco remoto; não transformar em exclusão lógica sem confirmar permissão e contrato.

### Lacunas encontradas e não mascaradas
1. O cadastro de transportadora e a criação do vínculo são duas gravações separadas; se a segunda falhar, pode permanecer transportadora sem vínculo. Exige RPC transacional antes de ser considerado fluxo atômico.
2. As permissões de ação não são pré-consultadas para ocultar/desabilitar botões; o banco/RLS é a barreira efetiva. Melhorar feedback de permissão sem duplicar a regra de autorização no cliente.
3. Conferir no banco remoto as FKs que impedem exclusão de cliente já utilizado em pedido, nota, RNC ou outra transação.
4. Validar limites de caracteres de todos os campos com o schema ativo; esta migração não alterou colunas.
5. Inspecionar a rota no Preview autenticado para validar cabeçalho, responsividade e as seis abas.

### Alterações realizadas
- Migração estrutural para `src/modules/vendas/VendasClientes.tsx`.
- Rotas e aliases preservados em `src/AppEntryV2.tsx`.
- Manifesto oficial atualizado com SHA Git real do arquivo movido.
- Controles de formulário e pesquisa alinhados ao alvo de 34px; adicionados filtro de status e paginação.
- Nenhuma migration, policy, RPC ou tabela foi alterada.
