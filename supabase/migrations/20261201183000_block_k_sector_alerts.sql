create or replace function public.erp_bloco_k_notificar_inconsistencia(p_competencia text,p_mensagem text)
returns uuid language plpgsql security definer set search_path=pg_catalog,public as $$
declare v_empresa uuid:=public.erp_current_empresa_id(); v_id uuid;
begin
 if auth.uid() is null or v_empresa is null then raise exception 'Sessão ERP e empresa ativa são obrigatórias.' using errcode='42501'; end if;
 if not (public.erp_is_master() or public.erp_has_permission('finance.read') or public.erp_has_permission('finance.approve') or public.erp_has_permission('production.read')) then raise exception 'Sem permissão para validar Bloco K.' using errcode='42501'; end if;
 insert into public.erp_notificacoes_setor(empresa_id,setor_origem,setor_destino,titulo,mensagem,referencia_tipo,rota_destino)
 values(v_empresa,'FINANCEIRO','FINANCEIRO','Inconsistência na validação do Bloco K',
        'Competência '||left(coalesce(p_competencia,''),7)||': '||left(coalesce(p_mensagem,'Foram encontradas pendências.'),500),
        'SPED_BLOCO_K','/pageprincipal/fiscal/bloco-k-custo-real')
 returning id into v_id;
 return v_id;
end; $$;
revoke all on function public.erp_bloco_k_notificar_inconsistencia(text,text) from public,anon;
grant execute on function public.erp_bloco_k_notificar_inconsistencia(text,text) to authenticated;