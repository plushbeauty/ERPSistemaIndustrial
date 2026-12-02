-- CPF/CNPJ do terceiro deve ser identificador fiscal válido por tamanho.
ALTER TABLE public.erp_producao_aproveitamento
  DROP CONSTRAINT IF EXISTS erp_producao_aproveitamento_terceiro_documento_ck;
ALTER TABLE public.erp_producao_aproveitamento
  ADD CONSTRAINT erp_producao_aproveitamento_terceiro_documento_ck
  CHECK (
    tipo_operacao <> 'TERCEIROS'
    OR terceiro_documento ~ '^[0-9]{11}([0-9]{3})?$'
  );
