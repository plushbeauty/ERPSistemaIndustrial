-- REV-ENGENHARIA-DESENHOS-MANUTENCAO-20261201-01
-- Migração aditiva, multiempresa e sem apagar/renomear contratos existentes.

alter table public.erp_manutencao_planos
  add column if not exists gatilho_tipo text not null default 'DIAS',
  add column if not exists antecedencia_alerta_dias integer not null default 5,
  add column if not exists checklist_tarefas jsonb not null default '[]'::jsonb,
  add column if not exists gerar_os_automatico boolean not null default true;

alter table public.erp_manutencao_planos
  drop constraint if exists erp_manutencao_planos_gatilho_tipo_check;
alter table public.erp_manutencao_planos
  add constraint erp_manutencao_planos_gatilho_tipo_check
  check (gatilho_tipo in ('DIAS','HORIMETRO','CICLOS'));
alter table public.erp_manutencao_planos
  drop constraint if exists erp_manutencao_planos_checklist_array_check;
alter table public.erp_manutencao_planos
  add constraint erp_manutencao_planos_checklist_array_check
  check (jsonb_typeof(checklist_tarefas)='array');

create unique index if not exists erp_desenhos_empresa_id_id_uidx
  on public.erp_desenhos(empresa_id,id);

create table if not exists public.erp_desenhos_revisoes (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null,
  desenho_id uuid not null,
  revisao text not null,
  molde_referencia text,
  storage_path text not null,
  motivo_alteracao text not null,
  status text not null default 'EM_REVISAO',
  responsavel_id uuid,
  criado_em timestamptz not null default now(),
  aprovado_por uuid,
  data_homologacao timestamptz,
  constraint erp_desenhos_revisoes_empresa_id_id_key unique(empresa_id,id),
  constraint erp_desenhos_revisoes_desenho_fk foreign key(empresa_id,desenho_id)
    references public.erp_desenhos(empresa_id,id) on delete restrict,
  constraint erp_desenhos_revisoes_responsavel_fk foreign key(empresa_id,responsavel_id)
    references public.erp_usuarios(empresa_id,id) on delete restrict,
  constraint erp_desenhos_revisoes_aprovador_fk foreign key(empresa_id,aprovado_por)
    references public.erp_usuarios(empresa_id,id) on delete restrict,
  constraint erp_desenhos_revisoes_status_check check(status in ('EM_REVISAO','VIGENTE','OBSOLETO')),
  constraint erp_desenhos_revisoes_revisao_check check(length(btrim(revisao)) between 1 and 30),
  constraint erp_desenhos_revisoes_path_check check(storage_path like empresa_id::text || '/%'),
  constraint erp_desenhos_revisoes_motivo_check check(length(btrim(motivo_alteracao))>0)
);

create unique index if not exists erp_desenhos_revisoes_empresa_desenho_revisao_uidx
  on public.erp_desenhos_revisoes(empresa_id,desenho_id,revisao);
create index if not exists erp_desenhos_revisoes_empresa_status_idx
  on public.erp_desenhos_revisoes(empresa_id,status,criado_em desc);
alter table public.erp_desenhos_revisoes enable row level security;

drop policy if exists erp_desenhos_revisoes_select_tenant on public.erp_desenhos_revisoes;
create policy erp_desenhos_revisoes_select_tenant on public.erp_desenhos_revisoes
  for select to authenticated using(empresa_id=public.erp_current_empresa_id() or public.erp_is_master());
drop policy if exists erp_desenhos_revisoes_insert_tenant on public.erp_desenhos_revisoes;
create policy erp_desenhos_revisoes_insert_tenant on public.erp_desenhos_revisoes
  for insert to authenticated with check(empresa_id=public.erp_current_empresa_id() or public.erp_is_master());
drop policy if exists erp_desenhos_revisoes_update_tenant on public.erp_desenhos_revisoes;
create policy erp_desenhos_revisoes_update_tenant on public.erp_desenhos_revisoes
  for update to authenticated using(empresa_id=public.erp_current_empresa_id() or public.erp_is_master())
  with check(empresa_id=public.erp_current_empresa_id() or public.erp_is_master());
grant select,insert,update on public.erp_desenhos_revisoes to authenticated;

create or replace function public.erp_desenho_registrar_revisao(
  p_desenho_id uuid,p_revisao text,p_molde_referencia text,p_storage_path text,p_motivo text
) returns uuid
language plpgsql security definer set search_path=''
as $$
declare v_empresa uuid:=public.erp_current_empresa_id(); v_id uuid:=gen_random_uuid(); v_usuario uuid;
begin
  if auth.uid() is null or v_empresa is null then raise exception 'Sessão ou empresa não identificada.' using errcode='42501'; end if;
  if not (public.erp_is_master() or public.erp_has_permission('qualidade_documentos.liberar') or public.erp_has_permission('engenharia','editar')) then
    raise exception 'Sem permissão para registrar revisão de desenho.' using errcode='42501';
  end if;
  if not exists(select 1 from public.erp_desenhos d where d.id=p_desenho_id and d.empresa_id=v_empresa and d.ativo=true) then
    raise exception 'Desenho inexistente, inativo ou de outra empresa.';
  end if;
  if nullif(btrim(p_revisao),'') is null or nullif(btrim(p_motivo),'') is null
     or p_storage_path is null or p_storage_path not like v_empresa::text || '/%' then
    raise exception 'Revisão, motivo e arquivo técnico no diretório da empresa são obrigatórios.';
  end if;
  select u.id into v_usuario from public.erp_usuarios u
    where u.auth_user_id=auth.uid() and u.empresa_id=v_empresa and u.ativo=true limit 1;
  insert into public.erp_desenhos_revisoes(empresa_id,desenho_id,revisao,molde_referencia,storage_path,motivo_alteracao,responsavel_id)
  values(v_empresa,p_desenho_id,btrim(p_revisao),nullif(btrim(p_molde_referencia),''),p_storage_path,btrim(p_motivo),v_usuario)
  returning id into v_id;
  insert into public.erp_notificacoes_setor(empresa_id,setor_origem,setor_destino,titulo,mensagem,referencia_tipo,referencia_id,rota_destino)
  values(v_empresa,'ENGENHARIA','ENGENHARIA','Nova revisão de desenho para análise',
    'Revisão '||btrim(p_revisao)||' registrada. '||btrim(p_motivo),'DESENHO_REVISAO',v_id,'/pageprincipal/engenharia/controle-desenhos');
  return v_id;
end;
$$;
revoke all on function public.erp_desenho_registrar_revisao(uuid,text,text,text,text) from public;
grant execute on function public.erp_desenho_registrar_revisao(uuid,text,text,text,text) to authenticated;

create or replace function public.erp_desenho_homologar_revisao(p_revisao_id uuid)
returns jsonb
language plpgsql security definer set search_path=''
as $$
declare v_empresa uuid:=public.erp_current_empresa_id(); v_desenho uuid; v_revisao text; v_usuario uuid;
begin
  if auth.uid() is null or v_empresa is null then raise exception 'Sessão ou empresa não identificada.' using errcode='42501'; end if;
  if not (public.erp_is_master() or public.erp_has_permission('qualidade_documentos.liberar') or public.erp_has_permission('engenharia','aprovar')) then
    raise exception 'Sem permissão para homologar desenho.' using errcode='42501';
  end if;
  select r.desenho_id,r.revisao into v_desenho,v_revisao
    from public.erp_desenhos_revisoes r
    where r.id=p_revisao_id and r.empresa_id=v_empresa and r.status='EM_REVISAO'
    for update;
  if not found then raise exception 'Revisão não está pendente ou não pertence à empresa.'; end if;
  select u.id into v_usuario from public.erp_usuarios u
    where u.auth_user_id=auth.uid() and u.empresa_id=v_empresa and u.ativo=true limit 1;
  update public.erp_desenhos_revisoes set status='OBSOLETO'
    where empresa_id=v_empresa and desenho_id=v_desenho and status='VIGENTE';
  update public.erp_desenhos_revisoes set status='VIGENTE',aprovado_por=v_usuario,data_homologacao=now()
    where id=p_revisao_id and empresa_id=v_empresa;
  update public.erp_desenhos set revisao=v_revisao,data_desenho=current_date,updated_at=now()
    where id=v_desenho and empresa_id=v_empresa;
  insert into public.erp_notificacoes_setor(empresa_id,setor_origem,setor_destino,titulo,mensagem,referencia_tipo,referencia_id,rota_destino)
  values(v_empresa,'ENGENHARIA','PCP','Desenho técnico homologado',
    'Revisão '||v_revisao||' está vigente para uso controlado.','DESENHO_REVISAO',p_revisao_id,'/pageprincipal/pcp');
  return jsonb_build_object('desenho_id',v_desenho,'revisao_id',p_revisao_id,'revisao',v_revisao,'status','VIGENTE');
end;
$$;
revoke all on function public.erp_desenho_homologar_revisao(uuid) from public;
grant execute on function public.erp_desenho_homologar_revisao(uuid) to authenticated;

-- Amplia a leitura/baixa do sino para setores industriais adicionais, sem relaxar o tenant.
drop policy if exists erp_notificacoes_setor_select_operational_sectors on public.erp_notificacoes_setor;
create policy erp_notificacoes_setor_select_operational_sectors on public.erp_notificacoes_setor
  for select to authenticated using (
    empresa_id=public.erp_current_empresa_id()
    and exists(
      select 1 from public.erp_usuarios u
      left join public.erp_setores s on s.id=u.setor_id and s.empresa_id=u.empresa_id
      where u.auth_user_id=auth.uid() and u.empresa_id=erp_notificacoes_setor.empresa_id
        and u.ativo=true and u.deleted_at is null
        and (
          (erp_notificacoes_setor.setor_destino='MANUTENCAO' and (upper(coalesce(s.codigo,'')) in ('MAN','MNT','MANUTENCAO') or upper(coalesce(s.nome,'')) like '%MANUTEN%'))
          or (erp_notificacoes_setor.setor_destino='ENGENHARIA' and (upper(coalesce(s.codigo,'')) in ('ENG','ENGENHARIA') or upper(coalesce(s.nome,'')) like '%ENGENHARIA%'))
          or (erp_notificacoes_setor.setor_destino='CHAO_FABRICA' and (upper(coalesce(s.codigo,'')) in ('CHAO','FABRICA','PROD') or upper(coalesce(s.nome,'')) like '%CHAO DE FABRICA%' or upper(coalesce(s.nome,'')) like '%PRODUCAO%'))
        )
    )
  );
drop policy if exists erp_notificacoes_setor_update_operational_sectors on public.erp_notificacoes_setor;
create policy erp_notificacoes_setor_update_operational_sectors on public.erp_notificacoes_setor
  for update to authenticated using (
    empresa_id=public.erp_current_empresa_id()
    and exists(
      select 1 from public.erp_usuarios u
      left join public.erp_setores s on s.id=u.setor_id and s.empresa_id=u.empresa_id
      where u.auth_user_id=auth.uid() and u.empresa_id=erp_notificacoes_setor.empresa_id
        and u.ativo=true and u.deleted_at is null
        and (
          (erp_notificacoes_setor.setor_destino='MANUTENCAO' and (upper(coalesce(s.codigo,'')) in ('MAN','MNT','MANUTENCAO') or upper(coalesce(s.nome,'')) like '%MANUTEN%'))
          or (erp_notificacoes_setor.setor_destino='ENGENHARIA' and (upper(coalesce(s.codigo,'')) in ('ENG','ENGENHARIA') or upper(coalesce(s.nome,'')) like '%ENGENHARIA%'))
          or (erp_notificacoes_setor.setor_destino='CHAO_FABRICA' and (upper(coalesce(s.codigo,'')) in ('CHAO','FABRICA','PROD') or upper(coalesce(s.nome,'')) like '%CHAO DE FABRICA%' or upper(coalesce(s.nome,'')) like '%PRODUCAO%'))
        )
    )
  ) with check (
    empresa_id=public.erp_current_empresa_id() and lida=true and lida_em is not null
  );
