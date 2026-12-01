-- SYSNQRA ERP INDUSTRIAL
-- REV: REV-SGQ-CIENCIA-TREINAMENTO-20261201-01
-- Ciência individual por revisão, treinamento, presença em lote e terminal por crachá + PIN.
-- Migração aditiva; não altera nem apaga registros existentes.

begin;

create unique index if not exists erp_usuarios_empresa_id_id_uidx
  on public.erp_usuarios (empresa_id, id);
create unique index if not exists erp_funcionarios_empresa_id_id_uidx
  on public.erp_funcionarios (empresa_id, id);
create unique index if not exists erp_setores_empresa_id_id_uidx
  on public.erp_setores (empresa_id, id);
create unique index if not exists erp_qms_revisoes_empresa_id_uidx
  on public.erp_qualidade_documentos_revisoes (empresa_id, id);

alter table public.erp_funcionarios
  add column if not exists qms_ciencia_pin_hash text,
  add column if not exists qms_ciencia_pin_falhas integer not null default 0,
  add column if not exists qms_ciencia_pin_bloqueado_ate timestamptz;

create table if not exists public.erp_qms_ciencia_documentos (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null,
  revisao_id uuid not null,
  funcionario_id uuid not null,
  usuario_id uuid,
  setor_id uuid not null,
  obrigatoria boolean not null default true,
  status text not null default 'PENDENTE',
  modalidade text,
  distribuida_em timestamptz not null default now(),
  prazo_leitura date,
  lida_em timestamptz,
  confirmada_por uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint erp_qms_ciencia_revisao_fk foreign key (empresa_id,revisao_id)
    references public.erp_qualidade_documentos_revisoes(empresa_id,id) on delete cascade,
  constraint erp_qms_ciencia_funcionario_fk foreign key (empresa_id,funcionario_id)
    references public.erp_funcionarios(empresa_id,id) on delete cascade,
  constraint erp_qms_ciencia_usuario_fk foreign key (empresa_id,usuario_id)
    references public.erp_usuarios(empresa_id,id) on delete restrict,
  constraint erp_qms_ciencia_setor_fk foreign key (empresa_id,setor_id)
    references public.erp_setores(empresa_id,id) on delete restrict,
  constraint erp_qms_ciencia_confirmada_por_fk foreign key (empresa_id,confirmada_por)
    references public.erp_usuarios(empresa_id,id) on delete restrict,
  constraint erp_qms_ciencia_status_check check (status in ('PENDENTE','LIDA','ATRASADA','CANCELADA')),
  constraint erp_qms_ciencia_modalidade_check check (modalidade is null or modalidade in ('PORTAL','TERMINAL','TREINAMENTO')),
  constraint erp_qms_ciencia_pessoa_revisao_key unique (empresa_id,revisao_id,funcionario_id)
);

create table if not exists public.erp_qms_treinamentos (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null,
  revisao_id uuid not null,
  setor_id uuid,
  titulo text not null,
  data_treinamento timestamptz not null,
  local text,
  instrutor_id uuid,
  status text not null default 'AGENDADO',
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint erp_qms_treinamentos_empresa_id_key unique (empresa_id,id),
  constraint erp_qms_treinamentos_revisao_fk foreign key (empresa_id,revisao_id)
    references public.erp_qualidade_documentos_revisoes(empresa_id,id) on delete restrict,
  constraint erp_qms_treinamentos_setor_fk foreign key (empresa_id,setor_id)
    references public.erp_setores(empresa_id,id) on delete restrict,
  constraint erp_qms_treinamentos_instrutor_fk foreign key (empresa_id,instrutor_id)
    references public.erp_usuarios(empresa_id,id) on delete restrict,
  constraint erp_qms_treinamentos_status_check check (status in ('AGENDADO','EM_ANDAMENTO','CONCLUIDO','CANCELADO'))
);

create table if not exists public.erp_qms_treinamento_presencas (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null,
  treinamento_id uuid not null,
  funcionario_id uuid not null,
  usuario_id uuid,
  presente boolean not null default false,
  confirmada_em timestamptz,
  confirmada_por uuid,
  observacao text,
  created_at timestamptz not null default now(),
  constraint erp_qms_treinamento_presencas_treinamento_fk foreign key (empresa_id,treinamento_id)
    references public.erp_qms_treinamentos(empresa_id,id) on delete cascade,
  constraint erp_qms_treinamento_presencas_funcionario_fk foreign key (empresa_id,funcionario_id)
    references public.erp_funcionarios(empresa_id,id) on delete cascade,
  constraint erp_qms_treinamento_presencas_usuario_fk foreign key (empresa_id,usuario_id)
    references public.erp_usuarios(empresa_id,id) on delete restrict,
  constraint erp_qms_treinamento_presencas_confirmada_por_fk foreign key (empresa_id,confirmada_por)
    references public.erp_usuarios(empresa_id,id) on delete restrict,
  constraint erp_qms_treinamento_presencas_pessoa_key unique (empresa_id,treinamento_id,funcionario_id)
);

create index if not exists erp_qms_ciencia_empresa_status_idx
  on public.erp_qms_ciencia_documentos(empresa_id,status,prazo_leitura);
create index if not exists erp_qms_ciencia_empresa_revisao_idx
  on public.erp_qms_ciencia_documentos(empresa_id,revisao_id,setor_id);
create index if not exists erp_qms_treinamentos_empresa_data_idx
  on public.erp_qms_treinamentos(empresa_id,data_treinamento desc);
create index if not exists erp_qms_treinamento_presencas_empresa_treinamento_idx
  on public.erp_qms_treinamento_presencas(empresa_id,treinamento_id);

alter table public.erp_qms_ciencia_documentos enable row level security;
alter table public.erp_qms_treinamentos enable row level security;
alter table public.erp_qms_treinamento_presencas enable row level security;

drop policy if exists erp_qms_ciencia_gestao on public.erp_qms_ciencia_documentos;
create policy erp_qms_ciencia_gestao on public.erp_qms_ciencia_documentos
  for all to authenticated
  using (
    empresa_id=public.erp_current_empresa_id()
    and (
      public.erp_is_master()
      or public.erp_has_permission('qualidade_documentos.liberar')
      or exists(select 1 from public.erp_usuarios u where u.auth_user_id=auth.uid() and u.empresa_id=erp_qms_ciencia_documentos.empresa_id and u.ativo=true and u.nivel_admin<=1)
    )
  )
  with check (
    empresa_id=public.erp_current_empresa_id()
    and (
      public.erp_is_master()
      or public.erp_has_permission('qualidade_documentos.liberar')
      or exists(select 1 from public.erp_usuarios u where u.auth_user_id=auth.uid() and u.empresa_id=erp_qms_ciencia_documentos.empresa_id and u.ativo=true and u.nivel_admin<=1)
    )
  );

drop policy if exists erp_qms_treinamentos_gestao on public.erp_qms_treinamentos;
create policy erp_qms_treinamentos_gestao on public.erp_qms_treinamentos
  for all to authenticated
  using (
    empresa_id=public.erp_current_empresa_id()
    and (
      public.erp_is_master()
      or public.erp_has_permission('qualidade_documentos.liberar')
      or exists(select 1 from public.erp_usuarios u where u.auth_user_id=auth.uid() and u.empresa_id=erp_qms_treinamentos.empresa_id and u.ativo=true and u.nivel_admin<=1)
    )
  )
  with check (
    empresa_id=public.erp_current_empresa_id()
    and (
      public.erp_is_master()
      or public.erp_has_permission('qualidade_documentos.liberar')
      or exists(select 1 from public.erp_usuarios u where u.auth_user_id=auth.uid() and u.empresa_id=erp_qms_treinamentos.empresa_id and u.ativo=true and u.nivel_admin<=1)
    )
  );

drop policy if exists erp_qms_treinamento_presencas_gestao on public.erp_qms_treinamento_presencas;
create policy erp_qms_treinamento_presencas_gestao on public.erp_qms_treinamento_presencas
  for all to authenticated
  using (
    empresa_id=public.erp_current_empresa_id()
    and (
      public.erp_is_master()
      or public.erp_has_permission('qualidade_documentos.liberar')
      or exists(select 1 from public.erp_usuarios u where u.auth_user_id=auth.uid() and u.empresa_id=erp_qms_treinamento_presencas.empresa_id and u.ativo=true and u.nivel_admin<=1)
    )
  )
  with check (
    empresa_id=public.erp_current_empresa_id()
    and (
      public.erp_is_master()
      or public.erp_has_permission('qualidade_documentos.liberar')
      or exists(select 1 from public.erp_usuarios u where u.auth_user_id=auth.uid() and u.empresa_id=erp_qms_treinamento_presencas.empresa_id and u.ativo=true and u.nivel_admin<=1)
    )
  );

grant select,insert,update,delete on public.erp_qms_ciencia_documentos to authenticated;
grant select,insert,update,delete on public.erp_qms_treinamentos to authenticated;
grant select,insert,update,delete on public.erp_qms_treinamento_presencas to authenticated;

create or replace function public.erp_qms_listar_setores()
returns table(id uuid,codigo text,nome text)
language plpgsql
security definer
set search_path = ''
as $$
declare v_empresa uuid:=public.erp_current_empresa_id(); v_nivel integer;
begin
  if v_empresa is null then raise exception 'Empresa da sessão não identificada'; end if;
  select u.nivel_admin into v_nivel from public.erp_usuarios u
    where u.auth_user_id=auth.uid() and u.empresa_id=v_empresa and u.ativo=true limit 1;
  if not public.erp_is_master() and coalesce(v_nivel,999)>1 and not public.erp_has_permission('qualidade_documentos.liberar') then
    raise exception 'Sem permissão para consultar a matriz de ciência';
  end if;
  return query
    select s.id,s.codigo,s.nome
    from public.erp_setores s
    where s.empresa_id=v_empresa and s.ativo=true
    order by s.nome;
end;
$$;

create or replace function public.erp_qms_listar_matriz_ciencia(p_revisao_id uuid default null,p_setor_id uuid default null)
returns table(
  ciencia_id uuid,revisao_id uuid,codigo_documento text,titulo_documento text,revisao integer,
  funcionario_id uuid,funcionario_nome text,matricula text,setor_id uuid,setor_nome text,
  status text,prazo_leitura date,lida_em timestamptz,treinamento_ok boolean
)
language plpgsql
security definer
set search_path = ''
as $$
declare v_empresa uuid:=public.erp_current_empresa_id(); v_nivel integer;
begin
  if v_empresa is null then raise exception 'Empresa da sessão não identificada'; end if;
  select u.nivel_admin into v_nivel from public.erp_usuarios u
    where u.auth_user_id=auth.uid() and u.empresa_id=v_empresa and u.ativo=true limit 1;
  if not public.erp_is_master() and coalesce(v_nivel,999)>1 and not public.erp_has_permission('qualidade_documentos.liberar') then
    raise exception 'Sem permissão para consultar a matriz de ciência';
  end if;
  return query
    select c.id,c.revisao_id,r.codigo_documento,r.titulo_documento,r.revisao,
      f.id,coalesce(f.nome_completo,f.nome),f.matricula,s.id,s.nome,
      case when c.status='PENDENTE' and c.prazo_leitura is not null and c.prazo_leitura<current_date then 'ATRASADA' else c.status end,
      c.prazo_leitura,c.lida_em,
      exists(
        select 1 from public.erp_qms_treinamentos t
        join public.erp_qms_treinamento_presencas p
          on p.empresa_id=t.empresa_id and p.treinamento_id=t.id
        where t.empresa_id=c.empresa_id and t.revisao_id=c.revisao_id
          and p.funcionario_id=c.funcionario_id and p.presente=true
          and t.status='CONCLUIDO'
      )
    from public.erp_qms_ciencia_documentos c
    join public.erp_qualidade_documentos_revisoes r
      on r.empresa_id=c.empresa_id and r.id=c.revisao_id
    join public.erp_funcionarios f
      on f.empresa_id=c.empresa_id and f.id=c.funcionario_id
    left join public.erp_setores s
      on s.empresa_id=c.empresa_id and s.id=c.setor_id
    where c.empresa_id=v_empresa
      and (p_revisao_id is null or c.revisao_id=p_revisao_id)
      and (p_setor_id is null or c.setor_id=p_setor_id)
      and coalesce(f.status_colaborador,f.status,'ATIVO') not in ('INATIVO','DESLIGADO','DEMITIDO')
    order by s.nome,coalesce(f.nome_completo,f.nome),r.codigo_documento,r.revisao;
end;
$$;

create or replace function public.erp_qms_distribuir_ciencia(p_revisao_id uuid,p_setores uuid[],p_prazo date)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_empresa uuid:=public.erp_current_empresa_id();
  v_count integer:=0;
  v_nivel integer;
  v_emp record;
  v_usuario uuid;
begin
  if v_empresa is null then raise exception 'Empresa da sessão não identificada'; end if;
  select u.nivel_admin into v_nivel from public.erp_usuarios u
    where u.auth_user_id=auth.uid() and u.empresa_id=v_empresa and u.ativo=true limit 1;
  if not public.erp_is_master() and coalesce(v_nivel,999)>1 and not public.erp_has_permission('qualidade_documentos.liberar') then
    raise exception 'Sem permissão para distribuir ciência';
  end if;
  if p_revisao_id is null or coalesce(array_length(p_setores,1),0)=0 then
    raise exception 'Selecione a revisão e ao menos um setor';
  end if;
  if not exists(select 1 from public.erp_qualidade_documentos_revisoes r where r.id=p_revisao_id and r.empresa_id=v_empresa and r.status in ('VIGENTE','ATIVA')) then
    raise exception 'Somente revisão vigente pode ser distribuída para ciência';
  end if;
  if exists (
    select 1 from unnest(p_setores) x
    where not exists (select 1 from public.erp_setores s where s.id=x and s.empresa_id=v_empresa and s.ativo=true)
  ) then raise exception 'Um ou mais setores não pertencem à empresa ou estão inativos'; end if;

  perform public.erp_qms_distribuir_revisao(p_revisao_id,p_setores,p_prazo);

  for v_emp in
    select f.id,f.setor_id,f.matricula
    from public.erp_funcionarios f
    where f.empresa_id=v_empresa and f.setor_id=any(p_setores)
      and coalesce(f.status_colaborador,f.status,'ATIVO') not in ('INATIVO','DESLIGADO','DEMITIDO')
  loop
    select u.id into v_usuario
    from public.erp_usuarios u
    where u.empresa_id=v_empresa and u.ativo=true and u.matricula is not null
      and u.matricula=v_emp.matricula
    limit 1;
    insert into public.erp_qms_ciencia_documentos(empresa_id,revisao_id,funcionario_id,usuario_id,setor_id,obrigatoria,prazo_leitura,status)
    values(v_empresa,p_revisao_id,v_emp.id,v_usuario,v_emp.setor_id,true,p_prazo,'PENDENTE')
    on conflict(empresa_id,revisao_id,funcionario_id) do update
      set usuario_id=excluded.usuario_id,setor_id=excluded.setor_id,obrigatoria=true,
          prazo_leitura=excluded.prazo_leitura,status='PENDENTE',distribuida_em=now(),lida_em=null,modalidade=null,updated_at=now();
    v_count:=v_count+1;
  end loop;

  insert into public.erp_qms_auditoria(empresa_id,entidade,entidade_id,evento,ator_id,depois)
  values(v_empresa,'documento_revisao',p_revisao_id,'CIENCIA_INDIVIDUAL_DISTRIBUIDA',
    (select u.id from public.erp_usuarios u where u.auth_user_id=auth.uid() and u.empresa_id=v_empresa limit 1),
    jsonb_build_object('setores',p_setores,'prazo',p_prazo,'colaboradores',v_count));
  return v_count;
end;
$$;

create or replace function public.erp_qms_confirmar_ciencia_usuario(p_ciencia_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare v_empresa uuid:=public.erp_current_empresa_id();v_usuario uuid;v_matricula text;v_funcionario uuid;
begin
  if v_empresa is null or auth.uid() is null then raise exception 'Sessão autenticada obrigatória'; end if;
  select u.id,u.matricula into v_usuario,v_matricula
  from public.erp_usuarios u
  where u.auth_user_id=auth.uid() and u.empresa_id=v_empresa and u.ativo=true limit 1;
  if v_usuario is null or v_matricula is null then raise exception 'Usuário sem matrícula vinculada ao cadastro de funcionário'; end if;
  select f.id into v_funcionario from public.erp_funcionarios f
  where f.empresa_id=v_empresa and f.matricula=v_matricula
    and coalesce(f.status_colaborador,f.status,'ATIVO') not in ('INATIVO','DESLIGADO','DEMITIDO')
  limit 1;
  if v_funcionario is null then raise exception 'Funcionário correspondente não encontrado'; end if;
  update public.erp_qms_ciencia_documentos c
  set status='LIDA',lida_em=now(),modalidade='PORTAL',usuario_id=v_usuario,confirmada_por=v_usuario,updated_at=now()
  where c.id=p_ciencia_id and c.empresa_id=v_empresa and c.funcionario_id=v_funcionario
    and c.status in ('PENDENTE','ATRASADA');
  if not found then raise exception 'Ciência não encontrada, já confirmada ou não pertence ao funcionário autenticado'; end if;
  insert into public.erp_qms_auditoria(empresa_id,entidade,entidade_id,evento,ator_id,depois)
  values(v_empresa,'ciencia_documento',p_ciencia_id,'CIENCIA_CONFIRMADA_PORTAL',v_usuario,jsonb_build_object('funcionario_id',v_funcionario));
  return jsonb_build_object('ok',true,'confirmada_em',now());
end;
$$;

create or replace function public.erp_qms_definir_pin_cracha(p_funcionario_id uuid,p_pin text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare v_empresa uuid:=public.erp_current_empresa_id();v_actor uuid;v_nivel integer;
begin
  if v_empresa is null or auth.uid() is null then raise exception 'Sessão autenticada obrigatória'; end if;
  if coalesce(p_pin,'') !~ '^[0-9]{6,8} raise exception 'O PIN deve conter de 6 a 8 dígitos'; end if;
  select u.id into v_actor from public.erp_usuarios u
  where u.auth_user_id=auth.uid() and u.empresa_id=v_empresa and u.ativo=true limit 1;
  select u.nivel_admin into v_nivel from public.erp_usuarios u
    where u.auth_user_id=auth.uid() and u.empresa_id=v_empresa and u.ativo=true limit 1;
  if not public.erp_is_master() and coalesce(v_nivel,999)>1 and not public.erp_has_permission('qualidade_documentos.liberar') then
    raise exception 'Sem permissão para provisionar PIN de ciência';
  end if;
  update public.erp_funcionarios
  set qms_ciencia_pin_hash=extensions.crypt(p_pin,extensions.gen_salt('bf')),
      qms_ciencia_pin_falhas=0,qms_ciencia_pin_bloqueado_ate=null,updated_at=now(),atualizado_em=now()
  where id=p_funcionario_id and empresa_id=v_empresa;
  if not found then raise exception 'Funcionário não encontrado nesta empresa'; end if;
  insert into public.erp_qms_auditoria(empresa_id,entidade,entidade_id,evento,ator_id,depois)
  values(v_empresa,'funcionario',p_funcionario_id,'PIN_CIENCIA_PROVISIONADO',v_actor,jsonb_build_object('metodo','HASH_BCRYPT'));
  return jsonb_build_object('ok',true);
end;
$$;

create or replace function public.erp_qms_confirmar_ciencia_cracha(p_ciencia_id uuid,p_cracha text,p_pin text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_empresa uuid:=public.erp_current_empresa_id();
  v_funcionario public.erp_funcionarios%rowtype;
  v_ciencia public.erp_qms_ciencia_documentos%rowtype;
  v_actor uuid;
  v_now timestamptz:=now();
  v_falhas integer;
begin
  if v_empresa is null or auth.uid() is null then raise exception 'Sessão autenticada obrigatória no terminal'; end if;
  if length(trim(coalesce(p_cracha,'')))=0 or p_pin !~ '^[0-9]{6,8}$' then
    return jsonb_build_object('ok',false,'mensagem','Crachá ou PIN inválido.');
  end if;
  select f.* into v_funcionario
  from public.erp_funcionarios f
  where f.empresa_id=v_empresa and f.numero_cracha_rfid=trim(p_cracha)
    and coalesce(f.status_colaborador,f.status,'ATIVO') not in ('INATIVO','DESLIGADO','DEMITIDO')
  limit 1 for update;
  if not found or v_funcionario.qms_ciencia_pin_hash is null then
    return jsonb_build_object('ok',false,'mensagem','Crachá ou PIN inválido.');
  end if;
  if v_funcionario.qms_ciencia_pin_bloqueado_ate is not null and v_funcionario.qms_ciencia_pin_bloqueado_ate>v_now then
    return jsonb_build_object('ok',false,'mensagem','Acesso temporariamente bloqueado. Procure a Qualidade.');
  end if;
  if extensions.crypt(p_pin,v_funcionario.qms_ciencia_pin_hash)<>v_funcionario.qms_ciencia_pin_hash then
    v_falhas:=coalesce(v_funcionario.qms_ciencia_pin_falhas,0)+1;
    update public.erp_funcionarios
    set qms_ciencia_pin_falhas=v_falhas,
        qms_ciencia_pin_bloqueado_ate=case when v_falhas>=5 then v_now+interval '15 minutes' else null end
    where id=v_funcionario.id and empresa_id=v_empresa;
    return jsonb_build_object('ok',false,'mensagem',case when v_falhas>=5 then 'PIN bloqueado por 15 minutos. Procure a Qualidade.' else 'Crachá ou PIN inválido.' end);
  end if;
  select c.* into v_ciencia from public.erp_qms_ciencia_documentos c
  where c.id=p_ciencia_id and c.empresa_id=v_empresa and c.funcionario_id=v_funcionario.id
    and c.status in ('PENDENTE','ATRASADA')
  for update;
  if not found then return jsonb_build_object('ok',false,'mensagem','Ciência não encontrada ou já confirmada.'); end if;
  update public.erp_funcionarios set qms_ciencia_pin_falhas=0,qms_ciencia_pin_bloqueado_ate=null
  where id=v_funcionario.id and empresa_id=v_empresa;
  select u.id into v_actor from public.erp_usuarios u
  where u.auth_user_id=auth.uid() and u.empresa_id=v_empresa and u.ativo=true limit 1;
  update public.erp_qms_ciencia_documentos
  set status='LIDA',lida_em=v_now,modalidade='TERMINAL',confirmada_por=v_actor,updated_at=v_now
  where id=p_ciencia_id and empresa_id=v_empresa;
  insert into public.erp_qms_auditoria(empresa_id,entidade,entidade_id,evento,ator_id,depois)
  values(v_empresa,'ciencia_documento',p_ciencia_id,'CIENCIA_CONFIRMADA_TERMINAL',v_actor,
    jsonb_build_object('funcionario_id',v_funcionario.id,'metodo','CRACHA_PIN'));
  return jsonb_build_object('ok',true,'confirmada_em',v_now);
end;
$$;

revoke all on function public.erp_qms_listar_setores() from public,anon;
revoke all on function public.erp_qms_listar_matriz_ciencia(uuid,uuid) from public,anon;
revoke all on function public.erp_qms_distribuir_ciencia(uuid,uuid[],date) from public,anon;
revoke all on function public.erp_qms_confirmar_ciencia_usuario(uuid) from public,anon;
revoke all on function public.erp_qms_definir_pin_cracha(uuid,text) from public,anon;
revoke all on function public.erp_qms_confirmar_ciencia_cracha(uuid,text,text) from public,anon;
grant execute on function public.erp_qms_listar_setores() to authenticated;
grant execute on function public.erp_qms_listar_matriz_ciencia(uuid,uuid) to authenticated;
grant execute on function public.erp_qms_distribuir_ciencia(uuid,uuid[],date) to authenticated;
grant execute on function public.erp_qms_confirmar_ciencia_usuario(uuid) to authenticated;
grant execute on function public.erp_qms_definir_pin_cracha(uuid,text) to authenticated;
grant execute on function public.erp_qms_confirmar_ciencia_cracha(uuid,text,text) to authenticated;

commit;
 then raise exception 'O PIN deve conter de 6 a 8 dígitos'; end if;
  select u.id into v_actor from public.erp_usuarios u
  where u.auth_user_id=auth.uid() and u.empresa_id=v_empresa and u.ativo=true limit 1;
  select u.nivel_admin into v_nivel from public.erp_usuarios u
    where u.auth_user_id=auth.uid() and u.empresa_id=v_empresa and u.ativo=true limit 1;
  if not public.erp_is_master() and coalesce(v_nivel,999)>1 and not public.erp_has_permission('qualidade_documentos.liberar') then
    raise exception 'Sem permissão para provisionar PIN de ciência';
  end if;
  update public.erp_funcionarios
  set qms_ciencia_pin_hash=extensions.crypt(p_pin,extensions.gen_salt('bf')),
      qms_ciencia_pin_falhas=0,qms_ciencia_pin_bloqueado_ate=null,updated_at=now(),atualizado_em=now()
  where id=p_funcionario_id and empresa_id=v_empresa;
  if not found then raise exception 'Funcionário não encontrado nesta empresa'; end if;
  insert into public.erp_qms_auditoria(empresa_id,entidade,entidade_id,evento,ator_id,depois)
  values(v_empresa,'funcionario',p_funcionario_id,'PIN_CIENCIA_PROVISIONADO',v_actor,jsonb_build_object('metodo','HASH_BCRYPT'));
  return jsonb_build_object('ok',true);
end;
$$;

create or replace function public.erp_qms_confirmar_ciencia_cracha(p_ciencia_id uuid,p_cracha text,p_pin text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_empresa uuid:=public.erp_current_empresa_id();
  v_funcionario public.erp_funcionarios%rowtype;
  v_ciencia public.erp_qms_ciencia_documentos%rowtype;
  v_actor uuid;
  v_now timestamptz:=now();
  v_falhas integer;
begin
  if v_empresa is null or auth.uid() is null then raise exception 'Sessão autenticada obrigatória no terminal'; end if;
  if length(trim(coalesce(p_cracha,'')))=0 or coalesce(p_pin,'') !~ '^[0-9]{6,8}
    return jsonb_build_object('ok',false,'mensagem','Crachá ou PIN inválido.');
  end if;
  select f.* into v_funcionario
  from public.erp_funcionarios f
  where f.empresa_id=v_empresa and f.numero_cracha_rfid=trim(p_cracha)
  limit 1 for update;
  if not found or v_funcionario.qms_ciencia_pin_hash is null then
    return jsonb_build_object('ok',false,'mensagem','Crachá ou PIN inválido.');
  end if;
  if v_funcionario.qms_ciencia_pin_bloqueado_ate is not null and v_funcionario.qms_ciencia_pin_bloqueado_ate>v_now then
    return jsonb_build_object('ok',false,'mensagem','Acesso temporariamente bloqueado. Procure a Qualidade.');
  end if;
  if extensions.crypt(p_pin,v_funcionario.qms_ciencia_pin_hash)<>v_funcionario.qms_ciencia_pin_hash then
    v_falhas:=coalesce(v_funcionario.qms_ciencia_pin_falhas,0)+1;
    update public.erp_funcionarios
    set qms_ciencia_pin_falhas=v_falhas,
        qms_ciencia_pin_bloqueado_ate=case when v_falhas>=5 then v_now+interval '15 minutes' else null end
    where id=v_funcionario.id and empresa_id=v_empresa;
    return jsonb_build_object('ok',false,'mensagem',case when v_falhas>=5 then 'PIN bloqueado por 15 minutos. Procure a Qualidade.' else 'Crachá ou PIN inválido.' end);
  end if;
  select c.* into v_ciencia from public.erp_qms_ciencia_documentos c
  where c.id=p_ciencia_id and c.empresa_id=v_empresa and c.funcionario_id=v_funcionario.id
    and c.status in ('PENDENTE','ATRASADA')
  for update;
  if not found then return jsonb_build_object('ok',false,'mensagem','Ciência não encontrada ou já confirmada.'); end if;
  update public.erp_funcionarios set qms_ciencia_pin_falhas=0,qms_ciencia_pin_bloqueado_ate=null
  where id=v_funcionario.id and empresa_id=v_empresa;
  select u.id into v_actor from public.erp_usuarios u
  where u.auth_user_id=auth.uid() and u.empresa_id=v_empresa and u.ativo=true limit 1;
  update public.erp_qms_ciencia_documentos
  set status='LIDA',lida_em=v_now,modalidade='TERMINAL',confirmada_por=v_actor,updated_at=v_now
  where id=p_ciencia_id and empresa_id=v_empresa;
  insert into public.erp_qms_auditoria(empresa_id,entidade,entidade_id,evento,ator_id,depois)
  values(v_empresa,'ciencia_documento',p_ciencia_id,'CIENCIA_CONFIRMADA_TERMINAL',v_actor,
    jsonb_build_object('funcionario_id',v_funcionario.id,'metodo','CRACHA_PIN'));
  return jsonb_build_object('ok',true,'confirmada_em',v_now);
end;
$$;

revoke all on function public.erp_qms_listar_setores() from public,anon;
revoke all on function public.erp_qms_listar_matriz_ciencia(uuid,uuid) from public,anon;
revoke all on function public.erp_qms_distribuir_ciencia(uuid,uuid[],date) from public,anon;
revoke all on function public.erp_qms_confirmar_ciencia_usuario(uuid) from public,anon;
revoke all on function public.erp_qms_definir_pin_cracha(uuid,text) from public,anon;
revoke all on function public.erp_qms_confirmar_ciencia_cracha(uuid,text,text) from public,anon;
grant execute on function public.erp_qms_listar_setores() to authenticated;
grant execute on function public.erp_qms_listar_matriz_ciencia(uuid,uuid) to authenticated;
grant execute on function public.erp_qms_distribuir_ciencia(uuid,uuid[],date) to authenticated;
grant execute on function public.erp_qms_confirmar_ciencia_usuario(uuid) to authenticated;
grant execute on function public.erp_qms_definir_pin_cracha(uuid,text) to authenticated;
grant execute on function public.erp_qms_confirmar_ciencia_cracha(uuid,text,text) to authenticated;

commit;
 then
    return jsonb_build_object('ok',false,'mensagem','Crachá ou PIN inválido.');
  end if;
  select f.* into v_funcionario
  from public.erp_funcionarios f
  where f.empresa_id=v_empresa and f.numero_cracha_rfid=trim(p_cracha)
  limit 1 for update;
  if not found or v_funcionario.qms_ciencia_pin_hash is null then
    return jsonb_build_object('ok',false,'mensagem','Crachá ou PIN inválido.');
  end if;
  if v_funcionario.qms_ciencia_pin_bloqueado_ate is not null and v_funcionario.qms_ciencia_pin_bloqueado_ate>v_now then
    return jsonb_build_object('ok',false,'mensagem','Acesso temporariamente bloqueado. Procure a Qualidade.');
  end if;
  if extensions.crypt(p_pin,v_funcionario.qms_ciencia_pin_hash)<>v_funcionario.qms_ciencia_pin_hash then
    v_falhas:=coalesce(v_funcionario.qms_ciencia_pin_falhas,0)+1;
    update public.erp_funcionarios
    set qms_ciencia_pin_falhas=v_falhas,
        qms_ciencia_pin_bloqueado_ate=case when v_falhas>=5 then v_now+interval '15 minutes' else null end
    where id=v_funcionario.id and empresa_id=v_empresa;
    return jsonb_build_object('ok',false,'mensagem',case when v_falhas>=5 then 'PIN bloqueado por 15 minutos. Procure a Qualidade.' else 'Crachá ou PIN inválido.' end);
  end if;
  select c.* into v_ciencia from public.erp_qms_ciencia_documentos c
  where c.id=p_ciencia_id and c.empresa_id=v_empresa and c.funcionario_id=v_funcionario.id
    and c.status in ('PENDENTE','ATRASADA')
  for update;
  if not found then return jsonb_build_object('ok',false,'mensagem','Ciência não encontrada ou já confirmada.'); end if;
  update public.erp_funcionarios set qms_ciencia_pin_falhas=0,qms_ciencia_pin_bloqueado_ate=null
  where id=v_funcionario.id and empresa_id=v_empresa;
  select u.id into v_actor from public.erp_usuarios u
  where u.auth_user_id=auth.uid() and u.empresa_id=v_empresa and u.ativo=true limit 1;
  update public.erp_qms_ciencia_documentos
  set status='LIDA',lida_em=v_now,modalidade='TERMINAL',confirmada_por=v_actor,updated_at=v_now
  where id=p_ciencia_id and empresa_id=v_empresa;
  insert into public.erp_qms_auditoria(empresa_id,entidade,entidade_id,evento,ator_id,depois)
  values(v_empresa,'ciencia_documento',p_ciencia_id,'CIENCIA_CONFIRMADA_TERMINAL',v_actor,
    jsonb_build_object('funcionario_id',v_funcionario.id,'metodo','CRACHA_PIN'));
  return jsonb_build_object('ok',true,'confirmada_em',v_now);
end;
$$;

revoke all on function public.erp_qms_listar_setores() from public,anon;
revoke all on function public.erp_qms_listar_matriz_ciencia(uuid,uuid) from public,anon;
revoke all on function public.erp_qms_distribuir_ciencia(uuid,uuid[],date) from public,anon;
revoke all on function public.erp_qms_confirmar_ciencia_usuario(uuid) from public,anon;
revoke all on function public.erp_qms_definir_pin_cracha(uuid,text) from public,anon;
revoke all on function public.erp_qms_confirmar_ciencia_cracha(uuid,text,text) from public,anon;
grant execute on function public.erp_qms_listar_setores() to authenticated;
grant execute on function public.erp_qms_listar_matriz_ciencia(uuid,uuid) to authenticated;
grant execute on function public.erp_qms_distribuir_ciencia(uuid,uuid[],date) to authenticated;
grant execute on function public.erp_qms_confirmar_ciencia_usuario(uuid) to authenticated;
grant execute on function public.erp_qms_definir_pin_cracha(uuid,text) to authenticated;
grant execute on function public.erp_qms_confirmar_ciencia_cracha(uuid,text,text) to authenticated;

commit;
 then raise exception 'O PIN deve conter de 6 a 8 dígitos'; end if;
  select u.id into v_actor from public.erp_usuarios u
  where u.auth_user_id=auth.uid() and u.empresa_id=v_empresa and u.ativo=true limit 1;
  select u.nivel_admin into v_nivel from public.erp_usuarios u
    where u.auth_user_id=auth.uid() and u.empresa_id=v_empresa and u.ativo=true limit 1;
  if not public.erp_is_master() and coalesce(v_nivel,999)>1 and not public.erp_has_permission('qualidade_documentos.liberar') then
    raise exception 'Sem permissão para provisionar PIN de ciência';
  end if;
  update public.erp_funcionarios
  set qms_ciencia_pin_hash=extensions.crypt(p_pin,extensions.gen_salt('bf')),
      qms_ciencia_pin_falhas=0,qms_ciencia_pin_bloqueado_ate=null,updated_at=now(),atualizado_em=now()
  where id=p_funcionario_id and empresa_id=v_empresa;
  if not found then raise exception 'Funcionário não encontrado nesta empresa'; end if;
  insert into public.erp_qms_auditoria(empresa_id,entidade,entidade_id,evento,ator_id,depois)
  values(v_empresa,'funcionario',p_funcionario_id,'PIN_CIENCIA_PROVISIONADO',v_actor,jsonb_build_object('metodo','HASH_BCRYPT'));
  return jsonb_build_object('ok',true);
end;
$$;

create or replace function public.erp_qms_confirmar_ciencia_cracha(p_ciencia_id uuid,p_cracha text,p_pin text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_empresa uuid:=public.erp_current_empresa_id();
  v_funcionario public.erp_funcionarios%rowtype;
  v_ciencia public.erp_qms_ciencia_documentos%rowtype;
  v_actor uuid;
  v_now timestamptz:=now();
  v_falhas integer;
begin
  if v_empresa is null or auth.uid() is null then raise exception 'Sessão autenticada obrigatória no terminal'; end if;
  if length(trim(coalesce(p_cracha,'')))=0 or p_pin !~ '^[0-9]{6,8}$' then
    return jsonb_build_object('ok',false,'mensagem','Crachá ou PIN inválido.');
  end if;
  select f.* into v_funcionario
  from public.erp_funcionarios f
  where f.empresa_id=v_empresa and f.numero_cracha_rfid=trim(p_cracha)
    and coalesce(f.status_colaborador,f.status,'ATIVO') not in ('INATIVO','DESLIGADO','DEMITIDO')
  limit 1 for update;
  if not found or v_funcionario.qms_ciencia_pin_hash is null then
    return jsonb_build_object('ok',false,'mensagem','Crachá ou PIN inválido.');
  end if;
  if v_funcionario.qms_ciencia_pin_bloqueado_ate is not null and v_funcionario.qms_ciencia_pin_bloqueado_ate>v_now then
    return jsonb_build_object('ok',false,'mensagem','Acesso temporariamente bloqueado. Procure a Qualidade.');
  end if;
  if extensions.crypt(p_pin,v_funcionario.qms_ciencia_pin_hash)<>v_funcionario.qms_ciencia_pin_hash then
    v_falhas:=coalesce(v_funcionario.qms_ciencia_pin_falhas,0)+1;
    update public.erp_funcionarios
    set qms_ciencia_pin_falhas=v_falhas,
        qms_ciencia_pin_bloqueado_ate=case when v_falhas>=5 then v_now+interval '15 minutes' else null end
    where id=v_funcionario.id and empresa_id=v_empresa;
    return jsonb_build_object('ok',false,'mensagem',case when v_falhas>=5 then 'PIN bloqueado por 15 minutos. Procure a Qualidade.' else 'Crachá ou PIN inválido.' end);
  end if;
  select c.* into v_ciencia from public.erp_qms_ciencia_documentos c
  where c.id=p_ciencia_id and c.empresa_id=v_empresa and c.funcionario_id=v_funcionario.id
    and c.status in ('PENDENTE','ATRASADA')
  for update;
  if not found then return jsonb_build_object('ok',false,'mensagem','Ciência não encontrada ou já confirmada.'); end if;
  update public.erp_funcionarios set qms_ciencia_pin_falhas=0,qms_ciencia_pin_bloqueado_ate=null
  where id=v_funcionario.id and empresa_id=v_empresa;
  select u.id into v_actor from public.erp_usuarios u
  where u.auth_user_id=auth.uid() and u.empresa_id=v_empresa and u.ativo=true limit 1;
  update public.erp_qms_ciencia_documentos
  set status='LIDA',lida_em=v_now,modalidade='TERMINAL',confirmada_por=v_actor,updated_at=v_now
  where id=p_ciencia_id and empresa_id=v_empresa;
  insert into public.erp_qms_auditoria(empresa_id,entidade,entidade_id,evento,ator_id,depois)
  values(v_empresa,'ciencia_documento',p_ciencia_id,'CIENCIA_CONFIRMADA_TERMINAL',v_actor,
    jsonb_build_object('funcionario_id',v_funcionario.id,'metodo','CRACHA_PIN'));
  return jsonb_build_object('ok',true,'confirmada_em',v_now);
end;
$$;

revoke all on function public.erp_qms_listar_setores() from public,anon;
revoke all on function public.erp_qms_listar_matriz_ciencia(uuid,uuid) from public,anon;
revoke all on function public.erp_qms_distribuir_ciencia(uuid,uuid[],date) from public,anon;
revoke all on function public.erp_qms_confirmar_ciencia_usuario(uuid) from public,anon;
revoke all on function public.erp_qms_definir_pin_cracha(uuid,text) from public,anon;
revoke all on function public.erp_qms_confirmar_ciencia_cracha(uuid,text,text) from public,anon;
grant execute on function public.erp_qms_listar_setores() to authenticated;
grant execute on function public.erp_qms_listar_matriz_ciencia(uuid,uuid) to authenticated;
grant execute on function public.erp_qms_distribuir_ciencia(uuid,uuid[],date) to authenticated;
grant execute on function public.erp_qms_confirmar_ciencia_usuario(uuid) to authenticated;
grant execute on function public.erp_qms_definir_pin_cracha(uuid,text) to authenticated;
grant execute on function public.erp_qms_confirmar_ciencia_cracha(uuid,text,text) to authenticated;

commit;
 then raise exception 'O PIN deve conter de 6 a 8 dígitos'; end if;
  select u.id into v_actor from public.erp_usuarios u
  where u.auth_user_id=auth.uid() and u.empresa_id=v_empresa and u.ativo=true limit 1;
  select u.nivel_admin into v_nivel from public.erp_usuarios u
    where u.auth_user_id=auth.uid() and u.empresa_id=v_empresa and u.ativo=true limit 1;
  if not public.erp_is_master() and coalesce(v_nivel,999)>1 and not public.erp_has_permission('qualidade_documentos.liberar') then
    raise exception 'Sem permissão para provisionar PIN de ciência';
  end if;
  update public.erp_funcionarios
  set qms_ciencia_pin_hash=extensions.crypt(p_pin,extensions.gen_salt('bf')),
      qms_ciencia_pin_falhas=0,qms_ciencia_pin_bloqueado_ate=null,updated_at=now(),atualizado_em=now()
  where id=p_funcionario_id and empresa_id=v_empresa;
  if not found then raise exception 'Funcionário não encontrado nesta empresa'; end if;
  insert into public.erp_qms_auditoria(empresa_id,entidade,entidade_id,evento,ator_id,depois)
  values(v_empresa,'funcionario',p_funcionario_id,'PIN_CIENCIA_PROVISIONADO',v_actor,jsonb_build_object('metodo','HASH_BCRYPT'));
  return jsonb_build_object('ok',true);
end;
$$;

create or replace function public.erp_qms_confirmar_ciencia_cracha(p_ciencia_id uuid,p_cracha text,p_pin text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_empresa uuid:=public.erp_current_empresa_id();
  v_funcionario public.erp_funcionarios%rowtype;
  v_ciencia public.erp_qms_ciencia_documentos%rowtype;
  v_actor uuid;
  v_now timestamptz:=now();
  v_falhas integer;
begin
  if v_empresa is null or auth.uid() is null then raise exception 'Sessão autenticada obrigatória no terminal'; end if;
  if length(trim(coalesce(p_cracha,'')))=0 or coalesce(p_pin,'') !~ '^[0-9]{6,8} then
    return jsonb_build_object('ok',false,'mensagem','Crachá ou PIN inválido.');
  end if;
  select f.* into v_funcionario
  from public.erp_funcionarios f
  where f.empresa_id=v_empresa and f.numero_cracha_rfid=trim(p_cracha)
  limit 1 for update;
  if not found or v_funcionario.qms_ciencia_pin_hash is null then
    return jsonb_build_object('ok',false,'mensagem','Crachá ou PIN inválido.');
  end if;
  if v_funcionario.qms_ciencia_pin_bloqueado_ate is not null and v_funcionario.qms_ciencia_pin_bloqueado_ate>v_now then
    return jsonb_build_object('ok',false,'mensagem','Acesso temporariamente bloqueado. Procure a Qualidade.');
  end if;
  if extensions.crypt(p_pin,v_funcionario.qms_ciencia_pin_hash)<>v_funcionario.qms_ciencia_pin_hash then
    v_falhas:=coalesce(v_funcionario.qms_ciencia_pin_falhas,0)+1;
    update public.erp_funcionarios
    set qms_ciencia_pin_falhas=v_falhas,
        qms_ciencia_pin_bloqueado_ate=case when v_falhas>=5 then v_now+interval '15 minutes' else null end
    where id=v_funcionario.id and empresa_id=v_empresa;
    return jsonb_build_object('ok',false,'mensagem',case when v_falhas>=5 then 'PIN bloqueado por 15 minutos. Procure a Qualidade.' else 'Crachá ou PIN inválido.' end);
  end if;
  select c.* into v_ciencia from public.erp_qms_ciencia_documentos c
  where c.id=p_ciencia_id and c.empresa_id=v_empresa and c.funcionario_id=v_funcionario.id
    and c.status in ('PENDENTE','ATRASADA')
  for update;
  if not found then return jsonb_build_object('ok',false,'mensagem','Ciência não encontrada ou já confirmada.'); end if;
  update public.erp_funcionarios set qms_ciencia_pin_falhas=0,qms_ciencia_pin_bloqueado_ate=null
  where id=v_funcionario.id and empresa_id=v_empresa;
  select u.id into v_actor from public.erp_usuarios u
  where u.auth_user_id=auth.uid() and u.empresa_id=v_empresa and u.ativo=true limit 1;
  update public.erp_qms_ciencia_documentos
  set status='LIDA',lida_em=v_now,modalidade='TERMINAL',confirmada_por=v_actor,updated_at=v_now
  where id=p_ciencia_id and empresa_id=v_empresa;
  insert into public.erp_qms_auditoria(empresa_id,entidade,entidade_id,evento,ator_id,depois)
  values(v_empresa,'ciencia_documento',p_ciencia_id,'CIENCIA_CONFIRMADA_TERMINAL',v_actor,
    jsonb_build_object('funcionario_id',v_funcionario.id,'metodo','CRACHA_PIN'));
  return jsonb_build_object('ok',true,'confirmada_em',v_now);
end;
$$;

revoke all on function public.erp_qms_listar_setores() from public,anon;
revoke all on function public.erp_qms_listar_matriz_ciencia(uuid,uuid) from public,anon;
revoke all on function public.erp_qms_distribuir_ciencia(uuid,uuid[],date) from public,anon;
revoke all on function public.erp_qms_confirmar_ciencia_usuario(uuid) from public,anon;
revoke all on function public.erp_qms_definir_pin_cracha(uuid,text) from public,anon;
revoke all on function public.erp_qms_confirmar_ciencia_cracha(uuid,text,text) from public,anon;
grant execute on function public.erp_qms_listar_setores() to authenticated;
grant execute on function public.erp_qms_listar_matriz_ciencia(uuid,uuid) to authenticated;
grant execute on function public.erp_qms_distribuir_ciencia(uuid,uuid[],date) to authenticated;
grant execute on function public.erp_qms_confirmar_ciencia_usuario(uuid) to authenticated;
grant execute on function public.erp_qms_definir_pin_cracha(uuid,text) to authenticated;
grant execute on function public.erp_qms_confirmar_ciencia_cracha(uuid,text,text) to authenticated;

commit;
 then
    return jsonb_build_object('ok',false,'mensagem','Crachá ou PIN inválido.');
  end if;
  select f.* into v_funcionario
  from public.erp_funcionarios f
  where f.empresa_id=v_empresa and f.numero_cracha_rfid=trim(p_cracha)
  limit 1 for update;
  if not found or v_funcionario.qms_ciencia_pin_hash is null then
    return jsonb_build_object('ok',false,'mensagem','Crachá ou PIN inválido.');
  end if;
  if v_funcionario.qms_ciencia_pin_bloqueado_ate is not null and v_funcionario.qms_ciencia_pin_bloqueado_ate>v_now then
    return jsonb_build_object('ok',false,'mensagem','Acesso temporariamente bloqueado. Procure a Qualidade.');
  end if;
  if extensions.crypt(p_pin,v_funcionario.qms_ciencia_pin_hash)<>v_funcionario.qms_ciencia_pin_hash then
    v_falhas:=coalesce(v_funcionario.qms_ciencia_pin_falhas,0)+1;
    update public.erp_funcionarios
    set qms_ciencia_pin_falhas=v_falhas,
        qms_ciencia_pin_bloqueado_ate=case when v_falhas>=5 then v_now+interval '15 minutes' else null end
    where id=v_funcionario.id and empresa_id=v_empresa;
    return jsonb_build_object('ok',false,'mensagem',case when v_falhas>=5 then 'PIN bloqueado por 15 minutos. Procure a Qualidade.' else 'Crachá ou PIN inválido.' end);
  end if;
  select c.* into v_ciencia from public.erp_qms_ciencia_documentos c
  where c.id=p_ciencia_id and c.empresa_id=v_empresa and c.funcionario_id=v_funcionario.id
    and c.status in ('PENDENTE','ATRASADA')
  for update;
  if not found then return jsonb_build_object('ok',false,'mensagem','Ciência não encontrada ou já confirmada.'); end if;
  update public.erp_funcionarios set qms_ciencia_pin_falhas=0,qms_ciencia_pin_bloqueado_ate=null
  where id=v_funcionario.id and empresa_id=v_empresa;
  select u.id into v_actor from public.erp_usuarios u
  where u.auth_user_id=auth.uid() and u.empresa_id=v_empresa and u.ativo=true limit 1;
  update public.erp_qms_ciencia_documentos
  set status='LIDA',lida_em=v_now,modalidade='TERMINAL',confirmada_por=v_actor,updated_at=v_now
  where id=p_ciencia_id and empresa_id=v_empresa;
  insert into public.erp_qms_auditoria(empresa_id,entidade,entidade_id,evento,ator_id,depois)
  values(v_empresa,'ciencia_documento',p_ciencia_id,'CIENCIA_CONFIRMADA_TERMINAL',v_actor,
    jsonb_build_object('funcionario_id',v_funcionario.id,'metodo','CRACHA_PIN'));
  return jsonb_build_object('ok',true,'confirmada_em',v_now);
end;
$$;

revoke all on function public.erp_qms_listar_setores() from public,anon;
revoke all on function public.erp_qms_listar_matriz_ciencia(uuid,uuid) from public,anon;
revoke all on function public.erp_qms_distribuir_ciencia(uuid,uuid[],date) from public,anon;
revoke all on function public.erp_qms_confirmar_ciencia_usuario(uuid) from public,anon;
revoke all on function public.erp_qms_definir_pin_cracha(uuid,text) from public,anon;
revoke all on function public.erp_qms_confirmar_ciencia_cracha(uuid,text,text) from public,anon;
grant execute on function public.erp_qms_listar_setores() to authenticated;
grant execute on function public.erp_qms_listar_matriz_ciencia(uuid,uuid) to authenticated;
grant execute on function public.erp_qms_distribuir_ciencia(uuid,uuid[],date) to authenticated;
grant execute on function public.erp_qms_confirmar_ciencia_usuario(uuid) to authenticated;
grant execute on function public.erp_qms_definir_pin_cracha(uuid,text) to authenticated;
grant execute on function public.erp_qms_confirmar_ciencia_cracha(uuid,text,text) to authenticated;

commit;
 then
    return jsonb_build_object('ok',false,'mensagem','Crachá ou PIN inválido.');
  end if;
  select f.* into v_funcionario
  from public.erp_funcionarios f
  where f.empresa_id=v_empresa and f.numero_cracha_rfid=trim(p_cracha)
  limit 1 for update;
  if not found or v_funcionario.qms_ciencia_pin_hash is null then
    return jsonb_build_object('ok',false,'mensagem','Crachá ou PIN inválido.');
  end if;
  if v_funcionario.qms_ciencia_pin_bloqueado_ate is not null and v_funcionario.qms_ciencia_pin_bloqueado_ate>v_now then
    return jsonb_build_object('ok',false,'mensagem','Acesso temporariamente bloqueado. Procure a Qualidade.');
  end if;
  if extensions.crypt(p_pin,v_funcionario.qms_ciencia_pin_hash)<>v_funcionario.qms_ciencia_pin_hash then
    v_falhas:=coalesce(v_funcionario.qms_ciencia_pin_falhas,0)+1;
    update public.erp_funcionarios
    set qms_ciencia_pin_falhas=v_falhas,
        qms_ciencia_pin_bloqueado_ate=case when v_falhas>=5 then v_now+interval '15 minutes' else null end
    where id=v_funcionario.id and empresa_id=v_empresa;
    return jsonb_build_object('ok',false,'mensagem',case when v_falhas>=5 then 'PIN bloqueado por 15 minutos. Procure a Qualidade.' else 'Crachá ou PIN inválido.' end);
  end if;
  select c.* into v_ciencia from public.erp_qms_ciencia_documentos c
  where c.id=p_ciencia_id and c.empresa_id=v_empresa and c.funcionario_id=v_funcionario.id
    and c.status in ('PENDENTE','ATRASADA')
  for update;
  if not found then return jsonb_build_object('ok',false,'mensagem','Ciência não encontrada ou já confirmada.'); end if;
  update public.erp_funcionarios set qms_ciencia_pin_falhas=0,qms_ciencia_pin_bloqueado_ate=null
  where id=v_funcionario.id and empresa_id=v_empresa;
  select u.id into v_actor from public.erp_usuarios u
  where u.auth_user_id=auth.uid() and u.empresa_id=v_empresa and u.ativo=true limit 1;
  update public.erp_qms_ciencia_documentos
  set status='LIDA',lida_em=v_now,modalidade='TERMINAL',confirmada_por=v_actor,updated_at=v_now
  where id=p_ciencia_id and empresa_id=v_empresa;
  insert into public.erp_qms_auditoria(empresa_id,entidade,entidade_id,evento,ator_id,depois)
  values(v_empresa,'ciencia_documento',p_ciencia_id,'CIENCIA_CONFIRMADA_TERMINAL',v_actor,
    jsonb_build_object('funcionario_id',v_funcionario.id,'metodo','CRACHA_PIN'));
  return jsonb_build_object('ok',true,'confirmada_em',v_now);
end;
$$;

revoke all on function public.erp_qms_listar_setores() from public,anon;
revoke all on function public.erp_qms_listar_matriz_ciencia(uuid,uuid) from public,anon;
revoke all on function public.erp_qms_distribuir_ciencia(uuid,uuid[],date) from public,anon;
revoke all on function public.erp_qms_confirmar_ciencia_usuario(uuid) from public,anon;
revoke all on function public.erp_qms_definir_pin_cracha(uuid,text) from public,anon;
revoke all on function public.erp_qms_confirmar_ciencia_cracha(uuid,text,text) from public,anon;
grant execute on function public.erp_qms_listar_setores() to authenticated;
grant execute on function public.erp_qms_listar_matriz_ciencia(uuid,uuid) to authenticated;
grant execute on function public.erp_qms_distribuir_ciencia(uuid,uuid[],date) to authenticated;
grant execute on function public.erp_qms_confirmar_ciencia_usuario(uuid) to authenticated;
grant execute on function public.erp_qms_definir_pin_cracha(uuid,text) to authenticated;
grant execute on function public.erp_qms_confirmar_ciencia_cracha(uuid,text,text) to authenticated;

commit;
 then
    return jsonb_build_object('ok',false,'mensagem','Crachá ou PIN inválido.');
  end if;
  select f.* into v_funcionario
  from public.erp_funcionarios f
  where f.empresa_id=v_empresa and f.numero_cracha_rfid=trim(p_cracha)
  limit 1 for update;
  if not found or v_funcionario.qms_ciencia_pin_hash is null then
    return jsonb_build_object('ok',false,'mensagem','Crachá ou PIN inválido.');
  end if;
  if v_funcionario.qms_ciencia_pin_bloqueado_ate is not null and v_funcionario.qms_ciencia_pin_bloqueado_ate>v_now then
    return jsonb_build_object('ok',false,'mensagem','Acesso temporariamente bloqueado. Procure a Qualidade.');
  end if;
  if extensions.crypt(p_pin,v_funcionario.qms_ciencia_pin_hash)<>v_funcionario.qms_ciencia_pin_hash then
    v_falhas:=coalesce(v_funcionario.qms_ciencia_pin_falhas,0)+1;
    update public.erp_funcionarios
    set qms_ciencia_pin_falhas=v_falhas,
        qms_ciencia_pin_bloqueado_ate=case when v_falhas>=5 then v_now+interval '15 minutes' else null end
    where id=v_funcionario.id and empresa_id=v_empresa;
    return jsonb_build_object('ok',false,'mensagem',case when v_falhas>=5 then 'PIN bloqueado por 15 minutos. Procure a Qualidade.' else 'Crachá ou PIN inválido.' end);
  end if;
  select c.* into v_ciencia from public.erp_qms_ciencia_documentos c
  where c.id=p_ciencia_id and c.empresa_id=v_empresa and c.funcionario_id=v_funcionario.id
    and c.status in ('PENDENTE','ATRASADA')
  for update;
  if not found then return jsonb_build_object('ok',false,'mensagem','Ciência não encontrada ou já confirmada.'); end if;
  update public.erp_funcionarios set qms_ciencia_pin_falhas=0,qms_ciencia_pin_bloqueado_ate=null
  where id=v_funcionario.id and empresa_id=v_empresa;
  select u.id into v_actor from public.erp_usuarios u
  where u.auth_user_id=auth.uid() and u.empresa_id=v_empresa and u.ativo=true limit 1;
  update public.erp_qms_ciencia_documentos
  set status='LIDA',lida_em=v_now,modalidade='TERMINAL',confirmada_por=v_actor,updated_at=v_now
  where id=p_ciencia_id and empresa_id=v_empresa;
  insert into public.erp_qms_auditoria(empresa_id,entidade,entidade_id,evento,ator_id,depois)
  values(v_empresa,'ciencia_documento',p_ciencia_id,'CIENCIA_CONFIRMADA_TERMINAL',v_actor,
    jsonb_build_object('funcionario_id',v_funcionario.id,'metodo','CRACHA_PIN'));
  return jsonb_build_object('ok',true,'confirmada_em',v_now);
end;
$$;

revoke all on function public.erp_qms_listar_setores() from public,anon;
revoke all on function public.erp_qms_listar_matriz_ciencia(uuid,uuid) from public,anon;
revoke all on function public.erp_qms_distribuir_ciencia(uuid,uuid[],date) from public,anon;
revoke all on function public.erp_qms_confirmar_ciencia_usuario(uuid) from public,anon;
revoke all on function public.erp_qms_definir_pin_cracha(uuid,text) from public,anon;
revoke all on function public.erp_qms_confirmar_ciencia_cracha(uuid,text,text) from public,anon;
grant execute on function public.erp_qms_listar_setores() to authenticated;
grant execute on function public.erp_qms_listar_matriz_ciencia(uuid,uuid) to authenticated;
grant execute on function public.erp_qms_distribuir_ciencia(uuid,uuid[],date) to authenticated;
grant execute on function public.erp_qms_confirmar_ciencia_usuario(uuid) to authenticated;
grant execute on function public.erp_qms_definir_pin_cracha(uuid,text) to authenticated;
grant execute on function public.erp_qms_confirmar_ciencia_cracha(uuid,text,text) to authenticated;

commit;
 then raise exception 'O PIN deve conter de 6 a 8 dígitos'; end if;
  select u.id into v_actor from public.erp_usuarios u
  where u.auth_user_id=auth.uid() and u.empresa_id=v_empresa and u.ativo=true limit 1;
  select u.nivel_admin into v_nivel from public.erp_usuarios u
    where u.auth_user_id=auth.uid() and u.empresa_id=v_empresa and u.ativo=true limit 1;
  if not public.erp_is_master() and coalesce(v_nivel,999)>1 and not public.erp_has_permission('qualidade_documentos.liberar') then
    raise exception 'Sem permissão para provisionar PIN de ciência';
  end if;
  update public.erp_funcionarios
  set qms_ciencia_pin_hash=extensions.crypt(p_pin,extensions.gen_salt('bf')),
      qms_ciencia_pin_falhas=0,qms_ciencia_pin_bloqueado_ate=null,updated_at=now(),atualizado_em=now()
  where id=p_funcionario_id and empresa_id=v_empresa;
  if not found then raise exception 'Funcionário não encontrado nesta empresa'; end if;
  insert into public.erp_qms_auditoria(empresa_id,entidade,entidade_id,evento,ator_id,depois)
  values(v_empresa,'funcionario',p_funcionario_id,'PIN_CIENCIA_PROVISIONADO',v_actor,jsonb_build_object('metodo','HASH_BCRYPT'));
  return jsonb_build_object('ok',true);
end;
$$;

create or replace function public.erp_qms_confirmar_ciencia_cracha(p_ciencia_id uuid,p_cracha text,p_pin text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_empresa uuid:=public.erp_current_empresa_id();
  v_funcionario public.erp_funcionarios%rowtype;
  v_ciencia public.erp_qms_ciencia_documentos%rowtype;
  v_actor uuid;
  v_now timestamptz:=now();
  v_falhas integer;
begin
  if v_empresa is null or auth.uid() is null then raise exception 'Sessão autenticada obrigatória no terminal'; end if;
  if length(trim(coalesce(p_cracha,'')))=0 or p_pin !~ '^[0-9]{6,8}$' then
    return jsonb_build_object('ok',false,'mensagem','Crachá ou PIN inválido.');
  end if;
  select f.* into v_funcionario
  from public.erp_funcionarios f
  where f.empresa_id=v_empresa and f.numero_cracha_rfid=trim(p_cracha)
    and coalesce(f.status_colaborador,f.status,'ATIVO') not in ('INATIVO','DESLIGADO','DEMITIDO')
  limit 1 for update;
  if not found or v_funcionario.qms_ciencia_pin_hash is null then
    return jsonb_build_object('ok',false,'mensagem','Crachá ou PIN inválido.');
  end if;
  if v_funcionario.qms_ciencia_pin_bloqueado_ate is not null and v_funcionario.qms_ciencia_pin_bloqueado_ate>v_now then
    return jsonb_build_object('ok',false,'mensagem','Acesso temporariamente bloqueado. Procure a Qualidade.');
  end if;
  if extensions.crypt(p_pin,v_funcionario.qms_ciencia_pin_hash)<>v_funcionario.qms_ciencia_pin_hash then
    v_falhas:=coalesce(v_funcionario.qms_ciencia_pin_falhas,0)+1;
    update public.erp_funcionarios
    set qms_ciencia_pin_falhas=v_falhas,
        qms_ciencia_pin_bloqueado_ate=case when v_falhas>=5 then v_now+interval '15 minutes' else null end
    where id=v_funcionario.id and empresa_id=v_empresa;
    return jsonb_build_object('ok',false,'mensagem',case when v_falhas>=5 then 'PIN bloqueado por 15 minutos. Procure a Qualidade.' else 'Crachá ou PIN inválido.' end);
  end if;
  select c.* into v_ciencia from public.erp_qms_ciencia_documentos c
  where c.id=p_ciencia_id and c.empresa_id=v_empresa and c.funcionario_id=v_funcionario.id
    and c.status in ('PENDENTE','ATRASADA')
  for update;
  if not found then return jsonb_build_object('ok',false,'mensagem','Ciência não encontrada ou já confirmada.'); end if;
  update public.erp_funcionarios set qms_ciencia_pin_falhas=0,qms_ciencia_pin_bloqueado_ate=null
  where id=v_funcionario.id and empresa_id=v_empresa;
  select u.id into v_actor from public.erp_usuarios u
  where u.auth_user_id=auth.uid() and u.empresa_id=v_empresa and u.ativo=true limit 1;
  update public.erp_qms_ciencia_documentos
  set status='LIDA',lida_em=v_now,modalidade='TERMINAL',confirmada_por=v_actor,updated_at=v_now
  where id=p_ciencia_id and empresa_id=v_empresa;
  insert into public.erp_qms_auditoria(empresa_id,entidade,entidade_id,evento,ator_id,depois)
  values(v_empresa,'ciencia_documento',p_ciencia_id,'CIENCIA_CONFIRMADA_TERMINAL',v_actor,
    jsonb_build_object('funcionario_id',v_funcionario.id,'metodo','CRACHA_PIN'));
  return jsonb_build_object('ok',true,'confirmada_em',v_now);
end;
$$;

revoke all on function public.erp_qms_listar_setores() from public,anon;
revoke all on function public.erp_qms_listar_matriz_ciencia(uuid,uuid) from public,anon;
revoke all on function public.erp_qms_distribuir_ciencia(uuid,uuid[],date) from public,anon;
revoke all on function public.erp_qms_confirmar_ciencia_usuario(uuid) from public,anon;
revoke all on function public.erp_qms_definir_pin_cracha(uuid,text) from public,anon;
revoke all on function public.erp_qms_confirmar_ciencia_cracha(uuid,text,text) from public,anon;
grant execute on function public.erp_qms_listar_setores() to authenticated;
grant execute on function public.erp_qms_listar_matriz_ciencia(uuid,uuid) to authenticated;
grant execute on function public.erp_qms_distribuir_ciencia(uuid,uuid[],date) to authenticated;
grant execute on function public.erp_qms_confirmar_ciencia_usuario(uuid) to authenticated;
grant execute on function public.erp_qms_definir_pin_cracha(uuid,text) to authenticated;
grant execute on function public.erp_qms_confirmar_ciencia_cracha(uuid,text,text) to authenticated;

commit;
 then raise exception 'O PIN deve conter de 6 a 8 dígitos'; end if;
  select u.id into v_actor from public.erp_usuarios u
  where u.auth_user_id=auth.uid() and u.empresa_id=v_empresa and u.ativo=true limit 1;
  select u.nivel_admin into v_nivel from public.erp_usuarios u
    where u.auth_user_id=auth.uid() and u.empresa_id=v_empresa and u.ativo=true limit 1;
  if not public.erp_is_master() and coalesce(v_nivel,999)>1 and not public.erp_has_permission('qualidade_documentos.liberar') then
    raise exception 'Sem permissão para provisionar PIN de ciência';
  end if;
  update public.erp_funcionarios
  set qms_ciencia_pin_hash=extensions.crypt(p_pin,extensions.gen_salt('bf')),
      qms_ciencia_pin_falhas=0,qms_ciencia_pin_bloqueado_ate=null,updated_at=now(),atualizado_em=now()
  where id=p_funcionario_id and empresa_id=v_empresa;
  if not found then raise exception 'Funcionário não encontrado nesta empresa'; end if;
  insert into public.erp_qms_auditoria(empresa_id,entidade,entidade_id,evento,ator_id,depois)
  values(v_empresa,'funcionario',p_funcionario_id,'PIN_CIENCIA_PROVISIONADO',v_actor,jsonb_build_object('metodo','HASH_BCRYPT'));
  return jsonb_build_object('ok',true);
end;
$$;

create or replace function public.erp_qms_confirmar_ciencia_cracha(p_ciencia_id uuid,p_cracha text,p_pin text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_empresa uuid:=public.erp_current_empresa_id();
  v_funcionario public.erp_funcionarios%rowtype;
  v_ciencia public.erp_qms_ciencia_documentos%rowtype;
  v_actor uuid;
  v_now timestamptz:=now();
  v_falhas integer;
begin
  if v_empresa is null or auth.uid() is null then raise exception 'Sessão autenticada obrigatória no terminal'; end if;
  if length(trim(coalesce(p_cracha,'')))=0 or coalesce(p_pin,'') !~ '^[0-9]{6,8} then
    return jsonb_build_object('ok',false,'mensagem','Crachá ou PIN inválido.');
  end if;
  select f.* into v_funcionario
  from public.erp_funcionarios f
  where f.empresa_id=v_empresa and f.numero_cracha_rfid=trim(p_cracha)
  limit 1 for update;
  if not found or v_funcionario.qms_ciencia_pin_hash is null then
    return jsonb_build_object('ok',false,'mensagem','Crachá ou PIN inválido.');
  end if;
  if v_funcionario.qms_ciencia_pin_bloqueado_ate is not null and v_funcionario.qms_ciencia_pin_bloqueado_ate>v_now then
    return jsonb_build_object('ok',false,'mensagem','Acesso temporariamente bloqueado. Procure a Qualidade.');
  end if;
  if extensions.crypt(p_pin,v_funcionario.qms_ciencia_pin_hash)<>v_funcionario.qms_ciencia_pin_hash then
    v_falhas:=coalesce(v_funcionario.qms_ciencia_pin_falhas,0)+1;
    update public.erp_funcionarios
    set qms_ciencia_pin_falhas=v_falhas,
        qms_ciencia_pin_bloqueado_ate=case when v_falhas>=5 then v_now+interval '15 minutes' else null end
    where id=v_funcionario.id and empresa_id=v_empresa;
    return jsonb_build_object('ok',false,'mensagem',case when v_falhas>=5 then 'PIN bloqueado por 15 minutos. Procure a Qualidade.' else 'Crachá ou PIN inválido.' end);
  end if;
  select c.* into v_ciencia from public.erp_qms_ciencia_documentos c
  where c.id=p_ciencia_id and c.empresa_id=v_empresa and c.funcionario_id=v_funcionario.id
    and c.status in ('PENDENTE','ATRASADA')
  for update;
  if not found then return jsonb_build_object('ok',false,'mensagem','Ciência não encontrada ou já confirmada.'); end if;
  update public.erp_funcionarios set qms_ciencia_pin_falhas=0,qms_ciencia_pin_bloqueado_ate=null
  where id=v_funcionario.id and empresa_id=v_empresa;
  select u.id into v_actor from public.erp_usuarios u
  where u.auth_user_id=auth.uid() and u.empresa_id=v_empresa and u.ativo=true limit 1;
  update public.erp_qms_ciencia_documentos
  set status='LIDA',lida_em=v_now,modalidade='TERMINAL',confirmada_por=v_actor,updated_at=v_now
  where id=p_ciencia_id and empresa_id=v_empresa;
  insert into public.erp_qms_auditoria(empresa_id,entidade,entidade_id,evento,ator_id,depois)
  values(v_empresa,'ciencia_documento',p_ciencia_id,'CIENCIA_CONFIRMADA_TERMINAL',v_actor,
    jsonb_build_object('funcionario_id',v_funcionario.id,'metodo','CRACHA_PIN'));
  return jsonb_build_object('ok',true,'confirmada_em',v_now);
end;
$$;

revoke all on function public.erp_qms_listar_setores() from public,anon;
revoke all on function public.erp_qms_listar_matriz_ciencia(uuid,uuid) from public,anon;
revoke all on function public.erp_qms_distribuir_ciencia(uuid,uuid[],date) from public,anon;
revoke all on function public.erp_qms_confirmar_ciencia_usuario(uuid) from public,anon;
revoke all on function public.erp_qms_definir_pin_cracha(uuid,text) from public,anon;
revoke all on function public.erp_qms_confirmar_ciencia_cracha(uuid,text,text) from public,anon;
grant execute on function public.erp_qms_listar_setores() to authenticated;
grant execute on function public.erp_qms_listar_matriz_ciencia(uuid,uuid) to authenticated;
grant execute on function public.erp_qms_distribuir_ciencia(uuid,uuid[],date) to authenticated;
grant execute on function public.erp_qms_confirmar_ciencia_usuario(uuid) to authenticated;
grant execute on function public.erp_qms_definir_pin_cracha(uuid,text) to authenticated;
grant execute on function public.erp_qms_confirmar_ciencia_cracha(uuid,text,text) to authenticated;

commit;
 then
    return jsonb_build_object('ok',false,'mensagem','Crachá ou PIN inválido.');
  end if;
  select f.* into v_funcionario
  from public.erp_funcionarios f
  where f.empresa_id=v_empresa and f.numero_cracha_rfid=trim(p_cracha)
  limit 1 for update;
  if not found or v_funcionario.qms_ciencia_pin_hash is null then
    return jsonb_build_object('ok',false,'mensagem','Crachá ou PIN inválido.');
  end if;
  if v_funcionario.qms_ciencia_pin_bloqueado_ate is not null and v_funcionario.qms_ciencia_pin_bloqueado_ate>v_now then
    return jsonb_build_object('ok',false,'mensagem','Acesso temporariamente bloqueado. Procure a Qualidade.');
  end if;
  if extensions.crypt(p_pin,v_funcionario.qms_ciencia_pin_hash)<>v_funcionario.qms_ciencia_pin_hash then
    v_falhas:=coalesce(v_funcionario.qms_ciencia_pin_falhas,0)+1;
    update public.erp_funcionarios
    set qms_ciencia_pin_falhas=v_falhas,
        qms_ciencia_pin_bloqueado_ate=case when v_falhas>=5 then v_now+interval '15 minutes' else null end
    where id=v_funcionario.id and empresa_id=v_empresa;
    return jsonb_build_object('ok',false,'mensagem',case when v_falhas>=5 then 'PIN bloqueado por 15 minutos. Procure a Qualidade.' else 'Crachá ou PIN inválido.' end);
  end if;
  select c.* into v_ciencia from public.erp_qms_ciencia_documentos c
  where c.id=p_ciencia_id and c.empresa_id=v_empresa and c.funcionario_id=v_funcionario.id
    and c.status in ('PENDENTE','ATRASADA')
  for update;
  if not found then return jsonb_build_object('ok',false,'mensagem','Ciência não encontrada ou já confirmada.'); end if;
  update public.erp_funcionarios set qms_ciencia_pin_falhas=0,qms_ciencia_pin_bloqueado_ate=null
  where id=v_funcionario.id and empresa_id=v_empresa;
  select u.id into v_actor from public.erp_usuarios u
  where u.auth_user_id=auth.uid() and u.empresa_id=v_empresa and u.ativo=true limit 1;
  update public.erp_qms_ciencia_documentos
  set status='LIDA',lida_em=v_now,modalidade='TERMINAL',confirmada_por=v_actor,updated_at=v_now
  where id=p_ciencia_id and empresa_id=v_empresa;
  insert into public.erp_qms_auditoria(empresa_id,entidade,entidade_id,evento,ator_id,depois)
  values(v_empresa,'ciencia_documento',p_ciencia_id,'CIENCIA_CONFIRMADA_TERMINAL',v_actor,
    jsonb_build_object('funcionario_id',v_funcionario.id,'metodo','CRACHA_PIN'));
  return jsonb_build_object('ok',true,'confirmada_em',v_now);
end;
$$;

revoke all on function public.erp_qms_listar_setores() from public,anon;
revoke all on function public.erp_qms_listar_matriz_ciencia(uuid,uuid) from public,anon;
revoke all on function public.erp_qms_distribuir_ciencia(uuid,uuid[],date) from public,anon;
revoke all on function public.erp_qms_confirmar_ciencia_usuario(uuid) from public,anon;
revoke all on function public.erp_qms_definir_pin_cracha(uuid,text) from public,anon;
revoke all on function public.erp_qms_confirmar_ciencia_cracha(uuid,text,text) from public,anon;
grant execute on function public.erp_qms_listar_setores() to authenticated;
grant execute on function public.erp_qms_listar_matriz_ciencia(uuid,uuid) to authenticated;
grant execute on function public.erp_qms_distribuir_ciencia(uuid,uuid[],date) to authenticated;
grant execute on function public.erp_qms_confirmar_ciencia_usuario(uuid) to authenticated;
grant execute on function public.erp_qms_definir_pin_cracha(uuid,text) to authenticated;
grant execute on function public.erp_qms_confirmar_ciencia_cracha(uuid,text,text) to authenticated;

commit;
