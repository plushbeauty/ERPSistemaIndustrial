-- A função é invocada exclusivamente pelo trigger; não deve ser chamada diretamente via PostgREST.
REVOKE ALL ON FUNCTION public.erp_producao_paradas_server_clock() FROM PUBLIC, anon, authenticated;
