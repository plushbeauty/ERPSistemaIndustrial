/*
@REVISAO: REV-AJUDA-CONTEXTUAL-GATE-20261129-02
@DATA_REVISAO: 2026-11-29
@ALTERACOES: exige resolvedor canônico, ARIA, foco, sino único, ausência de CSS injetado e rotas compartilhadas.
@STATUS_APROVACAO: PENDENTE_VALIDACAO
*/
import { readFileSync } from 'node:fs'

const shell = readFileSync('src/components/layout/ERPHorizontalShell.tsx', 'utf8')
const catalog = readFileSync('src/help/contextualHelpCatalog.ts', 'utf8')
const center = readFileSync('src/pages/CentralAjuda.tsx', 'utf8')
const app = readFileSync('src/AppEntryV2.tsx', 'utf8')
const login = readFileSync('src/IndustrialLoginDirect.tsx', 'utf8')

const checks = [
  [shell.includes('resolveWorkspaceHelp(pathname)'), 'A ajuda global deve resolver o conteúdo canônico pela rota ativa.'],
  [shell.includes('aria-label={`Ajuda contextual:') && shell.includes('erp-help-floating-button') && shell.includes('Campos e preenchimento') && shell.includes('Botões e ações'), 'O painel global deve explicar finalidade, passos, campos e ações.'],
  [shell.includes('aria-controls="erp-contextual-help-panel"') && shell.includes("event.key === 'Escape'") && shell.includes('helpTriggerRef.current?.focus()'), 'O painel global deve ter vínculo ARIA, Escape e retorno de foco.'],
  [(shell.match(/<NotificacoesSetorBell\b/g) ?? []).length === 1 && !shell.includes("pathname !== '/pageprincipal'"), 'O sino deve ter uma única instância também na tela principal.'],
  [!shell.includes('<style>{`'), 'O shell não deve injetar uma folha global conflitante.'],
  [shell.includes("navigate('/pageprincipal/ajuda')"), 'O atalho deve abrir a rota real da Central de Ajuda.'],
  [catalog.includes('export function resolveContextualHelp') && (catalog.match(/verified: true/g) ?? []).length >= 15, 'O catálogo deve conter pelo menos 15 orientações de rotas identificadas.'],
  [catalog.includes('verified: false') && catalog.includes('validação técnica'), 'Rotas sem conteúdo validado devem ser identificadas como pendentes, sem inventar instruções.'],
  [center.includes('contextualHelpRoutes') && center.includes('workspaceRouteFromIntroPath') && center.includes('Pesquisar ajuda por tela ou assunto'), 'A Central de Ajuda deve pesquisar o catálogo usando as rotas canônicas compartilhadas.'],
  [app.includes('path="ajuda" element={<CentralAjuda />}'), 'A Central de Ajuda deve permanecer registrada no roteador principal.'],
  [login.includes("return '/pageprincipal/master'") && login.includes("return '/pageprincipal'") , 'O login deve encaminhar Master e perfis desktop para rotas canônicas existentes.'],
  [login.includes("return '/pageprincipal/chao-de-fabrica/portal-operador'"), 'O login do operador deve abrir o Portal do Operador real.'],
  [app.includes('path="/tablet/dashboard"') && app.includes('path="/diretoria/dashboard"') && app.includes('to="/pageprincipal/chao-de-fabrica/portal-operador"') && app.includes('to="/pageprincipal"'), 'URLs antigas de dashboard devem redirecionar para as telas canônicas atuais.'],
]

const failures = checks.filter(([ok]) => !ok)
for (const [ok, message] of checks) console.log(`${ok ? 'PASS' : 'FAIL'} — ${message}`)
if (failures.length) process.exit(1)
console.log('Contextual help contract passed.')

