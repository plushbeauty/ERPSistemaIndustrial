/*
@AUTOR: FernandoSchu
@DATA_REVISAO: 2026-12-01
@REVISAO: REV-MANUTENCAO-OS-PLANOS-CONTRATO-20261201-01
@ESCOPO: corrige o contrato das telas de manutenção sem apagar dados nem substituir objetos existentes.
@STATUS_APROVACAO: PENDENTE_VALIDACAO
*/
begin;

alter table public.erp_manutencao_planos
  add column if not exists gatilho_tipo text not null default 'DIAS',
  add column if not exists antecedencia_alerta_dias integer not null default 0,
  add column if not exists checklist_tarefas jsonb not null default '[]'::jsonb,
  add column if not exists gerar_os_automatico boolean not null default true;

alter table public.erp_manutencao_planos
  drop constraint if exists erp_manutencao_planos_gatilho_tipo_check;
alter table public.erp_manutencao_planos
  add constraint erp_manutencao_planos_gatilho_tipo_check
  check (gatilho_tipo in ('DIAS','HORIMETRO','CICLOS'));

create index if not exists idx_erp_manutencao_planos_empresa_ativo_proxima
  on public.erp_manutencao_planos (empresa_id, ativo, proxima_revisao);

create or replace function public.erp_manutencao_abrir_os(
  p_maquina_id uuid,
  p_motivo text,
  p_tipo text,
  p_prioridade text,
  p_data_prevista date,
  p_maquina_parada boolean default true,
  p_ordem_producao_id uuid default null
) returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_empresa uuid := public.erp_current_empresa_id();
  v_os uuid := gen_random_uuid();
  v_num text;
  v_inicio timestamptz := clock_timestamp();
begin
  if auth.uid() is null or v_empresa is null then
    raise exception 'Sessão ou empresa não identificada.' using errcode='42501';
  end if;
  if not (public.erp_is_master() or public.erp_has_permission('manutencao','criar')) then
    raise exception 'Usuário sem permissão para criar ordens de manutenção.' using errcode='42501';
  end if;
  if p_maquina_id is null or nullif(btrim(coalesce(p_motivo,'')),'') is null
     or p_data_prevista is null
     or p_tipo not in ('CORRETIVA','PREVENTIVA','PREDITIVA')
     or p_prioridade not in ('BAIXA','MEDIA','ALTA','CRITICA') then
    raise exception 'Dados obrigatórios ou classificação da OS inválidos.';
  end if;
  perform 1 from public.erp_maquinas m
   where m.id=p_maquina_id and m.empresa_id=v_empresa and m.ativo=true
   for update;
  if not found then raise exception 'Máquina inválida, inativa ou fora da empresa.'; end if;
  if p_ordem_producao_id is not null and not exists (
    select 1 from public.erp_ordens_producao op
     where op.id=p_ordem_producao_id and op.empresa_id=v_empresa
  ) then raise exception 'Ordem de produção não pertence à empresa.'; end if;

  v_num := 'OS-' || to_char(v_inicio,'YYYYMMDDHH24MISSMS') || '-' || right(replace(v_os::text,'-',''),6);
  insert into public.erp_manutencao_ordens
    (id,empresa_id,ativo_id,tipo,descricao,prioridade,status,data_prevista,numero_os)
  values
    (v_os,v_empresa,p_maquina_id,p_tipo,btrim(p_motivo),p_prioridade,'ABERTA',p_data_prevista,v_num);

  if coalesce(p_maquina_parada,false) then
    insert into public.erp_producao_paradas
      (empresa_id,maquina_id,ordem_producao_id,ordem_manutencao_id,motivo,inicio,status)
    values
      (v_empresa,p_maquina_id,p_ordem_producao_id,v_os,btrim(p_motivo),v_inicio,'ABERTA');
  end if;
  if p_tipo='CORRETIVA' and (p_prioridade='CRITICA' or coalesce(p_maquina_parada,false)) then
    insert into public.erp_notificacoes_setor
      (empresa_id,setor_origem,setor_destino,titulo,mensagem,referencia_tipo,referencia_id,rota_destino,lida,expira_em)
    values
      (v_empresa,'MANUTENCAO','CHAO_FABRICA',
       case when p_prioridade='CRITICA' then 'OS corretiva crítica' else 'Máquina parada para manutenção' end,
       btrim(p_motivo), 'MANUTENCAO_OS', v_os, '/pageprincipal/manutencao/corretiva', false, v_inicio+interval '30 days');
  end if;
  return jsonb_build_object('ordem_servico_id',v_os,'numero_os',v_num,'maquina_parada',coalesce(p_maquina_parada,false));
end;
$$;

create or replace function public.erp_manutencao_gerar_os_plano(p_plano_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_empresa uuid := public.erp_current_empresa_id();
  v_plano public.erp_manutencao_planos%rowtype;
  v_os uuid;
  v_num text;
  v_hoje date := current_date;
begin
  if auth.uid() is null or v_empresa is null then
    raise exception 'Sessão ou empresa não identificada.' using errcode='42501';
  end if;
  if not (public.erp_is_master() or public.erp_has_permission('manutencao','criar')) then
    raise exception 'Usuário sem permissão para gerar OS preventiva.' using errcode='42501';
  end if;
  select * into v_plano from public.erp_manutencao_planos
   where id=p_plano_id and empresa_id=v_empresa and ativo=true for update;
  if not found then raise exception 'Plano inexistente, inativo ou de outra empresa.'; end if;
  if v_plano.proxima_revisao is not null and v_plano.proxima_revisao > v_hoje then
    raise exception 'O plano ainda não atingiu a data prevista.'; end if;
  if exists (
    select 1 from public.erp_manutencao_ordens o
     where o.empresa_id=v_empresa and o.plano_manutencao_id=v_plano.id
       and o.status not in ('CONCLUIDA','ENCERRADA','CANCELADA')
  ) then
    raise exception 'Já existe uma OS em aberto para este plano.';
  end if;
  v_os := gen_random_uuid();
  v_num := 'OS-' || to_char(clock_timestamp(),'YYYYMMDDHH24MISSMS') || '-' || right(replace(v_os::text,'-',''),6);
  insert into public.erp_manutencao_ordens
    (id,empresa_id,ativo_id,tipo,descricao,prioridade,status,data_prevista,numero_os,plano_manutencao_id)
  values
    (v_os,v_empresa,v_plano.ativo_id,'PREVENTIVA',v_plano.descricao,'MEDIA','ABERTA',coalesce(v_plano.proxima_revisao,v_hoje),v_num,v_plano.id);
  insert into public.erp_notificacoes_setor
    (empresa_id,setor_origem,setor_destino,titulo,mensagem,referencia_tipo,referencia_id,rota_destino,lida,expira_em)
  values
    (v_empresa,'MANUTENCAO','MANUTENCAO','OS preventiva gerada',v_plano.descricao,
     'MANUTENCAO_OS',v_os,'/pageprincipal/manutencao/preventiva',false,clock_timestamp()+interval '30 days');
  if v_plano.frequencia_dias is not null and v_plano.frequencia_dias > 0 then
    update public.erp_manutencao_planos
       set proxima_revisao=v_hoje+v_plano.frequencia_dias, updated_at=clock_timestamp()
     where id=v_plano.id and empresa_id=v_empresa;
  end if;
  return jsonb_build_object('ordem_servico_id',v_os,'numero_os',v_num,'plano_id',v_plano.id);
end;
$$;

revoke all on function public.erp_manutencao_abrir_os(uuid,text,text,text,date,boolean,uuid) from public;
grant execute on function public.erp_manutencao_abrir_os(uuid,text,text,text,date,boolean,uuid) to authenticated;
revoke all on function public.erp_manutencao_gerar_os_plano(uuid) from public;
grant execute on function public.erp_manutencao_gerar_os_plano(uuid) to authenticated;

commit;
