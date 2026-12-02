-- Protege o snapshot da revisão publicada contra qualquer alteração posterior.
begin;

create or replace function public.erp_inspecao_exigir_template_versionado()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_template public.erp_qualidade_inspecao_templates%rowtype;
begin
  if tg_op = 'UPDATE' and old.tipo = 'PROCESSO_METROLOGIA' and (
    new.tipo is distinct from old.tipo
    or new.empresa_id is distinct from old.empresa_id
    or new.produto_id is distinct from old.produto_id
    or new.template_id is distinct from old.template_id
    or new.template_revisao is distinct from old.template_revisao
    or new.template_snapshot is distinct from old.template_snapshot
  ) then
    raise exception 'SNAPSHOT_DA_INSPECAO_IMUTAVEL';
  end if;

  if new.tipo = 'PROCESSO_METROLOGIA' then
    if new.template_id is null or new.template_revisao is null or new.template_snapshot is null then
      raise exception 'INSPECAO_PROCESSO_EXIGE_TEMPLATE_VERSIONADO';
    end if;
    if jsonb_typeof(new.template_snapshot->'itens') is distinct from 'array' then
      raise exception 'SNAPSHOT_DO_TEMPLATE_SEM_ARRAY_DE_ITENS';
    end if;
    if jsonb_array_length(new.template_snapshot->'itens') = 0 then
      raise exception 'SNAPSHOT_DO_TEMPLATE_SEM_ITENS';
    end if;

    select t.* into v_template
      from public.erp_qualidade_inspecao_templates t
     where t.id = new.template_id
       and t.empresa_id = new.empresa_id
       and t.revisao = new.template_revisao
       and t.status = 'VIGENTE'
       and t.vigencia_inicio <= current_date
       and (t.vigencia_fim is null or t.vigencia_fim >= current_date);
    if not found then
      raise exception 'TEMPLATE_NAO_VIGENTE_OU_REVISAO_DIVERGENTE';
    end if;
    if v_template.produto_id is not null and v_template.produto_id <> new.produto_id then
      raise exception 'TEMPLATE_NAO_PERTENCE_AO_PRODUTO_DA_INSPECAO';
    end if;
    if v_template.operacao <> 'PROCESSO_METROLOGIA' then
      raise exception 'TEMPLATE_NAO_PERTENCE_A_OPERACAO_DA_INSPECAO';
    end if;
    if new.template_snapshot->>'codigo' is distinct from v_template.codigo
       or new.template_snapshot->>'revisao' is distinct from v_template.revisao::text then
      raise exception 'SNAPSHOT_DIVERGE_DA_REVISAO_DO_TEMPLATE';
    end if;
    if jsonb_typeof(new.medicoes) is distinct from 'array' then
      raise exception 'RESULTADOS_DA_INSPECAO_DEVEM_SER_ARRAY_JSON';
    end if;
    if jsonb_array_length(new.template_snapshot->'itens') <> (
      select count(*) from public.erp_qualidade_inspecao_template_itens i
       where i.empresa_id = new.empresa_id and i.template_id = new.template_id
    ) then
      raise exception 'SNAPSHOT_NAO_CORRESPONDE_AO_NUMERO_DE_ITENS';
    end if;
    if exists (
      select 1
        from jsonb_array_elements(new.template_snapshot->'itens') as s(value)
       where not exists (
         select 1
           from public.erp_qualidade_inspecao_template_itens i
          where i.id = nullif(s.value->>'id', '')::uuid
            and i.empresa_id = new.empresa_id
            and i.template_id = new.template_id
            and i.codigo_item = s.value->>'codigo_item'
            and i.caracteristica = s.value->>'caracteristica'
            and coalesce(i.metodo, '') = coalesce(s.value->>'metodo', '')
            and coalesce(i.unidade, '') = coalesce(s.value->>'unidade', '')
       )
    ) then
      raise exception 'SNAPSHOT_DIVERGE_DOS_ITENS_VIGENTES';
    end if;
    if jsonb_array_length(new.medicoes) <> (
      select count(*) from public.erp_qualidade_inspecao_template_itens i
       where i.empresa_id = new.empresa_id and i.template_id = new.template_id
    ) then
      raise exception 'RESULTADOS_NAO_CORRESPONDEM_AOS_ITENS_DO_TEMPLATE';
    end if;
    if jsonb_array_length(new.template_snapshot->'itens') <> (
      select count(*) from public.erp_qualidade_inspecao_template_itens i
       where i.empresa_id = new.empresa_id and i.template_id = new.template_id
    ) then
      raise exception 'SNAPSHOT_NAO_CORRESPONDE_AOS_ITENS_DO_TEMPLATE';
    end if;
    if exists (
      select 1
        from jsonb_array_elements(new.medicoes) as medicao(value)
       where not exists (
         select 1
           from public.erp_qualidade_inspecao_template_itens i
          where i.id::text = medicao.value->>'template_item_id'
            and i.empresa_id = new.empresa_id
            and i.template_id = new.template_id
       )
    ) then
      raise exception 'RESULTADO_CONTEM_ITEM_FORA_DO_TEMPLATE';
    end if;
    if exists (
      select 1
        from jsonb_array_elements(new.template_snapshot->'itens') as snapshot_item(value)
       where not exists (
         select 1
           from public.erp_qualidade_inspecao_template_itens i
          where i.id::text = snapshot_item.value->>'id'
            and i.empresa_id = new.empresa_id
            and i.template_id = new.template_id
       )
    ) then
      raise exception 'SNAPSHOT_CONTEM_ITEM_FORA_DO_TEMPLATE';
    end if;
    if new.template_snapshot->>'operacao' is distinct from v_template.operacao
       or new.template_snapshot->>'produto_id' is distinct from v_template.produto_id::text then
      raise exception 'SNAPSHOT_DIVERGE_DA_OPERACAO_OU_PRODUTO_DO_TEMPLATE';
    end if;
    if exists (
      select 1
        from jsonb_array_elements(new.medicoes) as m(value)
       where not exists (
         select 1
           from public.erp_qualidade_inspecao_template_itens i
          where i.id = nullif(m.value->>'template_item_id', '')::uuid
            and i.empresa_id = new.empresa_id
            and i.template_id = new.template_id
            and (not i.obrigatorio or coalesce(trim(m.value->>'encontrado'), '') <> '')
       )
    ) then
      raise exception 'RESULTADOS_DEVEM_CORRESPONDER_A_ITENS_E_OBRIGATORIOS_DO_TEMPLATE';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_erp_inspecao_exigir_template_versionado on public.erp_inspecoes;
create trigger trg_erp_inspecao_exigir_template_versionado
before insert or update of tipo, empresa_id, produto_id, template_id, template_revisao, template_snapshot, medicoes
on public.erp_inspecoes
for each row execute function public.erp_inspecao_exigir_template_versionado();

commit;
