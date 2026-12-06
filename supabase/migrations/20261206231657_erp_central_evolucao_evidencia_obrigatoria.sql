-- SYSNQRA ERP INDUSTRIAL — EVIDÊNCIA OBRIGATÓRIA PARA CONCLUSÃO
-- @AUTOR: FernandoSch
-- @DATA_REVISAO_APROVACAO: 2026-12-06
-- @REVISAO: REV-CENTRAL-EVIDENCIA-CONCLUSAO-20261206-01
-- @FINALIDADE: Impedir conclusão de item da Central sem evidência rastreável.
-- @STATUS_APROVACAO: APLICADA NO SUPABASE — validar via migration history.
--
-- Mantém SECURITY INVOKER, RLS, grants e assinatura da RPC existentes.
-- Não altera status existentes nem permite auto-conclusão de tarefas.

create or replace function public.erp_central_evolucao_mudar_situacao(
  p_item_id uuid,
  p_situacao text,
  p_nota text default ''
)
returns boolean
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  anterior text;
  empresa uuid;
begin
  if p_situacao is null or p_situacao not in ('pendente','em_andamento','concluido','bloqueado','nao_aplicavel') then
    raise exception 'Situação inválida: %', coalesce(p_situacao, 'null')
      using errcode = '22023';
  end if;

  if p_situacao = 'concluido' and nullif(trim(coalesce(p_nota, '')), '') is null then
    raise exception 'Conclusão exige evidência verificável (teste, resultado e referência do commit/Preview).'
      using errcode = '22023';
  end if;

  select situacao, empresa_id into anterior, empresa
    from public.erp_central_evolucao_item
   where id = p_item_id
     for update;

  if anterior is null then
    raise exception 'Item da Central de Evolução não encontrado ou fora do seu escopo de acesso.'
      using errcode = 'P0002';
  end if;

  if anterior = p_situacao then
    return true;
  end if;

  update public.erp_central_evolucao_item
     set situacao = p_situacao,
         atualizado_por = (select auth.uid()),
         updated_at = now()
   where id = p_item_id;

  insert into public.erp_central_evolucao_evento
    (empresa_id, item_id, quem, tipo_evento, de_valor, para_valor, nota)
  values (empresa, p_item_id, public.erp_central_evolucao_ultima_quem(), 'situacao',
          anterior, p_situacao, coalesce(nullif(trim(p_nota), ''), ''));

  return true;
end;
$$;

revoke all on function public.erp_central_evolucao_mudar_situacao(uuid, text, text) from public, anon;
grant execute on function public.erp_central_evolucao_mudar_situacao(uuid, text, text) to authenticated;

comment on function public.erp_central_evolucao_mudar_situacao(uuid, text, text) is
  'Grava situação e histórico sob RLS. Exige evidência não vazia ao concluir um item.';
