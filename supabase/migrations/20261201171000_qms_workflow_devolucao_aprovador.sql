-- Complemento do fluxo: devolução formal pelo aprovador final.
create or replace function public.erp_qms_workflow_devolver_aprovacao(p_workflow_id uuid,p_observacao text)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare v_empresa uuid:=public.erp_current_empresa_id();v_user uuid;v_flow public.erp_qms_workflows_aprovacao%rowtype;
begin
 select u.id into v_user from public.erp_usuarios u where u.auth_user_id=auth.uid() and u.empresa_id=v_empresa and u.ativo=true and u.deleted_at is null limit 1;
 select * into v_flow from public.erp_qms_workflows_aprovacao w where w.id=p_workflow_id and w.empresa_id=v_empresa for update;
 if not found or (v_flow.aprovador_id is distinct from v_user and not public.erp_is_master()) then raise exception 'Somente o aprovador designado pode devolver a revisão.' using errcode='42501';end if;
 if v_flow.status<>'AGUARDANDO_APROVACAO' then raise exception 'Workflow não está aguardando aprovação final.';end if;
 if length(btrim(coalesce(p_observacao,'')))<5 then raise exception 'A devolução exige justificativa detalhada.';end if;
 update public.erp_qms_workflows_aprovacao set status='DEVOLVIDO',devolvido_em=now(),observacao_aprovador=btrim(p_observacao)
  where id=p_workflow_id and empresa_id=v_empresa;
 insert into public.erp_qms_workflow_eventos(empresa_id,workflow_id,etapa,acao,status_anterior,status_novo,observacao,ator_id,auth_user_id)
 values(v_empresa,p_workflow_id,'APROVADOR','DEVOLVER_AO_AUTOR','AGUARDANDO_APROVACAO','DEVOLVIDO',btrim(p_observacao),v_user,auth.uid());
 insert into public.erp_notificacoes_setor(empresa_id,setor_origem,setor_destino,titulo,mensagem,referencia_tipo,referencia_id,rota_destino)
 values(v_empresa,'SGQ','SGQ','Revisão devolvida pelo aprovador',btrim(p_observacao),'QMS_WORKFLOW',p_workflow_id,'/pageprincipal/qualidade/workflow-aprovacao');
 return jsonb_build_object('workflow_id',p_workflow_id,'status','DEVOLVIDO');
end $$;
revoke all on function public.erp_qms_workflow_devolver_aprovacao(uuid,text) from public;
grant execute on function public.erp_qms_workflow_devolver_aprovacao(uuid,text) to authenticated;
