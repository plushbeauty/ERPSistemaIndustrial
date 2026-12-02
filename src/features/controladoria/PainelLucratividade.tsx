/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-02
 * @REVISAO: REV-CONTROLADORIA-LUCRATIVIDADE-PAGINACAO-TENANT-20261202-02
 * @STATUS_APROVACAO: INTEGRACAO DA ROTINA REAL AUTORIZADA; CONSULTA MULTIEMPRESA SEM LIMITES ARTIFICIAIS.
 */
import { useMemo, useState } from 'react'
import { ArrowLeft, Calculator, Info } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import { fetchAllPages } from '../../lib/supabasePagination'

type Order = { id: string; numero: string | null; cliente_id: string | null }
type Item = { id: string; pedido_id: string; descricao: string | null; quantidade: number | string | null; valor_unitario: number | string | null; total: number | string | null; preco_custo_industrial: number | string | null }
type Client = { id: string; nome: string }
type Row = { id: string; numero: string; cliente: string; produtos: string; faturamento: number; custo: number; custoCompleto: boolean }

const money = (value: number) => value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const CHUNK_SIZE = 250

function chunks<T>(values: T[], size: number): T[][] {
  const result: T[][] = []
  for (let index = 0; index < values.length; index += size) result.push(values.slice(index, index + size))
  return result
}

export default function PainelLucratividade() {
  const navigate = useNavigate()
  const now = new Date()
  const [month, setMonth] = useState(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`)
  const [target, setTarget] = useState('25')
  const [rows, setRows] = useState<Row[]>([])
  const [loaded, setLoaded] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const load = async () => {
    if (loading) return
    if (!month || !/^\\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
      setError('Informe uma competência válida.')
      return
    }
    const targetValue = Number(target.replace(',', '.'))
    if (!Number.isFinite(targetValue) || targetValue < 0 || targetValue > 100) {
      setError('A Margem Alvo deve estar entre 0 e 100%.')
      return
    }

    setLoading(true)
    setError('')
    setLoaded(false)
    setRows([])
    try {
      const company = await supabase.rpc('erp_current_empresa_id')
      if (company.error) throw company.error
      if (!company.data) throw new Error('Empresa de trabalho não identificada.')
      const tenant = String(company.data)

      const [year, monthNumber] = month.split('-').map(Number)
      const start = `${month}-01`
      const end = new Date(Date.UTC(year, monthNumber, 1)).toISOString().slice(0, 10)

      const orderRows = await fetchAllPages<Order>((from, to) => supabase
        .from('erp_pedidos_venda')
        .select('id,numero,cliente_id', { count: 'exact' })
        .eq('empresa_id', tenant)
        .gte('data_entrada', start)
        .lt('data_entrada', end)
        .not('status', 'in', '("CANCELADO","CANCELADA","RASCUNHO")')
        .order('data_entrada', { ascending: false })
        .range(from, to))

      const ids = orderRows.map(order => order.id)
      const clientIds = [...new Set(orderRows.map(order => order.cliente_id).filter((id): id is string => Boolean(id)))]

      const itemRows: Item[] = []
      for (const orderIds of chunks(ids, CHUNK_SIZE)) {
        const pageRows = await fetchAllPages<Item>((from, to) => supabase
          .from('erp_pedidos_venda_itens')
          .select('id,pedido_id,descricao,quantidade,valor_unitario,total,preco_custo_industrial', { count: 'exact' })
          .eq('empresa_id', tenant)
          .in('pedido_id', orderIds)
          .order('pedido_id', { ascending: true })
          .range(from, to))
        itemRows.push(...pageRows)
      }

      const clientRows: Client[] = []
      for (const clientChunk of chunks(clientIds, CHUNK_SIZE)) {
        const pageRows = await fetchAllPages<Client>((from, to) => supabase
          .from('erp_clientes')
          .select('id,nome', { count: 'exact' })
          .eq('empresa_id', tenant)
          .in('id', clientChunk)
          .range(from, to))
        clientRows.push(...pageRows)
      }

      const clientMap = new Map(clientRows.map(client => [client.id, client.nome]))
      const orderMap = new Map(orderRows.map(order => [order.id, order]))
      const grouped = new Map<string, Row>()

      for (const order of orderRows) {
        grouped.set(order.id, {
          id: order.id,
          numero: String(order.numero ?? order.id.slice(0, 8)),
          cliente: order.cliente_id ? clientMap.get(order.cliente_id) ?? '—' : '—',
          produtos: '',
          faturamento: 0,
          custo: 0,
          custoCompleto: false,
        })
      }

      const itemsSeen = new Set<string>()
      for (const item of itemRows) {
        const order = orderMap.get(item.pedido_id)
        const current = grouped.get(item.pedido_id)
        if (!order || !current) continue

        const quantity = Number(item.quantidade ?? 0)
        const unitPrice = Number(item.valor_unitario ?? 0)
        const itemRevenue = item.total === null || item.total === undefined
          ? quantity * unitPrice
          : Number(item.total)
        const rawCost = item.preco_custo_industrial
        const hasCost = rawCost !== null && rawCost !== undefined && Number.isFinite(Number(rawCost))
        const cost = hasCost ? Number(rawCost) * quantity : 0

        if (!Number.isFinite(quantity) || !Number.isFinite(unitPrice) || !Number.isFinite(itemRevenue) || (hasCost && !Number.isFinite(cost))) {
          throw new Error(`Valores inválidos no item ${item.id}; apuração interrompida para evitar margem incorreta.`)
        }

        current.faturamento += itemRevenue
        current.custo += cost
        current.custoCompleto = itemsSeen.has(order.id) ? current.custoCompleto && hasCost : hasCost
        itemsSeen.add(order.id)

        const description = String(item.descricao ?? '').trim()
        if (description && !current.produtos.split(' · ').includes(description)) {
          current.produtos = current.produtos ? current.produtos + ' · ' + description : description
        }
      }

      setRows([...grouped.values()])
      setLoaded(true)
    } catch (cause) {
      setRows([])
      setError(cause instanceof Error ? cause.message : 'Falha ao consultar pedidos, itens e custos da empresa ativa.')
    } finally {
      setLoading(false)
    }
  }

  const totals = useMemo(() => rows.reduce((sum, row) => ({
    revenue: sum.revenue + row.faturamento,
    cost: sum.cost + (row.custoCompleto ? row.custo : 0),
  }), { revenue: 0, cost: 0 }), [rows])
  const targetValue = Number(target.replace(',', '.'))

  return (
    <main className="min-h-full bg-[var(--ui-canvas)] p-3 text-[var(--ui-ink)]">
      <div className="mx-auto max-w-[1600px] space-y-3">
        <header className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => navigate(-1)} className="erp-btn-secondary inline-flex items-center gap-2">
            <ArrowLeft size={15} />Voltar
          </button>
          <div className="min-w-0 flex-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--ui-brand)]">Controladoria › Lucratividade e Margens</div>
            <h1 className="mt-1 text-[16px] font-bold">Controladoria de Custos, Margens Industriais e Lucratividade</h1>
            <p className="mt-1 text-[11px] text-[var(--ui-muted)]">Análise por pedido com faturamento e custo industrial efetivamente cadastrados.</p>
          </div>
        </header>

        <section className="rounded-md border border-[var(--ui-line)] bg-white p-4 shadow-sm">
          <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-[200px_150px_160px]">
            <div>
              <label htmlFor="lucratividade-month" className="mb-1 block text-[11px] font-semibold">Mês / Competência *</label>
              <input id="lucratividade-month" type="month" className="w-[200px] max-w-full" value={month} onChange={event => setMonth(event.target.value)} disabled={loading} />
            </div>
            <div>
              <label htmlFor="lucratividade-target" className="mb-1 block text-[11px] font-semibold">Margem Alvo % *</label>
              <input id="lucratividade-target" type="number" min="0" max="100" step="0.01" className="w-[150px] max-w-full text-right" value={target} onChange={event => setTarget(event.target.value)} disabled={loading} />
            </div>
            <button type="button" onClick={() => void load()} disabled={loading} className="erp-btn-primary inline-flex w-[160px] items-center justify-center gap-2">
              <Calculator size={15} />{loading ? 'Consultando…' : 'Filtrar Custos'}
            </button>
          </div>
          <p className="mt-3 flex items-start gap-2 text-[11px] text-[var(--ui-muted)]">
            <Info size={14} className="mt-0.5 shrink-0" />
            A consulta percorre todas as páginas de pedidos e itens da competência. Pedidos sem custo industrial completo não recebem margem calculada.
          </p>
        </section>

        {error && <div role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-700">{error}</div>}

        <section className="overflow-hidden rounded-md border border-[var(--ui-line)] bg-white shadow-sm">
          <div className="flex min-h-12 items-center justify-between border-b border-[var(--ui-line)] px-4">
            <h2 className="text-[13px] font-bold">Apuração de Margem por Pedido</h2>
            <span className="rounded-full bg-[#eaf4f8] px-3 py-1 text-[11px] font-semibold text-[#355766]">{loaded ? rows.length : 0} pedido(s)</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px] border-collapse text-[11px]">
              <thead className="bg-[#eaf4f8] text-[#355766]">
                <tr className="h-9">
                  <th scope="col" className="w-[110px] px-3 text-left font-semibold">Nº Pedido</th>
                  <th scope="col" className="px-3 text-left font-semibold">Razão Social / Produtos</th>
                  <th scope="col" className="w-[160px] px-3 text-right font-semibold">Faturamento Bruto</th>
                  <th scope="col" className="w-[160px] px-3 text-right font-semibold">Custo Fabricação</th>
                  <th scope="col" className="w-[150px] px-3 text-right font-semibold">Margem Bruta</th>
                  <th scope="col" className="w-[190px] px-3 text-center font-semibold">Taxa de Margem</th>
                </tr>
              </thead>
              <tbody>
                {loading && <tr><td colSpan={6} className="h-20 text-center text-[12px] text-[var(--ui-muted)]">Consultando pedidos reais da empresa…</td></tr>}
                {!loading && loaded && rows.map(row => {
                  const margin = row.faturamento - row.custo
                  const rate = row.faturamento > 0 ? margin / row.faturamento * 100 : 0
                  const meetsTarget = row.custoCompleto && rate >= targetValue
                  return (
                    <tr key={row.id} className="h-10 border-b border-[var(--ui-line-subtle)] even:bg-[#f8fbfc]">
                      <td className="px-3 font-semibold">{row.numero}</td>
                      <td className="px-3">{row.cliente} · {row.produtos || '—'}</td>
                      <td className="px-3 text-right tabular-nums">{money(row.faturamento)}</td>
                      <td className="px-3 text-right tabular-nums">{row.custoCompleto ? money(row.custo) : '—'}</td>
                      <td className="px-3 text-right tabular-nums">{row.custoCompleto ? money(margin) : '—'}</td>
                      <td className="px-3 text-center">
                        {row.custoCompleto
                          ? <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${meetsTarget ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>{rate.toFixed(2).replace('.', ',')}%</span>
                          : <span className="rounded-full bg-[#fff4e5] px-2.5 py-1 text-[10px] font-bold text-[#85520a]">CUSTO PENDENTE</span>}
                      </td>
                    </tr>
                  )
                })}
                {!loading && loaded && rows.length === 0 && <tr><td colSpan={6} className="h-20 text-center text-[12px] text-[var(--ui-muted)]">Nenhum pedido encontrado para a competência selecionada.</td></tr>}
                {!loaded && !loading && <tr><td colSpan={6} className="h-20 text-center text-[12px] text-[var(--ui-muted)]">Selecione a competência e clique em Filtrar Custos.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
        {loaded && (
          <footer className="flex flex-wrap justify-end gap-5 rounded-md border border-[var(--ui-line)] bg-white px-4 py-3 text-[12px] font-bold">
            <span>Faturamento bruto: {money(totals.revenue)}</span>
            <span>Custo apurado: {money(totals.cost)}</span>
          </footer>
        )}
      </div>
    </main>
  )
}
