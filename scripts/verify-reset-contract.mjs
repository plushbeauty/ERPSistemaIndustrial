import fs from 'node:fs'

const read = (path) => fs.readFileSync(path, 'utf8')
const app = read('src/AppEntryV2.tsx')
const bootstrap = read('src/AppBootstrap.tsx')
const dashboard = read('src/AppIndustrialV7.tsx')
const home = read('src/PublicIndustrialHomeRedesign.tsx')
const publicShell = read('src/components/layout/PublicSiteShell.tsx')
const principalImage = 'public/images/ImagemPrincipal/principal.png'
const taskbarStart = shell.indexOf('<footer className="erp-windows-taskbar"')
const headerEnd = shell.indexOf('</header>', shell.indexOf('<header className="erp-windows-topbar">'))
const menuStart = shell.indexOf('<div className="erp-windows-start-anchor">')
const shell = read('src/components/layout/ERPHorizontalShell.tsx')

const checks = [
  ['Home aprovada preservada: imagem institucional, card azul e hotspots por setor', fs.existsSync(principalImage) && home.includes('/images/ImagemPrincipal/principal.png') && home.includes('synqra-home-redesign__hotspot') && home.includes('synqra-home-redesign__dialog') && bootstrap.includes("import('./PublicIndustrialHomeRedesign')") && bootstrap.includes('<PublicSiteShell><PublicIndustrialHomeRedesign /></PublicSiteShell>') && publicShell.includes('SYSNQRA')],
  ['Dashboard aprovado preservado', dashboard.includes("IndustrialCommandDashboard")],
  ['Barra inferior Windows 11 ativa com Menu, nome SYSNQRA, data e Ajuda', shell.includes('erp-windows-topbar') && taskbarStart > headerEnd && menuStart > taskbarStart && shell.includes('erp-windows-taskbar-brand') && shell.includes('SYSNQRA ERP &amp; SGQ INDUSTRIAL') && shell.includes('erp-windows-taskbar-status') && !shell.includes('erp-help-floating-button')],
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
console.log('RESET CONTRACT PASS — Home aprovada, barra Windows 11, dashboard, Page Principal, Master, Fiscal, Paquímetro e autenticação preservados.')
