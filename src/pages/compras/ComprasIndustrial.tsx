import { FormEvent, ReactNode, useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  BarChart3,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock3,
  Download,
  Eye,
  FileText,
  LayoutDashboard,
  PackageCheck,
  Plus,
  Printer,
  RefreshCw,
  Search,
  ShoppingCart,
  Truck,
  X,
  XCircle,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { supabase } from '../../lib/supabaseClient'
import { fetchAllPages } from '../../lib/supabasePagination'
import { useSynqraLayout } from '../../layout/SynqraLayoutContext'
import VendasLayout from '../VendasLayout'

export type ComprasTab = 'dashboard' | 'solicitacoes' | 'pedidos' | 'fornecedores' | 'recebimentos' | 'relatorios'
type Supplier = { id: string; razao_social: string; nome_fantasia: string | null; documento: string | null; iso_9001_certificado: boolean; ativo: boolean }
type Product = { id: string; codigo: string; nome: string; unidade: string | null; estoque_atual: number }
type PurchaseHeader = {
  id: string
  numero: number
  fornecedor_id: string | null
  total: number
  status: string
  prazo_entrega: string | null
  created_at: string
  data_pedido: string | null
  comprador_nome: string | null
  condicao_pagamento: string | null
  centro_custo: string | null
  local_entrega: string | null
  referencia_cotacao: string | null
  especificacao_tecnica: string | null
  observacoes: string | null
  fiscal_status: string | null
}
type PurchaseItem = {
  pedido_id: string
  produto_id: string | null
  codigo_produto: string
  descricao_produto: string
  quantidade: number
  unidade: string | null
  preco_unitario: number
  total: number | null
}
type Purchase = PurchaseHeader & { itens: PurchaseItem[]; produto_nome: string }
type Request = { id: string; numero: number; descricao: string; prioridade: string; status: string; fornecedor_id: string | null; created_at: string }
type ReportKey = 'abertos' | 'atrasados' | 'todos' | 'fornecedores' | 'solicitacoes' | 'recebimentos'
type Notice = { type: 'success' | 'error'; text: string } | null

const emptyForm = {
  fornecedor_id: '',
  produto_id: '',
  quantidade: '1',
  valor_unitario: '0',
  data_prevista: '',
  centro_custo: '',
  local_entrega: '',
  condicao_pagamento: '',
  referencia_cotacao: '',
  especificacao_tecnica: '',
  observacoes: '',
}

const money = (value: number) => Number(value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const normalize = (value: string | null | undefined) => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase()
const formatDate = (value: string | null) => {
  if (!value) return '—'
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00`) : new Date(value)
  return Number.isNaN(parsed.getTime()) ? '—' : parsed.toLocaleDateString('pt-BR')
}
const orderNumber = (value: number) => `PC-${String(value).padStart(5, '0')}`
const requestNumber = (value: number) => `SC-${String(value).padStart(5, '0')}`
const isReceived = (status: string) => ['RECEBIDO', 'CONCLUIDO', 'CONCLUIDA'].includes(normalize(status))
const isCancelled = (status: string) => ['CANCELADO', 'CANCELADA', 'REJEITADO', 'REJEITADA'].includes(normalize(status))
const isOpen = (status: string) => !isReceived(status) && !isCancelled(status)
const isLate = (purchase: Purchase) => {
  if (!purchase.prazo_entrega || !isOpen(purchase.status)) return false
  const due = new Date(`${purchase.prazo_entrega.slice(0, 10)}T00:00:00`).getTime()
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return Number.isFinite(due) && due < today.getTime()
}
const statusLabel = (status: string) => {
  const labels: Record<string, string> = {
    RASCUNHO: 'Rascunho',
    PENDENTE_APROVACAO: 'Pendente de aprovação',
    APROVADO: 'Aprovado',
    REJEITADO: 'Rejeitado',
    RECEBIMENTO_PARCIAL: 'Recebimento parcial',
    RECEBIDO: 'Recebido',
    CONCLUIDO: 'Concluído',
    CONCLUIDA: 'Concluída',
    CANCELADO: 'Cancelado',
    CANCELADA: 'Cancelada',
    PENDENTE: 'Pendente',
    AUTORIZADA: 'Autorizada',
  }
  return labels[normalize(status)] ?? String(status || 'Não informado').replaceAll('_', ' ')
}
const statusTone = (status: string) => {
  const value = normalize(status)
  if (isReceived(value) || value === 'APROVADO' || value === 'AUTORIZADA') return 'success'
  if (isCancelled(value) || value.includes('BLOQUEADO')) return 'danger'
  if (value.includes('PENDENTE') || value.includes('PARCIAL') || value === 'RASCUNHO') return 'warning'
  return 'info'
}

function downloadCsv(filename: string, headers: string[], rows: Array<Array<string | number>>) {
  const cell = (value: string | number) => `"${String(value ?? '').replaceAll('"', '""')}"`
  const content = [headers, ...rows].map(row => row.map(cell).join(';')).join('\r\n')
  const url = URL.createObjectURL(new Blob([`\uFEFF${content}`], { type: 'text/csv;charset=utf-8' }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}

export default function ComprasIndustrial({ initialTab = 'dashboard' }: { initialTab?: ComprasTab }) {
  const hostedBySynqra = useSynqraLayout()
  const [tab, setTab] = useState<ComprasTab>(initialTab)
  const [nome, setNome] = useState('Usuário')
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [purchases, setPurchases] = useState<Purchase[]>([])
  const [requests, setRequests] = useState<Request[]>([])
  const [busy, setBusy] = useState(false)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('TODOS')
  const [notice, setNotice] = useState<Notice>(null)
  const [showForm, setShowForm] = useState(false)
  const [selected, setSelected] = useState<Purchase | null>(null)
  const [printTarget, setPrintTarget] = useState<'screen' | 'detail'>('screen')
  const [report, setReport] = useState<ReportKey>('abertos')
  const [form, setForm] = useState(emptyForm)

  async function load() {
    setBusy(true)
    setNotice(null)
    try {
      if (!hostedBySynqra) {
        const user = await supabase.auth.getUser()
        if (user.data.user) {
          const profile = await supabase.from('erp_usuarios').select('nome').eq('auth_user_id', user.data.user.id).eq('ativo', true).is('deleted_at', null).maybeSingle()
          if (profile.data?.nome) setNome(profile.data.nome)
        }
      }
      const company = await supabase.rpc('erp_current_empresa_id')
      if (company.error || !company.data) throw company.error ?? new Error('Empresa da sessão não identificada.')
      const empresaId = String(company.data)
      const [supplierRows, productRows, orderRows, itemRows, requestRows] = await Promise.all([
        fetchAllPages<Supplier>((from, to) => supabase.from('erp_fornecedores').select('id,razao_social,nome_fantasia,documento,iso_9001_certificado,ativo', { count: 'exact' }).eq('empresa_id', empresaId).eq('ativo', true).order('razao_social').range(from, to)),
        fetchAllPages<Product>((from, to) => supabase.from('erp_produtos').select('id,codigo,nome,unidade,estoque_atual', { count: 'exact' }).eq('empresa_id', empresaId).eq('ativo', true).order('codigo').range(from, to)),
        fetchAllPages<PurchaseHeader>((from, to) => supabase.from('erp_pedidos_compra').select('id,numero,fornecedor_id,total,status,prazo_entrega,created_at,data_pedido,comprador_nome,condicao_pagamento,centro_custo,local_entrega,referencia_cotacao,especificacao_tecnica,observacoes,fiscal_status', { count: 'exact' }).eq('empresa_id', empresaId).order('created_at', { ascending: false }).range(from, to)),
        fetchAllPages<PurchaseItem>((from, to) => supabase.from('erp_pedidos_compra_itens').select('pedido_id,produto_id,codigo_produto,descricao_produto,quantidade,unidade,preco_unitario,total', { count: 'exact' }).eq('empresa_id', empresaId).range(from, to)),
        fetchAllPages<Request>((from, to) => supabase.from('erp_solicitacoes_compra').select('id,numero,descricao,prioridade,status,fornecedor_id,created_at', { count: 'exact' }).eq('empresa_id', empresaId).order('created_at', { ascending: false }).range(from, to)),
      ])
      const itemsByPurchase = new Map<string, PurchaseItem[]>()
      for (const item of itemRows) {
        const rows = itemsByPurchase.get(item.pedido_id) ?? []
        rows.push(item)
        itemsByPurchase.set(item.pedido_id, rows)
      }
      setSuppliers(supplierRows)
      setProducts(productRows)
      setPurchases(orderRows.map(header => {
        const itens = itemsByPurchase.get(header.id) ?? []
        return { ...header, itens, produto_nome: itens.map(item => `${item.codigo_produto} — ${item.descricao_produto}`).join(', ') || '—' }
      }))
      setRequests(requestRows)
    } catch (cause) {
      setNotice({ type: 'error', text: cause instanceof Error ? cause.message : 'Erro ao carregar Compras.' })
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => { void load() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setSelected(null); setShowForm(false) }
    }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [])

  const supplierMap = useMemo(() => new Map(suppliers.map(item => [item.id, item])), [suppliers])
  const open = purchases.filter(item => isOpen(item.status))
  const late = purchases.filter(isLate)
  const received = purchases.filter(item => isReceived(item.status))
  const pendingRequests = requests.filter(item => !['AUTORIZADA', 'CONCLUIDA', 'CANCELADA'].includes(normalize(item.status)))
  const totalOpen = open.reduce((sum, item) => sum + Number(item.total || 0), 0)
  const totalPurchased = purchases.filter(item => !isCancelled(item.status)).reduce((sum, item) => sum + Number(item.total || 0), 0)
  const statuses = [...new Set(purchases.map(item => item.status))].sort()
  const normalizedQuery = normalize(query)
  const filteredPurchases = purchases.filter(item => {
    const supplier = supplierMap.get(item.fornecedor_id ?? '')?.razao_social ?? ''
    const haystack = normalize(`${item.numero} ${supplier} ${item.produto_nome} ${item.status}`)
    const matchesQuery = !normalizedQuery || haystack.includes(normalizedQuery)
    const matchesStatus = statusFilter === 'TODOS'
      || (statusFilter === 'ABERTOS' && isOpen(item.status))
      || (statusFilter === 'ATRASADOS' && isLate(item))
      || item.status === statusFilter
    return matchesQuery && matchesStatus
  })
  const filteredRequests = requests.filter(item => normalize(`${item.numero} ${item.descricao} ${item.prioridade} ${item.status} ${supplierMap.get(item.fornecedor_id ?? '')?.razao_social ?? ''}`).includes(normalizedQuery))
  const filteredSuppliers = suppliers.filter(item => normalize(`${item.razao_social} ${item.nome_fantasia ?? ''} ${item.documento ?? ''}`).includes(normalizedQuery))
  const filteredReceipts = received.filter(item => normalize(`${item.numero} ${item.produto_nome} ${supplierMap.get(item.fornecedor_id ?? '')?.razao_social ?? ''}`).includes(normalizedQuery))
  const supplierTotals = useMemo(() => {
    const map = new Map<string, number>()
    purchases.filter(item => !isCancelled(item.status)).forEach(item => {
      if (item.fornecedor_id) map.set(item.fornecedor_id, (map.get(item.fornecedor_id) ?? 0) + Number(item.total || 0))
    })
    return map
  }, [purchases])
  const formTotal = Math.max(0, Number(form.quantidade) || 0) * Math.max(0, Number(form.valor_unitario) || 0)

  function changeTab(next: ComprasTab) {
    setTab(next)
    setQuery('')
    setStatusFilter('TODOS')
    setShowForm(false)
    setNotice(null)
  }

  async function save(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setNotice(null)
    try {
      if (!form.fornecedor_id || !form.produto_id) throw new Error('Informe fornecedor e produto.')
      const quantity = Number(form.quantidade)
      const unitPrice = Number(form.valor_unitario || 0)
      const selectedProduct = products.find(item => item.id === form.produto_id)
      if (!Number.isFinite(quantity) || quantity <= 0 || !Number.isFinite(unitPrice) || unitPrice < 0 || !selectedProduct) throw new Error('Informe um produto, quantidade e preço válidos.')
      const company = await supabase.rpc('erp_current_empresa_id')
      if (company.error || !company.data) throw company.error ?? new Error('Empresa não identificada.')
      const auth = await supabase.auth.getUser()
      if (auth.error || !auth.data.user) throw new Error('Sessão não localizada.')
      const profile = await supabase.from('erp_usuarios').select('nome,empresa_id,ativo,deleted_at').eq('auth_user_id', auth.data.user.id).maybeSingle()
      if (profile.error) throw profile.error
      const currentProfile = profile.data
      if (!currentProfile?.ativo || currentProfile.deleted_at || currentProfile.empresa_id !== String(company.data) || !currentProfile.nome) throw new Error('Perfil ERP ativo da empresa não localizado.')
      const result = await supabase.rpc('erp_compras_salvar_pedido', {
        p_pedido_id: null,
        p_fornecedor_id: form.fornecedor_id,
        p_comprador_nome: currentProfile.nome,
        p_condicao_pagamento: form.condicao_pagamento || null,
        p_prazo_entrega: form.data_prevista || null,
        p_observacoes: form.observacoes || null,
        p_status: 'PENDENTE_APROVACAO',
        p_itens: [{ produto_id: form.produto_id, quantidade: quantity, preco_unitario: unitPrice, unidade: selectedProduct.unidade || 'UN' }],
      })
      if (result.error) throw result.error
      const created = Array.isArray(result.data) ? result.data[0] : result.data
      if (!created || typeof created !== 'object' || !('id' in created)) throw new Error('O banco não retornou o pedido criado.')
      const id = String(created.id)
      const metadata = await supabase.from('erp_pedidos_compra').update({
        centro_custo: form.centro_custo.trim() || null,
        local_entrega: form.local_entrega.trim() || null,
        condicao_pagamento: form.condicao_pagamento.trim() || null,
        referencia_cotacao: form.referencia_cotacao.trim() || null,
        especificacao_tecnica: form.especificacao_tecnica.trim() || null,
      }).eq('id', id).eq('empresa_id', String(company.data))
      if (metadata.error) throw metadata.error
      setShowForm(false)
      setForm(emptyForm)
      setTab('pedidos')
      setNotice({ type: 'success', text: `Pedido ${orderNumber(Number(created.numero))} enviado para aprovação.` })
      await load()
      setNotice({ type: 'success', text: `Pedido ${orderNumber(Number(created.numero))} enviado para aprovação.` })
    } catch (cause) {
      setNotice({ type: 'error', text: cause instanceof Error ? cause.message : 'Não foi possível salvar.' })
    } finally {
      setBusy(false)
    }
  }

  async function decideApproval(approved: boolean) {
    if (!selected) return
    setBusy(true)
    setNotice(null)
    try {
      const result = await supabase.rpc('erp_compras_aprovar_pedido', { p_pedido_id: selected.id, p_aprovado: approved, p_motivo: approved ? null : 'Pedido devolvido para revisão.' })
      if (result.error) throw result.error
      const numero = selected.numero
      setSelected(null)
      await load()
      setNotice({ type: 'success', text: approved ? `Pedido ${orderNumber(numero)} aprovado para compra.` : `Pedido ${orderNumber(numero)} devolvido para revisão.` })
    } catch (cause) {
      setNotice({ type: 'error', text: cause instanceof Error ? cause.message : 'Não foi possível registrar a aprovação.' })
    } finally {
      setBusy(false)
    }
  }

  function print(target: 'screen' | 'detail') {
    setPrintTarget(target)
    window.setTimeout(() => window.print(), 0)
  }

  const purchaseRows = filteredPurchases.map(item => [
    orderNumber(item.numero),
    supplierMap.get(item.fornecedor_id ?? '')?.razao_social ?? '—',
    item.produto_nome,
    formatDate(item.prazo_entrega),
    statusLabel(item.status),
    String(item.total || 0),
  ])
  const requestRows = filteredRequests.map(item => [requestNumber(item.numero), item.descricao, item.prioridade, supplierMap.get(item.fornecedor_id ?? '')?.razao_social ?? '—', statusLabel(item.status), formatDate(item.created_at)])
  const supplierRows = filteredSuppliers.map(item => [item.razao_social, item.nome_fantasia ?? '—', item.documento ?? '—', item.iso_9001_certificado ? 'Certificado' : 'Não informado', String(supplierTotals.get(item.id) ?? 0)])
  const receiptRows = filteredReceipts.map(item => [orderNumber(item.numero), supplierMap.get(item.fornecedor_id ?? '')?.razao_social ?? '—', item.produto_nome, formatDate(item.prazo_entrega), statusLabel(item.status), String(item.total || 0)])

  const reportData = useMemo(() => {
    const orders = (rows: Purchase[]) => rows.map(item => [orderNumber(item.numero), supplierMap.get(item.fornecedor_id ?? '')?.razao_social ?? '—', item.produto_nome, formatDate(item.prazo_entrega), statusLabel(item.status), money(Number(item.total || 0))])
    if (report === 'abertos') return { title: 'Pedidos em aberto', headers: ['Pedido', 'Fornecedor', 'Produtos', 'Entrega', 'Status', 'Total'], rows: orders(open) }
    if (report === 'atrasados') return { title: 'Pedidos em atraso', headers: ['Pedido', 'Fornecedor', 'Produtos', 'Entrega', 'Status', 'Total'], rows: orders(late) }
    if (report === 'todos') return { title: 'Todos os pedidos', headers: ['Pedido', 'Fornecedor', 'Produtos', 'Entrega', 'Status', 'Total'], rows: orders(purchases) }
    if (report === 'recebimentos') return { title: 'Recebimentos concluídos', headers: ['Pedido', 'Fornecedor', 'Produtos', 'Entrega', 'Status', 'Total'], rows: orders(received) }
    if (report === 'solicitacoes') return { title: 'Solicitações de compra', headers: ['Solicitação', 'Descrição', 'Prioridade', 'Fornecedor', 'Status', 'Data'], rows: requests.map(item => [requestNumber(item.numero), item.descricao, item.prioridade, supplierMap.get(item.fornecedor_id ?? '')?.razao_social ?? '—', statusLabel(item.status), formatDate(item.created_at)]) }
    return { title: 'Compras por fornecedor', headers: ['Fornecedor', 'Documento', 'ISO 9001', 'Total comprado'], rows: suppliers.map(item => [item.razao_social, item.documento ?? '—', item.iso_9001_certificado ? 'Certificado' : 'Não informado', money(supplierTotals.get(item.id) ?? 0)]).sort((a, b) => Number(b[3].replace(/\D/g, '')) - Number(a[3].replace(/\D/g, ''))) }
  }, [report, purchases, requests, suppliers, supplierMap, supplierTotals, open, late, received])

  const menu: Array<[ComprasTab, string, LucideIcon]> = [
    ['dashboard', 'Visão geral', LayoutDashboard],
    ['solicitacoes', 'Solicitações', ClipboardList],
    ['pedidos', 'Pedidos', ShoppingCart],
    ['fornecedores', 'Fornecedores', Truck],
    ['recebimentos', 'Recebimentos', PackageCheck],
    ['relatorios', 'Relatórios', BarChart3],
  ]
  const currentTitle = menu.find(item => item[0] === tab)?.[1] ?? 'Compras'
  const canDecide = selected && ['RASCUNHO', 'PENDENTE_APROVACAO'].includes(normalize(selected.status))

  return <VendasLayout title="Compras" subtitle="Suprimentos, negociação, aprovação e recebimento" onRefresh={() => void load()}>
    <div className={`buy-shell${hostedBySynqra ? ' buy-hosted' : ''}`}>
      <style>{CSS}</style>
      <nav className="buy-nav" aria-label="Navegação de compras">
        <div className="buy-brand"><span className="buy-brand-icon"><ShoppingCart size={21} /></span><span><strong>SYNQRA</strong><small>COMPRAS INDUSTRIAIS</small></span></div>
        <div className="buy-nav-items">{menu.map(([id, label, Icon]) => <button type="button" key={id} className={tab === id ? 'active' : ''} aria-current={tab === id ? 'page' : undefined} onClick={() => changeTab(id)}><Icon size={17} /><span>{label}</span>{id === 'solicitacoes' && pendingRequests.length > 0 && <b>{pendingRequests.length}</b>}{id === 'pedidos' && late.length > 0 && <b className="danger">{late.length}</b>}</button>)}</div>
      </nav>

      <main className="buy-main">
        <header className="buy-header">
          <div><span className="buy-eyebrow">SUPRIMENTOS · GESTÃO DE COMPRAS</span><h1>{currentTitle}</h1><p>Controle completo do ciclo de compra, da necessidade ao recebimento.</p></div>
          <div className="buy-header-actions"><span className="buy-user"><i />{nome}</span><button type="button" className="buy-btn" disabled={busy} onClick={() => void load()}><RefreshCw size={16} className={busy ? 'buy-spin' : ''} />Atualizar</button><button type="button" className="buy-btn primary" onClick={() => setShowForm(true)}><Plus size={17} />Novo pedido</button></div>
        </header>

        <section className="buy-flow" aria-label="Etapas do processo de compras">
          {[['01', 'Solicitação', 'Necessidade interna'], ['02', 'Cotação', 'Comparar propostas'], ['03', 'Pedido', 'Formalizar a compra'], ['04', 'Aprovação', 'Alçada responsável'], ['05', 'Recebimento', 'Conferência e entrada'], ['06', 'Nota fiscal', 'Validação fiscal']].map(([number, title, text], index) => <button type="button" key={number} onClick={() => index === 0 ? changeTab('solicitacoes') : index === 1 ? location.assign('/compras/rfq') : index === 2 || index === 3 ? changeTab('pedidos') : index === 4 ? changeTab('recebimentos') : location.assign('/fiscal/compras')}><b>{number}</b><span><strong>{title}</strong><small>{text}</small></span>{index < 5 && <ChevronRight size={14} />}</button>)}
        </section>

        {notice && <div className={`buy-notice ${notice.type}`} role={notice.type === 'error' ? 'alert' : 'status'}>{notice.type === 'error' ? <AlertTriangle size={17} /> : <CheckCircle2 size={17} />}<span>{notice.text}</span><button type="button" aria-label="Fechar mensagem" onClick={() => setNotice(null)}><X size={15} /></button></div>}

        <section className={`buy-content${printTarget === 'screen' ? ' buy-print-target' : ''}`}>
          <div className="buy-print-header"><strong>SYNQRA ERP & SGQ INDUSTRIAL</strong><span>{currentTitle} · Emitido em {new Date().toLocaleString('pt-BR')}</span></div>
          {tab === 'dashboard' && <Dashboard purchases={purchases} open={open} late={late} received={received} requests={requests} suppliers={suppliers} pendingRequests={pendingRequests.length} totalOpen={totalOpen} totalPurchased={totalPurchased} supplierMap={supplierMap} onOrders={() => changeTab('pedidos')} onDetails={setSelected} />}
          {tab === 'pedidos' && <>
            <Toolbar query={query} setQuery={setQuery} placeholder="Pedido, fornecedor, produto ou status" onPrint={() => print('screen')} onExport={() => downloadCsv('pedidos-de-compra.csv', ['Pedido', 'Fornecedor', 'Produtos', 'Entrega', 'Status', 'Total'], purchaseRows)} />
            <div className="buy-filter-row"><select aria-label="Filtrar pedidos por status" value={statusFilter} onChange={event => setStatusFilter(event.target.value)}><option value="TODOS">Todos os status</option><option value="ABERTOS">Somente abertos</option><option value="ATRASADOS">Somente atrasados</option>{statuses.map(status => <option key={status} value={status}>{statusLabel(status)}</option>)}</select><span>{filteredPurchases.length} de {purchases.length} pedidos</span><button type="button" className="buy-btn primary" onClick={() => setShowForm(true)}><Plus size={15} />Novo pedido</button></div>
            <DataTable label="pedidos" headers={['Pedido', 'Fornecedor', 'Produtos', 'Entrega', 'Total', 'Status', 'Ações']} rows={filteredPurchases.map(item => [orderNumber(item.numero), supplierMap.get(item.fornecedor_id ?? '')?.razao_social ?? '—', item.produto_nome, <span className={isLate(item) ? 'buy-late' : ''}>{isLate(item) && <AlertTriangle size={13} />}{formatDate(item.prazo_entrega)}</span>, money(Number(item.total || 0)), <StatusBadge status={item.status} />, <button type="button" className="buy-icon-btn" aria-label={`Detalhes do pedido ${orderNumber(item.numero)}`} onClick={() => setSelected(item)}><Eye size={16} />Detalhes</button>])} />
          </>}
          {tab === 'solicitacoes' && <>
            <Toolbar query={query} setQuery={setQuery} placeholder="Solicitação, descrição, fornecedor ou status" onPrint={() => print('screen')} onExport={() => downloadCsv('solicitacoes-de-compra.csv', ['Solicitação', 'Descrição', 'Prioridade', 'Fornecedor', 'Status', 'Data'], requestRows)} />
            <DataTable label="solicitações" headers={['Solicitação', 'Descrição', 'Prioridade', 'Fornecedor', 'Status', 'Data']} rows={filteredRequests.map(item => [requestNumber(item.numero), item.descricao, <span className={`buy-priority ${normalize(item.prioridade) === 'ALTA' || normalize(item.prioridade) === 'URGENTE' ? 'high' : ''}`}>{item.prioridade}</span>, supplierMap.get(item.fornecedor_id ?? '')?.razao_social ?? '—', <StatusBadge status={item.status} />, formatDate(item.created_at)])} />
          </>}
          {tab === 'fornecedores' && <>
            <Toolbar query={query} setQuery={setQuery} placeholder="Razão social, nome fantasia ou documento" onPrint={() => print('screen')} onExport={() => downloadCsv('fornecedores-compras.csv', ['Razão social', 'Nome fantasia', 'Documento', 'ISO 9001', 'Total comprado'], supplierRows)} />
            <DataTable label="fornecedores" headers={['Razão social', 'Nome fantasia', 'Documento', 'ISO 9001', 'Total comprado', 'Situação']} rows={filteredSuppliers.map(item => [item.razao_social, item.nome_fantasia ?? '—', item.documento ?? '—', item.iso_9001_certificado ? <span className="buy-certified"><CheckCircle2 size={14} />Certificado</span> : 'Não informado', money(supplierTotals.get(item.id) ?? 0), <StatusBadge status="ATIVO" />])} />
          </>}
          {tab === 'recebimentos' && <>
            <Toolbar query={query} setQuery={setQuery} placeholder="Pedido, fornecedor ou produto recebido" onPrint={() => print('screen')} onExport={() => downloadCsv('recebimentos-de-compra.csv', ['Pedido', 'Fornecedor', 'Produtos', 'Entrega', 'Status', 'Total'], receiptRows)} />
            <div className="buy-filter-row"><span>{filteredReceipts.length} recebimentos concluídos</span><button type="button" className="buy-btn" onClick={() => location.assign('/compras/recebimentos')}><PackageCheck size={15} />Abrir conferência de materiais</button></div>
            <DataTable label="recebimentos" headers={['Pedido', 'Fornecedor', 'Produtos', 'Entrega', 'Total', 'Status', 'Ações']} rows={filteredReceipts.map(item => [orderNumber(item.numero), supplierMap.get(item.fornecedor_id ?? '')?.razao_social ?? '—', item.produto_nome, formatDate(item.prazo_entrega), money(Number(item.total || 0)), <StatusBadge status={item.status} />, <button type="button" className="buy-icon-btn" onClick={() => setSelected(item)}><Eye size={16} />Detalhes</button>])} />
          </>}
          {tab === 'relatorios' && <Reports report={report} setReport={setReport} data={reportData} onPrint={() => print('screen')} />}
        </section>
      </main>

      {showForm && <div className="buy-modal-bg" onMouseDown={event => { if (event.target === event.currentTarget) setShowForm(false) }}><div className="buy-modal" role="dialog" aria-modal="true" aria-labelledby="buy-new-title"><header><div><span className="buy-eyebrow">NOVO REGISTRO</span><h2 id="buy-new-title">Pedido de compra</h2><p>Os campos com * são obrigatórios. O pedido será enviado para aprovação.</p></div><button type="button" className="buy-close" aria-label="Fechar novo pedido" onClick={() => setShowForm(false)}><X size={20} /></button></header><form className="buy-form" onSubmit={save}><label>Fornecedor *<select required value={form.fornecedor_id} onChange={event => setForm({ ...form, fornecedor_id: event.target.value })}><option value="">Selecionar fornecedor</option>{suppliers.map(item => <option key={item.id} value={item.id}>{item.iso_9001_certificado ? '★ ISO 9001 · ' : ''}{item.razao_social}</option>)}</select></label><label>Produto / material *<select required value={form.produto_id} onChange={event => setForm({ ...form, produto_id: event.target.value })}><option value="">Selecionar produto</option>{products.map(item => <option key={item.id} value={item.id}>{item.codigo} — {item.nome}</option>)}</select></label><label>Quantidade *<input required type="number" min="0.001" step="0.001" value={form.quantidade} onChange={event => setForm({ ...form, quantidade: event.target.value })} /></label><label>Valor unitário *<input required type="number" min="0" step="0.01" value={form.valor_unitario} onChange={event => setForm({ ...form, valor_unitario: event.target.value })} /></label><label>Data prevista<input type="date" value={form.data_prevista} onChange={event => setForm({ ...form, data_prevista: event.target.value })} /></label><label>Condição de pagamento<input value={form.condicao_pagamento} onChange={event => setForm({ ...form, condicao_pagamento: event.target.value })} placeholder="Ex.: 30/60 dias" /></label><label>Centro de custo<input value={form.centro_custo} onChange={event => setForm({ ...form, centro_custo: event.target.value })} placeholder="Ex.: Produção" /></label><label>Local de entrega<input value={form.local_entrega} onChange={event => setForm({ ...form, local_entrega: event.target.value })} placeholder="Ex.: Almoxarifado central" /></label><label>Referência da cotação<input value={form.referencia_cotacao} onChange={event => setForm({ ...form, referencia_cotacao: event.target.value })} placeholder="RFQ ou proposta" /></label><label className="wide">Especificação técnica<textarea value={form.especificacao_tecnica} onChange={event => setForm({ ...form, especificacao_tecnica: event.target.value })} placeholder="Material, norma, dimensões, tolerâncias e certificados" /></label><label className="wide">Observações<textarea value={form.observacoes} onChange={event => setForm({ ...form, observacoes: event.target.value })} /></label><div className="buy-form-total"><span>Total estimado do pedido</span><strong>{money(formTotal)}</strong></div><div className="buy-form-actions"><button type="button" className="buy-btn" onClick={() => setShowForm(false)}>Cancelar</button><button type="submit" className="buy-btn primary" disabled={busy}>{busy ? 'Salvando…' : 'Salvar e enviar para aprovação'}</button></div></form></div></div>}

      {selected && <div className="buy-modal-bg" onMouseDown={event => { if (event.target === event.currentTarget) setSelected(null) }}><article className={`buy-modal buy-detail${printTarget === 'detail' ? ' buy-print-target' : ''}`} role="dialog" aria-modal="true" aria-labelledby="buy-detail-title"><header className="buy-no-print"><div><span className="buy-eyebrow">DETALHES DO DOCUMENTO</span><h2 id="buy-detail-title">{orderNumber(selected.numero)}</h2></div><button type="button" className="buy-close" aria-label="Fechar detalhes" onClick={() => setSelected(null)}><X size={20} /></button></header><div className="buy-print-header"><strong>SYNQRA ERP & SGQ INDUSTRIAL</strong><span>PEDIDO DE COMPRA · {orderNumber(selected.numero)}</span></div><div className="buy-detail-title"><div><span>Fornecedor</span><h3>{supplierMap.get(selected.fornecedor_id ?? '')?.razao_social ?? 'Fornecedor não localizado'}</h3><p>{supplierMap.get(selected.fornecedor_id ?? '')?.documento ?? 'Documento não informado'}</p></div><StatusBadge status={selected.status} /></div><div className="buy-detail-grid"><Detail label="Data do pedido" value={formatDate(selected.data_pedido ?? selected.created_at)} /><Detail label="Entrega prevista" value={formatDate(selected.prazo_entrega)} /><Detail label="Comprador" value={selected.comprador_nome ?? '—'} /><Detail label="Condição de pagamento" value={selected.condicao_pagamento ?? '—'} /><Detail label="Centro de custo" value={selected.centro_custo ?? '—'} /><Detail label="Local de entrega" value={selected.local_entrega ?? '—'} /><Detail label="Cotação" value={selected.referencia_cotacao ?? '—'} /><Detail label="Validação fiscal" value={statusLabel(selected.fiscal_status ?? 'NAO_ANALISADO')} /></div><h4>Itens do pedido</h4><div className="buy-table-wrap"><table className="buy-table buy-detail-table"><thead><tr><th>Código</th><th>Descrição</th><th>Qtd.</th><th>Un.</th><th>Preço unit.</th><th>Total</th></tr></thead><tbody>{selected.itens.map((item, index) => <tr key={`${item.codigo_produto}-${index}`}><td>{item.codigo_produto}</td><td>{item.descricao_produto}</td><td>{Number(item.quantidade).toLocaleString('pt-BR')}</td><td>{item.unidade ?? 'UN'}</td><td>{money(Number(item.preco_unitario))}</td><td>{money(Number(item.total ?? item.quantidade * item.preco_unitario))}</td></tr>)}{!selected.itens.length && <tr><td colSpan={6}>Nenhum item localizado.</td></tr>}</tbody></table></div><div className="buy-detail-total"><span>Total do pedido</span><strong>{money(Number(selected.total || 0))}</strong></div>{(selected.especificacao_tecnica || selected.observacoes) && <div className="buy-detail-notes">{selected.especificacao_tecnica && <Detail label="Especificação técnica" value={selected.especificacao_tecnica} />}{selected.observacoes && <Detail label="Observações" value={selected.observacoes} />}</div>}<div className="buy-signatures"><span>Responsável pela compra</span><span>Aprovação / alçada</span><span>Fornecedor</span></div><footer className="buy-no-print"><button type="button" className="buy-btn" onClick={() => print('detail')}><Printer size={16} />Imprimir / PDF</button><span />{canDecide && <><button type="button" className="buy-btn danger" disabled={busy} onClick={() => void decideApproval(false)}><XCircle size={16} />Devolver</button><button type="button" className="buy-btn success" disabled={busy} onClick={() => void decideApproval(true)}><Check size={16} />Aprovar pedido</button></>}</footer></article></div>}
    </div>
  </VendasLayout>
}

function Dashboard({ purchases, open, late, received, requests, suppliers, pendingRequests, totalOpen, totalPurchased, supplierMap, onOrders, onDetails }: { purchases: Purchase[]; open: Purchase[]; late: Purchase[]; received: Purchase[]; requests: Request[]; suppliers: Supplier[]; pendingRequests: number; totalOpen: number; totalPurchased: number; supplierMap: Map<string, Supplier>; onOrders: () => void; onDetails: (purchase: Purchase) => void }) {
  const statusStats = Object.entries(open.reduce<Record<string, number>>((result, item) => { result[item.status] = (result[item.status] ?? 0) + 1; return result }, {}))
  const max = Math.max(1, ...statusStats.map(item => item[1]))
  return <>
    <section className="buy-kpis"><Kpi icon={<ShoppingCart />} label="Pedidos em aberto" value={String(open.length)} note="Compras em andamento" tone="blue" /><Kpi icon={<BarChart3 />} label="Valor em aberto" value={money(totalOpen)} note="Capital comprometido" tone="cyan" /><Kpi icon={<ClipboardList />} label="Solicitações pendentes" value={String(pendingRequests)} note="Aguardando tratamento" tone="purple" /><Kpi icon={<AlertTriangle />} label="Entregas em atraso" value={String(late.length)} note="Exigem ação imediata" tone="red" /><Kpi icon={<PackageCheck />} label="Pedidos recebidos" value={String(received.length)} note="Entradas concluídas" tone="green" /><Kpi icon={<Truck />} label="Fornecedores ativos" value={String(suppliers.length)} note={money(totalPurchased) + ' em compras'} tone="navy" /></section>
    {late.length > 0 && <button type="button" className="buy-alert" onClick={onOrders}><AlertTriangle size={19} /><span><strong>{late.length} pedido{late.length > 1 ? 's' : ''} com entrega vencida</strong><small>Revise os prazos e priorize o contato com os fornecedores.</small></span><ChevronRight size={18} /></button>}
    <div className="buy-dashboard-grid"><article className="buy-card"><header><div><span>ACOMPANHAMENTO</span><h2>Pedidos por status</h2></div><BarChart3 size={19} /></header><div className="buy-bars">{statusStats.map(([status, count]) => <div key={status}><p><span>{statusLabel(status)}</span><strong>{count}</strong></p><i><em style={{ width: `${count / max * 100}%` }} /></i></div>)}{!statusStats.length && <Empty text="Nenhum pedido em aberto." />}</div></article><article className="buy-card"><header><div><span>NECESSIDADES</span><h2>Solicitações recentes</h2></div><ClipboardList size={19} /></header><div className="buy-request-list">{requests.slice(0, 5).map(item => <div key={item.id}><b>{requestNumber(item.numero)}</b><span><strong>{item.descricao}</strong><small>{formatDate(item.created_at)} · {item.prioridade}</small></span><StatusBadge status={item.status} /></div>)}{!requests.length && <Empty text="Nenhuma solicitação registrada." />}</div></article></div>
    <article className="buy-card buy-recent"><header><div><span>ÚLTIMOS REGISTROS</span><h2>Pedidos recentes</h2></div><button type="button" className="buy-btn" onClick={onOrders}>Ver todos<ChevronRight size={15} /></button></header><div className="buy-table-wrap"><table className="buy-table"><thead><tr><th>Pedido</th><th>Fornecedor</th><th>Produtos</th><th>Entrega</th><th>Total</th><th>Status</th><th>Ações</th></tr></thead><tbody>{purchases.slice(0, 6).map(item => <tr key={item.id}><td><strong>{orderNumber(item.numero)}</strong></td><td>{supplierMap.get(item.fornecedor_id ?? '')?.razao_social ?? '—'}</td><td>{item.produto_nome}</td><td>{formatDate(item.prazo_entrega)}</td><td>{money(Number(item.total || 0))}</td><td><StatusBadge status={item.status} /></td><td><button type="button" className="buy-icon-btn" onClick={() => onDetails(item)}><Eye size={15} />Detalhes</button></td></tr>)}{!purchases.length && <tr><td colSpan={7}><Empty text="Nenhum pedido cadastrado." /></td></tr>}</tbody></table></div></article>
  </>
}

function Reports({ report, setReport, data, onPrint }: { report: ReportKey; setReport: (report: ReportKey) => void; data: { title: string; headers: string[]; rows: string[][] }; onPrint: () => void }) {
  const options: Array<[ReportKey, string, LucideIcon]> = [['abertos', 'Pedidos em aberto', Clock3], ['atrasados', 'Pedidos em atraso', AlertTriangle], ['todos', 'Todos os pedidos', FileText], ['fornecedores', 'Compras por fornecedor', Truck], ['solicitacoes', 'Solicitações', ClipboardList], ['recebimentos', 'Recebimentos', PackageCheck]]
  return <><div className="buy-report-options">{options.map(([id, label, Icon]) => <button type="button" key={id} className={report === id ? 'active' : ''} onClick={() => setReport(id)}><Icon size={18} /><span>{label}</span></button>)}</div><div className="buy-filter-row"><div><strong>{data.title}</strong><span>{data.rows.length} registros</span></div><button type="button" className="buy-btn" onClick={() => downloadCsv(`relatorio-${report}.csv`, data.headers, data.rows)}><Download size={15} />Exportar Excel / CSV</button><button type="button" className="buy-btn primary" onClick={onPrint}><Printer size={15} />Imprimir / PDF</button></div><DataTable label={data.title} headers={data.headers} rows={data.rows} /></>
}

function Toolbar({ query, setQuery, placeholder, onPrint, onExport }: { query: string; setQuery: (query: string) => void; placeholder: string; onPrint: () => void; onExport: () => void }) {
  return <div className="buy-toolbar"><label className="buy-search"><Search size={17} /><input aria-label={placeholder} value={query} onChange={event => setQuery(event.target.value)} placeholder={`Pesquisar: ${placeholder.toLowerCase()}…`} />{query && <button type="button" aria-label="Limpar pesquisa" onClick={() => setQuery('')}><X size={15} /></button>}</label><button type="button" className="buy-btn" onClick={onExport}><Download size={15} />Excel / CSV</button><button type="button" className="buy-btn" onClick={onPrint}><Printer size={15} />Imprimir / PDF</button></div>
}

function DataTable({ label, headers, rows }: { label: string; headers: string[]; rows: ReactNode[][] }) {
  const [page, setPage] = useState(1)
  const pageSize = 25
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize))
  useEffect(() => { if (page > pageCount) setPage(pageCount) }, [page, pageCount])
  const visible = rows.slice((page - 1) * pageSize, page * pageSize)
  return <article className="buy-card buy-data-card"><div className="buy-table-wrap"><table className="buy-table"><thead><tr>{headers.map(header => <th key={header}>{header}</th>)}</tr></thead><tbody>{visible.map((row, rowIndex) => <tr key={(page - 1) * pageSize + rowIndex}>{row.map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}</tr>)}{!rows.length && <tr><td colSpan={headers.length}><Empty text="Nenhum registro encontrado para os filtros selecionados." /></td></tr>}</tbody></table></div>{rows.length > pageSize && <nav className="buy-pagination" aria-label={`Paginação de ${label}`}><span>Exibindo {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, rows.length)} de {rows.length}</span><div><button type="button" className="buy-btn" disabled={page === 1} onClick={() => setPage(value => Math.max(1, value - 1))}><ChevronLeft size={14} />Anterior</button><span>Página {page} de {pageCount}</span><button type="button" className="buy-btn" disabled={page === pageCount} onClick={() => setPage(value => Math.min(pageCount, value + 1))}>Próxima<ChevronRight size={14} /></button></div></nav>}</article>
}

function Kpi({ icon, label, value, note, tone }: { icon: ReactNode; label: string; value: string; note: string; tone: string }) {
  return <article className={`buy-kpi ${tone}`}><div className="buy-kpi-icon">{icon}</div><div><span>{label}</span><strong title={value}>{value}</strong><small>{note}</small></div></article>
}
function StatusBadge({ status }: { status: string }) { return <span className={`buy-status ${statusTone(status)}`}>{statusLabel(status)}</span> }
function Detail({ label, value }: { label: string; value: string }) { return <div className="buy-detail-field"><span>{label}</span><strong>{value}</strong></div> }
function Empty({ text }: { text: string }) { return <div className="buy-empty"><FileText size={23} /><span>{text}</span></div> }

const CSS = `
.buy-shell{--navy:#0B2545;--blue:#1D5FD1;--cyan:#22B8CF;--bg:#F5F7FB;--border:#E4E9F2;--muted:#607089;min-height:100%;color:var(--navy);font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;font-size:13px}
.buy-shell *{box-sizing:border-box}.buy-shell button,.buy-shell input,.buy-shell select,.buy-shell textarea{font:inherit}.buy-shell button:focus-visible,.buy-shell input:focus-visible,.buy-shell select:focus-visible,.buy-shell textarea:focus-visible{outline:3px solid rgba(29,95,209,.2);outline-offset:1px}
.buy-nav{display:flex;align-items:center;gap:22px;padding:10px 14px;margin-bottom:20px;background:#fff;border:1px solid var(--border);border-radius:14px;box-shadow:0 4px 16px rgba(11,37,69,.05)}
.buy-brand{display:flex;align-items:center;gap:10px;padding-right:20px;border-right:1px solid var(--border);flex:0 0 auto}.buy-brand-icon{width:38px;height:38px;display:grid;place-items:center;border-radius:11px;background:linear-gradient(135deg,var(--blue),var(--cyan));color:#fff;box-shadow:0 5px 12px rgba(29,95,209,.2)}.buy-brand strong{display:block;font-size:15px;letter-spacing:.05em}.buy-brand small{display:block;margin-top:1px;color:var(--muted);font-size:8px;font-weight:800;letter-spacing:.11em}
.buy-nav-items{display:flex;align-items:center;gap:4px;overflow-x:auto}.buy-nav-items button{position:relative;display:flex;align-items:center;gap:7px;min-height:40px;padding:0 11px;border:0;border-radius:9px;background:transparent;color:#53657D;font-size:12px;font-weight:650;white-space:nowrap;cursor:pointer}.buy-nav-items button:hover{background:#F1F5FD;color:var(--blue)}.buy-nav-items button.active{background:#EAF1FF;color:var(--blue);box-shadow:inset 0 0 0 1px rgba(29,95,209,.1)}.buy-nav-items button b{min-width:18px;height:18px;padding:0 4px;display:grid;place-items:center;border-radius:20px;background:#FFF1D6;color:#A15C00;font-size:10px}.buy-nav-items button b.danger{background:#FEE2E2;color:#B91C1C}
.buy-main{min-width:0}.buy-header{display:flex;align-items:center;justify-content:space-between;gap:20px;margin-bottom:16px}.buy-eyebrow{display:block;color:var(--blue);font-size:10px;font-weight:800;letter-spacing:.12em}.buy-header h1{margin:4px 0 3px;font-size:27px;line-height:1.2;letter-spacing:-.025em}.buy-header p{margin:0;color:var(--muted);font-size:12px}.buy-header-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:flex-end}.buy-user{display:flex;align-items:center;gap:7px;margin-right:4px;color:var(--muted);font-size:12px;white-space:nowrap}.buy-user i{width:8px;height:8px;border-radius:50%;background:#10B981;box-shadow:0 0 0 3px #D1FAE5}
.buy-btn{min-height:36px;padding:0 12px;display:inline-flex;align-items:center;justify-content:center;gap:7px;border:1px solid #D7DFEB;border-radius:9px;background:#fff;color:#334863;font-size:12px;font-weight:700;cursor:pointer;transition:all .15s}.buy-btn:hover{border-color:#AEBFD6;background:#F8FAFD;transform:translateY(-1px)}.buy-btn:disabled{opacity:.55;cursor:not-allowed;transform:none}.buy-btn.primary{border-color:transparent;background:linear-gradient(135deg,var(--blue),#287CD7);color:#fff;box-shadow:0 5px 12px rgba(29,95,209,.2)}.buy-btn.primary:hover{background:linear-gradient(135deg,#184FB0,#1D6FC3)}.buy-btn.success{border-color:#10B981;background:#059669;color:#fff}.buy-btn.danger{border-color:#FECACA;background:#FFF7F7;color:#B42332}.buy-spin{animation:buyspin .8s linear infinite}@keyframes buyspin{to{transform:rotate(360deg)}}
.buy-flow{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));margin-bottom:18px;padding:8px;background:#fff;border:1px solid var(--border);border-radius:14px;box-shadow:0 3px 12px rgba(11,37,69,.04)}.buy-flow button{display:flex;align-items:center;gap:9px;min-width:0;padding:8px 10px;border:0;border-right:1px solid #EDF1F6;background:transparent;text-align:left;color:var(--navy);cursor:pointer}.buy-flow button:last-child{border-right:0}.buy-flow button:hover{background:#F6F9FE;border-radius:9px}.buy-flow button>b{width:27px;height:27px;display:grid;place-items:center;flex:0 0 auto;border-radius:8px;background:#EDF3FF;color:var(--blue);font-size:10px}.buy-flow button>span{min-width:0}.buy-flow strong,.buy-flow small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.buy-flow strong{font-size:11px}.buy-flow small{margin-top:2px;color:var(--muted);font-size:9px}.buy-flow button>svg{margin-left:auto;color:#B0BDCD;flex:0 0 auto}
.buy-notice{display:flex;align-items:center;gap:9px;margin-bottom:14px;padding:11px 13px;border-radius:10px;font-size:12px}.buy-notice.success{border:1px solid #A7F3D0;background:#ECFDF5;color:#166534}.buy-notice.error{border:1px solid #FECACA;background:#FEF2F2;color:#991B1B}.buy-notice button{margin-left:auto;display:grid;place-items:center;border:0;background:transparent;color:inherit;cursor:pointer}
.buy-content{min-width:0}.buy-print-header{display:none}.buy-kpis{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:11px;margin-bottom:14px}.buy-kpi{--tone:var(--blue);display:flex;align-items:center;gap:11px;min-width:0;padding:15px 13px;background:#fff;border:1px solid var(--border);border-radius:13px;box-shadow:0 3px 12px rgba(11,37,69,.045)}.buy-kpi.cyan{--tone:#0891B2}.buy-kpi.purple{--tone:#7C3AED}.buy-kpi.red{--tone:#DC2626}.buy-kpi.green{--tone:#059669}.buy-kpi.navy{--tone:var(--navy)}.buy-kpi-icon{width:38px;height:38px;display:grid;place-items:center;flex:0 0 auto;border-radius:11px;background:color-mix(in srgb,var(--tone) 10%,#fff);color:var(--tone)}.buy-kpi-icon svg{width:19px}.buy-kpi>div:last-child{min-width:0}.buy-kpi span,.buy-kpi small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.buy-kpi span{color:var(--muted);font-size:10px;font-weight:650}.buy-kpi strong{display:block;margin:3px 0 2px;font-size:20px;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:-.025em}.buy-kpi small{color:#8290A3;font-size:9px}
.buy-alert{width:100%;display:flex;align-items:center;gap:11px;margin-bottom:14px;padding:12px 15px;border:1px solid #FECACA;border-radius:11px;background:#FFF7F7;color:#B42332;text-align:left;cursor:pointer}.buy-alert span{flex:1}.buy-alert strong,.buy-alert small{display:block}.buy-alert strong{font-size:12px}.buy-alert small{margin-top:2px;color:#A45151;font-size:10px}
.buy-dashboard-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:14px}.buy-card{background:#fff;border:1px solid var(--border);border-radius:14px;box-shadow:0 4px 15px rgba(11,37,69,.045);overflow:hidden}.buy-card>header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:15px 17px;border-bottom:1px solid #EBEFF5}.buy-card>header span{color:var(--blue);font-size:9px;font-weight:800;letter-spacing:.1em}.buy-card>header h2{margin:3px 0 0;font-size:15px}.buy-card>header>svg{color:var(--blue)}
.buy-bars{padding:14px 17px}.buy-bars>div{margin-bottom:14px}.buy-bars>div:last-child{margin-bottom:0}.buy-bars p{display:flex;justify-content:space-between;margin:0 0 6px;font-size:11px}.buy-bars p span{color:var(--muted)}.buy-bars i{display:block;height:7px;border-radius:8px;background:#EDF1F6;overflow:hidden}.buy-bars em{display:block;height:100%;border-radius:8px;background:linear-gradient(90deg,var(--blue),var(--cyan))}.buy-request-list{padding:5px 16px}.buy-request-list>div{display:grid;grid-template-columns:66px 1fr auto;align-items:center;gap:10px;padding:11px 0;border-bottom:1px solid #EDF1F6}.buy-request-list>div:last-child{border-bottom:0}.buy-request-list>b{color:var(--blue);font-size:11px}.buy-request-list strong,.buy-request-list small{display:block}.buy-request-list strong{font-size:11px}.buy-request-list small{margin-top:3px;color:var(--muted);font-size:9px}
.buy-toolbar{display:flex;align-items:center;gap:8px;margin-bottom:10px}.buy-search{display:flex;align-items:center;gap:8px;flex:1;max-width:600px;min-height:38px;padding:0 11px;background:#fff;border:1px solid #D7DFEB;border-radius:10px;color:#7B8BA0}.buy-search:focus-within{border-color:var(--blue);box-shadow:0 0 0 3px rgba(29,95,209,.1)}.buy-search input{width:100%;border:0;outline:0;background:transparent;color:var(--navy);font-size:12px}.buy-search button{display:grid;place-items:center;border:0;background:transparent;color:var(--muted);cursor:pointer}.buy-filter-row{display:flex;align-items:center;justify-content:flex-end;gap:9px;margin-bottom:10px;color:var(--muted);font-size:11px}.buy-filter-row>div{margin-right:auto}.buy-filter-row>div>strong,.buy-filter-row>div>span{display:block}.buy-filter-row>div>strong{color:var(--navy);font-size:16px}.buy-filter-row select{min-height:36px;padding:0 30px 0 10px;border:1px solid #D7DFEB;border-radius:9px;background:#fff;color:#334863;font-size:11px}.buy-filter-row>span{margin-right:auto}
.buy-table-wrap{width:100%;overflow-x:auto}.buy-table{width:100%;border-collapse:collapse;font-size:11px}.buy-table th{padding:11px 13px;background:#F8FAFD;border-bottom:1px solid var(--border);color:#6B7C92;text-align:left;font-size:9px;font-weight:800;letter-spacing:.055em;text-transform:uppercase;white-space:nowrap}.buy-table td{max-width:290px;padding:12px 13px;border-bottom:1px solid #EDF1F6;color:#334863;vertical-align:middle}.buy-table tbody tr:last-child td{border-bottom:0}.buy-table tbody tr:hover{background:#FAFCFF}.buy-table td:first-child{color:var(--navy);font-weight:700;white-space:nowrap}.buy-table td:nth-last-child(2){white-space:nowrap}.buy-icon-btn{display:inline-flex;align-items:center;gap:5px;padding:5px 7px;border:0;border-radius:7px;background:#EDF3FF;color:var(--blue);font-size:10px;font-weight:750;white-space:nowrap;cursor:pointer}.buy-icon-btn:hover{background:#DDEBFF}
.buy-status{display:inline-flex;align-items:center;padding:4px 7px;border-radius:20px;font-size:9px;font-weight:800;white-space:nowrap}.buy-status.info{background:#EAF1FF;color:#1D4FB4}.buy-status.success{background:#DDF8EC;color:#087551}.buy-status.warning{background:#FFF3D8;color:#956000}.buy-status.danger{background:#FDE4E4;color:#B42332}.buy-late{display:inline-flex;align-items:center;gap:4px;color:#C02C3B;font-weight:750;white-space:nowrap}.buy-priority{font-weight:700}.buy-priority.high{color:#C02C3B}.buy-certified{display:inline-flex;align-items:center;gap:5px;color:#087551;font-weight:700;white-space:nowrap}.buy-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;min-height:110px;padding:20px;color:#8190A4;text-align:center;font-size:11px}.buy-pagination{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 13px;border-top:1px solid var(--border);color:var(--muted);font-size:11px}.buy-pagination>div{display:flex;align-items:center;gap:9px}
.buy-report-options{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:9px;margin-bottom:16px}.buy-report-options button{display:flex;flex-direction:column;align-items:flex-start;gap:9px;padding:14px;border:1px solid var(--border);border-radius:11px;background:#fff;color:var(--muted);font-size:11px;font-weight:700;text-align:left;cursor:pointer}.buy-report-options button svg{color:var(--blue)}.buy-report-options button:hover,.buy-report-options button.active{border-color:#A9C4F4;background:#EFF5FF;color:var(--blue);box-shadow:0 3px 10px rgba(29,95,209,.07)}
.buy-modal-bg{position:fixed;inset:0;z-index:10000;display:grid;place-items:center;padding:24px;background:rgba(7,24,45,.62);backdrop-filter:blur(3px)}.buy-modal{width:min(900px,100%);max-height:90vh;overflow:auto;padding:22px;background:#fff;border:1px solid rgba(255,255,255,.4);border-radius:17px;box-shadow:0 28px 80px rgba(0,0,0,.28)}.buy-modal>header{display:flex;align-items:flex-start;justify-content:space-between;gap:15px;margin-bottom:18px}.buy-modal h2{margin:4px 0 0;font-size:22px}.buy-modal header p{margin:5px 0 0;color:var(--muted);font-size:11px}.buy-close{width:35px;height:35px;display:grid;place-items:center;flex:0 0 auto;border:0;border-radius:9px;background:#F1F4F8;color:#53657D;cursor:pointer}.buy-close:hover{background:#E5EAF1}
.buy-form{display:grid;grid-template-columns:1fr 1fr;gap:13px}.buy-form label{display:flex;flex-direction:column;gap:6px;color:#42546B;font-size:10px;font-weight:750}.buy-form input,.buy-form select,.buy-form textarea{width:100%;min-height:39px;padding:8px 10px;border:1px solid #D5DEEA;border-radius:9px;background:#fff;color:var(--navy);font-size:12px;font-weight:450}.buy-form textarea{min-height:68px;resize:vertical}.buy-form .wide{grid-column:1/-1}.buy-form-total{grid-column:1/-1;display:flex;align-items:center;justify-content:flex-end;gap:20px;padding:13px 15px;border-radius:10px;background:#F3F7FE;color:var(--muted)}.buy-form-total strong{color:var(--navy);font-size:22px}.buy-form-actions{grid-column:1/-1;display:flex;justify-content:flex-end;gap:9px;padding-top:4px}
.buy-detail-title{display:flex;align-items:flex-start;justify-content:space-between;gap:15px;padding:15px;border-radius:11px;background:#F5F8FE}.buy-detail-title span,.buy-detail-field span{display:block;color:var(--muted);font-size:9px;font-weight:750;letter-spacing:.04em;text-transform:uppercase}.buy-detail-title h3{margin:4px 0;font-size:16px}.buy-detail-title p{margin:0;color:var(--muted);font-size:11px}.buy-detail-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:15px;margin:20px 0}.buy-detail-field strong{display:block;margin-top:5px;color:#334863;font-size:11px;font-weight:650;white-space:pre-wrap}.buy-detail h4{margin:18px 0 9px;font-size:13px}.buy-detail-table{border:1px solid var(--border)}.buy-detail-total{display:flex;align-items:center;justify-content:flex-end;gap:22px;padding:15px 0}.buy-detail-total span{color:var(--muted);font-size:11px}.buy-detail-total strong{font-size:23px}.buy-detail-notes{display:grid;grid-template-columns:1fr 1fr;gap:20px;padding:15px;border-radius:10px;background:#F8FAFD}.buy-signatures{display:grid;grid-template-columns:repeat(3,1fr);gap:35px;margin:45px 0 10px}.buy-signatures span{padding-top:8px;border-top:1px solid #7E8B9C;color:var(--muted);font-size:9px;text-align:center}.buy-detail>footer{display:flex;align-items:center;gap:8px;margin-top:18px;padding-top:16px;border-top:1px solid var(--border)}.buy-detail>footer>span{flex:1}
@media(max-width:1250px){.buy-kpis{grid-template-columns:repeat(3,1fr)}.buy-brand{display:none}.buy-flow small{display:none}.buy-report-options{grid-template-columns:repeat(3,1fr)}}
@media(max-width:900px){.buy-header{align-items:flex-start;flex-direction:column}.buy-header-actions{justify-content:flex-start}.buy-flow{grid-template-columns:repeat(3,1fr)}.buy-flow button:nth-child(3){border-right:0}.buy-dashboard-grid{grid-template-columns:1fr}.buy-detail-grid{grid-template-columns:1fr 1fr}.buy-table{min-width:850px}}
@media(max-width:620px){.buy-nav{padding:8px;margin-bottom:14px}.buy-header h1{font-size:23px}.buy-user{width:100%}.buy-flow{grid-template-columns:1fr 1fr}.buy-flow button{border-right:0}.buy-kpis{grid-template-columns:1fr 1fr}.buy-kpi{padding:12px 10px}.buy-kpi strong{font-size:17px}.buy-toolbar{align-items:stretch;flex-wrap:wrap}.buy-search{flex-basis:100%;max-width:none}.buy-filter-row{flex-wrap:wrap;justify-content:flex-start}.buy-filter-row>span{width:100%}.buy-report-options{grid-template-columns:1fr 1fr}.buy-form{grid-template-columns:1fr}.buy-form .wide{grid-column:auto}.buy-form-total,.buy-form-actions{grid-column:auto}.buy-modal-bg{padding:10px}.buy-modal{padding:16px}.buy-detail-grid{grid-template-columns:1fr 1fr}.buy-detail-notes{grid-template-columns:1fr}.buy-signatures{gap:12px}.buy-detail>footer{flex-wrap:wrap}.buy-detail>footer>span{display:none}.buy-pagination{align-items:flex-start;flex-direction:column}}
@media print{@page{size:A4 landscape;margin:12mm}body{background:#fff!important}body *{visibility:hidden!important}.buy-print-target,.buy-print-target *{visibility:visible!important}.buy-print-target{position:absolute!important;inset:0 auto auto 0!important;width:100%!important;max-height:none!important;overflow:visible!important;padding:0!important;border:0!important;border-radius:0!important;box-shadow:none!important;background:#fff!important}.buy-print-target .buy-print-header{display:flex!important;align-items:flex-end;justify-content:space-between;margin-bottom:16px;padding-bottom:10px;border-bottom:2px solid #1D5FD1}.buy-print-header strong{font-size:15px}.buy-print-header span{font-size:10px}.buy-print-target .buy-no-print,.buy-print-target .buy-toolbar,.buy-print-target .buy-filter-row,.buy-print-target .buy-report-options,.buy-print-target .buy-pagination,.buy-print-target .buy-icon-btn{display:none!important}.buy-print-target .buy-card,.buy-print-target .buy-kpi{box-shadow:none!important;break-inside:avoid}.buy-print-target .buy-table-wrap{overflow:visible!important}.buy-print-target .buy-table{min-width:0!important;font-size:9px}.buy-print-target .buy-table th,.buy-print-target .buy-table td{padding:7px!important;color:#111!important}.buy-print-target .buy-table th:last-child,.buy-print-target .buy-table td:last-child{display:none}.buy-print-target.buy-detail .buy-detail-table th:last-child,.buy-print-target.buy-detail .buy-detail-table td:last-child{display:table-cell!important}.buy-print-target .buy-detail-grid{grid-template-columns:repeat(4,1fr)!important}.buy-print-target .buy-kpis{grid-template-columns:repeat(3,1fr)!important}.buy-print-target .buy-signatures{display:grid!important}}
`