/*
@REVISAO: REV-DASHBOARD-CONTRATO-TESTES-20261129-02
@DATA_REVISAO: 2026-11-29
@ALTERACOES: protege fuso não validado, avanço do relógio do servidor, recarga única na virada do dia e escopo temporal das inspeções da fileira.
@STATUS_APROVACAO: PENDENTE_VALIDACAO
*/
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const dashboard = readFileSync('src/components/IndustrialCommandDashboard.tsx', 'utf8')

test('o dashboard não declara UTC como fuso horário empresarial validado', () => {
  assert.match(dashboard, /timeZoneValidated:\s*false/)
  assert.match(dashboard, /calendar:\s*null/)
})

test('o relógio avança a partir da âncora do servidor e recarrega na virada do dia', () => {
  assert.match(dashboard, /clockAnchorRef/)
  assert.match(dashboard, /setClockElapsedMs\(performance\.now\(\) - anchor\)/)
  assert.match(dashboard, /liveServerNow/)
  assert.match(dashboard, /dayReloadRequestedRef/)
  assert.match(dashboard, /dateKeyInTimeZone\(liveServerNow, REPORTING_TIME_ZONE\) === period\.todayKey/)
  assert.match(dashboard, /requested\?\.day === period\.todayKey && performance\.now\(\) < requested\.retryAt/)
  assert.match(dashboard, /dayReloadRequestedRef\.current = \{ day: period\.todayKey, retryAt: performance\.now\(\) \+ 60000 \}/)
  assert.match(dashboard, /setReloadKey/)
})

test('as inspeções da fileira são identificadas como recorte de sete dias UTC', () => {
  assert.match(dashboard, /Insp\. aprov\. \(7d UTC\)/)
  assert.match(dashboard, /Insp\. repr\. \(7d UTC\)/)
  assert.match(dashboard, /zero significa nenhuma inspeção nessa janela, não total histórico da OP/)
})

