-- Valida novas unidades pelo catálogo real da empresa; preserva unidade legada já vinculada.
-- Preserva a localização padrão já vinculada quando o usuário pode editar o produto,
-- mas não tem permissão de leitura do cadastro de localizações.
-- Novas localizações continuam exigindo registro ativo e visível na empresa.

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
    RAISE EXCEPTION 'Sessão não autenticada.' USING ERRCODE = '42501';
  END IF;

  IF p_empresa_id IS NULL THEN
    RAISE EXCEPTION 'Empresa do cadastro não informada.' USING ERRCODE = '22023';
  END IF;

  IF NOT v_is_master AND v_empresa_sessao IS DISTINCT FROM p_empresa_id THEN
    RAISE EXCEPTION 'Empresa da sessão inválida ou não autorizada.' USING ERRCODE = '42501';
  END IF;

  IF nullif(btrim(coalesce(p_codigo, '')), '') IS NULL THEN
    RAISE EXCEPTION 'Código SKU é obrigatório.' USING ERRCODE = '22023';
  END IF;

  IF length(btrim(p_codigo)) > 50 THEN
    RAISE EXCEPTION 'Código SKU deve ter no máximo 50 caracteres.' USING ERRCODE = '22023';
  END IF;

  IF nullif(btrim(coalesce(p_nome, '')), '') IS NULL THEN
    RAISE EXCEPTION 'Nome do produto é obrigatório.' USING ERRCODE = '22023';
  END IF;

  IF nullif(btrim(coalesce(p_unidade, '')), '') IS NULL THEN
    RAISE EXCEPTION 'Unidade de medida é obrigatória.' USING ERRCODE = '22023';
  END IF;

  IF coalesce(p_ponto_reposicao, 0) < 0 OR coalesce(p_estoque_maximo, 0) < 0 THEN
    RAISE EXCEPTION 'Ponto de reposição e estoque máximo não podem ser negativos.' USING ERRCODE = '22023';
  END IF;

  IF p_produto_id IS NULL THEN
    IF NOT v_is_master AND NOT coalesce(public.erp_has_permission('products.create'), false) THEN
      RAISE EXCEPTION 'Sem permissão para cadastrar produtos.' USING ERRCODE = '42501';
    END IF;
  ELSE
    IF NOT v_is_master AND NOT coalesce(public.erp_has_permission('products.update'), false) THEN
      RAISE EXCEPTION 'Sem permissão para editar produtos.' USING ERRCODE = '42501';
    END IF;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.erp_unidades_medida AS u
    WHERE u.empresa_id = p_empresa_id
      AND upper(btrim(u.codigo)) = upper(btrim(p_unidade))
      AND u.ativo = true
  ) AND (
    p_produto_id IS NULL
    OR NOT EXISTS (
      SELECT 1
      FROM public.erp_produtos AS existing
      WHERE existing.id = p_produto_id
        AND existing.empresa_id = p_empresa_id
        AND upper(btrim(existing.unidade)) = upper(btrim(p_unidade))
    )
  ) THEN
    RAISE EXCEPTION 'Unidade de medida não cadastrada ou inativa para a empresa ativa.'
      USING ERRCODE = '23503';
  END IF;

  IF p_localizacao_padrao_id IS NOT NULL
    AND NOT EXISTS (
      SELECT 1
      FROM public.erp_estoque_localizacoes AS l
      WHERE l.id = p_localizacao_padrao_id
        AND l.empresa_id = p_empresa_id
        AND l.ativo = true
    )
    AND (
      p_produto_id IS NULL
      OR NOT EXISTS (
        SELECT 1
        FROM public.erp_produtos AS existing
        WHERE existing.id = p_produto_id
          AND existing.empresa_id = p_empresa_id
          AND existing.localizacao_padrao_id = p_localizacao_padrao_id
      )
    )
  THEN
    RAISE EXCEPTION 'Nova localização padrão deve estar ativa e pertencer à empresa da sessão.'
      USING ERRCODE = '23503';
  END IF;

  IF p_produto_id IS NULL THEN
    INSERT INTO public.erp_produtos (
      empresa_id, codigo, nome, categoria, unidade,
      ponto_reposicao, estoque_maximo, localizacao_padrao_id, ativo, updated_at
    )
    VALUES (
      p_empresa_id, btrim(p_codigo), btrim(p_nome),
      nullif(btrim(coalesce(p_categoria, '')), ''),
      upper(btrim(p_unidade)), coalesce(p_ponto_reposicao, 0),
      coalesce(p_estoque_maximo, 0), p_localizacao_padrao_id,
      coalesce(p_ativo, true), now()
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

  RETURN v_id;
END;
$function$;

REVOKE ALL ON FUNCTION public.erp_produtos_salvar(
  uuid, uuid, text, text, text, text, numeric, numeric, uuid, boolean
) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.erp_produtos_salvar(
  uuid, uuid, text, text, text, text, numeric, numeric, uuid, boolean
) TO authenticated;
