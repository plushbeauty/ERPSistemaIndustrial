# Gap analysis — Vendas / Comercial

**SYSNQRA branch:** `feat/padrao-visual-e-completude-erp`  
**Revisão:** `REV-COMERCIAL-PEDIDOS-FATURAMENTO-20261209-02`  
**Tabela oficial verificada nas migrations:** `erp_pedidos_venda` + `erp_pedidos_venda_itens`  
**Projeto Supabase informado:** `zsklkydlawgvwgnvxwwx`  
**Escopo:** leitura das migrations e implementação no código; sem consulta ou gravação no banco ativo nesta etapa.

## Confronto campo a campo

| Área | Antes no SYSNQRA | Referência de mercado | Agora no SYSNQRA | Pendência real |
|---|---|---|---|---|
| Identificação | Número digitado pelo usuário | Odoo/ERPNext atribuem referência ao pedido confirmado e mantêm referência do pedido do cliente | Número é gerado pelo backend; o formulário aceita a referência de pedido do cliente | Validar o formato de numeração no banco ativo |
| Cliente | Texto livre | Odoo e ERPNext usam cadastro de cliente, endereços e condições associadas ao cadastro | Procura cliente cadastrado na empresa ativa e envia `cliente_id` à RPC | Confirmar os campos de nome no schema ativo; consulta usa nomes existentes via seleção do registro |
| Itens | Um código de produto digitado | ERPNext/Odoo listam itens por linha, quantidade, preço, unidade, impostos e entrega | Código é resolvido contra produto da empresa; grava item via `erp_finalizar_pedido_venda` em `erp_pedidos_venda_itens` | A tela ainda precisa de edição de múltiplas linhas; não criar colunas sem confirmar o schema |
| Entrega | Uma data opcional | Os dois benchmarks dão visibilidade à entrega prometida; ERPNext também trata datas por linha | Data prometida é enviada para a RPC e mostrada na carteira e impressão | Confirmar necessidade de cronograma de entregas por item |
| Condições comerciais | Ausentes | Termos de pagamento, preço, taxas e custos de entrega são parte do pedido Odoo/ERPNext | Condição de pagamento, modalidade, transportadora, frete e observações são gravados pelos parâmetros da RPC existente | Lista de preço, endereços de cobrança/entrega e condições estruturadas dependem de validar as relações ativas |
| Total | Unitário × quantidade local | Totais consolidam linhas, descontos, tributos e frete | Total exibido é lido de `erp_pedidos_venda.total`; frete é lido de `valor_frete` | Revisar o detalhamento fiscal e descontos por linha na tela |
| Etapas | Painel PCP/faturamento chamava RPCs não encontradas nas migrations consultadas | Odoo/ERPNext preservam estados e relações entre pedido, entrega, faturamento e pagamento | As ações agora abrem as rotas oficiais PCP e Fiscal com o identificador do pedido; a tela não grava em RPC legada | Confirmar as RPCs transacionais de geração de OP e faturamento no banco ativo antes de reativar ações de escrita |
| Impressão | Impressão A4 já existente, com um item | ERPNext/Odoo imprimem pedido com itens, totais, termos e dados de entrega | Mantido o layout A4 compacto, cabeçalho SYSNQRA/Plastibor, total e assinaturas | Ampliar a impressão quando a tela suportar múltiplas linhas, endereço, condição e detalhamento fiscal |
| Arquitetura | Consulta a `erp_comercial_pedidos` e RPCs `erp_com_*` | Carbon é uma referência de ERP de código aberto modular; não foi usada para inferir nomes ou colunas do banco SYSNQRA | Consulta usa `erp_pedidos_venda`, itens, clientes e produtos filtrados por `empresa_id`; criação usa a RPC versionada | Confirmar no Supabase ativo que migrations esperadas estão aplicadas e gerar tipos após a confirmação |

## Alterações gravadas

- Removida a dependência da tabela legada `erp_comercial_pedidos`.
- Leitura da carteira com `erp_pedidos_venda`, itens e cadastro de cliente/produto, cada consulta limitada a `empresa_id`.
- Criação por `erp_finalizar_pedido_venda`, cuja assinatura em `20261001103000_vendas_pedido_completo_campos_v3.sql` inclui cliente, itens, datas, pedido do cliente, observações, condição, modalidade de frete, transportadora, frete e despesas.
- Adicionados campos compactos (`h-[30px]`) para condição, modalidade, transportadora, frete e observações; os dados são enviados a parâmetros existentes da RPC.
- Removidas chamadas `erp_com_gerar_op_pedido` e `erp_com_faturar_pedido_integrado`, que não aparecem nas migrations pesquisadas. Os botões levam às telas oficiais de PCP e emissão fiscal sem inventar gravações.
- Mantido o layout A4 atual. As assinaturas/totais são impressos; há um item visível por pedido nesta versão.

## Fontes de comparação

- [Odoo — Sales quotations](https://www.odoo.com/documentation/19.0/applications/sales/sales/sales_quotations.html): cliente, produtos, preço, custos de entrega, impostos, termos e ciclo de pedido a faturamento.
- [ERPNext — Sales Order](https://docs.frappe.io/erpnext/sales-order): cliente, itens por linha, datas, entrega, termos, impostos, frete, reserva e integração à produção/faturamento.
- [ERPNext — Payment Terms](https://docs.frappe.io/erpnext/payment-terms): cronogramas de pagamento e parcelas.
- [Carbon ERP — repositório](https://github.com/barbinbrad/carbon): referência de arquitetura open-source; sem copiar código ou inferir o schema local.
- [Migrations versionadas do SYSNQRA](https://github.com/plushbeauty/ERPSistemaIndustrial/tree/feat/padrao-visual-e-completude-erp/supabase/migrations): contrato de banco usado para esta mudança.

## Próximas verificações no banco

1. Conferir tabelas, FKs e colunas reais de `erp_pedidos_venda`, `erp_pedidos_venda_itens`, `erp_clientes`, `erp_produtos` no projeto informado.
2. Conferir migrations aplicadas versus migrations versionadas e assinatura/permissão da RPC.
3. Verificar policies de SELECT/INSERT e isolamento por `empresa_id`.
4. Testar criação/listagem em ambiente seguro com registros autorizados.
5. Confirmar o contrato de PCP e emissão fiscal; só então habilitar gravações de status/OP/NF nesta tela.
6. Completar múltiplos itens, endereços, lista de preços, tributos e impressão A4 com todos os itens depois de mapear colunas reais.
