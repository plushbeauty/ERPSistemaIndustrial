-- @AUTOR: FernandoSch
-- @DATA_REVISAO: 2026-12-11
-- @REVISAO: REV-SGQ-ASSINATURA-IT-PERMISSAO-RLS-20261211-01
-- @FINALIDADE: Restringir UPDATE de assinaturas de revisões documentais a usuários com Aprovar ou Liberar no módulo Qualidade, preservando isolamento por empresa.
begin;

drop policy if exists qualidade_revisoes_update
  on public.erp_qualidade_documentos_revisoes;

create policy qualidade_revisoes_update
  on public.erp_qualidade_documentos_revisoes
  for update
  to authenticated
  using (
    empresa_id = public.erp_current_empresa_id()
    and (
      public.erp_qms_can('qualidade_documentos', 'aprovar')
      or public.erp_qms_can('qualidade_documentos', 'liberar')
    )
  )
  with check (
    empresa_id = public.erp_current_empresa_id()
    and (
      public.erp_qms_can('qualidade_documentos', 'aprovar')
      or public.erp_qms_can('qualidade_documentos', 'liberar')
    )
  );

comment on policy qualidade_revisoes_update
  on public.erp_qualidade_documentos_revisoes
  is 'SYSNQRA: assinatura de IT exige permissão Aprovar ou Liberar e permanece isolada por empresa.';

commit;
