begin;
alter table public.erp_notas_debito_financeiras enable row level security;
drop policy if exists tenant_isolation_erp_notas_debito_financeiras on public.erp_notas_debito_financeiras;
create policy tenant_isolation_erp_notas_debito_financeiras
on public.erp_notas_debito_financeiras
as restrictive
for all
to authenticated
using ((select public.erp_is_master()) or empresa_id = (select public.erp_current_empresa_id()))
with check ((select public.erp_is_master()) or empresa_id = (select public.erp_current_empresa_id()));
commit;
