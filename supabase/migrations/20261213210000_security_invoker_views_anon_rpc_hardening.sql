-- Protege views multiempresa e remove EXECUTE público de RPCs internos.
-- Mantém anon apenas nas rotinas de token de uso externo explicitamente previstas.
BEGIN;

ALTER VIEW public.vw_fin_titulos_pagar_receber SET (security_invoker = true);
ALTER VIEW public.vw_pcp_carga_vs_capacidade SET (security_invoker = true);
ALTER VIEW public.vw_pcp_chao_fabrica_mes SET (security_invoker = true);
ALTER VIEW public.vw_pcp_ordens_producao SET (security_invoker = true);
ALTER VIEW public.vw_pcp_rastreabilidade_mistura SET (security_invoker = true);
ALTER VIEW public.vw_pcp_terminal_maquina_op SET (security_invoker = true);

REVOKE ALL PRIVILEGES ON TABLE public.vw_fin_titulos_pagar_receber FROM PUBLIC, anon;
REVOKE ALL PRIVILEGES ON TABLE public.vw_pcp_carga_vs_capacidade FROM PUBLIC, anon;
REVOKE ALL PRIVILEGES ON TABLE public.vw_pcp_chao_fabrica_mes FROM PUBLIC, anon;
REVOKE ALL PRIVILEGES ON TABLE public.vw_pcp_ordens_producao FROM PUBLIC, anon;
REVOKE ALL PRIVILEGES ON TABLE public.vw_pcp_rastreabilidade_mistura FROM PUBLIC, anon;
REVOKE ALL PRIVILEGES ON TABLE public.vw_pcp_terminal_maquina_op FROM PUBLIC, anon;

GRANT SELECT ON TABLE public.vw_fin_titulos_pagar_receber TO authenticated;
GRANT SELECT ON TABLE public.vw_pcp_carga_vs_capacidade TO authenticated;
GRANT SELECT ON TABLE public.vw_pcp_chao_fabrica_mes TO authenticated;
GRANT SELECT ON TABLE public.vw_pcp_ordens_producao TO authenticated;
GRANT SELECT ON TABLE public.vw_pcp_rastreabilidade_mistura TO authenticated;
GRANT SELECT ON TABLE public.vw_pcp_terminal_maquina_op TO authenticated;

DO $hardening$
DECLARE
  v_function regprocedure;
BEGIN
  FOR v_function IN
    SELECT p.oid::regprocedure
      FROM pg_proc p
      JOIN pg_namespace n ON n.oid = p.pronamespace
     WHERE n.nspname = 'public'
       AND p.prosecdef
       AND has_function_privilege('anon', p.oid, 'EXECUTE')
       AND NOT (
         p.proname = 'erp_mobile_scanner_receber'
         OR p.proname = 'erp_portal_fornecedor_consultar'
         OR (
           p.proname = 'erp_portal_fornecedor_responder'
           AND pg_get_function_identity_arguments(p.oid) LIKE 'p_token_hash text,%'
         )
       )
  LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon', v_function);
  END LOOP;
END
$hardening$;

ALTER FUNCTION public.erp_estoque_fechar_snapshot_k200(date)
  SET search_path = pg_catalog, public;
ALTER FUNCTION public.fn_enviar_nfe_para_romaneio()
  SET search_path = pg_catalog, public;

COMMIT;
