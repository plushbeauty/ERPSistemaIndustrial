-- REV-PCP-MOAGEM-RPC-HARDENING-20261202-01
-- Endurece as RPCs existentes sem criar tabelas concorrentes.
-- Valida tenant, origem, produto, lotes, percentuais, pesos e saldo antes de gravar.

begin;

create or replace function public.erp_prod_registrar_lote_moagem(
  p_codigo_lote_moido character varying,
  p_polimero_codigo character varying,
  p_tipo_origem character varying,
  p_lote_virgem_origem character varying,
  p_ordem_producao_origem character varying,
  p_maquina_origem character varying,
  p_peso_gerado_kg numeric
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_empresa_id uuid := public.erp_current_empresa_id();
  v_empresa_usuario uuid;
  v_desc text;
begin
  if auth.uid() is null or v_empresa_id is null then
    raise exception 'Sessão e empresa ativa são obrigatórias.' using errcode = '42501';
  end if;

  select u.empresa_id into v_empresa_usuario
    from public.erp_usuarios u
   where u.auth_user_id = auth.uid()
     and u.ativo = true
     and u.deleted_at is null
   limit 1;

  if v_empresa_usuario is distinct from v_empresa_id then
    raise exception 'Usuário não pertence à empresa ativa.' using errcode = '42501';
  end if;
  if public.erp_has_permission('pcp', 'editar') is distinct from true then
    raise exception 'Perfil sem permissão pcp.editar.' using errcode = '42501';
  end if;

  if nullif(btrim(coalesce(p_codigo_lote_moido, '')), '') is null
     or nullif(btrim(coalesce(p_polimero_codigo, '')), '') is null
     or p_peso_gerado_kg is null
     or p_peso_gerado_kg <= 0
     or p_peso_gerado_kg::text in ('NaN', 'Infinity', '-Infinity') then
    raise exception 'Código do lote, polímero e peso positivo são obrigatórios.' using errcode = '22023';
  end if;
  if upper(coalesce(p_tipo_origem, '')) not in ('GALHO_INJECAO', 'APARA', 'PECA_REFUGO') then
    raise exception 'Tipo de origem de moagem inválido.' using errcode = '22023';
  end if;

  select coalesce(nullif(btrim(p.descricao), ''), p.nome)
    into v_desc
    from public.erp_produtos p
   where p.empresa_id = v_empresa_id
     and p.codigo = btrim(p_polimero_codigo)
     and p.ativo = true
   limit 1;

  if v_desc is null then
    raise exception 'Polímero/resina não localizado como produto ativo da empresa.' using errcode = '22023';
  end if;

  if p_lote_virgem_origem is not null
     and not (
       exists (
         select 1 from public.erp_estoque_lotes l
          where l.empresa_id = v_empresa_id
            and (l.lote_interno = btrim(p_lote_virgem_origem) or l.lote_fornecedor = btrim(p_lote_virgem_origem))
            and upper(coalesce(l.status_inspecao, '')) in ('APROVADO', 'LIBERADO')
       )
       or exists (
         select 1 from public.erp_estoque_lotes_rastreabilidade r
          where r.empresa_id = v_empresa_id
            and r.lote_fornecedor = btrim(p_lote_virgem_origem)
            and upper(coalesce(r.status_qualidade, '')) in ('APROVADO', 'LIBERADO')
       )
     ) then
    raise exception 'Lote virgem de origem não existe ou não está liberado na empresa.' using errcode = '22023';
  end if;

  if p_ordem_producao_origem is not null
     and not exists (
       select 1 from public.erp_ordens_producao op
        where op.empresa_id = v_empresa_id
          and op.numero_op = btrim(p_ordem_producao_origem)
     ) then
    raise exception 'Ordem de produção de origem não localizada na empresa.' using errcode = '22023';
  end if;

  if p_maquina_origem is not null
     and not exists (
       select 1 from public.erp_maquinas m
        where m.empresa_id = v_empresa_id
          and (m.codigo = btrim(p_maquina_origem) or m.nome = btrim(p_maquina_origem))
          and m.ativo = true
     ) then
    raise exception 'Máquina de origem não localizada ou inativa na empresa.' using errcode = '22023';
  end if;

  if exists (
    select 1 from public.erp_moagem_lotes l
     where l.empresa_id = v_empresa_id
       and l.codigo_lote_moido = btrim(p_codigo_lote_moido)
  ) then
    raise exception 'Código de lote moído já cadastrado nesta empresa.' using errcode = '23505';
  end if;

  insert into public.erp_moagem_lotes (
    empresa_id, codigo_lote_moido, polimero_codigo, polimero_descricao,
    tipo_origem, lote_virgem_origem, ordem_producao_origem, maquina_origem,
    peso_gerado_kg, saldo_disponivel_kg, status
  ) values (
    v_empresa_id, btrim(p_codigo_lote_moido), btrim(p_polimero_codigo), v_desc,
    upper(btrim(p_tipo_origem)), nullif(btrim(coalesce(p_lote_virgem_origem, '')), ''),
    nullif(btrim(coalesce(p_ordem_producao_origem, '')), ''),
    nullif(btrim(coalesce(p_maquina_origem, '')), ''),
    round(p_peso_gerado_kg, 3), round(p_peso_gerado_kg, 3), 'DISPONIVEL'
  );
end;
$function$;

create or replace function public.erp_prod_criar_mistura_rastreavel(
  p_codigo_lote_mistura character varying,
  p_lote_principal_virgem character varying,
  p_produto_destino_codigo character varying,
  p_peso_total_kg numeric,
  p_componentes jsonb
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_empresa_id uuid := public.erp_current_empresa_id();
  v_empresa_usuario uuid;
  v_mistura_id uuid;
  v_componente jsonb;
  v_tipo text;
  v_codigo text;
  v_lote_id uuid;
  v_percentual numeric;
  v_peso numeric;
  v_percentual_total numeric := 0;
  v_peso_total numeric := 0;
  v_qtd_virgem integer := 0;
  v_lote public.erp_moagem_lotes%rowtype;
begin
  if auth.uid() is null or v_empresa_id is null then
    raise exception 'Sessão e empresa ativa são obrigatórias.' using errcode = '42501';
  end if;

  select u.empresa_id into v_empresa_usuario
    from public.erp_usuarios u
   where u.auth_user_id = auth.uid()
     and u.ativo = true
     and u.deleted_at is null
   limit 1;

  if v_empresa_usuario is distinct from v_empresa_id then
    raise exception 'Usuário não pertence à empresa ativa.' using errcode = '42501';
  end if;
  if public.erp_has_permission('pcp', 'editar') is distinct from true then
    raise exception 'Perfil sem permissão pcp.editar.' using errcode = '42501';
  end if;

  if nullif(btrim(coalesce(p_codigo_lote_mistura, '')), '') is null
     or nullif(btrim(coalesce(p_lote_principal_virgem, '')), '') is null
     or p_peso_total_kg is null
     or p_peso_total_kg <= 0
     or p_peso_total_kg::text in ('NaN', 'Infinity', '-Infinity')
     or p_componentes is null
     or jsonb_typeof(p_componentes) <> 'array'
     or jsonb_array_length(p_componentes) < 2 then
    raise exception 'Código, lote virgem, peso positivo e componentes são obrigatórios.' using errcode = '22023';
  end if;

  if p_produto_destino_codigo is not null
     and not exists (
       select 1 from public.erp_produtos p
        where p.empresa_id = v_empresa_id
          and p.codigo = btrim(p_produto_destino_codigo)
          and p.ativo = true
     ) then
    raise exception 'Produto de destino não localizado ou inativo na empresa.' using errcode = '22023';
  end if;

  if not (
    exists (
      select 1 from public.erp_estoque_lotes l
       where l.empresa_id = v_empresa_id
         and (l.lote_interno = btrim(p_lote_principal_virgem) or l.lote_fornecedor = btrim(p_lote_principal_virgem))
         and upper(coalesce(l.status_inspecao, '')) in ('APROVADO', 'LIBERADO')
    )
    or exists (
      select 1 from public.erp_estoque_lotes_rastreabilidade r
       where r.empresa_id = v_empresa_id
         and r.lote_fornecedor = btrim(p_lote_principal_virgem)
         and upper(coalesce(r.status_qualidade, '')) in ('APROVADO', 'LIBERADO')
    )
  ) then
    raise exception 'Lote principal virgem não localizado ou não liberado no estoque da empresa.' using errcode = '22023';
  end if;

  if exists (
    select 1 from public.erp_misturas_lotes m
     where m.empresa_id = v_empresa_id
       and m.codigo_lote_mistura = btrim(p_codigo_lote_mistura)
  ) then
    raise exception 'Código de lote de mistura já cadastrado nesta empresa.' using errcode = '23505';
  end if;

  insert into public.erp_misturas_lotes (
    empresa_id, codigo_lote_mistura, lote_principal_virgem,
    produto_destino_codigo, peso_total_mistura_kg
  ) values (
    v_empresa_id, btrim(p_codigo_lote_mistura), btrim(p_lote_principal_virgem),
    nullif(btrim(coalesce(p_produto_destino_codigo, '')), ''), round(p_peso_total_kg, 3)
  )
  returning id into v_mistura_id;

  for v_componente in select value from jsonb_array_elements(p_componentes)
  loop
    v_tipo := upper(coalesce(v_componente->>'tipo_material', ''));
    v_codigo := nullif(btrim(coalesce(v_componente->>'codigo_lote', '')), '');
    v_percentual := coalesce(nullif(v_componente->>'percentual', ''), '0')::numeric;
    v_peso := coalesce(nullif(v_componente->>'peso_kg', ''), '0')::numeric;

    if v_codigo is null or v_percentual <= 0 or v_peso <= 0
       or v_percentual::text in ('NaN', 'Infinity', '-Infinity')
       or v_peso::text in ('NaN', 'Infinity', '-Infinity') then
      raise exception 'Cada componente precisa de lote, percentual e peso positivos.' using errcode = '22023';
    end if;

    v_percentual_total := v_percentual_total + v_percentual;
    v_peso_total := v_peso_total + v_peso;

    if v_tipo = 'VIRGEM' then
      v_qtd_virgem := v_qtd_virgem + 1;
      if nullif(v_componente->>'lote_moido_id', '') is not null
         or v_codigo <> btrim(p_lote_principal_virgem) then
        raise exception 'O componente virgem deve referenciar exatamente o lote principal e não pode conter lote moído.' using errcode = '22023';
      end if;

      insert into public.erp_misturas_componentes (
        empresa_id, mistura_id, tipo_material, lote_moido_id,
        codigo_lote_componente, percentual, peso_componente_kg
      ) values (
        v_empresa_id, v_mistura_id, 'VIRGEM', null,
        v_codigo, round(v_percentual, 3), round(v_peso, 3)
      );

    elsif v_tipo = 'RECICLADO' then
      v_lote_id := nullif(v_componente->>'lote_moido_id', '')::uuid;
      if v_lote_id is null then
        raise exception 'Componente reciclado exige lote moído identificado.' using errcode = '22023';
      end if;

      select * into v_lote
        from public.erp_moagem_lotes l
       where l.id = v_lote_id
         and l.empresa_id = v_empresa_id
       for update;

      if not found
         or v_lote.codigo_lote_moido <> v_codigo
         or v_lote.status <> 'DISPONIVEL'
         or v_lote.saldo_disponivel_kg < v_peso then
        raise exception 'Lote reciclado inexistente, indisponível ou com saldo insuficiente: %.', v_codigo using errcode = '22023';
      end if;

      insert into public.erp_misturas_componentes (
        empresa_id, mistura_id, tipo_material, lote_moido_id,
        codigo_lote_componente, percentual, peso_componente_kg
      ) values (
        v_empresa_id, v_mistura_id, 'RECICLADO', v_lote_id,
        v_codigo, round(v_percentual, 3), round(v_peso, 3)
      );

      update public.erp_moagem_lotes
         set saldo_disponivel_kg = round(saldo_disponivel_kg - v_peso, 3),
             status = case when round(saldo_disponivel_kg - v_peso, 3) <= 0 then 'CONSUMIDO' else 'DISPONIVEL' end
       where id = v_lote_id
         and empresa_id = v_empresa_id
         and saldo_disponivel_kg >= v_peso;

      if not found then
        raise exception 'Saldo do lote reciclado mudou durante a gravação; mistura cancelada.' using errcode = '40001';
      end if;
    else
      raise exception 'Tipo de componente inválido: %.', v_tipo using errcode = '22023';
    end if;
  end loop;

  if v_qtd_virgem <> 1 then
    raise exception 'A mistura deve conter exatamente um componente virgem principal.' using errcode = '22023';
  end if;
  if abs(v_percentual_total - 100) > 0.01 then
    raise exception 'A soma dos percentuais deve ser 100%%. Valor recebido: %.', v_percentual_total using errcode = '22023';
  end if;
  if abs(v_peso_total - p_peso_total_kg) > 0.001 then
    raise exception 'A soma dos pesos dos componentes não corresponde ao peso total informado.' using errcode = '22023';
  end if;
end;
$function$;

revoke all on function public.erp_prod_registrar_lote_moagem(character varying, character varying, character varying, character varying, character varying, character varying, numeric) from public;
grant execute on function public.erp_prod_registrar_lote_moagem(character varying, character varying, character varying, character varying, character varying, character varying, numeric) to authenticated;

revoke all on function public.erp_prod_criar_mistura_rastreavel(character varying, character varying, character varying, numeric, jsonb) from public;
grant execute on function public.erp_prod_criar_mistura_rastreavel(character varying, character varying, character varying, numeric, jsonb) to authenticated;

commit;
