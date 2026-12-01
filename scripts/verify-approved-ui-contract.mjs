import { readFileSync } from 'node:fs'
import { existsSync } from 'node:fs'

const app = readFileSync('src/AppEntryV2.tsx', 'utf8')
const bootstrap = readFileSync('src/AppBootstrap.tsx', 'utf8')
const shell = readFileSync('src/components/layout/ERPHorizontalShell.tsx', 'utf8')

const REQUIRED_UPDATED_ROUTES = [
  '/pageprincipal/cadastros/produtos',
  '/pageprincipal/estoque/validade',
  '/pageprincipal/vendas/novo-pedido',
  '/pageprincipal/vendas/carteira',
  '/pageprincipal/pcp/pedidos-pendentes',
  '/pageprincipal/financeiro',
  '/pageprincipal/financeiro/fluxo-caixa',
  '/pageprincipal/financeiro/centros-custos',
  '/pageprincipal/qualidade/moagem-reaproveitamento',
  '/pageprincipal/qualidade/mtr-coleta-borracha',
  '/pageprincipal/qualidade/auditorias',
  '/pageprincipal/qualidade/graficos-refugo',
  '/pageprincipal/compras/rfq',
  '/pageprincipal/estoque/mapa-enderecos',
  '/pageprincipal/estoque/movimentacao-inventario',
  '/pageprincipal/estoque/recebimento-lotes',
  '/pageprincipal/recebimento-materiais',
  '/pageprincipal/chao-de-fabrica/consumo-materia-prima',
]
const updatedRouteBlock = shell.match(/const ROTAS_ATUALIZADAS = new Set\(\[([\s\S]*?)\]\)/)?.[1] ?? ''
const updatedRouteCount = (updatedRouteBlock.match(/\/pageprincipal\//g) ?? []).length
const updatedRoutesComplete = updatedRouteCount === REQUIRED_UPDATED_ROUTES.length
  && REQUIRED_UPDATED_ROUTES.every(route => updatedRouteBlock.includes(`'${route}'`))
const checks = [
  ['Tela pública do logo preservada', existsSync('src/PublicIndustrialHome.tsx') && bootstrap.includes("import('./PublicIndustrialHome')")],
  ['Dashboard industrial aprovado preservado', readFileSync('src/AppIndustrialV7.tsx', 'utf8').includes('IndustrialCommandDashboard')],
  ['Fiscal aprovada preservada', existsSync('src/pages/Fiscal.tsx') && app.includes('path="/fiscal"')],
  ['Barra Windows 11 extinta e topbar do menu preservada', !shell.includes('BarraWindows11') && !existsSync('src/components/layout/BarraWindows11.tsx') && shell.includes('erp-windows-topbar')],
  ['Selo laranja aplicado exatamente às 18 rotas novas/revisadas', updatedRoutesComplete && shell.includes('aria-label="Tela atualizada"') && !shell.includes('isUpdated') && !shell.includes('is-updated-orange')],
  ['Rotas antigas abrem a Page Principal padrão', app.includes('path="*"') && app.includes('Navigate to="/pageprincipal"') && app.includes('path="/fiscal"') && app.includes('path="/pcp"') && app.includes('path="/paquimetro"')],
  ['Login nativo Supabase preservado', existsSync('src/IndustrialLoginDirect.tsx') && bootstrap.includes('IndustrialLoginDirect')],
  ['Autenticação e isolamento por empresa preservados', bootstrap.includes('supabase.auth.getSession()') && bootstrap.includes(".from('erp_usuarios')") && bootstrap.includes(".from('erp_empresas')")],
]
const failed = checks.filter(([, ok]) => !ok)
for (const [label, ok] of checks) console.log(`${ok ? 'PASS' : 'FAIL'} — ${label}`)
if (failed.length) process.exit(1)
console.log('Approved UI reset contract passed: login, tenant isolation, shared workspace and phase-one modules.')
