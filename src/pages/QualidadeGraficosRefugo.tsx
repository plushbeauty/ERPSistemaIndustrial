/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO: 2026-12-01
 * @REVISAO: QAL-KPI-20261201-01 — indicadores derivados exclusivamente das tabelas operacionais existentes no Supabase.
 * @STATUS: INTEGRADO AO SCHEMA REAL; sem dados simulados.
 */
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { BarChart3, RefreshCw, Printer, AlertTriangle, Gauge, Recycle, ClipboardCheck, Factory, TrendingDown, Wallet, type LucideIcon } from 'lucide-react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { supabase } from '../lib/supabaseClient'
import { fetchAllPages } from '../lib/supabasePagination'

type Production = {
  id: string; processo_id: string | null; ordem_producao_id: string | null; maquina_id: string | null; ferramenta_id: string | null
  inicio_em: string | null; created_at: string | null; quantidade_planejada: number | null; quantidade_boa: number | null
  quantidade_refugada: number | null; quantidade_reprocessada: number | null
}
type Defect = { id: string; ordem_producao_id: string | null; produto_id: string | null; defeito: string; quantidade: number; created_at: string }
type Rpn = { id: string; status: string; ordem_producao_id: string | null; criado_em: string }
type Disposition = { id: string; tipo: string; quantidade: number; custo: number | null; created_at: string; ordem_producao_id: string | null }
type Machine = { id: string; codigo: string; nome: string }
type Mold = { id: string; codigo: string; nome: string }
type Process = { id: string; codigo: string; nome: string }
type Order = { id: string; numero_op: string; produto_id: string | null }
type Product = { id: string; codigo: string; nome: string }
type Indicator = { codigo: string; nome: string; unidade: string; meta: number | null; valor_atual: number | null; periodo: string | null }

const iso = (date: Date) => {
  const y = date.getFullYear(), m = String(date.getMonth() + 1).padStart(2, '0'), d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}
const brl = (value: number) => value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const integer = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 0 })
const percent = (value: number | null) => value === null || !Number.isFinite(value) ? '—' : `${value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`
const numeric = (value: unknown) => Number.isFinite(Number(value)) ? Number(value) : 0
const dateOf = (value: string | null) => (value || '').slice(0, 10)

function Metric({ title, value, detail, icon: Icon, accent }: { title: string; value: string; detail: string; icon: LucideIcon; accent: string }) {
  return <article className="min-w-0 rounded-lg border border-[#D3E3EA] bg-white p-3 shadow-sm">
    <div className="flex items-center gap-2"><span className={`grid h-8 w-8 place-items-center rounded-md ${accent}`}><Icon size={16}/></span><span className="text-[10px] font-bold uppercase tracking-wide text-[#456273]">{title}</span></div>
    <p className="mt-2 text-2xl font-black tabular-nums text-[#123B50]">{value}</p>
    <p className="mt-1 text-[10px] text-slate-500">{detail}</p>
  </article>
}
function Panel({ title, children }: { title: string; children: ReactNode }) {
  return <section className="min-w-0 rounded-lg border border-[#D3E3EA] bg-white p-3 shadow-sm"><h2 className="mb-3 text-xs font-extrabold uppercase tracking-wide text-[#123B50]">{title}</h2>{children}</section>
}
function BarRow({ label, quantity, share, max, color = 'bg-[#2D8DB8]' }: { label: string; quantity: number; share?: number; max: number; color?: string }) {
  return <div className="space-y-1"><div className="flex items-center justify-between gap-3 text-[11px]"><span className="min-w-0 truncate font-semibold text-[#123B50]">{label}</span><span className="shrink-0 tabular-nums text-slate-600">{integer(quantity)}{share === undefined ? '' : ` · ${percent(share)}`}</span></div><div className="h-2 overflow-hidden rounded-full bg-[#EDF4F7]"><div className={`h-full rounded-full ${color}`} style={{ width: `${Math.max(0, Math.min(100, max > 0 ? quantity / max * 100 : 0))}%` }}/></div></div>
}

export default function QualidadeGraficosRefugo() {
  const navigate = useNavigate()
  const today = new Date()
  const [startDate, setStartDate] = useState(iso(new Date(today.getFullYear(), today.getMonth(), 1)))
  const [endDate, setEndDate] = useState(iso(today))
  const [processId, setProcessId] = useState('all')
  const [machineId, setMachineId] = useState('all')
  const [moldId, setMoldId] = useState('all')
  const [production, setProduction] = useState<Production[]>([])
  const [defects, setDefects] = useState<Defect[]>([])
  const [rpnc, setRpnc] = useState<Rpn[]>([])
  const [dispositions, setDispositions] = useState<Disposition[]>([])
  const [machines, setMachines] = useState<Machine[]>([])
  const [molds, setMolds] = useState<Mold[]>([])
  const [processes, setProcesses] = useState<Process[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [indicators, setIndicators] = useState<Indicator[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try {
      const company = await supabase.rpc('erp_current_empresa_id')
      if (company.error || !company.data) throw company.error ?? new Error('Empresa da sessão autenticada não identificada.')
      const tenant = String(company.data)
      const [prod, defectRows, rpnRows, disp, machineRows, moldRows, processRows, orderRows, productRows, indicatorRows] = await Promise.all([
        fetchAllPages<Production>((from, to) => supabase.from('erp_apontamentos_processo').select('id,processo_id,ordem_producao_id,maquina_id,ferramenta_id,inicio_em,created_at,quantidade_planejada,quantidade_boa,quantidade_refugada,quantidade_reprocessada').eq('empresa_id', tenant).order('created_at', { ascending: false }).range(from, to)),
        fetchAllPages<Defect>((from, to) => supabase.from('erp_producao_defeitos').select('id,ordem_producao_id,produto_id,defeito,quantidade,created_at').eq('empresa_id', tenant).order('created_at', { ascending: false }).range(from, to)),
        fetchAllPages<Rpn>((from, to) => supabase.from('erp_rpnc').select('id,status,ordem_producao_id,criado_em').eq('empresa_id', tenant).order('criado_em', { ascending: false }).range(from, to)),
        fetchAllPages<Disposition>((from, to) => supabase.from('erp_refugos_retrabalhos').select('id,tipo,quantidade,custo,created_at,ordem_producao_id').eq('empresa_id', tenant).order('created_at', { ascending: false }).range(from, to)),
        fetchAllPages<Machine>((from, to) => supabase.from('erp_maquinas').select('id,codigo,nome').eq('empresa_id', tenant).range(from, to)),
        fetchAllPages<Mold>((from, to) => supabase.from('erp_moldes').select('id,codigo,nome').eq('empresa_id', tenant).range(from, to)),
        fetchAllPages<Process>((from, to) => supabase.from('erp_qualidade_processos').select('id,codigo,nome').eq('empresa_id', tenant).range(from, to)),
        fetchAllPages<Order>((from, to) => supabase.from('erp_ordens_producao').select('id,numero_op,produto_id').eq('empresa_id', tenant).range(from, to)),
        fetchAllPages<Product>((from, to) => supabase.from('erp_produtos').select('id,codigo,nome').eq('empresa_id', tenant).range(from, to)),
        fetchAllPages<Indicator>((from, to) => supabase.from('erp_qualidade_indicadores').select('codigo,nome,unidade,meta,valor_atual,periodo').eq('empresa_id', tenant).range(from, to))
      ])
      setProduction(prod); setDefects(defectRows); setRpnc(rpnRows); setDispositions(disp); setMachines(machineRows); setMolds(moldRows); setProcesses(processRows); setOrders(orderRows); setProducts(productRows); setIndicators(indicatorRows)
    } catch (e) {
      setProduction([]); setDefects([]); setRpnc([]); setDispositions([]); setMachines([]); setMolds([]); setProcesses([]); setOrders([]); setProducts([]); setIndicators([])
      setError(e instanceof Error ? e.message : 'Falha ao consultar os indicadores reais da qualidade.')
    } finally { setLoading(false) }
  }, [])
  useEffect(() => { void load() }, [load])

  const analysis = useMemo(() => {
    const inRange = (date: string | null) => { const day = dateOf(date); return day >= startDate && day <= endDate }
    const prod = production.filter(row => inRange(row.created_at || row.inicio_em) && (processId === 'all' || row.processo_id === processId) && (machineId === 'all' || row.maquina_id === machineId) && (moldId === 'all' || row.ferramenta_id === moldId))
    const prodTotal = prod.reduce((sum, row) => sum + numeric(row.quantidade_boa) + numeric(row.quantidade_refugada) + numeric(row.quantidade_reprocessada), 0)
    const good = prod.reduce((sum, row) => sum + numeric(row.quantidade_boa), 0)
    const scrap = prod.reduce((sum, row) => sum + numeric(row.quantidade_refugada), 0)
    const rework = prod.reduce((sum, row) => sum + numeric(row.quantidade_reprocessada), 0)
    const hasEquipmentFilter = processId !== 'all' || machineId !== 'all' || moldId !== 'all'
    const selectedOrderIds = new Set(prod.map(row => row.ordem_producao_id).filter((id): id is string => Boolean(id)))
    const matchesSelectedOrders = (orderId: string | null) => !hasEquipmentFilter || Boolean(orderId && selectedOrderIds.has(orderId))
    const rpnRows = rpnc.filter(row => inRange(row.criado_em) && matchesSelectedOrders(row.ordem_producao_id))
    const openRpn = rpnRows.filter(row => (row.status || '').trim().toLocaleLowerCase('pt-BR') !== 'encerrada').length
    const defectRows = defects.filter(row => inRange(row.created_at) && matchesSelectedOrders(row.ordem_producao_id))
    const defectMap = new Map<string, number>()
    defectRows.forEach(row => defectMap.set(row.defeito || 'Defeito não classificado', (defectMap.get(row.defeito || 'Defeito não classificado') || 0) + numeric(row.quantidade)))
    const defectRanking = [...defectMap.entries()].map(([name, quantity]) => ({ name, quantity, share: defectRows.reduce((sum, row) => sum + numeric(row.quantidade), 0) > 0 ? quantity / defectRows.reduce((sum, row) => sum + numeric(row.quantidade), 0) * 100 : 0 })).sort((a,b) => b.quantity-a.quantity)
    const dispRows = dispositions.filter(row => inRange(row.created_at) && matchesSelectedOrders(row.ordem_producao_id))
    const dispMap = new Map<string, { quantity: number; cost: number }>()
    dispRows.forEach(row => { const key = row.tipo || 'Tipo não informado'; const current = dispMap.get(key) || { quantity: 0, cost: 0 }; current.quantity += numeric(row.quantidade); current.cost += numeric(row.custo); dispMap.set(key, current) })
    const dispSummary = [...dispMap.entries()].map(([type, value]) => ({ type, ...value })).sort((a,b) => b.quantity-a.quantity)
    const monthly = new Map<string, { month: string; total: number; scrap: number; rework: number }>()
    prod.forEach(row => { const date = new Date(row.created_at || row.inicio_em || ''); if (Number.isNaN(date.getTime())) return; const key = `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}`; const item = monthly.get(key) || { month: key, total: 0, scrap: 0, rework: 0 }; item.scrap += numeric(row.quantidade_refugada); item.rework += numeric(row.quantidade_reprocessada); item.total += numeric(row.quantidade_boa)+numeric(row.quantidade_refugada)+numeric(row.quantidade_reprocessada); monthly.set(key,item) })
    const trend = [...monthly.values()].sort((a,b)=>a.month.localeCompare(b.month)).map(row => ({ month: row.month.slice(5), refugo: row.total ? row.scrap/row.total*100 : 0, retrabalho: row.total ? row.rework/row.total*100 : 0 }))
    const machineMap = new Map(machines.map(row => [row.id, row]))
    const moldMap = new Map(molds.map(row => [row.id, row]))
    const processMap = new Map(processes.map(row => [row.id, row]))
    const orderMap = new Map(orders.map(row => [row.id, row]))
    const productMap = new Map(products.map(row => [row.id, row]))
    const ranking = new Map<string, { key: string; machine: string; mold: string; process: string; product: string; total: number; scrap: number; rpnc: number; orderIds: Set<string> }>()
    prod.forEach(row => {
      const machine = machineMap.get(row.maquina_id || '')?.codigo || machineMap.get(row.maquina_id || '')?.nome || 'Máquina não informada'
      const mold = moldMap.get(row.ferramenta_id || '')?.codigo || moldMap.get(row.ferramenta_id || '')?.nome || 'Ferramenta não informada'
      const process = processMap.get(row.processo_id || '')?.nome || 'Processo não informado'
      const order = orderMap.get(row.ordem_producao_id || '')
      const product = productMap.get(order?.produto_id || '')
      const key = [row.maquina_id || 'sem-maquina', row.ferramenta_id || 'sem-ferramenta', row.processo_id || 'sem-processo'].join(':')
      const current = ranking.get(key) || { key, machine, mold, process, product: product ? `${product.codigo} — ${product.nome}` : 'Produto não identificado', total: 0, scrap: 0, rpnc: 0, orderIds: new Set<string>() }
      current.total += numeric(row.quantidade_boa)+numeric(row.quantidade_refugada)+numeric(row.quantidade_reprocessada); current.scrap += numeric(row.quantidade_refugada)
      if (row.ordem_producao_id) current.orderIds.add(row.ordem_producao_id)
      ranking.set(key,current)
    })
    const equipmentRanking = [...ranking.values()].map(row => ({
      ...row,
      rpnc: rpnRows.filter(rpn => Boolean(rpn.ordem_producao_id && row.orderIds.has(rpn.ordem_producao_id))).length
    })).sort((a,b)=> (b.total ? b.scrap/b.total : 0) - (a.total ? a.scrap/a.total : 0))
    const maxDefect = Math.max(1,...defectRanking.map(row=>row.quantity))
    const copq = dispRows.reduce((sum,row)=>sum+numeric(row.custo),0)
    const indicator = (terms: string[]) => indicators.find(row => terms.some(term => `${row.codigo} ${row.nome}`.toLocaleLowerCase('pt-BR').includes(term)))
    const fttIndicator = indicator(['ftt','primeira passagem','índice de qualidade'])
    const scrapIndicator = indicator(['refugo','perda'])
    const reworkIndicator = indicator(['retrabalho'])
    return {
      prodTotal, good, scrap, rework, ftt: prodTotal ? good/prodTotal*100 : null, scrapRate: prodTotal ? scrap/prodTotal*100 : null, reworkRate: prodTotal ? rework/prodTotal*100 : null,
      rpnTotal: rpnRows.length, openRpn, defectRanking, maxDefect, trend, dispSummary, copq, equipmentRanking,
      fttMeta: fttIndicator?.meta ?? null,
      fttMetaUnit: fttIndicator?.unidade ?? '',
      scrapMeta: scrapIndicator?.meta ?? null,
      scrapMetaUnit: scrapIndicator?.unidade ?? '',
      reworkMeta: reworkIndicator?.meta ?? null,
      reworkMetaUnit: reworkIndicator?.unidade ?? '',
      missingProduction: prod.length === 0
    }
  }, [production, defects, rpnc, dispositions, machines, molds, processes, orders, products, indicators, startDate, endDate, processId, machineId, moldId])

  const button = 'inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-[#CFE1E7] bg-white px-3 text-xs font-bold text-[#123B50] hover:bg-[#F4FBFD] disabled:opacity-50'
  const select = 'h-9 w-full rounded-lg border border-[#CFE1E7] bg-white px-2 text-xs text-[#123B50]'
  return <main className="min-h-full bg-[#F4FBFD] p-3 text-[#123B50] md:p-5">
    <div className="mx-auto max-w-[1700px] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-lg bg-[#0d1f2d] text-white"><BarChart3 size={19}/></span><div><p className="text-[10px] font-bold uppercase tracking-widest text-[#2D8DB8]">Qualidade · Indicadores</p><h1 className="text-lg font-extrabold text-[#123B50]">Indicadores da Qualidade</h1><p className="text-[11px] text-slate-500">Refugo, R.P.N.C., retrabalho e desempenho por processo, máquina e ferramenta</p></div></div>
        <div className="flex flex-wrap gap-2"><button type="button" className={button} onClick={() => window.print()}><Printer size={14}/> Imprimir painel</button><button type="button" className={button} onClick={() => void load()} disabled={loading}><RefreshCw size={14} className={loading ? 'animate-spin' : ''}/> Atualizar</button></div>
      </div>
      {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">{error}</div>}
      <section className="grid grid-cols-1 gap-3 rounded-lg border border-[#D3E3EA] bg-white p-3 sm:grid-cols-2 xl:grid-cols-5">
        <label className="text-[10px] font-bold text-slate-600">Período inicial<input type="date" value={startDate} max={endDate} onChange={event=>setStartDate(event.target.value)} className={select}/></label>
        <label className="text-[10px] font-bold text-slate-600">Período final<input type="date" value={endDate} min={startDate} onChange={event=>setEndDate(event.target.value)} className={select}/></label>
        <label className="text-[10px] font-bold text-slate-600">Linha / Processo<select value={processId} onChange={event=>setProcessId(event.target.value)} className={select}><option value="all">Todos os processos</option>{processes.map(row=><option key={row.id} value={row.id}>{row.codigo} — {row.nome}</option>)}</select></label>
        <label className="text-[10px] font-bold text-slate-600">Máquina<select value={machineId} onChange={event=>setMachineId(event.target.value)} className={select}><option value="all">Todas as máquinas</option>{machines.map(row=><option key={row.id} value={row.id}>{row.codigo} — {row.nome}</option>)}</select></label>
        <label className="text-[10px] font-bold text-slate-600">Molde / Ferramenta<select value={moldId} onChange={event=>setMoldId(event.target.value)} className={select}><option value="all">Todos os moldes</option>{molds.map(row=><option key={row.id} value={row.id}>{row.codigo} — {row.nome}</option>)}</select></label>
      </section>
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric title="Índice de qualidade (FTT)" value={percent(analysis.ftt)} detail={analysis.fttMeta === null ? 'Meta não cadastrada em Indicadores do SGQ' : `Meta cadastrada: ${analysis.fttMeta.toLocaleString('pt-BR') + ' ' + analysis.fttMetaUnit}`} icon={Gauge} accent="bg-[#EAF6FA] text-[#176487]"/>
        <Metric title="Taxa de refugo" value={percent(analysis.scrapRate)} detail={`${integer(analysis.scrap)} peças refugadas · meta: ${analysis.scrapMeta === null ? 'não cadastrada' : analysis.scrapMeta.toLocaleString('pt-BR') + ' ' + analysis.scrapMetaUnit}`} icon={TrendingDown} accent="bg-rose-50 text-rose-700"/>
        <Metric title="R.P.N.C. abertas" value={integer(analysis.openRpn)} detail={`${integer(analysis.rpnTotal)} RPNCs registradas no período`} icon={AlertTriangle} accent="bg-amber-50 text-amber-700"/>
        <Metric title="Taxa de retrabalho" value={percent(analysis.reworkRate)} detail={`${integer(analysis.rework)} peças reprocessadas · meta: ${analysis.reworkMeta === null ? 'não cadastrada' : analysis.reworkMeta.toLocaleString('pt-BR') + ' ' + analysis.reworkMetaUnit}`} icon={Recycle} accent="bg-teal-50 text-teal-700"/>
      </section>
      {loading ? <p role="status" className="rounded-lg border border-[#D3E3EA] bg-white p-8 text-center text-sm text-slate-500">Consultando os dados reais da empresa…</p> : <>
        {analysis.missingProduction && <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">Não há apontamentos de produção no período e filtros selecionados. Os indicadores percentuais aparecem como “—” até existirem registros válidos.</p>}
        <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <Panel title="1. Pareto de defeitos e não conformidades">
            {analysis.defectRanking.length ? <div className="space-y-3">{analysis.defectRanking.slice(0,8).map(row=><BarRow key={row.name} label={row.name} quantity={row.quantity} share={row.share} max={analysis.maxDefect} color="bg-[#E6A34A]"/>)}</div> : <p className="py-8 text-center text-xs text-slate-500">Sem defeitos registrados em erp_producao_defeitos no período.</p>}
          </Panel>
          <Panel title="2. Evolução mensal · refugo x retrabalho">
            {analysis.trend.length ? <div className="h-64 w-full"><ResponsiveContainer width="100%" height="100%"><LineChart data={analysis.trend} margin={{top:8,right:12,bottom:4,left:0}}><CartesianGrid strokeDasharray="3 3" stroke="#D3E3EA"/><XAxis dataKey="month" tick={{fontSize:10}}/><YAxis tick={{fontSize:10}} unit="%"/><Tooltip formatter={value=>percent(numeric(value))}/><Line type="monotone" dataKey="refugo" name="Refugo" stroke="#D65B61" strokeWidth={2} dot={{r:3}}/><Line type="monotone" dataKey="retrabalho" name="Retrabalho" stroke="#2D8DB8" strokeWidth={2} dot={{r:3}}/></LineChart></ResponsiveContainer></div> : <p className="py-8 text-center text-xs text-slate-500">Sem apontamentos de produção para montar a série mensal.</p>}
            <p className="mt-2 text-[10px] text-slate-500">Percentuais calculados sobre peças boas + refugadas + reprocessadas. Metas são lidas do cadastro de indicadores da empresa.</p>
          </Panel>
        </section>
        <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <Panel title="3. Ranking por máquina, molde e processo">
            {analysis.equipmentRanking.length ? <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left text-[11px]"><thead><tr className="border-b border-[#D3E3EA] text-[10px] uppercase text-slate-500"><th className="p-2">Máquina / Molde</th><th className="p-2">Processo</th><th className="p-2">Produto</th><th className="p-2 text-right">Produzido</th><th className="p-2 text-right">Refugo</th><th className="p-2 text-right">RPNC</th></tr></thead><tbody>{analysis.equipmentRanking.slice(0,12).map(row=><tr key={row.key} className="border-b border-[#EDF3F6]"><td className="p-2 font-semibold">{row.machine}<br/><span className="text-slate-500">{row.mold}</span></td><td className="p-2">{row.process}</td><td className="p-2">{row.product}</td><td className="p-2 text-right tabular-nums">{integer(row.total)}</td><td className="p-2 text-right tabular-nums">{percent(row.total ? row.scrap/row.total*100 : null)}</td><td className="p-2 text-right tabular-nums">{integer(row.rpnc)}</td></tr>)}</tbody></table></div> : <p className="py-8 text-center text-xs text-slate-500">Sem apontamentos associados a máquina/processo no período.</p>}
          </Panel>
          <Panel title="4. Destinação e impacto financeiro da não qualidade">
            <div className="mb-3 flex items-center justify-between rounded-lg bg-[#F4FBFD] p-3"><div><p className="text-[10px] font-bold uppercase text-slate-500">Custo registrado de refugo / retrabalho</p><p className="mt-1 text-xl font-black text-[#123B50]">{brl(analysis.copq)}</p></div><Wallet className="text-[#2D8DB8]" size={22}/></div>
            {analysis.dispSummary.length ? <div className="space-y-3">{analysis.dispSummary.map(row=><div key={row.type} className="flex items-center justify-between gap-3 border-b border-[#EDF3F6] pb-2 text-[11px]"><span className="font-semibold text-[#123B50]">{row.type}</span><span className="shrink-0 text-right tabular-nums text-slate-600">{integer(row.quantity)} · {brl(row.cost)}</span></div>)}</div> : <p className="py-5 text-center text-xs text-slate-500">Sem lançamentos em erp_refugos_retrabalhos no período.</p>}
            <p className="mt-3 text-[10px] text-slate-500">A destinação é apresentada pelo tipo gravado no banco. O custo considera apenas valores efetivamente registrados; não estima kg nem recuperação financeira ausente do schema.</p>
          </Panel>
        </section>
        <div className="flex flex-wrap gap-2"><button type="button" className={button} onClick={()=>navigate('/pageprincipal/qualidade/rpnc')}><ClipboardCheck size={14}/> Detalhar R.P.N.C.s do período</button><button type="button" className={button} onClick={()=>navigate('/pageprincipal/qualidade/capa')}><Factory size={14}/> Abrir plano de ação (5W2H)</button><span className="self-center text-[10px] text-slate-500">Dados restritos à empresa autenticada · sem valores demonstrativos</span></div>
      </>}
    </div>
  </main>
}
