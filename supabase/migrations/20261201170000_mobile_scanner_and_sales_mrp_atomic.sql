-- SYSNQRA: sessão segura de scanner mobile + aprovação comercial com MRP atômico.
-- A sessão móvel nunca expõe leitura direta da tabela ao papel anon.
create table if not exists public.erp_mobile_scanner_sessoes (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.erp_empresas(id) on delete cascade,
  criado_por uuid not null,
  finalidade text not null,
  referencia text,
  token_hash text not null,
  status text not null default 'AGUARDANDO',
  resultado text,
  formato text,
  criado_em timestamptz not null default now(),
  expira_em timestamptz not null,
  recebido_em timestamptz,
  constraint erp_mobile_scanner_status_check check (status in ('AGUARDANDO','RECEBIDO','EXPIRADO','CANCELADO'))
);
create index if not exists idx_mobile_scanner_empresa_status
  on public.erp_mobile_scanner_sessoes (empresa_id, status, expira_em desc);
alter table public.erp_mobile_scanner_sessoes enable row level security;
drop policy if exists erp_mobile_scanner_select_own on public.erp_mobile_scanner_sessoes;
create policy erp_mobile_scanner_select_own
  on public.erp_mobile_scanner_sessoes for select to authenticated
  using (empresa_id = public.erp_current_empresa_id() and criado_por = auth.uid());
revoke all on public.erp_mobile_scanner_sessoes from anon, public;
grant select on public.erp_mobile_scanner_sessoes to authenticated;

create or replace function public.erp_mobile_scanner_criar_sessao(
  p_finalidade text default 'GERAL',
  p_referencia text default null
) returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, extensions
as $$
declare
  v_empresa uuid := public.erp_current_empresa_id();
  v_token text := encode(extensions.gen_random_bytes(32), 'hex');
  v_id uuid;
  v_finalidade text := upper(left(coalesce(nullif(btrim(p_finalidade),''),'GERAL'),40));
begin
  if auth.uid() is null or v_empresa is null then
    raise exception 'Sessão autenticada e empresa ativa são obrigatórias.' using errcode='42501';
  end if;
  if not (
    public.erp_is_master()
    or public.erp_has_permission('finance.create')
    or public.erp_has_permission('inventory.create')
    or public.erp_has_permission('production.create')
    or public.erp_has_permission('sales.create')
  ) then
    raise exception 'Sem permissão para abrir uma sessão de scanner.' using errcode='42501';
  end if;
  insert into public.erp_mobile_scanner_sessoes
    (empresa_id, criado_por, finalidade, referencia, token_hash, expira_em)
  values
    (v_empresa, auth.uid(), v_finalidade, nullif(left(btrim(coalesce(p_referencia,'')),160),''),
     encode(extensions.digest(v_token,'sha256'),'hex'), now() + interval '10 minutes')
  returning id into v_id;
  return jsonb_build_object('sessao_id',v_id,'token',v_token,'expira_em',now()+interval '10 minutes');
end;
$$;
revoke all on function public.erp_mobile_scanner_criar_sessao(text,text) from public, anon;
grant execute on function public.erp_mobile_scanner_criar_sessao(text,text) to authenticated;

create or replace function public.erp_mobile_scanner_receber(
  p_sessao_id uuid,
  p_token text,
  p_resultado text,
  p_formato text default null
) returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, extensions
as $$
declare
  v_status text;
begin
  if p_sessao_id is null or coalesce(length(p_token),0) < 40
     or nullif(btrim(coalesce(p_resultado,'')),'') is null
     or length(p_resultado) > 4096 then
    raise exception 'Leitura inválida.' using errcode='22023';
  end if;
  update public.erp_mobile_scanner_sessoes s
     set resultado = left(btrim(p_resultado),4096),
         formato = nullif(left(btrim(coalesce(p_formato,'')),40),''),
         status = 'RECEBIDO',
         recebido_em = now()
   where s.id = p_sessao_id
     and s.token_hash = encode(extensions.digest(p_token,'sha256'),'hex')
     and s.status = 'AGUARDANDO'
     and s.expira_em > now()
  returning s.status into v_status;
  if v_status is null then
    raise exception 'Sessão inválida, expirada ou já utilizada.' using errcode='42501';
  end if;
  return jsonb_build_object('recebido',true,'status',v_status);
end;
$$;
revoke all on function public.erp_mobile_scanner_receber(uuid,text,text,text) from public;
grant execute on function public.erp_mobile_scanner_receber(uuid,text,text,text) to anon, authenticated;

-- A chamada do pedido e as explosões MRP ocorrem na mesma transação:
-- se qualquer explosão falhar, o pedido também sofre rollback.
create or replace function public.erp_finalizar_pedido_venda_com_mrp(
  p_cliente_id uuid,
  p_desconto numeric,
  p_itens jsonb,
  p_data_entrada date,
  p_data_entrega date,
  p_pedido_cliente text,
  p_observacoes text,
  p_condicao_pagamento text,
  p_vendedor_nome text,
  p_modalidade_frete text,
  p_transportadora_id uuid,
  p_valor_frete numeric,
  p_valor_outras_despesas numeric,
  p_via_entrada text,
  p_cfop text,
  p_forma_pagamento text
) returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_empresa uuid := public.erp_current_empresa_id();
  v_pedido uuid;
  v_item jsonb;
  v_produto uuid;
  v_quantidade numeric;
begin
  if auth.uid() is null or v_empresa is null then
    raise exception 'Sessão autenticada e empresa ativa são obrigatórias.' using errcode='42501';
  end if;
  if not (public.erp_is_master() or public.erp_has_permission('sales.create')) then
    raise exception 'Sem permissão para finalizar pedidos.' using errcode='42501';
  end if;
  if not (public.erp_is_master() or public.erp_has_permission('production.create')) then
    raise exception 'O perfil não possui permissão para gerar necessidades do PCP/MRP.' using errcode='42501';
  end if;

  v_pedido := public.erp_finalizar_pedido_venda(
    p_cliente_id, p_desconto, p_itens, p_data_entrada, p_data_entrega,
    p_pedido_cliente, p_observacoes, p_condicao_pagamento, p_vendedor_nome,
    p_modalidade_frete, p_transportadora_id, p_valor_frete,
    p_valor_outras_despesas, p_via_entrada, p_cfop, p_forma_pagamento
  );

  for v_item in select value from jsonb_array_elements(coalesce(p_itens,'[]'::jsonb))
  loop
    v_produto := nullif(v_item->>'produto_id','')::uuid;
    v_quantidade := nullif(v_item->>'quantidade','')::numeric;
    if v_produto is null or v_quantidade is null or v_quantidade <= 0 then
      raise exception 'Item inválido para explosão MRP.' using errcode='22023';
    end if;
    perform public.erp_mrp_explodir(
      v_produto, v_quantidade, 'PEDIDO_VENDA:' || v_pedido::text
    );
  end loop;
  return v_pedido;
end;
$$;
revoke all on function public.erp_finalizar_pedido_venda_com_mrp(uuid,numeric,jsonb,date,date,text,text,text,text,text,uuid,numeric,numeric,text,text,text) from public, anon;
grant execute on function public.erp_finalizar_pedido_venda_com_mrp(uuid,numeric,jsonb,date,date,text,text,text,text,text,uuid,numeric,numeric,text,text,text) to authenticated;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'erp_mobile_scanner_sessoes'
  ) then
    alter publication supabase_realtime add table public.erp_mobile_scanner_sessoes;
  end if;
end $$;
