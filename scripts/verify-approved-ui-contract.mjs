import { readFileSync } from 'node:fs'
import { existsSync } from 'node:fs'

const app = readFileSync('src/AppEntryV2.tsx', 'utf8')
const bootstrap = readFileSync('src/AppBootstrap.tsx', 'utf8')
const home = readFileSync('src/PublicIndustrialHomeRedesign.tsx', 'utf8')
const publicShell = readFileSync('src/components/layout/PublicSiteShell.tsx', 'utf8')
const shell = readFileSync('src/components/layout/ERPHorizontalShell.tsx', 'utf8')
const checks = [
  ['Home pública aprovada preservada e ativa com shell público', existsSync('src/PublicIndustrialHome.tsx') && existsSync('src/PublicIndustrialHomeRedesign.tsx') && bootstrap.includes("import('./PublicIndustrialHomeRedesign')") && bootstrap.includes('PublicSiteShell') && publicShell.includes('SYSNQRA')],
  ['Dashboard industrial aprovado preservado', readFileSync('src/AppIndustrialV7.tsx', 'utf8').includes('IndustrialCommandDashboard')],
  ['Fiscal aprovada preservada', existsSync('src/pages/Fiscal.tsx') && app.includes('path="/fiscal"')],
  ['Barra Windows 11 extinta e topbar do menu preservada', !shell.includes('BarraWindows11') && !existsSync('src/components/layout/BarraWindows11.tsx') && shell.includes('erp-windows-topbar')],
  ['Destaque laranja removido do menu', !shell.includes('isUpdated') && !shell.includes('is-updated-orange')],
  ['Rotas antigas abrem a Page Principal padrão', app.includes('path="*"') && app.includes('Navigate to="/pageprincipal"') && app.includes('path="/fiscal"') && app.includes('path="/pcp"') && app.includes('path="/paquimetro"')],
  ['Login nativo Supabase preservado no modal da Home', existsSync('src/IndustrialLoginDirect.tsx') && home.includes('IndustrialLoginDirect') && home.includes('returnTo={loginReturnTo}') && home.includes('masterMode={loginMasterMode}')],
  ['Autenticação e isolamento por empresa preservados', bootstrap.includes('supabase.auth.getSession()') && bootstrap.includes(".from('erp_usuarios')") && bootstrap.includes(".from('erp_empresas')")],
]
const failed = checks.filter(([, ok]) => !ok)
for (const [label, ok] of checks) console.log(`${ok ? 'PASS' : 'FAIL'} — ${label}`)
if (failed.length) process.exit(1)
console.log('Approved UI reset contract passed: login, tenant isolation, shared workspace and phase-one modules.')
