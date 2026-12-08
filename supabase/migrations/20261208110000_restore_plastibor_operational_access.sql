-- SYSNQRA ERP Industrial | Restauracao operacional PLASTIBOR
-- Fonte da identidade: supabase/seed/plastibor_operational_seed.sql
-- Empresa EXISTENTE: b1eebc99-9c0b-4ef8-bb6d-6bb9bd380b22
-- Executar manualmente no SQL Editor do projeto zsklkydlawgvwgnvxwwx.
-- Idempotente: nao cria empresa/usuarios, nao move registros e nao altera Master.

BEGIN;

SELECT pg_advisory_xact_lock(hashtext('sysnqra:plastibor:operational-restoration:20261208'));

-- 1. Identidade empresarial. O codigo nao existia na estrutura remota atual.
ALTER TABLE public.erp_empresas ADD COLUMN IF NOT EXISTS codigo text;

DO $$
DECLARE
  v_empresa_id uuid := 'b1eebc99-9c0b-4ef8-bb6d-6bb9bd380b22';
BEGIN
  IF (SELECT count(*) FROM public.erp_empresas WHERE id = v_empresa_id) <> 1 THEN
    RAISE EXCEPTION 'Empresa original da Plastibor nao encontrada de forma unica.';
  END IF;

  IF EXISTS (SELECT 1 FROM public.erp_empresas
              WHERE codigo = 'PLASTIBOR-2026' AND id <> v_empresa_id) THEN
    RAISE EXCEPTION 'Codigo PLASTIBOR-2026 ja pertence a outra empresa.';
  END IF;

  UPDATE public.erp_empresas
     SET razao_social = 'PLASTIBOR COMERCIO E FERRAMENTARIA LTDA - ME',
         nome_fantasia = 'PLASTIBOR',
         cnpj = '39.580.235/0001-35',
         codigo = 'PLASTIBOR-2026',
         plano = 'Diamante',
         plano_status = 'ativo',
         plan_type = 'diamante',
         subscription_status = 'active',
         ativo = true
   WHERE id = v_empresa_id;
END;
$$;

CREATE UNIQUE INDEX IF NOT EXISTS erp_empresas_codigo_uidx
  ON public.erp_empresas (codigo) WHERE codigo IS NOT NULL;

-- 2. Plano Diamante.
INSERT INTO public.erp_planos_catalogo
  (codigo,nome,ordem,preco_mensal,descricao,ativo,updated_at)
VALUES
  ('diamante','Diamante',3,549.00,'Gestao industrial avancada e completa.',true,now())
ON CONFLICT (codigo) DO UPDATE
SET nome=EXCLUDED.nome, ordem=EXCLUDED.ordem,
    preco_mensal=EXCLUDED.preco_mensal, descricao=EXCLUDED.descricao,
    ativo=true, updated_at=now();

-- 3. Os 22 modulos operacionais do Diamante.
INSERT INTO public.erp_plano_modulos
  (plano_codigo,modulo_codigo,modulo_nome,acesso,recursos,updated_at)
VALUES
('diamante','bi','BI e inteligência',true,'{"alertas":true,"cockpit":true,"projecoes":true}'::jsonb,now()),
('diamante','cadastros','Cadastros e usuários',true,'{"crud":true,"rbac":true}'::jsonb,now()),
('diamante','compras','Compras e suprimentos',true,'{"cotacao":true,"aprovacao":true,"recebimento":true}'::jsonb,now()),
('diamante','custos','Custos industriais',true,'{"margem":true,"simulacao":true,"custo_real":true,"custo_padrao":true}'::jsonb,now()),
('diamante','documentos','Documentos/Databook',true,'{"revisao":true,"databook":true,"assinatura":true}'::jsonb,now()),
('diamante','engenharia','Engenharia/BOM/Roteiros',true,'{"revisao":true,"bom_multinivel":true}'::jsonb,now()),
('diamante','estamparia','Estamparia',true,'{"forca":true,"setup":true,"avanco":true,"prensa":true,"estampo":true}'::jsonb,now()),
('diamante','estoque','Estoque e WMS',true,'{"lotes":true,"projecao":true,"inventario":true,"enderecamento":true}'::jsonb,now()),
('diamante','expedicao','Expedição/WMS',true,'{"etiqueta":true,"romaneio":true,"separacao":true,"conferencia":true}'::jsonb,now()),
('diamante','ferramentaria','Ferramentaria',true,'{"ciclos":true,"moldes":true,"estampos":true,"manutencao":true}'::jsonb,now()),
('diamante','financeiro','Financeiro',true,'{"caixa":true,"pagar":true,"receber":true,"cenarios":true}'::jsonb,now()),
('diamante','fiscal','Fiscal Brasil',true,'{"nfe":true,"sped":true,"bloco_k":true,"reforma_tributaria":true}'::jsonb,now()),
('diamante','fmea','FMEA/RPNC/CAPA',true,'{"rpn":true,"capa":true,"fmea":true,"auditoria":true}'::jsonb,now()),
('diamante','ia','IA industrial',true,'{"copilot":true,"previsao":true,"recomendacoes":true}'::jsonb,now()),
('diamante','injecao','Injeção plástica',true,'{"ciclo":true,"molde":true,"setup":true,"cavidades":true,"parametros":true}'::jsonb,now()),
('diamante','manutencao','Manutenção',true,'{"oee":true,"corretiva":true,"preditiva":true,"preventiva":true}'::jsonb,now()),
('diamante','pcp','PCP e APS',true,'{"mps":true,"mrp":true,"gantt":true,"capacidade_finita":true}'::jsonb,now()),
('diamante','prensados','Prensados',true,'{"cura":true,"prensa":true,"parametros":true,"ferramental":true}'::jsonb,now()),
('diamante','producao','Produção e MES',true,'{"op":true,"oee":true,"apontamento":true,"rastreabilidade":true}'::jsonb,now()),
('diamante','qualidade','Qualidade/SGQ',true,'{"nc":true,"aql":true,"cpk":true,"spc":true,"inspecao":true}'::jsonb,now()),
('diamante','rh','RH e competências',true,'{"treinamento":true,"competencias":true,"funcionarios":true}'::jsonb,now()),
('diamante','vendas','Vendas e CRM',true,'{"margem":true,"pedido":true,"orcamento":true}'::jsonb,now())
ON CONFLICT (plano_codigo,modulo_codigo) DO UPDATE
SET modulo_nome=EXCLUDED.modulo_nome, acesso=true,
    recursos=EXCLUDED.recursos, updated_at=now();

-- 4. Papel operacional N9, isolado pelo company_id da Plastibor.
-- O schema remoto atual de erp_roles usa company_id.
DO $$
DECLARE
  v_empresa_id uuid := 'b1eebc99-9c0b-4ef8-bb6d-6bb9bd380b22';
  v_role_id uuid;
  v_total integer;
  v_atribuidos integer;
  v_proibidas integer;
BEGIN
  SELECT id INTO v_role_id
    FROM public.erp_roles
   WHERE company_id=v_empresa_id AND codigo='PLASTIBOR_OPERACIONAL_N9'
   LIMIT 1 FOR UPDATE;

  IF v_role_id IS NULL THEN
    INSERT INTO public.erp_roles
      (company_id,codigo,nome,name,description,nivel,ativo)
    VALUES
      (v_empresa_id,'PLASTIBOR_OPERACIONAL_N9',
       'Administrador operacional Plastibor',
       'Administrador operacional Plastibor',
       'Papel operacional da Plastibor; sem gestao global de empresas ou acesso Master.',
       9,true)
    RETURNING id INTO v_role_id;
  ELSE
    UPDATE public.erp_roles
       SET nome='Administrador operacional Plastibor',
           name='Administrador operacional Plastibor',
           description='Papel operacional da Plastibor; sem gestao global de empresas ou acesso Master.',
           nivel=9, ativo=true
     WHERE id=v_role_id AND company_id=v_empresa_id;
  END IF;

  -- Limpa apenas grants globais/Master que eventualmente existam nesse papel.
  DELETE FROM public.erp_role_permissions rp
   USING public.erp_permissions p
   WHERE rp.permission_id=p.id AND rp.role_id=v_role_id
     AND (
       p.codigo LIKE 'companies.%' OR p.codigo LIKE 'empresas.%'
       OR lower(coalesce(p.modulo,'')) IN ('companies','empresas','master','admin_master')
       OR lower(p.codigo) LIKE '%master%'
       OR lower(p.codigo) LIKE '%super_admin%'
     );

  -- Concede o catalogo de permissoes operacionais ativas, excluindo empresas globais/Master.
  INSERT INTO public.erp_role_permissions(role_id,permission_id)
  SELECT v_role_id,p.id
    FROM public.erp_permissions p
   WHERE p.ativo=true
     AND p.codigo NOT LIKE 'companies.%'
     AND p.codigo NOT LIKE 'empresas.%'
     AND lower(coalesce(p.modulo,'')) NOT IN ('companies','empresas','master','admin_master')
     AND lower(p.codigo) NOT LIKE '%master%'
     AND lower(p.codigo) NOT LIKE '%super_admin%'
  ON CONFLICT DO NOTHING;

  SELECT count(*) INTO v_total
    FROM public.erp_usuarios u
   WHERE u.empresa_id=v_empresa_id AND u.ativo=true
     AND u.deleted_at IS NULL
     AND coalesce(u.is_master,false)=false
     AND coalesce(u.nivel_admin,0)<100;

  IF v_total<>12 THEN
    RAISE EXCEPTION 'Esperados 12 usuarios operacionais ativos da Plastibor; encontrados: %.',v_total;
  END IF;

  -- Somente usuarios sem role_id recebem o papel. Outros papeis nao sao sobrescritos.
  UPDATE public.erp_usuarios u
     SET role_id=v_role_id,nivel_admin=9,perfil='admin',updated_at=now()
   WHERE u.empresa_id=v_empresa_id AND u.ativo=true
     AND u.deleted_at IS NULL
     AND coalesce(u.is_master,false)=false
     AND coalesce(u.nivel_admin,0)<100
     AND u.role_id IS NULL;

  SELECT count(*) INTO v_atribuidos
    FROM public.erp_usuarios u
   WHERE u.empresa_id=v_empresa_id AND u.ativo=true
     AND u.deleted_at IS NULL
     AND coalesce(u.is_master,false)=false
     AND coalesce(u.nivel_admin,0)<100
     AND u.role_id=v_role_id AND u.nivel_admin=9 AND u.perfil='admin';

  IF v_atribuidos<>12 THEN
    RAISE EXCEPTION 'Validacao RBAC: % de 12 usuarios estao no papel N9. Nenhum role_id preexistente foi sobrescrito.',v_atribuidos;
  END IF;

  SELECT count(*) INTO v_proibidas
    FROM public.erp_role_permissions rp
    JOIN public.erp_permissions p ON p.id=rp.permission_id
   WHERE rp.role_id=v_role_id
     AND (
       p.codigo LIKE 'companies.%' OR p.codigo LIKE 'empresas.%'
       OR lower(coalesce(p.modulo,'')) IN ('companies','empresas','master','admin_master')
       OR lower(p.codigo) LIKE '%master%'
       OR lower(p.codigo) LIKE '%super_admin%'
     );

  IF v_proibidas<>0 THEN
    RAISE EXCEPTION 'O papel operacional Plastibor contem permissoes globais/Master.';
  END IF;
END;
$$;

-- 5. A conta Master nao e atualizada por este script e deve continuar isolada.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.erp_usuarios
     WHERE is_master=true AND nivel_admin=100 AND empresa_id IS NULL
  ) THEN
    RAISE EXCEPTION 'Conta Master nao encontrada intacta; transacao cancelada.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.erp_usuarios
     WHERE empresa_id='b1eebc99-9c0b-4ef8-bb6d-6bb9bd380b22'
       AND (is_master=true OR nivel_admin>=100)
  ) THEN
    RAISE EXCEPTION 'Usuario Master/nivel 100 vinculado a Plastibor; transacao cancelada.';
  END IF;
END;
$$;

COMMIT;

-- CONFERENCIA FINAL: empresa, plano, modulos, usuarios e conta Master.
SELECT 'EMPRESA' AS item,e.id::text AS identificador,e.codigo,
       e.nome_fantasia AS nome,
       e.razao_social||' | CNPJ '||e.cnpj||' | Plano '||e.plano||
       ' | Status '||e.plano_status AS resultado
  FROM public.erp_empresas e
 WHERE e.id='b1eebc99-9c0b-4ef8-bb6d-6bb9bd380b22'
UNION ALL
SELECT 'PLANO DIAMANTE',p.id::text,p.codigo,p.nome,
       'Ativo='||p.ativo::text||' | Mensalidade='||p.preco_mensal::text
  FROM public.erp_planos_catalogo p WHERE p.codigo='diamante'
UNION ALL
SELECT 'MODULOS DIAMANTE',count(*)::text,'diamante','Modulos operacionais',
       'Total='||count(*)::text||' | Liberados='||count(*) FILTER(WHERE acesso)::text
  FROM public.erp_plano_modulos WHERE plano_codigo='diamante'
UNION ALL
SELECT 'USUARIOS PLASTIBOR',count(*)::text,'PLASTIBOR_OPERACIONAL_N9',
       'Administrador operacional Plastibor',
       'Ativos='||count(*)::text||' | Nivel 9='||
       count(*) FILTER(WHERE nivel_admin=9)::text||' | Papel atribuido='||
       count(*) FILTER(WHERE role_id=(
         SELECT id FROM public.erp_roles
          WHERE company_id='b1eebc99-9c0b-4ef8-bb6d-6bb9bd380b22'
            AND codigo='PLASTIBOR_OPERACIONAL_N9' LIMIT 1
       ))::text
  FROM public.erp_usuarios
 WHERE empresa_id='b1eebc99-9c0b-4ef8-bb6d-6bb9bd380b22'
   AND ativo=true AND deleted_at IS NULL
   AND coalesce(is_master,false)=false AND coalesce(nivel_admin,0)<100
UNION ALL
SELECT 'CONTA MASTER',u.id::text,'MASTER',u.perfil,
       'nivel_admin='||u.nivel_admin::text||' | empresa_id='||
       coalesce(u.empresa_id::text,'NULL')||' | is_master='||u.is_master::text
  FROM public.erp_usuarios u
 WHERE u.is_master=true AND u.nivel_admin=100 AND u.empresa_id IS NULL;
