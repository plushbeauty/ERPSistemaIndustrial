begin;

alter table public.erp_mrp_runs enable row level security;
alter table public.erp_mrp_necessidades enable row level security;

-- Remove the legacy PERMISSIVE tenant-only policies: PERMISSIVE policies are OR'ed
-- with RBAC policies and would otherwise let same-tenant users bypass production permissions.
drop policy if exists tenant_isolation_mrp_runs on public.erp_mrp_runs;
drop policy if exists tenant_isolation_mrp_necessidades on public.erp_mrp_necessidades;

-- Tenant boundary is mandatory in addition to the existing erp_rbac_* permission policies.
create policy tenant_isolation_mrp_runs
on public.erp_mrp_runs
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

create policy tenant_isolation_mrp_necessidades
on public.erp_mrp_necessidades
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

revoke all on table public.erp_mrp_runs, public.erp_mrp_necessidades from public, anon;
grant select, insert, update, delete on table public.erp_mrp_runs, public.erp_mrp_necessidades to authenticated;

commit;
