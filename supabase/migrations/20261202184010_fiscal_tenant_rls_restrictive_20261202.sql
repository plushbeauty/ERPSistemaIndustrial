begin;

alter table public.erp_fiscal_estornos enable row level security;
alter table public.erp_fiscal_documentos enable row level security;
alter table public.erp_classificacao_fiscal enable row level security;
alter table public.erp_anos_fiscais enable row level security;

drop policy if exists tenant_isolation_erp_fiscal_estornos on public.erp_fiscal_estornos;
create policy tenant_isolation_erp_fiscal_estornos
on public.erp_fiscal_estornos
as restrictive
for all
to authenticated
using ((select public.erp_is_master()) or empresa_id = (select public.erp_current_empresa_id()))
with check ((select public.erp_is_master()) or empresa_id = (select public.erp_current_empresa_id()));

drop policy if exists tenant_isolation_erp_fiscal_documentos on public.erp_fiscal_documentos;
create policy tenant_isolation_erp_fiscal_documentos
on public.erp_fiscal_documentos
as restrictive
for all
to authenticated
using ((select public.erp_is_master()) or empresa_id = (select public.erp_current_empresa_id()))
with check ((select public.erp_is_master()) or empresa_id = (select public.erp_current_empresa_id()));

drop policy if exists tenant_isolation_erp_classificacao_fiscal on public.erp_classificacao_fiscal;
create policy tenant_isolation_erp_classificacao_fiscal
on public.erp_classificacao_fiscal
as restrictive
for all
to authenticated
using ((select public.erp_is_master()) or empresa_id = (select public.erp_current_empresa_id()))
with check ((select public.erp_is_master()) or empresa_id = (select public.erp_current_empresa_id()));

drop policy if exists tenant_isolation_erp_anos_fiscais on public.erp_anos_fiscais;
create policy tenant_isolation_erp_anos_fiscais
on public.erp_anos_fiscais
as restrictive
for all
to authenticated
using ((select public.erp_is_master()) or empresa_id = (select public.erp_current_empresa_id()))
with check ((select public.erp_is_master()) or empresa_id = (select public.erp_current_empresa_id()));

commit;
