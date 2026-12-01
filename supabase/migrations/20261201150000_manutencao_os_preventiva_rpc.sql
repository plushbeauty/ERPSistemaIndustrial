-- REV-MANUTENCAO-OS-PREVENTIVA-20261201-01
-- Incremental only: mantém as tabelas e contratos existentes.
create or replace function public.erp_manutencao_abrir_os(
  p_maquina_id uuid,
  p_motivo text,
  p_tipo text,
  p_prioridade text,
  p_data_prevista date,
  p_maquina_parada boolean default false,
  p_ordem_producao_id uuid default null
) returns jsonb
language plpgsql
security definer
set search_path = ''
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
    raise exception 'Sem permissão para abrir ordem de manutenção.' using errcode='42501';
  end if;
  if p_maquina_id is null or nullif(btrim(coalesce(p_motivo,'')),'') is null then
    raise exception 'Máquina e motivo são obrigatórios.';
  end if;
  if p_tipo not in ('PREVENTIVA','CORRETIVA','PREDITIVA')
     or p_prioridade not in ('BAIXA','MEDIA','ALTA','CRITICA') or p_data_prevista is null then
    raise exception 'Tipo, prioridade ou data prevista inválidos.';
  end if;
  if not exists(select 1 from public.erp_maquinas m where m.id=p_maquina_id and m.empresa_id=v_empresa and m.ativo=true) then
    raise exception 'Máquina inválida, inativa ou fora da empresa.';
  end if;
  if p_ordem_producao_id is not null and not exists(select 1 from public.erp_ordens_producao op where op.id=p_ordem_producao_id and op.empresa_id=v_empresa) then
    raise exception 'OP não pertence à empresa ativa.';
  end if;
  v_num := 'OS-' || to_char(v_inicio,'YYYYMMDDHH24MISSMS') || '-' || right(replace(v_os::text,'-',''),6);
  insert into public.erp_manutencao_ordens(id,empresa_id,ativo_id,tipo,descricao,prioridade,status,data_prevista,inicio_atendimento,numero_os)
  values(v_os,v_empresa,p_maquina_id,p_tipo,btrim(p_motivo),p_prioridade,'ABERTA',p_data_prevista,v_inicio,v_num);
  if p_maquina_parada then
    insert into public.erp_producao_paradas(empresa_id,maquina_id,ordem_producao_id,ordem_manutencao_id,motivo,inicio,status)
    values(v_empresa,p_maquina_id,p_ordem_producao_id,v_os,btrim(p_motivo),v_inicio,'ABERTA');
  end if;
  insert into public.erp_notificacoes_setor(empresa_id,setor_origem,setor_destino,titulo,mensagem,referencia_tipo,referencia_id,rota_destino)
  values(v_empresa,'MANUTENCAO','MANUTENCAO',case when p_prioridade='CRITICA' then 'OS corretiva urgente' else 'Nova ordem de manutenção' end,
    v_num || ' — ' || left(btrim(p_motivo),300),'MANUTENCAO_OS',v_os,'/pageprincipal/manutencao/corretiva');
  if p_maquina_parada then
    insert into public.erp_notificacoes_setor(empresa_id,setor_origem,setor_destino,titulo,mensagem,referencia_tipo,referencia_id,rota_destino)
    values(v_empresa,'MANUTENCAO','PCP','Máquina parada por manutenção',v_num || ' — ' || left(btrim(p_motivo),300),'MANUTENCAO_OS',v_os,'/pageprincipal/pcp/paradas');
  end if;
  return jsonb_build_object('ordem_servico_id',v_os,'numero_os',v_num,'maquina_parada',p_maquina_parada);
end;
$$;
revoke all on function public.erp_manutencao_abrir_os(uuid,text,text,text,date,boolean,uuid) from public;
grant execute on function public.erp_manutencao_abrir_os(uuid,text,text,text,date,boolean,uuid) to authenticated;

create or replace function public.erp_manutencao_gerar_os_plano(p_plano_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_empresa uuid := public.erp_current_empresa_id();
  v_plano public.erp_manutencao_planos%rowtype;
  v_os uuid;
  v_num text;
  v_data date;
begin
  if auth.uid() is null or v_empresa is null then raise exception 'Sessão ou empresa não identificada.' using errcode='42501'; end if;
  if not (public.erp_is_master() or public.erp_has_permission('manutencao.criar')) then raise exception 'Sem permissão para gerar OS preventiva.' using errcode='42501'; end if;
  select * into v_plano from public.erp_manutencao_planos p
    where p.id=p_plano_id and p.empresa_id=v_empresa and p.ativo=true for update;
  if not found then raise exception 'Plano inexistente, inativo ou de outra empresa.'; end if;
  v_data := coalesce(v_plano.proxima_revisao,current_date);
  select o.id into v_os from public.erp_manutencao_ordens o
    where o.empresa_id=v_empresa and o.plano_manutencao_id=v_plano.id
      and o.data_prevista=v_data and o.status not in ('CONCLUIDA','CANCELADA') limit 1;
  if v_os is not null then
    return jsonb_build_object('ordem_servico_id',v_os,'ja_existia',true);
  end if;
  v_os := gen_random_uuid();
  v_num := 'OS-PM-' || to_char(clock_timestamp(),'YYYYMMDDHH24MISSMS') || '-' || right(replace(v_os::text,'-',''),6);
  insert into public.erp_manutencao_ordens(id,empresa_id,ativo_id,tipo,descricao,prioridade,status,data_prevista,numero_os,plano_manutencao_id)
  values(v_os,v_empresa,v_plano.ativo_id,'PREVENTIVA',v_plano.descricao,'MEDIA','ABERTA',v_data,v_num,v_plano.id);
  if v_plano.frequencia_dias is not null then
    update public.erp_manutencao_planos set proxima_revisao=v_data+v_plano.frequencia_dias,updated_at=now()
    where id=v_plano.id and empresa_id=v_empresa;
  end if;
  insert into public.erp_notificacoes_setor(empresa_id,setor_origem,setor_destino,titulo,mensagem,referencia_tipo,referencia_id,rota_destino)
  values(v_empresa,'MANUTENCAO','MANUTENCAO','OS preventiva gerada',v_num || ' — ' || v_plano.descricao,'MANUTENCAO_OS',v_os,'/pageprincipal/manutencao/preventiva');
  return jsonb_build_object('ordem_servico_id',v_os,'numero_os',v_num,'ja_existia',false);
end;
$$;
revoke all on function public.erp_manutencao_gerar_os_plano(uuid) from public;
grant execute on function public.erp_manutencao_gerar_os_plano(uuid) to authenticated;

comment on function public.erp_manutencao_abrir_os(uuid,text,text,text,date,boolean,uuid) is
'Abre OS corretiva com validação de tenant/permissão; registra parada apenas quando solicitado e gera notificações por setor.';
comment on function public.erp_manutencao_gerar_os_plano(uuid) is
'Gera OS preventiva idempotente por plano e data; atualiza próxima revisão quando o gatilho é por dias.';
