/*
@REVISAO: REV-SINO-SETOR-TESTES-20261129-05
@DATA_REVISAO: 2026-11-29
@ALTERACOES: exige contexto validado, filtro de período, Realtime tenant/setor, coordenação, troca segura de identidade e confirmação da linha antes da navegação.
@STATUS_APROVACAO: PENDENTE_VALIDACAO
*/
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const bell = readFileSync('src/components/layout/NotificacoesSetorBell.tsx', 'utf8')

test('a validade e a contagem usam o relógio do servidor sem substituição local', () => {
  assert.match(bell, /relogioDoServidor/)
  assert.match(bell, /clock\.agora/)
  assert.match(bell, /fetchCompleteRows/)
  assert.doesNotMatch(bell, /new Date\(\)\.toISOString\(\)/)
})

test('a lista ativa tem contagem exata e paginação completa', () => {
  assert.match(bell, /count: 'exact'/)
  assert.match(bell, /\.range\(from, to\)/)
  assert.match(bell, /active\.complete/)
  assert.doesNotMatch(bell, /\.limit\(100\)/)
})

test('cada montagem usa um canal Realtime próprio', () => {
  assert.match(bell, /randomUUID/)
  assert.match(bell, /`erp-notificacoes-setor-\$\{/)
  assert.doesNotMatch(bell, /supabase\.channel\('erp-notificacoes-setor-shell'\)/)
})

test('o painel do sino controla foco, Escape, clique externo e retorno', () => {
  assert.match(bell, /aria-controls="erp-sector-notification-panel"/)
  assert.match(bell, /id="erp-sector-notification-panel"/)
  assert.match(bell, /aria-haspopup="dialog"/)
  assert.match(bell, /event\.key === 'Escape'/)
  assert.match(bell, /mousedown/)
  assert.match(bell, /notificationTriggerRef\.current\?\.focus\(\)/)
})

test('abrir uma notificação só grava e navega após confirmar a linha pelo relógio do servidor', () => {
  const openItem = bell.slice(bell.indexOf('const openItem'), bell.indexOf('const visible'))
  assert.match(openItem, /relogioDoServidor\(\)/)
  assert.match(openItem, /clock\.agora/)
  assert.match(openItem, /await confirmNotificationRead/)
  assert.match(openItem, /\.update\(\{ lida: true, lida_em: confirmedAt \}\)/)
  assert.match(openItem, /\.eq\('empresa_id', company\)/)
  assert.match(openItem, /\.eq\('setor_destino', sector\)/)
  assert.match(openItem, /\.select\('id,empresa_id,setor_destino,lida,lida_em'\)/)
  assert.ok(openItem.indexOf('await confirmNotificationRead') < openItem.indexOf('onNavigate'))
})

test('o contador e o filtro de período derivam da mesma lista ativa', () => {
  assert.match(bell, /buildNotificationView/)
  assert.match(bell, /const unread = view\.unread/)
  assert.match(bell, /value=\{period\}/)
  assert.match(bell, /setPeriod\(event\.target\.value as NotificationPeriod\)/)
  assert.doesNotMatch(bell, /setUnread/)
})

test('o Realtime filtra empresa e setor e a autenticação invalida o contexto antigo', () => {
  assert.match(bell, /filter: notificationRealtimeFilter\(company, sector\)/)
  assert.match(bell, /onAuthStateChange/)
  assert.match(bell, /requestGate\.invalidate\(\)/)
  assert.match(bell, /clearNotificationState\(\)/)
  assert.match(bell, /createRefreshCoordinator\(load\)/)
  assert.doesNotMatch(bell, /table: 'erp_notificacoes_setor' \}\)/)
})

test('somente a troca de identidade limpa o contexto anterior antes de recarregar', () => {
  assert.match(bell, /const authUserRef = useRef<string \| null>\(null\)/)
  assert.match(bell, /const userId = session\?\.user\.id \?\? null/)
  assert.match(bell, /if \(authUserRef\.current === userId\) return/)
  const authStart = bell.indexOf('supabase.auth.onAuthStateChange')
  const authEnd = bell.indexOf('    return () => {', authStart)
  const authCallback = bell.slice(authStart, authEnd)
  const identityIndex = authCallback.indexOf('authUserRef.current = userId')
  const versionIndex = authCallback.indexOf('authVersionRef.current += 1')
  const signedOutIndex = authCallback.indexOf('if (!session?.user)')
  const signedOutReturn = authCallback.indexOf('return', signedOutIndex)
  const clearIndex = authCallback.indexOf('clearNotificationState()', signedOutReturn)
  const closeIndex = authCallback.indexOf('setOpen(false)', clearIndex)
  const refreshIndex = authCallback.indexOf('void refresh()', closeIndex)
  assert.ok(identityIndex >= 0 && identityIndex < versionIndex)
  assert.ok(signedOutIndex >= 0 && signedOutIndex < signedOutReturn)
  assert.ok(clearIndex > signedOutReturn && clearIndex < closeIndex && closeIndex < refreshIndex)
  assert.match(bell, /authUserRef\.current = null/)
})

test('uma confirmação antiga não libera o estado de leitura de outra sessão', () => {
  const openItem = bell.slice(bell.indexOf('const openItem'), bell.indexOf('const visible'))
  assert.match(openItem, /finally \{[\s\S]*?authVersionRef\.current === navigationAuthVersion[\s\S]*?setBusy\(null\)/)
})

test('uma falha antiga não contamina o estado da sessão atual', () => {
  const openItem = bell.slice(bell.indexOf('const openItem'), bell.indexOf('const visible'))
  assert.match(openItem, /catch \(cause\) \{[\s\S]*?authVersionRef\.current === navigationAuthVersion[\s\S]*?setError\(/)
})

