-- REV-FIN-RETIFICACAO-AUDITAVEL-20261202-01
-- RPC transacional aditiva para retificar somente títulos MANUAIS ainda abertos.
-- Preserva baixas, distribui o novo saldo entre parcelas em aberto e grava snapshots imutáveis.
-- Não cria tabelas nem altera contratos existentes.

begin;

create or replace function public.erp_financeiro_retificar_titulo(
  p_titulo_id uuid,
  p_novo_valor numeric,
  p_nova_data date,
  p_nova_categoria text,
  p_novo_centro_custo text,
  p_motivo text,
  p_justificativa text,
  p_anexo_path text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_empresa_id uuid := public.erp_current_empresa_id();
  v_user_id uuid;
  v_user_empresa uuid;
  v_titulo public.erp_financeiro_titulos%rowtype;
  v_parcela public.erp_financeiro_parcelas%rowtype;
  v_total_pago numeric(18,2) := 0;
  v_saldo_aberto numeric(18,2) := 0;
  v_novo_saldo_aberto numeric(18,2) := 0;
  v_quantidade_abertas integer := 0;
  v_indice integer := 0;
  v_alocado numeric(18,2) := 0;
  v_restante numeric(18,2) := 0;
  v_parcela_paga numeric(18,2) := 0;
  v_novo_saldo_parcela numeric(18,2) := 0;
  v_primeira_parcela_id uuid;
  v_parcelas_antes jsonb;
  v_parcelas_depois jsonb;
  v_antes jsonb;
  v_depois jsonb;
  v_auditoria_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Sessão autenticada obrigatória.' using errcode = '42501';
  end if;
  if v_empresa_id is null or p_titulo_id is null then
    raise exception 'Empresa ativa e título são obrigatórios.' using errcode = '22023';
  end if;
  if p_novo_valor is null or p_novo_valor <= 0 or p_nova_data is null then
    raise exception 'Novo valor positivo e vencimento válido são obrigatórios.' using errcode = '22023';
  end if;
  if nullif(btrim(coalesce(p_motivo, '')), '') is null
     or length(btrim(coalesce(p_justificativa, ''))) < 12
     or length(p_justificativa) > 2000 then
    raise exception 'Motivo e justificativa de 12 a 2000 caracteres são obrigatórios.' using errcode = '22023';
  end if;
  if p_motivo not in ('Correção cadastral', 'Reprogramação financeira', 'Correção de valor', 'Correção de classificação', 'Outro') then
    raise exception 'Motivo de retificação inválido.' using errcode = '22023';
  end if;
  if p_anexo_path is not null
     and (p_anexo_path not like v_empresa_id::text || '/' || p_titulo_id::text || '/%'
          or position('..' in p_anexo_path) > 0) then
    raise exception 'O comprovante não pertence ao diretório autorizado do título.' using errcode = '42501';
  end if;

  select u.id, u.empresa_id
    into v_user_id, v_user_empresa
    from public.erp_usuarios u
   where u.auth_user_id = auth.uid()
     and u.ativo = true
     and u.deleted_at is null
   limit 1;

  if v_user_id is null or v_user_empresa is distinct from v_empresa_id then
    raise exception 'Usuário ERP ativo não pertence à empresa da sessão.' using errcode = '42501';
  end if;
  if public.erp_has_permission('financeiro', 'lancar') is distinct from true then
    raise exception 'Usuário sem permissão para retificar títulos financeiros.' using errcode = '42501';
  end if;

  select t.*
    into v_titulo
    from public.erp_financeiro_titulos t
   where t.id = p_titulo_id
     and t.empresa_id = v_empresa_id
   for update;

  if not found then
    raise exception 'Título não localizado na empresa ativa.' using errcode = '42501';
  end if;
  if v_titulo.origem_tipo <> 'MANUAL' or v_titulo.status not in ('ABERTO', 'PARCIAL') then
    raise exception 'Somente títulos manuais em aberto ou parcialmente baixados podem ser retificados.' using errcode = '22023';
  end if;

  perform 1
    from public.erp_financeiro_parcelas p
   where p.empresa_id = v_empresa_id
     and p.titulo_id = p_titulo_id
   order by p.numero
   for update;

  select
    coalesce(sum(p.valor - p.saldo), 0)::numeric(18,2),
    coalesce(sum(p.saldo), 0)::numeric(18,2),
    count(*) filter (where p.saldo > 0)::integer,
    coalesce(jsonb_agg(to_jsonb(p) order by p.numero), '[]'::jsonb)
    into v_total_pago, v_saldo_aberto, v_quantidade_abertas, v_parcelas_antes
    from public.erp_financeiro_parcelas p
   where p.empresa_id = v_empresa_id
     and p.titulo_id = p_titulo_id;

  if v_quantidade_abertas = 0 or v_saldo_aberto <= 0 then
    raise exception 'O título não possui parcelas com saldo aberto para redistribuição.' using errcode = '22023';
  end if;

  if round(p_novo_valor, 2) <= v_total_pago then
    raise exception 'O novo total deve ser maior que o valor já liquidado; baixas existentes são imutáveis.' using errcode = '22023';
  end if;

  v_novo_saldo_aberto := round(p_novo_valor, 2) - v_total_pago;
  if v_novo_saldo_aberto < (v_quantidade_abertas * 0.01) then
    raise exception 'O novo saldo não comporta o valor mínimo de R$ 0,01 por parcela aberta.' using errcode = '22023';
  end if;

  v_antes := jsonb_build_object(
    'titulo', to_jsonb(v_titulo),
    'parcelas', v_parcelas_antes
  );

  v_restante := v_novo_saldo_aberto;
  for v_parcela in
    select p.*
      from public.erp_financeiro_parcelas p
     where p.empresa_id = v_empresa_id
       and p.titulo_id = p_titulo_id
       and p.saldo > 0
     order by p.numero
     for update
  loop
    v_indice := v_indice + 1;
    v_parcela_paga := round(v_parcela.valor - v_parcela.saldo, 2);

    if v_indice = v_quantidade_abertas then
      v_novo_saldo_parcela := v_restante;
    else
      v_novo_saldo_parcela := round(v_novo_saldo_aberto * (v_parcela.saldo / v_saldo_aberto), 2);
      v_novo_saldo_parcela := greatest(
        0.01,
        least(v_novo_saldo_parcela, v_restante - ((v_quantidade_abertas - v_indice) * 0.01))
      );
    end if;

    if v_primeira_parcela_id is null then
      v_primeira_parcela_id := v_parcela.id;
    end if;

    update public.erp_financeiro_parcelas
       set valor = round(v_parcela_paga + v_novo_saldo_parcela, 2),
           saldo = v_novo_saldo_parcela,
           vencimento = case when v_indice = 1 then p_nova_data else vencimento end,
           status = case when v_parcela_paga > 0 then 'PARCIAL' else 'ABERTO' end
     where id = v_parcela.id
       and empresa_id = v_empresa_id;

    v_alocado := v_alocado + v_novo_saldo_parcela;
    v_restante := round(v_novo_saldo_aberto - v_alocado, 2);
  end loop;

  update public.erp_financeiro_titulos
     set valor_total = round(p_novo_valor, 2),
         categoria = nullif(btrim(coalesce(p_nova_categoria, '')), ''),
         centro_custo = nullif(btrim(coalesce(p_novo_centro_custo, '')), ''),
         status = case when v_total_pago > 0 then 'PARCIAL' else 'ABERTO' end,
         atualizado_em = now()
   where id = p_titulo_id
     and empresa_id = v_empresa_id;

  select coalesce(jsonb_agg(to_jsonb(p) order by p.numero), '[]'::jsonb)
    into v_parcelas_depois
    from public.erp_financeiro_parcelas p
   where p.empresa_id = v_empresa_id
     and p.titulo_id = p_titulo_id;

  select t.*
    into v_titulo
    from public.erp_financeiro_titulos t
   where t.id = p_titulo_id
     and t.empresa_id = v_empresa_id;

  v_depois := jsonb_build_object(
    'titulo', to_jsonb(v_titulo),
    'parcelas', v_parcelas_depois
  );

  insert into public.erp_financeiro_retificacoes (
    empresa_id, titulo_id, parcela_id, tipo_retificacao,
    dados_antes, dados_depois, justificativa, anexo_path, usuario_id
  ) values (
    v_empresa_id, p_titulo_id, v_primeira_parcela_id, p_motivo,
    v_antes, v_depois, btrim(p_justificativa), p_anexo_path, v_user_id
  )
  returning id into v_auditoria_id;

  return v_auditoria_id;
end;
$function$;

revoke all on function public.erp_financeiro_retificar_titulo(uuid, numeric, date, text, text, text, text, text) from public;
grant execute on function public.erp_financeiro_retificar_titulo(uuid, numeric, date, text, text, text, text, text) to authenticated;

commit;
