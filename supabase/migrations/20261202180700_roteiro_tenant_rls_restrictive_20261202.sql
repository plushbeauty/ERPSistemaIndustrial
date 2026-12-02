begin;

alter table public.erp_pcp_roteiro_operacoes enable row level security;

-- A política tenant-only anterior era PERMISSIVE e se somava por OR às políticas
-- erp_rbac_*. Substituímos por uma fronteira RESTRICTIVE para exigir empresa
-- autenticada (ou identidade Master) além da permissão RBAC de cada operação.
drop policy if exists tenant_isolation_roteiro_operacoes
  on public.erp_pcp_roteiro_operacoes;

create policy tenant_isolation_roteiro_operacoes
on public.erp_pcp_roteiro_operacoes
as restrictive
for all
to authenticated
using (
  (select public.erp_is_master())
  or empresa_id = (select public.erp_current_empresa_id())
)
with check (
  (select public.erp_is_master())
  or empresa_id = (select public.erp_current_empresa_id())
);

commit;
