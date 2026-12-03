/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-11-30
 * @REVISAO: REV-FISCAL-CENTRAL-20261130-01 — removido o menu/cabeçalho duplicado quando integrado ao shell; abas, campos e ações atualizados para leitura e padrão azul
 * @STATUS_APROVACAO: CONSULTAS E OPERAÇÕES EXISTENTES PRESERVADAS; REVISÃO VISUAL DA CENTRAL CONCLUÍDA EM 2026-11-30
 */
/**
 * =========================================================================
 * REVISÃO DE ENGENHARIA DE SOFTWARE INDUSTRIAL
 * Data/Hora: 24/09/2026 - 12:06 BRT
 * Desenvolvedor: Homologado por Fernando
 * ID da Revisão: REV-011
 * Alterações: Reconstrução integral da Central Fiscal após JSX corrompido;
 *            fechamento de tags, tipagem estrita, modo claro clínico,
 *            grade responsiva e transmissão NF-e por Edge Function real.
 * Status do Build Local: Não executado — gate remoto em homologação.
 * =========================================================================
 */

import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, CheckCircle2, FileCheck2, FileText, Landmark, RefreshCw, Receipt, Search, ShieldCheck, Send } from 'lucide-react'
import { supabase, invokeSecureEdgeFunction } from '../lib/supabaseClient'
import { fetchAllPages } from '../lib/supabasePagination'
import { erroBancoNaoInstalado, MIGRACAO_LIBERACAO_ITEM_FISCAL } from '../lib/supabaseRpcStatus'
import FiscalSidebar from '../components/fiscal/FiscalSidebar'
import { useSynqraLayout } from '../layout/SynqraLayoutContext'

type Tab = 'liberacao' | 'notas' | 'receber' | 'pagar' | 'relatorios'
type Order = { id: string; numero: number; cliente_id: string; status: string; total: number }
type Item = { id: string; pedido_id: string; produto_id: string | null; descricao: string; quantidade: number; valor_unitario: number; total: number }
type Doc = { id: string; numero: number | null; serie: number; status: string; valor_total: number; data_emissao: string | null; destinatario_nome: string | null }
type Conta = { id: string; descricao: string; documento: string | null; valor: number; vencimento: string; status: string }
type NfeEmissionResponse = { ok?: boolean; status?: string; invoiceId?: string; error?: string; chave_acesso?: string; protocolo_autorizacao?: string }
type ReportTab = 'faturamento' | 'receber' | 'pagar'
type TabDefinition = { id: Tab; label: string; icon: typeof ShieldCheck }

const money = (value: number): string => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(value || 0))

const tabs: TabDefinition[] = [
  { id: 'liberacao', label: 'Liberação para NF', icon: ShieldCheck },
  { id: 'notas', label: 'Notas Fiscais', icon: FileCheck2 },
  { id: 'receber', label: 'Contas a Receber', icon: Receipt },
  { id: 'pagar', label: 'Contas a Pagar', icon: Landmark },
  { id: 'relatorios', label: 'Relatórios Fiscais', icon: FileText }
]

export default function Fiscal() {
  const hostedBySynqra = useSynqraLayout()
  const [tab, setTab] = useState<Tab>('liberacao')
  const [reportTab, setReportTab] = useState<ReportTab>('faturamento')
  const [orders, setOrders] = useState<Order[]>([])
  const [companyId, setCompanyId] = useState('')
  const [ordersPage, setOrdersPage] = useState(1)
  const [documentsPage, setDocumentsPage] = useState(1)
  const [accountsPage, setAccountsPage] = useState(1)
  const [items, setItems] = useState<Item[]>([])
  const [liberado, setLiberado] = useState<Record<string, number>>({})
  const [observacao, setObservacao] = useState('')
  const [saldoAviso, setSaldoAviso] = useState('')
  const [docs, setDocs] = useState<Doc[]>([])
  const [receber, setReceber] = useState<Conta[]>([])
  const [pagar, setPagar] = useState<Conta[]>([])
  const [selected, setSelected] = useState('')
  const [qty, setQty] = useState<Record<string, string>>({})
  const [query, setQuery] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function load(): Promise<void> {
    setBusy(true)
    setError('')
    try {
      const company = await supabase.rpc('erp_current_empresa_id')
      if (company.error || !company.data) throw company.error ?? new Error('Empresa da sessão não identificada.')
      const currentCompanyId = String(company.data)
      const [orderRows, documentRows, receivableRows, payableRows] = await Promise.all([
        fetchAllPages<Order>((from, to) => supabase.from('erp_pedidos_venda')
          .select('id,numero,cliente_id,status,total', { count: 'exact' })
          .eq('empresa_id', currentCompanyId).order('numero', { ascending: false }).range(from, to)),
        fetchAllPages<Doc>((from, to) => supabase.from('erp_documentos_fiscais')
          .select('id,numero,serie,status,valor_total,data_emissao,destinatario_nome', { count: 'exact' })
          .eq('empresa_id', currentCompanyId).order('created_at', { ascending: false }).range(from, to)),
        fetchAllPages<Conta>((from, to) => supabase.from('erp_contas_receber')
          .select('id,descricao,documento,valor,vencimento,status', { count: 'exact' })
          .eq('empresa_id', currentCompanyId).order('vencimento').range(from, to)),
        fetchAllPages<Conta>((from, to) => supabase.from('erp_contas_pagar')
          .select('id,descricao,documento,valor,vencimento,status', { count: 'exact' })
          .eq('empresa_id', currentCompanyId).order('vencimento').range(from, to))
      ])

      setCompanyId(currentCompanyId)
      setOrders(orderRows)
      setDocs(documentRows)
      setReceber(receivableRows)
      setPagar(payableRows)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Falha ao carregar os módulos fiscais.')
    } finally {
      setBusy(false)
    }
  }

  async function openOrder(id: string): Promise<void> {
    setSelected(id)
    setMessage('')
    setError('')
    setSaldoAviso('')
    try {
      if (!companyId) throw new Error('Empresa da sessão não identificada.')
      const [rows, ledger] = await Promise.all([
        fetchAllPages<Item>((from, to) => supabase
          .from('erp_pedidos_venda_itens')
          .select('id,pedido_id,produto_id,descricao,quantidade,valor_unitario,total', { count: 'exact' })
          .eq('empresa_id', companyId).eq('pedido_id', id).order('id').range(from, to)),
        supabase.from('erp_fiscal_liberacoes_pedido_item')
          .select('pedido_item_id,quantidade')
          .eq('empresa_id', companyId).eq('pedido_id', id)
      ])
      if (ledger.error) {
        setLiberado({})
        setSaldoAviso(erroBancoNaoInstalado(ledger.error, 'erp_fiscal_liberacoes_pedido_item', MIGRACAO_LIBERACAO_ITEM_FISCAL)
          ?? `Não foi possível ler as liberações já registradas: ${ledger.error.message}`)
      } else {
        const soma: Record<string, number> = {}
        for (const row of (ledger.data ?? []) as { pedido_item_id: string; quantidade: number }[]) {
          soma[row.pedido_item_id] = (soma[row.pedido_item_id] ?? 0) + Number(row.quantidade || 0)
        }
        setLiberado(soma)
      }
      setItems(rows)
    } catch (cause) {
      setItems([])
      setLiberado({})
      setError(cause instanceof Error ? cause.message : 'Não foi possível carregar os itens do pedido.')
    }
  }

  async function release(item: Item): Promise<void> {
    const value = Number(qty[item.id] ?? 0)
    const saldo = item.quantidade - (liberado[item.id] ?? 0)
    if (!Number.isFinite(value) || value <= 0 || value > saldo) {
      setError(`Informe uma quantidade maior que zero e não superior ao saldo pendente de ${saldo.toLocaleString('pt-BR')} deste item.`)
      return
    }

    setBusy(true)
    setError('')
    try {
      const { data, error: rpcError } = await supabase.rpc('erp_liberar_item_fiscal', {
        p_pedido_item_id: item.id,
        p_quantidade: value,
        p_tipo: value >= saldo ? 'total' : 'parcial',
        p_observacao: observacao.trim() || 'Liberação homologada pelo setor Fiscal'
      })
      if (rpcError) {
        throw new Error(erroBancoNaoInstalado(rpcError, 'erp_liberar_item_fiscal', MIGRACAO_LIBERACAO_ITEM_FISCAL)
          ?? `Não foi possível liberar o item: ${rpcError.message}`)
      }
      if (data === null || data === undefined) throw new Error('A rotina de liberação não confirmou o saldo; nenhum registro foi gravado.')

      const result = data as { saldo_restante?: number; liberado_total?: number; tipo?: string } | null
      const restante = Number(result?.saldo_restante ?? 0)
      const totalLiberado = Number(result?.liberado_total ?? (liberado[item.id] ?? 0) + value)
      setMessage('Item liberado: ' + value.toLocaleString('pt-BR') + ' (' + (result?.tipo === 'total' ? 'liberação total' : 'liberação parcial')
        + '). Já liberado: ' + totalLiberado.toLocaleString('pt-BR') + '. Saldo pendente: ' + restante.toLocaleString('pt-BR') + '.')
      setQty(previous => ({ ...previous, [item.id]: '' }))
      setObservacao('')
      if (selected) await openOrder(selected)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível concluir a liberação fiscal.')
    } finally {
      setBusy(false)
    }
  }

  async function emitNfe(doc: Doc): Promise<void> {
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const { data, error: invokeError } = await invokeSecureEdgeFunction<NfeEmissionResponse>('emitir-nfe', { documento_id: doc.id })
      if (invokeError) throw invokeError
      if (!data) throw new Error('O integrador não retornou um resultado legível.')
      if (data.status === 'Processando') {
        setMessage(data.error || 'Solicitação aceita pelo integrador e ainda em processamento. Não há confirmação de autorização.')
      } else {
        if (data.ok !== true) throw new Error(data.error || 'O integrador não confirmou a solicitação fiscal.')
        if (data.status !== 'Autorizada') throw new Error('O integrador retornou um estado fiscal não reconhecido; a autorização não foi confirmada.')
        const protocol = data.protocolo_autorizacao?.trim()
        if (!protocol) throw new Error('O retorno não contém protocolo de autorização; confira o estado e os documentos na carteira fiscal.')
        setMessage(`NF-e autorizada com protocolo ${protocol}.`)
      }
      await load()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Falha ao transmitir a NF-e.')
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const filteredOrders = useMemo(
    () => orders.filter(order => String(order.numero).includes(query) || order.status.toLowerCase().includes(query.toLowerCase())),
    [orders, query]
  )
  const orderPageSize = 25
  const orderPageCount = Math.max(1, Math.ceil(filteredOrders.length / orderPageSize))
  const visibleOrders = filteredOrders.slice((ordersPage - 1) * orderPageSize, ordersPage * orderPageSize)
  useEffect(() => { setOrdersPage(current => Math.min(current, orderPageCount)) }, [orderPageCount])
  const documentsPageCount = Math.max(1, Math.ceil(docs.length / orderPageSize))
  const visibleDocuments = docs.slice((documentsPage - 1) * orderPageSize, documentsPage * orderPageSize)
  const currentAccounts = tab === 'receber' ? receber : pagar
  const accountsPageCount = Math.max(1, Math.ceil(currentAccounts.length / orderPageSize))
  const visibleAccounts = currentAccounts.slice((accountsPage - 1) * orderPageSize, accountsPage * orderPageSize)
  useEffect(() => { setDocumentsPage(current => Math.min(current, documentsPageCount)) }, [documentsPageCount])
  useEffect(() => { setAccountsPage(current => Math.min(current, accountsPageCount)) }, [accountsPageCount, tab])

  const report = useMemo(() => ({
    nfTotal: docs.reduce((sum, doc) => sum + Number(doc.valor_total || 0), 0),
    nfCount: docs.length,
    receber: receber.reduce((sum, conta) => sum + Number(conta.valor || 0), 0),
    pagar: pagar.reduce((sum, conta) => sum + Number(conta.valor || 0), 0),
    abertos: orders.filter(order => !['concluido', 'cancelado'].includes(order.status.toLowerCase())).length
  }), [docs, receber, pagar, orders])

  return (
    <div className={hostedBySynqra ? 'bg-transparent' : 'min-h-screen bg-[#f8fafc]'}>{!hostedBySynqra && <FiscalSidebar/>}<main className={`erp-dense fiscal-workspace ${hostedBySynqra ? 'min-h-0 bg-transparent p-2' : 'min-h-screen bg-[#f8fafc] p-2 md:p-3'} font-sans text-[#0f172a]`}>
      {!hostedBySynqra && <header className="mb-2 flex flex-col gap-2 border-b border-[#C9E1E8] pb-2 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <button
            className="mb-1 flex h-[30px] min-h-[30px] items-center gap-1 rounded-[2px] border border-[#C9E1E8] bg-white px-2 py-1 text-[11px] font-medium text-[#0f172a] shadow-sm hover:bg-slate-50"
            onClick={() => { window.location.href = '/erp-industrial' }}
          >
            <ArrowLeft size={17} /> Voltar ao Painel
          </button>
          <span className="text-[9px] font-medium uppercase tracking-wider text-[#2563eb]">ERP • MÓDULO FISCAL</span>
          <h1 className="mt-0.5 text-[16px] font-medium leading-5 text-[#0f172a]">Central Fiscal Integrada</h1>
          <p className="mt-0.5 text-[11px] text-slate-600">Liberação para faturamento, monitoramento de notas fiscais, contas a pagar, receber e relatórios consolidados.</p>
        </div>
        <button
          className="flex h-[30px] min-h-[30px] items-center justify-center gap-1 rounded-[2px] bg-[#2563eb] px-3 py-1 text-[11px] font-medium text-white shadow-sm transition-all hover:bg-blue-700 disabled:opacity-60"
          onClick={() => void load()}
          disabled={busy}
        >
          <RefreshCw size={18} className={busy ? 'animate-spin' : ''} /> {busy ? 'Sincronizando...' : 'Atualizar Dados'}
        </button>
      </header>}

      {(message || error) && (
        <div className={error ? 'mb-6 rounded-[2px] border border-red-200 bg-red-50 p-4 text-base font-medium text-red-700' : 'mb-6 rounded-[2px] border border-emerald-200 bg-emerald-50 p-4 text-base font-medium text-emerald-700'}>
          {error || message}
        </div>
      )}

      <nav role="tablist" aria-label="Seções da Central Fiscal" className="mb-4 grid grid-cols-1 gap-2 border-b border-slate-200 pb-2 md:grid-cols-5">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={'flex min-h-11 items-center justify-center gap-2 rounded-md border px-4 py-2 text-sm font-semibold transition-colors ' + (tab === id ? 'border-[#2D8DB8] bg-[#2D8DB8] text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-[#2D8DB8] hover:text-[#17445A]')}
            onClick={() => setTab(id)}
          >
            <Icon size={18} /> {label}
          </button>
        ))}
      </nav>

      {tab === 'liberacao' && (
        <section className="space-y-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            {[
              ['Carteira de Pedidos', String(filteredOrders.length)],
              ['Itens Carregados', String(items.length)],
              ['Critério Liberação', 'Total / Parcial'],
              ['Rastreabilidade', 'Saldo por Item']
            ].map(([title, value]) => (
              <article key={title} className="rounded-[2px] border border-slate-200 bg-white p-5 shadow-sm">
                <span className="text-sm font-semibold uppercase text-slate-400">{title}</span>
                <strong className="mt-1 block text-[15px] font-bold text-[#0f172a]">{value}</strong>
              </article>
            ))}
          </div>

          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
            <div className="rounded-[2px] border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
              <div className="mb-4 flex flex-col gap-3 border-b pb-3 md:flex-row md:items-center md:justify-between">
                <div>
                  <h2 className="text-[13px] font-bold text-[#0f172a]">Carteira de Pedidos de Venda</h2>
                  <p className="mt-0.5 text-sm text-slate-500">Selecione o pedido para conferir as quantidades liberadas.</p>
                </div>
                <label className="flex min-h-11 items-center gap-2 rounded-[2px] border bg-slate-50 px-3 text-base">
                  <Search size={17} className="text-slate-400" />
                  <input className="w-full bg-transparent text-base outline-none md:w-56" placeholder="Pedido ou status..." value={query} onChange={event => { setQuery(event.target.value); setOrdersPage(1) }} />
                </label>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-base">
                  <thead>
                    <tr className="border-b bg-slate-50 font-semibold text-slate-700">
                      <th className="p-3">Número Pedido</th>
                      <th className="p-3">Status Comercial</th>
                      <th className="p-3 text-right">Valor Líquido</th>
                      <th className="p-3 text-center">Ação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleOrders.map(order => (
                      <tr key={order.id} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="p-3 font-bold text-[#2563eb]">#{order.numero}</td>
                        <td className="p-3">{order.status}</td>
                        <td className="p-3 text-right font-semibold">{money(order.total)}</td>
                        <td className="p-3 text-center">
                          <button className="h-[30px] min-h-[30px] rounded-[2px] border border-slate-200 bg-white px-3 py-2 text-base font-semibold hover:bg-slate-50" onClick={() => void openOrder(order.id)}>
                            Conferir
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!filteredOrders.length && <p className="p-6 text-center text-base text-slate-500">Nenhum pedido real encontrado para o filtro informado.</p>}
                {filteredOrders.length > orderPageSize && (
                  <nav aria-label="Paginação da carteira fiscal de pedidos" className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 text-sm">
                    <span aria-live="polite">Exibindo {(ordersPage - 1) * orderPageSize + 1}–{Math.min(ordersPage * orderPageSize, filteredOrders.length)} de {filteredOrders.length}</span>
                    <div className="flex gap-2">
                      <button type="button" className="h-[30px] min-h-[30px] rounded-[2px] border px-3 py-2 disabled:opacity-50" disabled={ordersPage === 1} onClick={() => setOrdersPage(page => Math.max(1, page - 1))}>Anterior</button>
                      <span className="self-center">Página {ordersPage} de {orderPageCount}</span>
                      <button type="button" className="h-[30px] min-h-[30px] rounded-[2px] border px-3 py-2 disabled:opacity-50" disabled={ordersPage === orderPageCount} onClick={() => setOrdersPage(page => Math.min(orderPageCount, page + 1))}>Próxima</button>
                    </div>
                  </nav>
                )}
              </div>
            </div>

            <aside className="rounded-[2px] border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-[13px] font-bold text-[#0f172a]">Itens do Pedido</h2>
              <p className="mt-1 text-base text-slate-500">Pedido selecionado: {selected ? '#' + (orders.find(order => order.id === selected)?.numero ?? '') : '—'}</p>
              <div className="mt-5 space-y-4">
                {saldoAviso && <p role="status" className="rounded-[2px] border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{saldoAviso}</p>}
                {items.map(item => {
                  const jaLiberado = liberado[item.id] ?? 0
                  const saldoItem = item.quantidade - jaLiberado
                  return (
                  <article key={item.id} className="rounded-[2px] border border-slate-200 bg-slate-50 p-4">
                    <strong className="block text-base">{item.descricao}</strong>
                    <span className="mt-1 block text-sm text-slate-600">Quantidade: {item.quantidade} · Já liberado: {jaLiberado} · Saldo pendente: {saldoItem} · Total: {money(item.total)}</span>
                    {saldoItem <= 0 && <span className="mt-1 block text-sm font-bold text-emerald-700">Saldo totalmente liberado para faturamento</span>}
                    <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                      <label className="text-base font-semibold">Qtd. a liberar
                        <input
                          type="number"
                          min="0"
                          max={saldoItem}
                          step="any"
                          disabled={busy || saldoItem <= 0}
                          className="mt-1 min-h-11 w-full rounded-[2px] border bg-white p-2 text-base outline-none focus:ring-2 focus:ring-[#2563eb]"
                          value={qty[item.id] ?? ''}
                          onChange={event => setQty(previous => ({ ...previous, [item.id]: event.target.value }))}
                          placeholder="0"
                        />
                      </label>
                      <button className="mt-6 flex min-h-11 items-center justify-center gap-2 rounded-md bg-[#2D8DB8] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#246F91] disabled:opacity-60" disabled={busy || saldoItem <= 0} onClick={() => void release(item)}>
                        <CheckCircle2 size={17} /> {saldoItem <= 0 ? 'Sem saldo' : 'Liberar'}
                      </button>
                    </div>
                  </article>
                  )
                })}
                {!!items.length && (
                  <label className="block text-base font-semibold">Observação da liberação (opcional)
                    <input
                      maxLength={300}
                      className="mt-1 min-h-11 w-full rounded-[2px] border bg-white p-2 text-base outline-none focus:ring-2 focus:ring-[#2563eb]"
                      value={observacao}
                      placeholder="Vai para o registro do item liberado e para a trilha do sistema"
                      onChange={event => setObservacao(event.target.value)}
                    />
                  </label>
                )}
                {!items.length && <p className="rounded-[2px] border border-dashed border-slate-300 p-6 text-center text-base text-slate-500">Selecione um pedido na tabela para detalhar os itens.</p>}
              </div>
            </aside>
          </div>
        </section>
      )}

      {tab === 'notas' && (
        <section className="rounded-[2px] border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-5 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-[13px] font-bold text-[#0f172a]">Notas Fiscais</h2>
              <p className="text-base text-slate-500">Documentos fiscais reais da empresa e transmissão pela Edge Function protegida.</p>
            </div>
            <span className="rounded-full bg-blue-50 px-3 py-1 text-base font-bold text-blue-800">{docs.length} documentos</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-base">
              <thead><tr className="border-b bg-slate-50 font-semibold"><th className="p-3">Número</th><th className="p-3">Destinatário</th><th className="p-3">Emissão</th><th className="p-3">Status</th><th className="p-3 text-right">Valor</th><th className="p-3 text-center">Ação</th></tr></thead>
              <tbody>
                {visibleDocuments.map(doc => (
                  <tr key={doc.id} className="border-b border-slate-100">
                    <td className="p-3 font-bold text-[#1e3a8a]">{doc.numero ?? '—'} / {doc.serie}</td>
                    <td className="p-3">{doc.destinatario_nome ?? '—'}</td>
                    <td className="p-3">{doc.data_emissao ? new Date(doc.data_emissao).toLocaleDateString('pt-BR') : '—'}</td>
                    <td className="p-3">{doc.status}</td>
                    <td className="p-3 text-right font-semibold">{money(doc.valor_total)}</td>
                    <td className="p-3 text-center">
                      <button className="flex h-[30px] min-h-[30px] items-center justify-center gap-2 rounded-[2px] bg-[#2563eb] px-3 py-2 text-base font-semibold text-white hover:bg-blue-700 disabled:opacity-60" disabled={busy || doc.status !== 'Rascunho'} onClick={() => void emitNfe(doc)}>
                        <Send size={16} /> {doc.status === 'Rascunho' ? 'Transmitir NF-e' : 'Indisponível neste status'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!docs.length && <p className="p-6 text-center text-base text-slate-500">Nenhum documento fiscal real encontrado.</p>}
            <FiscalPagination page={documentsPage} pageCount={documentsPageCount} total={docs.length} pageSize={orderPageSize} label="notas fiscais" onChange={setDocumentsPage}/>
          </div>
        </section>
      )}

      {(tab === 'receber' || tab === 'pagar') && (
        <section className="rounded-[2px] border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-[13px] font-bold text-[#0f172a]">{tab === 'receber' ? 'Contas a Receber' : 'Contas a Pagar'}</h2>
          <div className="mt-5 overflow-x-auto">
            <table className="w-full border-collapse text-left text-base">
              <thead><tr className="border-b bg-slate-50 font-semibold"><th className="p-3">Descrição</th><th className="p-3">Documento</th><th className="p-3">Vencimento</th><th className="p-3">Status</th><th className="p-3 text-right">Valor</th></tr></thead>
              <tbody>
                {visibleAccounts.map(conta => (
                  <tr key={conta.id} className="border-b border-slate-100">
                    <td className="p-3">{conta.descricao}</td>
                    <td className="p-3">{conta.documento ?? '—'}</td>
                    <td className="p-3">{new Date(conta.vencimento).toLocaleDateString('pt-BR')}</td>
                    <td className="p-3">{conta.status}</td>
                    <td className="p-3 text-right font-semibold">{money(conta.valor)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <FiscalPagination page={accountsPage} pageCount={accountsPageCount} total={currentAccounts.length} pageSize={orderPageSize} label={tab === 'receber' ? 'contas a receber' : 'contas a pagar'} onChange={setAccountsPage}/>
          </div>
        </section>
      )}

      {tab === 'relatorios' && (
        <section className="space-y-5">
          <nav className="grid grid-cols-1 gap-2 md:grid-cols-3">
            {([
              ['faturamento', 'Faturamento'],
              ['receber', 'Recebimentos'],
              ['pagar', 'Pagamentos']
            ] as Array<[ReportTab, string]>).map(([id, label]) => (
              <button key={id} className={'min-h-11 rounded-[2px] border px-4 py-2 text-base font-semibold ' + (reportTab === id ? 'border-[#2563eb] bg-blue-50 text-[#1e3a8a]' : 'border-slate-200 bg-white text-slate-600')} onClick={() => setReportTab(id)}>
                {label}
              </button>
            ))}
          </nav>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <article className="rounded-[2px] border border-slate-200 bg-white p-5 shadow-sm"><span className="text-sm font-semibold uppercase text-slate-400">NF-e monitoradas</span><strong className="mt-1 block text-[15px]">{report.nfCount}</strong></article>
            <article className="rounded-[2px] border border-slate-200 bg-white p-5 shadow-sm"><span className="text-sm font-semibold uppercase text-slate-400">Valor NF-e</span><strong className="mt-1 block text-[15px]">{money(report.nfTotal)}</strong></article>
            <article className="rounded-[2px] border border-slate-200 bg-white p-5 shadow-sm"><span className="text-sm font-semibold uppercase text-slate-400">A receber</span><strong className="mt-1 block text-[15px]">{money(report.receber)}</strong></article>
            <article className="rounded-[2px] border border-slate-200 bg-white p-5 shadow-sm"><span className="text-sm font-semibold uppercase text-slate-400">A pagar</span><strong className="mt-1 block text-[15px]">{money(report.pagar)}</strong></article>
          </div>
          <div className="rounded-[2px] border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-[13px] font-bold text-[#0f172a]">{reportTab === 'faturamento' ? 'Faturamento fiscal' : reportTab === 'receber' ? 'Recebimentos' : 'Pagamentos'}</h2>
            <p className="mt-2 text-base text-slate-600">Dados consolidados diretamente das tabelas fiscais reais. Pedidos ainda abertos: <strong>{report.abertos}</strong>.</p>
          </div>
        </section>
      )}
    <style>{`.fiscal-workspace{font-size:12px}.fiscal-workspace :is(.rounded-\\[2px\\],.rounded-full){border-radius:6px!important}.fiscal-workspace button{min-height:36px;padding:7px 11px;border-radius:5px!important;font-size:12px!important;line-height:1.35}.fiscal-workspace input,.fiscal-workspace select{min-height:36px;border-radius:5px!important;font-size:12px!important}.fiscal-workspace textarea{font-size:12px!important;line-height:1.45}.fiscal-workspace label{font-size:12px;line-height:1.4}.fiscal-workspace table{font-size:12px}.fiscal-workspace th,.fiscal-workspace td{padding:8px 10px}.fiscal-workspace h1{font-size:22px}.fiscal-workspace h2{font-size:16px}.fiscal-workspace .shadow-sm,.fiscal-workspace .shadow-2xl{box-shadow:0 1px 5px rgba(18,59,80,.06)!important}`}</style>
    </main>
    </div>
  )
}

function FiscalPagination({
  page,
  pageCount,
  total,
  pageSize,
  label,
  onChange
}: {
  page: number
  pageCount: number
  total: number
  pageSize: number
  label: string
  onChange: (page: number) => void
}) {
  if (total <= pageSize) return null
  return (
    <nav aria-label={`Paginação: ${label}`} className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 text-sm">
      <span aria-live="polite">Exibindo {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} de {total}</span>
      <div className="flex gap-2">
        <button type="button" className="h-[30px] min-h-[30px] rounded-[2px] border px-3 py-2 disabled:opacity-50" disabled={page === 1} onClick={() => onChange(Math.max(1, page - 1))}>Anterior</button>
        <span className="self-center">Página {page} de {pageCount}</span>
        <button type="button" className="h-[30px] min-h-[30px] rounded-[2px] border px-3 py-2 disabled:opacity-50" disabled={page === pageCount} onClick={() => onChange(Math.min(pageCount, page + 1))}>Próxima</button>
      </div>
    </nav>
  )
}
