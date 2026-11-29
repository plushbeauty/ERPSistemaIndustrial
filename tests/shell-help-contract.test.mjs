/*
@REVISAO: REV-AJUDA-CONTEXTUAL-TESTES-20261129-02
@DATA_REVISAO: 2026-11-29
@ALTERACOES: protege sino único, ajuda canônica, foco, Escape, ausência de CSS conflitante e supressão de cartão nativo duplicado.
@STATUS_APROVACAO: PENDENTE_VALIDACAO
*/
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'

const shell = readFileSync('src/components/layout/ERPHorizontalShell.tsx', 'utf8')
const center = readFileSync('src/pages/CentralAjuda.tsx', 'utf8')
const app = readFileSync('src/AppEntryV2.tsx', 'utf8')
const helpScript = readFileSync('scripts/verify-contextual-help.mjs', 'utf8')
const shellStylesPath = 'src/styles/erp-horizontal-shell-2026.css'
const shellStyles = existsSync(shellStylesPath) ? readFileSync(shellStylesPath, 'utf8') : ''

test('o sino do setor tem uma única montagem incondicional na shell interna', () => {
  assert.equal((shell.match(/<NotificacoesSetorBell\b/g) ?? []).length, 1)
  assert.match(shell, /<div className="erp-windows-session">\s*<NotificacoesSetorBell\b/)
  assert.doesNotMatch(shell, /pathname !== '\/pageprincipal'/)
})

test('a shell não injeta regras CSS conflitantes no componente', () => {
  assert.doesNotMatch(shell, /<style>\{`/)
  assert.match(app, /import '\.\/styles\/synqra-padrao-ouro-2026\.css'[\s\S]*import '\.\/styles\/erp-horizontal-shell-2026\.css'/)
  assert.doesNotMatch(shellStyles, /\.erp-horizontal-workspace\s+button\s*\{[^}]*border-radius:\s*8px/m)
})

test('rota com cartão nativo não recebe o cartão de fallback da shell', () => {
  assert.match(shell, /hasNativeIntroCard\(pathname\)/)
  assert.match(shell, /const pageIntro = hasNativeIntroCard\(pathname\)\s*\? null\s*:\s*workspaceHelp\.intro \?\? fallbackPageIntro/)
})

test('clique externo fecha a ajuda sem roubar o foco do controle acionado', () => {
  const closeHelp = shell.slice(shell.indexOf('const closeHelp'), shell.indexOf('useEffect(() => {', shell.indexOf('const closeHelp')))
  assert.match(closeHelp, /restoreFocus = true/)
  assert.match(closeHelp, /if \(restoreFocus\)/)
  assert.match(shell, /!helpAssistantRef\.current\.contains\(event\.target as Node\)\) closeHelp\(false\)/)
})

test('a ajuda da shell usa o resolvedor canônico compartilhado', () => {
  assert.match(shell, /import \{ resolveWorkspaceHelp \} from '\.\.\/\.\.\/help\/workspaceHelp'/)
  assert.match(shell, /resolveWorkspaceHelp\(pathname\)/)
  assert.match(shell, /workspaceHelp\.intro/)
  assert.match(shell, /workspaceHelp\.contextual/)
  assert.doesNotMatch(shell, /resolveContextualHelp\(pathname\)/)
})

test('o painel de ajuda controla foco, Escape e clique externo', () => {
  assert.match(shell, /aria-controls="erp-contextual-help-panel"/)
  assert.match(shell, /id="erp-contextual-help-panel"/)
  assert.match(shell, /event\.key === 'Escape'/)
  assert.match(shell, /document\.activeElement/)
  assert.match(shell, /\.focus\(\)/)
  assert.match(shell, /mousedown/)
})

test('a Central de Ajuda usa as mesmas rotas canônicas do shell', () => {
  assert.match(center, /workspaceRouteFromIntroPath/)
  assert.match(center, /resolveWorkspaceHelp/)
  assert.doesNotMatch(center, /function routeDaChave/)
  assert.match(helpScript, /resolveWorkspaceHelp\(pathname\)/)
})

