-- SYSNQRA ERP INDUSTRIAL
-- REV: REV-QMS-COMPARACAO-REVISOES-20261201-01
-- Registro auditável de comparações entre revisões documentais.

begin;

create unique index if not exists erp_qms_revisoes_empresa_id_uidx
  on public.erp_qualidade_documentos_revisoes (empresa_id, id);

create table if not exists public.erp_qms_comparacoes_revisao (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null,
  revisao_anterior_id uuid not null,
  revisao_nova_id uuid not null,
  justificativa text not null,
  criado_por uuid,
  criado_em timestamptz not null default now(),
  constraint erp_qms_comparacoes_revisao_anterior_fk
    foreign key (empresa_id, revisao_anterior_id)
    references public.erp_qualidade_documentos_revisoes (empresa_id, id) on delete restrict,
  constraint erp_qms_comparacoes_revisao_nova_fk
    foreign key (empresa_id, revisao_nova_id)
    references public.erp_qualidade_documentos_revisoes (empresa_id, id) on delete restrict,
  constraint erp_qms_comparacoes_revisao_diferentes_check
    check (revisao_anterior_id <> revisao_nova_id),
  constraint erp_qms_comparacoes_revisao_justificativa_check
    check (length(trim(justificativa)) >= 5)
);

create index if not exists erp_qms_comparacoes_revisao_empresa_data_idx
  on public.erp_qms_comparacoes_revisao (empresa_id, criado_em desc);

alter table public.erp_qms_comparacoes_revisao enable row level security;

drop policy if exists erp_qms_comparacoes_revisao_tenant on public.erp_qms_comparacoes_revisao;
create policy erp_qms_comparacoes_revisao_tenant
  on public.erp_qms_comparacoes_revisao
  for all to authenticated
  using (empresa_id = public.erp_current_empresa_id() or public.erp_is_master())
  with check (empresa_id = public.erp_current_empresa_id() or public.erp_is_master());

grant select, insert, update, delete on public.erp_qms_comparacoes_revisao to authenticated;

commit;
