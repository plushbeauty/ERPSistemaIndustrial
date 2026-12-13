import { readFileSync } from 'node:fs'

const app = readFileSync('src/AppEntryV2.tsx', 'utf8').replace(/\r\n/g, '\n')
const shell = readFileSync('src/components/layout/ERPHorizontalShell.tsx', 'utf8')
const bootstrap = readFileSync('src/AppBootstrap.tsx', 'utf8')
const topbarStart = shell.indexOf('<header className="erp-windows-topbar">')
const topbarEnd = shell.indexOf('</header>', topbarStart)
const topbar = topbarStart >= 0 && topbarEnd >= 0 ? shell.slice(topbarStart, topbarEnd) : ''
const checks = [
  [app.includes("import ERPHorizontalShell from './components/layout/ERPHorizontalShell'"), 'A shell horizontal compartilhada deve permanecer importada.'],
  [/<ERPHorizontalShell>[\s\S]*?<Routes>[\s\S]*?<\/Routes>[\s\S]*?<\/ERPHorizontalShell>/.test(app), 'As rotas operacionais mantidas devem estar dentro da shell compartilhada.'],
  [(app.match(/<ERPHorizontalShell>/g) ?? []).length === 1, 'Deve existir exatamente uma shell global.'],
  [app.includes('path="/erp-industrial"') && app.includes('path="/fiscal"') && app.includes('path="pcp"') && app.includes('path="paquimetro"') && app.includes('path="compras"') && app.includes('path="administracao-configuracoes"'), 'Dashboard, Fiscal, PCP, Paquímetro, Compras e Configurações devem permanecer acessíveis na área de trabalho.'],
  [shell.includes("label: 'Principal'") && shell.includes("label: 'Engenharia e PCP'") && shell.includes("label: 'Sistema SGQ'") && shell.includes("label: 'Fiscal'") && shell.includes("label: 'Compras'") && shell.includes("label: 'Configurações'") && !shell.includes('BarraWindows11'), 'Menu inferior preserva os módulos e rotinas existentes sem reintroduzir componente de barra duplicado.'],
  [shell.includes('erp-windows-taskbar') && shell.includes('Pesquisar módulo...') && shell.includes('erp-taskbar-help-button') && shell.includes('erp_notificacoes_setor'), 'Barra inferior de 42px integra Menu, pesquisa, notificações reais e Ajuda.'],
  [shell.includes('ERP &amp; SGQ INDUSTRIAL') && shell.includes('resolvePageIntro(pathname)?.title') && !topbar.includes('Menu') && !topbar.includes('Pesquisar módulo'), 'Topbar único de 44px mantém apenas marca, título dinâmico, data/hora, usuário e saída.'],
  [!shell.includes('PageIntroCard') && !shell.includes('erp-help-floating-button'), 'Shell não renderiza segundo card azul nem gatilho flutuante de ajuda.'],
  [bootstrap.includes('function AccessGate') && bootstrap.includes('supabase.auth.getSession()'), 'O gate de autenticação real deve permanecer no bootstrap.'],
  [!shell.includes('QuickAccessRail') && !shell.includes('quickAccessItems'), 'A barra visual de acesso rápido antiga não deve ser montada nem calculada na shell.'],
]
const failures = checks.filter(([ok]) => !ok)
for (const [ok, message] of checks) console.log(`${ok ? 'PASS' : 'FAIL'} — ${message}`)
if (failures.length) process.exit(1)
console.log('Global horizontal shell contract passed.')
