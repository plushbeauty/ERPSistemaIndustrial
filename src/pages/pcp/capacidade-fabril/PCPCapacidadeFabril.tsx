/**
 * @AUTOR: FernandoSchu
 * @DATA_REVISAO: 2026-12-02
 * @REVISAO: PCP-CAPACIDADE-FABRIL-REACT-001
 * Capacidade fabril com dados reais Supabase, escopo multiempresa e RBAC.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { AlertTriangle, BarChart3, CalendarDays, Clock3, Factory, RefreshCw } from 'lucide-react'
import { supabase } from '../../../lib/supabaseClient'
import { fetchAllPages } from '../../../lib/supabasePagination'

type Machine = {
  id: string
  codigo: string
  nome: string
  status: string | null
  horas_capacidade_dia: number | null
  dias_trabalho_semana: number | null
}
type Agenda = {
  id: string
  maquina_id: string
  ordem_producao_id: string
  data_hora_inicio: string
  data_hora_fim: string
  status: string
  quantidade_programada: number
}
type Order = { id: string; numero_op: string | null; status: string | null }
type Row = {
  machine: Machine
  capacity: number | null
  allocated: number
  idle: number | null
  occupancy: number | null
  schedules: Agenda[]
}
type ViewMode = 'hours' | 'percent'

const closed = new Set(['concluida', 'cancelada'])
const fmt = (value: number, digits = 1) => value.toLocaleString('pt-BR', { minimumFractionDigits: digits, maximumFractionDigits: digits })
const inputClass = 'h-9 w-full rounded-lg border border-[#cbd9df] bg-white px-3 text-xs font-semibold text-[#123b50] outline-none focus:border-[#2d8db8] focus:ring-2 focus:ring-[#48b7c7]/30 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500'
const cardClass = 'rounded-xl border border-[#d3e3ea] bg-white p-4 shadow-sm'

function dateValue(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
function hoursInRange(start: string, end: string, from: Date, to: Date) {
  const a = Math.max(new Date(start).getTime(), from.getTime())
  const b = Math.min(new Date(end).getTime(), to.getTime())
  return Math.max(0, b - a) / 3600000
}
function errorText(error: unknown) {
  if (error && typeof error === 'object' && 'message' in error) return String((error as { message: unknown }).message)
  return 'Não foi possível consultar a capacidade fabril.'
}

export default function PCPCapacidadeFabril() {
  const today = new Date()
  const [fromDate, setFromDate] = useState(dateValue(new Date(today.getFullYear(), today.getMonth(), today.getDate() - today.getDay() + 1)))
  const [toDate, setToDate] = useState(dateValue(new Date(today.getFullYear(), today.getMonth(), today.getDate() - today.getDay() + 7)))
  const [view, setView] = useState<ViewMode>('hours')
  const [machines, setMachines] = useState<Machine[]>([])
  const [agenda, setAgenda] = useState<Agenda[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [tenantId, setTenantId] = useState('')
  const [authorized, setAuthorized] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showCapacity, setShowCapacity] = useState(true)
  const [showLoad, setShowLoad] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    setAuthorized(false)
    setMachines([])
    setAgenda([])
    setOrders([])
    try {
      const [{ data: permission, error: permissionError }, { data: company, error: companyError }] = await Promise.all([
        supabase.rpc('erp_has_permission', { p_code: 'pcp.capacidade.visualizar' }),
        supabase.rpc('erp_current_empresa_id'),
      ])
      if (permissionError) throw permissionError
      if (permission !== true) throw new Error('Seu usuário não possui permissão para visualizar a capacidade fabril.')
      if (companyError) throw companyError
      if (typeof company !== 'string' || !company) throw new Error('Empresa da sessão não identificada.')
      setTenantId(company)
      const [machineRows, agendaRows, orderRows] = await Promise.all([
        fetchAllPages<Machine>((from, to) => supabase.from('erp_maquinas')
          .select('id,codigo,nome,status,horas_capacidade_dia,dias_trabalho_semana', { count: 'exact' })
          .eq('empresa_id', company).eq('ativo', true).order('codigo').range(from, to)),
        fetchAllPages<Agenda>((from, to) => supabase.from('pcp_agenda_maquinas')
          .select('id,maquina_id,ordem_producao_id,data_hora_inicio,data_hora_fim,status,quantidade_programada', { count: 'exact' })
          .eq('empresa_id', company).neq('status', 'cancelada')
          .lt('data_hora_inicio', new Date(toDate + 'T23:59:59').toISOString())
          .gt('data_hora_fim', new Date(fromDate + 'T00:00:00').toISOString())
          .order('data_hora_inicio').range(from, to)),
        fetchAllPages<Order>((from, to) => supabase.from('erp_ordens_producao')
          .select('id,numero_op,status', { count: 'exact' }).eq('empresa_id', company).range(from, to)),
      ])
      setMachines(machineRows)
      setAgenda(agendaRows)
      setOrders(orderRows)
      setAuthorized(true)
    } catch (cause) {
      setError(errorText(cause))
    } finally {
      setLoading(false)
    }
  }, [fromDate, toDate])

  useEffect(() => { void load() }, [load])

  const rows = useMemo<Row[]>(() => {
    const start = new Date(fromDate + 'T00:00:00')
    const end = new Date(toDate + 'T23:59:59')
    const days = Math.max(1, Math.floor((new Date(toDate + 'T00:00:00').getTime() - start.getTime()) / 86400000) + 1)
    return machines.map(machine => {
      const machineSchedules = agenda.filter(item => item.maquina_id === machine.id)
      const allocated = machineSchedules.reduce((sum, item) => sum + hoursInRange(item.data_hora_inicio, item.data_hora_fim, start, end), 0)
      const daily = Number(machine.horas_capacidade_dia)
      const weeklyDays = Number(machine.dias_trabalho_semana)
      const validCapacity = machine.horas_capacidade_dia !== null && daily > 0 && daily <= 24 &&
        machine.dias_trabalho_semana !== null && Number.isInteger(weeklyDays) && weeklyDays >= 1 && weeklyDays <= 7
      const capacity = validCapacity ? daily * weeklyDays * days / 7 : null
      return { machine, capacity, allocated, idle: capacity === null ? null : capacity - allocated, occupancy: capacity && capacity > 0 ? allocated / capacity * 100 : null, schedules: machineSchedules }
    })
  }, [machines, agenda, fromDate, toDate])

  const available = rows.reduce((sum, row) => sum + (row.capacity ?? 0), 0)
  const allocated = rows.reduce((sum, row) => sum + row.allocated, 0)
  const comparable = rows.filter(row => row.capacity !== null)
  const occupancy = available > 0 ? comparable.reduce((sum, row) => sum + row.allocated, 0) / available * 100 : null
  const overloads = comparable.filter(row => (row.occupancy ?? 0) > 100).length
  const orderMap = useMemo(() => new Map(orders.map(order => [order.id, order.numero_op ?? order.id.slice(0, 8)])), [orders])
  const chartMax = Math.max(100, ...rows.map(row => row.occupancy ?? 0), 1)

  return (
    <main className="erp-horizontal-workspace pcp-modern-page pcp-hosted-by-synqra min-w-0 space-y-4 p-3 md:p-5" aria-busy={loading}>
      <section className={cardClass}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div><p className="text-[10px] font-black uppercase tracking-[.14em] text-[#2d8db8]">PCP · Planejamento industrial</p><h1 className="text-lg font-black text-[#123b50]">Capacidade fabril</h1></div>
          <button type="button" onClick={() => void load()} disabled={loading} className="inline-flex h-8 items-center gap-2 rounded-lg bg-[#123b50] px-3 text-xs font-bold text-white disabled:opacity-50"><RefreshCw size={14}/>{loading ? 'Atualizando' : 'Atualizar'}</button>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <label className="text-[10px] font-bold uppercase tracking-wide text-slate-600">Período · início<input className={inputClass + ' mt-1'} type="date" value={fromDate} max={toDate} onChange={e => setFromDate(e.target.value)}/></label>
          <label className="text-[10px] font-bold uppercase tracking-wide text-slate-600">Período · fim<input className={inputClass + ' mt-1'} type="date" value={toDate} min={fromDate} onChange={e => setToDate(e.target.value)}/></label>
          <label className="text-[10px] font-bold uppercase tracking-wide text-slate-600">Setor / centro de trabalho<select className={inputClass + ' mt-1'} disabled value=""><option value="">Indisponível — cadastro não identificado</option></select></label>
          <label className="text-[10px] font-bold uppercase tracking-wide text-slate-600">Turno / calendário<select className={inputClass + ' mt-1'} disabled value=""><option value="">Indisponível — regra não homologada</option></select></label>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-bold uppercase tracking-wide text-slate-600">Visão</span>
          <button type="button" aria-pressed={view === 'hours'} onClick={() => setView('hours')} className={`h-8 rounded-lg border px-3 text-xs font-bold ${view === 'hours' ? 'border-[#123b50] bg-[#123b50] text-white' : 'border-slate-300 bg-white text-slate-700'}`}>Horas</button>
          <button type="button" aria-pressed={view === 'percent'} onClick={() => setView('percent')} className={`h-8 rounded-lg border px-3 text-xs font-bold ${view === 'percent' ? 'border-[#123b50] bg-[#123b50] text-white' : 'border-slate-300 bg-white text-slate-700'}`}>%</button>
          <span className="ml-auto text-[10px] text-slate-500">Empresa: {tenantId ? tenantId.slice(0, 8) + '…' : '—'}</span>
        </div>
      </section>

      {error && <div role="alert" className="flex items-start gap-2 rounded-xl border border-[#d65b61] bg-[#fff1f1] p-3 text-sm font-semibold text-[#8f2f35]"><AlertTriangle size={17} className="mt-0.5 shrink-0"/>{error}</div>}
      {loading && <div role="status" className="rounded-xl border border-[#d3e3ea] bg-white p-4 text-sm text-slate-600">Consultando máquinas, agenda e ordens reais no Supabase…</div>}

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <article className={cardClass}><p className="text-[10px] font-black uppercase tracking-wide text-slate-500">Capacidade disponível</p><p className="mt-2 font-mono text-2xl font-black text-[#123b50]">{fmt(available)} h</p><p className="mt-1 text-[10px] text-slate-500">Soma das capacidades cadastradas no período</p></article>
        <article className={cardClass}><p className="text-[10px] font-black uppercase tracking-wide text-slate-500">Carga alocada</p><p className="mt-2 font-mono text-2xl font-black text-[#123b50]">{fmt(allocated)} h</p><p className="mt-1 text-[10px] text-slate-500">Intervalos ativos da agenda de máquinas</p></article>
        <article className={cardClass}><p className="text-[10px] font-black uppercase tracking-wide text-slate-500">Ocupação média ponderada</p><p className="mt-2 font-mono text-2xl font-black text-[#123b50]">{occupancy === null ? '—' : fmt(occupancy, 1) + '%'}</p><p className="mt-1 text-[10px] text-slate-500">Carga / capacidade comparável</p></article>
        <article className={cardClass}><p className="text-[10px] font-black uppercase tracking-wide text-slate-500">Recursos em sobrecarga</p><p className="mt-2 font-mono text-2xl font-black text-[#d65b61]">{overloads}</p><p className="mt-1 text-[10px] text-slate-500">Ocupação acima de 100%</p></article>
      </section>

      <section className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <article className={cardClass}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="flex items-center gap-2 text-sm font-black text-[#123b50]"><BarChart3 size={16}/> Carga vs capacidade por recurso</h2><div className="flex gap-3 text-[10px]"><label className="flex items-center gap-1"><input type="checkbox" checked={showCapacity} onChange={e => setShowCapacity(e.target.checked)}/>Capacidade</label><label className="flex items-center gap-1"><input type="checkbox" checked={showLoad} onChange={e => setShowLoad(e.target.checked)}/>Carga</label></div></div>
          {!loading && authorized && rows.length === 0 ? <p className="py-10 text-center text-xs text-slate-500">Nenhuma máquina ativa cadastrada para esta empresa.</p> :
          <div className="space-y-3 overflow-x-auto">
            <div className="min-w-[360px]">
              <div className="relative mb-2 ml-[112px] h-5 border-b border-dashed border-[#d65b61]"><span className="absolute -top-1 right-0 text-[9px] font-bold text-[#d65b61]">limite 100%</span></div>
              {rows.map(row => {
                const pct = row.occupancy ?? 0
                const width = Math.min(100, pct / chartMax * 100)
                return <div key={row.machine.id} className="grid grid-cols-[104px_1fr] items-center gap-2">
                  <div className="truncate text-[10px] font-bold text-[#123b50]" title={row.machine.codigo + ' · ' + row.machine.nome}>{row.machine.codigo}</div>
                  <div className="relative h-7 rounded bg-slate-100">
                    <div className="absolute inset-y-0 left-0 border-r border-dashed border-[#d65b61]" style={{left: `${100 / chartMax * 100}%`}}/>
                    {showCapacity && <div className="absolute inset-y-1 left-0 rounded bg-[#d3e3ea]" style={{width: '100%'}}/>}
                    {showLoad && <div className={`absolute inset-y-1 left-0 rounded ${pct > 100 ? 'bg-[#d65b61]' : pct >= 85 ? 'bg-[#e6a34a]' : 'bg-[#2d8db8]'}`} style={{width: `${width}%`}}/>}
                    <span className="absolute inset-0 flex items-center justify-center text-[9px] font-black text-[#123b50]">{view === 'hours' ? fmt(row.allocated) + ' / ' + (row.capacity === null ? '—' : fmt(row.capacity)) + ' h' : row.occupancy === null ? 'Sem capacidade' : fmt(row.occupancy, 1) + '%'}</span>
                  </div>
                </div>
              })}
            </div>
          </div>}
        </article>

        <article className={cardClass}>
          <h2 className="mb-3 flex items-center gap-2 text-sm font-black text-[#123b50]"><Factory size={16}/> Detalhamento de carga & ociosidade</h2>
          <div className="overflow-x-auto rounded-lg border border-[#d3e3ea]">
            <table className="w-full min-w-[520px] text-left text-[10px]">
              <thead className="bg-[#123b50] text-white"><tr><th className="p-2">Recurso</th><th className="p-2">OP / Agenda</th><th className="p-2 text-right">Carga h</th><th className="p-2 text-right">Ociosa h</th><th className="p-2 text-right">Ocupação</th></tr></thead>
              <tbody>
                {!loading && authorized && rows.flatMap(row => row.schedules.map(item => ({row,item}))).length === 0 ? <tr><td colSpan={5} className="p-6 text-center text-slate-500">Nenhum registro de carga no período selecionado.</td></tr> :
                rows.flatMap(row => row.schedules.map(item => ({row,item}))).map(({row,item}) => {
                  const duration = hoursInRange(item.data_hora_inicio,item.data_hora_fim,new Date(fromDate+'T00:00:00'),new Date(toDate+'T23:59:59'))
                  return <tr key={item.id} className="border-t border-slate-100"><td className="p-2 font-bold text-[#123b50]">{row.machine.codigo}</td><td className="p-2">{orderMap.get(item.ordem_producao_id) ?? 'OP vinculada'}<span className="block text-slate-500">{item.status}</span></td><td className="p-2 text-right tabular-nums">{fmt(duration)}</td><td className="p-2 text-right tabular-nums">{row.idle === null ? '—' : fmt(row.idle)}</td><td className="p-2 text-right tabular-nums">{row.occupancy === null ? '—' : fmt(row.occupancy,1)+'%'}</td></tr>
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-2 flex items-center gap-1 text-[10px] text-slate-500"><Clock3 size={12}/> Ociosidade = capacidade cadastrada menos horas programadas no período.</p>
        </article>
      </section>
      <p className="text-[10px] text-slate-500"><CalendarDays size={12} className="mr-1 inline"/>Dados limitados pela empresa da sessão e pelas políticas RLS do Supabase. Centros de trabalho e turnos permanecem desabilitados porque não foi identificada tabela UUID/RLS homologada para esses cadastros.</p>
    </main>
  )
}
