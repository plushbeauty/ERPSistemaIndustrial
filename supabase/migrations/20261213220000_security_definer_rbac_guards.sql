-- Exige sessão, empresa ativa e permissão de módulo nas rotinas de escrita sem guarda própria.
BEGIN;

CREATE OR REPLACE FUNCTION public.erp_registrar_manutencao_molde(
  p_molde_id uuid,
  p_tipo text,
  p_data date,
  p_descricao text,
  p_pecas text DEFAULT NULL::text,
  p_tecnico text DEFAULT NULL::text,
  p_reset_ciclos boolean DEFAULT true
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public'
AS $function$
DECLARE
  v_empresa_id uuid := public.erp_current_empresa_id();
  v_ciclos_atuais bigint;
  v_next_rev integer;
  v_hist_id uuid;
BEGIN
  IF auth.uid() IS NULL OR v_empresa_id IS NULL THEN
    RAISE EXCEPTION 'Sessão ou empresa não identificada.' USING ERRCODE = '42501';
  END IF;

  IF NOT (public.erp_is_master() OR public.erp_has_permission('manutencao.editar')) THEN
    RAISE EXCEPTION 'Usuário sem permissão para registrar manutenção do molde.' USING ERRCODE = '42501';
  END IF;

  SELECT ciclos_atuais
    INTO v_ciclos_atuais
    FROM public.erp_moldes
   WHERE id = p_molde_id AND empresa_id = v_empresa_id
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Molde não encontrado na empresa ativa.';
  END IF;

  SELECT COALESCE(MAX(revisao), 0) + 1
    INTO v_next_rev
    FROM public.erp_moldes_manutencao_historico
   WHERE molde_id = p_molde_id AND empresa_id = v_empresa_id;

  INSERT INTO public.erp_moldes_manutencao_historico (
    empresa_id, molde_id, revisao, tipo, data_intervencao,
    descricao, pecas_trocadas, tecnico_responsavel, ciclos_no_momento, zerou_ciclos
  )
  VALUES (
    v_empresa_id, p_molde_id, v_next_rev, p_tipo, COALESCE(p_data, CURRENT_DATE),
    p_descricao, NULLIF(TRIM(COALESCE(p_pecas, '')), ''), p_tecnico,
    COALESCE(v_ciclos_atuais, 0), COALESCE(p_reset_ciclos, false)
  )
  RETURNING id INTO v_hist_id;

  UPDATE public.erp_moldes
     SET ciclos_atuais = CASE WHEN COALESCE(p_reset_ciclos, false) THEN 0 ELSE ciclos_atuais END,
         status = 'DISPONIVEL'
   WHERE id = p_molde_id AND empresa_id = v_empresa_id;

  RETURN v_hist_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.erp_estoque_fechar_snapshot_k200(p_competencia date)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public'
AS $function$
DECLARE
  v_empresa_id uuid := public.erp_current_empresa_id();
  v_data_limite timestamptz := ((date_trunc('month', p_competencia) + INTERVAL '1 month') - INTERVAL '1 second');
  v_count integer := 0;
BEGIN
  IF auth.uid() IS NULL OR v_empresa_id IS NULL THEN
    RAISE EXCEPTION 'Sessão ou empresa não identificada.' USING ERRCODE = '42501';
  END IF;

  IF NOT (public.erp_is_master() OR public.erp_has_permission('inventory.update')) THEN
    RAISE EXCEPTION 'Usuário sem permissão para fechar o snapshot de estoque.' USING ERRCODE = '42501';
  END IF;

  IF p_competencia IS NULL THEN
    RAISE EXCEPTION 'Competência obrigatória.' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.erp_estoque_snapshot_mensal (
    empresa_id, competencia, produto_id, codigo_sku, unidade,
    quantidade_fechamento, indicador_propriedade
  )
  SELECT
    p.empresa_id,
    date_trunc('month', p_competencia)::date,
    p.id,
    p.codigo,
    p.unidade,
    COALESCE((
      SELECT SUM(
        CASE
          WHEN LOWER(m.tipo) IN ('entrada', 'ajuste_positivo', 'producao') THEN m.quantidade
          WHEN LOWER(m.tipo) IN ('saida', 'ajuste_negativo', 'consumo') THEN -m.quantidade
          ELSE 0
        END
      )
      FROM public.erp_estoque_movimentos m
      WHERE m.empresa_id = p.empresa_id
        AND m.produto_id = p.id
        AND m.created_at <= v_data_limite
    ), 0),
    '0'
  FROM public.erp_produtos p
  WHERE p.empresa_id = v_empresa_id
    AND p.ativo = true
  ON CONFLICT (empresa_id, competencia, produto_id, indicador_propriedade)
  DO UPDATE SET
    quantidade_fechamento = EXCLUDED.quantidade_fechamento,
    criado_em = now();

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.erp_registrar_manutencao_molde(uuid, text, date, text, text, text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.erp_registrar_manutencao_molde(uuid, text, date, text, text, text, boolean) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.erp_estoque_fechar_snapshot_k200(date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.erp_estoque_fechar_snapshot_k200(date) TO authenticated;

COMMIT;
