-- Completa o contrato fiscal do K200: propriedade/posse e participante.
ALTER TABLE public.erp_bloco_k_estoque
  ADD COLUMN IF NOT EXISTS indicador_estoque text,
  ADD COLUMN IF NOT EXISTS codigo_participante text;
ALTER TABLE public.erp_bloco_k200_itens
  ADD COLUMN IF NOT EXISTS indicador_estoque text,
  ADD COLUMN IF NOT EXISTS codigo_participante text;
ALTER TABLE public.erp_bloco_k200_itens
  DROP CONSTRAINT IF EXISTS erp_bloco_k200_itens_indicador_ck;
ALTER TABLE public.erp_bloco_k200_itens
  ADD CONSTRAINT erp_bloco_k200_itens_indicador_ck
  CHECK (indicador_estoque IN ('0','1','2')
    AND (indicador_estoque = '0' OR nullif(btrim(codigo_participante),'') IS NOT NULL));
CREATE OR REPLACE FUNCTION public.erp_bloco_k200_fechar_competencia(p_competencia date)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
DECLARE
  v_empresa uuid := public.erp_current_empresa_id();
  v_fim date;
  v_fechamento uuid;
  v_itens integer;
  v_invalidos integer;
BEGIN
  IF auth.uid() IS NULL OR v_empresa IS NULL THEN
    RAISE EXCEPTION 'SESSAO_EMPRESA_NAO_IDENTIFICADA' USING ERRCODE = '42501';
  END IF;
  IF NOT public.erp_is_master()
     AND NOT (public.erp_has_permission('inventory.read') OR public.erp_has_permission('finance.read')) THEN
    RAISE EXCEPTION 'SEM_PERMISSAO_PARA_FECHAR_K200' USING ERRCODE = '42501';
  END IF;
  IF p_competencia IS NULL OR p_competencia <> date_trunc('month', p_competencia)::date THEN
    RAISE EXCEPTION 'COMPETENCIA_DEVE_SER_O_PRIMEIRO_DIA_DO_MES' USING ERRCODE = '22023';
  END IF;
  v_fim := (p_competencia + interval '1 month - 1 day')::date;
  IF current_date <> v_fim THEN
    RAISE EXCEPTION 'K200_SOMENTE_PODE_SER_CONGELADO_NO_ULTIMO_DIA_DA_COMPETENCIA; SALDO_HISTORICO_NAO_PODE_SER_INFERIDO' USING ERRCODE = '22023';
  END IF;

  PERFORM 1 FROM public.erp_bloco_k_estoque
   WHERE empresa_id = v_empresa
   FOR SHARE;
  SELECT count(*) INTO v_itens
    FROM public.erp_bloco_k_estoque
   WHERE empresa_id = v_empresa
     AND nullif(btrim(codigo_item), '') IS NOT NULL
     AND nullif(btrim(unidade_medida), '') IS NOT NULL
     AND nullif(btrim(tipo_item), '') IS NOT NULL;
  IF v_itens = 0 THEN
    RAISE EXCEPTION 'SEM_SALDOS_FISCAIS_REAIS_PARA_K200; NENHUM_REGISTRO_FOI_GERADO' USING ERRCODE = '23514';
  END IF;
  SELECT count(*) INTO v_invalidos
    FROM public.erp_bloco_k_estoque
   WHERE empresa_id = v_empresa
     AND (
       indicador_estoque IS NULL OR indicador_estoque NOT IN ('0','1','2')
       OR (indicador_estoque IN ('1','2') AND nullif(btrim(codigo_participante), '') IS NULL)
     );
  IF v_invalidos > 0 THEN
    RAISE EXCEPTION 'CLASSIFICACAO_DE_PROPRIEDADE_K200_INCOMPLETA; INFORME IND_EST E COD_PART PARA ESTOQUE DE TERCEIROS' USING ERRCODE = '23514';
  END IF;

  INSERT INTO public.erp_bloco_k200_fechamentos
    (empresa_id, competencia, encerrado_por, quantidade_itens)
  VALUES (v_empresa, p_competencia, auth.uid(), v_itens)
  RETURNING id INTO v_fechamento;

  INSERT INTO public.erp_bloco_k200_itens
    (empresa_id, fechamento_id, codigo_item, descricao, unidade_medida,
     quantidade_saldo, tipo_item, lote_rastreabilidade, indicador_estoque, codigo_participante)
  SELECT v_empresa, v_fechamento, btrim(codigo_item), btrim(descricao),
         btrim(unidade_medida), quantidade_saldo, btrim(tipo_item),
         nullif(btrim(lote_rastreabilidade), ''), indicador_estoque,
         nullif(btrim(codigo_participante), '')
    FROM public.erp_bloco_k_estoque
   WHERE empresa_id = v_empresa
     AND nullif(btrim(codigo_item), '') IS NOT NULL
     AND nullif(btrim(unidade_medida), '') IS NOT NULL
     AND nullif(btrim(tipo_item), '') IS NOT NULL;

  RETURN jsonb_build_object(
    'fechamento_id', v_fechamento,
    'empresa_id', v_empresa,
    'competencia', p_competencia,
    'encerrado_em', now(),
    'quantidade_itens', v_itens,
    'origem', 'erp_bloco_k_estoque',
    'status', 'FECHADO'
  );
END;
$function$;
