-- Endurece leitura/escrita tenant-scoped para as filas e snapshots fiscais.
DROP POLICY IF EXISTS erp_expedicao_romaneio_fila_select_tenant ON public.erp_expedicao_romaneio_fila;
CREATE POLICY erp_expedicao_romaneio_fila_select_tenant
  ON public.erp_expedicao_romaneio_fila FOR SELECT TO authenticated
  USING (public.erp_is_master()
    OR (empresa_id = public.erp_current_empresa_id()
      AND public.erp_has_permission('expedicao','ver')));

DROP POLICY IF EXISTS erp_expedicao_romaneio_fila_insert_tenant ON public.erp_expedicao_romaneio_fila;
CREATE POLICY erp_expedicao_romaneio_fila_insert_tenant
  ON public.erp_expedicao_romaneio_fila FOR INSERT TO authenticated
  WITH CHECK (public.erp_is_master()
    OR (empresa_id = public.erp_current_empresa_id()
      AND public.erp_has_permission('expedicao','criar')));

DROP POLICY IF EXISTS erp_expedicao_romaneio_fila_update_tenant ON public.erp_expedicao_romaneio_fila;
CREATE POLICY erp_expedicao_romaneio_fila_update_tenant
  ON public.erp_expedicao_romaneio_fila FOR UPDATE TO authenticated
  USING (public.erp_is_master()
    OR (empresa_id = public.erp_current_empresa_id()
      AND public.erp_has_permission('expedicao','editar')))
  WITH CHECK (public.erp_is_master()
    OR (empresa_id = public.erp_current_empresa_id()
      AND public.erp_has_permission('expedicao','editar')));

DROP POLICY IF EXISTS erp_bloco_k200_fechamentos_tenant ON public.erp_bloco_k200_fechamentos;
CREATE POLICY erp_bloco_k200_fechamentos_tenant
  ON public.erp_bloco_k200_fechamentos FOR ALL TO authenticated
  USING (public.erp_is_master()
    OR (empresa_id = public.erp_current_empresa_id()
      AND (public.erp_has_permission('inventory.read') OR public.erp_has_permission('finance.read'))))
  WITH CHECK (public.erp_is_master()
    OR (empresa_id = public.erp_current_empresa_id()
      AND public.erp_has_permission('inventory.update')));

DROP POLICY IF EXISTS erp_bloco_k200_itens_tenant ON public.erp_bloco_k200_itens;
CREATE POLICY erp_bloco_k200_itens_tenant
  ON public.erp_bloco_k200_itens FOR ALL TO authenticated
  USING (public.erp_is_master()
    OR (empresa_id = public.erp_current_empresa_id()
      AND (public.erp_has_permission('inventory.read') OR public.erp_has_permission('finance.read'))))
  WITH CHECK (public.erp_is_master()
    OR (empresa_id = public.erp_current_empresa_id()
      AND public.erp_has_permission('inventory.update')));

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
     AND NOT (public.erp_has_permission('inventory.update')) THEN
    RAISE EXCEPTION 'SEM_PERMISSAO_INVENTORY_UPDATE_PARA_FECHAR_K200' USING ERRCODE = '42501';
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
    FROM (
      SELECT btrim(codigo_item), indicador_estoque, coalesce(nullif(btrim(codigo_participante), ''), '')
        FROM public.erp_bloco_k_estoque
       WHERE empresa_id = v_empresa
       GROUP BY btrim(codigo_item), indicador_estoque, coalesce(nullif(btrim(codigo_participante), ''), '')
    ) grupos;
  IF v_itens = 0 THEN
    RAISE EXCEPTION 'SEM_SALDOS_FISCAIS_REAIS_PARA_K200; NENHUM_REGISTRO_FOI_GERADO' USING ERRCODE = '23514';
  END IF;
  SELECT count(*) INTO v_invalidos
    FROM public.erp_bloco_k_estoque
   WHERE empresa_id = v_empresa
     AND (
       nullif(btrim(codigo_item), '') IS NULL
       OR nullif(btrim(descricao), '') IS NULL
       OR nullif(btrim(unidade_medida), '') IS NULL
       OR nullif(btrim(tipo_item), '') IS NULL
       OR quantidade_saldo < 0
       OR indicador_estoque IS NULL OR indicador_estoque NOT IN ('0','1','2')
       OR (indicador_estoque IN ('1','2') AND nullif(btrim(codigo_participante), '') IS NULL)
     );
  SELECT v_invalidos + count(*) INTO v_invalidos
    FROM (
      SELECT btrim(codigo_item), indicador_estoque, coalesce(nullif(btrim(codigo_participante), ''), '')
        FROM public.erp_bloco_k_estoque
       WHERE empresa_id = v_empresa
       GROUP BY btrim(codigo_item), indicador_estoque, coalesce(nullif(btrim(codigo_participante), ''), '')
      HAVING count(DISTINCT btrim(descricao)) > 1
          OR count(DISTINCT btrim(unidade_medida)) > 1
          OR count(DISTINCT btrim(tipo_item)) > 1
    ) conflitos;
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
  SELECT v_empresa, v_fechamento, btrim(codigo_item), max(btrim(descricao)),
         max(btrim(unidade_medida)), sum(quantidade_saldo), max(btrim(tipo_item)),
         string_agg(DISTINCT nullif(btrim(lote_rastreabilidade), ''), ','),
         indicador_estoque, nullif(btrim(codigo_participante), '')
    FROM public.erp_bloco_k_estoque
   WHERE empresa_id = v_empresa
   GROUP BY btrim(codigo_item), indicador_estoque, nullif(btrim(codigo_participante), '');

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
