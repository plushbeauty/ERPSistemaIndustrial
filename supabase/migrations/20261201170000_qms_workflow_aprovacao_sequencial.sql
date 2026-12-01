-- REV-QMS-APROVACAO-SEQUENCIAL-20261201-01
create table if not exists public.erp_qms_workflows_aprovacao (
 id uuid primary key default gen_random_uuid(),
 empresa_id uuid not null,
 revisao_id uuid not null,
 criado_por uuid,
 revisor_id uuid not null,
 aprovador_id uuid not null,
 status text not null default 'RASCUNHO',
 criado_em timestamptz not null default now(),
 enviado_em timestamptz,
 revisado_em timestamptz,
 aprovado_em timestamptz,
 devolvido_em timestamptz,
 observacao_revisor text,
 observacao_aprovador text,
 constraint erp_qms_workflows_empresa_id_id_key unique(empresa_id,id),
 constraint erp_qms_workflows_revisao_fk foreign key(empresa_id,revisao_id)
  references public.erp_qualidade_documentos_revisoes(empresa_id,id) on delete restrict,
 constraint erp_qms_workflows_criador_fk foreign key(empresa_id,criado_por)
  references public.erp_usuarios(empresa_id,id) on delete restrict,
 constraint erp_qms_workflows_revisor_fk foreign key(empresa_id,revisor_id)
  references public.erp_usuarios(empresa_id,id) on delete restrict,
 constraint erp_qms_workflows_aprovador_fk foreign key(empresa_id,aprovador_id)
  references public.erp_usuarios(empresa_id,id) on delete restrict,
 constraint erp_qms_workflows_status_check check(status in ('RASCUNHO','AGUARDANDO_REVISAO','AGUARDANDO_APROVACAO','DEVOLVIDO','APROVADO'))
);
create unique index if not exists erp_qms_workflows_revisao_uidx on public.erp_qms_workflows_aprovacao(empresa_id,revisao_id);
create index if not exists erp_qms_workflows_fila_idx on public.erp_qms_workflows_aprovacao(empresa_id,status,criado_em desc);

create table if not exists public.erp_qms_workflow_eventos (
 id uuid primary key default gen_random_uuid(),
 empresa_id uuid not null,
 workflow_id uuid not null,
 etapa text not null,
 acao text not null,
 status_anterior text,
 status_novo text not null,
 observacao text,
 ator_id uuid,
 auth_user_id uuid,
 metodo_assinatura text not null default 'SESSAO_AUTHENTICADA',
 ocorrido_em timestamptz not null default now(),
 constraint erp_qms_workflow_eventos_workflow_fk foreign key(empresa_id,workflow_id)
  references public.erp_qms_workflows_aprovacao(empresa_id,id) on delete restrict,
 constraint erp_qms_workflow_eventos_ator_fk foreign key(empresa_id,ator_id)
  references public.erp_usuarios(empresa_id,id) on delete restrict
);
create index if not exists erp_qms_workflow_eventos_timeline_idx on public.erp_qms_workflow_eventos(empresa_id,workflow_id,ocorrido_em);

alter table public.erp_qms_workflows_aprovacao enable row level security;
alter table public.erp_qms_workflow_eventos enable row level security;
drop policy if exists erp_qms_workflows_tenant_select on public.erp_qms_workflows_aprovacao;
create policy erp_qms_workflows_tenant_select on public.erp_qms_workflows_aprovacao for select to authenticated
 using(empresa_id=public.erp_current_empresa_id() and (public.erp_is_master() or public.erp_has_permission('qualidade_documentos.liberar') or exists(
  select 1 from public.erp_usuarios u where u.auth_user_id=auth.uid() and u.empresa_id=erp_qms_workflows_aprovacao.empresa_id and u.ativo=true
  and (u.id=erp_qms_workflows_aprovacao.criado_por or u.id=erp_qms_workflows_aprovacao.revisor_id or u.id=erp_qms_workflows_aprovacao.aprovador_id))));
drop policy if exists erp_qms_workflow_eventos_tenant_select on public.erp_qms_workflow_eventos;
create policy erp_qms_workflow_eventos_tenant_select on public.erp_qms_workflow_eventos for select to authenticated
 using(empresa_id=public.erp_current_empresa_id() and (public.erp_is_master() or public.erp_has_permission('qualidade_documentos.liberar') or exists(
  select 1 from public.erp_qms_workflows_aprovacao w join public.erp_usuarios u on u.empresa_id=w.empresa_id
  where w.empresa_id=erp_qms_workflow_eventos.empresa_id and w.id=erp_qms_workflow_eventos.workflow_id and u.auth_user_id=auth.uid() and u.ativo=true
  and (u.id=w.criado_por or u.id=w.revisor_id or u.id=w.aprovador_id))));
grant select on public.erp_qms_workflows_aprovacao,public.erp_qms_workflow_eventos to authenticated;

create or replace function public.erp_qms_workflow_criar_revisao(
 p_codigo text,p_titulo text,p_departamento text,p_conteudo text,p_motivo text,p_revisor_id uuid,p_aprovador_id uuid
) returns jsonb language plpgsql security definer set search_path=''
as $$
declare v_empresa uuid:=public.erp_current_empresa_id();v_user uuid;v_num integer;v_rev uuid;v_flow uuid;
begin
 if auth.uid() is null or v_empresa is null then raise exception 'Sessão ou empresa não identificada.' using errcode='42501';end if;
 if not(public.erp_is_master() or public.erp_has_permission('qualidade_documentos.liberar')) then raise exception 'Sem permissão para criar revisão controlada.' using errcode='42501';end if;
 if length(btrim(coalesce(p_codigo,'')))=0 or length(btrim(coalesce(p_titulo,'')))=0 or length(btrim(coalesce(p_motivo,'')))<5 then raise exception 'Código, título e justificativa detalhada são obrigatórios.';end if;
 if p_revisor_id is null or p_aprovador_id is null or p_revisor_id=p_aprovador_id then raise exception 'Defina revisor e aprovador distintos.';end if;
 if not exists(select 1 from public.erp_usuarios u where u.id=p_revisor_id and u.empresa_id=v_empresa and u.ativo=true and u.deleted_at is null)
  or not exists(select 1 from public.erp_usuarios u where u.id=p_aprovador_id and u.empresa_id=v_empresa and u.ativo=true and u.deleted_at is null) then raise exception 'Revisor e aprovador devem ser usuários ativos da empresa.';end if;
 select u.id into v_user from public.erp_usuarios u where u.auth_user_id=auth.uid() and u.empresa_id=v_empresa and u.ativo=true and u.deleted_at is null limit 1;
 select coalesce(max(r.revisao),0)+1 into v_num from public.erp_qualidade_documentos_revisoes r where r.empresa_id=v_empresa and r.codigo_documento=btrim(p_codigo);
 insert into public.erp_qualidade_documentos_revisoes(empresa_id,codigo_documento,titulo_documento,departamento,revisao,responsavel,status,conteudo_texto,motivo_alteracao,criado_por)
 values(v_empresa,btrim(p_codigo),btrim(p_titulo),coalesce(nullif(btrim(p_departamento),''),'QUALIDADE'),v_num,
  (select coalesce(u.nome,u.email) from public.erp_usuarios u where u.id=v_user),'EM_REVISAO',coalesce(p_conteudo,''),btrim(p_motivo),v_user)
 returning id into v_rev;
 insert into public.erp_qms_workflows_aprovacao(empresa_id,revisao_id,criado_por,revisor_id,aprovador_id,status)
 values(v_empresa,v_rev,v_user,p_revisor_id,p_aprovador_id,'RASCUNHO') returning id into v_flow;
 insert into public.erp_qms_workflow_eventos(empresa_id,workflow_id,etapa,acao,status_novo,observacao,ator_id,auth_user_id)
 values(v_empresa,v_flow,'CRIACAO','CRIAR_REVISAO','RASCUNHO',btrim(p_motivo),v_user,auth.uid());
 insert into public.erp_qms_auditoria(empresa_id,entidade,entidade_id,evento,ator_id,depois,motivo)
 values(v_empresa,'documento_revisao',v_rev,'WORKFLOW_REVISAO_CRIADA',v_user,jsonb_build_object('codigo',p_codigo,'revisao',v_num,'workflow_id',v_flow),btrim(p_motivo));
 return jsonb_build_object('workflow_id',v_flow,'revision_id',v_rev,'revisao',v_num,'status','RASCUNHO');
end $$;
revoke all on function public.erp_qms_workflow_criar_revisao(text,text,text,text,text,uuid,uuid) from public;
grant execute on function public.erp_qms_workflow_criar_revisao(text,text,text,text,text,uuid,uuid) to authenticated;

create or replace function public.erp_qms_workflow_enviar_revisao(p_workflow_id uuid)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare v_empresa uuid:=public.erp_current_empresa_id();v_user uuid;v_flow public.erp_qms_workflows_aprovacao%rowtype;v_status text;
begin
 select u.id into v_user from public.erp_usuarios u where u.auth_user_id=auth.uid() and u.empresa_id=v_empresa and u.ativo=true and u.deleted_at is null limit 1;
 select * into v_flow from public.erp_qms_workflows_aprovacao w where w.id=p_workflow_id and w.empresa_id=v_empresa for update;
 if not found or (v_flow.criado_por is distinct from v_user and not public.erp_is_master()) then raise exception 'Workflow não localizado ou usuário não autorizado.' using errcode='42501';end if;
 if v_flow.status not in ('RASCUNHO','DEVOLVIDO') then raise exception 'Somente rascunho ou revisão devolvida pode ser reenviada.';end if;
 v_status:=v_flow.status;
 update public.erp_qms_workflows_aprovacao set status='AGUARDANDO_REVISAO',enviado_em=now(),observacao_revisor=null,observacao_aprovador=null where id=p_workflow_id and empresa_id=v_empresa;
 insert into public.erp_qms_workflow_eventos(empresa_id,workflow_id,etapa,acao,status_anterior,status_novo,ator_id,auth_user_id)
 values(v_empresa,p_workflow_id,'REVISOR','ENVIAR_PARA_REVISAO',v_status,'AGUARDANDO_REVISAO',v_user,auth.uid());
 return jsonb_build_object('workflow_id',p_workflow_id,'status','AGUARDANDO_REVISAO');
end $$;
revoke all on function public.erp_qms_workflow_enviar_revisao(uuid) from public;
grant execute on function public.erp_qms_workflow_enviar_revisao(uuid) to authenticated;

create or replace function public.erp_qms_workflow_revisar(p_workflow_id uuid,p_aprovar boolean,p_observacao text default null)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare v_empresa uuid:=public.erp_current_empresa_id();v_user uuid;v_flow public.erp_qms_workflows_aprovacao%rowtype;v_status text;
begin
 select u.id into v_user from public.erp_usuarios u where u.auth_user_id=auth.uid() and u.empresa_id=v_empresa and u.ativo=true and u.deleted_at is null limit 1;
 select * into v_flow from public.erp_qms_workflows_aprovacao w where w.id=p_workflow_id and w.empresa_id=v_empresa for update;
 if not found or (v_flow.revisor_id is distinct from v_user and not public.erp_is_master()) then raise exception 'Somente o revisor designado pode executar esta etapa.' using errcode='42501';end if;
 if v_flow.status<>'AGUARDANDO_REVISAO' then raise exception 'Workflow não está aguardando revisão.';end if;
 if not p_aprovar and length(btrim(coalesce(p_observacao,'')))<5 then raise exception 'A devolução exige observação com pelo menos cinco caracteres.';end if;
 v_status:=case when p_aprovar then 'AGUARDANDO_APROVACAO' else 'DEVOLVIDO' end;
 update public.erp_qms_workflows_aprovacao set status=v_status,revisado_em=now(),observacao_revisor=nullif(btrim(p_observacao),''),
  devolvido_em=case when p_aprovar then devolvido_em else now() end where id=p_workflow_id and empresa_id=v_empresa;
 insert into public.erp_qms_workflow_eventos(empresa_id,workflow_id,etapa,acao,status_anterior,status_novo,observacao,ator_id,auth_user_id)
 values(v_empresa,p_workflow_id,'REVISOR',case when p_aprovar then 'REVISAR_APROVADO' else 'DEVOLVER_AO_AUTOR' end,'AGUARDANDO_REVISAO',v_status,nullif(btrim(p_observacao),''),v_user,auth.uid());
 if not p_aprovar then
  insert into public.erp_notificacoes_setor(empresa_id,setor_origem,setor_destino,titulo,mensagem,referencia_tipo,referencia_id,rota_destino)
  values(v_empresa,'SGQ','SGQ','Revisão devolvida para correção',coalesce(nullif(btrim(p_observacao),''),'A revisão precisa de ajustes.'),'QMS_WORKFLOW',p_workflow_id,'/pageprincipal/qualidade/workflow-aprovacao');
 end if;
 return jsonb_build_object('workflow_id',p_workflow_id,'status',v_status);
end $$;
revoke all on function public.erp_qms_workflow_revisar(uuid,boolean,text) from public;
grant execute on function public.erp_qms_workflow_revisar(uuid,boolean,text) to authenticated;

create or replace function public.erp_qms_workflow_aprovar_final(p_workflow_id uuid,p_observacao text default null)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare v_empresa uuid:=public.erp_current_empresa_id();v_user uuid;v_flow public.erp_qms_workflows_aprovacao%rowtype;v_rev public.erp_qualidade_documentos_revisoes%rowtype;
begin
 select u.id into v_user from public.erp_usuarios u where u.auth_user_id=auth.uid() and u.empresa_id=v_empresa and u.ativo=true and u.deleted_at is null limit 1;
 select * into v_flow from public.erp_qms_workflows_aprovacao w where w.id=p_workflow_id and w.empresa_id=v_empresa for update;
 if not found or (v_flow.aprovador_id is distinct from v_user and not public.erp_is_master()) then raise exception 'Somente o aprovador final designado pode homologar.' using errcode='42501';end if;
 if v_flow.status<>'AGUARDANDO_APROVACAO' then raise exception 'Workflow não está aguardando aprovação final.';end if;
 select * into v_rev from public.erp_qualidade_documentos_revisoes r where r.id=v_flow.revisao_id and r.empresa_id=v_empresa for update;
 if not found then raise exception 'Revisão vinculada não localizada.';end if;
 update public.erp_qualidade_documentos_revisoes set status='OBSOLETO'
  where empresa_id=v_empresa and codigo_documento=v_rev.codigo_documento and status='VIGENTE' and id<>v_rev.id;
 update public.erp_qualidade_documentos_revisoes set status='VIGENTE',data_vigencia=current_date
  where id=v_rev.id and empresa_id=v_empresa;
 insert into public.erp_qualidade_documentos_editor(empresa_id,codigo_documento,titulo_documento,revisao,data_homologacao,conteudo_texto,setor_responsavel,status,motivo_alteracao,atualizado_em)
 values(v_empresa,v_rev.codigo_documento,v_rev.titulo_documento,v_rev.revisao,current_date,v_rev.conteudo_texto,v_rev.departamento,'VIGENTE',v_rev.motivo_alteracao,now())
 on conflict(empresa_id,codigo_documento) do update set titulo_documento=excluded.titulo_documento,revisao=excluded.revisao,data_homologacao=excluded.data_homologacao,
  conteudo_texto=excluded.conteudo_texto,setor_responsavel=excluded.setor_responsavel,status='VIGENTE',motivo_alteracao=excluded.motivo_alteracao,atualizado_em=now();
 update public.erp_qms_workflows_aprovacao set status='APROVADO',aprovado_em=now(),observacao_aprovador=nullif(btrim(p_observacao),'')
  where id=p_workflow_id and empresa_id=v_empresa;
 insert into public.erp_qms_workflow_eventos(empresa_id,workflow_id,etapa,acao,status_anterior,status_novo,observacao,ator_id,auth_user_id,metodo_assinatura)
 values(v_empresa,p_workflow_id,'APROVADOR','APROVACAO_FINAL_ASSINADA','AGUARDANDO_APROVACAO','APROVADO',nullif(btrim(p_observacao),''),v_user,auth.uid(),'SESSAO_AUTHENTICADA');
 insert into public.erp_qms_auditoria(empresa_id,entidade,entidade_id,evento,ator_id,depois,motivo)
 values(v_empresa,'documento_revisao',v_rev.id,'WORKFLOW_APROVADO_VIGENTE',v_user,jsonb_build_object('codigo',v_rev.codigo_documento,'revisao',v_rev.revisao,'workflow_id',p_workflow_id),coalesce(nullif(btrim(p_observacao),''),v_rev.motivo_alteracao));
 insert into public.erp_notificacoes_setor(empresa_id,setor_origem,setor_destino,titulo,mensagem,referencia_tipo,referencia_id,rota_destino)
 values(v_empresa,'SGQ','SGQ','Documento aprovado e vigente',v_rev.codigo_documento||' · revisão '||v_rev.revisao||' liberada para uso.','QMS_WORKFLOW',p_workflow_id,'/pageprincipal/qualidade/ged');
 return jsonb_build_object('workflow_id',p_workflow_id,'revision_id',v_rev.id,'status','APROVADO','vigente',true);
end $$;
revoke all on function public.erp_qms_workflow_aprovar_final(uuid,text) from public;
grant execute on function public.erp_qms_workflow_aprovar_final(uuid,text) to authenticated;
