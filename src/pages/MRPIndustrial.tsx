/**
 * SYSNQRA — Engenharia e PCP | Explosão MRP / Necessidade de Materiais.
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-02
 * @REVISAO: REV-MRP-WORKSPACE-RBAC-ALERTAS-20261202-06
 * @STATUS_APROVACAO: REVISÃO VISUAL, FUNCIONAL E DE RBAC AUTORIZADA PELO PROPRIETÁRIO EM 2026-12-02.
 * Usa a RPC transacional existente; todas as leituras são filtradas pela empresa autenticada.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Calculator, Factory, Package, Play, RefreshCw, ShoppingCart } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import { fetchAllPages } from '../lib/supabasePagination'
import { createSectorNotification } from '../services/sectorNotifications'

type Product = {
  id: string
  codigo: string
  nome: string
  estoque_atual: number | null
  fabricado: boolean | null
  ativo: boolean
}

type Need = {
  id: string
  componente_id: string
  nivel: number
  quantidade_bruta: number
  estoque_atual: number
  reservado: number
  quantidade_disponivel: number
  necessidade_liquida: number
  sugestao: 'SEM_NECESSIDADE' | 'COMPRAR' | 'PRODUZIR' | string
}

type Run = {
  id: string
  produto_raiz_id: string
  quantidade_raiz: number
  demanda_ref: string | null
  status: string
  created_at: string
}

type LoadResult = { empresaId: string; selectedRunId: string }

const numberFormat = (value: number, digits = 3) =>
  Number(value || 0).toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: digits })

const dateFormat = (value: string) => {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(date)
}

export default function MRPIndustrial() {
  const [companyId, setCompanyId] = useState('')
  const [products, setProducts] = useState<Product[]>([])
  const [runs, setRuns] = useState<Run[]>([])
  const [needs, setNeeds] = useState<Need[]>([])
  const [productId, setProductId] = useState('')
  const [quantity, setQuantity] = useState('')
  const [demandRef, setDemandRef] = useState('')
  const [selectedRun, setSelectedRun] = useState('')
  const [loading, setLoading] = useState(true)
  const [loadingNeeds, setLoadingNeeds] = useState(false)
  const [busy, setBusy] = useState(false)
  const [canCreate, setCanCreate] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const productMap = useMemo(() => new Map(products.map(product => [product.id, product])), [products])
  const activeProducts = useMemo(() => products.filter(product => product.ativo), [products])
  const shortages = useMemo(() => needs.filter(item => Number(item.necessidade_liquida) > 0), [needs])
  const purchaseSuggestions = useMemo(() => shortages.filter(item => item.sugestao === 'COMPRAR'), [shortages])
  const productionSuggestions = useMemo(() => shortages.filter(item => item.sugestao === 'PRODUZIR'), [shortages])

  const productName = useCallback((id: string) => {
    const product = productMap.get(id)
    return product ? `${product.codigo} — ${product.nome}` : 'Produto não localizado nesta empresa'
  }, [productMap])

  const loadNeeds = useCallback(async (runId: string, tenantId: string): Promise<Need[] | null> => {
    if (!runId || !tenantId) {
      setNeeds([])
      setSelectedRun('')
      return []
    }
    setLoadingNeeds(true)
    try {
      const rows = await fetchAllPages<Need>((from, to) =>
        supabase
          .from('erp_mrp_necessidades')
          .select('id,componente_id,nivel,quantidade_bruta,estoque_atual,reservado,quantidade_disponivel,necessidade_liquida,sugestao')
          .eq('empresa_id', tenantId)
          .eq('run_id', runId)
          .order('nivel')
          .order('componente_id')
          .range(from, to),
      )
      setNeeds(rows)
      setSelectedRun(runId)
      return rows
    } catch (cause) {
      setNeeds([])
      setError(cause instanceof Error ? cause.message : 'Falha ao carregar as necessidades calculadas.')
      return null
    } finally {
      setLoadingNeeds(false)
    }
  }, [])

  const load = useCallback(async (preferredRunId = ''): Promise<LoadResult | null> => {
    setLoading(true)
    setError('')
    try {
      const tenant = await supabase.rpc('erp_current_empresa_id')
      if (tenant.error) throw tenant.error
      if (!tenant.data) throw new Error('Não foi possível identificar a empresa da sessão autenticada.')
      const tenantId = String(tenant.data)
      const master = await supabase.rpc('erp_is_master')
      if (master.error) throw master.error
      const productionCodes = ['production.read', 'production.create', 'production.update', 'production.approve']
      const purchaseCodes = ['purchases.read', 'purchases.create', 'purchases.update', 'purchases.approve']
      const [productionResults, purchaseResults, legacyPurchaseRead] = await Promise.all([
        Promise.all(productionCodes.map(p_code => supabase.rpc('erp_has_permission', { p_code }))),
        Promise.all(purchaseCodes.map(p_code => supabase.rpc('erp_has_permission', { p_code }))),
        supabase.rpc('erp_has_permission', { p_modulo: 'compras', p_acao: 'ver' }),
      ])
      const deniedOrFailed = [...productionResults, ...purchaseResults, legacyPurchaseRead].find(result => result.error)
      if (deniedOrFailed?.error) throw deniedOrFailed.error
      const hasProductionAccess = productionResults.some(result => Boolean(result.data))
      if (!master.data && !hasProductionAccess) {
        setCanCreate(false)
        throw new Error('Seu usuário não possui permissão de leitura ou execução do MRP (production.read/create/update/approve).')
      }
      const hasPurchaseRead = purchaseResults.some(result => Boolean(result.data)) || Boolean(legacyPurchaseRead.data)
      const canExecute = Boolean(master.data) || (Boolean(productionResults[1]?.data) && hasPurchaseRead)
      setCanCreate(canExecute)
      if (!canExecute && !master.data && !productionResults[1]?.data) {
        setMessage('Consulta liberada; para executar a explosão, solicite a permissão production.create.')
      } else if (!canExecute && productionResults[1]?.data) {
        setMessage('Cálculo bloqueado: para considerar compras abertas sem subestimar a necessidade, o perfil também precisa de acesso de leitura a Compras.')
      }

      const [productRows, runRows] = await Promise.all([
        fetchAllPages<Product>((from, to) =>
          supabase
            .from('erp_produtos')
            .select('id,codigo,nome,estoque_atual,fabricado,ativo')
            .eq('empresa_id', tenantId)
            .order('codigo')
            .range(from, to),
        ),
        fetchAllPages<Run>((from, to) =>
          supabase
            .from('erp_mrp_runs')
            .select('id,produto_raiz_id,quantidade_raiz,demanda_ref,status,created_at')
            .eq('empresa_id', tenantId)
            .order('created_at', { ascending: false })
            .range(from, to),
        ),
      ])

      setCompanyId(tenantId)
      setProducts(productRows)
      setRuns(runRows)
      const nextRunId = runRows.some(run => run.id === preferredRunId)
        ? preferredRunId
        : (runRows[0]?.id ?? '')
      setSelectedRun(nextRunId)
      if (!nextRunId) setNeeds([])
      return { empresaId: tenantId, selectedRunId: nextRunId }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Falha ao carregar os dados do MRP.')
      setProducts([])
      setRuns([])
      setNeeds([])
      setCanCreate(false)
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    void (async () => {
      const result = await load('')
      if (active && result?.selectedRunId) {
        await loadNeeds(result.selectedRunId, result.empresaId)
      }
    })()
    return () => { active = false }
  }, [load, loadNeeds])

  const notifyCriticalNeeds = useCallback(async (tenantId: string, runId: string, rows: Need[]) => {
    const toBuy = rows.filter(item => Number(item.necessidade_liquida) > 0 && item.sugestao === 'COMPRAR')
    const toProduce = rows.filter(item => Number(item.necessidade_liquida) > 0 && item.sugestao === 'PRODUZIR')
    const notifications = []

    if (toBuy.length) {
      notifications.push(createSectorNotification({
        empresa_id: tenantId,
        setor_origem: 'PCP',
        setor_destino: 'COMPRAS',
        titulo: `MRP: ${toBuy.length} item(ns) com necessidade de compra`,
        mensagem: `A execução ${runId.slice(0, 8)} identificou ${toBuy.length} componente(s) com necessidade líquida maior que zero. Consulte a explosão MRP para conferir quantidades e estoque.`,
        rota_destino: '/pageprincipal/pcp/mrp-ii',
      }))
    }
    if (toProduce.length) {
      notifications.push(createSectorNotification({
        empresa_id: tenantId,
        setor_origem: 'PCP',
        setor_destino: 'PCP',
        titulo: `MRP: ${toProduce.length} item(ns) para produzir`,
        mensagem: `A execução ${runId.slice(0, 8)} identificou ${toProduce.length} componente(s) fabricados com necessidade líquida maior que zero. Consulte as sugestões antes de gerar ordens.`,
        rota_destino: '/pageprincipal/pcp/mrp-ii',
      }))
    }

    if (!notifications.length) return ''
    const results = await Promise.allSettled(notifications)
    return results.some(result => result.status === 'rejected')
      ? ' O cálculo foi salvo, mas uma notificação não pôde ser enviada ao setor; confira o vínculo do setor e as permissões.'
      : ' Alertas enviados aos setores responsáveis.'
  }, [])

  async function refreshAll() {
    const result = await load(selectedRun)
    if (result?.selectedRunId) {
      await loadNeeds(result.selectedRunId, result.empresaId)
    }
  }

  async function calculate() {
    setError('')
    setMessage('')
    const qty = Number(quantity)
    if (!canCreate) {
      setError('Para executar o MRP, o perfil precisa de production.create e acesso de leitura a Compras (purchases.read ou equivalente).')
      return
    }
    if (!companyId || !productId || !Number.isFinite(qty) || qty <= 0) {
      setError('Selecione o produto raiz e informe uma quantidade maior que zero.')
      return
    }

    setBusy(true)
    try {
      const result = await supabase.rpc('erp_mrp_explodir', {
        p_produto_id: productId,
        p_quantidade: qty,
        p_demanda_ref: demandRef.trim() || null,
      })
      if (result.error) throw result.error
      if (!result.data) throw new Error('A RPC não retornou o identificador da execução MRP.')

      const runId = String(result.data)
      const refreshed = await load(runId)
      if (!refreshed) throw new Error('O MRP foi executado, mas não foi possível atualizar o histórico.')
      const calculatedNeeds = await loadNeeds(runId, refreshed.empresaId)
      if (calculatedNeeds === null) throw new Error('A execução foi registrada, mas não foi possível consultar as necessidades calculadas.')
      const notificationMessage = await notifyCriticalNeeds(refreshed.empresaId, runId, calculatedNeeds)
      setMessage(`Explosão MRP ${runId.slice(0, 8)} calculada e registrada. ${calculatedNeeds.length} componente(s) analisado(s).${notificationMessage}`)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível executar o MRP.')
    } finally {
      setBusy(false)
    }
  }

  async function openRun(run: Run) {
    setError('')
    setMessage('')
    setSelectedRun(run.id)
    await loadNeeds(run.id, companyId)
  }

  return (
    <main className="pcp-modern-page pcp-hosted-by-synqra erp-mrp-page min-h-full space-y-4 p-3 text-[var(--ui-ink)] md:p-4">
      <section className="rounded-lg border border-[var(--ui-line)] bg-white p-4 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[.12em] text-[var(--ui-brand)]">Engenharia e PCP</p>
            <h1 className="mt-1 text-lg font-bold text-[var(--ui-ink)]">Explosão de MRP / Necessidade de Materiais</h1>
            <p className="mt-1 text-xs text-[var(--ui-muted)]">Explosão multinível da ficha técnica ativa, com estoque, reservas, compras abertas e sugestões de suprimento.</p>
          </div>
          <button type="button" className="erp-btn-secondary inline-flex items-center gap-2" onClick={() => void refreshAll()} disabled={loading || busy}>
            <RefreshCw size={14} /> Atualizar
          </button>
        </div>

        <div className="grid grid-cols-1 items-end gap-3 lg:grid-cols-[minmax(240px,1.25fr)_180px_minmax(220px,1fr)_150px]">
          <label className="block min-w-0">
            Produto raiz (SKU)
            <select className="mt-1 w-full" value={productId} onChange={event => setProductId(event.target.value)} disabled={loading || busy}>
              <option value="">Selecione o produto</option>
              {activeProducts.map(product => <option key={product.id} value={product.id}>{product.codigo} — {product.nome}</option>)}
            </select>
          </label>
          <label className="block min-w-0">
            Quantidade demanda
            <input className="mt-1 w-full" type="number" min="0.001" step="0.001" value={quantity} onChange={event => setQuantity(event.target.value)} placeholder="0,000" disabled={busy} />
          </label>
          <label className="block min-w-0">
            Referência da demanda
            <input className="mt-1 w-full" value={demandRef} onChange={event => setDemandRef(event.target.value)} maxLength={180} placeholder="Pedido, OP, previsão..." disabled={busy} />
          </label>
          <button type="button" className="erp-btn-primary inline-flex items-center justify-center gap-2" onClick={() => void calculate()} disabled={busy || loading || !canCreate || !productId || !quantity}>
            <Play size={14} /> {busy ? 'Calculando...' : 'Calcular MRP'}
          </button>
        </div>
      </section>

      {(error || message) && (
        <div role={error ? 'alert' : 'status'} className={error ? 'rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800' : 'rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800'}>
          {error || message}
        </div>
      )}

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <article className="flex h-[92px] flex-col justify-between rounded-lg border border-[var(--ui-line)] bg-white p-3 shadow-sm">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--ui-muted)]">Itens analisados (estrutura)</span>
          <strong className="text-2xl font-bold tabular-nums">{needs.length}</strong>
        </article>
        <article className="flex h-[92px] flex-col justify-between rounded-lg border border-[var(--ui-line)] bg-white p-3 shadow-sm">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--ui-muted)]">Itens com falta (líquida &gt; 0)</span>
          <strong className="text-2xl font-bold tabular-nums">{shortages.length}</strong>
        </article>
        <article className="flex h-[92px] flex-col justify-between rounded-lg border border-[var(--ui-line)] bg-white p-3 shadow-sm">
          <span className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-[var(--ui-muted)]"><ShoppingCart size={13} /> Sugestões de compra (MP)</span>
          <strong className="text-2xl font-bold tabular-nums">{purchaseSuggestions.length}</strong>
        </article>
        <article className="flex h-[92px] flex-col justify-between rounded-lg border border-[var(--ui-line)] bg-white p-3 shadow-sm">
          <span className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-[var(--ui-muted)]"><Factory size={13} /> Ordens de produção sugeridas</span>
          <strong className="text-2xl font-bold tabular-nums">{productionSuggestions.length}</strong>
        </article>
      </section>

      <section className="overflow-hidden rounded-lg border border-[var(--ui-line)] bg-white shadow-sm">
        <header className="border-b border-[var(--ui-line)] px-3 py-2.5">
          <h2 className="text-sm font-bold text-[var(--ui-ink)]">1. Histórico de execuções MRP</h2>
          <p className="mt-0.5 text-[11px] text-[var(--ui-muted)]">Execuções da empresa autenticada · {runs.length} registro(s)</p>
        </header>
        <div className="max-h-[165px] overflow-auto">
          <table className="w-full min-w-[760px] text-left">
            <thead className="sticky top-0 z-[1]"><tr><th>Data / hora</th><th>Produto raiz</th><th className="text-right">Qtd. raiz</th><th>Referência demanda</th><th>Status</th><th className="text-right">Ação</th></tr></thead>
            <tbody>
              {runs.map(run => (
                <tr key={run.id} className={selectedRun === run.id ? 'bg-[var(--ui-table-hover)]' : ''}>
                  <td>{dateFormat(run.created_at)}</td>
                  <td>{productName(run.produto_raiz_id)}</td>
                  <td className="text-right tabular-nums">{numberFormat(run.quantidade_raiz, 6)}</td>
                  <td>{run.demanda_ref || '—'}</td>
                  <td>{run.status}</td>
                  <td className="text-right"><button type="button" className="erp-btn-secondary" onClick={() => void openRun(run)} disabled={loadingNeeds}>{selectedRun === run.id ? 'Selecionada' : 'Abrir'}</button></td>
                </tr>
              ))}
              {!loading && !runs.length && <tr><td colSpan={6} className="py-8 text-center text-[var(--ui-muted)]">Nenhuma execução MRP registrada para esta empresa.</td></tr>}
              {loading && <tr><td colSpan={6} className="py-8 text-center text-[var(--ui-muted)]">Carregando histórico real do Supabase...</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <section className="overflow-hidden rounded-lg border border-[var(--ui-line)] bg-white shadow-sm">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ui-line)] px-3 py-2.5">
          <div>
            <h2 className="text-sm font-bold text-[var(--ui-ink)]">2. Explosão multinível — necessidades calculadas</h2>
            <p className="mt-0.5 text-[11px] text-[var(--ui-muted)]">Consumo bruto, estoque, reservas, disponibilidade e sugestão líquida por componente.</p>
          </div>
          <span className="rounded-md border border-[var(--ui-line)] bg-[var(--ui-canvas)] px-2 py-1 text-[11px] font-semibold text-[var(--ui-table-head-ink)]">{needs.length} componente(s)</span>
        </header>
        <div className="max-h-[220px] overflow-auto">
          <table className="w-full min-w-[900px] text-left">
            <thead className="sticky top-0 z-[1]"><tr><th>Nível</th><th>Código / componente</th><th className="text-right">Nec. bruta</th><th className="text-right">Estoque</th><th className="text-right">Reservado</th><th className="text-right">Disponível</th><th className="text-right">Nec. líquida</th><th>Sugestão</th></tr></thead>
            <tbody>
              {needs.map(need => (
                <tr key={need.id}>
                  <td className="tabular-nums">{need.nivel}</td>
                  <td>{productName(need.componente_id)}</td>
                  <td className="text-right tabular-nums">{numberFormat(need.quantidade_bruta, 6)}</td>
                  <td className="text-right tabular-nums">{numberFormat(need.estoque_atual, 6)}</td>
                  <td className="text-right tabular-nums">{numberFormat(need.reservado, 6)}</td>
                  <td className="text-right tabular-nums">{numberFormat(need.quantidade_disponivel, 6)}</td>
                  <td className="text-right font-semibold tabular-nums">{numberFormat(need.necessidade_liquida, 6)}</td>
                  <td className="font-semibold">{need.sugestao}</td>
                </tr>
              ))}
              {!loadingNeeds && !selectedRun && <tr><td colSpan={8} className="py-10 text-center text-[var(--ui-muted)]">Selecione uma execução acima ou calcule uma demanda para exibir os itens.</td></tr>}
              {!loadingNeeds && selectedRun && !needs.length && <tr><td colSpan={8} className="py-10 text-center text-[var(--ui-muted)]">A execução selecionada não possui necessidades registradas.</td></tr>}
              {loadingNeeds && <tr><td colSpan={8} className="py-10 text-center text-[var(--ui-muted)]">Carregando explosão multinível...</td></tr>}
            </tbody>
          </table>
        </div>
        <footer className="flex items-center gap-2 border-t border-[var(--ui-line)] bg-[var(--ui-canvas)] px-3 py-2 text-[11px] text-[#536B76]">
          <Package size={14} />
          <span>Technical/BOM → MRP → Planning/PCP → Production → Warehouse/Quality · cálculo transacional no PostgreSQL; nenhuma ordem ou compra é criada automaticamente nesta consulta.</span>
          <Calculator size={14} className="ml-auto shrink-0" />
        </footer>
      </section>
    </main>
  )
}
