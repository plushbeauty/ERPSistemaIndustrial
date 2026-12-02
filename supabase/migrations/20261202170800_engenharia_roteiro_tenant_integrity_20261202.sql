-- Integridade tenant dos vínculos de produto e posto no roteiro de produção.
create or replace function public.erp_validar_roteiro_operacao_empresa()
returns trigger language plpgsql security definer set search_path = pg_catalog, public as $$
declare v_empresa uuid := public.erp_current_empresa_id();
begin
  if v_empresa is null or new.empresa_id is distinct from v_empresa then
    raise exception 'A operação deve pertencer à empresa autenticada.';
  end if;
  if not exists (select 1 from public.erp_produtos p where p.id = new.produto_id and p.empresa_id = new.empresa_id and p.ativo = true) then
    raise exception 'Produto inativo ou fora da empresa autenticada.';
  end if;
  if not exists (select 1 from public.erp_postos_trabalho w where w.id = new.posto_id and w.empresa_id = new.empresa_id and w.ativo = true) then
    raise exception 'Posto de trabalho inativo ou fora da empresa autenticada.';
  end if;
  return new;
end; $$;
drop trigger if exists trg_erp_roteiro_operacao_empresa on public.erp_pcp_roteiro_operacoes;
create trigger trg_erp_roteiro_operacao_empresa before insert or update of empresa_id, produto_id, posto_id
on public.erp_pcp_roteiro_operacoes for each row execute function public.erp_validar_roteiro_operacao_empresa();
revoke all on function public.erp_validar_roteiro_operacao_empresa() from public, anon, authenticated;
