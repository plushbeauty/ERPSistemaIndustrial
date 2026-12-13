import fs from 'node:fs'

const read = (path) => fs.readFileSync(path, 'utf8')
const app = read('src/AppEntryV2.tsx')
const bootstrap = read('src/AppBootstrap.tsx')
const dashboard = read('src/AppIndustrialV7.tsx')
const shell = read('src/components/layout/ERPHorizontalShell.tsx')

const checks = [
  ['Home pública e imagem principal existentes preservadas', fs.existsSync('src/PublicIndustrialHome.tsx') && fs.existsSync('public/images/principal.png') && bootstrap.includes("import('./PublicIndustrialHome')") && read('src/PublicIndustrialHome.tsx').includes('/images/principal.png') && dashboard.includes('/images/principal.png')],
  ['Dashboard aprovado preservado', dashboard.includes("IndustrialCommandDashboard")],
  ['Topbar única e taskbar inferior integradas sem componente duplicado', !shell.includes('BarraWindows11') && !fs.existsSync('src/components/layout/BarraWindows11.tsx') && shell.includes('erp-windows-topbar') && shell.includes('erp-windows-taskbar') && shell.includes('erp-taskbar-search') && shell.includes('erp-taskbar-help') && shell.includes('erp_notificacoes_setor')],
  ['Fiscal aprovada preservada como referência', fs.existsSync('src/pages/Fiscal.tsx') && app.includes('path="fiscal"') && app.includes('path="/fiscal"')],
  ['Page Principal é a área central única', fs.existsSync('src/pages/PagePrincipal.tsx') && app.includes('path="/pageprincipal"') && app.includes('path="pcp"') && app.includes('path="paquimetro"') && app.includes('path="fiscal"') && app.includes('path="*"')],
  ['Página administrativa Master preservada', fs.existsSync('src/pages/Master.tsx')],
  ['Gate de sessão Supabase preservado', bootstrap.includes('function AccessGate') && bootstrap.includes('supabase.auth.getSession()')],
  ['Perfil ERP ativo e soft-delete verificados', bootstrap.includes(".from('erp_usuarios')") && bootstrap.includes(".eq('ativo', true)") && bootstrap.includes(".is('deleted_at', null)")],
  ['Isolamento por empresa e identidade Master estrita do banco preservados', bootstrap.includes("profile.is_master === true") && bootstrap.includes("Number(profile.nivel_admin) >= 100") && bootstrap.includes("toUpperCase() === 'MASTER'") && bootstrap.includes("profile.empresa_id === null") && bootstrap.includes("if (!master && !empresaId)") && bootstrap.includes(".eq('id', empresaId)")],
  ['Portão consulta somente erp_usuarios (ORDEM MASTER 2026-11-06 §5)', !bootstrap.includes(".from('usuarios')")],
  ['Menu ativo contém os módulos preservados', shell.includes("label: 'Principal'") && shell.includes("label: 'Engenharia e PCP'") && shell.includes("label: 'Fiscal'") && shell.includes("label: 'Sistema SGQ'")],
]

const failures = checks.filter(([, ok]) => !ok)
for (const [label, ok] of checks) console.log(`${ok ? 'PASS' : 'FAIL'} — ${label}`)
if (failures.length) process.exit(1)
console.log('RESET CONTRACT PASS — shell com taskbar, logo, dashboard, Page Principal, Master, Fiscal, Paquímetro e autenticação mantidos.')
