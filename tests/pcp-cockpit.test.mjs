/*
@REVISAO: REV-PCP-COCKPIT-TESTES-20261129-01
@DATA_REVISAO: 2026-11-29
@ALTERACOES: protege atraso derivado, capacidade sem valores inventados e separação das fontes reais de programação.
@STATUS_APROVACAO: PENDENTE_VALIDACAO
*/
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { test } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'

const root = fileURLToPath(new URL('..', import.meta.url))
const modulePath = path.join(root, 'src', 'lib', 'pcpCockpit.ts')
const workspaceModulePath = path.join(root, 'src', 'lib', 'pcpWorkspaceModel.ts')

async function loadModule(filePath, label) {
  assert.ok(existsSync(filePath), `${label} ainda não existe`)
  return import(pathToFileURL(filePath).href)
}

const orders = [
  { id: 'o1', numero_op: 'OP-100', produto_id: 'p1', maquina_id: 'm1', quantidade: 100, status: 'EM_PROCESSO', data_prevista: '2026-11-28', tempo_estimado_horas: 30 },
  { id: 'o2', numero_op: 'OP-101', produto_id: 'p1', maquina_id: 'm1', quantidade: 50, status: 'CONCLUIDA', data_prevista: '2026-11-27', tempo_estimado_horas: 20 },
  { id: 'o3', numero_op: 'OP-102', produto_id: 'p2', maquina_id: 'm2', quantidade: 80, status: 'EM_FILA', data_prevista: '2026-11-30', tempo_estimado_horas: null },
  { id: 'o4', numero_op: 'OP-103', produto_id: 'p2', maquina_id: 'm2', quantidade: 10, status: 'CANCELADA', data_prevista: '2026-11-26', tempo_estimado_horas: 99 },
]

const machines = [
  { id: 'm1', codigo: 'INJ-01', nome: 'Injetora 250T', status: 'ATIVA', horas_capacidade_dia: 8, dias_trabalho_semana: 5 },
  { id: 'm2', codigo: 'INJ-02', nome: 'Injetora 180T', status: 'ATIVA', horas_capacidade_dia: 4, dias_trabalho_semana: 5 },
  { id: 'm3', codigo: 'PREN-01', nome: 'Prensa 100T', status: 'MANUTENCAO', horas_capacidade_dia: null, dias_trabalho_semana: null },
]

const programs = [
  { id: 'prog-1', ordem_producao_id: 'o1', maquina_id: 'm1', inicio_planejado: '2026-11-29T08:00:00', fim_planejado: '2026-11-29T12:00:00', status: 'EM_PRODUCAO' },
]
const agenda = [
  { id: 'agenda-1', ordem_producao_id: 'o3', maquina_id: 'm2', data_hora_inicio: '2026-11-29T13:00:00', data_hora_fim: '2026-11-29T17:00:00', status: 'PROGRAMADO' },
]
const entries = [
  { id: 'a1', ordem_producao_id: 'o1', maquina_id: 'm1', processo_id: 'proc-1', inicio_em: '2026-11-29T08:00:00', fim_em: '2026-11-29T09:00:00', quantidade_boa: 10, quantidade_refugada: 2 },
  { id: 'a2', ordem_producao_id: 'o1', maquina_id: 'm1', processo_id: 'proc-2', inicio_em: '2026-11-29T09:00:00', fim_em: null, quantidade_boa: 5, quantidade_refugada: 0 },
]

test('marca atraso somente para OPs abertas com data prevista vencida', async () => {
  const { classifyPcpOrder } = await loadModule(modulePath, 'módulo do cockpit PCP')
  const now = new Date('2026-11-29T12:00:00')

  assert.equal(classifyPcpOrder(orders[0], now).code, 'ATRASADA')
  assert.equal(classifyPcpOrder(orders[0], now).diasAtraso, 1)
  assert.equal(classifyPcpOrder(orders[1], now).code, 'CONCLUIDA')
  assert.equal(classifyPcpOrder(orders[2], now).code, 'NO_PRAZO')
  assert.equal(classifyPcpOrder(orders[3], now).code, 'CANCELADA')
  assert.equal(classifyPcpOrder({ ...orders[2], data_prevista: null }, now).code, 'SEM_DATA')
})

test('calcula capacidade semanal e ocupação sem inventar horas ou capacidade ausente', async () => {
  const { buildPcpCapacityRows } = await loadModule(modulePath, 'módulo do cockpit PCP')

  const rows = buildPcpCapacityRows(machines, orders)
  assert.equal(rows[0].capacidadeSemanal, 40)
  assert.equal(rows[0].cargaHoras, 30)
  assert.equal(rows[0].ocupacao, 75)
  assert.equal(rows[0].livreHoras, 10)
  assert.equal(rows[1].capacidadeSemanal, 20)
  assert.equal(rows[1].cargaHoras, 0)
  assert.equal(rows[1].ocupacao, 0)
  assert.equal(rows[2].capacidadeSemanal, null)
  assert.equal(rows[2].ocupacao, null)
  assert.equal(rows[2].livreHoras, null)
})

test('mantém programação finita e agenda como fontes distintas e ordenadas', async () => {
  const { buildPcpTimeline } = await loadModule(modulePath, 'módulo do cockpit PCP')

  const rows = buildPcpTimeline(programs, agenda)
  assert.deepEqual(rows.map(row => [row.id, row.source]), [['prog-1', 'PROGRAMACAO'], ['agenda-1', 'AGENDA']])
  assert.equal(rows[0].start, '2026-11-29T08:00:00')
  assert.equal(rows[1].start, '2026-11-29T13:00:00')
  assert.equal(rows[0].durationHours, 4)
  assert.equal(rows[1].durationHours, 4)
  assert.equal(buildPcpTimeline([], []).length, 0)
})

test('consolida o cockpit sem somar quantidades de produtos com unidades diferentes', async () => {
  const { summarizePcpCockpit } = await loadModule(modulePath, 'módulo do cockpit PCP')

  assert.deepEqual(summarizePcpCockpit({
    orders,
    machines,
    programs,
    agenda,
    entries,
    now: new Date('2026-11-29T12:00:00'),
  }), {
    opsAbertas: 2,
    opsAtrasadas: 1,
    programacoes: 2,
    apontamentos: 2,
    capacidadeConfigurada: 2,
    maquinasCadastradas: 3,
    ocupacaoGlobal: 50,
  })
})

test('a aba de capacidade do workspace resolve para o painel real de capacidade', async () => {
  const { resolvePcpWorkspacePanel } = await loadModule(workspaceModulePath, 'modelo de abas do PCP')

  assert.equal(resolvePcpWorkspacePanel('central'), 'cockpit')
  assert.equal(resolvePcpWorkspacePanel('capacidade'), 'capacity')
  assert.equal(resolvePcpWorkspacePanel('fichas'), 'sheets')
  assert.equal(resolvePcpWorkspacePanel('apontamento'), 'production')
  assert.equal(resolvePcpWorkspacePanel('desconhecida'), 'cockpit')
})

