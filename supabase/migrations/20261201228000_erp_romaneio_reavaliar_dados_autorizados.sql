-- Reavalia a NF-e autorizada quando os campos fiscais/logísticos chegam
-- depois da transição de status; ON CONFLICT mantém a fila idempotente.
CREATE OR REPLACE FUNCTION public.erp_enfileirar_romaneio_nfe_autorizada()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
DECLARE
  v_documento text := regexp_replace(coalesce(NEW.destinatario_documento, ''), '[^0-9]', '', 'g');
BEGIN
  IF lower(btrim(coalesce(NEW.status, ''))) NOT IN ('autorizada','autorizado','authorized') THEN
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
DROP TRIGGER IF EXISTS trg_erp_documentos_fiscais_romaneio_autorizada ON public.erp_documentos_fiscais;
CREATE TRIGGER trg_erp_documentos_fiscais_romaneio_autorizada
AFTER INSERT OR UPDATE OF status, tipo, modelo, cfop, chave_acesso, numero, serie,
  data_emissao, destinatario_nome, destinatario_documento, destinatario_cidade,
  destinatario_uf, volumes, peso_liquido, peso_bruto, transportadora, modalidade_frete
ON public.erp_documentos_fiscais
FOR EACH ROW
WHEN (lower(btrim(coalesce(NEW.status, ''))) IN ('autorizada','autorizado','authorized'))
EXECUTE FUNCTION public.erp_enfileirar_romaneio_nfe_autorizada();
