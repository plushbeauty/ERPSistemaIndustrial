/**
 * @DATA_REVISAO_APROVACAO: 2026-11-29
 * @REVISAO: REV-DASHBOARD-CONTRATO-METRICAS-20261129-02
 * @ALTERACOES: relógio vivo ancorado no servidor, recarga única na virada do dia, OEE sem fuso inventado e inspeções da fileira rotuladas como janela de sete dias UTC.
 * @STATUS_APROVACAO: PENDENTE_VALIDACAO
 * @REVISAO_ANTERIOR: REV-LIMITE-DE-LISTAGEM-VISIVEL-20261104-01; REV-EXEC-QUALIDADE-20261105-01; REV-HOME-PREMIUM-20261102-01
 * @AUTOR: FernandoSch
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity, AlertTriangle, BarChart3, Bell, CheckCircle, ClipboardCheck,
  ClipboardList, RefreshCw, ShieldCheck, Wrench,
} from 'lucide-react'
import {
  Bar, BarChart, CartesianGrid, Legend, Line, LineChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { supabase } from '../lib/supabaseClient'
import { relogioDoServidor } from '../lib/serverClock'
import { fetchCompleteRows, type CompleteRows } from '../lib/fetchCompleteRows'
import {
  buildSevenDayWindow,
  calculateOee,
  dateKeyInTimeZone,
  isCancelledProductionStatus,
  isFinalProductionStatus,
  summarizeMachinePerformance,
  summarizePendingPieces,
  summarizeStopsByDay,
  type DashboardPeriod,
  type ProductionPointing,
  type ProductionProgram,
  type ProductionStop,
  type WorkCalendar,
} from '../lib/dashboardMetrics'
import '../styles/home-premium-20261102.css'

type Props = { onNavigate: (route: string) => void }
type Machine = { id: string; codigo: string; nome: string; status: string }
type OP = { id: string; numero_op: string | number; produto_id: string | null; maquina_id: string | null; status: string; quantidade_planejada: number | null; quantidade: number | null; created_at: string | null }
type Product = { id: string; codigo: string | null; nome: string | null; tempo_ciclo_padrao?: number | string | null }
type Pointing = ProductionPointing
type Program = ProductionProgram
type Stop = ProductionStop
type Equipment = { id: string; codigo: string; descricao: string; status: string; proxima_calibracao: string | null; certificado_validade: string | null }
type Alert = { id: string; tipo: string | null; severidade: string | null; mensagem: string; status: string; created_at: string | null }
type Inspection = { id: string; ordem_producao_id: string | null; resultado: string | null; quantidade_inspecionada: number | null; quantidade_aprovada: number | null; quantidade_reprovada: number | null; created_at: string | null }
type QueueRow = {
  op: string
  workstation: string
  product: string
  lastPointing: string
  status: string
  planned: number
  produced: number
  inspectedOk: number | null
  inspectedBad: number | null
  openRnc: number | null
}
type Daily = { day: string; previsto: number | null; realizado: number | null }
type DatasetKey = 'machines' | 'ops' | 'products' | 'programs' | 'pointings' | 'stops' | 'equipment' | 'alerts' | 'inspections' | 'rpnc' | 'calendar'

type Snapshot = {
  machines: Machine[]
  ops: OP[]
  products: Product[]
  programs: Program[]
  pointings: Pointing[]
  stops: Stop[]
  equipment: Equipment[]
  alerts: Alert[]
  inspections: Inspection[]
  rpncOpenOps: string[]
  rpnc: number
  rpncClosed: number
  available: Record<DatasetKey, boolean>
  complete: { programs: boolean; pointings: boolean; stops: boolean; products: boolean }
  calendar: WorkCalendar | null
  period: DashboardPeriod | null
  serverNow: Date | null
  clockWarning: string
  falhas: string[]
  avisos: string[]
}

const REPORTING_TIME_ZONE = 'UTC'
const ACCENT_STRIP = /[\u0300-\u036f]/g
const CHART_COLORS = {
  primary: 'var(--erp-ui-primary)',
  good: 'var(--erp-ui-success)',
  bad: 'var(--erp-ui-danger)',
  cyan: 'var(--erp-ui-info)',
  muted: 'var(--erp-ui-muted)',
  grid: 'var(--erp-ui-border)',
}
const TOOLTIP_STYLE = {
  borderRadius: 2,
  border: '1px solid var(--erp-ui-border)',
  background: 'var(--erp-ui-surface)',
  color: 'var(--erp-ui-ink)',
  fontFamily: 'var(--gold-font-mono)',
  fontSize: 11,
}

const emptySnapshot: Snapshot = {
  machines: [], ops: [], products: [], programs: [], pointings: [], stops: [],
  equipment: [], alerts: [], inspections: [], rpncOpenOps: [], rpnc: 0, rpncClosed: 0,
  available: {
    machines: false, ops: false, products: false, programs: false, pointings: false,
    stops: false, equipment: false, alerts: false, inspections: false, rpnc: false, calendar: false,
  },
  complete: { programs: false, pointings: false, stops: false, products: false },
  calendar: null, period: null, serverNow: null, clockWarning: '', falhas: [], avisos: [],
}

const n = (value: unknown) => Number.isFinite(Number(value)) ? Number(value) : 0
const fmt = (value: number) => new Intl.NumberFormat('pt-BR').format(Math.round(value))
const pct = (value: number | null) => value === null || !Number.isFinite(value) ? '—' : `${value.toFixed(1).replace('.', ',')}%`
const flatStatus = (value: unknown) => String(value ?? '').normalize('NFD').replace(ACCENT_STRIP, '').trim().toLowerCase()

function unavailableRows<T>(message: string): CompleteRows<T> {
  return { data: [], count: 0, complete: false, error: message }
}

function operationalKey(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) return null
  const date = value instanceof Date ? value : new Date(value)
  return dateKeyInTimeZone(date, REPORTING_TIME_ZONE)
}

function formatTimestamp(value: string | Date | null | undefined): string {
  if (value === null || value === undefined) return 'sem data'
  const date = value instanceof Date ? value : new Date(value)
  if (!Number.isFinite(date.getTime())) return 'data inválida'
  return date.toLocaleString('pt-BR', {
    timeZone: REPORTING_TIME_ZONE,
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

function statusText(value: string) {
  const status = flatStatus(value)
  if (status.includes('concl')) return 'Concluída'
  if (status.includes('cancel')) return 'Cancelada'
  if (status.includes('paus')) return 'Pausada'
  if (status.includes('exec') || status.includes('produ')) return 'Em produção'
  if (status.includes('liber')) return 'Liberada'
  if (status.includes('planej')) return 'Planejada'
  return value || 'Sem status'
}

function statusTone(value: string) {
  const status = flatStatus(value)
  if (status.includes('concl') || status.includes('liber')) return 'is-good'
  if (status.includes('cancel') || status.includes('paus')) return 'is-bad'
  return ''
}

export default function DashboardPrincipal({ onNavigate }: Props) {
  const [data, setData] = useState<Snapshot>(emptySnapshot)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [clockElapsedMs, setClockElapsedMs] = useState(0)
  const clockAnchorRef = useRef<number | null>(null)
  const dayReloadRequestedRef = useRef<{ day: string; retryAt: number } | null>(null)

  useEffect(() => {
    const timer = window.setInterval(() => {
      const anchor = clockAnchorRef.current
      if (anchor !== null) setClockElapsedMs(performance.now() - anchor)
    }, 60000)
    return () => window.clearInterval(timer)
  }, [])

  const fetchSnapshot = useCallback(async (): Promise<Snapshot> => {
    const { data: auth, error: authError } = await supabase.auth.getUser()
    if (authError) throw authError
    if (!auth.user) throw new Error('Sessão não encontrada.')

    const { data: profile, error: profileError } = await supabase
      .from('erp_usuarios')
      .select('nome,empresa_id,nivel_admin,is_master,perfil,auth_user_id')
      .eq('auth_user_id', auth.user.id)
      .eq('ativo', true)
      .is('deleted_at', null)
      .maybeSingle()
    if (profileError) throw profileError
    if (!profile) throw new Error('Perfil ERP não encontrado.')

    const master = profile.is_master === true
      && Number(profile.nivel_admin ?? 0) === 100
      && String(profile.perfil ?? '').toUpperCase() === 'MASTER'
      && profile.empresa_id === null
    if (!master && !profile.empresa_id) throw new Error('Empresa do usuário não identificada.')

    const empresaId = profile.empresa_id as string | null
    const clock = await relogioDoServidor()
    const serverNow = clock.agora
    const period = serverNow ? buildSevenDayWindow(serverNow, REPORTING_TIME_ZONE) : null
    const periodStart = period?.start.toISOString()
    const periodEnd = period?.end.toISOString()

    const machineQ = supabase.from('erp_maquinas').select('id,codigo,nome,status', { count: 'exact' }).eq('ativo', true).order('codigo')
    const opQ = supabase.from('erp_ordens_producao').select('id,numero_op,produto_id,maquina_id,status,quantidade_planejada,quantidade,created_at', { count: 'exact' }).order('created_at', { ascending: false })
    const productQ = supabase.from('erp_produtos').select('id,codigo,nome,tempo_ciclo_padrao', { count: 'exact' }).order('codigo')
    const programQ = supabase.from('erp_pcp_programacoes').select('id,ordem_producao_id,maquina_id,produto_id,inicio_planejado,fim_planejado,quantidade_planejada,quantidade_produzida,quantidade_refugada,status,ciclo_seg,cavidades_ativas,setup_min', { count: 'exact' }).order('inicio_planejado', { ascending: false })
    const pointingQ = supabase.from('erp_apontamentos_processo').select('id,ordem_producao_id,maquina_id,quantidade_planejada,quantidade_boa,quantidade_refugada,inicio_em,fim_em,criado_em', { count: 'exact' }).order('inicio_em', { ascending: false })
    const stopQ = supabase.from('erp_producao_paradas').select('id,maquina_id,ordem_producao_id,inicio,fim,status', { count: 'exact' }).order('inicio', { ascending: false })
    const rpncQ = supabase.from('erp_rpnc').select('id,status,ordem_producao_id', { count: 'exact' })
    const equipmentQ = supabase.from('erp_equipamentos_medicao').select('id,codigo,descricao,status,proxima_calibracao,certificado_validade', { count: 'exact' }).order('codigo')
    const alertQ = supabase.from('erp_pcp_alertas').select('id,tipo,severidade,mensagem,status,created_at', { count: 'exact' }).neq('status', 'RESOLVIDO').order('created_at', { ascending: false })
    const inspectionQ = supabase.from('erp_inspecoes').select('id,ordem_producao_id,resultado,quantidade_inspecionada,quantidade_aprovada,quantidade_reprovada,created_at', { count: 'exact' }).order('created_at', { ascending: false })
    const calendarQ = supabase.from('erp_pcp_calendario_trabalho').select('empresa_id,dias_trabalho,horario_inicio_jornada,horario_fim_jornada', { count: 'exact' })

    if (periodStart && periodEnd) {
      pointingQ.lt('inicio_em', periodEnd).or(`fim_em.gte.${periodStart},fim_em.is.null`)
      stopQ.lt('inicio', periodEnd).or(`fim.gte.${periodStart},fim.is.null`)
      inspectionQ.gte('created_at', periodStart).lt('created_at', periodEnd)
    }

    if (!master && empresaId) {
      machineQ.eq('empresa_id', empresaId)
      opQ.eq('empresa_id', empresaId)
      productQ.eq('empresa_id', empresaId)
      programQ.eq('empresa_id', empresaId)
      pointingQ.eq('empresa_id', empresaId)
      stopQ.eq('empresa_id', empresaId)
      rpncQ.eq('empresa_id', empresaId)
      equipmentQ.eq('empresa_id', empresaId)
      alertQ.eq('empresa_id', empresaId)
      inspectionQ.eq('empresa_id', empresaId)
      calendarQ.eq('empresa_id', empresaId)
    }

    const periodUnavailable = 'Relógio do servidor indisponível para definir a janela de sete dias.'
    const [machines, ops, products, programs, pointings, stops, rpncRows, equipment, alerts, inspections, calendars] = await Promise.all([
      fetchCompleteRows<Machine>((from, to) => machineQ.range(from, to)),
      fetchCompleteRows<OP>((from, to) => opQ.range(from, to)),
      fetchCompleteRows<Product>((from, to) => productQ.range(from, to)),
      fetchCompleteRows<Program>((from, to) => programQ.range(from, to)),
      period ? fetchCompleteRows<Pointing>((from, to) => pointingQ.range(from, to)) : Promise.resolve(unavailableRows<Pointing>(periodUnavailable)),
      period ? fetchCompleteRows<Stop>((from, to) => stopQ.range(from, to)) : Promise.resolve(unavailableRows<Stop>(periodUnavailable)),
      fetchCompleteRows<{ id: string; status?: unknown; ordem_producao_id?: string | null }>((from, to) => rpncQ.range(from, to)),
      fetchCompleteRows<Equipment>((from, to) => equipmentQ.range(from, to)),
      fetchCompleteRows<Alert>((from, to) => alertQ.range(from, to)),
      period ? fetchCompleteRows<Inspection>((from, to) => inspectionQ.range(from, to)) : Promise.resolve(unavailableRows<Inspection>(periodUnavailable)),
      fetchCompleteRows<WorkCalendar & { empresa_id: string }>((from, to) => calendarQ.range(from, to)),
    ])

    const results = { machines, ops, products, programs, pointings, stops, rpnc: rpncRows, equipment, alerts, inspections, calendar: calendars }
    const labels: Record<DatasetKey, string> = {
      machines: 'Máquinas', ops: 'Ordens de produção', products: 'Produtos', programs: 'Programações do PCP',
      pointings: 'Apontamentos de produção', stops: 'Paradas de produção', equipment: 'Equipamentos de medição',
      alerts: 'Alertas do PCP', inspections: 'Inspeções da Qualidade', rpnc: 'RPNC', calendar: 'Calendário produtivo',
    }
    const falhas = Object.entries(results)
      .filter(([, result]) => result.error)
      .map(([key, result]) => `${labels[key as DatasetKey]} não carregados: ${result.error}`)

    const available: Snapshot['available'] = {
      machines: machines.complete && !machines.error,
      ops: ops.complete && !ops.error,
      products: products.complete && !products.error,
      programs: programs.complete && !programs.error,
      pointings: pointings.complete && !pointings.error,
      stops: stops.complete && !stops.error,
      equipment: equipment.complete && !equipment.error,
      alerts: alerts.complete && !alerts.error,
      inspections: inspections.complete && !inspections.error,
      rpnc: rpncRows.complete && !rpncRows.error,
      calendar: calendars.complete && !calendars.error,
    }

    const closedRncStates = new Set(['encerrada', 'fechada', 'concluida', 'concluido', 'fechado', 'cancelada', 'cancelado'])
    const rncData = rpncRows.data
    const closedRncCount = available.rpnc
      ? rncData.filter(row => closedRncStates.has(flatStatus(row.status))).length
      : 0
    const rpncOpenOps = available.rpnc
      ? rncData
        .filter(row => !closedRncStates.has(flatStatus(row.status)))
        .map(row => row.ordem_producao_id)
        .filter((id): id is string => typeof id === 'string' && id.length > 0)
      : []

    const calendar = !master && available.calendar && calendars.data.length === 1
      ? {
          dias_trabalho: calendars.data[0].dias_trabalho,
          horario_inicio_jornada: calendars.data[0].horario_inicio_jornada,
          horario_fim_jornada: calendars.data[0].horario_fim_jornada,
        }
      : null
    const avisos = [
      'O contrato atual não possui fuso horário por empresa. Os recortes diários usam UTC como janela técnica explícita; o OEE não é apurado sem fuso empresarial validado.',
    ]
    if (serverNow && !period) avisos.push('Não foi possível construir a janela de sete dias a partir do relógio do servidor.')
    if (master) avisos.push('A visão master reúne várias empresas e não possui um calendário produtivo único; o OEE consolidado permanece indisponível.')
    else if (available.calendar && !calendar) avisos.push('Calendário produtivo da empresa não encontrado ou não único; o OEE permanece indisponível.')

    return {
      machines: machines.data,
      ops: ops.data,
      products: products.data,
      programs: programs.data,
      pointings: pointings.data,
      stops: stops.data,
      equipment: equipment.data,
      alerts: alerts.data,
      inspections: inspections.data,
      rpncOpenOps,
      rpnc: available.rpnc ? Math.max(0, rncData.length - closedRncCount) : 0,
      rpncClosed: closedRncCount,
      available,
      complete: {
        programs: available.programs,
        pointings: available.pointings,
        stops: available.stops,
        products: available.products,
      },
      calendar,
      period,
      serverNow,
      clockWarning: clock.aviso,
      falhas,
      avisos,
    }
  }, [])

  useEffect(() => {
    let alive = true
    setLoading(true)
    setError('')
    fetchSnapshot()
      .then(snapshot => {
        if (!alive) return
        clockAnchorRef.current = performance.now()
        setClockElapsedMs(0)
        setData(snapshot)
      })
      .catch((cause: unknown) => {
        if (alive) {
          if (dayReloadRequestedRef.current) {
            dayReloadRequestedRef.current = { ...dayReloadRequestedRef.current, retryAt: performance.now() + 60000 }
          }
          setError(cause instanceof Error ? cause.message : 'Não foi possível carregar o dashboard.')
        }
      })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [fetchSnapshot, reloadKey])

  const {
    machines, ops, products, programs, pointings, stops, equipment, alerts,
    inspections, rpncOpenOps, rpnc, rpncClosed, available, complete, period,
    serverNow, clockWarning, falhas, avisos,
  } = data

  const liveServerNow = useMemo(() => {
    if (!serverNow || !Number.isFinite(clockElapsedMs)) return serverNow
    return new Date(serverNow.getTime() + clockElapsedMs)
  }, [serverNow, clockElapsedMs])

  useEffect(() => {
    if (loading || !period || !liveServerNow) return
    if (dateKeyInTimeZone(liveServerNow, REPORTING_TIME_ZONE) === period.todayKey) return
    const requested = dayReloadRequestedRef.current
    if (requested?.day === period.todayKey && performance.now() < requested.retryAt) return
    dayReloadRequestedRef.current = { day: period.todayKey, retryAt: performance.now() + 60000 }
    setReloadKey(key => key + 1)
  }, [loading, liveServerNow, period])

  const activeOps = useMemo(() => available.ops
    ? ops.filter(op => !isFinalProductionStatus(op.status) && !isCancelledProductionStatus(op.status))
    : [], [available.ops, ops])
  const today = period?.todayKey ?? null
  const producedToday = available.pointings && today
    ? pointings
      .filter(pointing => operationalKey(pointing.inicio_em) === today)
      .reduce((sum, pointing) => sum + n(pointing.quantidade_boa) + n(pointing.quantidade_refugada), 0)
    : null

  const oee = useMemo(() => {
    if (!period || !serverNow) {
      return { availability: null, performance: null, quality: null, oee: null, reasons: ['Janela do servidor indisponível.'] }
    }
    return calculateOee({
      period,
      timeZone: period.timeZone,
      timeZoneValidated: false,
      calendar: null,
      programs,
      pointings,
      stops,
      products,
      complete,
    })
  }, [period, serverNow, programs, pointings, stops, products, complete])

  const pendingPieces = available.programs && liveServerNow
    ? summarizePendingPieces(programs, liveServerNow)
    : null

  const machinePerformance = useMemo(() => {
    if (!period || !available.machines || !available.programs || !available.pointings || !available.products || !available.stops) return []
    return summarizeMachinePerformance({
      machines,
      pointings,
      programs,
      products,
      stops,
      period,
      timeZone: period.timeZone,
    })
  }, [period, machines, programs, pointings, products, stops, available])

  const weekly = useMemo<Daily[]>(() => {
    if (!period) return []
    return period.days.map(day => ({
      day: day.label,
      previsto: available.programs
        ? programs
          .filter(program => !isCancelledProductionStatus(String(program.status ?? '')) && operationalKey(program.inicio_planejado) === day.key)
          .reduce((sum, program) => sum + n(program.quantidade_planejada), 0)
        : null,
      realizado: available.pointings
        ? pointings
          .filter(pointing => operationalKey(pointing.inicio_em) === day.key)
          .reduce((sum, pointing) => sum + n(pointing.quantidade_boa) + n(pointing.quantidade_refugada), 0)
        : null,
    }))
  }, [period, programs, pointings, available.programs, available.pointings])

  const equipmentValidity = useMemo(() => {
    if (!available.equipment || !today) return null
    const invalidStates = new Set(['vencido', 'bloqueado', 'inativo', 'reprovado', 'fora de uso', 'fora_de_uso'])
    let valid = 0
    let expired = 0
    let withoutValidity = 0
    for (const item of equipment) {
      const dates = [item.proxima_calibracao, item.certificado_validade].filter((date): date is string => Boolean(date))
      const status = flatStatus(item.status)
      if (invalidStates.has(status) || dates.some(date => date.slice(0, 10) < today)) expired++
      else if (dates.length > 0 && dates.every(date => date.slice(0, 10) >= today)) valid++
      else withoutValidity++
    }
    return { valid, expired, withoutValidity }
  }, [available.equipment, equipment, today])

  const stopSummary = useMemo(() => {
    if (!period || !available.stops) return []
    const totals = new Map(summarizeStopsByDay(stops, period).map(item => [item.day, item.hours]))
    return period.days.map(day => ({ day: day.label, horas: totals.get(day.key) ?? 0 }))
  }, [period, stops, available.stops])

  const opStatus = useMemo(() => {
    if (!available.ops) return []
    const map = new Map<string, number>()
    ops.forEach(op => {
      const status = statusText(op.status)
      map.set(status, (map.get(status) ?? 0) + 1)
    })
    return Array.from(map.entries()).map(([status, quantidade]) => ({ status, quantidade }))
  }, [available.ops, ops])

  const inspByOp = useMemo(() => {
    const map = new Map<string, { aprovadas: number; reprovadas: number }>()
    if (!available.inspections) return map
    for (const item of inspections) {
      if (!item.ordem_producao_id) continue
      const current = map.get(item.ordem_producao_id) ?? { aprovadas: 0, reprovadas: 0 }
      current.aprovadas += n(item.quantidade_aprovada)
      current.reprovadas += n(item.quantidade_reprovada)
      map.set(item.ordem_producao_id, current)
    }
    return map
  }, [available.inspections, inspections])

  const rncOpenByOp = useMemo(() => {
    const map = new Map<string, number>()
    for (const op of rpncOpenOps) map.set(op, (map.get(op) ?? 0) + 1)
    return map
  }, [rpncOpenOps])

  const inspectionsToday = useMemo(() => available.inspections && today
    ? inspections.filter(item => operationalKey(item.created_at) === today)
    : [], [available.inspections, inspections, today])
  const inspectedToday = available.inspections
    ? inspectionsToday.reduce((sum, item) => sum + n(item.quantidade_inspecionada), 0)
    : null
  const rejectedToday = available.inspections
    ? inspectionsToday.reduce((sum, item) => sum + n(item.quantidade_reprovada), 0)
    : null
  const inspectedWindow = available.inspections
    ? inspections.reduce((sum, item) => sum + n(item.quantidade_inspecionada), 0)
    : null
  const rejectedWindow = available.inspections
    ? inspections.reduce((sum, item) => sum + n(item.quantidade_reprovada), 0)
    : null
  const conformity = inspectedWindow !== null && rejectedWindow !== null && inspectedWindow > 0
    ? Math.max(0, (inspectedWindow - rejectedWindow) / inspectedWindow) * 100
    : null
  const rpncInActiveQueue = available.ops && available.rpnc
    ? activeOps.reduce((sum, op) => sum + (rncOpenByOp.get(op.id) ?? 0), 0)
    : null

  const weeklyInspections = useMemo(() => {
    if (!period) return []
    return period.days.map(day => {
      const rows = available.inspections
        ? inspections.filter(item => operationalKey(item.created_at) === day.key)
        : []
      return {
        day: day.label,
        aprovadas: available.inspections ? rows.reduce((sum, item) => sum + n(item.quantidade_aprovada), 0) : null,
        reprovadas: available.inspections ? rows.reduce((sum, item) => sum + n(item.quantidade_reprovada), 0) : null,
      }
    })
  }, [period, available.inspections, inspections])

  const queue = useMemo<QueueRow[]>(() => {
    if (!available.ops) return []
    const productMap = new Map(products.map(product => [product.id, product]))
    const machineMap = new Map(machines.map(machine => [machine.id, machine]))
    return activeOps.slice(0, 12).map(op => {
      const rows = pointings
        .filter(pointing => pointing.ordem_producao_id === op.id)
        .sort((a, b) => String(b.inicio_em ?? '').localeCompare(String(a.inicio_em ?? '')))
      const last = rows[0]
      const machine = machineMap.get(op.maquina_id ?? '')
      const product = productMap.get(op.produto_id ?? '')
      const quality = inspByOp.get(op.id)
      return {
        op: `OP-${op.numero_op}`,
        workstation: !available.machines
          ? 'Leitura de máquinas indisponível'
          : machine ? `${machine.codigo} · ${machine.nome}` : 'Posto não definido',
        product: !available.products
          ? 'Leitura de produtos indisponível'
          : product ? `${product.codigo ?? ''} · ${product.nome ?? ''}`.replace(/^ · | · $/g, '') : 'Produto não informado',
        lastPointing: !available.pointings
          ? 'Apontamentos indisponíveis'
          : last?.inicio_em ? formatTimestamp(last.inicio_em) : 'Sem apontamento na janela',
        status: statusText(op.status),
        planned: n(op.quantidade_planejada),
        produced: n(op.quantidade),
        inspectedOk: available.inspections ? quality?.aprovadas ?? 0 : null,
        inspectedBad: available.inspections ? quality?.reprovadas ?? 0 : null,
        openRnc: available.rpnc ? rncOpenByOp.get(op.id) ?? 0 : null,
      }
    })
  }, [available, activeOps, pointings, products, machines, inspByOp, rncOpenByOp])

  const valueOrDash = (value: number | null) => value === null ? '—' : fmt(value)
  const cards = [
    { label: 'OPs EM ANDAMENTO', value: available.ops ? fmt(activeOps.length) : '—', suffix: '', icon: Activity, tone: '' },
    { label: 'PRODUÇÃO DO DIA UTC', value: valueOrDash(producedToday), suffix: producedToday === null ? '' : 'un', icon: CheckCircle, tone: '' },
    { label: 'RNC ABERTAS / FECHADAS', value: available.rpnc ? `${fmt(rpnc)} / ${fmt(rpncClosed)}` : '—', suffix: '', icon: AlertTriangle, tone: available.rpnc && rpnc > 0 ? 'is-bad' : available.rpnc ? 'is-good' : '' },
    { label: 'OEE · NÃO VALIDADO', value: pct(oee.oee), suffix: '', icon: BarChart3, tone: '' },
  ]
  const attentionCards = [
    { label: 'PEÇAS EM ATRASO', value: valueOrDash(pendingPieces?.overdue ?? null), suffix: pendingPieces ? 'un' : '', tone: pendingPieces && pendingPieces.overdue > 0 ? 'is-bad' : '', icon: AlertTriangle },
    { label: 'PEÇAS NO PRAZO', value: valueOrDash(pendingPieces?.onTime ?? null), suffix: pendingPieces ? 'un' : '', tone: pendingPieces ? 'is-good' : '', icon: CheckCircle },
    { label: 'EQUIPAMENTOS VÁLIDOS', value: valueOrDash(equipmentValidity?.valid ?? null), suffix: equipmentValidity ? 'un' : '', tone: equipmentValidity ? 'is-good' : '', icon: Wrench },
    { label: 'EQUIPAMENTOS VENCIDOS / BLOQUEADOS', value: valueOrDash(equipmentValidity?.expired ?? null), suffix: equipmentValidity ? 'un' : '', tone: equipmentValidity && equipmentValidity.expired > 0 ? 'is-bad' : '', icon: AlertTriangle },
  ]
  const executionCards = [
    { label: 'ALERTAS ABERTOS DO PCP', value: available.alerts ? fmt(alerts.length) : '—', suffix: '', tone: available.alerts ? alerts.length > 0 ? 'is-bad' : 'is-good' : '', icon: Bell },
    { label: 'INSPEÇÕES DO DIA UTC', value: available.inspections ? fmt(inspectionsToday.length) : '—', suffix: available.inspections ? 'un' : '', tone: '', icon: ClipboardCheck },
    { label: 'REPROVADAS NO DIA UTC', value: valueOrDash(rejectedToday), suffix: rejectedToday === null ? '' : 'un', tone: rejectedToday !== null && rejectedToday > 0 ? 'is-bad' : rejectedToday !== null ? 'is-good' : '', icon: AlertTriangle },
    { label: 'RNC ABERTAS EM OPs ATIVAS', value: valueOrDash(rpncInActiveQueue), suffix: '', tone: rpncInActiveQueue !== null && rpncInActiveQueue > 0 ? 'is-bad' : rpncInActiveQueue !== null ? 'is-good' : '', icon: ShieldCheck },
  ]

  const alertRows = alerts.slice(0, 8).map(alert => {
    const severity = (alert.severidade ?? 'SEM SEVERIDADE').toString().trim().toUpperCase() || 'SEM SEVERIDADE'
    const flat = flatStatus(severity)
    const tone = /crit|alta|high|urgente|grave/.test(flat) ? 'is-bad' : /baixa|low|info/.test(flat) ? 'is-good' : ''
    return { ...alert, severidade: severity, tone }
  })
  const periodLabel = period
    ? `${period.days[0].label} ${period.days[0].key.slice(8)} a ${period.days[6].label} ${period.days[6].key.slice(8)}/${period.days[6].key.slice(5, 7)} · UTC`
    : 'janela temporal indisponível'
  const hasMachinePerformance = machinePerformance.some(item => item.performance !== null)
  const hasWeeklyProduction = weekly.some(item => (item.previsto ?? 0) > 0 || (item.realizado ?? 0) > 0)
  const hasStops = stopSummary.some(item => item.horas > 0)
  const hasInspectionProduction = weeklyInspections.some(item => (item.aprovadas ?? 0) > 0 || (item.reprovadas ?? 0) > 0)

  return (
    <div className="hp-shell">
      <main className="hp-main" aria-busy={loading}>
        <div className="hp-toolbar">
          <div className="hp-toolbar-meta" aria-live="polite">
            <strong>Janela de apuração · {periodLabel}</strong>
            <span>{loading ? 'Carregando dados completos da empresa...' : liveServerNow ? `Relógio do servidor: ${formatTimestamp(liveServerNow)} UTC` : 'Relógio do servidor indisponível'}</span>
          </div>
          <button type="button" className="hp-btn" data-unstyled onClick={() => setReloadKey(key => key + 1)} disabled={loading} aria-label="Atualizar indicadores do dashboard">
            <RefreshCw size={14} /> Atualizar
          </button>
        </div>

        {error && <div className="hp-alert" role="alert">{error}</div>}
        {clockWarning && <div className="hp-alert" role="alert">{clockWarning}</div>}
        {avisos.map(aviso => <div key={aviso} className="hp-alert hp-alert--warning" role="status">{aviso}</div>)}
        {falhas.map(falha => <div key={falha} className="hp-alert" role="alert">{falha}</div>)}
        {oee.oee === null && !loading && (
          <div className="hp-notice" role="status">
            <strong>OEE indisponível.</strong> {oee.reasons.join(' ')} Nenhum percentual é exibido sem ciclo ideal, cavidades, calendário, fuso validado e cobertura integral.
          </div>
        )}

        <section className="hp-kpis" aria-label="Indicadores principais">
          {cards.map(({ label, value, suffix, icon: Icon, tone }) => (
            <article key={label} className={`hp-kpi ${tone}`}>
              <span className="hp-kpi-icon"><Icon /></span>
              <div className="hp-kpi-body">
                <small className="hp-kpi-label" title={label}>{label}</small>
                <strong className="hp-kpi-value">{loading ? '—' : value}{suffix && !loading && <em>{suffix}</em>}</strong>
              </div>
            </article>
          ))}
        </section>

        <section className="hp-kpis" aria-label="Pontos de atenção">
          {attentionCards.map(card => {
            const Icon = card.icon
            return (
              <article key={card.label} className={`hp-kpi ${card.tone}`}>
                <span className="hp-kpi-icon"><Icon /></span>
                <div className="hp-kpi-body">
                  <small className="hp-kpi-label" title={card.label}>{card.label}</small>
                  <strong className="hp-kpi-value">{loading ? '—' : card.value}<em>{card.suffix}</em></strong>
                </div>
              </article>
            )
          })}
        </section>

        <section className="hp-kpis" aria-label="Execução industrial e qualidade">
          {executionCards.map(card => {
            const Icon = card.icon
            return (
              <article key={card.label} className={`hp-kpi ${card.tone}`}>
                <span className="hp-kpi-icon"><Icon /></span>
                <div className="hp-kpi-body">
                  <small className="hp-kpi-label" title={card.label}>{card.label}</small>
                  <strong className="hp-kpi-value">{loading ? '—' : card.value}{card.suffix && !loading && <em>{card.suffix}</em>}</strong>
                </div>
              </article>
            )
          })}
        </section>

        <section className="hp-grid">
          <article className="hp-card">
            <div className="hp-head"><span>PCP · MÁQUINAS · 7 DIAS UTC</span><h2>Desempenho ideal por máquina</h2></div>
            {hasMachinePerformance ? (
              <div className="hp-chart" role="img" aria-label="Desempenho ideal em percentual por máquina nos últimos sete dias UTC">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={machinePerformance} barCategoryGap="26%">
                    <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="4 4" vertical={false} />
                    <XAxis dataKey="maquina" axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 'auto']} unit="%" axisLine={false} tickLine={false} width={44} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Bar dataKey="performance" name="Desempenho ideal" fill={CHART_COLORS.primary} maxBarSize={28} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : <div className="hp-empty" role="status">{!available.programs || !available.pointings || !available.products || !available.stops ? 'Desempenho indisponível: uma ou mais consultas falharam.' : 'Sem apontamentos encerrados com ciclo ideal e cavidades na janela.'}</div>}
            <p className="hp-note">Peças boas + reprovadas × ciclo ideal ÷ cavidades, dividido pelo tempo execução descontadas as paradas. Ausência de parâmetros aparece como lacuna, não zero.</p>
          </article>

          <article className="hp-card">
            <div className="hp-head"><span>PCP · ENTREGA · SALDO ATUAL</span><h2>Peças no prazo × em atraso</h2></div>
            {pendingPieces ? (
              <div className="hp-chart" role="img" aria-label="Peças pendentes no prazo e em atraso, excluindo programações concluídas e canceladas">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={[{ categoria: 'No prazo', quantidade: pendingPieces.onTime }, { categoria: 'Em atraso', quantidade: pendingPieces.overdue }]} barCategoryGap="38%">
                    <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="4 4" vertical={false} />
                    <XAxis dataKey="categoria" axisLine={false} tickLine={false} />
                    <YAxis axisLine={false} tickLine={false} width={44} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Bar dataKey="quantidade" name="Peças" fill={CHART_COLORS.good} maxBarSize={40} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : <div className="hp-empty" role="status">Saldo de programações indisponível.</div>}
          </article>

          <article className="hp-card">
            <div className="hp-head"><span>PRODUÇÃO · 7 DIAS UTC</span><h2>Previsto × realizado por início</h2></div>
            {hasWeeklyProduction ? (
              <div className="hp-chart" role="img" aria-label="Quantidade prevista e realizada por dia nos últimos sete dias UTC">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={weekly}>
                    <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="4 4" vertical={false} />
                    <XAxis dataKey="day" axisLine={false} tickLine={false} />
                    <YAxis axisLine={false} tickLine={false} width={44} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Legend verticalAlign="top" height={22} iconSize={8} wrapperStyle={{ fontSize: 10 }} />
                    <Line type="monotone" dataKey="previsto" name="Previsto" stroke={CHART_COLORS.muted} strokeWidth={1.5} strokeDasharray="6 5" dot={false} />
                    <Line type="monotone" dataKey="realizado" name="Realizado" stroke={CHART_COLORS.primary} strokeWidth={2} dot={{ r: 2, strokeWidth: 1.5, fill: 'var(--erp-ui-surface)' }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : <div className="hp-empty" role="status">{!available.programs && !available.pointings ? 'Consultas de produção indisponíveis.' : 'Nenhuma quantidade programada ou apontada na janela.'}</div>}
          </article>

          <article className="hp-card">
            <div className="hp-head"><span>PARADAS · 7 DIAS UTC</span><h2>Horas de parada por dia</h2></div>
            {hasStops ? (
              <div className="hp-chart" role="img" aria-label="Horas de parada por dia nos últimos sete dias UTC">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stopSummary} barCategoryGap="30%">
                    <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="4 4" vertical={false} />
                    <XAxis dataKey="day" axisLine={false} tickLine={false} />
                    <YAxis unit="h" axisLine={false} tickLine={false} width={44} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Bar dataKey="horas" name="Parada" fill={CHART_COLORS.bad} maxBarSize={26} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : <div className="hp-empty" role="status">{!available.stops ? 'Leitura de paradas indisponível.' : 'Nenhuma parada registrada na janela.'}</div>}
          </article>

          <article className="hp-card">
            <div className="hp-head"><span>SGQ · NÃO CONFORMIDADES</span><h2>Abertas × fechadas</h2></div>
            {available.rpnc ? (
              <div className="hp-chart" role="img" aria-label="RPNC abertas e fechadas">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={[{ categoria: 'Abertas', quantidade: rpnc }, { categoria: 'Fechadas', quantidade: rpncClosed }]} barCategoryGap="38%">
                    <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="4 4" vertical={false} />
                    <XAxis dataKey="categoria" axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} axisLine={false} tickLine={false} width={44} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Bar dataKey="quantidade" name="Não conformidades" fill={CHART_COLORS.bad} maxBarSize={40} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : <div className="hp-empty" role="status">Leitura de RPNC indisponível.</div>}
          </article>

          <article className="hp-card">
            <div className="hp-head"><span>SGQ · METROLOGIA · DATA UTC</span><h2>Equipamentos válidos × vencidos</h2></div>
            {equipmentValidity ? (
              <div className="hp-chart" role="img" aria-label="Equipamentos válidos e vencidos ou bloqueados">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={[{ categoria: 'Válidos', quantidade: equipmentValidity.valid }, { categoria: 'Vencidos / bloqueados', quantidade: equipmentValidity.expired }]} barCategoryGap="38%">
                    <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="4 4" vertical={false} />
                    <XAxis dataKey="categoria" axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} axisLine={false} tickLine={false} width={44} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Bar dataKey="quantidade" name="Equipamentos" fill={CHART_COLORS.good} maxBarSize={40} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : <div className="hp-empty" role="status">Validade de equipamentos indisponível.</div>}
            {equipmentValidity && equipmentValidity.withoutValidity > 0 && <p className="hp-note">{fmt(equipmentValidity.withoutValidity)} equipamento(s) sem data de validade cadastrada; não contabilizados como válidos.</p>}
          </article>

          <article className="hp-card">
            <div className="hp-head"><span>PCP · ALERTAS ABERTOS</span><h2>Exceções do planejamento</h2></div>
            {alertRows.length ? (
              <div className="hp-table-wrap">
                <table className="hp-table">
                  <caption className="hp-sr-only">Alertas abertos do planejamento</caption>
                  <thead><tr><th scope="col">Severidade</th><th scope="col">Tipo</th><th scope="col">Mensagem</th><th scope="col">Registrado (UTC)</th></tr></thead>
                  <tbody>{alertRows.map(alert => (
                    <tr key={alert.id}>
                      <td><span className={`hp-chip ${alert.tone}`}>{alert.severidade}</span></td>
                      <td className="hp-dim">{alert.tipo || '—'}</td>
                      <td>{alert.mensagem}</td>
                      <td className="hp-dim">{formatTimestamp(alert.created_at)}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            ) : <div className="hp-empty" role="status">{!available.alerts ? 'Leitura de alertas indisponível.' : 'Nenhum alerta de planejamento aberto.'}</div>}
            {alerts.length > alertRows.length && <p className="hp-note">Exibindo {alertRows.length} de {fmt(alerts.length)} alertas; o KPI considera a carga completa.</p>}
          </article>

          <article className="hp-card">
            <div className="hp-head"><span>SGQ · INSPEÇÕES · 7 DIAS UTC</span><h2>Aprovadas × reprovadas por dia</h2></div>
            {hasInspectionProduction ? (
              <div className="hp-chart" role="img" aria-label="Quantidades aprovadas e reprovadas em inspeções por dia nos últimos sete dias UTC">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weeklyInspections} barCategoryGap="26%">
                    <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="4 4" vertical={false} />
                    <XAxis dataKey="day" axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} axisLine={false} tickLine={false} width={44} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Legend verticalAlign="top" height={22} iconSize={8} wrapperStyle={{ fontSize: 10 }} />
                    <Bar dataKey="aprovadas" name="Aprovadas" fill={CHART_COLORS.good} maxBarSize={22} stackId="insp" />
                    <Bar dataKey="reprovadas" name="Reprovadas" fill={CHART_COLORS.bad} maxBarSize={22} stackId="insp" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : <div className="hp-empty" role="status">{!available.inspections ? 'Leitura de inspeções indisponível.' : 'Nenhuma inspeção com quantidades registradas na janela.'}</div>}
            <p className="hp-note">{!available.inspections ? 'Conformidade indisponível: a consulta de inspeções falhou.' : conformity === null ? 'Conformidade não calculada: nenhuma quantidade inspecionada na janela.' : `Conformidade ${pct(conformity)} sobre ${fmt(inspectedWindow ?? 0)} un inspecionadas (${fmt(rejectedWindow ?? 0)} reprovadas). Hoje UTC: ${fmt(inspectedToday ?? 0)} inspecionadas e ${fmt(rejectedToday ?? 0)} reprovadas.`}</p>
          </article>
        </section>

        <article className="hp-card">
          <div className="hp-head"><span>STATUS DOS SETORES · PCP</span><h2>Distribuição completa das ordens de produção</h2></div>
          {opStatus.length ? (
            <div className="hp-chart" role="img" aria-label="Distribuição das ordens de produção por status">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={opStatus} layout="vertical" margin={{ left: 12, right: 16 }}>
                  <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="4 4" horizontal={false} />
                  <XAxis type="number" axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="status" width={96} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Bar dataKey="quantidade" name="OPs" fill={CHART_COLORS.cyan} maxBarSize={18} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <div className="hp-empty" role="status">{!available.ops ? 'Leitura de ordens de produção indisponível.' : 'Nenhuma ordem de produção cadastrada.'}</div>}
        </article>

        <article className="hp-card">
          <div className="hp-head"><span>FILEIRA · OPs EM ANDAMENTO</span><h2>Ordens ativas e último apontamento da janela</h2></div>
          {queue.length ? (
            <div className="hp-table-wrap">
              <table className="hp-table">
                <caption className="hp-sr-only">Ordens de produção ativas e último apontamento nos últimos sete dias UTC</caption>
                <thead><tr><th scope="col">OP</th><th scope="col">Máquina / posto</th><th scope="col">Produto</th><th scope="col">Plano</th><th scope="col">Realizado</th><th scope="col">Insp. aprov. (7d UTC)</th><th scope="col">Insp. repr. (7d UTC)</th><th scope="col">RNC abertas</th><th scope="col">Último apontamento (UTC)</th><th scope="col">Status</th></tr></thead>
                <tbody>{queue.map(row => (
                  <tr key={row.op}>
                    <td><strong>{row.op}</strong></td>
                    <td>{row.workstation}</td>
                    <td className="hp-dim">{row.product}</td>
                    <td>{fmt(row.planned)}</td>
                    <td>{fmt(row.produced)}</td>
                    <td>{row.inspectedOk === null ? '—' : fmt(row.inspectedOk)}</td>
                    <td>{row.inspectedBad === null ? '—' : row.inspectedBad > 0 ? <span className="hp-chip is-bad">{fmt(row.inspectedBad)}</span> : <strong>0</strong>}</td>
                    <td>{row.openRnc === null ? '—' : row.openRnc > 0 ? <span className="hp-chip is-bad">{fmt(row.openRnc)}</span> : <strong>0</strong>}</td>
                    <td className="hp-dim">{row.lastPointing}</td>
                    <td><span className={`hp-chip ${statusTone(row.status)}`}>{row.status}</span></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          ) : <div className="hp-empty" role="status">{!available.ops ? 'Leitura de ordens de produção indisponível.' : 'Nenhuma ordem de produção ativa.'}</div>}
          {available.ops && activeOps.length > 0 && <p className="hp-note">Exibindo {fmt(Math.min(12, activeOps.length))} de {fmt(activeOps.length)} OPs ativas. O último apontamento e as inspeções consideram somente a janela de sete dias UTC; zero significa nenhuma inspeção nessa janela, não total histórico da OP.</p>}
        </article>

        <button type="button" className="hp-portal" data-unstyled onClick={() => onNavigate('/pageprincipal/chao-de-fabrica/portal-operador')}>
          <img src="/icons/portal-operador-industrial.png" alt="" />
          <span>
            <strong>Portal do Operador</strong>
            <small>Chão de fábrica · programação, ordens e apontamentos</small>
          </span>
          <span className="hp-go hp-chip"><ClipboardList size={12} /> Acessar portal</span>
        </button>
      </main>
    </div>
  )
}

