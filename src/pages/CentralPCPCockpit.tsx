/*
@REVISAO: REV-PCP-COCKPIT-20261129-02
@DATA_REVISAO: 2026-11-29
@ALTERACOES: integra ordens, máquinas, capacidade, etapas, programação, agenda e apontamentos reais na Central PCP.
@STATUS_APROVACAO: PENDENTE_VALIDACAO
*/
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, CalendarClock, ClipboardList, Factory, Gauge, RefreshCw, Search, Workflow } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import { fetchAllPages } from '../lib/supabasePagination'
import { relogioDoServidor } from '../lib/serverClock'
import {
  buildPcpCapacityRows,
  buildPcpTimeline,
  classifyPcpOrder,
  summarizePcpCockpit,
  type PcpAgenda,
  type PcpEntry,
  type PcpMachine,
  type PcpOrder,
  type PcpProgram,
} from '../lib/pcpCockpit'

type IndustrialProcess = {
  id: string
  codigo: string
  nome: string
  tipo: string
  capacidade_hora: number | null
  ciclo_padrao_seg: number | null
  setup_padrao_min: number | null
  ativo: boolean
}

type Product = { id: string; codigo: string; nome: string }

const PAGE_SIZE = 25
const dateTimeBR = (value: string | null | undefined) => {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isFinite(date.getTime())
    ? date.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : value
}
const dateBR = (value: string | null | undefined) => {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isFinite(date.getTime()) ? date.toLocaleDateString('pt-BR') : value
}
const numberBR = (value: number | null | undefined, digits = 2) => value === null || value === undefined || !Number.isFinite(Number(value))
  ? '—'
  : Number(value).toLocaleString('pt-BR', { maximumFractionDigits: digits })
const normalizeText = (value: unknown) => String(value ?? '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .trim()
  .toLowerCase()
const messageOf = (cause: unknown) => cause instanceof Error ? cause.message : 'Não foi possível carregar a Central PCP.'

function Pagination({ page, total, onPage, label }: { page: number; total: number; onPage: (page: number) => void; label: string }) {
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const current = Math.min(page, pageCount - 1)
  return (
    <nav className="ic-pagination" aria-label={`Paginação de ${label}`}>
      <span aria-live="polite">Página {current + 1} de {pageCount}</span>
      <button type="button" className="ic-btn ic-btn--sm" disabled={current === 0} onClick={() => onPage(current - 1)}>Anterior</button>
      <button type="button" className="ic-btn ic-btn--sm" disabled={current + 1 >= pageCount} onClick={() => onPage(current + 1)}>Próxima</button>
    </nav>
  )
}

function orderBadgeClass(code: string) {
  if (code === 'ATRASADA') return 'ic-badge ic-badge--danger'
  if (code === 'NO_PRAZO') return 'ic-badge ic-badge--ok'
  if (code === 'SEM_DATA') return 'ic-badge ic-badge--warning'
  return 'ic-badge ic-badge--neutral'
}

export default function CentralPCPCockpit() {
  const [companyId, setCompanyId] = useState('')
  const [orders, setOrders] = useState<PcpOrder[]>([])
  const [machines, setMachines] = useState<PcpMachine[]>([])
  const [programs, setPrograms] = useState<PcpProgram[]>([])
  const [agenda, setAgenda] = useState<PcpAgenda[]>([])
  const [entries, setEntries] = useState<PcpEntry[]>([])
  const [processes, setProcesses] = useState<IndustrialProcess[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [now, setNow] = useState<Date | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [warning, setWarning] = useState('')
  const [query, setQuery] = useState('')
  const [machineFilter, setMachineFilter] = useState('todas')
  const [statusFilter, setStatusFilter] = useState('todos')
  const [sourceFilter, setSourceFilter] = useState('todas')
  const [capacityPage, setCapacityPage] = useState(0)
  const [processPage, setProcessPage] = useState(0)
  const [orderPage, setOrderPage] = useState(0)
  const [timelinePage, setTimelinePage] = useState(0)
  const [entryPage, setEntryPage] = useState(0)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    setWarning('')
    setCompanyId('')
    setOrders([])
    setMachines([])
    setPrograms([])
    setAgenda([])
    setEntries([])
    setProcesses([])
    setProducts([])
    setNow(null)
    try {
      const company = await supabase.rpc('erp_current_empresa_id')
      if (company.error || typeof company.data !== 'string' || !company.data) {
        throw company.error ?? new Error('Empresa da sessão não identificada.')
      }
      const tenantId = company.data
      const [orderRows, machineRows, programRows, agendaRows, entryRows, processRows, productRows, clock] = await Promise.all([
        fetchAllPages<PcpOrder>((from, to) => supabase
          .from('erp_ordens_producao')
          .select('id,numero_op,produto_id,maquina_id,quantidade,status,data_prevista,tempo_estimado_horas', { count: 'exact' })
          .eq('empresa_id', tenantId)
          .order('created_at', { ascending: false })
          .range(from, to)),
        fetchAllPages<PcpMachine>((from, to) => supabase
          .from('erp_maquinas')
          .select('id,codigo,nome,status,horas_capacidade_dia,dias_trabalho_semana', { count: 'exact' })
          .eq('empresa_id', tenantId)
          .eq('ativo', true)
          .order('codigo')
          .range(from, to)),
        fetchAllPages<PcpProgram>((from, to) => supabase
          .from('erp_pcp_programacoes')
          .select('id,ordem_producao_id,maquina_id,inicio_planejado,fim_planejado,status', { count: 'exact' })
          .eq('empresa_id', tenantId)
          .order('inicio_planejado', { ascending: true })
          .range(from, to)),
        fetchAllPages<PcpAgenda>((from, to) => supabase
          .from('pcp_agenda_maquinas')
          .select('id,ordem_producao_id,maquina_id,data_hora_inicio,data_hora_fim,status', { count: 'exact' })
          .eq('empresa_id', tenantId)
          .order('data_hora_inicio', { ascending: true })
          .range(from, to)),
        fetchAllPages<PcpEntry>((from, to) => supabase
          .from('erp_apontamentos_processo')
          .select('id,ordem_producao_id,maquina_id,processo_id,inicio_em,fim_em,quantidade_boa,quantidade_refugada', { count: 'exact' })
          .eq('empresa_id', tenantId)
          .order('inicio_em', { ascending: false })
          .range(from, to)),
        fetchAllPages<IndustrialProcess>((from, to) => supabase
          .from('erp_processos_industriais')
          .select('id,codigo,nome,tipo,capacidade_hora,ciclo_padrao_seg,setup_padrao_min,ativo', { count: 'exact' })
          .eq('empresa_id', tenantId)
          .order('codigo')
          .range(from, to)),
        fetchAllPages<Product>((from, to) => supabase
          .from('erp_produtos')
          .select('id,codigo,nome', { count: 'exact' })
          .eq('empresa_id', tenantId)
          .order('codigo')
          .range(from, to)),
        relogioDoServidor(),
      ])
      if (!clock.agora) throw new Error(clock.aviso || 'O relógio erp_data_servidor não devolveu uma data válida.')
      setCompanyId(tenantId)
      setOrders(orderRows)
      setMachines(machineRows)
      setPrograms(programRows)
      setAgenda(agendaRows)
      setEntries(entryRows)
      setProcesses(processRows)
      setProducts(productRows)
      setNow(clock.agora)
    } catch (cause) {
      setError(messageOf(cause))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void load() }, [load])
  useEffect(() => { setOrderPage(0); setTimelinePage(0); setEntryPage(0) }, [query, machineFilter, statusFilter, sourceFilter])
  useEffect(() => { setCapacityPage(0); setProcessPage(0) }, [query, machineFilter])

  const orderMap = useMemo(() => new Map(orders.map(order => [order.id, order])), [orders])
  const machineMap = useMemo(() => new Map(machines.map(machine => [machine.id, machine])), [machines])
  const processMap = useMemo(() => new Map(processes.map(process => [process.id, process])), [processes])
  const productMap = useMemo(() => new Map(products.map(product => [product.id, product])), [products])
  const capacityRows = useMemo(() => buildPcpCapacityRows(machines, orders), [machines, orders])
  const timeline = useMemo(() => buildPcpTimeline(programs, agenda), [programs, agenda])
  const invalidTimelineCount = programs.length + agenda.length - timeline.length
  const summary = useMemo(() => now ? summarizePcpCockpit({ orders, machines, programs, agenda, entries, now }) : null, [orders, machines, programs, agenda, entries, now])
  const statusOptions = useMemo(() => Array.from(new Set(orders.map(order => order.status))).sort((left, right) => left.localeCompare(right)), [orders])

  const filteredCapacity = useMemo(() => {
    const term = normalizeText(query)
    return capacityRows.filter(row => {
      const matchesMachine = machineFilter === 'todas' || row.id === machineFilter
      const matchesQuery = !term || normalizeText(`${row.codigo} ${row.nome} ${row.status ?? ''}`).includes(term)
      return matchesMachine && matchesQuery
    })
  }, [capacityRows, machineFilter, query])

  const filteredProcesses = useMemo(() => {
    const term = normalizeText(query)
    return processes.filter(process => !term || normalizeText(`${process.codigo} ${process.nome} ${process.tipo}`).includes(term))
  }, [processes, query])

  const filteredOrders = useMemo(() => {
    if (!now) return []
    const term = normalizeText(query)
    return orders.map(order => {
      const product = order.produto_id ? productMap.get(order.produto_id) : undefined
      const machine = order.maquina_id ? machineMap.get(order.maquina_id) : undefined
      return { order, product, machine, classification: classifyPcpOrder(order, now) }
    }).filter(row => {
      const matchesMachine = machineFilter === 'todas' || row.order.maquina_id === machineFilter
      const matchesStatus = statusFilter === 'todos' || row.order.status === statusFilter
      const matchesQuery = !term || normalizeText(`${row.order.numero_op} ${row.product?.codigo ?? ''} ${row.product?.nome ?? ''} ${row.machine?.codigo ?? ''} ${row.machine?.nome ?? ''} ${row.order.status}`).includes(term)
      return matchesMachine && matchesStatus && matchesQuery
    })
  }, [now, orders, machineFilter, productMap, machineMap, query, statusFilter])

  const filteredTimeline = useMemo(() => {
    const term = normalizeText(query)
    return timeline.map(row => {
      const order = row.ordemProducaoId ? orderMap.get(row.ordemProducaoId) : undefined
      const machine = row.maquinaId ? machineMap.get(row.maquinaId) : undefined
      return { ...row, order, machine }
    }).filter(row => {
      const matchesMachine = machineFilter === 'todas' || row.maquinaId === machineFilter
      const matchesSource = sourceFilter === 'todas' || row.source === sourceFilter
      const sourceLabel = row.source === 'PROGRAMACAO' ? 'Programação finita' : 'Agenda de máquinas'
      const matchesQuery = !term || normalizeText(`${sourceLabel} ${row.order?.numero_op ?? ''} ${row.machine?.codigo ?? ''} ${row.machine?.nome ?? ''} ${row.status}`).includes(term)
      return matchesMachine && matchesSource && matchesQuery
    })
  }, [timeline, machineFilter, orderMap, machineMap, query, sourceFilter])

  const filteredEntries = useMemo(() => {
    const term = normalizeText(query)
    return entries.map(entry => {
      const order = entry.ordem_producao_id ? orderMap.get(entry.ordem_producao_id) : undefined
      const machine = entry.maquina_id ? machineMap.get(entry.maquina_id) : undefined
      const process = entry.processo_id ? processMap.get(entry.processo_id) : undefined
      return { entry, order, machine, process }
    }).filter(row => {
      const matchesMachine = machineFilter === 'todas' || row.entry.maquina_id === machineFilter
      const matchesQuery = !term || normalizeText(`${row.order?.numero_op ?? ''} ${row.machine?.codigo ?? ''} ${row.machine?.nome ?? ''} ${row.process?.codigo ?? ''} ${row.process?.nome ?? ''}`).includes(term)
      return matchesMachine && matchesQuery
    })
  }, [entries, machineFilter, orderMap, machineMap, processMap, query])

  const visibleCapacity = filteredCapacity.slice(capacityPage * PAGE_SIZE, (capacityPage + 1) * PAGE_SIZE)
  const visibleProcesses = filteredProcesses.slice(processPage * PAGE_SIZE, (processPage + 1) * PAGE_SIZE)
  const visibleOrders = filteredOrders.slice(orderPage * PAGE_SIZE, (orderPage + 1) * PAGE_SIZE)
  const visibleTimeline = filteredTimeline.slice(timelinePage * PAGE_SIZE, (timelinePage + 1) * PAGE_SIZE)
  const visibleEntries = filteredEntries.slice(entryPage * PAGE_SIZE, (entryPage + 1) * PAGE_SIZE)

  return (
    <div className="pcp-cockpit-content" aria-busy={loading}>
      <header className="ic-header">
        <div>
          <p className="ic-eyebrow">SYSNQRA ERP · Planejamento e Controle da Produção</p>
          <h1 className="ic-title">Central PCP</h1>
          <p className="ic-subtitle">Ordens, máquinas, capacidade, etapas, atrasos, programação e apontamentos em uma única visão operacional.</p>
        </div>
        <div className="ic-header-actions no-print">
          <Link className="ic-btn" to="/pageprincipal/pcp/capacidade">Capacidade</Link>
          <Link className="ic-btn" to="/pageprincipal/pcp/programacao-gantt">Programação finita</Link>
          <Link className="ic-btn" to="/pageprincipal/pcp/agenda-maquinas">Agenda de máquinas</Link>
          <button type="button" className="ic-btn ic-btn--primary" onClick={() => void load()} disabled={loading}>
            <RefreshCw size={14} /> {loading ? 'Atualizando…' : 'Atualizar'}
          </button>
        </div>
      </header>

      {error && <div className="ic-alert ic-alert--error" role="alert"><AlertTriangle size={16} />{error}</div>}
      {warning && <div className="ic-alert ic-alert--warning" role="status"><AlertTriangle size={16} />{warning}</div>}

      <section className="ic-kpis ic-kpis--4" aria-label="Indicadores da Central PCP">
        <article className="ic-kpi">
          <p className="ic-kpi-label">Ordens abertas</p>
          <p className="ic-kpi-value">{summary?.opsAbertas ?? '—'}</p>
          <p className="ic-kpi-note">Desconsidera concluídas, finalizadas e canceladas.</p>
        </article>
        <article className="ic-kpi ic-kpi--warning">
          <p className="ic-kpi-label">Ordens atrasadas</p>
          <p className="ic-kpi-value">{summary?.opsAtrasadas ?? '—'}</p>
          <p className="ic-kpi-note">Data prevista vencida e OP ainda aberta.</p>
        </article>
        <article className="ic-kpi">
          <p className="ic-kpi-label">Ocupação global</p>
          <p className="ic-kpi-value">{summary?.ocupacaoGlobal === null || summary?.ocupacaoGlobal === undefined ? '—' : `${summary.ocupacaoGlobal}%`}</p>
          <p className="ic-kpi-note">{summary ? `${summary.capacidadeConfigurada} de ${summary.maquinasCadastradas} máquinas com capacidade completa.` : 'Capacidade não calculada.'}</p>
        </article>
        <article className="ic-kpi ic-kpi--success">
          <p className="ic-kpi-label">Apontamentos</p>
          <p className="ic-kpi-value">{summary?.apontamentos ?? '—'}</p>
          <p className="ic-kpi-note">Registros reais de apontamento por processo.</p>
        </article>
      </section>

      <section className="ic-panel" aria-labelledby="pcp-filter-title">
        <div className="ic-panel-head">
          <div>
            <h2 className="ic-panel-title" id="pcp-filter-title">Filtros operacionais</h2>
            <p className="ic-panel-note">A pesquisa cruza OP, produto, máquina, processo, origem e status.</p>
          </div>
          <span className="ic-badge ic-badge--info">{companyId ? 'Empresa validada' : 'Validando empresa'}</span>
        </div>
        <div className="ic-filters">
          <label className="ic-field ic-span-2">
            <span className="ic-label">Pesquisar</span>
            <span className="ic-search"><Search size={14} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="OP, produto, máquina ou processo" /></span>
          </label>
          <label className="ic-field">
            <span className="ic-label">Máquina</span>
            <select value={machineFilter} onChange={event => setMachineFilter(event.target.value)}>
              <option value="todas">Todas as máquinas</option>
              {machines.map(machine => <option key={machine.id} value={machine.id}>{machine.codigo} · {machine.nome}</option>)}
            </select>
          </label>
          <label className="ic-field">
            <span className="ic-label">Status da OP</span>
            <select value={statusFilter} onChange={event => setStatusFilter(event.target.value)}>
              <option value="todos">Todos os status</option>
              {statusOptions.map(status => <option key={status} value={status}>{status}</option>)}
            </select>
          </label>
          <label className="ic-field">
            <span className="ic-label">Origem da programação</span>
            <select value={sourceFilter} onChange={event => setSourceFilter(event.target.value)}>
              <option value="todas">Todas as origens</option>
              <option value="PROGRAMACAO">Programação finita</option>
              <option value="AGENDA">Agenda de máquinas</option>
            </select>
          </label>
        </div>
      </section>

      <div className="ic-cockpit-grid">
        <section className="ic-panel" aria-labelledby="pcp-capacity-title">
          <div className="ic-panel-head">
            <div>
              <h2 className="ic-panel-title" id="pcp-capacity-title"><Gauge size={15} /> Capacidade por máquina</h2>
              <p className="ic-panel-note">Horas/dia × dias/semana; carga baseada nas OPs abertas. Ocupação não é OEE.</p>
            </div>
            <Link className="ic-btn ic-btn--sm no-print" to="/pageprincipal/pcp/capacidade">Abrir cadastro</Link>
          </div>
          <div className="ic-table-wrap">
            <table className="ic-table">
              <thead><tr><th>Máquina</th><th>Status</th><th className="ic-number">Capacidade semanal</th><th className="ic-number">Carga</th><th>Ocupação</th><th className="ic-number">OPs</th></tr></thead>
              <tbody>
                {loading ? <tr><td className="ic-empty" colSpan={6}>Consultando máquinas e ordens reais…</td></tr> : visibleCapacity.length === 0 ? <tr><td className="ic-empty" colSpan={6}>Nenhuma máquina encontrada para os filtros.</td></tr> : visibleCapacity.map(row => {
                  const tone = row.ocupacao === null ? 'neutral' : row.ocupacao > 100 ? 'danger' : row.ocupacao >= 85 ? 'warning' : 'ok'
                  return (
                    <tr key={row.id}>
                      <td><span className="ic-code">{row.codigo}</span><div className="ic-muted">{row.nome}</div></td>
                      <td><span className="ic-badge ic-badge--neutral">{row.status ?? '—'}</span></td>
                      <td className="ic-number">{row.capacidadeSemanal === null ? 'Não configurada' : `${numberBR(row.capacidadeSemanal)} h`}</td>
                      <td className="ic-number">{numberBR(row.cargaHoras)} h</td>
                      <td>
                        {row.ocupacao === null ? <span className="ic-badge ic-badge--warning">Sem capacidade</span> : <>
                          <progress className={`ic-meter ic-meter--${tone}`} max={Math.max(100, row.ocupacao)} value={row.ocupacao} aria-label={`Ocupação de ${row.codigo}`} />
                          <span className="ic-code">{row.ocupacao}%</span>
                        </>}
                      </td>
                      <td className="ic-number">{row.opsAtivas}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <Pagination page={capacityPage} total={filteredCapacity.length} onPage={setCapacityPage} label="capacidade das máquinas" />
        </section>

        <section className="ic-panel" aria-labelledby="pcp-process-title">
          <div className="ic-panel-head">
            <div>
              <h2 className="ic-panel-title" id="pcp-process-title"><Workflow size={15} /> Etapas industriais</h2>
              <p className="ic-panel-note">Cadastro real de processos, capacidade horária, ciclo e setup.</p>
            </div>
            <Link className="ic-btn ic-btn--sm no-print" to="/pageprincipal/pcp/fichas-processo">Abrir fichas</Link>
          </div>
          <div className="ic-table-wrap">
            <table className="ic-table">
              <thead><tr><th>Código</th><th>Processo</th><th>Tipo</th><th className="ic-number">Cap./hora</th><th className="ic-number">Ciclo</th><th className="ic-number">Setup</th></tr></thead>
              <tbody>
                {loading ? <tr><td className="ic-empty" colSpan={6}>Consultando processos industriais…</td></tr> : visibleProcesses.length === 0 ? <tr><td className="ic-empty" colSpan={6}>Nenhum processo encontrado para os filtros.</td></tr> : visibleProcesses.map(process => (
                  <tr key={process.id}>
                    <td><span className="ic-code">{process.codigo}</span><div className="ic-muted">{process.ativo ? 'Ativo' : 'Inativo'}</div></td>
                    <td className="ic-cell-strong">{process.nome}</td>
                    <td><span className="ic-badge ic-badge--neutral">{process.tipo}</span></td>
                    <td className="ic-number">{numberBR(process.capacidade_hora)}</td>
                    <td className="ic-number">{process.ciclo_padrao_seg === null ? '—' : `${numberBR(process.ciclo_padrao_seg)} s`}</td>
                    <td className="ic-number">{process.setup_padrao_min === null ? '—' : `${numberBR(process.setup_padrao_min)} min`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={processPage} total={filteredProcesses.length} onPage={setProcessPage} label="etapas industriais" />
        </section>
      </div>

      <section className="ic-panel" aria-labelledby="pcp-orders-title">
        <div className="ic-panel-head">
          <div>
            <h2 className="ic-panel-title" id="pcp-orders-title"><ClipboardList size={15} /> Ordens de produção</h2>
            <p className="ic-panel-note">Atraso calculado pela data prevista e pelo status da OP, usando o relógio do servidor.</p>
          </div>
          <Link className="ic-btn ic-btn--sm no-print" to="/pageprincipal/pcp/ordens">Abrir ordens</Link>
        </div>
        <div className="ic-table-wrap">
          <table className="ic-table">
            <thead><tr><th>OP</th><th>Produto</th><th>Máquina</th><th className="ic-number">Quantidade</th><th>Previsto</th><th>Situação</th><th className="ic-number">Atraso</th><th className="ic-number">Horas estimadas</th></tr></thead>
            <tbody>
              {loading ? <tr><td className="ic-empty" colSpan={8}>Consultando ordens de produção…</td></tr> : visibleOrders.length === 0 ? <tr><td className="ic-empty" colSpan={8}>Nenhuma ordem encontrada para os filtros.</td></tr> : visibleOrders.map(({ order, product, machine, classification }) => (
                <tr key={order.id}>
                  <td><span className="ic-code">{order.numero_op}</span><div className="ic-muted">{order.status}</div></td>
                  <td className="ic-cell-strong">{product ? `${product.codigo} · ${product.nome}` : order.produto_id ?? '—'}</td>
                  <td>{machine ? `${machine.codigo} · ${machine.nome}` : 'Não vinculada'}</td>
                  <td className="ic-number">{numberBR(order.quantidade)}</td>
                  <td>{dateBR(order.data_prevista)}</td>
                  <td><span className={orderBadgeClass(classification.code)}>{classification.label}</span></td>
                  <td className="ic-number">{classification.diasAtraso > 0 ? `${classification.diasAtraso} dia(s)` : '—'}</td>
                  <td className="ic-number">{numberBR(order.tempo_estimado_horas)} h</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination page={orderPage} total={filteredOrders.length} onPage={setOrderPage} label="ordens de produção" />
      </section>

      <section className="ic-panel" aria-labelledby="pcp-timeline-title">
        <div className="ic-panel-head">
          <div>
            <h2 className="ic-panel-title" id="pcp-timeline-title"><CalendarClock size={15} /> Timeline de programação</h2>
            <p className="ic-panel-note">Programação finita e Agenda de máquinas permanecem fontes distintas, sem conversão automática.</p>
          </div>
          <span className="ic-badge ic-badge--info">{filteredTimeline.length} registro(s)</span>
        </div>
        {invalidTimelineCount > 0 && <div className="ic-alert ic-alert--warning" role="status"><AlertTriangle size={16} />{invalidTimelineCount} registro(s) com intervalo inválido foram excluídos da timeline.</div>}
        <div className="ic-table-wrap">
          <table className="ic-table">
            <thead><tr><th>Origem</th><th>OP</th><th>Máquina</th><th>Início</th><th>Fim</th><th className="ic-number">Duração</th><th>Status</th></tr></thead>
            <tbody>
              {loading ? <tr><td className="ic-empty" colSpan={7}>Consultando programação e agenda…</td></tr> : visibleTimeline.length === 0 ? <tr><td className="ic-empty" colSpan={7}>Nenhum registro de programação encontrado para os filtros.</td></tr> : visibleTimeline.map(row => (
                <tr key={`${row.source}-${row.id}`}>
                  <td><span className={`ic-badge ${row.source === 'PROGRAMACAO' ? 'ic-badge--info' : 'ic-badge--warning'}`}>{row.source === 'PROGRAMACAO' ? 'Programação finita' : 'Agenda de máquinas'}</span></td>
                  <td><span className="ic-code">{row.order?.numero_op ?? row.ordemProducaoId ?? 'Sem OP'}</span></td>
                  <td>{row.machine ? `${row.machine.codigo} · ${row.machine.nome}` : row.maquinaId ?? 'Não vinculada'}</td>
                  <td>{dateTimeBR(row.start)}</td>
                  <td>{dateTimeBR(row.end)}</td>
                  <td className="ic-number">{numberBR(row.durationHours)} h</td>
                  <td><span className="ic-badge ic-badge--neutral">{row.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination page={timelinePage} total={filteredTimeline.length} onPage={setTimelinePage} label="timeline de programação" />
      </section>

      <section className="ic-panel" aria-labelledby="pcp-entries-title">
        <div className="ic-panel-head">
          <div>
            <h2 className="ic-panel-title" id="pcp-entries-title"><Factory size={15} /> Apontamentos recentes</h2>
            <p className="ic-panel-note">Quantidades boas e refugadas permanecem por registro; não são somadas entre produtos com unidades distintas.</p>
          </div>
          <Link className="ic-btn ic-btn--sm no-print" to="/pageprincipal/pcp?aba=apontamento">Abrir apontamento</Link>
        </div>
        <div className="ic-table-wrap">
          <table className="ic-table">
            <thead><tr><th>OP</th><th>Máquina</th><th>Processo</th><th>Início</th><th>Fim</th><th className="ic-number">Quantidade boa</th><th className="ic-number">Refugada</th></tr></thead>
            <tbody>
              {loading ? <tr><td className="ic-empty" colSpan={7}>Consultando apontamentos reais…</td></tr> : visibleEntries.length === 0 ? <tr><td className="ic-empty" colSpan={7}>Nenhum apontamento encontrado para os filtros.</td></tr> : visibleEntries.map(({ entry, order, machine, process }) => (
                <tr key={entry.id}>
                  <td><span className="ic-code">{order?.numero_op ?? entry.ordem_producao_id ?? 'Sem OP'}</span></td>
                  <td>{machine ? `${machine.codigo} · ${machine.nome}` : entry.maquina_id ?? 'Não vinculada'}</td>
                  <td>{process ? `${process.codigo} · ${process.nome}` : entry.processo_id ?? 'Sem processo'}</td>
                  <td>{dateTimeBR(entry.inicio_em)}</td>
                  <td>{entry.fim_em ? dateTimeBR(entry.fim_em) : <span className="ic-badge ic-badge--warning">Em aberto</span>}</td>
                  <td className="ic-number">{numberBR(entry.quantidade_boa)}</td>
                  <td className="ic-number">{numberBR(entry.quantidade_refugada)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination page={entryPage} total={filteredEntries.length} onPage={setEntryPage} label="apontamentos recentes" />
      </section>

      <footer className="ic-footer">
        <span>SYSNQRA ERP · Central PCP</span>
        <span>Consulta limitada à empresa da sessão · Relógio de referência: {now ? dateTimeBR(now.toISOString()) : '—'}</span>
      </footer>
    </div>
  )
}

