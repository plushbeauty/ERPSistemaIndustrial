/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-11-02
 * @REVISAO: REV-ESTOQUE-CONSUMO-OP-20261108-01 — confirmação transacional do consumo, baixa de saldo e snapshot de custo médio por OP.
 * @STATUS_APROVACAO: INCREMENTO FUNCIONAL AUTORIZADO NA ORDEM DE EXECUÇÃO DE 2026-11-08; aprovação visual original de 2026-11-02 preservada
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { AlertCircle, ChevronLeft, ChevronRight, Printer, ScanLine } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import { fetchAllPages } from '../lib/supabasePagination'
import EntityCodeLookup, { type LookupRecord } from '../components/industrial/EntityCodeLookup'

type LookupRow = LookupRecord & {
  unidade?: string | null
  produtoId?: string
  pedidoId?: string | null
}

type SeparationRecord = {
  id: string
  ordem_producao_id: string
  produto_id: string
  lote_id: string | null
  quantidade: number
  status: string
  codigo_barras: string
  created_at: string
  custo_unitario_snapshot: number | null
  custo_total_snapshot: number | null
  consumo_confirmado_em: string | null
  consumo_confirmado_por: string | null
}

type SeparationCard = {
  id: string
  op: string
  finalProduct: string
  finalProductName: string
  material: string
  materialName: string
  lot: string
  supplierLot: string
  quantity: number
  unit: string
  code: string
  createdAt: string
}

type OrderRow = {
  id: string
  numero_op: string | number | null
  produto_id: string
  pedido_venda_id: string | null
  quantidade: number | null
}

type ProductRow = {
  id: string
  codigo: string | null
  nome: string | null
  unidade_medida: string | null
  estoque_atual: number | null
}

type LotRow = {
  id: string
  lote_interno: string
  lote_fornecedor: string | null
  produto_id: string
  quantidade_disponivel: number | null
}

const PAGE_SIZE = 25
// O Supabase conectado ainda não possui public.erp_confirmar_consumo_op; manter a baixa bloqueada até migration validada.
const CONSUMO_RPC_DISPONIVEL = false

export default function EstoqueSeparacao() {
  const [orders, setOrders] = useState<LookupRow[]>([])
  const [products, setProducts] = useState<LookupRow[]>([])
  const [lots, setLots] = useState<LookupRow[]>([])
  const [separations, setSeparations] = useState<SeparationRecord[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(0)
  const [orderId, setOrderId] = useState('')
  const [productId, setProductId] = useState('')
  const [lotId, setLotId] = useState('')
  const [quantity, setQuantity] = useState('')
  const [card, setCard] = useState<SeparationCard | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [consumoBusyId, setConsumoBusyId] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const selectedLot = useMemo(() => lots.find(row => row.id === lotId), [lots, lotId])

  const loadPage = useCallback(async (companyId: string, pageToLoad: number) => {
    const from = pageToLoad * PAGE_SIZE
    const { data, error: queryError, count } = await supabase
      .from('erp_estoque_separacoes')
      .select('id,ordem_producao_id,produto_id,lote_id,quantidade,status,codigo_barras,created_at,custo_unitario_snapshot,custo_total_snapshot,consumo_confirmado_em,consumo_confirmado_por', { count: 'exact' })
      .eq('empresa_id', companyId)
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .range(from, from + PAGE_SIZE - 1)
    if (queryError) throw queryError
    setSeparations((data ?? []) as SeparationRecord[])
    setTotal(count ?? 0)
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const company = await supabase.rpc('erp_current_empresa_id')
      if (company.error) throw company.error
      if (!company.data) throw new Error('Empresa da sessão não identificada.')
      const companyId = String(company.data)
      const [orderRows, productRows, lotRows] = await Promise.all([
        fetchAllPages<OrderRow>((from, to) => supabase
          .from('erp_ordens_producao')
          .select('id,numero_op,produto_id,pedido_venda_id,quantidade', { count: 'exact' })
          .eq('empresa_id', companyId)
          .order('created_at', { ascending: false })
          .range(from, to)),
        fetchAllPages<ProductRow>((from, to) => supabase
          .from('erp_produtos')
          .select('id,codigo,nome,unidade_medida,estoque_atual', { count: 'exact' })
          .eq('empresa_id', companyId)
          .eq('ativo', true)
          .order('codigo')
          .range(from, to)),
        fetchAllPages<LotRow>((from, to) => supabase
          .from('erp_estoque_lotes')
          .select('id,lote_interno,lote_fornecedor,produto_id,quantidade_disponivel', { count: 'exact' })
          .eq('empresa_id', companyId)
          .order('created_at', { ascending: false })
          .range(from, to)),
      ])
      const productById = new Map(productRows.map(product => [product.id, product]))
      setOrders(orderRows.map(order => ({
        id: order.id,
        codigo: String(order.numero_op ?? order.id),
        nome: productById.get(order.produto_id)?.nome ?? 'Produto da OP',
        estoque_atual: order.quantidade,
        produtoId: order.produto_id,
        pedidoId: order.pedido_venda_id,
      })))
      setProducts(productRows.map(product => ({
        id: product.id,
        codigo: product.codigo,
        nome: product.nome,
        unidade: product.unidade_medida,
        estoque_atual: product.estoque_atual,
      })))
      setLots(lotRows.map(lot => ({
        id: lot.id,
        codigo: lot.lote_interno,
        nome: lot.lote_fornecedor,
        estoque_atual: lot.quantidade_disponivel,
        produtoId: lot.produto_id,
      })))
      await loadPage(companyId, page)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível carregar os dados da separação.')
    } finally {
      setLoading(false)
    }
  }, [loadPage, page])

  useEffect(() => {
    void load()
  }, [load])

  async function separate() {
    const amount = Number(quantity)
    if (!orderId || !productId || !Number.isFinite(amount) || amount <= 0) {
      setError('Selecione uma OP, um material e informe uma quantidade positiva.')
      return
    }
    if (selectedLot && selectedLot.produtoId !== productId) {
      setError('O lote selecionado pertence a outro material.')
      return
    }

    setSaving(true)
    setError('')
    setMessage('')
    try {
      const { data, error: rpcError } = await supabase.rpc('erp_estoque_separar_material', {
        p_ordem_id: orderId,
        p_produto_id: productId,
        p_lote_id: lotId || null,
        p_quantidade: amount,
      })
      if (rpcError) throw rpcError
      const result = (Array.isArray(data) ? data[0] : data) as Record<string, unknown> | null
      if (!result) throw new Error('O banco não retornou a chave de rastreabilidade da separação.')
      const order = orders.find(item => item.id === orderId)
      const material = products.find(item => item.id === productId)
      const finalProduct = order?.produtoId ? products.find(item => item.id === order.produtoId) : undefined
      const newCard: SeparationCard = {
        id: String(result.separacao_id ?? result.id ?? ''),
        op: order?.codigo ?? '',
        finalProduct: finalProduct?.codigo ?? '—',
        finalProductName: finalProduct?.nome ?? '—',
        material: material?.codigo ?? '—',
        materialName: material?.nome ?? '—',
        lot: selectedLot?.codigo ?? '—',
        supplierLot: selectedLot?.nome ?? '—',
        quantity: amount,
        unit: material?.unidade ?? '',
        code: String(result.codigo_rastreabilidade ?? result.code ?? ''),
        createdAt: new Date().toISOString(),
      }
      if (!newCard.id || !newCard.code || !Number.isFinite(newCard.quantity)) {
        throw new Error('O banco retornou dados incompletos para o cartão de rastreabilidade.')
      }
      setCard(newCard)
      setMessage('Separação e cartão registrados. O saldo ainda não foi baixado; confirme o consumo na lista quando o material for efetivamente consumido.')
      setQuantity('')
      const company = await supabase.rpc('erp_current_empresa_id')
      if (company.error) throw company.error
      if (company.data) await loadPage(String(company.data), page)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível registrar a separação.')
    } finally {
      setSaving(false)
    }
  }

  async function confirmarConsumo(record: SeparationRecord) {
    if (!CONSUMO_RPC_DISPONIVEL) {
      setError('Baixa bloqueada com segurança: a função public.erp_confirmar_consumo_op não existe no Supabase conectado. A migração de custo real não foi aplicada; o estoque não será alterado por uma chamada inexistente.')
      return
    }
    setConsumoBusyId(record.id)
    setError('')
    setMessage('')
    try {
      const result = await supabase.rpc('erp_confirmar_consumo_op', { p_separacao_id: record.id })
      if (result.error) throw result.error
      const payload = result.data as unknown as {
        custo_unitario?: number
        custo_total?: number
        separacao?: { status?: string; codigo_barras?: string }
        ja_confirmado?: boolean
      } | null
      if (!payload?.separacao || payload.separacao.status !== 'CONSUMIDO' || !Number.isFinite(Number(payload.custo_total))) {
        throw new Error('O banco não confirmou a baixa de consumo e o snapshot de custo.')
      }
      setMessage(
        `Consumo ${payload.ja_confirmado ? 'já confirmado' : 'confirmado'}: ${record.codigo_barras}. Custo unitário: R$ ${Number(payload.custo_unitario).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 6 })}; total: R$ ${Number(payload.custo_total).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}.`,
      )
      const company = await supabase.rpc('erp_current_empresa_id')
      if (company.error) throw company.error
      if (company.data) await loadPage(String(company.data), page)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível confirmar o consumo real.')
    } finally {
      setConsumoBusyId('')
    }
  }

  function restoreCard(record: SeparationRecord) {
    const order = orders.find(item => item.id === record.ordem_producao_id)
    const material = products.find(item => item.id === record.produto_id)
    const finalProduct = order?.produtoId ? products.find(item => item.id === order.produtoId) : undefined
    const lot = record.lote_id ? lots.find(item => item.id === record.lote_id) : undefined
    setCard({
      id: record.id,
      op: order?.codigo ?? record.ordem_producao_id,
      finalProduct: finalProduct?.codigo ?? '—',
      finalProductName: finalProduct?.nome ?? '—',
      material: material?.codigo ?? '—',
      materialName: material?.nome ?? '—',
      lot: lot?.codigo ?? 'Sem lote informado',
      supplierLot: lot?.nome ?? '',
      quantity: Number(record.quantidade),
      unit: material?.unidade ?? '',
      code: record.codigo_barras,
      createdAt: record.created_at,
    })
  }

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE))

  return (
    <main data-synqra-density="30px" className="min-h-screen bg-slate-100 p-2 text-slate-900 sm:p-3">
      <header className="mx-auto flex max-w-[1700px] flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-2 print:hidden">
        <p className="v2-eyebrow">Estoque &gt; separação de material</p>
        <button
          type="button"
          onClick={() => window.print()}
          disabled={!card}
          className="bg-slate-800 font-bold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Printer className="inline" size={14} aria-hidden="true" />
          IMPRIMIR CARTÃO
        </button>
      </header>

      <section className="mx-auto mt-3 max-w-[1700px] border border-slate-200 bg-white p-3 print:hidden">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <EntityCodeLookup
            label="Ordem de produção"
            value={orderId}
            records={orders}
            onChange={setOrderId}
            onSelect={record => {
              setOrderId(record.id)
              setLotId('')
            }}
            required
          />
          <EntityCodeLookup
            label="Matéria-prima / insumo"
            value={productId}
            records={products}
            onChange={value => {
              setProductId(value)
              setLotId('')
            }}
            onSelect={record => setProductId(record.id)}
            required
          />
          <EntityCodeLookup
            label="Lote físico (opcional)"
            value={lotId}
            records={lots.filter(item => item.produtoId === productId)}
            onChange={setLotId}
            onSelect={record => setLotId(record.id)}
            helper="Selecione um lote do material escolhido para registrar a rastreabilidade."
          />
          <label className="text-sm font-bold text-slate-800">
            Quantidade
            <input
              className="mt-1 w-full"
              type="number"
              min="0.001"
              step="any"
              inputMode="decimal"
              value={quantity}
              onChange={event => setQuantity(event.target.value)}
              required
            />
          </label>
        </div>
        <button
          type="button"
          onClick={() => void separate()}
          disabled={loading || saving}
          className="stock-action-blue mt-4"
        >
          <ScanLine className="inline" size={14} aria-hidden="true" />
          {saving ? 'REGISTRANDO…' : 'REGISTRAR SEPARAÇÃO'}
        </button>
        {loading && <p className="mt-3 text-[10px] text-slate-600">Carregando cadastros do tenant…</p>}
        {error && (
          <p role="alert" className="mt-3 flex items-start gap-2 rounded-[2px] border border-red-200 bg-red-50 p-2 text-[11px] font-semibold text-red-800">
            <AlertCircle className="mt-0.5 shrink-0" size={14} aria-hidden="true" />
            {error}
          </p>
        )}
        {message && <p role="status" className="mt-3 rounded-[2px] bg-emerald-50 p-2 text-[11px] font-semibold text-emerald-800">{message}</p>}
      </section>

      <section className="mx-auto mt-3 max-w-[1700px] border border-slate-200 bg-white p-3 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-bold text-slate-950">Separações registradas</h2>
          <span className="text-[10px] text-slate-600">{total} registro(s)</span>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[980px] border-collapse text-left text-sm">
            <thead className="bg-slate-100 text-xs uppercase text-slate-700">
              <tr>
                <th className="px-2 py-1">Data</th>
                <th className="px-2 py-1">OP</th>
                <th className="px-2 py-1">Material</th>
                <th className="px-2 py-1">Lote</th>
                <th className="px-2 py-1">Quantidade</th>
                <th className="px-2 py-1">Status</th>
                <th className="px-2 py-1">Custo registrado</th>
                <th className="px-2 py-1">Código</th>
                <th className="px-2 py-1">Ação</th>
              </tr>
            </thead>
            <tbody>
              {separations.map((record, index) => {
                const order = orders.find(item => item.id === record.ordem_producao_id)
                const material = products.find(item => item.id === record.produto_id)
                const lot = record.lote_id ? lots.find(item => item.id === record.lote_id) : undefined
                return (
                  <tr key={record.id} className={index % 2 ? 'bg-slate-50' : 'bg-white'}>
                    <td className="px-2 py-1">{new Date(record.created_at).toLocaleString('pt-BR')}</td>
                    <td className="px-2 py-1 font-semibold">{order?.codigo ?? record.ordem_producao_id}</td>
                    <td className="px-2 py-1">{material?.codigo ?? record.produto_id} — {material?.nome ?? 'Material'}</td>
                    <td className="px-2 py-1">{lot?.codigo ?? '—'}</td>
                    <td className="px-2 py-1">{record.quantidade} {material?.unidade ?? ''}</td>
                    <td className="px-2 py-1 font-semibold">{record.status}</td>
                    <td className="px-2 py-1">{record.status === 'CONSUMIDO' && record.custo_total_snapshot != null ? `R$ ${Number(record.custo_total_snapshot).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '—'}</td>
                    <td className="px-2 py-1 font-mono">{record.codigo_barras}</td>
                    <td className="px-2 py-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <button type="button" onClick={() => restoreCard(record)} className="min-h-0 border-0 bg-transparent px-0 font-semibold text-blue-700 underline hover:bg-transparent hover:text-blue-900">Abrir cartão</button>
                        {record.status === 'SEPARADO' && <button type="button" onClick={() => void confirmarConsumo(record)} disabled={!CONSUMO_RPC_DISPONIVEL || consumoBusyId === record.id} title={!CONSUMO_RPC_DISPONIVEL ? 'RPC de baixa ausente no Supabase; aguarda migration validada' : 'Confirmar consumo real'} className="min-h-0 border border-amber-300 bg-amber-50 px-2 py-1 text-[9px] font-bold text-amber-900 disabled:opacity-50">{consumoBusyId === record.id ? 'Confirmando…' : CONSUMO_RPC_DISPONIVEL ? 'Confirmar consumo' : 'Baixa bloqueada'}</button>}
                        {record.status === 'CONSUMIDO' && <span className="text-[9px] font-bold text-emerald-700">Baixado {record.consumo_confirmado_em ? new Date(record.consumo_confirmado_em).toLocaleString('pt-BR') : ''}</span>}
                      </div>
                    </td>
                  </tr>
                )
              })}
              {!loading && separations.length === 0 && (
                <tr><td colSpan={9} className="px-2 py-4 text-center text-slate-500">Nenhuma separação registrada.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="mt-4 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => setPage(value => Math.max(0, value - 1))}
            disabled={page === 0 || loading}
            className="border border-slate-300 font-semibold disabled:opacity-50"
            aria-label="Página anterior"
          >
            <ChevronLeft size={14} aria-hidden="true" /> Anterior
          </button>
          <span className="text-[10px] text-slate-600">Página {page + 1} de {pageCount}</span>
          <button
            type="button"
            onClick={() => setPage(value => Math.min(pageCount - 1, value + 1))}
            disabled={page >= pageCount - 1 || loading}
            className="border border-slate-300 font-semibold disabled:opacity-50"
            aria-label="Próxima página"
          >
            Próxima <ChevronRight size={14} aria-hidden="true" />
          </button>
        </div>
      </section>

      {card && (
        <section className="mx-auto mt-8 max-w-[1000px] border-4 border-black bg-white p-0 print:mt-0 print:max-w-none">
          <div className="border-b-4 border-black p-5 text-center text-xl font-black">
            SYNQRA — CARTÃO DE RASTREABILIDADE E MOVIMENTAÇÃO DE MATERIAL
          </div>
          <div className="grid grid-cols-1 border-b-4 border-black sm:grid-cols-2">
            <div className="border-b-2 border-black p-4 font-bold sm:border-b-0 sm:border-r-2">Nº DA OP: {card.op}</div>
            <div className="p-4 font-bold">PRODUTO DA OP: {card.finalProduct} — {card.finalProductName}</div>
          </div>
          <div className="border-b-4 border-black p-4 font-bold">MATÉRIA-PRIMA / INSUMO: {card.material} — {card.materialName}</div>
          <div className="grid grid-cols-1 border-b-4 border-black sm:grid-cols-2">
            <div className="border-b-2 border-black p-4 font-bold sm:border-b-0 sm:border-r-2">LOTE INTERNO: {card.lot || 'Não informado'}</div>
            <div className="p-4 font-bold">LOTE DO FORNECEDOR: {card.supplierLot || 'Não informado'}</div>
          </div>
          <div className="border-b-4 border-black p-4 font-bold">QUANTIDADE SEPARADA: {card.quantity} {card.unit}</div>
          <div className="p-6 text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-slate-600">Código interno persistido</p>
            <p className="mt-2 break-all font-mono text-2xl font-black tracking-wider">{card.code}</p>
            <p className="mt-2 text-sm">Registro: {new Date(card.createdAt).toLocaleString('pt-BR')}</p>
          </div>
          <div className="border-t-2 border-black p-3 text-center text-xs font-bold">
            Cartão de rastreabilidade — o código textual não é um código de barras óptico.
          </div>
        </section>
      )}

      <style>{'@media print{body{margin:0}@page{size:A4;margin:10mm}body *{visibility:hidden}main,main *{visibility:visible}main{position:absolute;left:0;top:0;width:100%;min-height:0;padding:0}.print\\\\:hidden{display:none!important}}'}</style>
    </main>
  )
}
