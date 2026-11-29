/*
@REVISAO: REV-SINO-SETOR-COMPORTAMENTAL-20261129-01
@DATA_REVISAO: 2026-11-29
@ALTERACOES: cobre contexto, isolamento, período, expiração, Realtime, concorrência, sessão e leitura confirmada.
@STATUS_APROVACAO: PENDENTE_VALIDACAO
*/
import assert from 'node:assert/strict'
import test from 'node:test'
import {
  buildNotificationView,
  confirmNotificationRead,
  createRefreshCoordinator,
  createRequestGate,
  notificationRealtimeFilter,
  resolveNotificationContext,
} from '../src/lib/sectorNotifications.ts'

const now = new Date('2026-11-29T12:00:00.000Z')
const companyId = '11111111-1111-4111-8111-111111111111'

function notification(id, overrides = {}) {
  return {
    id,
    empresa_id: companyId,
    setor_origem: 'COMPRAS',
    setor_destino: 'ALMOXARIFADO',
    titulo: `Notificação ${id}`,
    mensagem: 'Mensagem de teste contratual',
    referencia_tipo: null,
    referencia_id: null,
    rota_destino: null,
    lida: false,
    lida_em: null,
    created_at: '2026-11-29T11:00:00.000Z',
    expira_em: '2026-12-09T12:00:00.000Z',
    ...overrides,
  }
}

function profile(overrides = {}) {
  return {
    empresa_id: companyId,
    perfil: 'OPERADOR',
    erp_setores: { codigo: 'ALM', nome: 'Almoxarifado' },
    ...overrides,
  }
}

test('1. normaliza os seis setores e aliases sem inferir o setor pelo perfil', () => {
  const cases = [
    [{ codigo: 'VDA', nome: null }, 'VENDAS'],
    [{ codigo: null, nome: 'Comercial' }, 'VENDAS'],
    [{ codigo: 'PCP', nome: null }, 'PCP'],
    [{ codigo: null, nome: 'PCP - Planejamento e controle da produção' }, 'PCP'],
    [{ codigo: 'COM', nome: null }, 'COMPRAS'],
    [{ codigo: null, nome: 'Compras industriais' }, 'COMPRAS'],
    [{ codigo: 'ESTOQUE', nome: null }, 'ALMOXARIFADO'],
    [{ codigo: null, nome: 'Almoxarifado central' }, 'ALMOXARIFADO'],
    [{ codigo: 'QUA', nome: null }, 'SGQ'],
    [{ codigo: null, nome: 'Qualidade' }, 'SGQ'],
    [{ codigo: 'FISCAL', nome: null }, 'FINANCEIRO'],
    [{ codigo: null, nome: 'Financeiro' }, 'FINANCEIRO'],
  ]
  for (const [sector, expected] of cases) {
    assert.deepEqual(resolveNotificationContext(profile({ erp_setores: sector })), {
      ok: true,
      companyId,
      sector: expected,
    })
  }
  assert.deepEqual(resolveNotificationContext(profile({ perfil: 'FINANCEIRO', erp_setores: null })), {
    ok: false,
    error: 'Usuário sem setor vinculado.',
  })
  assert.equal(resolveNotificationContext(profile({ perfil: 'FINANCEIRO', erp_setores: { codigo: 'ACAB', nome: 'Acabamento' } })).ok, false)
  assert.equal(resolveNotificationContext(profile({ perfil: 'PCP', erp_setores: [{ codigo: 'COM', nome: 'Compras' }, { codigo: 'PCP', nome: 'PCP' }] })).sector, 'COMPRAS')
})

test('2. ausência de empresa ou setor invalida o contexto anterior', () => {
  assert.deepEqual(resolveNotificationContext(profile({ empresa_id: null })), {
    ok: false,
    error: 'Usuário sem empresa vinculada.',
  })
  assert.deepEqual(resolveNotificationContext(profile({ erp_setores: [] })), {
    ok: false,
    error: 'Usuário sem setor vinculado.',
  })
  const gate = createRequestGate()
  const previous = gate.begin()
  assert.equal(gate.isCurrent(previous), true)
  gate.invalidate()
  assert.equal(gate.isCurrent(previous), false)
  assert.equal(gate.isCurrent(gate.begin()), true)
})

test('3. isola empresa e setor, remove expirados e deduplica eventos repetidos', () => {
  const valid = notification('a')
  const view = buildNotificationView({
    items: [
      valid,
      valid,
      notification('b', { empresa_id: '22222222-2222-4222-8222-222222222222' }),
      notification('c', { setor_destino: 'VENDAS' }),
      notification('d', { expira_em: now.toISOString() }),
    ],
    companyId,
    sector: 'ALMOXARIFADO',
    period: 'all',
    now,
  })
  assert.deepEqual(view.items.map((item) => item.id), ['a'])
  assert.equal(view.totalActive, 1)
})

test('4. deriva o contador da mesma lista filtrada exibida', () => {
  const items = [
    notification('unread'),
    notification('read', { lida: true, lida_em: '2026-11-29T11:30:00.000Z' }),
    notification('old', { created_at: '2026-11-20T11:00:00.000Z' }),
  ]
  const initial = buildNotificationView({ items, companyId, sector: 'ALMOXARIFADO', period: '24h', now })
  assert.equal(initial.items.length, 2)
  assert.equal(initial.unread, 1)
  const afterRead = buildNotificationView({
    items: items.map((item) => item.id === 'unread' ? { ...item, lida: true, lida_em: now.toISOString() } : item),
    companyId,
    sector: 'ALMOXARIFADO',
    period: '24h',
    now,
  })
  assert.equal(afterRead.items.length, 2)
  assert.equal(afterRead.unread, 0)
})

test('5. expira notificações somente pelo relógio do servidor', () => {
  const view = buildNotificationView({
    items: [
      notification('active', { expira_em: '2026-11-29T12:00:00.001Z' }),
      notification('expired', { expira_em: '2026-11-29T12:00:00.000Z' }),
      notification('invalid', { expira_em: 'data inválida' }),
    ],
    companyId,
    sector: 'ALMOXARIFADO',
    period: 'all',
    now,
  })
  assert.deepEqual(view.items.map((item) => item.id), ['active'])
})

test('6. aplica filtros de período com limite inclusivo e ordenação determinística', () => {
  const items = [
    notification('recent'),
    notification('boundary', { created_at: '2026-11-22T12:00:00.000Z' }),
    notification('outside', { created_at: '2026-11-22T11:59:59.999Z' }),
  ]
  const view = buildNotificationView({ items, companyId, sector: 'ALMOXARIFADO', period: '7d', now })
  assert.deepEqual(view.items.map((item) => item.id), ['recent', 'boundary'])
  const day = buildNotificationView({ items, companyId, sector: 'ALMOXARIFADO', period: '24h', now })
  assert.deepEqual(day.items.map((item) => item.id), ['recent'])
  const all = buildNotificationView({ items, companyId, sector: 'ALMOXARIFADO', period: 'all', now })
  assert.equal(all.items.length, 3)
})

test('7. restringe a assinatura Realtime à empresa e ao setor autenticados', () => {
  assert.equal(
    notificationRealtimeFilter(companyId, 'ALMOXARIFADO'),
    `empresa_id=eq.${companyId},setor_destino=eq.ALMOXARIFADO`,
  )
})

test('8. coalesce polling, Realtime e atualização manual sem consultas paralelas', async () => {
  let runs = 0
  let releaseFirst
  const coordinator = createRefreshCoordinator(async () => {
    runs += 1
    if (runs === 1) await new Promise((resolve) => { releaseFirst = resolve })
  })
  const polling = coordinator.refresh()
  const realtime = coordinator.refresh()
  const manual = coordinator.refresh()
  assert.equal(runs, 1)
  releaseFirst()
  await Promise.all([polling, realtime, manual])
  assert.equal(runs, 2)
  await coordinator.refresh()
  assert.equal(runs, 3)
})

test('9. libera a fila após falha de rede e permite recuperação', async () => {
  let runs = 0
  const coordinator = createRefreshCoordinator(async () => {
    runs += 1
    if (runs === 1) throw new Error('Falha de rede')
  })
  await assert.rejects(coordinator.refresh(), /Falha de rede/)
  await coordinator.refresh()
  assert.equal(runs, 2)
})

test('10. confirma a linha gravada com empresa, setor e horário antes de navegar', async () => {
  const readAt = '2026-11-29T12:00:00.000Z'
  let receivedReadAt = ''
  const confirmed = await confirmNotificationRead({
    item: notification('a'),
    companyId,
    sector: 'ALMOXARIFADO',
    readAt,
  }, async (value) => {
    receivedReadAt = value
    return {
      data: [{
        id: 'a',
        empresa_id: companyId,
        setor_destino: 'ALMOXARIFADO',
        lida: true,
        lida_em: value,
      }],
      error: null,
    }
  })
  assert.equal(receivedReadAt, readAt)
  assert.equal(confirmed.lida, true)
  assert.equal(confirmed.lida_em, readAt)
})

test('11. bloqueia navegação quando o UPDATE não devolve a linha confirmada', async () => {
  const input = {
    item: notification('a'),
    companyId,
    sector: 'ALMOXARIFADO',
    readAt: now.toISOString(),
  }
  await assert.rejects(confirmNotificationRead(input, async () => ({ data: [], error: null })), /Não foi possível confirmar/)
  await assert.rejects(confirmNotificationRead(input, async () => ({
    data: [{ id: 'a', empresa_id: companyId, setor_destino: 'VENDAS', lida: true, lida_em: now.toISOString() }],
    error: null,
  })), /Não foi possível confirmar/)
  await assert.rejects(confirmNotificationRead(input, async () => ({ data: null, error: { message: 'Sessão encerrada' } })), /Sessão encerrada/)
})

test('12. invalida respostas antigas após mudança de autenticação', () => {
  const gate = createRequestGate()
  const firstRequest = gate.begin()
  const invalidated = gate.invalidate()
  assert.notEqual(firstRequest, invalidated)
  assert.equal(gate.isCurrent(firstRequest), false)
  const currentRequest = gate.begin()
  assert.equal(gate.isCurrent(currentRequest), true)
  assert.equal(gate.isCurrent(invalidated), false)
})

