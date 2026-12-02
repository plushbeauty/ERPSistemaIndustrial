-- Restringe a leitura da BOM mesmo diante de políticas permissivas legadas.
drop policy if exists erp_engenharia_bom_rbac_select_guard on public.erp_engenharia_bom;
create policy erp_engenharia_bom_rbac_select_guard
on public.erp_engenharia_bom as restrictive
for select to authenticated
using (
  public.erp_is_master()
  or (
    empresa_id = (select public.erp_current_empresa_id())
    and (
      (select public.erp_has_permission('production.read'::text))
      or (select public.erp_has_permission('production.create'::text))
      or (select public.erp_has_permission('production.update'::text))
      or (select public.erp_has_permission('production.approve'::text))
    )
  )
);
drop policy if exists erp_engenharia_bom_itens_rbac_select_guard on public.erp_engenharia_bom_itens;
create policy erp_engenharia_bom_itens_rbac_select_guard
on public.erp_engenharia_bom_itens as restrictive
for select to authenticated
using (
  public.erp_is_master()
  or (
    empresa_id = (select public.erp_current_empresa_id())
    and (
      (select public.erp_has_permission('production.read'::text))
      or (select public.erp_has_permission('production.create'::text))
      or (select public.erp_has_permission('production.update'::text))
      or (select public.erp_has_permission('production.approve'::text))
    )
  )
);
