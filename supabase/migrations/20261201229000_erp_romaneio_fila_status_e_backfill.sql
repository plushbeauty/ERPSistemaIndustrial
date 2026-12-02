-- Fecha o ciclo operacional da fila: documentos existentes elegíveis entram
-- na fila; ao vincular uma NF-e a um romaneio, a fila marca ROMANEADO.
ALTER TABLE public.erp_expedicao_romaneio_fila
  ADD COLUMN IF NOT EXISTS expedicao_id uuid
  REFERENCES public.erp_expedicoes(id) ON DELETE SET NULL;

ALTER TABLE public.erp_expedicao_romaneio_fila
  DROP CONSTRAINT IF EXISTS erp_expedicao_romaneio_fila_status_ck;
ALTER TABLE public.erp_expedicao_romaneio_fila
  ADD CONSTRAINT erp_expedicao_romaneio_fila_status_ck
  CHECK (status IN ('PENDENTE','ROMANEADO','CANCELADO'));

CREATE INDEX IF NOT EXISTS erp_expedicao_romaneio_fila_expedicao_idx
  ON public.erp_expedicao_romaneio_fila (expedicao_id)
  WHERE expedicao_id IS NOT NULL;

-- Backfill idempotente de NF-e autorizada que já existia antes do trigger.
INSERT INTO public.erp_expedicao_romaneio_fila (
  empresa_id, documento_fiscal_id, numero, serie, chave_acesso, cfop,
  data_emissao, destinatario_nome, destinatario_documento,
  destinatario_cidade, destinatario_uf, volumes, peso_liquido, peso_bruto,
  transportadora, modalidade_frete
)
SELECT
  d.empresa_id, d.id, d.numero, d.serie, d.chave_acesso, d.cfop,
  d.data_emissao, btrim(d.destinatario_nome),
  regexp_replace(d.destinatario_documento, '[^0-9]', '', 'g'),
  btrim(d.destinatario_cidade), upper(btrim(d.destinatario_uf)),
  d.volumes, d.peso_liquido, d.peso_bruto,
  nullif(btrim(d.transportadora), ''), nullif(btrim(d.modalidade_frete), '')
FROM public.erp_documentos_fiscais d
WHERE upper(btrim(coalesce(d.tipo,''))) = 'NFE'
  AND btrim(coalesce(d.modelo,'')) = '55'
  AND lower(btrim(coalesce(d.status,''))) IN ('autorizada','autorizado','authorized')
  AND coalesce(d.cfop,'') ~ '^[567][0-9]{3}$'
  AND coalesce(d.chave_acesso,'') ~ '^[0-9]{44}$'
  AND d.numero > 0 AND d.serie > 0 AND d.data_emissao IS NOT NULL
  AND nullif(btrim(d.destinatario_nome),'') IS NOT NULL
  AND regexp_replace(coalesce(d.destinatario_documento,''), '[^0-9]', '', 'g') ~ '^[0-9]{11}([0-9]{3})?$'
  AND nullif(btrim(d.destinatario_cidade),'') IS NOT NULL
  AND nullif(btrim(d.destinatario_uf),'') IS NOT NULL
  AND d.volumes > 0 AND d.peso_bruto > 0
  AND d.peso_liquido >= 0 AND d.peso_bruto >= d.peso_liquido
ON CONFLICT (documento_fiscal_id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.erp_expedicao_marcar_fila_romaneada()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
BEGIN
  UPDATE public.erp_expedicao_romaneio_fila
     SET status = 'ROMANEADO',
         expedicao_id = NEW.expedicao_id,
         atualizado_em = now()
   WHERE empresa_id = NEW.empresa_id
     AND documento_fiscal_id = NEW.nota_fiscal_id
     AND status = 'PENDENTE';
  RETURN NEW;
END;
$function$;
REVOKE ALL ON FUNCTION public.erp_expedicao_marcar_fila_romaneada() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_erp_expedicao_notas_marcar_fila ON public.erp_expedicao_notas;
CREATE TRIGGER trg_erp_expedicao_notas_marcar_fila
AFTER INSERT ON public.erp_expedicao_notas
FOR EACH ROW
EXECUTE FUNCTION public.erp_expedicao_marcar_fila_romaneada();
