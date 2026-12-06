import { readFileSync } from 'node:fs'
import { existsSync } from 'node:fs'

const app = readFileSync('src/AppEntryV2.tsx', 'utf8')
const bootstrap = readFileSync('src/AppBootstrap.tsx', 'utf8')
const shell = readFileSync('src/components/layout/ERPHorizontalShell.tsx', 'utf8')
const checks = [
  ['Home pública aprovada preservada com imagem única, hotspots e shell público', existsSync('src/PublicIndustrialHomeRedesign.tsx') && existsSync('src/components/layout/PublicSiteShell.tsx') && bootstrap.includes("import('./PublicIndustrialHomeRedesign')") && bootstrap.includes('<PublicSiteShell><PublicIndustrialHomeRedesign /></PublicSiteShell>')],
  ['Dashboard industrial aprovado preservado', readFileSync('src/AppIndustrialV7.tsx', 'utf8').includes('IndustrialCommandDashboard')],
  ['Fiscal aprovada preservada', existsSync('src/pages/Fiscal.tsx') && app.includes('path="/fiscal"')],
  ['Barra inferior Windows 11 e topbar preservadas', !shell.includes('BarraWindows11') && shell.includes('erp-windows-topbar') && shell.includes('erp-windows-taskbar') && shell.includes('erp-windows-taskbar-brand') && shell.includes('erp-windows-taskbar-status') && !shell.includes('erp-help-floating-button')],
  ['Destaque laranja removido do menu', !shell.includes('isUpdated') && !shell.includes('is-updated-orange')],
  ['Rotas antigas abrem a Page Principal padrão', app.includes('path="*"') && app.includes('Navigate to="/pageprincipal"') && app.includes('path="/fiscal"') && app.includes('path="/pcp"') && app.includes('path="/paquimetro"')],
  ['Login nativo Supabase preservado em modal central na Home aprovada', existsSync('src/IndustrialLoginDirect.tsx') && readFileSync('src/PublicIndustrialHomeRedesign.tsx', 'utf8').includes("import IndustrialLoginDirect from './IndustrialLoginDirect'") && readFileSync('src/PublicIndustrialHomeRedesign.tsx', 'utf8').includes('login-modal-dialog')],
  ['Autenticação e isolamento por empresa preservados', bootstrap.includes('supabase.auth.getSession()') && bootstrap.includes(".from('erp_usuarios')") && bootstrap.includes(".from('erp_empresas')")],
]
const failed = checks.filter(([, ok]) => !ok)
for (const [label, ok] of checks) console.log(`${ok ? 'PASS' : 'FAIL'} — ${label}`)
if (failed.length) process.exit(1)
console.log('Approved UI reset contract passed: login, tenant isolation, shared workspace and phase-one modules.')
