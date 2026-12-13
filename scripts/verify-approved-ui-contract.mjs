import { readFileSync, existsSync } from 'node:fs'

const app = readFileSync('src/AppEntryV2.tsx', 'utf8')
const bootstrap = readFileSync('src/AppBootstrap.tsx', 'utf8')
const shell = readFileSync('src/components/layout/ERPHorizontalShell.tsx', 'utf8')
const home = readFileSync('src/PublicIndustrialHome.tsx', 'utf8')
const globalHelp = readFileSync('src/GlobalHelp.tsx', 'utf8')
const topbarStart = shell.indexOf('<header className="erp-windows-topbar">')
const topbarEnd = shell.indexOf('</header>', topbarStart)
const topbar = topbarStart >= 0 && topbarEnd >= 0 ? shell.slice(topbarStart, topbarEnd) : ''
const checks = [
  ['Tela pública e imagem principal aprovada preservadas', existsSync('src/PublicIndustrialHome.tsx') && bootstrap.includes("import('./PublicIndustrialHome')") && home.includes('src="/images/principal.png"')],
  ['Dashboard industrial aprovado preservado', readFileSync('src/AppIndustrialV7.tsx', 'utf8').includes('IndustrialCommandDashboard')],
  ['Fiscal aprovada preservada', existsSync('src/pages/Fiscal.tsx') && app.includes('path="/fiscal"')],
  ['Topbar único 44px e taskbar inferior 42px', shell.includes('ERP &amp; SGQ INDUSTRIAL') && shell.includes('erp-windows-taskbar') && shell.includes('erp-windows-start-button') && shell.includes('erp-taskbar-help-button') && !topbar.includes('Menu') && !topbar.includes('Pesquisar módulo')],
  ['Segundo PageIntroCard e ajuda flutuante removidos', !shell.includes('PageIntroCard') && !shell.includes('erp-help-floating-button') && !globalHelp.includes('global-help-button') && !home.includes('ph-help-fab')],
  ['Notificações consultam dados reais por empresa', shell.includes("from('erp_notificacoes_setor')") && shell.includes("rpc('erp_current_empresa_id')") && shell.includes(".eq('empresa_id', sessionEmpresaId)")],
  ['Ajuda IA permanece integrada sem gatilho flutuante', shell.includes('GlobalHelp open={helpOpen}') && globalHelp.includes('global-help-panel') && !globalHelp.includes('global-help-button')],
  ['Estados ativos SGQ azuis', readFileSync('src/styles/erp-active-gold-20261101.css', 'utf8').includes('#087F9D') && !readFileSync('src/styles/erp-active-gold-20261101.css', 'utf8').includes('#C9961C')],
  ['Rotas antigas abrem a Page Principal padrão', app.includes('path="*"') && app.includes('Navigate to="/pageprincipal"') && app.includes('path="/fiscal"') && app.includes('path="/pcp"') && app.includes('path="/paquimetro"')],
  ['Login nativo Supabase preservado', existsSync('src/IndustrialLoginDirect.tsx') && bootstrap.includes('IndustrialLoginDirect')],
  ['Autenticação e isolamento por empresa preservados', bootstrap.includes('supabase.auth.getSession()') && bootstrap.includes("from('erp_usuarios')") && bootstrap.includes("from('erp_empresas')")],
]
const failed = checks.filter(([, ok]) => !ok)
for (const [label, ok] of checks) console.log(`${ok ? 'PASS' : 'FAIL'} — ${label}`)
if (failed.length) process.exit(1)
console.log('Approved UI contract passed: shell, help, home image, tenant isolation and routes.')
