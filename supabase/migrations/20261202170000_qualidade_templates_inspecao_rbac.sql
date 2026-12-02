-- Aplica RBAC de Qualidade também às consultas e gravações de templates versionados.
begin;

drop policy if exists erp_qualidade_inspecao_templates_quality_guard_select on public.erp_qualidade_inspecao_templates;
drop policy if exists erp_qualidade_inspecao_templates_quality_guard_insert on public.erp_qualidade_inspecao_templates;
drop policy if exists erp_qualidade_inspecao_templates_quality_guard_update on public.erp_qualidade_inspecao_templates;
drop policy if exists erp_qualidade_inspecao_templates_quality_guard_delete on public.erp_qualidade_inspecao_templates;

create policy erp_qualidade_inspecao_templates_quality_guard_select
  on public.erp_qualidade_inspecao_templates as restrictive for select to authenticated
  using (public.erp_is_master() or (
    empresa_id = public.erp_current_empresa_id()
    and (public.erp_has_permission('quality.read') or public.erp_has_permission('quality.create')
      or public.erp_has_permission('quality.update') or public.erp_has_permission('quality.approve'))
  ));
create policy erp_qualidade_inspecao_templates_quality_guard_insert
  on public.erp_qualidade_inspecao_templates as restrictive for insert to authenticated
  with check (public.erp_is_master() or (
    empresa_id = public.erp_current_empresa_id() and public.erp_has_permission('quality.create')
    and exists (select 1 from public.erp_usuarios u
      where u.auth_user_id = auth.uid() and u.empresa_id = public.erp_current_empresa_id()
        and u.ativo is true and u.deleted_at is null and coalesce(u.nivel_admin, 0) >= 8)
  ));
create policy erp_qualidade_inspecao_templates_quality_guard_update
  on public.erp_qualidade_inspecao_templates as restrictive for update to authenticated
  using (public.erp_is_master() or (
    empresa_id = public.erp_current_empresa_id()
    and (public.erp_has_permission('quality.update') or public.erp_has_permission('quality.approve'))
    and exists (select 1 from public.erp_usuarios u
      where u.auth_user_id = auth.uid() and u.empresa_id = public.erp_current_empresa_id()
        and u.ativo is true and u.deleted_at is null and coalesce(u.nivel_admin, 0) >= 8)
  ))
  with check (public.erp_is_master() or (
    empresa_id = public.erp_current_empresa_id()
    and (public.erp_has_permission('quality.update') or public.erp_has_permission('quality.approve'))
    and exists (select 1 from public.erp_usuarios u
      where u.auth_user_id = auth.uid() and u.empresa_id = public.erp_current_empresa_id()
        and u.ativo is true and u.deleted_at is null and coalesce(u.nivel_admin, 0) >= 8)
  ));
create policy erp_qualidade_inspecao_templates_quality_guard_delete
  on public.erp_qualidade_inspecao_templates as restrictive for delete to authenticated
  using (public.erp_is_master() or (
    empresa_id = public.erp_current_empresa_id() and public.erp_has_permission('quality.update')
    and exists (select 1 from public.erp_usuarios u
      where u.auth_user_id = auth.uid() and u.empresa_id = public.erp_current_empresa_id()
        and u.ativo is true and u.deleted_at is null and coalesce(u.nivel_admin, 0) >= 8)
  ));

drop policy if exists erp_qualidade_inspecao_template_itens_quality_guard_select on public.erp_qualidade_inspecao_template_itens;
drop policy if exists erp_qualidade_inspecao_template_itens_quality_guard_insert on public.erp_qualidade_inspecao_template_itens;
drop policy if exists erp_qualidade_inspecao_template_itens_quality_guard_update on public.erp_qualidade_inspecao_template_itens;
drop policy if exists erp_qualidade_inspecao_template_itens_quality_guard_delete on public.erp_qualidade_inspecao_template_itens;

create policy erp_qualidade_inspecao_template_itens_quality_guard_select
  on public.erp_qualidade_inspecao_template_itens as restrictive for select to authenticated
  using (public.erp_is_master() or (
    empresa_id = public.erp_current_empresa_id()
    and (public.erp_has_permission('quality.read') or public.erp_has_permission('quality.create')
      or public.erp_has_permission('quality.update') or public.erp_has_permission('quality.approve'))
  ));
create policy erp_qualidade_inspecao_template_itens_quality_guard_insert
  on public.erp_qualidade_inspecao_template_itens as restrictive for insert to authenticated
  with check (public.erp_is_master() or (
    empresa_id = public.erp_current_empresa_id() and public.erp_has_permission('quality.create')
    and exists (select 1 from public.erp_usuarios u
      where u.auth_user_id = auth.uid() and u.empresa_id = public.erp_current_empresa_id()
        and u.ativo is true and u.deleted_at is null and coalesce(u.nivel_admin, 0) >= 8)
  ));
create policy erp_qualidade_inspecao_template_itens_quality_guard_update
  on public.erp_qualidade_inspecao_template_itens as restrictive for update to authenticated
  using (public.erp_is_master() or (
    empresa_id = public.erp_current_empresa_id()
    and (public.erp_has_permission('quality.update') or public.erp_has_permission('quality.approve'))
    and exists (select 1 from public.erp_usuarios u
      where u.auth_user_id = auth.uid() and u.empresa_id = public.erp_current_empresa_id()
        and u.ativo is true and u.deleted_at is null and coalesce(u.nivel_admin, 0) >= 8)
  ))
  with check (public.erp_is_master() or (
    empresa_id = public.erp_current_empresa_id()
    and (public.erp_has_permission('quality.update') or public.erp_has_permission('quality.approve'))
    and exists (select 1 from public.erp_usuarios u
      where u.auth_user_id = auth.uid() and u.empresa_id = public.erp_current_empresa_id()
        and u.ativo is true and u.deleted_at is null and coalesce(u.nivel_admin, 0) >= 8)
  ));
create policy erp_qualidade_inspecao_template_itens_quality_guard_delete
  on public.erp_qualidade_inspecao_template_itens as restrictive for delete to authenticated
  using (public.erp_is_master() or (
    empresa_id = public.erp_current_empresa_id() and public.erp_has_permission('quality.update')
    and exists (select 1 from public.erp_usuarios u
      where u.auth_user_id = auth.uid() and u.empresa_id = public.erp_current_empresa_id()
        and u.ativo is true and u.deleted_at is null and coalesce(u.nivel_admin, 0) >= 8)
  ));

commit;
