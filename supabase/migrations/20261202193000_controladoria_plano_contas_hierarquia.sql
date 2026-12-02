-- Plano de contas hierárquico multiempresa — aditivo, sem apagar dados ou alterar contratos existentes.
alter table public.erp_fiscal_grupos_contabeis
  add column if not exists parent_id uuid,
  add column if not exists natureza text not null default 'SEM_CLASSIFICACAO',
  add column if not exists tipo_saldo text not null default 'SINTETICA',
  add column if not exists ativo boolean not null default true,
  add column if not exists observacoes text,
  add column if not exists atualizado_em timestamptz not null default now();

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'erp_fiscal_grupos_contabeis_natureza_check' and conrelid = 'public.erp_fiscal_grupos_contabeis'::regclass) then
    alter table public.erp_fiscal_grupos_contabeis add constraint erp_fiscal_grupos_contabeis_natureza_check
      check (natureza in ('RECEITA','DESPESA','ATIVO','PASSIVO','PATRIMONIO','SEM_CLASSIFICACAO'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'erp_fiscal_grupos_contabeis_tipo_saldo_check' and conrelid = 'public.erp_fiscal_grupos_contabeis'::regclass) then
    alter table public.erp_fiscal_grupos_contabeis add constraint erp_fiscal_grupos_contabeis_tipo_saldo_check
      check (tipo_saldo in ('ANALITICA','SINTETICA'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'erp_fiscal_grupos_contabeis_nivel_check' and conrelid = 'public.erp_fiscal_grupos_contabeis'::regclass) then
    alter table public.erp_fiscal_grupos_contabeis add constraint erp_fiscal_grupos_contabeis_nivel_check
      check (nivel between 1 and 12);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'erp_fiscal_grupos_contabeis_empresa_id_id_key' and conrelid = 'public.erp_fiscal_grupos_contabeis'::regclass) then
    alter table public.erp_fiscal_grupos_contabeis add constraint erp_fiscal_grupos_contabeis_empresa_id_id_key unique (empresa_id, id);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'erp_fiscal_grupos_contabeis_parent_empresa_fkey' and conrelid = 'public.erp_fiscal_grupos_contabeis'::regclass) then
    alter table public.erp_fiscal_grupos_contabeis add constraint erp_fiscal_grupos_contabeis_parent_empresa_fkey
      foreign key (empresa_id, parent_id) references public.erp_fiscal_grupos_contabeis (empresa_id, id) on delete restrict;
  end if;
end $$;

create index if not exists idx_erp_fiscal_grupos_contabeis_empresa_parent
  on public.erp_fiscal_grupos_contabeis (empresa_id, parent_id, codigo);

create or replace function public.erp_fiscal_grupos_contabeis_validar_hierarquia()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
declare
  v_parent public.erp_fiscal_grupos_contabeis%rowtype;
begin
  if tg_op = 'UPDATE' and new.empresa_id is distinct from old.empresa_id then
    raise exception 'A empresa da conta é imutável.' using errcode = '42501';
  end if;

  if new.parent_id is null then
    if new.nivel <> 1 then
      raise exception 'Conta sem grupo superior deve estar no nível 1.' using errcode = '23514';
    end if;
  else
    if new.parent_id = new.id then
      raise exception 'Uma conta não pode ser seu próprio grupo superior.' using errcode = '23514';
    end if;
    select * into v_parent
      from public.erp_fiscal_grupos_contabeis
      where id = new.parent_id and empresa_id = new.empresa_id
      for key share;
    if not found then
      raise exception 'Grupo superior não encontrado na mesma empresa.' using errcode = '23503';
    end if;
    if v_parent.tipo_saldo <> 'SINTETICA' then
      raise exception 'Somente conta sintética pode possuir contas filhas.' using errcode = '23514';
    end if;
    if new.nivel <> v_parent.nivel + 1 then
      raise exception 'O nível deve ser exatamente o nível do grupo superior mais um.' using errcode = '23514';
    end if;
    if tg_op = 'UPDATE' then
      if exists (
        with recursive ancestors(id, parent_id) as (
          select id, parent_id from public.erp_fiscal_grupos_contabeis
          where id = new.parent_id and empresa_id = new.empresa_id
          union all
          select p.id, p.parent_id from public.erp_fiscal_grupos_contabeis p
          join ancestors a on p.id = a.parent_id
          where p.empresa_id = new.empresa_id
        )
        select 1 from ancestors where id = new.id
      ) then
        raise exception 'A alteração criaria um ciclo na hierarquia.' using errcode = '23514';
      end if;
    end if;
  end if;

  if new.tipo_saldo = 'ANALITICA' and exists (
    select 1 from public.erp_fiscal_grupos_contabeis child
    where child.empresa_id = new.empresa_id and child.parent_id = new.id
  ) then
    raise exception 'Conta com filhas não pode ser alterada para analítica.' using errcode = '23514';
  end if;

  new.atualizado_em := now();
  return new;
end;
$$;

drop trigger if exists trg_erp_fiscal_grupos_contabeis_validar_hierarquia on public.erp_fiscal_grupos_contabeis;
create trigger trg_erp_fiscal_grupos_contabeis_validar_hierarquia
before insert or update on public.erp_fiscal_grupos_contabeis
for each row execute function public.erp_fiscal_grupos_contabeis_validar_hierarquia();

revoke all on function public.erp_fiscal_grupos_contabeis_validar_hierarquia() from public, anon, authenticated;
notify pgrst, 'reload schema';
