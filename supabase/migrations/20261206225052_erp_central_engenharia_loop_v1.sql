-- SYSNQRA ERP INDUSTRIAL — CICLO MESTRE DE ENGENHARIA 2026-12-06
-- @AUTOR: FernandoSch
-- @DATA_REVISAO_APROVACAO: 2026-12-06
-- @REVISAO: REV-CENTRAL-ENGENHARIA-LOOP-20261206-01
-- @FINALIDADE: Acrescentar tarefas verificáveis da auditoria global e das solicitações
-- anteriores à Central de Evolução já existente, sem sobrescrever histórico.
-- @STATUS_APROVACAO: EM_VALIDACAO — migration versionada; aplicação remota ainda não confirmada.
--
-- A página existente src/pages/CentralEvolucao.tsx já possui filtros, histórico e RPC
-- transacional de mudança de situação. Esta migration somente acrescenta tarefas novas.
-- Cada tarefa permanece pendente até haver evidência objetiva. Não marcar como concluída
-- apenas por existir código ou documentação.
--
-- Escopo de produto: empresa_id NULL; RLS existente limita leitura/edição ao Master.
-- Idempotência: índice único da migration 20261106150000 + NOT EXISTS por código.

insert into public.erp_central_evolucao_item
  (empresa_id, codigo, titulo, descricao, setor, modulo, tipo, prioridade, situacao,
   responsavel, origem, arquivo, rota, dependencia, evidencia, ordem)
select s.empresa_id, s.codigo, s.titulo, s.descricao, s.setor, s.modulo, s.tipo, s.prioridade, s.situacao,
       s.responsavel, s.origem, s.arquivo, s.rota, s.dependencia, s.evidencia, s.ordem
  from (values
    (null::uuid,'LOOP-001','Auditoria integral da PR #361 e reconciliação com a main',
     'Comparar base, commits, arquivos adicionados/modificados/removidos, workflows e mudanças ainda não integradas. Separar regressões reais de remoções intencionais.',
     'auditoria','GitHub','auditoria','critica','em_andamento',
     'Engenharia SYSNQRA','PR #361 — chore/auditoria-global-loop-20261204',
     'docs/REGISTRO-MESTRE-ENGENHARIA-SYSNQRA.md','/pageprincipal/administracao/central-evolucao',
     'Comparação completa do diff e workflows do SHA exato',
     'PR #361 está aberta e não integrada; 263 arquivos alterados no snapshot auditado. Revisão por arquivo ainda precisa ser concluída.',10),

    (null::uuid,'LOOP-002','Validar limpeza dos arquivos removidos sem perda de dependências',
     'Revisar os 144 arquivos removidos na PR #361, imports estáticos/dinâmicos, rotas, scripts, documentação histórica e consumidores. Restaurar apenas o que for necessário e seguro.',
     'auditoria','Repositório','defeito','critica','pendente',
     'Engenharia SYSNQRA','Auditoria sênior PR #361',
     'scripts/verify-lazy-imports.mjs','',
     'Grafo de imports, rotas, pesquisa de referências e comparação com commits anteriores',
     'PR #361 removeu 144 arquivos no snapshot auditado; remoção não será considerada correta sem prova de ausência de consumidores e preservação do conhecimento.',20),

    (null::uuid,'LOOP-003','Homologar Home principal com card azul e arte aprovada',
     'Conferir arte principal aprovada sem carrossel, card superior azul, dimensões, responsividade e ausência de regressão visual.',
     'interface','Home','defeito','critica','pendente',
     'Engenharia SYSNQRA','Solicitações anteriores do proprietário — Home aprovada',
     'src/PublicIndustrialHome.tsx','/',
     'Preview atual e referência visual aprovada',
     'Código da Home foi alterado na PR #361; a validação visual autenticada/pública no Preview atual não está comprovada.',30),

    (null::uuid,'LOOP-004','Validar hotspots e janelas flutuantes dos módulos na Home',
     'Testar cada área clicável da arte, abertura do detalhe correto, fechamento, teclado, foco, responsividade e ausência de sobreposição.',
     'interface','Home','defeito','critica','pendente',
     'Engenharia SYSNQRA','Solicitações anteriores do proprietário — setores clicáveis',
     'src/PublicIndustrialHome.tsx','/',
     'LOOP-003 e Preview acessível',
     'CSS de hotspots foi incluído; todos os setores ainda precisam de teste funcional individual.',40),

    (null::uuid,'LOOP-005','Validar login em modal central com Supabase Auth e returnTo',
     'Verificar abertura pelo botão da Home, acesso direto /login, sessão existente, login inválido, recuperação, modo Master, returnTo, logout e proteção das rotas.',
     'seguranca','Autenticação','auditoria','critica','pendente',
     'Engenharia SYSNQRA','Solicitações anteriores do proprietário — login flutuante',
     'src/AppEntryV2.tsx','/login',
     'Preview atual com sessão de teste autorizada',
     'Modal e fluxo de login foram alterados em commits anteriores; validação visual e de sessão no Preview do HEAD ainda precisa de evidência.',50),

    (null::uuid,'LOOP-006','Validar barra inferior estilo Windows 11 após autenticação',
     'Conferir título/nome, Ajuda, notificações, data e usuário em uma única barra inferior; verificar que não some em nenhuma rota ou resolução.',
     'interface','Shell global','defeito','alta','pendente',
     'Engenharia SYSNQRA','Solicitações anteriores do proprietário — barra inferior Windows 11',
     'src/components/layout/ERPHorizontalShell.tsx','/pageprincipal',
     'Preview autenticado desktop e tablet',
     'O shell existe e é compartilhado por módulos; não há evidência visual atual suficiente para dar visto.',60),

    (null::uuid,'LOOP-007','Auditar rotas, menus, lazy imports e páginas órfãs',
     'Cruzar cada entrada de menu com rota, componente, guard, import dinâmico e navegação direta. Corrigir destinos quebrados sem remover funcionalidades distintas.',
     'roteamento','Global','auditoria','critica','pendente',
     'Engenharia SYSNQRA','AGENTS.md e instruções Copilot',
     'src/AppEntryV2.tsx','/pageprincipal',
     'verify-routes, verify-lazy-imports e matriz menu-rota-página',
     'A PR #361 alterou roteamento e wrappers de módulos; verificação integral ainda pendente.',70),

    (null::uuid,'LOOP-008','Validar RBAC, Master e isolamento multiempresa',
     'Testar sessão válida/expirada, perfis autorizados/negados, Master canônico, empresa_id, RLS, RPCs e bloqueio fail-closed em cada módulo alterado.',
     'seguranca','Supabase Auth e RBAC','auditoria','critica','pendente',
     'Engenharia SYSNQRA','AGENTS.md e Registro Mestre',
     'src/components/security/ModulePermissionGate.tsx','/pageprincipal',
     'Supabase de teste, usuários de perfis distintos e evidências RLS',
     'ModulePermissionGate e permissões foram adicionados/alterados; teste real de isolamento e sessão ainda não está comprovado.',80),

    (null::uuid,'LOOP-009','Validar PCP, MRP, OP, capacidade, Gantt e sequenciamento',
     'Testar leitura/gravação real, concorrência, cálculo, permissões, tenant e preservação dos fluxos existentes; conferir wrappers e consolidação de páginas.',
     'producao','PCP e MRP','auditoria','critica','pendente',
     'Engenharia SYSNQRA','Solicitações anteriores do proprietário — PCP industrial',
     'src/pages/pcp','/pageprincipal/pcp',
     'Contratos SQL/RPC reais e dados de teste autorizados',
     'PR #361 alterou páginas PCP/MRP/OP; equivalência funcional e concorrência ainda precisam ser provadas.',90),

    (null::uuid,'LOOP-010','Validar MES, terminal de máquina e ações do operador',
     'Testar apontamento de boas, refugo e parada; confirmar login/troca de operador por crachá e demais ações existentes; verificar máquina, OP, turno, auditoria e idempotência.',
     'producao','MES e Terminal de Máquina','defeito','critica','pendente',
     'Engenharia SYSNQRA','Solicitações anteriores do proprietário — MES e terminal touch',
     'src/pages/producao/terminal-maquina/TerminalMaquina.tsx','/pageprincipal/chao-de-fabrica',
     'Comparação da implementação anterior, RPCs e view reais',
     'O tipo de ação do terminal foi reduzido na revisão analisada; possível perda de ações de crachá precisa ser confirmada contra o contrato anterior.',100),

    (null::uuid,'LOOP-011','Validar Estoque, Almoxarifado e integridade de saldo',
     'Testar entradas, saídas, transferência, inventário, scanner, endereço, lote, rastreabilidade, bloqueio de saldo negativo e concorrência.',
     'estoque','Estoque e Almoxarifado','auditoria','alta','pendente',
     'Engenharia SYSNQRA','Solicitações anteriores do proprietário — estoque compacto',
     'src/pages/EstoqueAlmoxarifadoCompact.tsx','/pageprincipal/estoque',
     'Supabase real, RPCs e políticas RLS',
     'Página de estoque alterada na PR #361; teste operacional ponta a ponta ainda não está registrado.',110),

    (null::uuid,'LOOP-012','Validar Financeiro e equivalência das páginas consolidadas',
     'Comparar contas a pagar/receber, fluxo de caixa, conciliação, retificação e estornos antes/depois dos wrappers; preservar permissões, histórico e trilha de auditoria.',
     'financeiro','Financeiro','auditoria','critica','pendente',
     'Engenharia SYSNQRA','PR #361 — consolidação de páginas financeiras',
     'src/modules/financeiro','/pageprincipal/financeiro',
     'Comparação de contratos, rotas, RPCs e cenários financeiros',
     'Páginas antigas foram redirecionadas/consolidadas; equivalência funcional precisa de testes antes de marcar como concluída.',120),

    (null::uuid,'LOOP-013','Validar Fiscal IBS/CBS e contratos fiscais',
     'Conferir rota protegida, permissão finance.read, migration IBS/CBS, leitura/gravação, cálculos e compatibilidade das rotinas fiscais já existentes.',
     'fiscal','Fiscal IBS/CBS','auditoria','critica','pendente',
     'Engenharia SYSNQRA','PR #361 e migration NT 2026.005',
     'src/pages/FiscalIbsCbsScreen.tsx','/pageprincipal/fiscal/ibs-cbs',
     'Supabase remoto no projeto correto e evidência de migration aplicada',
     'Página e migration constam no branch; execução fiscal autenticada e homologação não podem ser inferidas da presença dos arquivos.',130),

    (null::uuid,'LOOP-014','Validar tablets por setor e permissões dos catálogos',
     'Conferir PCP, Qualidade/SGQ e demais tablets; ícones, rotas, alvos touch, permissões, orientação e ausência de atalhos removidos.',
     'tablets','Tablets industriais','auditoria','alta','pendente',
     'Engenharia SYSNQRA','Solicitações anteriores do proprietário — tablets por módulo',
     'src/components/layout/ModuleTabletMenuModal.tsx','/pageprincipal',
     'verify:tablet-modules-contract e teste touch no Preview',
     'Catálogos e ModulePermissionGate foram alterados; compatibilidade por setor ainda requer teste real.',140),

    (null::uuid,'LOOP-015','Recompor matriz de testes automatizados e cenários E2E',
     'Criar ou restaurar cobertura objetiva para login, Home, rotas, RBAC/tenant, PCP/MES, Estoque, Financeiro, Fiscal e tablets. Não remover testes para liberar build.',
     'qualidade','Testes automatizados','melhoria','critica','pendente',
     'Engenharia SYSNQRA','Remoção da TEST_MATRIX.md na PR #361 e revisão sênior',
     'docs/engineering/TEST_MATRIX.md','',
     'Inventário dos testes existentes e ambiente de testes sem dados de produção',
     'A matriz anterior foi removida na PR #361 e não foi identificada suíte E2E substituta equivalente no snapshot revisado.',150),

    (null::uuid,'LOOP-016','Executar gates completos no SHA final da branch',
     'Executar npm ci, type-check, lint, verify:release, build, verify:build, verify-routes, verify-lazy-imports e official-screen locks; corrigir falhas e repetir.',
     'ci','GitHub Actions e build','auditoria','critica','pendente',
     'Engenharia SYSNQRA','AGENTS.md, package.json e Registro Mestre',
     'package.json','',
     'Checkout limpo Node 24, lockfile e logs integrais',
     'Os scripts de release existem; nenhum resultado de execução local deste novo ciclo foi obtido pelo conector GitHub.',160),

    (null::uuid,'LOOP-017','Validar Preview Vercel e fluxos reais autenticados',
     'Abrir Preview do SHA final, confirmar deployment READY, navegar pelas rotas afetadas, testar sessão e operações reais permitidas. Não confundir READY com homologação.',
     'deploy','Vercel Preview','auditoria','critica','pendente',
     'Engenharia SYSNQRA','AGENTS.md e Registro Mestre',
     'vercel.json','',
     'Preview acessível e sessão autenticada autorizada',
     'O histórico registra limite diário de deploy Vercel em 2026-12-04; o estado atual precisa ser consultado no deployment do SHA final.',170),

    (null::uuid,'LOOP-018','Revisar documentos de auditoria removidos e preservar conhecimento útil',
     'Comparar documentos apagados com o Registro Mestre novo; recuperar histórico, evidências e critérios que não tenham sido migrados, sem reintroduzir documentação obsoleta.',
     'documentacao','Engenharia','auditoria','alta','pendente',
     'Engenharia SYSNQRA','PR #361 — remoção de documentos de auditoria',
     'docs/REGISTRO-MESTRE-ENGENHARIA-SYSNQRA.md','',
     'Diff de documentação removida e histórico Git',
     'TEST_MATRIX.md, relatórios e ordens antigas foram removidos; a cobertura histórica equivalente precisa ser conferida.',180),

    (null::uuid,'LOOP-019','Auditar arquivos candidatos a exclusão com prova de não uso',
     'Identificar arquivos realmente sem uso por imports, referências, rotas, assets, scripts e contratos. Excluir somente itens comprovadamente órfãos e fora de locks oficiais.',
     'manutencao','Higiene do repositório','melhoria','alta','pendente',
     'Engenharia SYSNQRA','Solicitação do proprietário — remover arquivos inúteis',
     'scripts/verify-official-screens-lock.mjs','',
     'Grafo de dependências e manifesto oficial',
     'Nenhum arquivo será removido por nome antigo, aparência de duplicidade ou tamanho sem análise de dependência e proteção.',190),

    (null::uuid,'LOOP-020','Conferir todas as melhorias registradas nas conversas anteriores',
     'Cruzar cada solicitação persistente do proprietário com código, rota, menu, banco, permissão, asset e teste. Registrar ausente, parcial, aplicado ou homologado com evidência.',
     'auditoria','Requisitos do proprietário','auditoria','critica','pendente',
     'Engenharia SYSNQRA','Histórico de solicitações e Registro Mestre',
     'docs/REGISTRO-MESTRE-ENGENHARIA-SYSNQRA.md','/pageprincipal/administracao/central-evolucao',
     'Matriz requisito → arquivo → rota → contrato → teste → evidência',
     'A presença de código isolado não comprova aplicação ponta a ponta; cada item deve ser conferido no fluxo real.',200)
  ) as s(empresa_id, codigo, titulo, descricao, setor, modulo, tipo, prioridade, situacao,
         responsavel, origem, arquivo, rota, dependencia, evidencia, ordem)
 where not exists (
   select 1 from public.erp_central_evolucao_item e
    where e.empresa_id is null and e.codigo = s.codigo
 );
