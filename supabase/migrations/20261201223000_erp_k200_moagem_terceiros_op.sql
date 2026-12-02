-- SYSNQRA ERP INDUSTRIAL — K200 e rastreabilidade de moagem/terceiros por OP.
-- Aditiva e idempotente. Nenhum saldo ou custo histórico é inventado.

CREATE TABLE IF NOT EXISTS public.erp_bloco_k200_fechamentos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.erp_empresas(id) ON DELETE RESTRICT,
  competencia date NOT NULL,
  encerrado_em timestamptz NOT NULL DEFAULT now(),
  encerrado_por uuid REFERENCES auth.users(id),
  origem_saldo text NOT NULL DEFAULT 'erp_bloco_k_estoque',
  quantidade_itens integer NOT NULL DEFAULT 0 CHECK (quantidade_itens > 0),
  status text NOT NULL DEFAULT 'FECHADO' CHECK (status = 'FECHADO'),
  UNIQUE (empresa_id, competencia),
  CHECK (competencia = date_trunc('month', competencia)::date)
);
CREATE TABLE IF NOT EXISTS public.erp_bloco_k200_itens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.erp_empresas(id) ON DELETE RESTRICT,
  fechamento_id uuid NOT NULL REFERENCES public.erp_bloco_k200_fechamentos(id) ON DELETE RESTRICT,
  codigo_item text NOT NULL,
  descricao text NOT NULL,
  unidade_medida text NOT NULL,
  quantidade_saldo numeric(20,6) NOT NULL,
  tipo_item text NOT NULL,
  lote_rastreabilidade text,
  UNIQUE (fechamento_id, codigo_item, lote_rastreabilidade)
);
CREATE INDEX IF NOT EXISTS erp_bloco_k200_itens_empresa_fechamento_idx
  ON public.erp_bloco_k200_itens (empresa_id, fechamento_id);
ALTER TABLE public.erp_bloco_k200_fechamentos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.erp_bloco_k200_itens ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS erp_bloco_k200_fechamentos_tenant ON public.erp_bloco_k200_fechamentos;
CREATE POLICY erp_bloco_k200_fechamentos_tenant
  ON public.erp_bloco_k200_fechamentos FOR ALL TO authenticated
  USING (empresa_id = public.erp_current_empresa_id() OR public.erp_is_master())
  WITH CHECK (empresa_id = public.erp_current_empresa_id() OR public.erp_is_master());
DROP POLICY IF EXISTS erp_bloco_k200_itens_tenant ON public.erp_bloco_k200_itens;
CREATE POLICY erp_bloco_k200_itens_tenant
  ON public.erp_bloco_k200_itens FOR ALL TO authenticated
  USING (empresa_id = public.erp_current_empresa_id() OR public.erp_is_master())
  WITH CHECK (empresa_id = public.erp_current_empresa_id() OR public.erp_is_master());
GRANT SELECT ON public.erp_bloco_k200_fechamentos, public.erp_bloco_k200_itens TO authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.erp_bloco_k200_fechamentos, public.erp_bloco_k200_itens FROM authenticated;

CREATE OR REPLACE FUNCTION public.erp_bloco_k200_fechar_competencia(p_competencia date)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
DECLARE
  v_empresa uuid := public.erp_current_empresa_id();
  v_fim date;
  v_fechamento uuid;
  v_itens integer;
BEGIN
  IF auth.uid() IS NULL OR v_empresa IS NULL THEN
    RAISE EXCEPTION 'SESSAO_EMPRESA_NAO_IDENTIFICADA' USING ERRCODE = '42501';
  END IF;
  IF NOT public.erp_is_master()
     AND NOT (public.erp_has_permission('inventory.read') OR public.erp_has_permission('finance.read')) THEN
    RAISE EXCEPTION 'SEM_PERMISSAO_PARA_FECHAR_K200' USING ERRCODE = '42501';
  END IF;
  IF p_competencia IS NULL OR p_competencia <> date_trunc('month', p_competencia)::date THEN
    RAISE EXCEPTION 'COMPETENCIA_DEVE_SER_O_PRIMEIRO_DIA_DO_MES' USING ERRCODE = '22023';
  END IF;
  v_fim := (p_competencia + interval '1 month - 1 day')::date;
  IF current_date <> v_fim THEN
    RAISE EXCEPTION 'K200_SOMENTE_PODE_SER_CONGELADO_NO_ULTIMO_DIA_DA_COMPETENCIA; SALDO_HISTORICO_NAO_PODE_SER_INFERIDO' USING ERRCODE = '22023';
  END IF;

  PERFORM 1 FROM public.erp_bloco_k_estoque
   WHERE empresa_id = v_empresa
   FOR SHARE;
  SELECT count(*) INTO v_itens
    FROM public.erp_bloco_k_estoque
   WHERE empresa_id = v_empresa
     AND nullif(btrim(codigo_item), '') IS NOT NULL
     AND nullif(btrim(unidade_medida), '') IS NOT NULL
     AND nullif(btrim(tipo_item), '') IS NOT NULL;
  IF v_itens = 0 THEN
    RAISE EXCEPTION 'SEM_SALDOS_FISCAIS_REAIS_PARA_K200; NENHUM_REGISTRO_FOI_GERADO' USING ERRCODE = '23514';
  END IF;

  INSERT INTO public.erp_bloco_k200_fechamentos
    (empresa_id, competencia, encerrado_por, quantidade_itens)
  VALUES (v_empresa, p_competencia, auth.uid(), v_itens)
  RETURNING id INTO v_fechamento;

  INSERT INTO public.erp_bloco_k200_itens
    (empresa_id, fechamento_id, codigo_item, descricao, unidade_medida,
     quantidade_saldo, tipo_item, lote_rastreabilidade)
  SELECT v_empresa, v_fechamento, btrim(codigo_item), btrim(descricao),
         btrim(unidade_medida), quantidade_saldo, btrim(tipo_item),
         nullif(btrim(lote_rastreabilidade), '')
    FROM public.erp_bloco_k_estoque
   WHERE empresa_id = v_empresa
     AND nullif(btrim(codigo_item), '') IS NOT NULL
     AND nullif(btrim(unidade_medida), '') IS NOT NULL
     AND nullif(btrim(tipo_item), '') IS NOT NULL;

  RETURN jsonb_build_object(
    'fechamento_id', v_fechamento,
    'empresa_id', v_empresa,
    'competencia', p_competencia,
    'encerrado_em', now(),
    'quantidade_itens', v_itens,
    'origem', 'erp_bloco_k_estoque',
    'status', 'FECHADO'
  );
END;
$function$;
REVOKE ALL ON FUNCTION public.erp_bloco_k200_fechar_competencia(date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.erp_bloco_k200_fechar_competencia(date) TO authenticated;

CREATE TABLE IF NOT EXISTS public.erp_producao_aproveitamento (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.erp_empresas(id) ON DELETE RESTRICT,
  ordem_producao_id uuid NOT NULL REFERENCES public.erp_ordens_producao(id) ON DELETE RESTRICT,
  tipo_operacao text NOT NULL CHECK (tipo_operacao IN ('MOAGEM','TERCEIROS')),
  produto_entrada_id uuid NOT NULL REFERENCES public.erp_produtos(id) ON DELETE RESTRICT,
  produto_saida_id uuid NOT NULL REFERENCES public.erp_produtos(id) ON DELETE RESTRICT,
  lote_entrada_id uuid REFERENCES public.erp_estoque_lotes(id) ON DELETE RESTRICT,
  lote_saida_id uuid REFERENCES public.erp_estoque_lotes(id) ON DELETE RESTRICT,
  quantidade_entrada numeric(20,6) NOT NULL CHECK (quantidade_entrada > 0),
  quantidade_saida numeric(20,6) NOT NULL CHECK (quantidade_saida > 0),
  valor_credito_real numeric(18,6) NOT NULL DEFAULT 0 CHECK (valor_credito_real >= 0),
  custo_servico_real numeric(18,6) NOT NULL DEFAULT 0 CHECK (custo_servico_real >= 0),
  terceiro_nome text,
  terceiro_documento text,
  referencia_origem text NOT NULL,
  documento_fiscal_referencia text,
  ocorrido_em timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'PENDENTE' CHECK (status IN ('PENDENTE','CONFIRMADO','CANCELADO')),
  registrado_por uuid REFERENCES auth.users(id),
  aprovado_por uuid REFERENCES auth.users(id),
  aprovado_em timestamptz,
  observacao text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT erp_producao_aproveitamento_regra_valor_ck CHECK (
    (tipo_operacao = 'MOAGEM' AND valor_credito_real > 0 AND custo_servico_real = 0)
    OR
    (tipo_operacao = 'TERCEIROS' AND custo_servico_real > 0
      AND valor_credito_real = 0 AND nullif(btrim(terceiro_nome), '') IS NOT NULL
      AND regexp_replace(coalesce(terceiro_documento,''), '[^0-9]', '', 'g') <> '')
  ),
  UNIQUE (empresa_id, tipo_operacao, referencia_origem)
);
CREATE INDEX IF NOT EXISTS erp_producao_aproveitamento_op_idx
  ON public.erp_producao_aproveitamento (empresa_id, ordem_producao_id, status, ocorrido_em);
ALTER TABLE public.erp_producao_aproveitamento ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.erp_producao_aproveitamento_validar_tenant()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.erp_ordens_producao o
     WHERE o.id = NEW.ordem_producao_id
       AND o.empresa_id = NEW.empresa_id
  ) THEN
    RAISE EXCEPTION 'OP_FORA_DA_EMPRESA_OU_SEM_EMPRESA_VINCULADA' USING ERRCODE = '23503';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.erp_produtos p
     WHERE p.id = NEW.produto_entrada_id
       AND (p.empresa_id = NEW.empresa_id OR p.empresa_id IS NULL)
  ) OR NOT EXISTS (
    SELECT 1 FROM public.erp_produtos p
     WHERE p.id = NEW.produto_saida_id
       AND (p.empresa_id = NEW.empresa_id OR p.empresa_id IS NULL)
  ) THEN
    RAISE EXCEPTION 'PRODUTO_FORA_DA_EMPRESA' USING ERRCODE = '23503';
  END IF;
  IF NEW.lote_entrada_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.erp_estoque_lotes l
     WHERE l.id = NEW.lote_entrada_id AND l.empresa_id = NEW.empresa_id
       AND l.produto_id = NEW.produto_entrada_id
  ) THEN
    RAISE EXCEPTION 'LOTE_ENTRADA_FORA_DA_EMPRESA_OU_PRODUTO' USING ERRCODE = '23503';
  END IF;
  IF NEW.lote_saida_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.erp_estoque_lotes l
     WHERE l.id = NEW.lote_saida_id AND l.empresa_id = NEW.empresa_id
       AND l.produto_id = NEW.produto_saida_id
  ) THEN
    RAISE EXCEPTION 'LOTE_SAIDA_FORA_DA_EMPRESA_OU_PRODUTO' USING ERRCODE = '23503';
  END IF;
  IF NEW.tipo_operacao = 'TERCEIROS' THEN
    NEW.terceiro_documento := regexp_replace(coalesce(NEW.terceiro_documento,''), '[^0-9]', '', 'g');
  END IF;
  RETURN NEW;
END;
$function$;
DROP TRIGGER IF EXISTS trg_erp_producao_aproveitamento_validar ON public.erp_producao_aproveitamento;
CREATE TRIGGER trg_erp_producao_aproveitamento_validar
BEFORE INSERT ON public.erp_producao_aproveitamento
FOR EACH ROW EXECUTE FUNCTION public.erp_producao_aproveitamento_validar_tenant();

DROP POLICY IF EXISTS erp_producao_aproveitamento_select ON public.erp_producao_aproveitamento;
CREATE POLICY erp_producao_aproveitamento_select
  ON public.erp_producao_aproveitamento FOR SELECT TO authenticated
  USING (
    public.erp_is_master()
    OR (empresa_id = public.erp_current_empresa_id()
      AND (public.erp_has_permission('production.read') OR public.erp_has_permission('inventory.read')))
  );
DROP POLICY IF EXISTS erp_producao_aproveitamento_insert ON public.erp_producao_aproveitamento;
CREATE POLICY erp_producao_aproveitamento_insert
  ON public.erp_producao_aproveitamento FOR INSERT TO authenticated
  WITH CHECK (
    (empresa_id = public.erp_current_empresa_id()
      AND (public.erp_has_permission('production.create') OR public.erp_has_permission('production.update')))
    OR public.erp_is_master()
  );
GRANT SELECT, INSERT ON public.erp_producao_aproveitamento TO authenticated;
REVOKE UPDATE, DELETE ON public.erp_producao_aproveitamento FROM authenticated;

CREATE OR REPLACE FUNCTION public.erp_aprovar_aproveitamento_op(p_aproveitamento_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
DECLARE
  v_empresa uuid := public.erp_current_empresa_id();
  v_registro public.erp_producao_aproveitamento%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL OR v_empresa IS NULL THEN
    RAISE EXCEPTION 'SESSAO_EMPRESA_NAO_IDENTIFICADA' USING ERRCODE = '42501';
  END IF;
  IF NOT public.erp_has_permission('production.update') THEN
    RAISE EXCEPTION 'SEM_PERMISSAO_PARA_APROVAR_APROVEITAMENTO' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO v_registro
    FROM public.erp_producao_aproveitamento
   WHERE id = p_aproveitamento_id AND empresa_id = v_empresa
   FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'APROVEITAMENTO_NAO_ENCONTRADO_NA_EMPRESA' USING ERRCODE = '23503';
  END IF;
  IF v_registro.status <> 'PENDENTE' THEN
    RAISE EXCEPTION 'APROVEITAMENTO_NAO_ESTA_PENDENTE' USING ERRCODE = '23514';
  END IF;
  UPDATE public.erp_producao_aproveitamento
     SET status = 'CONFIRMADO', aprovado_por = auth.uid(), aprovado_em = now()
   WHERE id = v_registro.id;
  RETURN jsonb_build_object('id', v_registro.id, 'status', 'CONFIRMADO',
    'ordem_producao_id', v_registro.ordem_producao_id,
    'tipo_operacao', v_registro.tipo_operacao);
END;
$function$;
REVOKE ALL ON FUNCTION public.erp_aprovar_aproveitamento_op(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.erp_aprovar_aproveitamento_op(uuid) TO authenticated;

ALTER TABLE public.erp_custos_produtos
  ADD COLUMN IF NOT EXISTS credito_moagem numeric(18,6) NOT NULL DEFAULT 0;

CREATE OR REPLACE VIEW public.erp_financeiro_custo_op
WITH (security_invoker = true)
AS
SELECT
  c.id, c.empresa_id, c.ordem_producao_id, c.produto_id,
  c.tipo_calculo, c.status_apuracao, c.revisao_apuracao,
  c.materiais AS custo_material, c.mao_obra AS custo_mao_obra,
  (c.maquinas + c.energia + c.custos_indiretos + c.terceirizacao + c.embalagem + c.perdas_refugo) AS custo_overhead,
  c.custo_total, c.custo_fabricacao, c.quantidade_base AS quantidade_produzida,
  c.preco_venda AS preco_venda_unitario, c.receita_estimada,
  c.margem_valor, c.margem_percentual,
  CASE WHEN c.quantidade_base > 0 THEN c.custo_total / c.quantidade_base ELSE NULL END AS custo_unitario,
  c.apurado_em, c.apurado_por, c.created_at, c.credito_moagem
FROM public.erp_custos_produtos c
WHERE c.ordem_producao_id IS NOT NULL AND c.tipo_calculo = 'REAL';
GRANT SELECT ON public.erp_financeiro_custo_op TO authenticated;

CREATE OR REPLACE FUNCTION public.erp_financeiro_custo_op_apurar(
  p_ordem_producao_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_empresa uuid := public.erp_current_empresa_id();
  v_op record;
  v_material_count integer := 0;
  v_material_sem_custo integer := 0;
  v_material numeric(18,6) := 0;
  v_apontamentos integer := 0;
  v_apontamentos_abertos integer := 0;
  v_apontamentos_duracao_invalida integer := 0;
  v_labor_sem_custo integer := 0;
  v_maquina_sem_custo integer := 0;
  v_mao_obra numeric(18,6) := 0;
  v_maquinas numeric(18,6) := 0;
  v_boa numeric(18,6) := 0;
  v_refugo numeric(18,6) := 0;
  v_energia numeric(18,6) := 0;
  v_indiretos numeric(18,6) := 0;
  v_terceirizacao numeric(18,6) := 0;
  v_terceirizacao_aproveitamento numeric(18,6) := 0;
  v_credito_moagem numeric(18,6) := 0;
  v_embalagem numeric(18,6) := 0;
  v_perdas numeric(18,6) := 0;
  v_overhead numeric(18,6) := 0;
  v_total numeric(18,6) := 0;
  v_preco numeric(18,6) := 0;
  v_receita numeric(18,6) := 0;
  v_margem numeric(18,6) := 0;
  v_margem_percentual numeric(9,4) := 0;
  v_markup numeric(9,4) := 0;
  v_custo_id uuid;
  v_revisao integer := 1;
  v_status text;
BEGIN
  IF auth.uid() IS NULL OR v_empresa IS NULL THEN
    RAISE EXCEPTION 'SESSAO_EMPRESA_NAO_IDENTIFICADA';
  END IF;
  IF NOT public.erp_has_permission('financeiro', 'lancar') THEN
    RAISE EXCEPTION 'SEM_PERMISSAO_PARA_APURAR_CUSTO_DA_OP';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext(v_empresa::text), hashtext(p_ordem_producao_id::text));

  SELECT o.id, o.numero_op, o.produto_id, o.status
    INTO v_op
    FROM public.erp_ordens_producao o
   WHERE o.id = p_ordem_producao_id
     AND o.empresa_id = v_empresa
   FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'ORDEM_DE_PRODUCAO_NAO_ENCONTRADA_NA_EMPRESA';
  END IF;
  IF lower(coalesce(v_op.status, '')) IN ('cancelada', 'cancelado') THEN
    RAISE EXCEPTION 'ORDEM_CANCELADA_NAO_PODE_SER_APURADA';
  END IF;

  SELECT count(*),
         count(*) FILTER (WHERE m.custo_unitario IS NULL OR m.custo_unitario <= 0),
         coalesce(sum(m.quantidade * m.custo_unitario), 0)
    INTO v_material_count, v_material_sem_custo, v_material
    FROM public.erp_estoque_movimentos m
   WHERE m.empresa_id = v_empresa
     AND m.ordem_producao_id = p_ordem_producao_id
     AND m.tipo = 'consumo'
     AND m.origem = 'consumo_producao';
  IF v_material_count = 0 THEN
    RAISE EXCEPTION 'CONSUMO_REAL_DE_MATERIAL_NAO_REGISTRADO';
  END IF;
  IF v_material_sem_custo > 0 THEN
    RAISE EXCEPTION 'EXISTE_CONSUMO_SEM_CUSTO_UNITARIO';
  END IF;

  SELECT count(*),
         count(*) FILTER (WHERE a.fim_em IS NULL),
         count(*) FILTER (WHERE a.fim_em IS NOT NULL AND a.fim_em <= a.inicio_em),
         count(*) FILTER (
           WHERE a.fim_em IS NOT NULL
             AND (a.operador_id IS NULL OR f.id IS NULL OR coalesce(f.custo_hora_homem, 0) <= 0)
         ),
         count(*) FILTER (
           WHERE a.fim_em IS NOT NULL
             AND a.maquina_id IS NOT NULL
             AND (m.id IS NULL OR coalesce(m.custo_hora, 0) <= 0)
         ),
         coalesce(sum((extract(epoch FROM (a.fim_em - a.inicio_em)) / 3600) * coalesce(f.custo_hora_homem, 0))
           FILTER (WHERE a.fim_em IS NOT NULL), 0),
         coalesce(sum((extract(epoch FROM (a.fim_em - a.inicio_em)) / 3600) * coalesce(m.custo_hora, 0))
           FILTER (WHERE a.fim_em IS NOT NULL AND a.maquina_id IS NOT NULL), 0),
         coalesce(sum(a.quantidade_boa) FILTER (WHERE a.fim_em IS NOT NULL), 0),
         coalesce(sum(a.quantidade_refugada) FILTER (WHERE a.fim_em IS NOT NULL), 0)
    INTO v_apontamentos, v_apontamentos_abertos, v_apontamentos_duracao_invalida, v_labor_sem_custo, v_maquina_sem_custo,
         v_mao_obra, v_maquinas, v_boa, v_refugo
    FROM public.erp_apontamentos_processo a
    LEFT JOIN public.erp_funcionarios f
      ON f.id = a.operador_id AND f.empresa_id = a.empresa_id
    LEFT JOIN public.erp_maquinas m
      ON m.id = a.maquina_id AND m.empresa_id = a.empresa_id
   WHERE a.empresa_id = v_empresa
     AND a.ordem_producao_id = p_ordem_producao_id;
  IF v_apontamentos = 0 THEN
    RAISE EXCEPTION 'APONTAMENTOS_REAIS_DA_OP_NAO_ENCONTRADOS';
  END IF;
  IF v_apontamentos_abertos > 0 THEN
    RAISE EXCEPTION 'EXISTE_APONTAMENTO_DE_PRODUCAO_ABERTO';
  END IF;
  IF v_apontamentos_duracao_invalida > 0 THEN
    RAISE EXCEPTION 'APONTAMENTO_COM_DURACAO_INVALIDA';
  END IF;
  IF v_labor_sem_custo > 0 THEN
    RAISE EXCEPTION 'OPERADOR_SEM_CUSTO_HORA_HOMEM_CADASTRADO';
  END IF;
  IF v_mao_obra <= 0 THEN
    RAISE EXCEPTION 'CUSTO_DE_MAO_DE_OBRA_NAO_APURADO';
  END IF;
  IF v_maquina_sem_custo > 0 THEN
    RAISE EXCEPTION 'MAQUINA_SEM_CUSTO_HORA_CADASTRADO';
  END IF;
  IF v_boa <= 0 THEN
    RAISE EXCEPTION 'QUANTIDADE_BOA_NAO_REGISTRADA_PARA_APURAR_CUSTO_UNITARIO';
  END IF;

  SELECT
    coalesce(sum(c.valor) FILTER (WHERE c.tipo = 'ENERGIA'), 0),
    coalesce(sum(c.valor) FILTER (WHERE c.tipo = 'INDIRETO'), 0),
    coalesce(sum(c.valor) FILTER (WHERE c.tipo = 'TERCEIRIZACAO'), 0),
    coalesce(sum(c.valor) FILTER (WHERE c.tipo = 'EMBALAGEM'), 0),
    coalesce(sum(c.valor) FILTER (WHERE c.tipo = 'PERDA'), 0)
    INTO v_energia, v_indiretos, v_terceirizacao, v_embalagem, v_perdas
    FROM public.erp_custos_apontamentos c
   WHERE c.empresa_id = v_empresa
     AND c.ordem_producao_id = p_ordem_producao_id;
  SELECT
    coalesce(sum(a.valor_credito_real) FILTER (WHERE a.tipo_operacao = 'MOAGEM'), 0),
    coalesce(sum(a.custo_servico_real) FILTER (WHERE a.tipo_operacao = 'TERCEIROS'), 0)
    INTO v_credito_moagem, v_terceirizacao_aproveitamento
    FROM public.erp_producao_aproveitamento a
   WHERE a.empresa_id = v_empresa
     AND a.ordem_producao_id = p_ordem_producao_id
     AND a.status = 'CONFIRMADO';
  v_terceirizacao := v_terceirizacao + v_terceirizacao_aproveitamento;
  v_overhead := v_maquinas + v_energia + v_indiretos + v_terceirizacao + v_embalagem + v_perdas;
  IF v_overhead <= 0 THEN
    RAISE EXCEPTION 'CUSTOS_INDIRETOS_E_OVERHEAD_NAO_REGISTRADOS';
  END IF;

  SELECT coalesce(p.preco_venda, 0)
    INTO v_preco
    FROM public.erp_produtos p
   WHERE p.id = v_op.produto_id
     AND p.empresa_id = v_empresa;
  v_receita := v_preco * v_boa;
  v_total := v_material + v_mao_obra + v_overhead - v_credito_moagem;
  IF v_total < 0 THEN
    RAISE EXCEPTION 'CREDITO_DE_MOAGEM_SUPERA_O_CUSTO_BRUTO_DA_OP';
  END IF;
  IF v_preco > 0 THEN
    v_margem := v_receita - v_total;
    v_margem_percentual := CASE WHEN v_receita > 0 THEN (v_margem / v_receita) * 100 ELSE 0 END;
    v_markup := CASE WHEN v_total > 0 THEN (v_margem / v_total) * 100 ELSE 0 END;
    v_status := CASE WHEN lower(coalesce(v_op.status, '')) IN ('concluida', 'concluído', 'encerrada', 'finalizada') THEN 'APURADO' ELSE 'APURADO_PARCIAL' END;
  ELSE
    v_margem := 0;
    v_margem_percentual := 0;
    v_markup := 0;
    v_status := 'APURADO_SEM_PRECO';
  END IF;

  SELECT coalesce(max(c.revisao_apuracao), 0) + 1
    INTO v_revisao
    FROM public.erp_custos_produtos c
   WHERE c.empresa_id = v_empresa
     AND c.ordem_producao_id = p_ordem_producao_id
     AND c.tipo_calculo = 'REAL';

  INSERT INTO public.erp_custos_produtos (
    empresa_id, produto_id, ordem_producao_id, tipo_calculo,
    materiais, mao_obra, maquinas, energia, custos_indiretos,
    terceirizacao, embalagem, perdas_refugo, credito_moagem, custo_fabricacao, custo_total,
    quantidade_base, preco_venda, markup_percentual, margem_valor, margem_percentual,
    receita_estimada, status_apuracao, revisao_apuracao, apurado_em, apurado_por, updated_at
  )
  VALUES (
    v_empresa, v_op.produto_id, p_ordem_producao_id, 'REAL',
    v_material, v_mao_obra, v_maquinas, v_energia, v_indiretos,
    v_terceirizacao, v_embalagem, v_perdas, v_credito_moagem, v_total, v_total,
    v_boa, v_preco, v_markup, v_margem, v_margem_percentual,
    v_receita, v_status, v_revisao, now(), auth.uid(), now()
  )
  RETURNING id INTO v_custo_id;

  INSERT INTO public.erp_custos_componentes (
    empresa_id, custo_id, produto_id, quantidade, custo_unitario, perda_percentual, custo_total
  )
  SELECT
    v_empresa,
    v_custo_id,
    m.produto_id,
    sum(m.quantidade),
    sum(m.quantidade * m.custo_unitario) / nullif(sum(m.quantidade), 0),
    0,
    sum(m.quantidade * m.custo_unitario)
  FROM public.erp_estoque_movimentos m
  WHERE m.empresa_id = v_empresa
    AND m.ordem_producao_id = p_ordem_producao_id
    AND m.tipo = 'consumo'
    AND m.origem = 'consumo_producao'
  GROUP BY m.produto_id;

  RETURN jsonb_build_object(
    'id', v_custo_id,
    'ordem_producao_id', p_ordem_producao_id,
    'numero_op', v_op.numero_op,
    'status', v_status,
    'revisao', v_revisao,
    'custo_material', v_material,
    'custo_mao_obra', v_mao_obra,
    'custo_maquinas', v_maquinas,
    'custo_overhead', v_overhead,
    'credito_moagem', v_credito_moagem,
    'custo_terceirizacao_aproveitamento', v_terceirizacao_aproveitamento,
    'custo_total', v_total,
    'quantidade_produzida', v_boa,
    'quantidade_refugada', v_refugo,
    'custo_unitario', v_total / nullif(v_boa, 0),
    'preco_venda_unitario', v_preco,
    'receita_estimada', v_receita,
    'margem_valor', v_margem,
    'margem_percentual', v_margem_percentual
  );
END;
$$;
REVOKE ALL ON FUNCTION public.erp_financeiro_custo_op_apurar(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.erp_financeiro_custo_op_apurar(uuid) TO authenticated;
