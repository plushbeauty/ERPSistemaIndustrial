-- Restringe alterações de dados cadastrais da empresa a Master ou usuários com companies.update.
-- Política RESTRICTIVE é aplicada em conjunto com as políticas permissivas existentes.
begin;

drop policy if exists erp_empresas_update_permission_gate on public.erp_empresas;

create policy erp_empresas_update_permission_gate
on public.erp_empresas
as restrictive
for update
to authenticated
using (
  public.erp_is_master()
  or (
    id = public.erp_current_empresa_id()
    and public.erp_has_permission('companies.update')
  )
)
with check (
  public.erp_is_master()
  or (
    id = public.erp_current_empresa_id()
    and public.erp_has_permission('companies.update')
  )
);

comment on policy erp_empresas_update_permission_gate on public.erp_empresas
is 'SYSNQRA: exige companies.update para alterações de empresa; Master mantém bypass controlado por erp_is_master().';

commit;
