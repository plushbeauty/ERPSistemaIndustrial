import { readFileSync } from 'node:fs'

const shell = readFileSync('src/components/layout/ERPHorizontalShell.tsx', 'utf8')
const globalHelp = readFileSync('src/GlobalHelp.tsx', 'utf8')
const helpCss = readFileSync('src/styles/global-help.css', 'utf8')
const catalog = readFileSync('src/help/contextualHelpCatalog.ts', 'utf8')
const center = readFileSync('src/pages/CentralAjuda.tsx', 'utf8')
const app = readFileSync('src/AppEntryV2.tsx', 'utf8')
const login = readFileSync('src/IndustrialLoginDirect.tsx', 'utf8')

const checks = [
  [shell.includes('erp-taskbar-help-button') && shell.includes('GlobalHelp open={helpOpen}'), 'O botão Ajuda integrado à barra inferior deve abrir o painel global.'],
  [globalHelp.includes('global-help-panel') && globalHelp.includes('erp-ai-help') && globalHelp.includes('onOpenChange(false)') && !globalHelp.includes('global-help-button'), 'A Ajuda IA preserva o painel, a função de assistência e o fechamento sem botão flutuante.'],
  [helpCss.includes('bottom:42px') && helpCss.includes('z-index:50') && !helpCss.includes('.global-help-button'), 'O painel abre para cima da taskbar e não possui CSS de botão flutuante.'],
  [app.includes('path="ajuda"') && app.includes('CentralAjuda'), 'A rota real da Central de Ajuda deve permanecer registrada no roteador.'],
  [catalog.includes('export function resolveContextualHelp') && (catalog.match(/verified: true/g) ?? []).length >= 15, 'O catálogo deve conter pelo menos 15 orientações de rotas identificadas.'],
  [catalog.includes('verified: false') && catalog.includes('validação técnica'), 'Rotas sem conteúdo validado devem ser identificadas como pendentes, sem inventar instruções.'],
  [center.includes('contextualHelpRoutes') && center.includes('Pesquisar ajuda por tela ou assunto'), 'A Central de Ajuda deve pesquisar o catálogo de rotas.'],
  [app.includes('path="ajuda" element={<CentralAjuda />}'), 'A Central de Ajuda deve permanecer registrada no roteador principal.'],
  [login.includes("return '/pageprincipal/master'") && login.includes("return '/pageprincipal'") , 'O login deve encaminhar Master e perfis desktop para rotas canônicas existentes.'],
  [login.includes("return '/pageprincipal/chao-de-fabrica/portal-operador'"), 'O login do operador deve abrir o Portal do Operador real.'],
  [app.includes('path="/tablet/dashboard"') && app.includes('path="/diretoria/dashboard"') && app.includes('to="/pageprincipal/chao-de-fabrica/portal-operador"') && app.includes('to="/pageprincipal"'), 'URLs antigas de dashboard devem redirecionar para as telas canônicas atuais.'],
]

const failures = checks.filter(([ok]) => !ok)
for (const [ok, message] of checks) console.log(`${ok ? 'PASS' : 'FAIL'} — ${message}`)
if (failures.length) process.exit(1)
console.log('Help contract passed — Ajuda IA integrada à taskbar, sem gatilho flutuante.')
