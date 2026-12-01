create or replace function public.erp_finalizar_pedido_venda_com_mrp(
 p_cliente_id uuid,p_desconto numeric,p_itens jsonb,p_data_entrada date,p_data_entrega date,p_pedido_cliente text,p_observacoes text,p_condicao_pagamento text,p_vendedor_nome text,p_modalidade_frete text,p_transportadora_id uuid,p_valor_frete numeric,p_valor_outras_despesas numeric,p_via_entrada text,p_cfop text,p_forma_pagamento text
) returns uuid language plpgsql security definer set search_path=pg_catalog,public as $$
declare v_empresa uuid:=public.erp_current_empresa_id(); v_pedido uuid; v_numero bigint; v_item jsonb; v_produto uuid; v_quantidade numeric;
begin
 if auth.uid() is null or v_empresa is null then raise exception 'Sessão autenticada e empresa ativa são obrigatórias.' using errcode='42501'; end if;
 if not (public.erp_is_master() or public.erp_has_permission('sales.create')) then raise exception 'Sem permissão para finalizar pedidos.' using errcode='42501'; end if;
 v_pedido:=public.erp_finalizar_pedido_venda(p_cliente_id,p_desconto,p_itens,p_data_entrada,p_data_entrega,p_pedido_cliente,p_observacoes,p_condicao_pagamento,p_vendedor_nome,p_modalidade_frete,p_transportadora_id,p_valor_frete,p_valor_outras_despesas,p_via_entrada,p_cfop,p_forma_pagamento);
 for v_item in select value from jsonb_array_elements(coalesce(p_itens,'[]'::jsonb)) loop
  v_produto:=nullif(v_item->>'produto_id','')::uuid; v_quantidade:=nullif(v_item->>'quantidade','')::numeric;
  if v_produto is null or v_quantidade is null or v_quantidade<=0 then raise exception 'Item inválido para explosão MRP.' using errcode='22023'; end if;
  perform public.erp_mrp_explodir(v_produto,v_quantidade,'PEDIDO_VENDA:'||v_pedido::text);
 end loop;
 select numero into v_numero from public.erp_pedidos_venda where id=v_pedido and empresa_id=v_empresa;
 insert into public.erp_notificacoes_setor(empresa_id,setor_origem,setor_destino,titulo,mensagem,referencia_tipo,referencia_id,rota_destino)
 values
 (v_empresa,'VENDAS','PCP','Novo pedido aprovado','Pedido nº '||v_numero||' aprovado e enviado para explosão MRP. Consulte a carteira de pedidos pendentes.','PEDIDO',v_pedido,'/pageprincipal/pcp/pedidos-pendentes'),
 (v_empresa,'VENDAS','ALMOXARIFADO','Pedido reservado para separação','Pedido nº '||v_numero||' aprovado. As reservas de estoque estão disponíveis para conferência e planejamento de separação.','PEDIDO',v_pedido,'/pageprincipal/estoque/separacao');
 return v_pedido;
end; $$;
revoke all on function public.erp_finalizar_pedido_venda_com_mrp(uuid,numeric,jsonb,date,date,text,text,text,text,text,uuid,numeric,numeric,text,text,text) from public,anon;
grant execute on function public.erp_finalizar_pedido_venda_com_mrp(uuid,numeric,jsonb,date,date,text,text,text,text,text,uuid,numeric,numeric,text,text,text) to authenticated;

create or replace function public.erp_bloco_k_notificar_inconsistencia(p_competencia text,p_mensagem text)
returns uuid language plpgsql security definer set search_path=pg_catalog,public as $$
declare v_empresa uuid:=public.erp_current_empresa_id(); v_id uuid;
begin
 if auth.uid() is null or v_empresa is null then raise exception 'Sessão ERP e empresa ativa são obrigatórias.' using errcode='42501'; end if;
 if not (public.erp_is_master() or public.erp_has_permission('finance.read') or public.erp_has_permission('finance.approve') or public.erp_has_permission('production.read')) then raise exception 'Sem permissão para validar Bloco K.' using errcode='42501'; end if;
 insert into public.erp_notificacoes_setor(empresa_id,setor_origem,setor_destino,titulo,mensagem,referencia_tipo,rota_destino)
 values(v_empresa,'FINANCEIRO','FINANCEIRO','Inconsistência na validação do Bloco K',
        'Competência '||left(coalesce(p_competencia,''),7)||': '||left(coalesce(p_mensagem,'Foram encontradas pendências.'),500),
        'OP','/pageprincipal/fiscal/bloco-k-custo-real')
 returning id into v_id;
 return v_id;
end; $$;
revoke all on function public.erp_bloco_k_notificar_inconsistencia(text,text) from public,anon;
grant execute on function public.erp_bloco_k_notificar_inconsistencia(text,text) to authenticated;