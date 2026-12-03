-- REV-PCP-VIEWS-SECURITY-INVOKER-20261202-01
-- Views consumidas pelo MES e Terminal de Máquina precisam executar com os privilégios
-- do usuário autenticado para respeitar RLS das tabelas base multiempresa.
-- Alteração aditiva: não recria objetos, não altera dados e não relaxa políticas.
begin;

alter view public.vw_pcp_chao_fabrica_mes set (security_invoker = true);
alter view public.vw_pcp_terminal_maquina_op set (security_invoker = true);
alter view public.vw_pcp_rastreabilidade_mistura set (security_invoker = true);

comment on view public.vw_pcp_chao_fabrica_mes is
  'MES do Chão de Fábrica. security_invoker=true para aplicar RLS das tabelas base ao usuário autenticado.';
comment on view public.vw_pcp_terminal_maquina_op is
  'Terminal de Máquina. security_invoker=true para aplicar RLS das tabelas base ao usuário autenticado.';
comment on view public.vw_pcp_rastreabilidade_mistura is
  'Rastreabilidade de moagem e mistura. security_invoker=true para aplicar RLS das tabelas base ao usuário autenticado.';

commit;
