begin;

alter table public.erp_fiscal_razao_lancamentos enable row level security;

drop policy if exists tenant_isolation_erp_fiscal_razao_lancamentos
  on public.erp_fiscal_razao_lancamentos;

create policy tenant_isolation_erp_fiscal_razao_lancamentos
on public.erp_fiscal_razao_lancamentos
as restrictive
for all
to authenticated
using (
  (select public.erp_is_master())
  or empresa_id = (select public.erp_current_empresa_id())
)
with check (
  (select public.erp_is_master())
  or empresa_id = (select public.erp_current_empresa_id())
);

create or replace function public.erp_fiscal_saldo_razao(p_conta_id uuid)
returns numeric
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
  v_empresa_conta uuid;
  v_saldo_inicial numeric(18,2);
  v_movimento numeric(18,2);
begin
  if p_conta_id is null then
    raise exception 'Conta bancária obrigatória.';
  end if;

  select c.empresa_id, c.saldo_inicial
    into v_empresa_conta, v_saldo_inicial
  from public.erp_contas_bancarias c
  where c.id = p_conta_id
    and c.ativo = true
    and (
      (select public.erp_is_master())
      or c.empresa_id = (select public.erp_current_empresa_id())
    );

  if not found then
    raise exception 'Conta não encontrada ou sem acesso à empresa ativa.';
  end if;

  select coalesce(sum(l.credito - l.debito), 0)
    into v_movimento
  from public.erp_fiscal_razao_lancamentos l
  where l.conta_bancaria_id = p_conta_id
    and l.empresa_id = v_empresa_conta;

  return coalesce(v_saldo_inicial, 0) + coalesce(v_movimento, 0);
end;
$$;

revoke all on function public.erp_fiscal_saldo_razao(uuid) from public, anon;
grant execute on function public.erp_fiscal_saldo_razao(uuid) to authenticated;

commit;
