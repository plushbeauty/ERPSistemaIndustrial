/*
@REVISAO: REV-PCP-COCKPIT-20261129-01
@DATA_REVISAO: 2026-11-29
@ALTERACOES: calcula atraso, capacidade e visão integrada sem converter ou inventar contratos de programação.
@STATUS_APROVACAO: PENDENTE_VALIDACAO
*/
export type PcpOrder = {
  id: string
  numero_op: string
  produto_id: string | null
  maquina_id?: string | null
  quantidade: number
  status: string
  data_prevista?: string | null
  tempo_estimado_horas?: number | null
}

export type PcpMachine = {
  id: string
  codigo: string
  nome: string
  status: string | null
  horas_capacidade_dia: number | null
  dias_trabalho_semana: number | null
}

export type PcpProgram = {
  id: string
  ordem_producao_id: string | null
  maquina_id: string | null
  inicio_planejado: string
  fim_planejado: string
  status: string
}

export type PcpAgenda = {
  id: string
  ordem_producao_id: string | null
  maquina_id: string | null
  data_hora_inicio: string
  data_hora_fim: string
  status: string
}

export type PcpEntry = {
  id: string
  ordem_producao_id: string | null
  maquina_id: string | null
  processo_id?: string | null
  inicio_em: string
  fim_em?: string | null
  quantidade_boa: number | null
  quantidade_refugada: number | null
}

export type PcpCapacityRow = PcpMachine & {
  capacidadeSemanal: number | null
  cargaHoras: number
  ocupacao: number | null
  livreHoras: number | null
  opsAtivas: number
}

const normalizeStatus = (value: string) => String(value ?? '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .trim()
  .toUpperCase()
  .replace(/[\s-]+/g, '_')

const closedStatuses = new Set(['CONCLUIDA', 'CONCLUIDO', 'FINALIZADA', 'FINALIZADO', 'CANCELADA', 'CANCELADO'])

export function isClosedPcpStatus(value: string): boolean {
  const status = normalizeStatus(value)
  return closedStatuses.has(status) || status.includes('CONCLU') || status.includes('FINALIZ') || status.includes('CANCEL')
}

function dayNumber(value: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const parsed = new Date(Date.UTC(year, month - 1, day))
  if (parsed.getUTCFullYear() !== year || parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== day) return null
  return Math.floor(parsed.getTime() / 86400000)
}

export function classifyPcpOrder(order: Pick<PcpOrder, 'status' | 'data_prevista'>, now: Date) {
  const status = normalizeStatus(order.status)
  if (status.includes('CANCEL')) return { code: 'CANCELADA', label: 'Cancelada', diasAtraso: 0 }
  if (status.includes('CONCLU') || status.includes('FINALIZ')) return { code: 'CONCLUIDA', label: 'Concluída', diasAtraso: 0 }
  const due = order.data_prevista ? dayNumber(order.data_prevista) : null
  const today = dayNumber(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`)
  if (due === null || today === null) return { code: 'SEM_DATA', label: 'Sem data', diasAtraso: 0 }
  if (due < today) return { code: 'ATRASADA', label: 'Atrasada', diasAtraso: today - due }
  return { code: 'NO_PRAZO', label: 'No prazo', diasAtraso: 0 }
}

export function buildPcpCapacityRows(machines: PcpMachine[], orders: PcpOrder[]): PcpCapacityRow[] {
  return machines.map(machine => {
    const assigned = orders.filter(order => order.maquina_id === machine.id)
    const activeOrders = assigned.filter(order => !isClosedPcpStatus(order.status))
    const cargaHoras = activeOrders.reduce((sum, order) => {
      const hours = Number(order.tempo_estimado_horas ?? 0)
      return sum + (Number.isFinite(hours) ? Math.max(0, hours) : 0)
    }, 0)
    const hours = Number(machine.horas_capacidade_dia)
    const days = Number(machine.dias_trabalho_semana)
    const valid = machine.horas_capacidade_dia !== null && Number.isFinite(hours) && hours > 0 && hours <= 24 &&
      machine.dias_trabalho_semana !== null && Number.isInteger(days) && days >= 1 && days <= 7
    const capacidadeSemanal = valid ? hours * days : null
    const ocupacao = capacidadeSemanal !== null && capacidadeSemanal > 0 ? Math.round(cargaHoras / capacidadeSemanal * 100) : null
    return {
      ...machine,
      capacidadeSemanal,
      cargaHoras,
      ocupacao,
      livreHoras: capacidadeSemanal === null ? null : capacidadeSemanal - cargaHoras,
      opsAtivas: activeOrders.length,
    }
  })
}

export type PcpTimelineRow = {
  id: string
  source: 'PROGRAMACAO' | 'AGENDA'
  ordemProducaoId: string | null
  maquinaId: string | null
  start: string
  end: string
  status: string
  durationHours: number
}

export function buildPcpTimeline(programs: PcpProgram[], agenda: PcpAgenda[]): PcpTimelineRow[] {
  const rows: PcpTimelineRow[] = [
    ...programs.map(program => ({
      id: program.id,
      source: 'PROGRAMACAO' as const,
      ordemProducaoId: program.ordem_producao_id,
      maquinaId: program.maquina_id,
      start: program.inicio_planejado,
      end: program.fim_planejado,
      status: program.status,
      durationHours: Math.max(0, (Date.parse(program.fim_planejado) - Date.parse(program.inicio_planejado)) / 3600000),
    })),
    ...agenda.map(slot => ({
      id: slot.id,
      source: 'AGENDA' as const,
      ordemProducaoId: slot.ordem_producao_id,
      maquinaId: slot.maquina_id,
      start: slot.data_hora_inicio,
      end: slot.data_hora_fim,
      status: slot.status,
      durationHours: Math.max(0, (Date.parse(slot.data_hora_fim) - Date.parse(slot.data_hora_inicio)) / 3600000),
    })),
  ]
  return rows
    .filter(row => Number.isFinite(Date.parse(row.start)) && Number.isFinite(Date.parse(row.end)) && Date.parse(row.end) >= Date.parse(row.start))
    .sort((left, right) => Date.parse(left.start) - Date.parse(right.start) || left.id.localeCompare(right.id))
}

export function summarizePcpCockpit(input: {
  orders: PcpOrder[]
  machines: PcpMachine[]
  programs: PcpProgram[]
  agenda: PcpAgenda[]
  entries: PcpEntry[]
  now: Date
}) {
  const capacityRows = buildPcpCapacityRows(input.machines, input.orders)
  const comparableRows = capacityRows.filter(row => row.capacidadeSemanal !== null)
  const totalCapacity = comparableRows.reduce((sum, row) => sum + (row.capacidadeSemanal ?? 0), 0)
  const comparableLoad = comparableRows.reduce((sum, row) => sum + row.cargaHoras, 0)
  return {
    opsAbertas: input.orders.filter(order => !isClosedPcpStatus(order.status)).length,
    opsAtrasadas: input.orders.filter(order => classifyPcpOrder(order, input.now).code === 'ATRASADA').length,
    programacoes: input.programs.length + input.agenda.length,
    apontamentos: input.entries.length,
    capacidadeConfigurada: comparableRows.length,
    maquinasCadastradas: input.machines.length,
    ocupacaoGlobal: totalCapacity > 0 ? Math.round(comparableLoad / totalCapacity * 100) : null,
  }
}

