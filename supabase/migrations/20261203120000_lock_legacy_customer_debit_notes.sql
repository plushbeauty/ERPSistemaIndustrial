-- @AUTOR: FernandoSchu
-- @DATA: 2026-12-03
-- @REVISAO: REV-SEGURANCA-DN-LEGADA-20261203-01
-- A tela antiga usava colunas inexistentes e a tabela nao possui empresa_id.
-- O fluxo canonico e public.erp_notas_debito_financeiras, com isolamento por empresa.
-- A tabela legada esta vazia no banco ativo e nao possui consumidores RPC conhecidos.
-- Nenhum dado e removido; apenas o acesso direto pela API e bloqueado.

begin;

alter table public.erp_notas_debito_clientes enable row level security;

drop policy if exists "Permitir leitura para usuários autenticados"
  on public.erp_notas_debito_clientes;

revoke all privileges on table public.erp_notas_debito_clientes
  from anon, authenticated;

comment on table public.erp_notas_debito_clientes is
  'LEGACY BLOQUEADA: substituida por public.erp_notas_debito_financeiras. Sem empresa_id e sem contrato tenant-safe; acesso anon/authenticated revogado em 2026-12-03.';

commit;
