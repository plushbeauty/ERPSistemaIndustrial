-- SYSNQRA ERP INDUSTRIAL — NF-e autorizada -> fila de romaneio.
-- Fonte fiscal única: erp_documentos_fiscais. A fila não cria expedição nem inventa pedido/itens.

CREATE TABLE IF NOT EXISTS public.erp_expedicao_romaneio_fila (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.erp_empresas(id) ON DELETE RESTRICT,
  documento_fiscal_id uuid NOT NULL REFERENCES public.erp_documentos_fiscais(id) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'PENDENTE',
  numero bigint NOT NULL,
  serie integer NOT NULL,
  chave_acesso text NOT NULL,
  cfop text NOT NULL,
  data_emissao timestamptz NOT NULL,
  destinatario_nome text NOT NULL,
  destinatario_documento text NOT NULL,
  destinatario_cidade text NOT NULL,
  destinatario_uf text NOT NULL,
  volumes numeric NOT NULL,
  peso_liquido numeric NOT NULL,
  peso_bruto numeric NOT NULL,
  transportadora text,
  modalidade_frete text,
  criado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT erp_expedicao_romaneio_fila_documento_uk UNIQUE (documento_fiscal_id),
  CONSTRAINT erp_expedicao_romaneio_fila_chave_ck CHECK (chave_acesso ~ '^[0-9]{44}$'),
  CONSTRAINT erp_expedicao_romaneio_fila_numero_ck CHECK (numero > 0 AND serie > 0),
  CONSTRAINT erp_expedicao_romaneio_fila_destinatario_ck CHECK (
    btrim(destinatario_nome) <> '' AND
    destinatario_documento ~ '^[0-9]{11}([0-9]{3})?$' AND
    btrim(destinatario_cidade) <> '' AND btrim(destinatario_uf) <> ''
  ),
  CONSTRAINT erp_expedicao_romaneio_fila_logistica_ck CHECK (
    volumes > 0 AND peso_liquido >= 0 AND peso_bruto > 0 AND peso_bruto >= peso_liquido
  )
);
ALTER TABLE public.erp_expedicao_romaneio_fila
  ADD COLUMN IF NOT EXISTS cfop text;
CREATE INDEX IF NOT EXISTS erp_expedicao_romaneio_fila_empresa_status_idx
  ON public.erp_expedicao_romaneio_fila (empresa_id, status, criado_em DESC);
ALTER TABLE public.erp_expedicao_romaneio_fila ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS erp_expedicao_romaneio_fila_select_tenant ON public.erp_expedicao_romaneio_fila;
CREATE POLICY erp_expedicao_romaneio_fila_select_tenant
  ON public.erp_expedicao_romaneio_fila FOR SELECT TO authenticated
  USING (empresa_id = public.erp_current_empresa_id() OR public.erp_is_master());

DROP POLICY IF EXISTS erp_expedicao_romaneio_fila_insert_tenant ON public.erp_expedicao_romaneio_fila;
CREATE POLICY erp_expedicao_romaneio_fila_insert_tenant
  ON public.erp_expedicao_romaneio_fila FOR INSERT TO authenticated
  WITH CHECK (empresa_id = public.erp_current_empresa_id() OR public.erp_is_master());

DROP POLICY IF EXISTS erp_expedicao_romaneio_fila_update_tenant ON public.erp_expedicao_romaneio_fila;
CREATE POLICY erp_expedicao_romaneio_fila_update_tenant
  ON public.erp_expedicao_romaneio_fila FOR UPDATE TO authenticated
  USING (empresa_id = public.erp_current_empresa_id() OR public.erp_is_master())
  WITH CHECK (empresa_id = public.erp_current_empresa_id() OR public.erp_is_master());

GRANT SELECT ON public.erp_expedicao_romaneio_fila TO authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.erp_expedicao_romaneio_fila FROM authenticated;

CREATE OR REPLACE FUNCTION public.erp_enfileirar_romaneio_nfe_autorizada()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
DECLARE
  v_documento text := regexp_replace(coalesce(NEW.destinatario_documento, ''), '[^0-9]', '', 'g');
BEGIN
  IF lower(btrim(coalesce(OLD.status, ''))) IN ('autorizada','autorizado','authorized')
     OR lower(btrim(coalesce(NEW.status, ''))) NOT IN ('autorizada','autorizado','authorized') THEN
    RETURN NEW;
  END IF;

  -- NF-e de saída (CFOP 5/6/7); não inclui NFe de entrada.
  IF upper(btrim(coalesce(NEW.tipo, ''))) <> 'NFE'
     OR btrim(coalesce(NEW.modelo, '')) <> '55'
     OR coalesce(NEW.cfop, '') !~ '^[567][0-9]{3}$'
     OR NEW.empresa_id IS NULL
     OR NEW.numero IS NULL OR NEW.numero <= 0
     OR NEW.serie IS NULL OR NEW.serie <= 0
     OR NEW.data_emissao IS NULL
     OR coalesce(NEW.chave_acesso, '') !~ '^[0-9]{44}$'
     OR nullif(btrim(NEW.destinatario_nome), '') IS NULL
     OR v_documento !~ '^[0-9]{11}([0-9]{3})?$'
     OR nullif(btrim(NEW.destinatario_cidade), '') IS NULL
     OR nullif(btrim(NEW.destinatario_uf), '') IS NULL
     OR NEW.volumes IS NULL OR NEW.volumes <= 0
     OR NEW.peso_bruto IS NULL OR NEW.peso_bruto <= 0
     OR NEW.peso_liquido IS NULL OR NEW.peso_liquido < 0
     OR NEW.peso_bruto < NEW.peso_liquido THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.erp_expedicao_romaneio_fila (
    empresa_id, documento_fiscal_id, numero, serie, chave_acesso, cfop,
    data_emissao, destinatario_nome, destinatario_documento,
    destinatario_cidade, destinatario_uf, volumes, peso_liquido, peso_bruto,
    transportadora, modalidade_frete
  ) VALUES (
    NEW.empresa_id, NEW.id, NEW.numero, NEW.serie, NEW.chave_acesso, NEW.cfop,
    NEW.data_emissao, btrim(NEW.destinatario_nome), v_documento,
    btrim(NEW.destinatario_cidade), upper(btrim(NEW.destinatario_uf)),
    NEW.volumes, NEW.peso_liquido, NEW.peso_bruto,
    nullif(btrim(NEW.transportadora), ''), nullif(btrim(NEW.modalidade_frete), '')
  )
  ON CONFLICT (documento_fiscal_id) DO NOTHING;

  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.erp_enfileirar_romaneio_nfe_autorizada() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS trg_erp_documentos_fiscais_romaneio_autorizada ON public.erp_documentos_fiscais;
CREATE TRIGGER trg_erp_documentos_fiscais_romaneio_autorizada
AFTER UPDATE OF status ON public.erp_documentos_fiscais
FOR EACH ROW
WHEN (
  lower(btrim(coalesce(NEW.status, ''))) IN ('autorizada','autorizado','authorized')
  AND lower(btrim(coalesce(OLD.status, ''))) NOT IN ('autorizada','autorizado','authorized')
)
EXECUTE FUNCTION public.erp_enfileirar_romaneio_nfe_autorizada();

COMMENT ON TABLE public.erp_expedicao_romaneio_fila IS
  'Fila idempotente de NF-e de saída autorizada; requer CFOP, destinatário e dados logísticos reais. Não substitui a criação operacional do romaneio.';
