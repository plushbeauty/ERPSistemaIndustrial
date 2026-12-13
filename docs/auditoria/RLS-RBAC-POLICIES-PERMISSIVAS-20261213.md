# Auditoria Supabase — policies permissivas e RBAC

**Data:** 2026-12-13  
**Projeto Supabase:** `zsklkydlawgvwgnvxwwx`  
**Modo da consulta:** somente-leitura; nenhum dado, policy, tabela, RPC ou migration foi alterado.

## 1. Resultado da introspecção

A consulta ao catálogo `pg_policies` encontrou:
- **139 policies permissivas** em **117 tabelas** cujas expressões de `USING`/`WITH CHECK` não chamam a função canônica `erp_has_permission`.
- **100 tabelas** não apresentam nenhuma policy que chame `erp_has_permission`; isso não prova sozinho ausência total de RBAC, pois podem existir helpers legados ou validação em RPCs, mas exige revisão.
- **17 tabelas** apresentam ao mesmo tempo policies sem a função canônica e policies específicas que a chamam.
- Dentre essas, **15 tabelas** têm uma policy `PERMISSIVE FOR ALL` com escopo apenas de empresa, ao lado de policies específicas de RBAC. Em PostgreSQL, policies permissivas combinam-se por OR; portanto, a policy ampla pode autorizar uma operação mesmo quando a policy RBAC específica não autorizaria.

## 2. Exemplos confirmados de sobreposição

| Tabela | Policy permissiva ampla | Policies específicas observadas | Risco |
|---|---|---|---|
| `erp_financeiro_custo_padrao` | `erp_financeiro_custo_padrao_isolamento` — `ALL`, apenas `empresa_id = erp_current_empresa_id()` | `erp_rbac_select/insert/update/delete` | Usuário da empresa pode passar pela policy ampla sem satisfazer `finance.read/create/update/approve` |
| `erp_maquinas` | `erp_maquinas_isolamento` e `tenant_isolation_erp_maquinas` — `ALL`, apenas empresa | policies de produção/manutenção | Policy ampla pode contornar restrições por ação |
| `erp_mrp_necessidades` | `erp_mrp_necessidades_isolamento` — `ALL`, apenas empresa | `erp_rbac_select/insert/update/delete` | Policy ampla pode contornar RBAC de produção |
| `erp_almoxarifados` | `p_erp_almoxarifados_all` — `ALL`, usuário/empresa | `erp_rbac_select/insert/update/delete` | Policy ampla pode contornar RBAC de estoque |
| `erp_contas_bancarias` | `p_erp_contas_bancarias_all` — `ALL`, usuário/empresa | `erp_rbac_select/insert/update/delete` | Policy ampla pode contornar RBAC financeiro |
| `erp_estoque_movimentos` | `p_erp_estoque_movimentos_all` — `ALL`, usuário/empresa | `erp_rbac_select/insert/update/delete` | Policy ampla pode contornar RBAC de estoque |
| `erp_ordens_producao` | `tenant_isolation_erp_ordens_producao` — `ALL`, apenas empresa | policies de produção para SELECT/INSERT/UPDATE | A policy ampla também permite operações sem a policy específica |

Outras tabelas no grupo de sobreposição: `erp_centros_custos`, `erp_custos_fixos`, `erp_custos_produtos`, `erp_manutencao_ordens`, `erp_pcp_programacoes` e `erp_postos_trabalho`. As tabelas de templates de inspeção da Qualidade possuem policies administrativas específicas adicionais e precisam de leitura individual, sem extrapolar o diagnóstico.

## 3. Função canônica observada

A função `public.erp_has_permission(p_code text)` é `SECURITY DEFINER`, verifica `auth.uid()`, usuário ERP ativo/não excluído, role, permissões ativas e o código de permissão. A sobrecarga `erp_has_permission(p_modulo, p_acao)` compõe o código `modulo.acao`.

O problema não é a função em si; é a coexistência de policies permissivas amplas que não exigem essa função. Como as policies consultadas são `PERMISSIVE`, uma policy ampla pode abrir a operação mesmo quando a policy específica nega acesso.

## 4. Escopo SGQ verificado separadamente

As quatro tabelas usadas pela Lista Mestra e Editor IT foram verificadas em consulta anterior:
- `erp_documentos_qualidade`: RLS e FORCE RLS ativos; policies com empresa e permissões de Qualidade.
- `erp_documentos_qualidade_anexos`: RLS ativo; policies com empresa e permissões de Qualidade.
- `erp_qualidade_documentos_editor` e `erp_qualidade_documentos_revisoes`: RLS ativo; leitura por empresa; gravação/aprovação pelas RPCs controladas.
- `erp_salvar_revisao_documento` e `erp_ativar_revisao_documento`: wrappers para implementações privadas com validações de sessão/empresa/perfil.
- Bucket `erp-qualidade-anexos`: privado.

Não foram encontradas essas quatro tabelas SGQ na amostra de policies amplas sem RBAC descrita acima.

## 5. Remediação segura — não executar em lote

Não remover policies em massa. A correção precisa ser por tabela:
1. Mapear todas as páginas, RPCs, integrações e operações reais da tabela.
2. Definir permissões por ação (SELECT/INSERT/UPDATE/DELETE) e papéis autorizados, incluindo Master estrito.
3. Confirmar se há helpers legados, policies restritivas, views ou RPCs `SECURITY DEFINER` que componham o contrato.
4. Criar policies de ação que preservem o escopo de empresa e o RBAC. Quando necessário, usar policy `AS RESTRICTIVE` para garantir o AND entre limite de empresa e autorização, sem quebrar operações legítimas.
5. Testar usuários sem permissão, somente leitura, criador, editor, aprovador e Master.
6. Aplicar migration transacional, validar com testes de regressão, `verify:production` e Preview READY.

**Prioridade inicial recomendada:** as 15 tabelas com policy `ALL` ampla e policies RBAC paralelas. A tabela `erp_financeiro_custo_padrao` é um caso claro para a primeira migration controlada.

## 6. Integridade da consulta

- Consultas somente de catálogo e metadados PostgreSQL; nenhuma linha operacional foi lida.
- Nenhuma policy foi alterada, desabilitada ou removida.
- Nenhum dado foi gravado.
- Não foi usado `service_role` no navegador.
- O achado é um risco de autorização no banco que exige remediação controlada; não declarar a segurança RBAC integralmente concluída até fechar a auditoria por tabela.


## 7. Drift confirmado em Custo Padrão

A tabela `erp_financeiro_custo_padrao` existe no banco remoto, com RLS ativo e cinco policies permissivas:
- `erp_financeiro_custo_padrao_isolamento` — `ALL`, `USING` e `WITH CHECK` somente `empresa_id = erp_current_empresa_id()`;
- `erp_rbac_select`, `erp_rbac_insert`, `erp_rbac_update` e `erp_rbac_delete` — verificam `finance.read/create/update/approve` e Master.

Como a policy de isolamento é permissiva e `FOR ALL`, ela pode autorizar SELECT/INSERT/UPDATE/DELETE só pelo tenant, sem exigir as permissões específicas.

Também foi verificado que a migration version `20261110180000` não consta no ledger remoto `supabase_migrations.schema_migrations`, embora o arquivo `supabase/migrations/20261110180000_erp_financeiro_custo_padrao.sql` exista no repositório. Esse arquivo cria uma policy de nome diferente (`erp_financeiro_custo_padrao_tenant`), enquanto o banco remoto apresenta `erp_financeiro_custo_padrao_isolamento`. Isso confirma divergência entre o histórico versionado e o estado remoto.

**Não aplicar a migration existente às cegas:** a tabela já existe, a policy remota tem outro nome e a versão não consta no ledger. Primeiro reconciliar a migration, o estado remoto e os fluxos da tela; depois criar uma migration corretiva idempotente e testar usuários sem permissões e com cada ação.
