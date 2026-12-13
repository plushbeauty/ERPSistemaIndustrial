import { readFileSync } from 'node:fs'

const app = readFileSync('src/AppEntryV2.tsx', 'utf8').replace(/\r\n/g, '\n')
const shell = readFileSync('src/components/layout/ERPHorizontalShell.tsx', 'utf8')
const bootstrap = readFileSync('src/AppBootstrap.tsx', 'utf8')
const alerts = readFileSync('src/hooks/useRealtimeAlerts.ts', 'utf8')
const checks = [
  [app.includes("import ERPHorizontalShell from './components/layout/ERPHorizontalShell'"), 'A shell horizontal compartilhada deve permanecer importada.'],
  [/<ERPHorizontalShell>[\s\S]*?<Routes>[\s\S]*?<\/Routes>[\s\S]*?<\/ERPHorizontalShell>/.test(app), 'As rotas operacionais mantidas devem estar dentro da shell compartilhada.'],
  [(app.match(/<ERPHorizontalShell>/g) ?? []).length === 1, 'Deve existir exatamente uma shell global.'],
  [app.includes('path="/erp-industrial"') && app.includes('path="/fiscal"') && app.includes('path="pcp"') && app.includes('path="paquimetro"') && app.includes('path="compras"') && app.includes('path="administracao-configuracoes"'), 'Dashboard, Fiscal, PCP, Paquímetro, Compras e Configurações devem permanecer acessíveis na área de trabalho.'],
  [shell.includes("label: 'Principal'") && shell.includes("label: 'Engenharia e PCP'") && shell.includes("label: 'Sistema SGQ'") && shell.includes("label: 'Fiscal'") && shell.includes("label: 'Compras'") && shell.includes("label: 'Configurações'"), 'O menu deve preservar os módulos existentes Compras e Configurações junto aos módulos da Fase 1 (Qualidade entrou como Sistema SGQ, ordem #108).'],
  [shell.includes('erp-windows-taskbar') && shell.includes('bottom:0') && shell.includes('bottom:calc(100% + 8px)'), 'Menu e busca devem ficar na barra inferior fixa e o painel de módulos deve abrir para cima.'],
  [shell.includes('ERP &amp; SGQ INDUSTRIAL') && shell.includes('erp-windows-page-title') && shell.includes('background:#123b50'), 'O cabeçalho deve conter marca única, título dinâmico e fundo azul institucional.'],
  [!shell.includes("import PageIntroCard") && !shell.includes('{pageIntro &&') && !shell.includes('pageIntro={'), 'A shell não deve importar nem renderizar o segundo card azul de abertura.'],
  [shell.includes('useRealtimeAlerts(sessionEmpresaId)') && shell.includes('<Bell size={16}/>') && alerts.includes('.from("erp_alertas_sistema")'), 'O sino deve mostrar contadores reais de alertas filtrados pela empresa ativa.'],
  [shell.includes("erp:open-global-help") && shell.includes('<GlobalHelp />') && !shell.includes('erp-help-floating-button'), 'A Ajuda deve ser acionada pela taskbar e renderizada como drawer, sem botão flutuante.'],
  [shell.includes('footer.fixed.inset-x-0.bottom-0') && shell.includes('bottom:40px!important'), 'Rodapés de ação devem ficar acima da barra de tarefas inferior.'],
  [bootstrap.includes('function AccessGate') && bootstrap.includes('supabase.auth.getSession()'), 'O gate de autenticação real deve permanecer no bootstrap.'],
  // Ordem mais recente do proprietário (2026-11-07): remover a barra visual de acesso rápido.
  [!shell.includes('QuickAccessRail') && !shell.includes('quickAccessItems'), 'A barra visual de acesso rápido não deve ser montada nem calculada na shell.'],
]
const failures = checks.filter(([ok]) => !ok)
for (const [ok, message] of checks) console.log(`${ok ? 'PASS' : 'FAIL'} — ${message}`)
if (failures.length) process.exit(1)
console.log('Global horizontal shell reset contract passed.')
