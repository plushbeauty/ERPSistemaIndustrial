-- RPC MRP alinhada ao schema vivo: BOM homologada, reservas, compras abertas e RBAC por RLS.
begin;

CREATE OR REPLACE FUNCTION public.erp_mrp_explodir(p_produto_id uuid, p_quantidade numeric, p_demanda_ref text DEFAULT NULL::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare
  v_empresa_id uuid := public.erp_current_empresa_id();
  v_usuario_id uuid;
  v_run_id uuid;
  v_tem_ciclo boolean := false;
  v_excede_profundidade boolean := false;
begin
  if auth.uid() is null then
    raise exception 'MRP_AUTH_REQUIRED';
  end if;

  if v_empresa_id is null then
    raise exception 'ERP_TENANT_NOT_FOUND';
  end if;

  if p_produto_id is null or p_quantidade is null or p_quantidade <= 0 then
    raise exception 'MRP_INVALID_INPUT';
  end if;

  if not public.erp_is_master()
     and not public.erp_has_permission('production.create') then
    raise exception 'MRP_PRODUCTION_CREATE_REQUIRED';
  end if;

  -- O cálculo precisa consultar pedidos de compra abertos para não sugerir
  -- suprimento que já está a caminho. A checagem espelha as permissões SELECT
  -- de erp_pedidos_compra e erp_pedidos_compra_itens.
  if not public.erp_is_master()
     and not (
       public.erp_has_permission('purchases.read')
       or public.erp_has_permission('purchases.create')
       or public.erp_has_permission('purchases.update')
       or public.erp_has_permission('purchases.approve')
       or public.erp_has_permission('compras', 'ver')
     ) then
    raise exception 'MRP_PURCHASES_READ_REQUIRED';
  end if;

  if not exists (
    select 1
    from public.erp_produtos p
    where p.id = p_produto_id
      and p.empresa_id = v_empresa_id
      and p.ativo = true
  ) then
    raise exception 'MRP_PRODUCT_NOT_IN_TENANT_OR_INACTIVE';
  end if;

  if not exists (
    select 1
    from public.erp_engenharia_bom b
    where b.empresa_id = v_empresa_id
      and b.produto_pai_id = p_produto_id
      and b.status = 'HOMOLOGADA'
      and b.versao = (
        select max(b2.versao)
        from public.erp_engenharia_bom b2
        where b2.empresa_id = v_empresa_id
          and b2.produto_pai_id = p_produto_id
          and b2.status = 'HOMOLOGADA'
      )
  ) then
    raise exception 'MRP_BOM_NOT_HOMOLOGATED';
  end if;

  select u.id
    into v_usuario_id
  from public.erp_usuarios u
  where u.auth_user_id = auth.uid()
    and u.empresa_id = v_empresa_id
    and u.ativo = true
    and u.deleted_at is null
  limit 1;

  if v_usuario_id is null and not public.erp_is_master() then
    raise exception 'MRP_USER_NOT_AUTHORIZED';
  end if;

  -- Detecta ciclos sem recursão infinita. O caminho inclui o produto raiz;
  -- um componente repetido no próprio caminho caracteriza ciclo de BOM.
  with recursive explosao(
    componente_id, nivel, qtd_bruta, qtd_sem_perda, caminho, ciclo
  ) as (
    select
      bi.componente_id,
      1,
      p_quantidade * bi.quantidade_gasto * (1 + coalesce(bi.perda_pct, 0) / 100.0),
      p_quantidade * bi.quantidade_gasto,
      array[p_produto_id, bi.componente_id]::uuid[],
      bi.componente_id = p_produto_id
    from public.erp_engenharia_bom b
    join public.erp_engenharia_bom_itens bi
      on bi.bom_id = b.id
     and bi.empresa_id = v_empresa_id
    where b.empresa_id = v_empresa_id
      and b.produto_pai_id = p_produto_id
      and b.status = 'HOMOLOGADA'
      and b.versao = (
        select max(b2.versao)
        from public.erp_engenharia_bom b2
        where b2.empresa_id = v_empresa_id
          and b2.produto_pai_id = p_produto_id
          and b2.status = 'HOMOLOGADA'
      )

    union all

    select
      bi.componente_id,
      e.nivel + 1,
      e.qtd_bruta * bi.quantidade_gasto * (1 + coalesce(bi.perda_pct, 0) / 100.0),
      e.qtd_sem_perda * bi.quantidade_gasto,
      e.caminho || bi.componente_id,
      bi.componente_id = any(e.caminho)
    from explosao e
    join public.erp_engenharia_bom b
      on b.empresa_id = v_empresa_id
     and b.produto_pai_id = e.componente_id
     and b.status = 'HOMOLOGADA'
     and b.versao = (
       select max(b2.versao)
       from public.erp_engenharia_bom b2
       where b2.empresa_id = v_empresa_id
         and b2.produto_pai_id = e.componente_id
         and b2.status = 'HOMOLOGADA'
     )
    join public.erp_engenharia_bom_itens bi
      on bi.bom_id = b.id
     and bi.empresa_id = v_empresa_id
    where not e.ciclo
      and e.nivel < 50
  )
  select
    coalesce(bool_or(ciclo), false),
    coalesce(bool_or(
      nivel >= 50 and exists (
        select 1
        from public.erp_engenharia_bom b
        where b.empresa_id = v_empresa_id
          and b.produto_pai_id = explosao.componente_id
          and b.status = 'HOMOLOGADA'
      )
    ), false)
  into v_tem_ciclo, v_excede_profundidade
  from explosao;

  if v_tem_ciclo then
    raise exception 'MRP_BOM_CYCLE_DETECTED';
  end if;

  if v_excede_profundidade then
    raise exception 'MRP_BOM_MAX_DEPTH_EXCEEDED';
  end if;

  insert into public.erp_mrp_runs (
    empresa_id, produto_raiz_id, quantidade_raiz, demanda_ref, status, criado_por
  )
  values (
    v_empresa_id, p_produto_id, p_quantidade, nullif(btrim(p_demanda_ref), ''),
    'CALCULADO', v_usuario_id
  )
  returning id into v_run_id;

  with recursive explosao(
    componente_id, nivel, qtd_bruta, qtd_sem_perda, caminho
  ) as (
    select
      bi.componente_id,
      1,
      p_quantidade * bi.quantidade_gasto * (1 + coalesce(bi.perda_pct, 0) / 100.0),
      p_quantidade * bi.quantidade_gasto,
      array[p_produto_id, bi.componente_id]::uuid[]
    from public.erp_engenharia_bom b
    join public.erp_engenharia_bom_itens bi
      on bi.bom_id = b.id
     and bi.empresa_id = v_empresa_id
    where b.empresa_id = v_empresa_id
      and b.produto_pai_id = p_produto_id
      and b.status = 'HOMOLOGADA'
      and b.versao = (
        select max(b2.versao)
        from public.erp_engenharia_bom b2
        where b2.empresa_id = v_empresa_id
          and b2.produto_pai_id = p_produto_id
          and b2.status = 'HOMOLOGADA'
      )

    union all

    select
      bi.componente_id,
      e.nivel + 1,
      e.qtd_bruta * bi.quantidade_gasto * (1 + coalesce(bi.perda_pct, 0) / 100.0),
      e.qtd_sem_perda * bi.quantidade_gasto,
      e.caminho || bi.componente_id
    from explosao e
    join public.erp_engenharia_bom b
      on b.empresa_id = v_empresa_id
     and b.produto_pai_id = e.componente_id
     and b.status = 'HOMOLOGADA'
     and b.versao = (
       select max(b2.versao)
       from public.erp_engenharia_bom b2
       where b2.empresa_id = v_empresa_id
         and b2.produto_pai_id = e.componente_id
         and b2.status = 'HOMOLOGADA'
     )
    join public.erp_engenharia_bom_itens bi
      on bi.bom_id = b.id
     and bi.empresa_id = v_empresa_id
    where not bi.componente_id = any(e.caminho)
      and e.nivel < 50
  ),
  consol AS (
    select
      componente_id,
      min(nivel) as nivel,
      sum(qtd_bruta) as quantidade_bruta,
      greatest(sum(qtd_bruta) - sum(qtd_sem_perda), 0) as perda_estimada
    from explosao
    group by componente_id
  ),
  compras_abertas AS (
    select
      ci.produto_id,
      sum(greatest(coalesce(ci.quantidade, 0) - coalesce(ci.quantidade_recebida, 0), 0)) as quantidade
    from public.erp_pedidos_compra_itens ci
    join public.erp_pedidos_compra pc
      on pc.id = ci.pedido_id
     and pc.empresa_id = v_empresa_id
    where ci.empresa_id = v_empresa_id
      and ci.produto_id is not null
      and pc.recebido_em is null
      and lower(coalesce(pc.status, '')) not in (
        'concluido','concluida','cancelado','cancelada',
        'recebido','recebida','finalizado','finalizada','fechado','fechada'
      )
    group by ci.produto_id

    union all

    select
      pc.produto_id,
      sum(greatest(coalesce(pc.quantidade, 0) - coalesce(pc.quantidade_recebida, 0), 0)) as quantidade
    from public.erp_pedidos_compra pc
    where pc.empresa_id = v_empresa_id
      and pc.produto_id is not null
      and pc.recebido_em is null
      and lower(coalesce(pc.status, '')) not in (
        'concluido','concluida','cancelado','cancelada',
        'recebido','recebida','finalizado','finalizada','fechado','fechada'
      )
      and not exists (
        select 1
        from public.erp_pedidos_compra_itens ci
        where ci.pedido_id = pc.id
          and ci.empresa_id = v_empresa_id
      )
    group by pc.produto_id
  ),
  compras AS (
    select produto_id, sum(quantidade) as quantidade
    from compras_abertas
    group by produto_id
  ),
  reservas AS (
    select produto_id, sum(quantidade) as quantidade
    from public.erp_estoque_reservas
    where empresa_id = v_empresa_id
      and upper(coalesce(status, '')) = 'ATIVA'
    group by produto_id
  ),
  calculo AS (
    select
      c.componente_id,
      c.nivel,
      c.quantidade_bruta,
      c.perda_estimada,
      coalesce(p.estoque_atual, 0) as estoque_atual,
      coalesce(r.quantidade, 0) as reservado,
      greatest(coalesce(p.estoque_atual, 0) - coalesce(r.quantidade, 0), 0) as quantidade_disponivel,
      coalesce(cp.quantidade, 0) as quantidade_em_compra,
      greatest(
        c.quantidade_bruta
        - greatest(coalesce(p.estoque_atual, 0) - coalesce(r.quantidade, 0), 0)
        - coalesce(cp.quantidade, 0),
        0
      ) as necessidade_liquida,
      coalesce(p.fabricado, false) as fabricado
    from consol c
    join public.erp_produtos p
      on p.id = c.componente_id
     and p.empresa_id = v_empresa_id
    left join reservas r on r.produto_id = c.componente_id
    left join compras cp on cp.produto_id = c.componente_id
  )
  insert into public.erp_mrp_necessidades (
    empresa_id, run_id, produto_raiz_id, componente_id, nivel,
    quantidade_bruta, estoque_atual, reservado, quantidade_disponivel,
    quantidade_em_compra, necessidade_liquida, perda_estimada, sugestao
  )
  select
    v_empresa_id,
    v_run_id,
    p_produto_id,
    c.componente_id,
    c.nivel,
    round(c.quantidade_bruta, 6),
    round(c.estoque_atual, 6),
    round(c.reservado, 6),
    round(c.quantidade_disponivel, 6),
    round(c.quantidade_em_compra, 6),
    round(c.necessidade_liquida, 6),
    round(c.perda_estimada, 6),
    case
      when c.necessidade_liquida <= 0 then 'SEM_NECESSIDADE'
      when c.fabricado then 'PRODUZIR'
      else 'COMPRAR'
    end
  from calculo c;

  return v_run_id;
end;
$function$
;

revoke execute on function public.erp_mrp_explodir(uuid, numeric, text) from public, anon;
grant execute on function public.erp_mrp_explodir(uuid, numeric, text) to authenticated, service_role;

commit;
