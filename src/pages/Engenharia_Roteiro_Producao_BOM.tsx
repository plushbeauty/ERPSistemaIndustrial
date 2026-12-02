/**
 * SYSNQRA — Engenharia | Roteiro de operações e consulta da BOM homologada.
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-02
 * @REVISAO: REV-ENGENHARIA-ROTEIRO-BOM-20261202-01
 * @STATUS_APROVACAO: INTEGRAÇÃO E REVISÃO AUTORIZADAS PELO PROPRIETÁRIO EM 2026-12-02.
 * Empresa sempre derivada da sessão autenticada; BOM somente leitura nesta tela.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowLeft, Boxes, ClipboardList, Plus, RefreshCw, Route, Trash2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import { fetchAllPages } from '../lib/supabasePagination'

type Product = { id: string; codigo: string; nome: string; custo_medio: number | null }
type WorkCenter = { id: string; codigo_posto: string; nome_posto: string }
type Operation = { id: string; sequencia: number; operacao: string; posto_id: string; tempo_min: number }
type BomHeader = { id: string; versao: number; status: string; created_at: string }
type BomLine = { componente_id: string; quantidade_gasto: number; perda_pct: number; ordem: number }

const control = 'w-full min-w-0 rounded border border-[#d3e3ea] bg-white px-2.5 text-xs text-[#123b50] outline-none focus:border-[#2d8db8] focus:ring-2 focus:ring-[#2d8db8]/15 disabled:bg-slate-50 disabled:text-slate-500'
const label = 'mb-1 block text-[11px] font-semibold text-[#5d7482]'
const button = 'inline-flex items-center justify-center gap-2 rounded px-3 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50'
const primary = button + ' erp-btn-primary'
const secondary = button + ' erp-btn-secondary'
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
      if (bomResult.error) throw bomResult.error
      const currentBom = (bomResult.data ?? null) as BomHeader | null
      setBom(currentBom)
      if (!currentBom) setBomLines([])
      else {
        const { data: items, error: itemsError } = await supabase.from('erp_engenharia_bom_itens').select('componente_id,quantidade_gasto,perda_pct,ordem').eq('empresa_id', tenantId).eq('bom_id', currentBom.id).order('ordem')
        if (itemsError) throw itemsError
        setBomLines((items ?? []) as BomLine[])
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Falha ao carregar roteiro e BOM.')
    } finally {
      setLoading(false)
    }
  }, [productId])

  useEffect(() => { void load(productId) }, [load, productId])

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
    if (!workCenters.some(center => center.id === workCenterId)) {
      setError('O posto selecionado não pertence à empresa ativa ou está inativo.')
      return
    }
    setSaving(true)
    try {
      const { error: insertError } = await supabase.from('erp_pcp_roteiro_operacoes').insert({
        empresa_id: companyId, produto_id: productId, sequencia: seq,
        operacao: operationName.trim(), posto_id: workCenterId, tempo_min: time,
      })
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
      const { error: deleteError } = await supabase.from('erp_pcp_roteiro_operacoes').delete()
        .eq('empresa_id', companyId).eq('produto_id', productId).eq('id', row.id)
      if (deleteError) throw deleteError
      setMessage('Operação removida do roteiro.')
      await load(productId)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível remover a operação.')
    } finally { setDeletingId('') }
  }

  return <main className="min-h-full bg-[#f4fbfd] p-3 text-[#123b50] md:p-4">
    <div className="mx-auto max-w-[1600px] space-y-3">
      <header className="flex flex-wrap items-center gap-3 rounded-md border border-[#d3e3ea] bg-white p-3 shadow-sm">
        <span className="flex h-10 w-10 items-center justify-center rounded bg-[#eaf4f8] text-[#2d8db8]"><Route size={21}/></span>
        <div className="min-w-0 flex-1"><p className="text-[11px] font-bold uppercase tracking-wide text-[#2d8db8]">Engenharia · Processo de fabricação</p><h1 className="mt-1 text-lg font-bold">Roteiro de Produção & BOM</h1><p className="mt-1 text-xs text-[#5d7482]">Sequência de operações, recursos, tempos padrão e materiais homologados do produto.</p></div>
        <button type="button" onClick={() => navigate(-1)} className={secondary}><ArrowLeft size={15}/> Voltar</button>
        <button type="button" onClick={() => void load(productId)} disabled={loading} className={secondary}><RefreshCw size={15}/> Atualizar</button>
      </header>

      {(error || message) && <div role={error ? 'alert' : 'status'} className={`rounded border px-3 py-2 text-xs ${error ? 'border-rose-200 bg-rose-50 text-rose-800' : 'border-emerald-200 bg-emerald-50 text-emerald-800'}`}>{error || message}</div>}

      <section className="grid gap-3 rounded-md border border-[#d3e3ea] bg-white p-3 shadow-sm md:grid-cols-[minmax(240px,1fr)_180px_190px] md:items-end">
        <div><label className={label} htmlFor="route-product">Produto acabado / SKU</label><select id="route-product" className={control} value={productId} onChange={event => setProductId(event.target.value)} disabled={loading}><option value="">Selecione o produto</option>{products.map(product => <option key={product.id} value={product.id}>{product.codigo} — {product.nome}</option>)}</select></div>
        <div><span className={label}>BOM homologada</span><div className="flex min-h-[34px] items-center rounded border border-[#d3e3ea] bg-slate-50 px-3 text-xs">{bom ? `Versão ${bom.versao}` : 'Sem BOM publicada'}</div></div>
        <button type="button" onClick={() => navigate(`/pageprincipal/engenharia/bom-mestre${productId ? `?produto=${encodeURIComponent(productId)}` : ''}`)} className={primary}><Boxes size={15}/> Abrir estrutura BOM</button>
      </section>

      <section className="grid gap-3 sm:grid-cols-2">
        <article className="rounded-md border border-[#d3e3ea] bg-white p-3 shadow-sm"><p className="text-[11px] font-semibold uppercase tracking-wide text-[#5d7482]">Etapas no roteiro</p><p className="mt-1 text-2xl font-bold">{operations.length}</p><p className="mt-1 text-[11px] text-[#5d7482]">Operações cadastradas para o produto selecionado</p></article>
        <article className="rounded-md border border-[#d3e3ea] bg-white p-3 shadow-sm"><p className="text-[11px] font-semibold uppercase tracking-wide text-[#5d7482]">Tempo padrão total</p><p className="mt-1 text-2xl font-bold">{totalMinutes.toLocaleString('pt-BR', { maximumFractionDigits: 3 })} <span className="text-base font-medium">min</span></p><p className="mt-1 text-[11px] text-[#5d7482]">Soma dos tempos registrados por operação</p></article>
      </section>

      <div className="grid items-start gap-3 xl:grid-cols-[1.1fr_.9fr]">
        <section className="overflow-hidden rounded-md border border-[#d3e3ea] bg-white shadow-sm">
          <div className="border-b border-[#d3e3ea] px-3 py-2"><h2 className="flex items-center gap-2 text-sm font-bold"><Route size={16} className="text-[#2d8db8]"/> Sequência de operações</h2><p className="mt-1 text-xs text-[#5d7482]">{selectedProduct ? `${selectedProduct.codigo} — ${selectedProduct.nome}` : 'Selecione um produto para consultar o roteiro.'}</p></div>
          <div className="max-h-[430px] overflow-auto"><table className="w-full min-w-[600px] text-xs"><thead className="sticky top-0"><tr><th scope="col">Seq.</th><th scope="col">Operação / processo</th><th scope="col">Máquina / posto</th><th scope="col" className="text-right">Tempo (min)</th><th scope="col" className="text-right">Ações</th></tr></thead><tbody>{operations.map(row => { const center = workCenters.find(item => item.id === row.posto_id); return <tr key={row.id}><td className="font-semibold">{row.sequencia}</td><td>{row.operacao}</td><td>{center ? `${center.codigo_posto} · ${center.nome_posto}` : 'Posto indisponível'}</td><td className="text-right tabular-nums">{Number(row.tempo_min).toLocaleString('pt-BR', { maximumFractionDigits: 3 })}</td><td className="text-right"><button type="button" onClick={() => void removeOperation(row)} disabled={Boolean(deletingId)} aria-label={`Remover operação ${row.sequencia}`} className="erp-btn-secondary inline-flex h-8 w-8 items-center justify-center rounded border border-[#d3e3ea] text-[#d65b61]"><Trash2 size={14}/></button></td></tr> })}{!loading && !operations.length && <tr><td colSpan={5} className="p-8 text-center text-[#5d7482]">{productId ? 'Nenhuma operação cadastrada para este produto.' : 'Selecione um produto para carregar o roteiro.'}</td></tr>}{loading && <tr><td colSpan={5} className="p-8 text-center text-[#5d7482]">Carregando operações…</td></tr>}</tbody></table></div>
        </section>

        <section className="space-y-3">
          <div className="rounded-md border border-[#d3e3ea] bg-white p-3 shadow-sm"><h2 className="flex items-center gap-2 text-sm font-bold"><Plus size={16} className="text-[#2d8db8]"/> Adicionar etapa</h2><p className="mb-3 mt-1 text-xs text-[#5d7482]">Grava no roteiro operacional da empresa autenticada.</p>
            <div className="grid gap-3 sm:grid-cols-2"><div><label className={label} htmlFor="route-sequence">Sequência</label><input id="route-sequence" className={control} type="number" min="1" step="1" value={sequence} onChange={event => setSequence(event.target.value)}/></div><div><label className={label} htmlFor="route-minutes">Ciclo (min)</label><input id="route-minutes" className={control} type="number" min="0" step="0.001" value={minutes} onChange={event => setMinutes(event.target.value)}/></div><div className="sm:col-span-2"><label className={label} htmlFor="route-operation">Operação / processo</label><input id="route-operation" className={control} maxLength={180} value={operationName} onChange={event => setOperationName(event.target.value)} placeholder="Ex.: Injeção, acabamento, inspeção…"/></div><div className="sm:col-span-2"><label className={label} htmlFor="route-center">Máquina / posto de trabalho</label><select id="route-center" className={control} value={workCenterId} onChange={event => setWorkCenterId(event.target.value)}><option value="">Selecione o recurso</option>{workCenters.map(center => <option key={center.id} value={center.id}>{center.codigo_posto} — {center.nome_posto}</option>)}</select></div><div className="sm:col-span-2"><button type="button" onClick={() => void addOperation()} disabled={saving || loading || !productId} className={primary + ' w-full'}><Plus size={15}/>{saving ? 'Gravando etapa…' : 'Adicionar ao roteiro'}</button></div></div>
          </div>
          <div className="overflow-hidden rounded-md border border-[#d3e3ea] bg-white shadow-sm"><div className="flex items-center justify-between gap-3 border-b border-[#d3e3ea] px-3 py-2"><div><h2 className="flex items-center gap-2 text-sm font-bold"><ClipboardList size={16} className="text-[#2d8db8]"/> Estrutura de materiais (BOM)</h2><p className="mt-1 text-[11px] text-[#5d7482]">{bom ? `Revisão ${bom.versao} · somente BOM homologada` : 'A BOM pode ser editada e homologada na estrutura mestre.'}</p></div><span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">{bomLines.length} itens</span></div><div className="max-h-[250px] overflow-auto"><table className="w-full min-w-[470px] text-xs"><thead className="sticky top-0"><tr><th scope="col">Cód. MP</th><th scope="col">Material</th><th scope="col" className="text-right">Qtd./un.</th><th scope="col" className="text-right">Perda</th></tr></thead><tbody>{bomLines.map(line => { const product = productMap.get(line.componente_id); return <tr key={line.componente_id}><td className="font-semibold">{product?.codigo ?? '—'}</td><td>{product?.nome ?? 'Material indisponível'}</td><td className="text-right tabular-nums">{Number(line.quantidade_gasto).toLocaleString('pt-BR', { maximumFractionDigits: 6 })}</td><td className="text-right tabular-nums">{Number(line.perda_pct).toLocaleString('pt-BR', { maximumFractionDigits: 3 })}%</td></tr> })}{!loading && !bomLines.length && <tr><td colSpan={4} className="p-7 text-center text-[#5d7482]">{bom ? 'A BOM homologada não possui itens.' : 'Nenhuma BOM homologada para este produto.'}</td></tr>}</tbody></table></div><div className="flex items-center justify-between border-t border-[#d3e3ea] bg-slate-50 px-3 py-2 text-xs"><span className="font-medium text-[#5d7482]">Custo estimado por unidade</span><strong>{money(totalBomCost)}</strong></div></div>
        </section>
      </div>
    </div>
  </main>
}
