create or replace function public.erp_mobile_scanner_criar_sessao(p_finalidade text default 'GERAL',p_referencia text default null)
returns jsonb language plpgsql security definer set search_path=pg_catalog,public,extensions as $$
declare v_empresa uuid:=public.erp_current_empresa_id(); v_token text:=encode(extensions.gen_random_bytes(32),'hex'); v_id uuid; v_finalidade text:=upper(left(coalesce(nullif(btrim(p_finalidade),''),'GERAL'),40));
begin
 if auth.uid() is null or v_empresa is null then raise exception 'Sessão autenticada e empresa ativa são obrigatórias.' using errcode='42501'; end if;
 if not (public.erp_is_master()
   or public.erp_has_permission('finance.read') or public.erp_has_permission('finance.create')
   or public.erp_has_permission('inventory.read') or public.erp_has_permission('inventory.create')
   or public.erp_has_permission('production.read') or public.erp_has_permission('production.create')
   or public.erp_has_permission('sales.read') or public.erp_has_permission('sales.create')) then
   raise exception 'Sem permissão para abrir uma sessão de scanner.' using errcode='42501';
 end if;
 insert into public.erp_mobile_scanner_sessoes(empresa_id,criado_por,finalidade,referencia,token_hash,expira_em)
 values(v_empresa,auth.uid(),v_finalidade,nullif(left(btrim(coalesce(p_referencia,'')),160),''),encode(extensions.digest(v_token,'sha256'),'hex'),now()+interval '10 minutes')
 returning id into v_id;
 return jsonb_build_object('sessao_id',v_id,'token',v_token,'expira_em',now()+interval '10 minutes');
end; $$;
revoke all on function public.erp_mobile_scanner_criar_sessao(text,text) from public,anon;
grant execute on function public.erp_mobile_scanner_criar_sessao(text,text) to authenticated;