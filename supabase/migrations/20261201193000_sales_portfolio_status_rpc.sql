create or replace function public.erp_vendas_carteira_status()
returns table(pedido_venda_id uuid,quantidade_reservada numeric,mrp_gerado boolean,status_mrp text)
language plpgsql stable security definer set search_path=pg_catalog,public as $$
declare v_empresa uuid:=public.erp_current_empresa_id();
begin
 if auth.uid() is null or v_empresa is null then raise exception 'Sessão autenticada e empresa ativa são obrigatórias.' using errcode='42501'; end if;
 if not (public.erp_is_master() or public.erp_has_permission('sales.read') or public.erp_has_permission('sales.create')) then raise exception 'Sem permissão para consultar a carteira comercial.' using errcode='42501'; end if;
 return query
 select p.id,
        coalesce(sum(r.quantidade) filter(where r.status='ATIVA'),0)::numeric,
        exists(select 1 from public.erp_mrp_runs m where m.empresa_id=v_empresa and m.demanda_ref='PEDIDO_VENDA:'||p.id::text),
        (select max(m.status) from public.erp_mrp_runs m where m.empresa_id=v_empresa and m.demanda_ref='PEDIDO_VENDA:'||p.id::text)
 from public.erp_pedidos_venda p
 left join public.erp_estoque_reservas r on r.pedido_venda_id=p.id and r.empresa_id=v_empresa
 where p.empresa_id=v_empresa
 group by p.id;
end; $$;
revoke all on function public.erp_vendas_carteira_status() from public,anon;
grant execute on function public.erp_vendas_carteira_status() to authenticated;