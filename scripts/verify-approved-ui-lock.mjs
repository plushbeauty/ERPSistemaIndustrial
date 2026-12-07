import { existsSync, readFileSync } from 'node:fs'

/**
 * Phase-one reset contract, authorized by the user on 2026-10-28.
 * Retires legacy page-hash locks for modules being rebuilt from zero.
 * Locks the shared workspace, authentication, start-menu navigation, PCP,
 * Paquímetro and Fiscal contracts without weakening security/build checks.
 * Atualização autorizada pelo proprietário em 2026-12-06: a Home restaurada usa
 * login modal central e o shell autenticado mantém a barra inferior estilo Windows 11.
 * O destaque laranja do menu continua proibido.
 */
const read = (path) => readFileSync(path, 'utf8')
const app = read('src/AppEntryV2.tsx')
const bootstrap = read('src/AppBootstrap.tsx')
const home = read('src/PublicIndustrialHomeRedesign.tsx')
const auth = read('src/IndustrialLoginDirect.tsx')
const demo = read('src/pages/CadastroProdutoDemo.tsx')
const uiAudit = read('scripts/audit-erp-ui-standardization.mjs')
const fiscalPage = read('src/pages/FiscalIbsCbsScreen.tsx')
const fiscalSidebar = read('src/components/fiscal/FiscalSidebar.tsx')
const estorno = read('src/features/controladoria/AssistenteRetificacao.tsx')
const estornoPage = read('src/pages/Financeiro/Financeiro_Retificacao_Auditavel.tsx')
const manifest = JSON.parse(read('scripts/telas-oficiais-manifest.json'))
const page = read('src/pages/PagePrincipal.tsx')
const shell = read('src/components/layout/ERPHorizontalShell.tsx')
const sgqTablet = read('src/components/TabletModulos/Qualidade/qualityTabletModules.ts')
const comprasTablet = read('src/components/TabletModulos/Compras/comprasTabletModules.ts')
const fichasProcessoPage = read('src/pages/FichasProcesso.tsx')
const planGate = read('src/components/quality/QualityPlanGate.tsx')

const requiredFiles = [
  'src/IndustrialLoginDirect.tsx',
  'src/pages/CadastroProdutoDemo.tsx',
  'src/styles/industrial-login-modal.css',
  'src/styles/cadastro-produto-demo.css',
  'src/PublicIndustrialHome.tsx',
  'src/AppIndustrialV7.tsx',
  'src/pages/PagePrincipal.tsx',
  'src/pages/SetupADMInicial.tsx',
  'src/pages/Master.tsx',
  'src/pages/PCPWorkspace.tsx',
  'src/pages/QualidadePaquimetroDigital.tsx',
  'src/pages/Fiscal.tsx',
  'src/pages/ComprasWorkspace.tsx',
  'src/pages/RHIndustrial.tsx',
  'src/pages/SolicitacaoCompra.tsx',
  'src/pages/ComprasRequisicoes.tsx',
  'src/pages/QualidadeRPNC.tsx',
  'src/pages/FichasProcesso.tsx',
  'src/styles/erp-global-consistency-20261030.css',
  'src/pages/AdministracaoConfiguracoesGlobais.tsx',
  'src/styles/compras-workspace.css',
  'src/components/layout/ERPHorizontalShell.tsx',
  'src/styles/synqra-workspace-standard.css',
]
const checks = [
  ['PagePrincipal is a shared Outlet workspace, without a second shell', page.includes('Outlet') && !page.includes('ERPHorizontalShell')],
  ['Exactly one global shell wraps the routes', (app.match(/<ERPHorizontalShell>/g) ?? []).length === 1 && app.includes('<Routes>')],
  ['Login opens as a central modal on the restored Home while Supabase Auth and the session gate remain intact', existsSync('src/IndustrialLoginDirect.tsx') && home.includes('IndustrialLoginDirect') && home.includes('login-modal-dialog') && home.includes('loginOpen') && home.includes('loginReturnTo') && home.includes('loginMasterMode') && home.includes('aria-modal="true"') && bootstrap.includes("path === '/login'") && bootstrap.includes('<PublicIndustrialHomeRedesign />') && bootstrap.includes("'/login'") && bootstrap.includes('supabase.auth.getSession()') && bootstrap.includes('function AccessGate') && auth.includes('supabase.auth.signInWithPassword')],
  ['Tela de Teste remains public, explicitly non-persistent and registered in the approval manifest', bootstrap.includes("'/tela-teste-cadastro-produto'") && app.includes("path === '/tela-teste-cadastro-produto'") && demo.includes('@STATUS_APROVACAO') && demo.includes('NÃO PERSISTE DADOS') && !demo.includes('Plastibor') && !demo.includes('supabase')],
  ['Fiscal IBS/CBS route is permission-gated, linked from Fiscal and registered as pending validation', app.includes('fiscal/ibs-cbs') && app.includes('ModulePermissionGate permissionCode="finance.read"') && fiscalSidebar.includes('IBS/CBS · NT 2026.005') && fiscalPage.includes('erp_current_empresa_id') && manifest.telas.some(item => item.path === 'src/pages/FiscalIbsCbsScreen.tsx' && String(item.statusAprovacao).includes('NÃO HOMOLOGADA')) && existsSync('supabase/migrations/20261204175210_fiscal_ibs_cbs_nt_2026_005_20261204.sql')],
  ['Company update RLS requires companies.update and preserves Master bypass', existsSync('supabase/migrations/20261205005418_erp_empresas_update_requires_companies_update.sql') && read('supabase/migrations/20261205005418_erp_empresas_update_requires_companies_update.sql').toUpperCase().includes('AS RESTRICTIVE') && read('supabase/migrations/20261205005418_erp_empresas_update_requires_companies_update.sql').toUpperCase().includes("ERP_HAS_PERMISSION('COMPANIES.UPDATE')") && read('supabase/migrations/20261205005418_erp_empresas_update_requires_companies_update.sql').toUpperCase().includes('ERP_IS_MASTER()')],
  ['Financial reversal route is protected and legacy aliases converge to one canonical page', app.includes('financeiro/retificacao-auditavel') && app.includes('ModulePermissionGate permissionCode="finance.update"') && app.includes('/pageprincipal/financeiro/retificacao-auditavel') && estornoPage.includes('AssistenteRetificacao')],
  ['Financial reversal calls the validated eight-argument RPC and refuses unsupported sources', estorno.includes('p_documento_id: found.id') && estorno.includes('p_source_table: found.sourceTable') && estorno.includes('p_tipo_documento: found.type') && estorno.includes('p_acao_titulo: linkedAction') && estorno.includes('p_comprovante_path: null') && estorno.includes("p_code: 'finance.update'") && !estorno.includes("type DocType = 'TITULO' | 'BAIXA'") && !estorno.includes("type DocType = 'TITULO' | 'NOTA_DEBITO' | 'NFE'") && !estorno.includes('setProof')],
  ['Tenant isolation and Master identity contract remain present', bootstrap.includes("from('erp_usuarios')") && bootstrap.includes("from('erp_empresas')") && bootstrap.includes('empresa_id') && bootstrap.includes('nivel_admin') && bootstrap.includes('is_master')],
  ['PCP, Paquímetro, Fiscal, Compras and Configurações are nested under PagePrincipal', app.includes('path="pcp"') && app.includes('path="paquimetro"') && app.includes('path="fiscal"') && app.includes('path="compras"') && app.includes('path="administracao-configuracoes"')],
  ['RH, Compras, RPNC and Fichas de Processo remain registered after login', app.includes('path="rh"') && app.includes('path="qualidade/rpnc"') && app.includes('path="compras/solicitacao"') && app.includes('path="compras/requisicoes"') && app.includes('path="pcp/fichas-processo"')],
  // Ordem do proprietario (#108): a Qualidade saiu do dropdown do Iniciar e passou a abrir o painel
  // flutuante do SGQ, entao o RPNC e conferido no catalogo do tablet, nao mais no shell.
  ['Start menu and sector tablets expose RH, PCP Fichas (Acabamento and Montagem), RPNC and Compras entries', shell.includes("label: 'RH / Departamento Pessoal'") && shell.includes("tabletKey: 'rh'") && shell.includes("tabletKey: 'pcp'") && shell.includes("route: '/pageprincipal/pcp/fichas-processo'") && fichasProcessoPage.includes('ACABAMENTO') && fichasProcessoPage.includes('MONTAGEM_EMBALAGEM') && shell.includes("label: 'Sistema SGQ'") && sgqTablet.includes("route: '/pageprincipal/qualidade/rpnc'") && shell.includes("tabletKey: 'compras'") && comprasTablet.includes("route: '/pageprincipal/compras/solicitacao'")],
  ['Relatório visual gerado fora da documentação ativa', uiAudit.includes("path.join(root, 'tmp')") && !uiAudit.includes('docs/erp-standardization/generated')],
  ['CSS legado da Home removido sem asset ausente', !bootstrap.includes('industrial-public-restoration.css') && !existsSync('src/styles/industrial-public-restoration.css')],
  ['Barra inferior Windows 11 ativa no shell autenticado', shell.includes('erp-windows-taskbar') && shell.includes('erp-windows-taskbar-brand') && shell.includes('SYSNQRA ERP &amp; SGQ INDUSTRIAL') && shell.includes('erp-windows-taskbar-status')],
  ['Destaque laranja identifica módulos atualizados', shell.includes('updated?: boolean') && shell.includes('is-updated-orange') && shell.includes('updated: true')],
  ['Legacy URLs redirect into the shared workspace', app.includes('Navigate to="/pageprincipal"') && app.includes('Navigate to="/pageprincipal/pcp"') && app.includes('Navigate to="/pageprincipal/paquimetro"') && app.includes('Navigate to="/pageprincipal/fiscal"') && app.includes('Navigate to="/pageprincipal/compras"') && app.includes('Navigate to="/pageprincipal/administracao-configuracoes"')],
  ['Start menu preserves Principal, PCP, Qualidade, Fiscal, Compras and Configurações', shell.includes("label: 'Principal'") && shell.includes("label: 'Engenharia e PCP'") && shell.includes("label: 'Sistema SGQ'") && shell.includes("label: 'Fiscal'") && shell.includes("label: 'Compras'") && shell.includes("label: 'Configurações'")],
  ['Plan access checks normalize nested PagePrincipal routes', planGate.includes("path.startsWith('/pageprincipal/')") && planGate.includes("path === '/paquimetro'")],
  ['Shared compact form, grid, table and action styles are loaded', app.includes("synqra-workspace-standard.css") && existsSync('src/styles/synqra-workspace-standard.css')],
]
const missing = requiredFiles.filter(path => !existsSync(path))
for (const path of missing) console.error(`FAIL — required phase-one file missing: ${path}`)
for (const [label, ok] of checks) console.log(`${ok ? 'PASS' : 'FAIL'} — ${label}`)
if (missing.length || checks.some(([, ok]) => !ok)) process.exit(1)
console.log('APPROVED UI LOCK PASS — Compras and Configurações remain registered; shared workspace and security contracts are frozen.')
