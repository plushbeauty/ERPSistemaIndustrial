import { readFileSync } from 'node:fs'

const app = readFileSync('src/AppEntryV2.tsx', 'utf8').replace(/\r\n/g, '\n')
const shell = readFileSync('src/components/layout/ERPHorizontalShell.tsx', 'utf8')
const bootstrap = readFileSync('src/AppBootstrap.tsx', 'utf8')
const checks = [
  [app.includes("import ERPHorizontalShell from './components/layout/ERPHorizontalShell'"), 'A shell horizontal compartilhada deve permanecer importada.'],
  [/<ERPHorizontalShell>[\s\S]*?<Routes>[\s\S]*?<\/Routes>[\s\S]*?<\/ERPHorizontalShell>/.test(app), 'As rotas operacionais mantidas devem estar dentro da shell compartilhada.'],
  [(app.match(/<ERPHorizontalShell>/g) ?? []).length === 1, 'Deve existir exatamente uma shell global.'],
  [app.includes('path="/erp-industrial"') && app.includes('path="/fiscal"') && app.includes('path="pcp"') && app.includes('path="paquimetro"') && app.includes('path="compras"') && app.includes('path="administracao-configuracoes"'), 'Dashboard, Fiscal, PCP, Paquímetro, Compras e Configurações devem permanecer acessíveis na área de trabalho.'],
  [shell.includes("label: 'Principal'") && shell.includes("label: 'Engenharia e PCP'") && shell.includes("label: 'Sistema SGQ'") && shell.includes("label: 'Fiscal'") && shell.includes("label: 'Compras'") && shell.includes("label: 'Configurações'") && shell.includes('erp-module-navigation') && shell.includes('erp-header-help') && !shell.includes('className="erp-windows-taskbar"'), 'O shell deve exibir navegação superior fixa por módulos, Ajuda no topo e sem barra inferior.'],
  [shell.includes('className="erp-horizontal-shell erp-global-surface"'), 'O shell autenticado deve ativar o escopo DOM consumido pelas folhas globais Padrão Ouro.'],
  [app.includes("synqra-padrao-ouro-2026.css"), 'A folha oficial Padrão Ouro deve permanecer carregada na aplicação autenticada.'],
  [readFileSync('src/styles/synqra-padrao-ouro-2026.css', 'utf8').includes('--prem-control: var(--gold-control)') && readFileSync('src/styles/synqra-padrao-ouro-2026.css', 'utf8').includes('height: var(--gold-control) !important'), 'Campos e botões devem obedecer à régua responsiva do Padrão Ouro.'],
  [bootstrap.includes('function AccessGate') && bootstrap.includes('supabase.auth.getSession()'), 'O gate de autenticação real deve permanecer no bootstrap.'],
  // Ordem mais recente do proprietário (2026-11-07): remover a barra visual de acesso rápido.
  [!shell.includes('QuickAccessRail') && !shell.includes('quickAccessItems'), 'A barra visual de acesso rápido não deve ser montada nem calculada na shell.'],
]
const failures = checks.filter(([ok]) => !ok)
for (const [ok, message] of checks) console.log(`${ok ? 'PASS' : 'FAIL'} — ${message}`)
if (failures.length) process.exit(1)
console.log('Global horizontal shell reset contract passed.')
