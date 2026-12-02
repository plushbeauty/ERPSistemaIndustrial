-- Sincroniza o contrato fiscal do romaneio com a fila de NF-e autorizada.
DROP POLICY IF EXISTS erp_expedicao_notas_insert ON public.erp_expedicao_notas;
CREATE POLICY erp_expedicao_notas_insert
  ON public.erp_expedicao_notas FOR INSERT TO authenticated
  WITH CHECK (
    empresa_id = public.erp_current_empresa_id()
    AND public.erp_has_permission('expedicao', 'criar')
    AND EXISTS (SELECT 1 FROM public.erp_expedicoes e
      WHERE e.id = erp_expedicao_notas.expedicao_id AND e.empresa_id = erp_expedicao_notas.empresa_id)
    AND EXISTS (SELECT 1 FROM public.erp_documentos_fiscais d
      WHERE d.id = erp_expedicao_notas.nota_fiscal_id
        AND d.empresa_id = erp_expedicao_notas.empresa_id
        AND btrim(coalesce(d.modelo,'')) = '55'
        AND lower(btrim(d.status)) IN ('autorizada','autorizado','authorized')
        AND coalesce(d.cfop,'') ~ '^[567][0-9]{3}$'
        AND coalesce(d.chave_acesso,'') ~ '^[0-9]{44}$'
        AND coalesce(d.volumes,0) > 0 AND coalesce(d.peso_bruto,0) > 0)
  );

create or replace function public.erp_expedicao_criar_romaneio(
  p_numero bigint,
  p_veiculo_id uuid,
  p_motorista_id uuid,
  p_transportadora text,
  p_capacidade_kg numeric,
  p_data_expedicao date,
  p_documento_fiscal_ids uuid[]
)
returns table (id uuid, peso_total_kg numeric)
language plpgsql
security invoker
set search_path = pg_catalog, public
as $$
declare
  v_empresa uuid := public.erp_current_empresa_id();
  v_vehicle_capacity numeric;
  v_capacity numeric;
  v_weight numeric;
  v_invoice_count bigint;
  v_expedicao_id uuid;
  v_invoice_id uuid;
begin
  if auth.uid() is null or v_empresa is null then
    raise exception 'Sessão ERP autenticada e empresa ativa são obrigatórias.' using errcode = '42501';
  end if;
  if not public.erp_has_permission('expedicao', 'ver')
    or not public.erp_has_permission('expedicao', 'criar') then
    raise exception 'Sem permissão para consultar e criar romaneios.' using errcode = '42501';
  end if;
  if p_numero is null or p_numero <= 0
    or p_veiculo_id is null
    or p_motorista_id is null then
    raise exception 'Número, veículo e motorista são obrigatórios.' using errcode = '22023';
  end if;
  if p_documento_fiscal_ids is null
    or cardinality(p_documento_fiscal_ids) = 0
    or cardinality(p_documento_fiscal_ids) > 500 then
    raise exception 'Selecione entre 1 e 500 notas fiscais.' using errcode = '22023';
  end if;
  if p_capacidade_kg < 0 or coalesce(p_capacidade_kg, 0)::text in ('NaN', 'Infinity', '-Infinity') then
    raise exception 'Capacidade informada inválida.' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_empresa::text || ':expedicao-romaneio', 0));
  for v_invoice_id in
    select distinct requested.invoice_id
    from unnest(p_documento_fiscal_ids) as requested(invoice_id)
    order by requested.invoice_id
  loop
    perform pg_advisory_xact_lock(hashtextextended(v_empresa::text || ':expedicao-nfe:' || v_invoice_id::text, 0));
  end loop;

  if cardinality(p_documento_fiscal_ids) <> (
    select count(distinct requested.invoice_id)
    from unnest(p_documento_fiscal_ids) as requested(invoice_id)
  ) then
    raise exception 'A seleção contém notas fiscais duplicadas.' using errcode = '22023';
  end if;

  select v.capacidade_kg
    into v_vehicle_capacity
    from public.erp_veiculos v
   where v.id = p_veiculo_id
     and v.empresa_id = v_empresa
     and v.ativo = true;
  if not found then
    raise exception 'Veículo ativo não localizado na empresa atual.' using errcode = '23503';
  end if;
  if not exists (
    select 1 from public.erp_motoristas m
    where m.id = p_motorista_id
      and m.empresa_id = v_empresa
      and m.ativo = true
  ) then
    raise exception 'Motorista ativo não localizado na empresa atual.' using errcode = '23503';
  end if;
  if v_vehicle_capacity > 0 and coalesce(p_capacidade_kg, 0) > v_vehicle_capacity then
    raise exception 'A capacidade manual não pode exceder a capacidade cadastrada do veículo.' using errcode = '22023';
  end if;
  v_capacity := coalesce(nullif(p_capacidade_kg, 0), nullif(v_vehicle_capacity, 0));

  select count(*), coalesce(sum(coalesce(d.peso_bruto, d.peso_liquido, 0)), 0)
    into v_invoice_count, v_weight
    from public.erp_documentos_fiscais d
   where d.id = any(p_documento_fiscal_ids)
     and d.empresa_id = v_empresa
     and d.modelo = '55'
     and lower(btrim(d.status)) IN ('autorizada','autorizado','authorized')
     AND coalesce(d.cfop, '') ~ '^[567][0-9]{3};
  if v_invoice_count <> cardinality(p_documento_fiscal_ids) then
    raise exception 'Uma ou mais notas estão fora da empresa, não autorizadas ou não são NF-e modelo 55.' using errcode = '23503';
  end if;
  if exists (
    select 1
    from public.erp_documentos_fiscais d
    where d.id = any(p_documento_fiscal_ids)
      and d.empresa_id = v_empresa
      and coalesce(d.peso_bruto, d.peso_liquido, 0) < 0
  ) then
    raise exception 'Uma ou mais notas possuem peso negativo.' using errcode = '23514';
  end if;
  if v_capacity is not null and v_capacity > 0 and v_weight > v_capacity then
    raise exception 'A carga excede a capacidade real do veículo.' using errcode = '23514';
  end if;
  if exists (
    select 1
    from public.erp_expedicao_notas n
    join public.erp_expedicoes e
      on e.id = n.expedicao_id
     and e.empresa_id = n.empresa_id
   where n.empresa_id = v_empresa
     and n.nota_fiscal_id = any(p_documento_fiscal_ids)
     and upper(e.status) not in ('CANCELADO', 'CANCELADA', 'ANULADO', 'ANULADA')
  ) then
    raise exception 'Uma ou mais notas já estão vinculadas a um romaneio ativo.' using errcode = '23514';
  end if;

  insert into public.erp_expedicoes (
    empresa_id, numero, status, veiculo_id, motorista_id, transportadora,
    capacidade_kg, peso_total_kg, data_expedicao
  )
  values (
    v_empresa, p_numero, 'PREPARACAO', p_veiculo_id, p_motorista_id,
    nullif(btrim(coalesce(p_transportadora, '')), ''),
    v_capacity, v_weight, p_data_expedicao
  )
  returning erp_expedicoes.id into v_expedicao_id;

  insert into public.erp_expedicao_notas (
    empresa_id, expedicao_id, nota_fiscal_id, peso_kg, cidade
  )
  select
    v_empresa,
    v_expedicao_id,
    d.id,
    coalesce(d.peso_bruto, d.peso_liquido, 0),
    nullif(concat_ws(' / ', nullif(btrim(d.destinatario_cidade), ''), nullif(btrim(d.destinatario_uf), '')), '')
  from public.erp_documentos_fiscais d
  where d.id = any(p_documento_fiscal_ids)
    and d.empresa_id = v_empresa
    and d.modelo = '55'
    and d.status = 'Autorizada';

  return query select v_expedicao_id, v_weight;
end;
$$;
     AND coalesce(d.chave_acesso, '') ~ '^[0-9]{44};
  if v_invoice_count <> cardinality(p_documento_fiscal_ids) then
    raise exception 'Uma ou mais notas estão fora da empresa, não autorizadas ou não são NF-e modelo 55.' using errcode = '23503';
  end if;
  if exists (
    select 1
    from public.erp_documentos_fiscais d
    where d.id = any(p_documento_fiscal_ids)
      and d.empresa_id = v_empresa
      and coalesce(d.peso_bruto, d.peso_liquido, 0) < 0
  ) then
    raise exception 'Uma ou mais notas possuem peso negativo.' using errcode = '23514';
  end if;
  if v_capacity is not null and v_capacity > 0 and v_weight > v_capacity then
    raise exception 'A carga excede a capacidade real do veículo.' using errcode = '23514';
  end if;
  if exists (
    select 1
    from public.erp_expedicao_notas n
    join public.erp_expedicoes e
      on e.id = n.expedicao_id
     and e.empresa_id = n.empresa_id
   where n.empresa_id = v_empresa
     and n.nota_fiscal_id = any(p_documento_fiscal_ids)
     and upper(e.status) not in ('CANCELADO', 'CANCELADA', 'ANULADO', 'ANULADA')
  ) then
    raise exception 'Uma ou mais notas já estão vinculadas a um romaneio ativo.' using errcode = '23514';
  end if;

  insert into public.erp_expedicoes (
    empresa_id, numero, status, veiculo_id, motorista_id, transportadora,
    capacidade_kg, peso_total_kg, data_expedicao
  )
  values (
    v_empresa, p_numero, 'PREPARACAO', p_veiculo_id, p_motorista_id,
    nullif(btrim(coalesce(p_transportadora, '')), ''),
    v_capacity, v_weight, p_data_expedicao
  )
  returning erp_expedicoes.id into v_expedicao_id;

  insert into public.erp_expedicao_notas (
    empresa_id, expedicao_id, nota_fiscal_id, peso_kg, cidade
  )
  select
    v_empresa,
    v_expedicao_id,
    d.id,
    coalesce(d.peso_bruto, d.peso_liquido, 0),
    nullif(concat_ws(' / ', nullif(btrim(d.destinatario_cidade), ''), nullif(btrim(d.destinatario_uf), '')), '')
  from public.erp_documentos_fiscais d
  where d.id = any(p_documento_fiscal_ids)
    and d.empresa_id = v_empresa
    and d.modelo = '55'
    and d.status = 'Autorizada';

  return query select v_expedicao_id, v_weight;
end;
$$;
     AND nullif(btrim(d.destinatario_nome), '') IS NOT NULL
     AND regexp_replace(coalesce(d.destinatario_documento, ''), '[^0-9]', '', 'g') ~ '^[0-9]{11}([0-9]{3})?;
  if v_invoice_count <> cardinality(p_documento_fiscal_ids) then
    raise exception 'Uma ou mais notas estão fora da empresa, não autorizadas ou não são NF-e modelo 55.' using errcode = '23503';
  end if;
  if exists (
    select 1
    from public.erp_documentos_fiscais d
    where d.id = any(p_documento_fiscal_ids)
      and d.empresa_id = v_empresa
      and coalesce(d.peso_bruto, d.peso_liquido, 0) < 0
  ) then
    raise exception 'Uma ou mais notas possuem peso negativo.' using errcode = '23514';
  end if;
  if v_capacity is not null and v_capacity > 0 and v_weight > v_capacity then
    raise exception 'A carga excede a capacidade real do veículo.' using errcode = '23514';
  end if;
  if exists (
    select 1
    from public.erp_expedicao_notas n
    join public.erp_expedicoes e
      on e.id = n.expedicao_id
     and e.empresa_id = n.empresa_id
   where n.empresa_id = v_empresa
     and n.nota_fiscal_id = any(p_documento_fiscal_ids)
     and upper(e.status) not in ('CANCELADO', 'CANCELADA', 'ANULADO', 'ANULADA')
  ) then
    raise exception 'Uma ou mais notas já estão vinculadas a um romaneio ativo.' using errcode = '23514';
  end if;

  insert into public.erp_expedicoes (
    empresa_id, numero, status, veiculo_id, motorista_id, transportadora,
    capacidade_kg, peso_total_kg, data_expedicao
  )
  values (
    v_empresa, p_numero, 'PREPARACAO', p_veiculo_id, p_motorista_id,
    nullif(btrim(coalesce(p_transportadora, '')), ''),
    v_capacity, v_weight, p_data_expedicao
  )
  returning erp_expedicoes.id into v_expedicao_id;

  insert into public.erp_expedicao_notas (
    empresa_id, expedicao_id, nota_fiscal_id, peso_kg, cidade
  )
  select
    v_empresa,
    v_expedicao_id,
    d.id,
    coalesce(d.peso_bruto, d.peso_liquido, 0),
    nullif(concat_ws(' / ', nullif(btrim(d.destinatario_cidade), ''), nullif(btrim(d.destinatario_uf), '')), '')
  from public.erp_documentos_fiscais d
  where d.id = any(p_documento_fiscal_ids)
    and d.empresa_id = v_empresa
    and d.modelo = '55'
    and d.status = 'Autorizada';

  return query select v_expedicao_id, v_weight;
end;
$$;
     AND nullif(btrim(d.destinatario_cidade), '') IS NOT NULL
     AND nullif(btrim(d.destinatario_uf), '') IS NOT NULL
     AND coalesce(d.volumes, 0) > 0
     AND coalesce(d.peso_bruto, 0) > 0;
  if v_invoice_count <> cardinality(p_documento_fiscal_ids) then
    raise exception 'Uma ou mais notas estão fora da empresa, não autorizadas ou não são NF-e modelo 55.' using errcode = '23503';
  end if;
  if exists (
    select 1
    from public.erp_documentos_fiscais d
    where d.id = any(p_documento_fiscal_ids)
      and d.empresa_id = v_empresa
      and coalesce(d.peso_bruto, d.peso_liquido, 0) < 0
  ) then
    raise exception 'Uma ou mais notas possuem peso negativo.' using errcode = '23514';
  end if;
  if v_capacity is not null and v_capacity > 0 and v_weight > v_capacity then
    raise exception 'A carga excede a capacidade real do veículo.' using errcode = '23514';
  end if;
  if exists (
    select 1
    from public.erp_expedicao_notas n
    join public.erp_expedicoes e
      on e.id = n.expedicao_id
     and e.empresa_id = n.empresa_id
   where n.empresa_id = v_empresa
     and n.nota_fiscal_id = any(p_documento_fiscal_ids)
     and upper(e.status) not in ('CANCELADO', 'CANCELADA', 'ANULADO', 'ANULADA')
  ) then
    raise exception 'Uma ou mais notas já estão vinculadas a um romaneio ativo.' using errcode = '23514';
  end if;

  insert into public.erp_expedicoes (
    empresa_id, numero, status, veiculo_id, motorista_id, transportadora,
    capacidade_kg, peso_total_kg, data_expedicao
  )
  values (
    v_empresa, p_numero, 'PREPARACAO', p_veiculo_id, p_motorista_id,
    nullif(btrim(coalesce(p_transportadora, '')), ''),
    v_capacity, v_weight, p_data_expedicao
  )
  returning erp_expedicoes.id into v_expedicao_id;

  insert into public.erp_expedicao_notas (
    empresa_id, expedicao_id, nota_fiscal_id, peso_kg, cidade
  )
  select
    v_empresa,
    v_expedicao_id,
    d.id,
    coalesce(d.peso_bruto, d.peso_liquido, 0),
    nullif(concat_ws(' / ', nullif(btrim(d.destinatario_cidade), ''), nullif(btrim(d.destinatario_uf), '')), '')
  from public.erp_documentos_fiscais d
  where d.id = any(p_documento_fiscal_ids)
    and d.empresa_id = v_empresa
    and d.modelo = '55'
    and lower(btrim(d.status)) IN ('autorizada','autorizado','authorized')
     AND coalesce(d.cfop, '') ~ '^[567][0-9]{3};

  return query select v_expedicao_id, v_weight;
end;
$$;
     AND coalesce(d.chave_acesso, '') ~ '^[0-9]{44};

  return query select v_expedicao_id, v_weight;
end;
$$;
     AND nullif(btrim(d.destinatario_nome), '') IS NOT NULL
     AND regexp_replace(coalesce(d.destinatario_documento, ''), '[^0-9]', '', 'g') ~ '^[0-9]{11}([0-9]{3})?;

  return query select v_expedicao_id, v_weight;
end;
$$;
     AND nullif(btrim(d.destinatario_cidade), '') IS NOT NULL
     AND nullif(btrim(d.destinatario_uf), '') IS NOT NULL
     AND coalesce(d.volumes, 0) > 0
     AND coalesce(d.peso_bruto, 0) > 0;

  return query select v_expedicao_id, v_weight;
end;
$$;
REVOKE ALL ON FUNCTION public.erp_expedicao_criar_romaneio(bigint, uuid, uuid, text, numeric, date, uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.erp_expedicao_criar_romaneio(bigint, uuid, uuid, text, numeric, date, uuid[]) TO authenticated;
