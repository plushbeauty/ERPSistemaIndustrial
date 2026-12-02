/**
 * @DATA_REVISAO_APROVACAO: 2026-11-29
 * @REVISAO: REV-DASHBOARD-CONTRATO-METRICAS-20261129-02
 * @ALTERACOES: cobre fuso, períodos, ausência, OEE estrito, desempenho acima de 100% e apontamentos na fronteira da janela.
 * @STATUS_APROVACAO: PENDENTE_VALIDACAO
 */
import test from 'node:test'
import assert from 'node:assert/strict'

import {
  buildSevenDayWindow,
  calculateOee,
  dateKeyInTimeZone,
  isCancelledProductionStatus,
  isFinalProductionStatus,
  summarizeMachinePerformance,
  summarizePendingPieces,
  summarizeStopsByDay,
} from '../src/lib/dashboardMetrics.ts'

const NOW = new Date('2026-11-29T12:00:00.000Z')

test('deriva o dia operacional no fuso informado, sem usar o relógio do navegador', () => {
  assert.equal(dateKeyInTimeZone(new Date('2026-11-29T01:30:00.000Z'), 'America/Sao_Paulo'), '2026-11-28')
  assert.equal(dateKeyInTimeZone(new Date('2026-11-29T01:30:00.000Z'), 'UTC'), '2026-11-29')
  assert.equal(dateKeyInTimeZone(new Date('inválido'), 'UTC'), null)
})

test('gera exatamente os últimos sete dias operacionais ancorados no relógio do servidor', () => {
  const period = buildSevenDayWindow(NOW, 'America/Sao_Paulo')
  assert.equal(period.days.length, 7)
  assert.equal(period.days[0].key, '2026-11-23')
  assert.equal(period.days[6].key, '2026-11-29')
  assert.equal(period.todayKey, '2026-11-29')
})

test('normaliza acentos e reconhece estados finais e cancelamentos reais', () => {
  assert.equal(isFinalProductionStatus('CONCLUÍDO'), true)
  assert.equal(isFinalProductionStatus('encerrada'), true)
  assert.equal(isFinalProductionStatus('parcial'), false)
  assert.equal(isCancelledProductionStatus('Cancelada'), true)
  assert.equal(isCancelledProductionStatus('parcial'), false)
})

test('não conta programações concluídas ou canceladas como peças pendentes', () => {
  const result = summarizePendingPieces([
    { status: 'em_producao', fim_planejado: '2026-11-29T10:00:00.000Z', quantidade_planejada: 100, quantidade_produzida: 40 },
    { status: 'parcial', fim_planejado: '2026-11-30T10:00:00.000Z', quantidade_planejada: 50, quantidade_produzida: 10 },
    { status: 'concluída', fim_planejado: '2026-11-28T10:00:00.000Z', quantidade_planejada: 999, quantidade_produzida: 0 },
    { status: 'cancelada', fim_planejado: '2026-11-28T10:00:00.000Z', quantidade_planejada: 999, quantidade_produzida: 0 },
  ], NOW)
  assert.equal(result.overdue, 60)
  assert.equal(result.onTime, 40)
})

test('agrupa paradas somente nos sete dias e divide intervalos na meia-noite', () => {
  const period = buildSevenDayWindow(NOW, 'UTC')
  const result = summarizeStopsByDay([
    { inicio: '2026-11-28T23:00:00.000Z', fim: '2026-11-29T01:00:00.000Z' },
    { inicio: '2026-11-01T10:00:00.000Z', fim: '2026-11-01T12:00:00.000Z' },
  ], period)
  assert.deepEqual(result.map(({ day, hours }) => ({ day, hours })), [
    { day: '2026-11-28', hours: 1 },
    { day: '2026-11-29', hours: 1 },
  ])
})

test('OEE não é declarado quando a cobertura das consultas é parcial', () => {
  const period = buildSevenDayWindow(NOW, 'UTC')
  const result = calculateOee({
    period: { start: period.start, end: NOW },
    timeZone: 'UTC',
    calendar: { dias_trabalho: ['dom'], horario_inicio_jornada: '00:00', horario_fim_jornada: '23:59' },
    programs: [],
    pointings: [],
    stops: [],
    products: [],
    complete: { programs: false, pointings: true, stops: true, products: true },
  })
  assert.equal(result.oee, null)
  assert.ok(result.reasons.some((reason) => reason.includes('programações')))
})

test('OEE usa ciclo ideal, cavidades, mesma máquina e desconta paradas do tempo de execução', () => {
  const period = buildSevenDayWindow(NOW, 'UTC')
  const result = calculateOee({
    period: { start: period.start, end: NOW },
    timeZone: 'UTC',
    calendar: { dias_trabalho: ['dom'], horario_inicio_jornada: '00:00', horario_fim_jornada: '23:59' },
    programs: [{
      id: 'programa-1', ordem_producao_id: 'op-1', maquina_id: 'maquina-1', produto_id: 'produto-1',
      inicio_planejado: '2026-11-29T00:00:00.000Z', fim_planejado: '2026-11-29T10:00:00.000Z',
      quantidade_planejada: 720, quantidade_produzida: 720, quantidade_refugada: 0,
      status: 'em_producao', ciclo_seg: 60, cavidades_ativas: 2,
    }],
    pointings: [{
      id: 'apontamento-1', ordem_producao_id: 'op-1', maquina_id: 'maquina-1',
      quantidade_planejada: 720, quantidade_boa: 720, quantidade_refugada: 0,
      inicio_em: '2026-11-29T00:00:00.000Z', fim_em: '2026-11-29T08:00:00.000Z',
    }],
    stops: [{ maquina_id: 'maquina-1', inicio: '2026-11-29T04:00:00.000Z', fim: '2026-11-29T06:00:00.000Z', status: 'FECHADA' }],
    products: [{ id: 'produto-1', tempo_ciclo_padrao: null }],
    complete: { programs: true, pointings: true, stops: true, products: true },
  })
  assert.equal(result.availability, 80)
  assert.equal(result.performance, 100)
  assert.equal(result.quality, 100)
  assert.equal(result.oee, 80)
})

test('OEE não inventa cavidades nem aceita apontamentos sobrepostos', () => {
  const period = buildSevenDayWindow(NOW, 'UTC')
  const base = {
    period: { start: period.start, end: NOW },
    timeZone: 'UTC',
    calendar: { dias_trabalho: ['dom'], horario_inicio_jornada: '00:00', horario_fim_jornada: '23:59' },
    programs: [{
      id: 'programa-1', ordem_producao_id: 'op-1', maquina_id: 'maquina-1', produto_id: 'produto-1',
      inicio_planejado: '2026-11-29T00:00:00.000Z', fim_planejado: '2026-11-29T10:00:00.000Z',
      quantidade_planejada: 720, quantidade_produzida: 720, quantidade_refugada: 0,
      status: 'em_producao', ciclo_seg: 60, cavidades_ativas: null,
    }],
    pointings: [{
      id: 'apontamento-1', ordem_producao_id: 'op-1', maquina_id: 'maquina-1',
      quantidade_planejada: 720, quantidade_boa: 720, quantidade_refugada: 0,
      inicio_em: '2026-11-29T00:00:00.000Z', fim_em: '2026-11-29T08:00:00.000Z',
    }],
    stops: [],
    products: [{ id: 'produto-1', tempo_ciclo_padrao: 60 }],
    complete: { programs: true, pointings: true, stops: true, products: true },
  }
  const missingCavities = calculateOee(base)
  assert.equal(missingCavities.oee, null)
  assert.ok(missingCavities.reasons.some((reason) => reason.includes('cavidades')))

  const overlapping = calculateOee({
    ...base,
    programs: [{ ...base.programs[0], cavidades_ativas: 2 }],
    pointings: [base.pointings[0], { ...base.pointings[0], id: 'apontamento-2', inicio_em: '2026-11-29T04:00:00.000Z' }],
  })
  assert.equal(overlapping.oee, null)
  assert.ok(overlapping.reasons.some((reason) => reason.includes('sobrepostos')))
})

test('desempenho por máquina sem apontamento é ausência, não zero', () => {
  const result = summarizeMachinePerformance({
    machines: [{ id: 'maquina-1', codigo: 'INJ-01' }],
    pointings: [],
    programs: [],
    products: [],
    period: { start: NOW, end: NOW },
    timeZone: 'UTC',
  })
  assert.equal(result[0].performance, null)
})

test('desempenho acima de 100% não é apresentado como indicador válido', () => {
  const period = buildSevenDayWindow(NOW, 'UTC')
  const result = summarizeMachinePerformance({
    machines: [{ id: 'maquina-1', codigo: 'INJ-01' }],
    programs: [{
      id: 'programa-1', ordem_producao_id: 'op-1', maquina_id: 'maquina-1', produto_id: 'produto-1',
      inicio_planejado: '2026-11-29T00:00:00.000Z', fim_planejado: '2026-11-29T10:00:00.000Z',
      quantidade_planejada: 720, quantidade_produzida: 720, quantidade_refugada: 0,
      status: 'em_producao', ciclo_seg: 60, cavidades_ativas: 2,
    }],
    pointings: [{
      id: 'apontamento-1', ordem_producao_id: 'op-1', maquina_id: 'maquina-1',
      quantidade_planejada: 720, quantidade_boa: 720, quantidade_refugada: 0,
      inicio_em: '2026-11-29T00:00:00.000Z', fim_em: '2026-11-29T01:00:00.000Z',
    }],
    products: [{ id: 'produto-1', tempo_ciclo_padrao: null }],
    period: { start: period.start, end: NOW },
    timeZone: 'UTC',
    stops: [],
  })
  assert.equal(result[0].performance, null)
})

test('apontamento que cruza o início da janela não invalida os demais apontamentos da máquina', () => {
  const period = buildSevenDayWindow(NOW, 'UTC')
  const program = {
    id: 'programa-1', ordem_producao_id: 'op-1', maquina_id: 'maquina-1', produto_id: 'produto-1',
    inicio_planejado: '2026-11-29T00:00:00.000Z', fim_planejado: '2026-11-29T10:00:00.000Z',
    quantidade_planejada: 720, quantidade_produzida: 720, quantidade_refugada: 0,
    status: 'em_producao', ciclo_seg: 60, cavidades_ativas: 2,
  }
  const result = summarizeMachinePerformance({
    machines: [{ id: 'maquina-1', codigo: 'INJ-01' }],
    programs: [program],
    pointings: [{
      id: 'apontamento-anterior', ordem_producao_id: 'op-1', maquina_id: 'maquina-1',
      quantidade_planejada: 60, quantidade_boa: 60, quantidade_refugada: 0,
      inicio_em: '2026-11-22T23:30:00.000Z', fim_em: '2026-11-23T00:30:00.000Z',
    }, {
      id: 'apontamento-valido', ordem_producao_id: 'op-1', maquina_id: 'maquina-1',
      quantidade_planejada: 120, quantidade_boa: 120, quantidade_refugada: 0,
      inicio_em: '2026-11-29T02:00:00.000Z', fim_em: '2026-11-29T03:00:00.000Z',
    }],
    products: [{ id: 'produto-1', tempo_ciclo_padrao: null }],
    period: { start: period.start, end: NOW },
    timeZone: 'UTC',
    stops: [],
  })
  assert.equal(result[0].performance, 100)
})

test('OEE não é habilitado por um fuso técnico sem validação empresarial', () => {
  const period = buildSevenDayWindow(NOW, 'UTC')
  const result = calculateOee({
    period: { start: period.start, end: NOW },
    timeZone: 'UTC',
    timeZoneValidated: false,
    calendar: { dias_trabalho: ['dom'], horario_inicio_jornada: '00:00', horario_fim_jornada: '23:59' },
    programs: [{
      id: 'programa-1', ordem_producao_id: 'op-1', maquina_id: 'maquina-1', produto_id: 'produto-1',
      inicio_planejado: '2026-11-29T00:00:00.000Z', fim_planejado: '2026-11-29T10:00:00.000Z',
      quantidade_planejada: 720, quantidade_produzida: 720, quantidade_refugada: 0,
      status: 'em_producao', ciclo_seg: 60, cavidades_ativas: 2,
    }],
    pointings: [{
      id: 'apontamento-1', ordem_producao_id: 'op-1', maquina_id: 'maquina-1',
      quantidade_planejada: 720, quantidade_boa: 720, quantidade_refugada: 0,
      inicio_em: '2026-11-29T00:00:00.000Z', fim_em: '2026-11-29T08:00:00.000Z',
    }],
    stops: [],
    products: [{ id: 'produto-1', tempo_ciclo_padrao: null }],
    complete: { programs: true, pointings: true, stops: true, products: true },
  })
  assert.equal(result.oee, null)
  assert.ok(result.reasons.some((reason) => reason.includes('Fuso horário operacional não validado')))
  assert.ok(result.reasons.every((reason) => !reason.includes('Calendário produtivo não configurado')))
})

test('OEE acima de 100% é recusado em vez de exibido como válido', () => {
  const period = buildSevenDayWindow(NOW, 'UTC')
  const result = calculateOee({
    period: { start: period.start, end: NOW },
    timeZone: 'UTC',
    calendar: { dias_trabalho: ['dom'], horario_inicio_jornada: '00:00', horario_fim_jornada: '23:59' },
    programs: [{
      id: 'programa-1', ordem_producao_id: 'op-1', maquina_id: 'maquina-1', produto_id: 'produto-1',
      inicio_planejado: '2026-11-29T00:00:00.000Z', fim_planejado: '2026-11-29T10:00:00.000Z',
      quantidade_planejada: 720, quantidade_produzida: 720, quantidade_refugada: 0,
      status: 'em_producao', ciclo_seg: 60, cavidades_ativas: 2,
    }],
    pointings: [{
      id: 'apontamento-1', ordem_producao_id: 'op-1', maquina_id: 'maquina-1',
      quantidade_planejada: 720, quantidade_boa: 720, quantidade_refugada: 0,
      inicio_em: '2026-11-29T00:00:00.000Z', fim_em: '2026-11-29T01:00:00.000Z',
    }],
    stops: [],
    products: [{ id: 'produto-1', tempo_ciclo_padrao: null }],
    complete: { programs: true, pointings: true, stops: true, products: true },
  })
  assert.equal(result.oee, null)
  assert.ok(result.reasons.some((reason) => reason.includes('acima de 100%')))
})

