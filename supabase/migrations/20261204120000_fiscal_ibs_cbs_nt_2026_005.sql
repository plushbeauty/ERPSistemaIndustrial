-- NT 2026.005 — extensão aditiva e compatível; nenhuma coluna ou policy existente é removida.
alter table public.erp_empresas
  add column if not exists crt text,
  add column if not exists tp_regime_ibs_cbs text;
alter table public.erp_produtos
  add column if not exists c_ativ_sn text,
  add column if not exists cst_ibs_cbs text,
  add column if not exists c_class_trib text;
alter table public.erp_fiscal_documentos
  add column if not exists tp_regime_ibs_cbs text,
  add column if not exists v_bc_ibs_cbs numeric(18,2) not null default 0,
  add column if not exists v_ibs numeric(18,2) not null default 0,
  add column if not exists v_cbs numeric(18,2) not null default 0,
  add column if not exists evento_tributacao_sn text;
create index if not exists idx_erp_fiscal_documentos_empresa_criado_em
  on public.erp_fiscal_documentos (empresa_id, criado_em desc);
-- RLS já habilitada nas três tabelas. Mantidas as policies tenant/RBAC existentes,
-- incluindo tenant_isolation_erp_fiscal_documentos (empresa_id = erp_current_empresa_id()).
alter table public.erp_empresas enable row level security;
alter table public.erp_produtos enable row level security;
alter table public.erp_fiscal_documentos enable row level security;
comment on column public.erp_empresas.crt is 'Código de Regime Tributário do emitente para IBS/CBS.';
comment on column public.erp_empresas.tp_regime_ibs_cbs is 'Regime IBS/CBS do emitente — grupo C21a.';
comment on column public.erp_produtos.c_ativ_sn is 'Indicador de atividade para Simples Nacional — tag I17d.';
comment on column public.erp_produtos.cst_ibs_cbs is 'Código de situação tributária IBS/CBS — grupo UB.';
comment on column public.erp_produtos.c_class_trib is 'Código de classificação tributária IBS/CBS do produto.';
comment on column public.erp_fiscal_documentos.tp_regime_ibs_cbs is 'Regime IBS/CBS do documento — grupo C21a.';
comment on column public.erp_fiscal_documentos.v_bc_ibs_cbs is 'Base de cálculo IBS/CBS — campo W03.';
comment on column public.erp_fiscal_documentos.v_ibs is 'Valor de IBS registrado no documento.';
comment on column public.erp_fiscal_documentos.v_cbs is 'Valor de CBS registrado no documento.';
comment on column public.erp_fiscal_documentos.evento_tributacao_sn is 'Evento de tributação do Simples Nacional (referência 412140).';
