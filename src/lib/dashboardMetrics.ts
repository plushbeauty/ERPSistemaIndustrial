/**
 * @DATA_REVISAO_APROVACAO: 2026-11-29
 * @REVISAO: REV-DASHBOARD-CONTRATO-METRICAS-20261129-02
 * @ALTERACOES: métricas com fuso explícito, validação empresarial do fuso, recusa de desempenho/OEE acima de 100% e fronteira da janela sem rateamento.
 * @STATUS_APROVACAO: PENDENTE_VALIDACAO
 */

export type PeriodRange = { start: Date; end: Date }

export type DashboardDay = { key: string; label: string }

export type DashboardPeriod = PeriodRange & {
  todayKey: string
  timeZone: string
  days: DashboardDay[]
}

export type ProductionProgram = {
  id: string
  ordem_producao_id?: string | null
  maquina_id?: string | null
  produto_id?: string | null
  inicio_planejado: string | Date
  fim_planejado: string | Date
  quantidade_planejada?: number | string | null
  quantidade_produzida?: number | string | null
  quantidade_refugada?: number | string | null
  status?: string | null
  ciclo_seg?: number | string | null
  cavidades_ativas?: number | string | null
  setup_min?: number | string | null
}

export type ProductionPointing = {
  id: string
  ordem_producao_id?: string | null
  maquina_id?: string | null
  quantidade_planejada?: number | string | null
  quantidade_boa?: number | string | null
  quantidade_refugada?: number | string | null
  inicio_em?: string | Date | null
  fim_em?: string | Date | null
  criado_em?: string | Date | null
}

export type ProductionStop = {
  id?: string
  maquina_id?: string | null
  ordem_producao_id?: string | null
  inicio?: string | Date | null
  fim?: string | Date | null
  status?: string | null
}

export type ProductionProduct = {
  id: string
  tempo_ciclo_padrao?: number | string | null
}

export type WorkCalendar = {
  dias_trabalho: string[]
  horario_inicio_jornada: string
  horario_fim_jornada: string
}

export type OeeResult = {
  availability: number | null
  performance: number | null
  quality: number | null
  oee: number | null
  reasons: string[]
}

type ZonedParts = {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  second: number
}

type Interval = { start: number; end: number }

type PreparedProgram = {
  source: ProductionProgram
  interval: Interval
  workIntervals: Interval[]
  cycleSeconds: number | null
  cavities: number | null
}

const formatters = new Map<string, Intl.DateTimeFormat>()
const ACCENT_STRIP = /[\u0300-\u036f]/g
const FINAL_STATUSES = new Set([
  'concluida', 'concluido', 'encerrada', 'encerrado', 'finalizada', 'finalizado',
  'fechada', 'fechado', 'completa', 'completo',
])
const CANCELLED_STATUSES = new Set(['cancelada', 'cancelado', 'canceladas', 'cancelados'])
const WEEKDAYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab']

function normalizeStatus(value: unknown): string {
  return String(value ?? '')
    .normalize('NFD')
    .replace(ACCENT_STRIP, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_')
}

function finiteNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

function timestamp(value: string | Date | null | undefined): number | null {
  if (value === null || value === undefined || value === '') return null
  const parsed = value instanceof Date ? value.getTime() : new Date(value).getTime()
  return Number.isFinite(parsed) ? parsed : null
}

function zonedParts(date: Date, timeZone: string): ZonedParts | null {
  if (!Number.isFinite(date.getTime())) return null
  let formatter = formatters.get(timeZone)
  if (!formatter) {
    try {
      formatter = new Intl.DateTimeFormat('en-US', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23',
      })
    } catch {
      return null
    }
    formatters.set(timeZone, formatter)
  }

  try {
    const values = new Map<string, number>()
    for (const part of formatter.formatToParts(date)) {
      if (part.type !== 'literal') values.set(part.type, Number(part.value))
    }
    const required = (key: string): number | null => {
      const value = values.get(key)
      return value !== undefined && Number.isFinite(value) ? value : null
    }
    const year = required('year')
    const month = required('month')
    const day = required('day')
    const hour = required('hour')
    const minute = required('minute')
    const second = required('second')
    if (year === null || month === null || day === null || hour === null || minute === null || second === null) return null
    return { year, month, day, hour, minute, second }
  } catch {
    return null
  }
}

function utcMillis(parts: ZonedParts): number {
  return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second)
}

function instantFromZonedParts(parts: ZonedParts, timeZone: string): number | null {
  const target = utcMillis(parts)
  let guess = target
  const visited = new Set<number>()
  for (let attempt = 0; attempt < 6; attempt++) {
    if (visited.has(guess)) return null
    visited.add(guess)
    const actual = zonedParts(new Date(guess), timeZone)
    if (!actual) return null
    const actualMillis = utcMillis(actual)
    if (actualMillis === target) return guess
    guess += target - actualMillis
  }
  return null
}

function keyParts(key: string): ZonedParts | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key)
  if (!match) return null
  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
    hour: 0,
    minute: 0,
    second: 0,
  }
}

function keyFromUtcDate(date: Date): string {
  const year = String(date.getUTCFullYear()).padStart(4, '0')
  const month = String(date.getUTCMonth() + 1).padStart(2, '0')
  const day = String(date.getUTCDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function addCalendarDays(key: string, amount: number): string | null {
  const parts = keyParts(key)
  if (!parts) return null
  const shifted = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + amount))
  return Number.isFinite(shifted.getTime()) ? keyFromUtcDate(shifted) : null
}

function startOfDay(key: string, timeZone: string): number | null {
  const parts = keyParts(key)
  return parts ? instantFromZonedParts(parts, timeZone) : null
}

function parseClock(value: string): { hour: number; minute: number; second: number } | null {
  const match = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(value.trim())
  if (!match) return null
  const hour = Number(match[1])
  const minute = Number(match[2])
  const second = Number(match[3] ?? 0)
  if (hour > 23 || minute > 59 || second > 59) return null
  return { hour, minute, second }
}

function intersection(a: Interval, b: Interval): Interval | null {
  const start = Math.max(a.start, b.start)
  const end = Math.min(a.end, b.end)
  return end > start ? { start, end } : null
}

function duration(interval: Interval | null): number {
  return interval ? Math.max(0, interval.end - interval.start) : 0
}

function intersectionDuration(intervals: Interval[], others: Interval[]): number {
  let total = 0
  for (const interval of intervals) {
    for (const other of others) total += duration(intersection(interval, other))
  }
  return total
}

function mergeIntervals(intervals: Interval[]): Interval[] {
  const sorted = intervals
    .filter(interval => interval.end > interval.start)
    .sort((a, b) => a.start - b.start || a.end - b.end)
  const merged: Interval[] = []
  for (const interval of sorted) {
    const previous = merged[merged.length - 1]
    if (previous && interval.start <= previous.end) {
      previous.end = Math.max(previous.end, interval.end)
    } else {
      merged.push({ ...interval })
    }
  }
  return merged
}

function hasOverlap(intervals: Interval[]): boolean {
  const sorted = [...intervals].sort((a, b) => a.start - b.start || a.end - b.end)
  return sorted.some((interval, index) => index > 0 && interval.start < sorted[index - 1].end)
}

function overlapsPeriod(interval: Interval, period: PeriodRange): boolean {
  return interval.start < period.end.getTime() && interval.end > period.start.getTime()
}

function cycleForProgram(program: ProductionProgram, products: Map<string, ProductionProduct>): number | null {
  const programmed = finiteNumber(program.ciclo_seg)
  if (programmed !== null && programmed > 0) return programmed
  const product = program.produto_id ? products.get(program.produto_id) : undefined
  const standard = finiteNumber(product?.tempo_ciclo_padrao)
  return standard !== null && standard > 0 ? standard : null
}

function cavitiesForProgram(program: ProductionProgram): number | null {
  const cavities = finiteNumber(program.cavidades_ativas)
  return cavities !== null && cavities > 0 ? cavities : null
}

function matchingProgram(pointing: ProductionPointing, interval: Interval, programs: PreparedProgram[]): PreparedProgram | null {
  if (!pointing.ordem_producao_id || !pointing.maquina_id) return null
  const matches = programs.filter(program =>
    program.source.ordem_producao_id === pointing.ordem_producao_id
    && program.source.maquina_id === pointing.maquina_id
    && interval.start >= program.interval.start
    && interval.end <= program.interval.end
  )
  return matches.length === 1 ? matches[0] : null
}

function workIntervals(programInterval: Interval, calendar: WorkCalendar, timeZone: string): Interval[] | null {
  const startKey = dateKeyInTimeZone(new Date(programInterval.start), timeZone)
  const endKey = dateKeyInTimeZone(new Date(Math.max(programInterval.start, programInterval.end - 1)), timeZone)
  const startClock = parseClock(calendar.horario_inicio_jornada)
  const endClock = parseClock(calendar.horario_fim_jornada)
  if (!startKey || !endKey || !startClock || !endClock || endClock.hour * 3600 + endClock.minute * 60 + endClock.second <= startClock.hour * 3600 + startClock.minute * 60 + startClock.second) return null

  const workdays = new Set(calendar.dias_trabalho.map(day => normalizeStatus(day).slice(0, 3)))
  const intervals: Interval[] = []
  let key = startKey
  for (let guard = 0; guard < 370 && key; guard++) {
    const parts = keyParts(key)
    if (!parts) return null
    const weekday = WEEKDAYS[new Date(Date.UTC(parts.year, parts.month - 1, parts.day)).getUTCDay()]
    if (workdays.has(weekday)) {
      const start = instantFromZonedParts({ ...parts, ...startClock }, timeZone)
      const end = instantFromZonedParts({ ...parts, ...endClock }, timeZone)
      if (start === null || end === null || end <= start) return null
      const clipped = intersection(programInterval, { start, end })
      if (clipped) intervals.push(clipped)
    }
    if (key === endKey) break
    key = addCalendarDays(key, 1) ?? ''
  }
  return key === endKey ? mergeIntervals(intervals) : null
}

export function dateKeyInTimeZone(date: Date, timeZone: string): string | null {
  const parts = zonedParts(date, timeZone)
  if (!parts) return null
  return `${String(parts.year).padStart(4, '0')}-${String(parts.month).padStart(2, '0')}-${String(parts.day).padStart(2, '0')}`
}

export function buildSevenDayWindow(now: Date, timeZone: string): DashboardPeriod | null {
  const todayKey = dateKeyInTimeZone(now, timeZone)
  if (!todayKey || !Number.isFinite(now.getTime())) return null
  const firstKey = addCalendarDays(todayKey, -6)
  const start = firstKey ? startOfDay(firstKey, timeZone) : null
  if (!firstKey || start === null) return null

  const labelFormatter = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', timeZone })
  const days: DashboardDay[] = []
  let key = firstKey
  for (let index = 0; index < 7; index++) {
    const parts = keyParts(key)
    const noon = parts ? instantFromZonedParts({ ...parts, hour: 12, minute: 0, second: 0 }, timeZone) : null
    if (noon === null) return null
    days.push({ key, label: labelFormatter.format(new Date(noon)).replace('.', '') })
    key = addCalendarDays(key, 1) ?? ''
  }
  return { start: new Date(start), end: new Date(now.getTime()), todayKey, timeZone, days }
}

export function isFinalProductionStatus(status: string): boolean {
  return FINAL_STATUSES.has(normalizeStatus(status))
}

export function isCancelledProductionStatus(status: string): boolean {
  return CANCELLED_STATUSES.has(normalizeStatus(status))
}

export function summarizePendingPieces(programs: ProductionProgram[], now: Date): { overdue: number; onTime: number } {
  let overdue = 0
  let onTime = 0
  const nowMillis = now.getTime()
  if (!Number.isFinite(nowMillis)) return { overdue, onTime }

  for (const program of programs) {
    if (isCancelledProductionStatus(String(program.status ?? '')) || isFinalProductionStatus(String(program.status ?? ''))) continue
    const due = timestamp(program.fim_planejado)
    const planned = finiteNumber(program.quantidade_planejada)
    const produced = finiteNumber(program.quantidade_produzida)
    if (due === null || planned === null || produced === null || planned < 0 || produced < 0) continue
    const pending = Math.max(0, planned - produced)
    if (pending <= 0) continue
    if (due < nowMillis) overdue += pending
    else onTime += pending
  }
  return { overdue, onTime }
}

export function summarizeStopsByDay(stops: ProductionStop[], period: DashboardPeriod): Array<{ day: string; hours: number }> {
  const totals = new Map<string, number>()
  const periodStart = period.start.getTime()
  const periodEnd = period.end.getTime()
  if (!Number.isFinite(periodStart) || !Number.isFinite(periodEnd) || periodEnd <= periodStart) return []

  for (const stop of stops) {
    if (isCancelledProductionStatus(String(stop.status ?? ''))) continue
    const start = timestamp(stop.inicio)
    const end = timestamp(stop.fim)
    if (start === null || end === null || end <= start) continue
    let cursor = Math.max(start, periodStart)
    const clippedEnd = Math.min(end, periodEnd)
    while (cursor < clippedEnd) {
      const day = dateKeyInTimeZone(new Date(cursor), period.timeZone)
      const parts = day ? keyParts(day) : null
      const nextDay = parts && day ? startOfDay(addCalendarDays(day, 1) ?? '', period.timeZone) : null
      if (!day || nextDay === null || nextDay <= cursor) break
      const segmentEnd = Math.min(clippedEnd, nextDay)
      totals.set(day, (totals.get(day) ?? 0) + (segmentEnd - cursor) / 3600000)
      cursor = segmentEnd
    }
  }

  return Array.from(totals.entries())
    .filter(([, hours]) => hours > 0)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([day, hours]) => ({ day, hours: Number(hours.toFixed(6)) }))
}

function emptyOee(reasons: string[]): OeeResult {
  return { availability: null, performance: null, quality: null, oee: null, reasons }
}

export function calculateOee(input: {
  period: PeriodRange
  timeZone: string
  timeZoneValidated?: boolean
  calendar: WorkCalendar | null
  programs: ProductionProgram[]
  pointings: ProductionPointing[]
  stops: ProductionStop[]
  products: ProductionProduct[]
  complete: { programs: boolean; pointings: boolean; stops: boolean; products: boolean }
}): OeeResult {
  const reasons: string[] = []
  const periodStart = input.period.start.getTime()
  const periodEnd = input.period.end.getTime()
  if (!Number.isFinite(periodStart) || !Number.isFinite(periodEnd) || periodEnd <= periodStart) reasons.push('Período de apuração inválido.')
  if (!dateKeyInTimeZone(input.period.start, input.timeZone)) reasons.push('Fuso horário operacional inválido.')
  const timeZoneValidated = input.timeZoneValidated !== false
  if (!timeZoneValidated) reasons.push('Fuso horário operacional não validado.')
  if (input.complete.programs !== true) reasons.push('Cobertura incompleta das programações.')
  if (input.complete.pointings !== true) reasons.push('Cobertura incompleta dos apontamentos.')
  if (input.complete.stops !== true) reasons.push('Cobertura incompleta das paradas.')
  if (input.complete.products !== true) reasons.push('Cobertura incompleta dos produtos.')
  if (timeZoneValidated && (!input.calendar || input.calendar.dias_trabalho.length === 0)) reasons.push('Calendário produtivo não configurado.')
  if (reasons.length > 0) return emptyOee(reasons)

  const period = { start: input.period.start, end: input.period.end }
  const products = new Map(input.products.map(product => [product.id, product]))
  const programs: PreparedProgram[] = []
  for (const program of input.programs) {
    if (isCancelledProductionStatus(String(program.status ?? ''))) continue
    const start = timestamp(program.inicio_planejado)
    const end = timestamp(program.fim_planejado)
    if (start === null || end === null || end <= start) {
      reasons.push('Programação com intervalo inválido.')
      continue
    }
    const interval = { start: Math.max(start, periodStart), end: Math.min(end, periodEnd) }
    if (!overlapsPeriod(interval, period)) continue
    if (!program.maquina_id || !program.ordem_producao_id) reasons.push('Programação sem máquina ou OP vinculada.')
    const intervals = workIntervals(interval, input.calendar as WorkCalendar, input.timeZone)
    if (!intervals || intervals.length === 0) reasons.push('Programação fora do calendário produtivo.')
    const cycleSeconds = cycleForProgram(program, products)
    const cavities = cavitiesForProgram(program)
    if (cycleSeconds === null) reasons.push('Ciclo ideal ausente para uma programação.')
    if (cavities === null) reasons.push('cavidades ativas ausentes para uma programação.')
    programs.push({ source: program, interval, workIntervals: intervals ?? [], cycleSeconds, cavities })
  }
  if (programs.length === 0) reasons.push('Nenhuma programação ativa no período.')

  const byMachine = new Map<string, Interval[]>()
  for (const program of programs) {
    const machine = program.source.maquina_id
    if (!machine) continue
    byMachine.set(machine, [...(byMachine.get(machine) ?? []), program.interval])
  }
  if (Array.from(byMachine.values()).some(hasOverlap)) reasons.push('Programações sobrepostas na mesma máquina.')

  const closedStops: Interval[] = []
  const openStops: ProductionStop[] = []
  for (const stop of input.stops) {
    if (isCancelledProductionStatus(String(stop.status ?? ''))) continue
    const start = timestamp(stop.inicio)
    const end = timestamp(stop.fim)
    const machine = stop.maquina_id
    const affectsProgram = Boolean(machine && start !== null && programs.some(program =>
      program.source.maquina_id === machine && start < program.interval.end
      && (end === null || end > program.interval.start)
    ))
    if (!affectsProgram) continue
    if (end === null || normalizeStatus(stop.status) === 'aberta') {
      openStops.push(stop)
      continue
    }
    if (start === null || end <= start) reasons.push('Parada com intervalo inválido.')
    else closedStops.push({ start, end })
  }
  if (openStops.length > 0) reasons.push('Paradas em aberto impedem apurar o tempo de execução.')

  const pointings: Array<{ source: ProductionPointing; interval: Interval }> = []
  for (const pointing of input.pointings) {
    const start = timestamp(pointing.inicio_em)
    const end = timestamp(pointing.fim_em)
    if (start === null || end === null || end <= start) {
      reasons.push('Apontamento em aberto ou com intervalo inválido.')
      continue
    }
    if (start < periodStart || end > periodEnd) reasons.push('Apontamento cruza os limites do período.')
    if (!pointing.maquina_id || !pointing.ordem_producao_id) reasons.push('Apontamento sem máquina ou OP vinculada.')
    pointings.push({ source: pointing, interval: { start, end } })
  }
  if (pointings.length === 0) reasons.push('Nenhum apontamento encerrado no período.')

  const pointingsByMachine = new Map<string, Interval[]>()
  for (const pointing of pointings) {
    const machine = pointing.source.maquina_id
    if (!machine) continue
    pointingsByMachine.set(machine, [...(pointingsByMachine.get(machine) ?? []), pointing.interval])
  }
  if (Array.from(pointingsByMachine.values()).some(hasOverlap)) reasons.push('Apontamentos sobrepostos na mesma máquina.')
  if (reasons.length > 0) return emptyOee(reasons)

  let plannedMs = 0
  let unavailableMs = 0
  for (const program of programs) {
    const programMs = program.workIntervals.reduce((sum, interval) => sum + duration(interval), 0)
    const stops = mergeIntervals(closedStops.filter(stop => stop.start < program.interval.end && stop.end > program.interval.start))
      .map(stop => intersection(stop, program.interval))
      .filter((stop): stop is Interval => stop !== null)
    const machineStops = mergeIntervals(stops)
    const stopMs = intersectionDuration(program.workIntervals, machineStops)
    const setupMinutes = finiteNumber(program.source.setup_min)
    if (setupMinutes !== null && setupMinutes < 0) return emptyOee(['Tempo de setup inválido.'])
    const setupMs = (setupMinutes ?? 0) * 60000
    if (stopMs + setupMs > programMs) return emptyOee(['Paradas e setup excedem o tempo programado.'])
    plannedMs += programMs
    unavailableMs += stopMs + setupMs
  }

  let idealMs = 0
  let runtimeMs = 0
  let totalGood = 0
  let totalRejected = 0
  for (const pointing of pointings) {
    const program = matchingProgram(pointing.source, pointing.interval, programs)
    if (!program || program.cycleSeconds === null || program.cavities === null) {
      reasons.push('Apontamento sem programação compatível no mesmo período e máquina.')
      continue
    }
    const coveredMs = intersectionDuration([pointing.interval], program.workIntervals)
    if (coveredMs !== duration(pointing.interval)) reasons.push('Apontamento fora do calendário produtivo.')
    const good = finiteNumber(pointing.source.quantidade_boa)
    const rejected = finiteNumber(pointing.source.quantidade_refugada)
    if (good === null || rejected === null || good < 0 || rejected < 0) {
      reasons.push('Quantidades inválidas no apontamento.')
      continue
    }
    const machineStops = mergeIntervals(closedStops
      .filter(stop => stop.start < pointing.interval.end && stop.end > pointing.interval.start)
      .map(stop => intersection(stop, pointing.interval))
      .filter((stop): stop is Interval => stop !== null))
    const stoppedMs = intersectionDuration([pointing.interval], machineStops)
    const runMs = duration(pointing.interval) - stoppedMs
    if (runMs <= 0 && good + rejected > 0) reasons.push('Apontamento produzindo durante todo o tempo de parada.')
    idealMs += (good + rejected) * program.cycleSeconds * 1000 / program.cavities
    runtimeMs += runMs
    totalGood += good
    totalRejected += rejected
  }
  if (reasons.length > 0 || plannedMs <= 0 || runtimeMs <= 0 || totalGood + totalRejected <= 0) {
    if (plannedMs <= 0) reasons.push('Tempo programado insuficiente para OEE.')
    if (runtimeMs <= 0) reasons.push('Tempo de execução insuficiente para OEE.')
    if (totalGood + totalRejected <= 0) reasons.push('Quantidade produzida insuficiente para OEE.')
    return emptyOee(reasons)
  }

  const availability = Math.max(0, (plannedMs - unavailableMs) / plannedMs * 100)
  const performance = idealMs / runtimeMs * 100
  if (performance > 100.000001) return emptyOee(['Desempenho ideal acima de 100%; revise ciclo ideal, cavidades e apontamentos.'])
  const quality = totalGood / (totalGood + totalRejected) * 100
  const oee = availability * performance * quality / 10000
  return { availability, performance, quality, oee, reasons }
}

export function summarizeMachinePerformance(input: {
  machines: Array<{ id: string; codigo: string }>
  pointings: ProductionPointing[]
  programs: ProductionProgram[]
  products: ProductionProduct[]
  period: PeriodRange
  timeZone: string
  stops?: ProductionStop[]
}): Array<{ maquina: string; performance: number | null }> {
  const periodStart = input.period.start.getTime()
  const periodEnd = input.period.end.getTime()
  if (!Number.isFinite(periodStart) || !Number.isFinite(periodEnd) || periodEnd <= periodStart || !dateKeyInTimeZone(input.period.start, input.timeZone)) {
    return input.machines.map(machine => ({ maquina: machine.codigo, performance: null }))
  }

  const products = new Map(input.products.map(product => [product.id, product]))
  const programs: PreparedProgram[] = []
  for (const program of input.programs) {
    if (isCancelledProductionStatus(String(program.status ?? ''))) continue
    const start = timestamp(program.inicio_planejado)
    const end = timestamp(program.fim_planejado)
    if (start === null || end === null || end <= start) continue
    const interval = { start: Math.max(start, periodStart), end: Math.min(end, periodEnd) }
    if (!overlapsPeriod(interval, { start: input.period.start, end: input.period.end })) continue
    programs.push({
      source: program,
      interval,
      workIntervals: [],
      cycleSeconds: cycleForProgram(program, products),
      cavities: cavitiesForProgram(program),
    })
  }

  return input.machines.map(machine => {
    const rows = input.pointings.filter(pointing => pointing.maquina_id === machine.id)
    if (rows.length === 0) return { maquina: machine.codigo, performance: null }
    const intervals: Interval[] = []
    let idealMs = 0
    let runtimeMs = 0
    let valid = true

    for (const pointing of rows) {
      const start = timestamp(pointing.inicio_em)
      const end = timestamp(pointing.fim_em)
      if (start === null || end === null || end <= start) {
        valid = false
        continue
      }
      // Quantidades não podem ser rateadas pelo recorte; a fronteira da janela não invalida as demais linhas.
      if (start < periodStart || end > periodEnd) continue
      const interval = { start, end }
      intervals.push(interval)
      const program = matchingProgram(pointing, interval, programs)
      const good = finiteNumber(pointing.quantidade_boa)
      const rejected = finiteNumber(pointing.quantidade_refugada)
      if (!program || program.cycleSeconds === null || program.cavities === null || good === null || rejected === null || good < 0 || rejected < 0) {
        valid = false
        continue
      }
      const stoppedMs = intersectionDuration([interval], mergeIntervals((input.stops ?? [])
        .filter(stop => !isCancelledProductionStatus(String(stop.status ?? '')) && stop.maquina_id === machine.id)
        .map(stop => ({ start: timestamp(stop.inicio), end: timestamp(stop.fim) }))
        .filter((stop): stop is { start: number; end: number } => stop.start !== null && stop.end !== null && stop.end > stop.start)
        .map(stop => intersection(stop, interval))
        .filter((stop): stop is Interval => stop !== null)))
      const runMs = duration(interval) - stoppedMs
      if (runMs <= 0 && good + rejected > 0) valid = false
      idealMs += (good + rejected) * program.cycleSeconds * 1000 / program.cavities
      runtimeMs += runMs
    }

    if (!valid || hasOverlap(intervals) || runtimeMs <= 0) return { maquina: machine.codigo, performance: null }
    const performance = idealMs / runtimeMs * 100
    return { maquina: machine.codigo, performance: performance > 100.000001 ? null : performance }
  })
}

