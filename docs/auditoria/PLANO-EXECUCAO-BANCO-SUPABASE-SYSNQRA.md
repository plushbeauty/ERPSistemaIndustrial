# Plano de execução do banco Supabase — SYSNQRA ERP Industrial

**Projeto:** `zsklkydlawgvwgnvxwwx`  
**URL da API:** `https://zsklkydlawgvwgnvxwwx.supabase.co`  
**Branch de trabalho do ERP:** `feat/padrao-visual-e-completude-erp`  
**Estado:** inventário documental; nenhuma alteração foi aplicada ao banco.

## Regra de execução

Antes de qualquer DDL, conferir o schema ativo e a lista de migrations aplicadas no projeto. Usar somente colunas e RPCs comprovadas no schema. Todo dado operacional deve manter isolamento por `empresa_id` e as políticas RLS existentes. Criar migration versionada apenas para lacunas confirmadas; não aplicar direto no banco de produção sem revisão do SQL e verificação de impacto.

## Vendas / Comercial — prioridade imediata

- [ ] Conferir no banco ativo `erp_pedidos_venda`, `erp_pedidos_venda_itens`, `erp_clientes`, `erp_produtos`, suas FKs, políticas RLS e colunas de `empresa_id`.
- [ ] Comparar a definição ativa com as migrations `20261001103000_vendas_pedido_completo_campos_v3.sql`, `20261003150000_vendas_modulo_industrial_end_to_end_v1.sql` e `20260922042000_erp_finalizar_pedido_venda_v1.sql`.
- [ ] Validar assinatura e permissões da RPC `erp_finalizar_pedido_venda`; a migration versionada recebe cliente, itens, datas, pedido do cliente, observações, condição de pagamento, vendedor, modalidade de frete, transportadora e valores de frete/despesas.
- [x] Leitura/comercial alterada para `erp_pedidos_venda`, itens e cadastros filtrados por `empresa_id`; criação usa `erp_finalizar_pedido_venda` documentada em migration. Ver [gap analysis de Vendas](./GAP-ANALYSIS-VENDAS-2026-12-09.md).
- [ ] Executar em ambiente de desenvolvimento: listar pedidos por empresa, criar pedido de teste com cliente e produto válidos, validar reserva/OP, conferir cálculo de subtotal/desconto/frete e validar impressão A4 com os dados persistidos.
- [ ] Se faltar coluna exigida pela operação, registrar a coluna exata, tipo, default, backfill e política RLS antes de gerar uma migration com `ADD COLUMN IF NOT EXISTS`.

## Qualidade / SGQ — Editor IT e Lista Mestra

- [ ] Conferir schema e RLS das tabelas de documentos controlados, revisões e anexos citadas em `20260912160000_qms_controlled_documents_workflow_v1.sql`, `20260927240000_sgq_documentos_editor_it.sql`, `20261010172051_sgq_documentos_revisao_anexos_workflow.sql` e migrations GED posteriores.
- [ ] Confirmar no banco o ciclo de revisão/aprovação, cálculo de validade, anexos no Storage e isolamento por empresa.
- [ ] Validar persistência de I. Objetivo, II. Alcance, III. Fluxograma/anexo controlado, IV. Diretrizes passo a passo, V. Registros da Qualidade. Criar migration somente se esses campos não existirem no contrato real.
- [ ] Conferir permissões de leitura/escrita e a política do bucket de anexos antes de habilitar upload/remoção.
- [ ] Validar geração da Lista Mestra com documentos, revisão vigente, validade, setor e contagem de anexos.

## Checklist de banco por setor

- [ ] **PCP / Produção:** conferir OPs, itens, reservas, centros de trabalho, apontamentos, paradas/refugo, tempos de setup/ciclo, lotes e vínculo com pedido de venda.
- [ ] **Engenharia:** conferir BOM multinível, roteiros, revisões de ficha de processo e relações produto/operação.
- [ ] **Compras:** conferir requisições, cotações, pedidos, recebimentos, fornecedor, prazos, condições e impostos.
- [ ] **Estoque / Logística:** conferir movimentos, saldos, lotes, validade, rastreabilidade, inventário, expedição e documentos fiscais relacionados.
- [ ] **Fiscal:** conferir documentos fiscais, classificação, IBS/CBS, eventos, retenções e trilha de auditoria.
- [ ] **Financeiro / Controladoria:** conferir títulos, parcelas, baixas, conciliação, plano de contas, centro de custos, DRE e custo de OP.
- [ ] **Manutenção:** conferir OS, plano preventivo, equipamentos/moldes, paradas, peças e apontamentos.
- [ ] **RH / Diretoria:** conferir colaboradores, treinamentos, competências, indicadores executivos, Outlook e limites de acesso.

## Evidências para fechar cada item

- [ ] Schema real consultado e data da verificação registrados.
- [ ] Migration aplicada ou marcada como desnecessária, com nome/versão.
- [ ] RLS validada para empresa correta e tentativa de leitura cruzada negada.
- [ ] Consultas e gravações testadas com dados de teste autorizados; sem mocks.
- [ ] Types TypeScript gerados/atualizados se o contrato do cliente depender deles.
- [ ] CI, contrato SQL e tela integrados confirmados.

## Referências do repositório

- `supabase/migrations/` é a fonte versionada do histórico esperado.
- `docs/auditoria/BENCHMARK-OPEN-SOURCE-2026-11-08.md` registra o benchmark funcional.
- A skill Supabase recomenda RLS em schemas expostos e que grants e policies sejam avaliados em conjunto. Nenhuma migration foi aplicada nesta etapa.


## Auditoria real executada — 2026-12-13

**Projeto ativo:** `zsklkydlawgvwgnvxwwx`.

### Correções versionadas e aplicadas

- [x] Views financeiras/PCP convertidas para `security_invoker=true`.
- [x] Acesso `anon` removido das seis views; leitura `authenticated` mantida.
- [x] EXECUTE público revogado das RPCs internas `SECURITY DEFINER`; mantidas apenas três rotinas públicas protegidas por token (scanner e portal de fornecedores).
- [x] `search_path` fixado em `erp_estoque_fechar_snapshot_k200` e `fn_enviar_nfe_para_romaneio`.
- [x] Guardas de sessão, tenant e RBAC adicionadas a `erp_registrar_manutencao_molde` (`manutencao.editar`) e `erp_estoque_fechar_snapshot_k200` (`inventory.update`).
- [x] Reconsulta pós-migração confirmou zero views com alerta Security Definer, zero alertas de search_path e apenas três funções anon por token.

### Pendências que não podem ser aplicadas em bloco

- [ ] Revisar individualmente as 117 funções SECURITY DEFINER ainda acessíveis a authenticated, preservando RPCs legítimas e confirmando tenant/RBAC.
- [ ] Reconciliar as oito tabelas RLS sem políticas. As tabelas de operador e `rh.turnos` continuam fechadas; as tabelas legadas `pcp_*` usam `empresa_id bigint`, incompatível com o helper UUID atual.
- [ ] Revisar dependências antes de mover `vector` e `pg_trgm` para outro schema.
- [ ] Habilitar Leaked Password Protection em Supabase Dashboard → Authentication → Settings → Password Security.
- [ ] Reconciliar o histórico: 392 migrations remotas versus 291 arquivos locais; correspondência exata limitada a cinco versões e 86 nomes normalizados. Não executar as 205 migrations com nome divergente sem identificar squash, renomeação ou dependência.
- [ ] Do pacote legado de 91 tabelas, 66 existem e 25 ainda faltam. Mapear cada tabela ausente à tela atual, migration fonte, FK, tipo de `empresa_id`, índices, policies e grants antes de criar/aplicar.

**Regra mantida:** não aplicar o pacote de 08/11 integralmente. O schema atual já contém parte das tabelas, e o histórico remoto não coincide integralmente com os arquivos locais.
