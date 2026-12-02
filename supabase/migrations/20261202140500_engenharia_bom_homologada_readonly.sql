-- SYSNQRA | Engenharia: estrutura de BOM homologada em consulta e isolada por empresa.
-- Não modifica tabelas existentes de PCP nem concede escrita direta nas tabelas da BOM.
create table if not exists public.erp_engenharia_bom (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null,
  produto_pai_id uuid not null references public.erp_produtos(id),
  ferramenta_id uuid,
  versao integer not null check (versao > 0),
  observacoes text,
  status text not null default 'RASCUNHO' check (status in ('RASCUNHO','HOMOLOGADA','OBSOLETA')),
  criado_por uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint erp_engenharia_bom_versao_uk unique (empresa_id, produto_pai_id, versao),
  constraint erp_engenharia_bom_empresa_id_uk unique (empresa_id, id)
);

create table if not exists public.erp_engenharia_bom_itens (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null,
  bom_id uuid not null,
  componente_id uuid not null references public.erp_produtos(id),
  quantidade_gasto numeric(18,6) not null check (quantidade_gasto > 0),
  perda_pct numeric(8,4) not null default 0 check (perda_pct >= 0 and perda_pct <= 100),
  ordem integer not null default 0,
  created_at timestamptz not null default now(),
  constraint erp_engenharia_bom_itens_empresa_bom_fk
    foreign key (empresa_id, bom_id) references public.erp_engenharia_bom(empresa_id, id) on delete cascade,
  constraint erp_engenharia_bom_item_uk unique (bom_id, componente_id)
);

create index if not exists erp_engenharia_bom_empresa_produto_idx
  on public.erp_engenharia_bom (empresa_id, produto_pai_id, versao desc);
create index if not exists erp_engenharia_bom_itens_empresa_bom_idx
  on public.erp_engenharia_bom_itens (empresa_id, bom_id);

alter table public.erp_engenharia_bom enable row level security;
alter table public.erp_engenharia_bom_itens enable row level security;

drop policy if exists erp_engenharia_bom_select_tenant on public.erp_engenharia_bom;
create policy erp_engenharia_bom_select_tenant on public.erp_engenharia_bom
  for select to authenticated
  using (
    public.erp_is_master()
    or (
      empresa_id = (select public.erp_current_empresa_id())
      and (
        (select public.erp_has_permission('production.read'::text))
        or (select public.erp_has_permission('production.create'::text))
        or (select public.erp_has_permission('production.update'::text))
        or (select public.erp_has_permission('production.approve'::text))
      )
    )
  );

drop policy if exists erp_engenharia_bom_itens_select_tenant on public.erp_engenharia_bom_itens;
create policy erp_engenharia_bom_itens_select_tenant on public.erp_engenharia_bom_itens
  for select to authenticated
  using (
    public.erp_is_master()
    or (
      empresa_id = (select public.erp_current_empresa_id())
      and (
        (select public.erp_has_permission('production.read'::text))
        or (select public.erp_has_permission('production.create'::text))
        or (select public.erp_has_permission('production.update'::text))
        or (select public.erp_has_permission('production.approve'::text))
      )
    )
  );

revoke all on public.erp_engenharia_bom from anon, authenticated;
revoke all on public.erp_engenharia_bom_itens from anon, authenticated;
grant select on public.erp_engenharia_bom to authenticated;
grant select on public.erp_engenharia_bom_itens to authenticated;
