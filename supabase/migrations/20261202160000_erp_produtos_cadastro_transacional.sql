-- SYSNQRA ERP INDUSTRIAL
-- Cadastro mestre de produtos: RPC transacional sem sobrescrever saldo/custos.
-- Mantém a tabela, FKs, RLS, auditoria e permissões existentes.

-- A consulta de integridade de 2026-12-02 não encontrou SKUs duplicados por empresa.
-- O índice torna a unicidade case-insensitive e ignora apenas registros legados sem empresa.
CREATE UNIQUE INDEX IF NOT EXISTS ux_erp_produtos_empresa_codigo_lower
  ON public.erp_produtos (empresa_id, lower(btrim(codigo)))
  WHERE empresa_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.erp_produtos_salvar(
  p_produto_id uuid,
  p_empresa_id uuid,
  p_codigo text,
  p_nome text,
  p_categoria text,
  p_unidade text,
  p_ponto_reposicao numeric,
  p_estoque_maximo numeric,
  p_localizacao_padrao_id uuid,
  p_ativo boolean
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $function$
DECLARE
  v_empresa_sessao uuid := public.erp_current_empresa_id();
  v_is_master boolean := coalesce(public.erp_is_master(), false);
  v_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Sessão não autenticada.'
      USING ERRCODE = '42501';
  END IF;

  IF p_empresa_id IS NULL THEN
    RAISE EXCEPTION 'Empresa do cadastro não informada.'
      USING ERRCODE = '22023';
  END IF;

  IF NOT v_is_master AND v_empresa_sessao IS DISTINCT FROM p_empresa_id THEN
    RAISE EXCEPTION 'Empresa da sessão inválida ou não autorizada.'
      USING ERRCODE = '42501';
  END IF;

  IF nullif(btrim(coalesce(p_codigo, '')), '') IS NULL THEN
    RAISE EXCEPTION 'Código SKU é obrigatório.'
      USING ERRCODE = '22023';
  END IF;

  IF nullif(btrim(coalesce(p_nome, '')), '') IS NULL THEN
    RAISE EXCEPTION 'Nome do produto é obrigatório.'
      USING ERRCODE = '22023';
  END IF;

  IF nullif(btrim(coalesce(p_unidade, '')), '') IS NULL THEN
    RAISE EXCEPTION 'Unidade de medida é obrigatória.'
      USING ERRCODE = '22023';
  END IF;

  IF coalesce(p_ponto_reposicao, 0) < 0 OR coalesce(p_estoque_maximo, 0) < 0 THEN
    RAISE EXCEPTION 'Ponto de reposição e estoque máximo não podem ser negativos.'
      USING ERRCODE = '22023';
  END IF;

  IF p_produto_id IS NULL THEN
    IF NOT v_is_master AND NOT coalesce(public.erp_has_permission('products.create'), false) THEN
      RAISE EXCEPTION 'Sem permissão para cadastrar produtos.'
        USING ERRCODE = '42501';
    END IF;
  ELSE
    IF NOT v_is_master AND NOT coalesce(public.erp_has_permission('products.update'), false) THEN
      RAISE EXCEPTION 'Sem permissão para editar produtos.'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  IF p_localizacao_padrao_id IS NOT NULL AND NOT EXISTS (
    SELECT 1
    FROM public.erp_estoque_localizacoes AS l
    WHERE l.id = p_localizacao_padrao_id
      AND l.empresa_id = p_empresa_id
      AND l.ativo = true
  ) THEN
    RAISE EXCEPTION 'Localização padrão inexistente, inativa ou pertencente a outra empresa.'
      USING ERRCODE = '23503';
  END IF;

  IF p_produto_id IS NULL THEN
    INSERT INTO public.erp_produtos (
      empresa_id,
      codigo,
      nome,
      categoria,
      unidade,
      ponto_reposicao,
      estoque_maximo,
      localizacao_padrao_id,
      ativo,
      updated_at
    )
    VALUES (
      p_empresa_id,
      btrim(p_codigo),
      btrim(p_nome),
      nullif(btrim(coalesce(p_categoria, '')), ''),
      upper(btrim(p_unidade)),
      coalesce(p_ponto_reposicao, 0),
      coalesce(p_estoque_maximo, 0),
      p_localizacao_padrao_id,
      coalesce(p_ativo, true),
      now()
    )
    RETURNING id INTO v_id;
  ELSE
    UPDATE public.erp_produtos
    SET
      codigo = btrim(p_codigo),
      nome = btrim(p_nome),
      categoria = nullif(btrim(coalesce(p_categoria, '')), ''),
      unidade = upper(btrim(p_unidade)),
      ponto_reposicao = coalesce(p_ponto_reposicao, 0),
      estoque_maximo = coalesce(p_estoque_maximo, 0),
      localizacao_padrao_id = p_localizacao_padrao_id,
      ativo = coalesce(p_ativo, true),
      updated_at = now()
    WHERE id = p_produto_id
      AND empresa_id = p_empresa_id
    RETURNING id INTO v_id;

    IF v_id IS NULL THEN
      RAISE EXCEPTION 'Produto não encontrado para a empresa ativa ou sem permissão de edição.'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  -- estoque_atual, custos, unidade_compra e unidade_venda são preservados.
  -- Auditoria continua sendo registrada pelo trigger já instalado na tabela.
  RETURN v_id;
END;
$function$;

REVOKE ALL ON FUNCTION public.erp_produtos_salvar(
  uuid, uuid, text, text, text, text, numeric, numeric, uuid, boolean
) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.erp_produtos_salvar(
  uuid, uuid, text, text, text, text, numeric, numeric, uuid, boolean
) TO authenticated;
