-- Registro auditável de retificação financeira com RBAC e isolamento por empresa.
-- Não executa baixa, cancelamento fiscal, reabertura de título ou lançamento inverso.
drop function if exists public.erp_fiscal_estornar_documento(text,date,text);

create or replace function public.erp_fiscal_estornar_documento(
  p_documento_id uuid,
  p_source_table text,
  p_tipo_documento text,
  p_data_estorno date,
  p_justificativa text,
  p_acao_titulo text,
  p_comprovante_path text,
  p_code text
)
returns uuid
language plpgsql
security invoker
set search_path = public
as $function$
declare
  v_empresa uuid;
  v_id uuid;
  v_documento_alvo text;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  if lower(btrim(coalesce(p_code, ''))) <> 'finance.update'
     or not public.erp_has_permission('finance.update') then
    raise exception 'FINANCE_UPDATE_REQUIRED';
  end if;

  if p_documento_id is null or p_data_estorno is null
     or length(btrim(coalesce(p_justificativa, ''))) < 25 then
    raise exception 'DADOS_DO_ESTORNO_INVALIDOS';
  end if;

  if p_comprovante_path is not null then
    raise exception 'COMPROVANTE_NAO_SUPORTADO_NESTA_REVISAO';
  end if;

  if p_acao_titulo not in ('REABRIR', 'CANCELAR', 'SEM_VINCULO') then
    raise exception 'ACAO_DE_TITULO_INVALIDA';
  end if;

  if (p_tipo_documento in ('TITULO', 'NOTA_DEBITO') and p_source_table <> 'erp_financeiro_titulos')
     or (p_tipo_documento = 'BAIXA' and p_source_table <> 'erp_financeiro_baixas')
     or p_tipo_documento not in ('TITULO', 'NOTA_DEBITO', 'BAIXA') then
    raise exception 'ORIGEM_DOCUMENTAL_NAO_SUPORTADA';
  end if;

  if p_source_table not in ('erp_financeiro_titulos', 'erp_financeiro_baixas') then
    raise exception 'ORIGEM_DOCUMENTAL_NAO_SUPORTADA';
  end if;

  execute format('select empresa_id from public.%I where id = $1', p_source_table)
    into v_empresa using p_documento_id;

  if v_empresa is null then
    raise exception 'DOCUMENTO_NAO_ENCONTRADO_NA_EMPRESA';
  end if;

  if not public.erp_is_master()
     and v_empresa is distinct from public.erp_current_empresa_id() then
    raise exception 'CROSS_TENANT_ACCESS_DENIED';
  end if;

  v_documento_alvo := p_source_table || ':' || p_documento_id::text;
  if exists (
    select 1 from public.erp_fiscal_estornos
    where empresa_id = v_empresa and documento_alvo = v_documento_alvo
  ) then
    raise exception 'DOCUMENTO_JA_POSSUI_REGISTRO_DE_ESTORNO';
  end if;

  insert into public.erp_fiscal_estornos(
    empresa_id, documento_alvo, data_estorno, justificativa, documento_estornado_id
  )
  values (
    v_empresa,
    v_documento_alvo,
    p_data_estorno,
    format('[tipo=%s;acao_solicitada=%s;origem=%s] %s',
      p_tipo_documento, p_acao_titulo, p_source_table, btrim(p_justificativa)),
    null
  )
  returning id into v_id;

  return v_id;
end;
$function$;

revoke all on function public.erp_fiscal_estornar_documento(uuid,text,text,date,text,text,text,text) from public, anon;
grant execute on function public.erp_fiscal_estornar_documento(uuid,text,text,date,text,text,text,text) to authenticated;
