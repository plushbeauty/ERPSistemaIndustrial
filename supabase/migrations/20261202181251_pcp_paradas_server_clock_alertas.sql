-- PCP: horários de paradas definidos pelo PostgreSQL, trava transacional e alertas setoriais.
-- Tabela existente: public.erp_producao_paradas. Nenhuma tabela operacional paralela é criada.

CREATE UNIQUE INDEX IF NOT EXISTS uq_erp_producao_paradas_one_open_per_empresa
  ON public.erp_producao_paradas (empresa_id)
  WHERE status = 'ABERTA'
    AND fim IS NULL
    AND ordem_manutencao_id IS NULL;

CREATE OR REPLACE FUNCTION public.erp_producao_paradas_server_clock()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'pg_catalog', 'public'
AS $function$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.inicio := clock_timestamp();
    NEW.created_at := clock_timestamp();
  ELSIF TG_OP = 'UPDATE'
    AND OLD.status = 'ABERTA'
    AND OLD.fim IS NULL
    AND NEW.status = 'ENCERRADA' THEN
    NEW.fim := clock_timestamp();
  END IF;

  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS trg_erp_producao_paradas_server_clock
  ON public.erp_producao_paradas;

REVOKE ALL ON FUNCTION public.erp_producao_paradas_server_clock() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER trg_erp_producao_paradas_server_clock
  BEFORE INSERT OR UPDATE ON public.erp_producao_paradas
  FOR EACH ROW
  EXECUTE FUNCTION public.erp_producao_paradas_server_clock();

ALTER TABLE public.erp_notificacoes_setor
  DROP CONSTRAINT IF EXISTS erp_notificacoes_setor_referencia_tipo_check;

ALTER TABLE public.erp_notificacoes_setor
  ADD CONSTRAINT erp_notificacoes_setor_referencia_tipo_check
  CHECK (referencia_tipo = ANY (ARRAY['PEDIDO','OP','REQUISICAO','TITULO','RPNC','PARADA']::text[]));

CREATE UNIQUE INDEX IF NOT EXISTS uq_erp_notificacoes_setor_parada_evento
  ON public.erp_notificacoes_setor (empresa_id, referencia_id, titulo)
  WHERE referencia_tipo = 'PARADA'
    AND referencia_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.erp_pcp_processar_alertas_paradas()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public'
AS $function$
DECLARE
  v_empresa uuid := public.erp_current_empresa_id();
  v_total integer := 0;
  v_rows integer := 0;
BEGIN
  IF auth.uid() IS NULL OR v_empresa IS NULL THEN
    RETURN 0;
  END IF;

  IF NOT (
    public.erp_is_master()
    OR public.erp_has_permission('production.read')
    OR public.erp_has_permission('production.update')
    OR public.erp_has_permission('manutencao.ver')
    OR public.erp_has_permission('manutencao.editar')
  ) THEN
    RETURN 0;
  END IF;

  INSERT INTO public.erp_notificacoes_setor (
    empresa_id, setor_origem, setor_destino, titulo, mensagem,
    referencia_tipo, referencia_id, rota_destino
  )
  SELECT
    p.empresa_id,
    'PCP',
    'PCP',
    'Parada não programada aberta',
    'Máquina ' || COALESCE(NULLIF(m.codigo, ''), p.maquina_id::text)
      || ': ' || p.motivo
      || '. A parada foi aberta em ' || to_char(p.inicio, 'DD/MM/YYYY HH24:MI:SS')
      || '. Consulte o Diário de Paradas.',
    'PARADA',
    p.id,
    '/pageprincipal/pcp/paradas'
  FROM public.erp_producao_paradas p
  LEFT JOIN public.erp_maquinas m
    ON m.id = p.maquina_id
   AND m.empresa_id = p.empresa_id
  WHERE p.empresa_id = v_empresa
    AND p.status = 'ABERTA'
    AND p.fim IS NULL
    AND p.ordem_manutencao_id IS NULL
    AND p.motivo = ANY (ARRAY[
      'MANUTENÇÃO MECÂNICA / ELÉTRICA',
      'FALTA DE MATÉRIA-PRIMA',
      'AJUSTE DE PROCESSO / QUALIDADE'
    ]::text[])
    AND NOT EXISTS (
      SELECT 1
      FROM public.erp_notificacoes_setor n
      WHERE n.empresa_id = p.empresa_id
        AND n.referencia_tipo = 'PARADA'
        AND n.referencia_id = p.id
        AND n.titulo = 'Parada não programada aberta'
    )
  ON CONFLICT DO NOTHING;

  GET DIAGNOSTICS v_rows = ROW_COUNT;
  v_total := v_total + v_rows;

  INSERT INTO public.erp_notificacoes_setor (
    empresa_id, setor_origem, setor_destino, titulo, mensagem,
    referencia_tipo, referencia_id, rota_destino
  )
  SELECT
    p.empresa_id,
    'PCP',
    'PCP',
    'Parada não programada acima de 30 minutos',
    'Máquina ' || COALESCE(NULLIF(m.codigo, ''), p.maquina_id::text)
      || ': ' || p.motivo
      || '. A parada permanece aberta há mais de 30 minutos. Verifique a ocorrência.',
    'PARADA',
    p.id,
    '/pageprincipal/pcp/paradas'
  FROM public.erp_producao_paradas p
  LEFT JOIN public.erp_maquinas m
    ON m.id = p.maquina_id
   AND m.empresa_id = p.empresa_id
  WHERE p.empresa_id = v_empresa
    AND p.status = 'ABERTA'
    AND p.fim IS NULL
    AND p.ordem_manutencao_id IS NULL
    AND p.inicio <= clock_timestamp() - interval '30 minutes'
    AND p.motivo = ANY (ARRAY[
      'MANUTENÇÃO MECÂNICA / ELÉTRICA',
      'FALTA DE MATÉRIA-PRIMA',
      'AJUSTE DE PROCESSO / QUALIDADE'
    ]::text[])
    AND NOT EXISTS (
      SELECT 1
      FROM public.erp_notificacoes_setor n
      WHERE n.empresa_id = p.empresa_id
        AND n.referencia_tipo = 'PARADA'
        AND n.referencia_id = p.id
        AND n.titulo = 'Parada não programada acima de 30 minutos'
    )
  ON CONFLICT DO NOTHING;

  GET DIAGNOSTICS v_rows = ROW_COUNT;
  v_total := v_total + v_rows;

  RETURN v_total;
END;
$function$;

REVOKE ALL ON FUNCTION public.erp_pcp_processar_alertas_paradas() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.erp_pcp_processar_alertas_paradas() TO authenticated;

COMMENT ON FUNCTION public.erp_pcp_processar_alertas_paradas()
  IS 'Processa alertas idempotentes de paradas PCP não programadas e de paradas abertas há mais de 30 minutos, limitados à empresa da sessão.';
