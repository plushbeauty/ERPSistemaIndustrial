/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-04
 * @REVISAO: REV-ENGENHARIA-ROTEIRO-BOM-20261204-01
 * @FINALIDADE: Consultar BOM homologada e manter roteiro de operações associado ao produto e empresa.
 * @STATUS_APROVACAO: INTEGRAÇÃO DE ROTA AUTORIZADA EM 2026-12-04; PADRONIZAÇÃO VISUAL E HOMOLOGAÇÃO FUNCIONAL PENDENTES.
 */
/**
 * SYSNQRA — Engenharia | Roteiro de operações e consulta da BOM homologada.
 * Revisão visual/funcional: 2026-12-01.
 * Os dados são sempre limitados à empresa autenticada; BOM é somente leitura aqui.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowLeft, Boxes, ClipboardList, Plus, RefreshCw, Route, Trash2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import { fetchAllPages } from '../../lib/supabasePagination'

type Product = { id: string; codigo: string; nome: string; custo_medio: number | null }
type WorkCenter = { id: string; codigo_posto: string; nome_posto: string }
type Operation = { id: string; sequencia: number; operacao: string; posto_id: string; tempo_min: number }
type BomHeader = { id: string; versao: number; status: string; created_at: string }
type BomLine = { componente_id: string; quantidade_gasto: number; perda_pct: number }

const control = 'h-10 w-full min-w-0 rounded-lg border border-[#CFE1E7] bg-white px-3 text-sm text-[#123B50] outline-none transition focus:border-[#2D8DB8] focus:ring-2 focus:ring-[#2D8DB8]/15 disabled:bg-slate-50 disabled:text-slate-500'
const label = 'mb-1.5 block text-xs font-semibold text-[#536B76]'
const button = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50'
const primary = button + ' bg-[#176487] text-white hover:bg-[#123B50]'
const secondary = button + ' border border-[#CFE1E7] bg-white text-[#123B50] hover:bg-[#F4F9FB]'
const money = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 4 })

export default function RoteiroOperacoes() {
  const navigate = useNavigate()
  const [companyId, setCompanyId] = useState('')
  const [products, setProducts] = useState<Product[]>([])
  const [workCenters, setWorkCenters] = useState<WorkCenter[]>([])
  const [operations, setOperations] = useState<Operation[]>([])
  const [bom, setBom] = useState<BomHeader | null>(null)
  const [bomLines, setBomLines] = useState<BomLine[]>([])
  const [productId, setProductId] = useState('')
  const [sequence, setSequence] = useState('10')
  const [operationName, setOperationName] = useState('')
  const [workCenterId, setWorkCenterId] = useState('')
  const [minutes, setMinutes] = useState('0')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const selectedProduct = products.find(product => product.id === productId)
  const productMap = useMemo(() => new Map(products.map(product => [product.id, product])), [products])
  const totalMinutes = operations.reduce((sum, row) => sum + Number(row.tempo_min || 0), 0)
  const totalBomCost = bomLines.reduce((sum, line) => {
    const unitCost = Number(productMap.get(line.componente_id)?.custo_medio ?? 0)
    return sum + unitCost * Number(line.quantidade_gasto) * (1 + Number(line.perda_pct) / 100)
  }, 0)

  const load = useCallback(async (selectedProductId = productId) => {
    setLoading(true)
    setError('')
    try {
      const { data: tenant, error: tenantError } = await supabase.rpc('erp_current_empresa_id')
      if (tenantError) throw tenantError
      if (!tenant) throw new Error('Não foi possível identificar a empresa da sessão autenticada.')
      const tenantId = String(tenant)
      setCompanyId(tenantId)
      const [productRows, centerRows] = await Promise.all([
        fetchAllPages<Product>((from, to) => supabase.from('erp_produtos').select('id,codigo,nome,custo_medio').eq('empresa_id', tenantId).eq('ativo', true).order('codigo').range(from, to)),
        fetchAllPages<WorkCenter>((from, to) => supabase.from('erp_postos_trabalho').select('id,codigo_posto,nome_posto').eq('empresa_id', tenantId).eq('ativo', true).order('codigo_posto').range(from, to)),
      ])
      setProducts(productRows)
      setWorkCenters(centerRows)

      if (!selectedProductId) {
        setOperations([]); setBom(null); setBomLines([])
        return
      }
      const [operationRows, bomResult] = await Promise.all([
        fetchAllPages<Operation>((from, to) => supabase.from('erp_pcp_roteiro_operacoes').select('id,sequencia,operacao,posto_id,tempo_min').eq('empresa_id', tenantId).eq('produto_id', selectedProductId).order('sequencia').range(from, to)),
        supabase.from('erp_engenharia_bom').select('id,versao,status,created_at').eq('empresa_id', tenantId).eq('produto_pai_id', selectedProductId).eq('status', 'HOMOLOGADA').order('versao', { ascending: false }).limit(1).maybeSingle(),
      ])
      setOperations(operationRows)
      if (bomResult.error && !['42P01', 'PGRST205'].includes(bomResult.error.code ?? '')) throw bomResult.error
      const currentBom = (bomResult.data ?? null) as BomHeader | null
      setBom(currentBom)
      if (!currentBom) setBomLines([])
      else {
        const { data: items, error: itemsError } = await supabase.from('erp_engenharia_bom_itens').select('componente_id,quantidade_gasto,perda_pct').eq('empresa_id', tenantId).eq('bom_id', currentBom.id).order('ordem')
        if (itemsError) throw itemsError
        setBomLines((items ?? []) as BomLine[])
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Falha ao carregar roteiro e BOM.')
    } finally {
      setLoading(false)
    }
  }, [productId])

  useEffect(() => { void load(productId) }, [load])

  async function addOperation() {
    setError(''); setMessage('')
    const seq = Number(sequence), time = Number(minutes)
    if (!companyId || !productId || !operationName.trim() || !workCenterId || !Number.isInteger(seq) || seq < 1 || !Number.isFinite(time) || time < 0) {
      setError('Informe produto, sequência inteira positiva, operação, posto e tempo igual ou maior que zero.')
      return
    }
    if (operations.some(row => row.sequencia === seq)) {
      setError('Já existe uma operação com esta sequência para o produto.')
      return
    }
    setSaving(true)
    try {
      const { error: insertError } = await supabase.from('erp_pcp_roteiro_operacoes').insert({ empresa_id: companyId, produto_id: productId, sequencia: seq, operacao: operationName.trim(), posto_id: workCenterId, tempo_min: time })
      if (insertError) throw insertError
      setOperationName(''); setMinutes('0')
      setMessage('Operação adicionada ao roteiro do produto.')
      await load(productId)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível gravar a operação.')
    } finally { setSaving(false) }
  }

  async function removeOperation(row: Operation) {
    setError(''); setMessage('')
    if (!window.confirm(`Remover a operação ${row.sequencia} — ${row.operacao} deste roteiro?`)) return
    setDeletingId(row.id)
    try {
      const { error: deleteError } = await supabase.from('erp_pcp_roteiro_operacoes').delete().eq('empresa_id', companyId).eq('produto_id', productId).eq('id', row.id)
      if (deleteError) throw deleteError
      setMessage('Operação removida do roteiro.')
      await load(productId)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível remover a operação.')
    } finally { setDeletingId('') }
  }

  return <main className="min-h-full bg-[#F4F8FA] p-4 text-[#123B50] md:p-6">
    <div className="mx-auto max-w-[1600px] space-y-4">
      <header className="flex flex-wrap items-center gap-3 rounded-xl border border-[#D7E5EA] bg-white p-4 shadow-sm">
        <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#EAF4F8] text-[#176487]"><Route size={22}/></span>
        <div className="min-w-0 flex-1"><p className="text-xs font-bold uppercase tracking-[.12em] text-[#176487]">Engenharia · Processo de fabricação</p><h1 className="mt-1 text-xl font-bold">Roteiro de Produção & BOM</h1><p className="mt-1 text-sm text-slate-600">Sequência de operações, recursos, tempos padrão e materiais homologados do produto.</p></div>
        <button type="button" onClick={() => navigate(-1)} className={secondary}><ArrowLeft size={16}/> Voltar</button>
        <button type="button" onClick={() => void load(productId)} disabled={loading} className={secondary}><RefreshCw size={16}/> Atualizar</button>
      </header>

      {(error || message) && <div role={error ? 'alert' : 'status'} className={`rounded-lg border px-4 py-3 text-sm ${error ? 'border-rose-200 bg-rose-50 text-rose-800' : 'border-emerald-200 bg-emerald-50 text-emerald-800'}`}>{error || message}</div>}

      <section className="grid gap-3 rounded-xl border border-[#D7E5EA] bg-white p-4 shadow-sm md:grid-cols-[minmax(240px,1fr)_180px_190px] md:items-end">
        <div><label className={label} htmlFor="route-product">Produto acabado / SKU</label><select id="route-product" className={control} value={productId} onChange={event => setProductId(event.target.value)} disabled={loading}><option value="">Selecione o produto</option>{products.map(product => <option key={product.id} value={product.id}>{product.codigo} — {product.nome}</option>)}</select></div>
        <div><span className={label}>BOM homologada</span><div className="flex h-10 items-center rounded-lg border border-[#D7E5EA] bg-slate-50 px-3 text-sm">{bom ? `Versão ${bom.versao}` : 'Sem BOM publicada'}</div></div>
        <button type="button" onClick={() => navigate(`/pageprincipal/engenharia/bom-mestre${productId ? `?produto=${encodeURIComponent(productId)}` : ''}`)} className={primary}><Boxes size={16}/> Abrir estrutura BOM</button>
      </section>

      <section className="grid gap-3 sm:grid-cols-2">
        <article className="rounded-xl border border-[#D7E5EA] bg-white p-4 shadow-sm"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Etapas no roteiro</p><p className="mt-1 text-2xl font-bold">{operations.length}</p><p className="mt-1 text-xs text-slate-500">Operações cadastradas para o produto selecionado</p></article>
        <article className="rounded-xl border border-[#D7E5EA] bg-white p-4 shadow-sm"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Tempo padrão total</p><p className="mt-1 text-2xl font-bold">{totalMinutes.toLocaleString('pt-BR', { maximumFractionDigits: 3 })} <span className="text-base font-medium">min</span></p><p className="mt-1 text-xs text-slate-500">Soma dos tempos registrados por operação</p></article>
      </section>

      <div className="grid items-start gap-4 xl:grid-cols-[1.1fr_.9fr]">
        <section className="overflow-hidden rounded-xl border border-[#D7E5EA] bg-white shadow-sm">
          <div className="border-b border-[#D7E5EA] px-4 py-3"><h2 className="flex items-center gap-2 font-bold"><Route size={17} className="text-[#176487]"/> Sequência de operações</h2><p className="mt-1 text-sm text-slate-500">{selectedProduct ? `${selectedProduct.codigo} — ${selectedProduct.nome}` : 'Selecione um produto para consultar o roteiro.'}</p></div>
          <div className="max-h-[430px] overflow-auto"><table className="w-full min-w-[600px] text-left text-sm"><thead className="sticky top-0 bg-[#176487] text-white"><tr className="h-11"><th scope="col" className="px-3">Seq.</th><th scope="col" className="px-3">Operação / processo</th><th scope="col" className="px-3">Máquina / posto</th><th scope="col" className="px-3 text-right">Tempo (min)</th><th scope="col" className="px-3 text-right">Ações</th></tr></thead><tbody>{operations.map(row => <tr key={row.id} className="h-12 border-b border-slate-100 odd:bg-white even:bg-slate-50"><td className="px-3 font-semibold">{row.sequencia}</td><td className="px-3">{row.operacao}</td><td className="px-3">{workCenters.find(center => center.id === row.posto_id)?.codigo_posto ?? '—'} · {workCenters.find(center => center.id === row.posto_id)?.nome_posto ?? 'Posto indisponível'}</td><td className="px-3 text-right tabular-nums">{Number(row.tempo_min).toLocaleString('pt-BR', { maximumFractionDigits: 3 })}</td><td className="px-3 text-right"><button type="button" onClick={() => void removeOperation(row)} disabled={Boolean(deletingId)} aria-label={`Remover operação ${row.sequencia}`} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 disabled:opacity-50"><Trash2 size={15}/></button></td></tr>)}{!loading && !operations.length && <tr><td colSpan={5} className="p-10 text-center text-slate-500">{productId ? 'Nenhuma operação cadastrada para este produto.' : 'Selecione um produto para carregar o roteiro.'}</td></tr>}{loading && <tr><td colSpan={5} className="p-10 text-center text-slate-500">Carregando operações…</td></tr>}</tbody></table></div>
        </section>

        <section className="space-y-4">
          <div className="rounded-xl border border-[#D7E5EA] bg-white p-4 shadow-sm"><h2 className="flex items-center gap-2 font-bold"><Plus size={17} className="text-[#176487]"/> Adicionar etapa</h2><p className="mb-4 mt-1 text-sm text-slate-500">Grava no roteiro operacional da empresa autenticada.</p>
            <div className="grid gap-3 sm:grid-cols-2"><div><label className={label} htmlFor="route-sequence">Sequência</label><input id="route-sequence" className={control} type="number" min="1" step="1" value={sequence} onChange={event => setSequence(event.target.value)}/></div><div><label className={label} htmlFor="route-minutes">Ciclo (min)</label><input id="route-minutes" className={control} type="number" min="0" step="0.001" value={minutes} onChange={event => setMinutes(event.target.value)}/></div><div className="sm:col-span-2"><label className={label} htmlFor="route-operation">Operação / processo</label><input id="route-operation" className={control} maxLength={180} value={operationName} onChange={event => setOperationName(event.target.value)} placeholder="Ex.: Injeção, acabamento, inspeção…"/></div><div className="sm:col-span-2"><label className={label} htmlFor="route-center">Máquina / posto de trabalho</label><select id="route-center" className={control} value={workCenterId} onChange={event => setWorkCenterId(event.target.value)}><option value="">Selecione o recurso</option>{workCenters.map(center => <option key={center.id} value={center.id}>{center.codigo_posto} — {center.nome_posto}</option>)}</select></div><div className="sm:col-span-2"><button type="button" onClick={() => void addOperation()} disabled={saving || loading || !productId} className={primary + ' w-full'}><Plus size={16}/>{saving ? 'Gravando etapa…' : 'Adicionar ao roteiro'}</button></div></div>
          </div>
          <div className="overflow-hidden rounded-xl border border-[#D7E5EA] bg-white shadow-sm"><div className="flex items-center justify-between gap-3 border-b border-[#D7E5EA] px-4 py-3"><div><h2 className="flex items-center gap-2 font-bold"><ClipboardList size={17} className="text-[#176487]"/> Estrutura de materiais (BOM)</h2><p className="mt-1 text-xs text-slate-500">{bom ? `Revisão ${bom.versao} · somente BOM homologada` : 'A BOM pode ser editada e homologada na estrutura mestre.'}</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{bomLines.length} itens</span></div><div className="max-h-[250px] overflow-auto"><table className="w-full min-w-[470px] text-left text-sm"><thead className="sticky top-0 bg-[#176487] text-white"><tr className="h-10"><th scope="col" className="px-3">Cód. MP</th><th scope="col" className="px-3">Material</th><th scope="col" className="px-3 text-right">Qtd./un.</th><th scope="col" className="px-3 text-right">Perda</th></tr></thead><tbody>{bomLines.map(line => { const component = productMap.get(line.componente_id); return <tr key={line.componente_id} className="h-11 border-b border-slate-100 even:bg-slate-50"><td className="px-3 font-semibold">{component?.codigo ?? '—'}</td><td className="px-3">{component?.nome ?? 'Material indisponível'}</td><td className="px-3 text-right tabular-nums">{Number(line.quantidade_gasto).toLocaleString('pt-BR', { maximumFractionDigits: 6 })}</td><td className="px-3 text-right tabular-nums">{Number(line.perda_pct).toLocaleString('pt-BR', { maximumFractionDigits: 3 })}%</td></tr> })}{!loading && !bomLines.length && <tr><td colSpan={4} className="p-7 text-center text-slate-500">{bom ? 'A BOM homologada não possui itens.' : 'Nenhuma BOM homologada para este produto.'}</td></tr>}</tbody></table></div><div className="flex items-center justify-between border-t border-[#D7E5EA] bg-slate-50 px-4 py-3 text-sm"><span className="font-medium text-slate-600">Custo estimado por unidade</span><strong>{money(totalBomCost)}</strong></div></div>
        </section>
      </div>
    </div>
  </main>
}
