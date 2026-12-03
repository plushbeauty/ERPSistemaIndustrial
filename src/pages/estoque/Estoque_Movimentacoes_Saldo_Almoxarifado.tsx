/*
@AUTOR: FernandoSch
@REVISAO: REV-ESTOQUE-CONTROLE-20261203-01
@DATA_REVISAO_APROVACAO: 2026-12-03
@ALTERACOES: Controle de estoque industrial com filtros, indicadores, scanner e movimentações reais; tipagem corrigida sem alterar o contrato do razão.
@STATUS_APROVACAO: REVISÃO TÉCNICA ADITIVA AUTORIZADA EM 2026-12-03
*/
import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRightLeft,
  Boxes,
  CheckCircle2,
  ClipboardCheck,
  FileUp,
  HelpCircle,
  PackageMinus,
  PackagePlus,
  RefreshCw,
  ScanLine,
  Search,
  Warehouse as WarehouseIcon,
  X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { supabase } from '../../lib/supabaseClient'
import { fetchAllPages } from '../../lib/supabasePagination'
import {
  filterStockMovements,
  filterStockProductOptions,
  filterStockProducts,
  resolveStockStatus,
  summarizeInventoryQuantities,
  summarizeStock,
  type StockMovement,
  type StockProduct,
} from '../../lib/stockControl'
import VendasLayout from '../VendasLayout'
import '../styles/synqra-industrial-cockpit-oklch.css'

type Tab = 'saldo' | 'consulta' | 'entrada' | 'saida' | 'transferencia' | 'almox' | 'producao' | 'historico' | 'inventario'
type Product = StockProduct & { estoque_maximo: number | null; localizacao_padrao_id: string | null }
type Location = { id: string; codigo: string; nome: string; almoxarifado_id: string; tipo: string; ativo: boolean }
type StockWarehouse = { id: string; codigo: string; nome: string; tipo: string; ativo: boolean }
type Movement = StockMovement & { ordem_producao_id: string | null }
type OP = { id: string; numero_op: string; produto_id: string | null; quantidade: number; status: string }
type InventoryItem = {
  id: string
  produto_id: string
  quantidade_sistema_congelada: number
  quantidade_venda_concorrente: number
  quantidade_contada: number | null
  divergencia: number | null
  ajustado: boolean
}

const tabIds: Tab[] = ['saldo', 'consulta', 'entrada', 'saida', 'transferencia', 'almox', 'producao', 'historico', 'inventario']
const isTab = (value: string | null): value is Tab => value !== null && tabIds.includes(value as Tab)
const tabs: { id: Tab; label: string; Icon: LucideIcon }[] = [
  { id: 'saldo', label: 'Saldo / Endereços', Icon: Boxes },
  { id: 'consulta', label: 'Consulta / Scanner', Icon: ScanLine },
  { id: 'inventario', label: 'Inventário cíclico', Icon: ClipboardCheck },
  { id: 'entrada', label: 'Entrada', Icon: PackagePlus },
  { id: 'saida', label: 'Saída', Icon: PackageMinus },
  { id: 'transferencia', label: 'Transferência', Icon: ArrowRightLeft },
  { id: 'almox', label: 'Almoxarifado', Icon: WarehouseIcon },
  { id: 'producao', label: 'Conferir produção', Icon: ClipboardCheck },
  { id: 'historico', label: 'Histórico', Icon: RefreshCw },
]
const PAGE_SIZE = 25
const numberBR = (value: number, digits = 2) => Number(value || 0).toLocaleString('pt-BR', { maximumFractionDigits: digits })

function badgeClass(code: string) {
  if (code === 'SEM_ESTOQUE') return 'ic-badge ic-badge--danger'
  if (code === 'REPOR') return 'ic-badge ic-badge--warning'
  return 'ic-badge ic-badge--ok'
}

export default function EstoqueAlmoxarifadoCompact() {
  const [searchParams, setSearchParams] = useSearchParams()
  const requestedTab = searchParams.get('aba')
  const [tab, setTab] = useState<Tab>(() => isTab(requestedTab) ? requestedTab : 'saldo')
  const [companyId, setCompanyId] = useState('')
  const [inventoryId, setInventoryId] = useState('')
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([])
  const [inventoryPage, setInventoryPage] = useState(0)
  const [countDraft, setCountDraft] = useState<Record<string, string>>({})
  const [products, setProducts] = useState<Product[]>([])
  const [category, setCategory] = useState('todos')
  const [locationFilter, setLocationFilter] = useState('todos')
  const [productSearch, setProductSearch] = useState('')
  const [documento, setDocumento] = useState('')
  const [origem, setOrigem] = useState('Manual')
  const [observacao, setObservacao] = useState('')
  const [locations, setLocations] = useState<Location[]>([])
  const [warehouses, setWarehouses] = useState<StockWarehouse[]>([])
  const [movements, setMovements] = useState<Movement[]>([])
  const [ops, setOps] = useState<OP[]>([])
  const [query, setQuery] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [productId, setProductId] = useState('')
  const [locationId, setLocationId] = useState('')
  const [quantity, setQuantity] = useState('')
  const [targetLocation, setTargetLocation] = useState('')
  const [found, setFound] = useState('')
  const [bad, setBad] = useState('')
  const [defectText, setDefectText] = useState('')
  const [selectedOp, setSelectedOp] = useState('')
  const [busy, setBusy] = useState(false)
  const [canMove, setCanMove] = useState(false)
  const [canManageInventory, setCanManageInventory] = useState(false)
  const [canReadProduction, setCanReadProduction] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [showHelp, setShowHelp] = useState(false)
  const [stockPage, setStockPage] = useState(0)
  const [historyPage, setHistoryPage] = useState(0)

  useEffect(() => {
    setTab(isTab(requestedTab) ? requestedTab : 'saldo')
  }, [requestedTab])

  const selectTab = (next: Tab) => {
    setTab(next)
    const params = new URLSearchParams(searchParams)
    params.set('aba', next)
    setSearchParams(params)
  }

  async function load() {
    setBusy(true)
    setError('')
    try {
      const [company, inventoryRead, inventoryCreate, inventoryUpdate, movePermission, managePermission, productionRead, productionCreate, productionUpdate, productsRead, purchasesRead, salesRead] = await Promise.all([
        supabase.rpc('erp_current_empresa_id'),
        supabase.rpc('erp_has_permission', { p_code: 'inventory.read' }),
        supabase.rpc('erp_has_permission', { p_code: 'inventory.create' }),
        supabase.rpc('erp_has_permission', { p_code: 'inventory.update' }),
        supabase.rpc('erp_has_permission', { p_modulo: 'estoque', p_acao: 'movimentar' }),
        supabase.rpc('erp_has_permission', { p_modulo: 'estoque', p_acao: 'editar' }),
        supabase.rpc('erp_has_permission', { p_code: 'production.read' }),
        supabase.rpc('erp_has_permission', { p_code: 'production.create' }),
        supabase.rpc('erp_has_permission', { p_code: 'production.update' }),
        supabase.rpc('erp_has_permission', { p_code: 'products.read' }),
        supabase.rpc('erp_has_permission', { p_code: 'purchases.read' }),
        supabase.rpc('erp_has_permission', { p_code: 'sales.read' }),
      ])
      for (const result of [company, inventoryRead, inventoryCreate, inventoryUpdate, movePermission, managePermission, productionRead, productionCreate, productionUpdate, productsRead, purchasesRead, salesRead]) if (result.error) throw result.error
      if (!company.data) throw new Error('Empresa da sessão não identificada.')
      if (inventoryRead.data !== true && inventoryCreate.data !== true && inventoryUpdate.data !== true) throw new Error('Perfil sem permissão para consultar o estoque (inventory.read).')
      const canReadOPs = productionRead.data === true || productionCreate.data === true || productionUpdate.data === true
      const canReadProducts = inventoryRead.data === true || productsRead.data === true || purchasesRead.data === true || salesRead.data === true || canReadOPs
      if (!canReadProducts) throw new Error('Perfil sem permissão para consultar o catálogo de produtos.')
      setCanMove(movePermission.data === true)
      setCanManageInventory(managePermission.data === true)
      setCanReadProduction(canReadOPs)
      const id = String(company.data)
      const [productRows, locationRows, warehouseRows, movementRows, opRows] = await Promise.all([
        fetchAllPages<Product>((rangeFrom, rangeTo) => supabase
          .from('erp_produtos')
          .select('id,codigo,nome,estoque_atual,estoque_maximo,ponto_reposicao,categoria,unidade,localizacao_padrao_id', { count: 'exact' })
          .eq('empresa_id', id)
          .eq('ativo', true)
          .order('codigo')
          .range(rangeFrom, rangeTo)),
        fetchAllPages<Location>((rangeFrom, rangeTo) => supabase
          .from('erp_estoque_localizacoes')
          .select('id,codigo,nome,almoxarifado_id,tipo,ativo', { count: 'exact' })
          .eq('empresa_id', id)
          .eq('ativo', true)
          .order('codigo')
          .range(rangeFrom, rangeTo)),
        fetchAllPages<StockWarehouse>((rangeFrom, rangeTo) => supabase
          .from('erp_almoxarifados')
          .select('id,codigo,nome,tipo,ativo', { count: 'exact' })
          .eq('empresa_id', id)
          .eq('ativo', true)
          .order('codigo')
          .range(rangeFrom, rangeTo)),
        fetchAllPages<Movement>((rangeFrom, rangeTo) => supabase
          .from('erp_estoque_movimentos')
          .select('id,produto_id,tipo,quantidade,origem,documento,ordem_producao_id,observacao,created_at', { count: 'exact' })
          .eq('empresa_id', id)
          .order('created_at', { ascending: false })
          .range(rangeFrom, rangeTo)),
        canReadOPs ? fetchAllPages<OP>((rangeFrom, rangeTo) => supabase
          .from('erp_ordens_producao')
          .select('id,numero_op,produto_id,quantidade,status', { count: 'exact' })
          .eq('empresa_id', id)
          .order('created_at', { ascending: false })
          .range(rangeFrom, rangeTo)) : Promise.resolve([] as OP[]),
      ])
      setCompanyId(id)
      setProducts(productRows)
      setLocations(locationRows)
      setWarehouses(warehouseRows)
      setMovements(movementRows)
      setOps(opRows)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Falha ao carregar estoque.')
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => { void load() }, [])

  async function loadInventory() {
    try {
      if (!companyId) throw new Error('Empresa da sessão não identificada.')
      const { data, error: inventoryError } = await supabase
        .from('erp_estoque_inventarios')
        .select('id,status,iniciado_em')
        .eq('empresa_id', companyId)
        .eq('status', 'aberto')
        .maybeSingle()
      if (inventoryError) throw inventoryError
      if (!data) {
        setInventoryId('')
        setInventoryItems([])
        return
      }
      setInventoryId(data.id)
      const items = await fetchAllPages<InventoryItem>((rangeFrom, rangeTo) => supabase
        .from('erp_estoque_inventario_itens')
        .select('id,produto_id,quantidade_sistema_congelada,quantidade_venda_concorrente,quantidade_contada,divergencia,ajustado', { count: 'exact' })
        .eq('empresa_id', companyId)
        .eq('inventario_id', data.id)
        .order('produto_id')
        .range(rangeFrom, rangeTo))
      setInventoryItems(items)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Falha ao carregar inventário.')
    }
  }

  async function startInventory() {
    if (!canManageInventory) { setError('Permissão Estoque · Editar necessária para iniciar inventário.'); return }
    setBusy(true)
    setError('')
    try {
      const { data, error: rpcError } = await supabase.rpc('erp_estoque_inventario_iniciar', {
        p_observacao: 'Inventário cíclico iniciado pelo operador.',
      })
      if (rpcError) throw rpcError
      setInventoryId(String(data))
      setMessage('Inventário iniciado sem bloquear vendas, faturamento ou expedição.')
      await loadInventory()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível iniciar o inventário.')
    } finally {
      setBusy(false)
    }
  }

  async function countInventory(item: InventoryItem) {
    if (!canManageInventory) { setError('Permissão Estoque · Editar necessária para registrar contagens.'); return }
    if (!inventoryId) return
    const counted = Number(countDraft[item.id])
    if (!Number.isFinite(counted) || counted < 0) {
      setError('Informe uma quantidade contada válida.')
      return
    }
    setBusy(true)
    try {
      const { error: rpcError } = await supabase.rpc('erp_estoque_inventario_contar', {
        p_inventario_id: inventoryId,
        p_produto_id: item.produto_id,
        p_quantidade_contada: counted,
      })
      if (rpcError) throw rpcError
      setCountDraft(current => ({ ...current, [item.id]: '' }))
      await loadInventory()
      setMessage('Contagem registrada.')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Falha ao registrar contagem.')
    } finally {
      setBusy(false)
    }
  }

  async function adjustInventory(item: InventoryItem) {
    if (!canManageInventory) { setError('Permissão Estoque · Editar necessária para ajustar saldos.'); return }
    if (!inventoryId) return
    setBusy(true)
    try {
      const { error: rpcError } = await supabase.rpc('erp_estoque_inventario_ajustar', {
        p_inventario_id: inventoryId,
        p_produto_id: item.produto_id,
      })
      if (rpcError) throw rpcError
      await loadInventory()
      await load()
      setMessage('Ajuste de estoque aplicado.')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Falha no ajuste.')
    } finally {
      setBusy(false)
    }
  }

  async function closeInventory() {
    if (!canManageInventory) { setError('Permissão Estoque · Editar necessária para encerrar inventário.'); return }
    if (!inventoryId) return
    setBusy(true)
    try {
      const { error: rpcError } = await supabase.rpc('erp_estoque_inventario_encerrar', { p_inventario_id: inventoryId })
      if (rpcError) throw rpcError
      setInventoryId('')
      setInventoryItems([])
      setMessage('Inventário encerrado.')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível encerrar o inventário.')
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => { if (tab === 'inventario' && companyId) void loadInventory() }, [tab, companyId])

  const filteredProducts = useMemo(() => {
    const matches = filterStockProducts(products, { query, category })
    if (locationFilter === 'todos') return matches
    if (locationFilter === 'sem-endereco') return matches.filter(product => !product.localizacao_padrao_id)
    return matches.filter(product => product.localizacao_padrao_id === locationFilter)
  }, [products, query, category, locationFilter])

  const filteredMovements = useMemo(() => filterStockMovements(products, movements, { query, from, to }), [products, movements, query, from, to])
  const summary = useMemo(() => summarizeStock(products, movements, { from, to }), [products, movements, from, to])
  const inventorySummary = useMemo(() => summarizeInventoryQuantities(inventoryItems, products), [inventoryItems, products])
  const stockPageCount = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE))
  const historyPageCount = Math.max(1, Math.ceil(filteredMovements.length / PAGE_SIZE))
  const inventoryPageCount = Math.max(1, Math.ceil(inventoryItems.length / PAGE_SIZE))
  const visibleProducts = filteredProducts.slice(stockPage * PAGE_SIZE, (stockPage + 1) * PAGE_SIZE)
  const visibleMovements = filteredMovements.slice(historyPage * PAGE_SIZE, (historyPage + 1) * PAGE_SIZE)
  const visibleInventoryItems = inventoryItems.slice(inventoryPage * PAGE_SIZE, (inventoryPage + 1) * PAGE_SIZE)
  const locationById = useMemo(() => new Map(locations.map(location => [location.id, location])), [locations])

  useEffect(() => { setStockPage(0) }, [query, category, locationFilter])
  useEffect(() => { setHistoryPage(0) }, [query, from, to])
  useEffect(() => { setStockPage(current => Math.min(current, stockPageCount - 1)) }, [stockPageCount])
  useEffect(() => { setHistoryPage(current => Math.min(current, historyPageCount - 1)) }, [historyPageCount])
  useEffect(() => { setInventoryPage(current => Math.min(current, inventoryPageCount - 1)) }, [inventoryPageCount])

  async function movement(type: 'entrada' | 'saida') {
    if (type === 'entrada') { setError('Entrada manual bloqueada pela RPC do razão de estoque. Utilize Recebimento de Materiais para registrar entradas com documento fiscal.'); return }
    if (!canMove) { setError('Permissão Estoque · Movimentar necessária para registrar saídas.'); return }
    const qty = Number(quantity)
    if (!productId) { setError('Selecione um produto.'); return }
    if (!Number.isFinite(qty) || qty <= 0) { setError('Informe uma quantidade maior que zero.'); return }
    const product = products.find(item => item.id === productId)
    const balance = Number(product?.estoque_atual || 0)
    if (qty > balance) {
      setError(`Saída bloqueada: saldo disponível ${numberBR(balance)}. Não é permitido estoque negativo.`)
      return
    }
    if (!locationId) { setError('Informe o endereço de origem.'); return }
    setBusy(true)
    setError('')
    try {
      if (!companyId) throw new Error('Empresa da sessão não identificada.')
      const { error: rpcError } = await supabase.rpc('erp_estoque_registrar_movimento', {
        p_empresa_id: companyId,
        p_produto_id: productId,
        p_tipo: type,
        p_quantidade: qty,
        p_origem: origem || 'Manual',
        p_documento: documento || null,
        p_observacao: observacao || 'Saída manual',
        p_localizacao_origem_id: locationId,
        p_localizacao_destino_id: null,
      })
      if (rpcError) throw rpcError
      setMessage(`Saída registrada para ${product?.codigo || 'produto'}. O saldo foi atualizado pelo razão de movimentos.`)
      setQuantity('')
      setDocumento('')
      setObservacao('')
      setProductSearch('')
      setProductId('')
      setLocationId('')
      await load()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Falha no movimento.')
    } finally {
      setBusy(false)
    }
  }

  async function transfer() {
    if (!canMove) { setError('Permissão Estoque · Movimentar necessária para transferir materiais.'); return }
    const qty = Number(quantity)
    if (!productId || !locationId || !targetLocation || !Number.isFinite(qty) || qty <= 0) {
      setError('Informe produto, origem, destino e quantidade válida.')
      return
    }
    if (locationId === targetLocation) { setError('A origem e o destino devem ser diferentes.'); return }
    setBusy(true)
    setError('')
    try {
      if (!companyId) throw new Error('Empresa da sessão não identificada.')
      const { error: rpcError } = await supabase.rpc('erp_estoque_registrar_movimento', {
        p_empresa_id: companyId,
        p_produto_id: productId,
        p_tipo: 'transferencia',
        p_quantidade: qty,
        p_origem: 'almoxarifado',
        p_documento: null,
        p_observacao: 'Transferência de localização',
        p_localizacao_origem_id: locationId,
        p_localizacao_destino_id: targetLocation,
      })
      if (rpcError) throw rpcError
      setMessage('Transferência registrada entre localizações.')
      setQuantity('')
      await load()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Falha na transferência.')
    } finally {
      setBusy(false)
    }
  }

  async function confirmProduction() {
    if (!canManageInventory) { setError('Permissão Estoque · Editar necessária para conferir produção e lançar no estoque.'); return }
    if (!canReadProduction) { setError('Perfil sem permissão production.read para consultar ordens de produção.'); return }
    if (!selectedOp) { setError('Selecione a OP.'); return }
    const foundQuantity = Number(found)
    const badQuantity = Number(bad)
    if (!Number.isFinite(foundQuantity) || !Number.isFinite(badQuantity) || foundQuantity < 0 || badQuantity < 0 || badQuantity > foundQuantity) {
      setError('Quantidade encontrada/defeituosa inválida.')
      return
    }
    const lines = defectText.split('\n').map(line => line.trim()).filter(Boolean)
    let defects: { defeito: string; quantidade: number; observacao: string | null }[]
    try {
      defects = lines.map((line, index) => {
        const parts = line.split(':')
        const defeito = parts[0]?.trim() || ''
        const defectQuantity = Number(parts[1])
        const defectNote = parts.slice(2).join(':').trim() || null
        if (!defeito || !Number.isFinite(defectQuantity) || defectQuantity <= 0) {
          throw new Error(`Defeito inválido na linha ${index + 1}. Use: Defeito:quantidade:observação.`)
        }
        return { defeito, quantidade: defectQuantity, observacao: defectNote }
      })
    } catch (parseError) {
      setError(parseError instanceof Error ? parseError.message : 'Revise a lista de defeitos.')
      return
    }
    const totalDefects = defects.reduce((sum, item) => sum + item.quantidade, 0)
    if (badQuantity > 0 && defects.length === 0) { setError('Detalhe os defeitos para encaminhamento à Qualidade.'); return }
    if (Math.abs(totalDefects - badQuantity) > 0.000001) {
      setError(`A soma dos defeitos (${numberBR(totalDefects)}) precisa ser igual à quantidade defeituosa (${numberBR(badQuantity)}).`)
      return
    }
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const { data, error: rpcError } = await supabase.rpc('erp_registrar_conferencia_producao', {
        p_ordem_producao_id: selectedOp,
        p_quantidade_encontrada: foundQuantity,
        p_quantidade_defeituosa: badQuantity,
        p_defeitos: defects,
        p_localizacao_destino_id: locationId || null,
        p_acabamento: true,
        p_observacao: 'Conferência do Almoxarifado após acabamento',
      })
      if (rpcError) throw rpcError
      const result = data as { quantidade_boa?: number; saldo_producao?: number }
      setMessage(`Conferido: ${numberBR(Number(result.quantidade_boa || 0))} boas no estoque, ${numberBR(badQuantity)} no refugo. Saldo OP: ${numberBR(Number(result.saldo_producao || 0))}.`)
      setFound('')
      setBad('')
      setDefectText('')
      setSelectedOp('')
      setLocationId('')
      await load()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Falha na conferência.')
    } finally {
      setBusy(false)
    }
  }

  const clearFilters = () => {
    setQuery('')
    setCategory('todos')
    setLocationFilter('todos')
    setFrom('')
    setTo('')
  }

  return (
    <VendasLayout title="" onRefresh={() => void load()}>
      <div className="stock-control-oklch">
        <section className="ic-panel no-print" aria-label="Ações do Controle de Estoque">
          <div className="ic-panel-head">
            <p className="ic-panel-note">Saldo ERP, movimentações, endereços padrão e inventário em uma única operação.</p>
            <div className="ic-panel-actions">
              <button type="button" className="ic-btn" onClick={() => setShowHelp(current => !current)} aria-expanded={showHelp} aria-controls="stock-help">
                <HelpCircle size={14} /> Ajuda
              </button>
              <Link className="ic-btn" to="/pageprincipal/recebimento-nfe"><FileUp size={14} /> Importar nota fiscal</Link>
              <button type="button" className="ic-btn" onClick={() => void load()} disabled={busy}>
                <RefreshCw size={14} /> {busy ? 'Atualizando…' : 'Atualizar'}
              </button>
              <Link to="/pageprincipal/estoque/recebimento-lotes" className="ic-btn ic-btn--action"><PackagePlus size={14} /> Recebimento</Link>
            </div>
          </div>
        </section>

        <nav className="ic-tabs ic-tabs--spaced no-print" role="tablist" aria-label="Rotinas de estoque e almoxarifado">
          {tabs.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              id={`stock-tab-${id}`}
              aria-controls="stock-tab-panel"
              aria-selected={tab === id}
              className={`ic-btn ic-tab ${tab === id ? 'ic-btn--primary' : ''}`}
              onClick={() => selectTab(id)}
            >
              <Icon size={14} />{label}
            </button>
          ))}
        </nav>

        {error && <div className="ic-alert ic-alert--error" role="alert"><AlertTriangle size={15} />{error}</div>}
        {message && <div className="ic-alert ic-alert--success" role="status"><CheckCircle2 size={15} />{message}</div>}

        {showHelp && (
          <section className="ic-help no-print" id="stock-help" aria-label="Ajuda do Controle de Estoque">
            <strong>Como operar este módulo</strong>
            <ul>
              <li>O saldo exibido é o total ERP do produto. O endereço é apenas o padrão cadastrado; não há saldo por endereço no contrato atual.</li>
              <li>Entrada, saída e transferência usam o razão transacional e não permitem saldo negativo.</li>
              <li>O período filtra as movimentações e o indicador de movimentações, sem alterar o saldo atual.</li>
              <li>O inventário mantém o snapshot inicial e contabiliza vendas concorrentes sem travar faturamento ou expedição.</li>
            </ul>
          </section>
        )}

        <div id="stock-tab-panel" role="tabpanel" aria-labelledby={`stock-tab-${tab}`}>
          {tab === 'saldo' && (
            <>
              <section className="ic-kpis" aria-label="Indicadores de estoque">
                <article className="ic-kpi">
                  <div className="ic-kpi-label">Saldo total</div>
                  <div className="ic-kpi-value">{numberBR(summary.saldoTotal)}</div>
                  <div className="ic-kpi-note">{summary.unidadesMistas ? 'Soma aritmética de unidades mistas' : 'Saldo atual dos produtos ativos'}</div>
                </article>
                <article className="ic-kpi ic-kpi--warning">
                  <div className="ic-kpi-label">Abaixo do mínimo</div>
                  <div className="ic-kpi-value">{summary.abaixoMinimo}</div>
                  <div className="ic-kpi-note">{summary.semEstoque} produto(s) sem saldo</div>
                </article>
                <article className="ic-kpi ic-kpi--success">
                  <div className="ic-kpi-label">Movimentações</div>
                  <div className="ic-kpi-value">{summary.movimentacoes}</div>
                  <div className="ic-kpi-note">Registros no período selecionado</div>
                </article>
              </section>

              <section className="ic-panel print-area" aria-labelledby="stock-balance-title">
                <div className="ic-panel-head">
                  <div>
                    <h2 className="ic-panel-title" id="stock-balance-title">Saldo de produtos</h2>
                    <p className="ic-panel-note">Consulta real do cadastro e do razão de movimentos da empresa da sessão.</p>
                  </div>
                  <div className="ic-panel-actions no-print">
                    <button type="button" className="ic-btn" onClick={() => window.print()}>Imprimir página</button>
                    <button type="button" className="ic-btn" onClick={() => selectTab('saida')}><PackageMinus size={14} /> Dar saída</button>
                  </div>
                </div>
                <div className="ic-filters no-print">
                  <label className="ic-field">
                    <span className="ic-label">Produto</span>
                    <span className="ic-search"><Search size={14} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Código, nome ou categoria" /></span>
                  </label>
                  <label className="ic-field">
                    <span className="ic-label">Categoria</span>
                    <select value={category} onChange={event => setCategory(event.target.value)}>
                      <option value="todos">Todas as categorias</option>
                      <option value="materia-prima">Matéria-prima</option>
                      <option value="produto-acabado">Produto acabado</option>
                      <option value="acabamento">Em acabamento / semiacabado</option>
                      <option value="material-escritorio">Material de escritório</option>
                      <option value="limpeza">Limpeza</option>
                      <option value="outros">Outros</option>
                    </select>
                  </label>
                  <label className="ic-field">
                    <span className="ic-label">Endereço padrão</span>
                    <select value={locationFilter} onChange={event => setLocationFilter(event.target.value)}>
                      <option value="todos">Todos os endereços</option>
                      <option value="sem-endereco">Sem endereço padrão</option>
                      {locations.map(location => <option key={location.id} value={location.id}>{location.codigo} · {location.nome}</option>)}
                    </select>
                  </label>
                  <label className="ic-field">
                    <span className="ic-label">Movimentos de</span>
                    <input type="date" value={from} max={to || undefined} onChange={event => setFrom(event.target.value)} />
                  </label>
                  <label className="ic-field">
                    <span className="ic-label">Movimentos até</span>
                    <input type="date" value={to} min={from || undefined} onChange={event => setTo(event.target.value)} />
                  </label>
                </div>
                <div className="ic-table-wrap">
                  <table className="ic-table">
                    <thead><tr><th>Código</th><th>Produto</th><th>Categoria</th><th>Endereço padrão</th><th className="ic-number">Saldo atual</th><th className="ic-number">Estoque mínimo</th><th>Unidade</th><th>Situação</th></tr></thead>
                    <tbody>
                      {visibleProducts.map((product: Product) => {
                        const status = resolveStockStatus(product)
                        const location = product.localizacao_padrao_id ? locationById.get(product.localizacao_padrao_id) : null
                        return (
                          <tr key={product.id}>
                            <td className="ic-code">{product.codigo}</td>
                            <td>{product.nome}</td>
                            <td>{product.categoria || '—'}</td>
                            <td>{location ? `${location.codigo} · ${location.nome}` : 'Não cadastrado'}</td>
                            <td className="ic-number">{numberBR(Number(product.estoque_atual || 0), 6)}</td>
                            <td className="ic-number">{numberBR(Number(product.ponto_reposicao || 0), 6)}</td>
                            <td>{product.unidade || '—'}</td>
                            <td><span className={badgeClass(status.code)}>{status.label}</span></td>
                          </tr>
                        )
                      })}
                      {!visibleProducts.length && <tr><td colSpan={8} className="ic-empty">Nenhum produto encontrado para os filtros selecionados.</td></tr>}
                    </tbody>
                  </table>
                </div>
                <div className="ic-pagination no-print">
                  <button type="button" className="ic-btn ic-btn--sm" disabled={stockPage === 0} onClick={() => setStockPage(current => Math.max(0, current - 1))}>Anterior</button>
                  <span aria-live="polite">Página {stockPage + 1} de {stockPageCount} · {filteredProducts.length} produto(s)</span>
                  <button type="button" className="ic-btn ic-btn--sm" disabled={stockPage + 1 >= stockPageCount} onClick={() => setStockPage(current => Math.min(stockPageCount - 1, current + 1))}>Próxima</button>
                </div>
                <div className="ic-mobile-actions no-print">
                  <Link to="/pageprincipal/estoque/recebimento-lotes" className="ic-btn ic-btn--action"><PackagePlus size={14} /> Recebimento</Link>
                  <button type="button" className="ic-btn" onClick={() => selectTab('saida')} disabled={!canMove}><PackageMinus size={14} /> Saída</button>
                  <button type="button" className="ic-btn" onClick={() => selectTab('transferencia')} disabled={!canMove}><ArrowRightLeft size={14} /> Transferência</button>
                  <button type="button" className="ic-btn" onClick={() => selectTab('inventario')} disabled={!canManageInventory}><ClipboardCheck size={14} /> Inventário</button>
                </div>
              </section>
              <div className="ic-alert ic-alert--warning"><AlertTriangle size={15} />O saldo é o total ERP do produto. O endereço exibido é o padrão cadastrado; não há saldo por endereço no contrato atual. O período filtra as movimentações.</div>
            </>
          )}

          {tab === 'consulta' && (
            <section className="ic-panel" aria-labelledby="scanner-title">
              <div className="ic-panel-head"><div><h2 className="ic-panel-title" id="scanner-title">Consulta rápida / leitor de código</h2><p className="ic-panel-note">O leitor USB que funciona como teclado pode preencher este campo; a busca consulta somente produtos carregados do Supabase.</p></div></div>
              <label className="ic-field"><span className="ic-label">Código ou descrição do produto</span><span className="ic-search"><Search size={14} /><input autoFocus aria-label="Código ou descrição do produto" value={productSearch} onChange={event => setProductSearch(event.target.value)} placeholder="Leia o código de barras ou digite o código" /></span></label>
              <div className="ic-table-wrap"><table className="ic-table"><thead><tr><th>Código</th><th>Produto</th><th>Saldo</th><th>Unidade</th></tr></thead><tbody>{filterStockProductOptions(products, productSearch).map((product: Product) => <tr key={product.id}><td className="ic-code">{product.codigo}</td><td>{product.nome}</td><td className="ic-number">{numberBR(Number(product.estoque_atual || 0), 6)}</td><td>{product.unidade || '—'}</td></tr>)}{!filterStockProductOptions(products, productSearch).length && <tr><td colSpan={4} className="ic-empty">Nenhum produto encontrado.</td></tr>}</tbody></table></div>
            </section>
          )}

          {tab === 'inventario' && (
            <section className="ic-panel" aria-labelledby="inventory-title">
              <div className="ic-panel-head">
                <div>
                  <h2 className="ic-panel-title" id="inventory-title">Inventário cíclico em segundo plano</h2>
                  <p className="ic-panel-note">Snapshot congelado no início. Vendas concorrentes são contabilizadas sem travar faturamento.</p>
                </div>
                <div className="ic-panel-actions no-print">
                  {!inventoryId
                    ? <button type="button" className="ic-btn ic-btn--action" disabled={busy || !canManageInventory} onClick={() => void startInventory()}><ClipboardCheck size={14} /> Iniciar inventário</button>
                    : <button type="button" className="ic-btn ic-btn--danger" disabled={busy || !canManageInventory} onClick={() => void closeInventory()}>Encerrar inventário</button>}
                </div>
              </div>
              {inventoryId ? (
                <>
                  <div className="ic-kpis">
                    <article className="ic-kpi"><div className="ic-kpi-label">Saldo congelado</div><div className="ic-kpi-value ic-kpi-value--text">{inventorySummary.frozenByUnit.length ? inventorySummary.frozenByUnit.map((item: { quantidade: number; unidade: string }) => `${numberBR(item.quantidade, 6)} ${item.unidade}`).join(' · ') : '0'}</div><div className="ic-kpi-note">Totais separados por unidade</div></article>
                    <article className="ic-kpi ic-kpi--warning"><div className="ic-kpi-label">Vendas concorrentes</div><div className="ic-kpi-value ic-kpi-value--text">{inventorySummary.concurrentSalesByUnit.length ? inventorySummary.concurrentSalesByUnit.map((item: { quantidade: number; unidade: string }) => `${numberBR(item.quantidade, 6)} ${item.unidade}`).join(' · ') : '0'}</div><div className="ic-kpi-note">Sem consolidar unidades diferentes</div></article>
                    <article className="ic-kpi ic-kpi--success"><div className="ic-kpi-label">Itens contados</div><div className="ic-kpi-value">{inventorySummary.counted} / {inventorySummary.total}</div></article>
                  </div>
                  <div className="ic-table-wrap">
                    <table className="ic-table">
                      <thead><tr><th>Código</th><th>Produto</th><th className="ic-number">Saldo congelado</th><th className="ic-number">Vendas concorrentes</th><th className="ic-number">Saldo esperado</th><th>Contado</th><th>Divergência</th><th>Ação</th></tr></thead>
                      <tbody>
                        {visibleInventoryItems.map(item => {
                          const product = products.find(candidate => candidate.id === item.produto_id)
                          const expected = Number(item.quantidade_sistema_congelada || 0) - Number(item.quantidade_venda_concorrente || 0)
                          return (
                            <tr key={item.id}>
                              <td className="ic-code">{product?.codigo || '—'}</td>
                              <td>{product?.nome || 'Produto'}</td>
                              <td className="ic-number">{numberBR(item.quantidade_sistema_congelada, 6)}</td>
                              <td className="ic-number">{numberBR(item.quantidade_venda_concorrente, 6)}</td>
                              <td className="ic-number">{numberBR(expected, 6)}</td>
                              <td><input aria-label={`Quantidade contada de ${product?.codigo || item.produto_id}`} type="number" min="0" step="any" value={countDraft[item.id] ?? (item.quantidade_contada ?? '')} onChange={event => setCountDraft(current => ({ ...current, [item.id]: event.target.value }))} /></td>
                              <td><span className={`ic-badge ${item.divergencia === null ? '' : Number(item.divergencia) === 0 ? 'ic-badge--ok' : 'ic-badge--danger'}`}>{item.divergencia === null ? 'Pendente' : Number(item.divergencia) === 0 ? 'OK' : numberBR(Number(item.divergencia), 6)}</span></td>
                              <td><div className="ic-actions"><button type="button" className="ic-btn ic-btn--sm" disabled={busy || !canManageInventory} onClick={() => void countInventory(item)}>Gravar contagem</button><button type="button" className="ic-btn ic-btn--sm" disabled={busy || !canManageInventory || item.quantidade_contada === null || item.ajustado || Number(item.divergencia || 0) === 0} onClick={() => void adjustInventory(item)}>Ajustar estoque</button></div></td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                  <div className="ic-pagination no-print">
                    <button type="button" className="ic-btn ic-btn--sm" disabled={inventoryPage === 0} onClick={() => setInventoryPage(current => Math.max(0, current - 1))}>Anterior</button>
                    <span aria-live="polite">Página {inventoryPage + 1} de {inventoryPageCount}</span>
                    <button type="button" className="ic-btn ic-btn--sm" disabled={inventoryPage + 1 >= inventoryPageCount} onClick={() => setInventoryPage(current => Math.min(inventoryPageCount - 1, current + 1))}>Próxima</button>
                  </div>
                </>
              ) : <div className="ic-empty"><ClipboardCheck size={26} /><h2>Nenhum inventário aberto</h2><p>O snapshot captura o saldo imediatamente e a operação continua livre durante a contagem.</p></div>}
            </section>
          )}

          {tab === 'entrada' && <section className="ic-panel"><div className="ic-alert ic-alert--warning"><AlertTriangle size={15} />Entrada manual não é permitida pela RPC do razão de estoque. Registre entradas pelo Recebimento de Materiais, com documento de origem e validações fiscais.</div><div className="ic-actions"><Link to="/pageprincipal/estoque/recebimento-lotes" className="ic-btn ic-btn--action">Abrir Recebimento de Materiais</Link></div></section>}
          {tab === 'saida' && <MovementForm title="Dar saída no estoque" productId={productId} setProductId={setProductId} productSearch={productSearch} setProductSearch={setProductSearch} documento={documento} setDocumento={setDocumento} origem={origem} setOrigem={setOrigem} observacao={observacao} setObservacao={setObservacao} locationId={locationId} setLocationId={setLocationId} quantity={quantity} setQuantity={setQuantity} products={products} locations={locations} action={() => void movement('saida')} busy={busy} canMove={canMove} />}

          {tab === 'transferencia' && (
            <section className="ic-panel" aria-labelledby="transfer-title">
              <div className="ic-panel-head"><div><h2 className="ic-panel-title" id="transfer-title">Transferir entre endereços</h2><p className="ic-panel-note">A transferência usa o razão transacional e mantém o saldo total do produto.</p></div></div>
              <form className="ic-form-grid" onSubmit={event => { event.preventDefault(); void transfer() }}>
                <Select label="Produto" value={productId} onChange={setProductId} options={products.map(product => [product.id, `${product.codigo} • ${product.nome}`])} />
                <Select label="Origem" value={locationId} onChange={setLocationId} options={locations.map(location => [location.id, `${location.codigo} • ${location.nome}`])} />
                <Select label="Destino" value={targetLocation} onChange={setTargetLocation} options={locations.map(location => [location.id, `${location.codigo} • ${location.nome}`])} />
                <label className="ic-field"><span className="ic-label">Quantidade</span><input type="number" min="0" step="any" value={quantity} onChange={event => setQuantity(event.target.value)} /></label>
                <div className="ic-actions ic-span-2"><button type="submit" className="ic-btn ic-btn--action" disabled={busy || !canMove}><ArrowRightLeft size={14} /> Transferir</button></div>
              </form>
            </section>
          )}

          {tab === 'almox' && (
            <section className="ic-panel" aria-labelledby="warehouse-title">
              <div className="ic-panel-head"><div><h2 className="ic-panel-title" id="warehouse-title">Almoxarifados e endereços físicos</h2><p className="ic-panel-note">Cadastro real de estrutura física. O saldo permanece consolidado por produto.</p></div></div>
              <div className="ic-kpis">
                {warehouses.map(warehouse => (
                  <article className="ic-kpi" key={warehouse.id}>
                    <div className="ic-kpi-label">{warehouse.codigo}</div>
                    <div className="ic-kpi-value ic-kpi-value--text">{warehouse.nome}</div>
                    <div className="ic-kpi-note">{locations.filter(location => location.almoxarifado_id === warehouse.id).length} endereço(s) ativos</div>
                  </article>
                ))}
              </div>
              <div className="ic-table-wrap">
                <table className="ic-table">
                  <thead><tr><th>Código</th><th>Nome</th><th>Tipo</th><th>Almoxarifado</th></tr></thead>
                  <tbody>{locations.map(location => <tr key={location.id}><td className="ic-code">{location.codigo}</td><td>{location.nome}</td><td>{location.tipo}</td><td>{warehouses.find(warehouse => warehouse.id === location.almoxarifado_id)?.codigo || '—'}</td></tr>)}</tbody>
                </table>
              </div>
            </section>
          )}

          {tab === 'producao' && (
            <section className="ic-panel" aria-labelledby="production-title">
              <div className="ic-panel-head"><div><h2 className="ic-panel-title" id="production-title">Conferir produção e lançar no estoque</h2><p className="ic-panel-note">As peças boas geram entrada e os defeitos são encaminhados à Qualidade pela RPC existente.</p></div></div>
              <div className="ic-form-grid">
                <Select label="Ordem de produção" value={selectedOp} onChange={setSelectedOp} options={ops.map(op => [op.id, `${op.numero_op} • planejado ${op.quantidade} • ${op.status}`])} />
                <label className="ic-field"><span className="ic-label">Quantidade encontrada</span><input type="number" min="0" step="any" value={found} onChange={event => setFound(event.target.value)} /></label>
                <label className="ic-field"><span className="ic-label">Quantidade defeituosa</span><input type="number" min="0" step="any" value={bad} onChange={event => setBad(event.target.value)} /></label>
                <Select label="Endereço das peças boas" value={locationId} onChange={setLocationId} options={locations.map(location => [location.id, `${location.codigo} • ${location.nome}`])} />
                <label className="ic-field ic-span-2"><span className="ic-label">Defeitos para Qualidade</span><textarea rows={4} value={defectText} onChange={event => setDefectText(event.target.value)} placeholder={'Rebarba:200\nMancha:150\nDimensão fora:150:observação'} /></label>
                <div className="ic-actions ic-span-2"><button type="button" className="ic-btn ic-btn--action" disabled={busy || !canManageInventory || !canReadProduction} onClick={() => void confirmProduction()}><ClipboardCheck size={14} /> Conferir e lançar</button></div>
              </div>
              <div className="ic-kpis">
                <article className="ic-kpi"><div className="ic-kpi-label">Planejada</div><div className="ic-kpi-value">{ops.find(op => op.id === selectedOp)?.quantidade ?? '—'}</div></article>
                <article className="ic-kpi"><div className="ic-kpi-label">Encontrada</div><div className="ic-kpi-value">{found || '—'}</div></article>
                <article className="ic-kpi ic-kpi--warning"><div className="ic-kpi-label">Defeito</div><div className="ic-kpi-value">{bad || '—'}</div></article>
                <article className="ic-kpi ic-kpi--success"><div className="ic-kpi-label">Boa</div><div className="ic-kpi-value">{found ? numberBR(Math.max(0, Number(found) - Number(bad || 0)), 6) : '—'}</div></article>
              </div>
            </section>
          )}

          {tab === 'historico' && (
            <section className="ic-panel print-area" aria-labelledby="history-title">
              <div className="ic-panel-head">
                <div><h2 className="ic-panel-title" id="history-title">Histórico de movimentações</h2><p className="ic-panel-note">Todas as movimentações do tenant, com filtro de período e paginação.</p></div>
                <div className="ic-panel-actions no-print"><button type="button" className="ic-btn" onClick={() => window.print()}>Imprimir página</button></div>
              </div>
              <div className="ic-filters no-print">
                <label className="ic-field ic-span-2"><span className="ic-label">Pesquisar</span><span className="ic-search"><Search size={14} /><input aria-label="Pesquisar histórico" value={query} onChange={event => setQuery(event.target.value)} placeholder="Produto, origem, documento ou observação" /></span></label>
                <label className="ic-field"><span className="ic-label">De</span><input type="date" value={from} max={to || undefined} onChange={event => setFrom(event.target.value)} /></label>
                <label className="ic-field"><span className="ic-label">Até</span><input type="date" value={to} min={from || undefined} onChange={event => setTo(event.target.value)} /></label>
                <div className="ic-actions"><button type="button" className="ic-btn" onClick={clearFilters}><X size={14} /> Limpar</button></div>
              </div>
              <div className="ic-table-wrap">
                <table className="ic-table">
                  <thead><tr><th>Data</th><th>Produto</th><th>Tipo</th><th className="ic-number">Qtd</th><th>Origem</th><th>Documento</th><th>Observação</th></tr></thead>
                  <tbody>
                    {visibleMovements.map((item: Movement) => {
                      const product = products.find(candidate => candidate.id === item.produto_id)
                      const tone = item.tipo === 'entrada' ? 'ic-badge--ok' : item.tipo === 'saida' ? 'ic-badge--danger' : 'ic-badge--warning'
                      return <tr key={item.id}><td>{new Date(item.created_at).toLocaleString('pt-BR')}</td><td><span className="ic-code">{product?.codigo || '—'}</span> · {product?.nome || 'Produto'}</td><td><span className={`ic-badge ${tone}`}>{item.tipo}</span></td><td className="ic-number">{numberBR(Number(item.quantidade || 0), 6)}</td><td>{item.origem || '—'}</td><td>{item.documento || '—'}</td><td>{item.observacao || '—'}</td></tr>
                    })}
                    {!visibleMovements.length && <tr><td colSpan={7} className="ic-empty">Nenhuma movimentação encontrada.</td></tr>}
                  </tbody>
                </table>
              </div>
              <div className="ic-pagination no-print">
                <button type="button" className="ic-btn ic-btn--sm" disabled={historyPage === 0} onClick={() => setHistoryPage(current => Math.max(0, current - 1))}>Anterior</button>
                <span aria-live="polite">Página {historyPage + 1} de {historyPageCount} · {filteredMovements.length} movimento(s)</span>
                <button type="button" className="ic-btn ic-btn--sm" disabled={historyPage + 1 >= historyPageCount} onClick={() => setHistoryPage(current => Math.min(historyPageCount - 1, current + 1))}>Próxima</button>
              </div>
            </section>
          )}
        </div>

        <footer className="ic-footer"><span>SYSNQRA · Estoque industrial</span><span>Dados reais Supabase · isolamento por empresa · RLS preservado</span></footer>
      </div>
    </VendasLayout>
  )
}

function MovementForm({ title, productId, setProductId, productSearch, setProductSearch, locationId, setLocationId, quantity, setQuantity, documento, setDocumento, origem, setOrigem, observacao, setObservacao, products, locations, action, busy, canMove }: {
  title: string
  productId: string
  setProductId: (value: string) => void
  productSearch: string
  setProductSearch: (value: string) => void
  locationId: string
  setLocationId: (value: string) => void
  quantity: string
  setQuantity: (value: string) => void
  documento: string
  setDocumento: (value: string) => void
  origem: string
  setOrigem: (value: string) => void
  observacao: string
  setObservacao: (value: string) => void
  products: Product[]
  locations: Location[]
  action: () => void
  busy: boolean
  canMove: boolean
}) {
  const selected = products.find(product => product.id === productId)
  const matches = filterStockProductOptions(products, productSearch)
  const qty = Number(quantity || 0)
  const balance = Number(selected?.estoque_atual || 0)
  const isEntry = title.includes('entrada')

  return (
    <section className="ic-panel" aria-labelledby="movement-title">
      <div className="ic-panel-head"><div><h2 className="ic-panel-title" id="movement-title">{title}</h2><p className="ic-panel-note">Registre a movimentação física com produto, endereço, quantidade e documento de origem.</p></div><span className="ic-badge ic-badge--info">Conferência operacional</span></div>
      <form onSubmit={event => { event.preventDefault(); action() }}>
        <div className="ic-form-grid">
          <label className="ic-field ic-span-2">
            <span className="ic-label">Pesquisar produto</span>
            <span className="ic-search"><Search size={14} /><input aria-label="Pesquisar produto" value={productSearch} onChange={event => { setProductSearch(event.target.value); if (!event.target.value) setProductId('') }} placeholder="Digite código ou descrição" autoComplete="off" /></span>
          </label>
          {productSearch && !selected && (
            <div className="ic-span-2 ic-table-wrap">
              {matches.map((product: Product) => <button key={product.id} type="button" className="ic-btn ic-product-option" onClick={() => { setProductId(product.id); setProductSearch(`${product.codigo} • ${product.nome}`) }}><strong>{product.codigo}</strong> · {product.nome}<span className="ic-muted"> · saldo {numberBR(product.estoque_atual ?? 0, 6)} {product.unidade || ''}</span></button>)}
              {!matches.length && <div className="ic-empty">Nenhum produto encontrado.</div>}
            </div>
          )}
          {selected && <div className="ic-alert ic-alert--success ic-span-2"><CheckCircle2 size={15} /><strong>{selected.codigo} · {selected.nome}</strong><span>Saldo atual: {numberBR(balance, 6)} {selected.unidade || ''}</span></div>}
          <label className="ic-field"><span className="ic-label">Endereço de {isEntry ? 'destino' : 'origem'}</span><select value={locationId} onChange={event => setLocationId(event.target.value)}><option value="">Selecione o endereço</option>{locations.map(location => <option key={location.id} value={location.id}>{location.codigo} • {location.nome}</option>)}</select></label>
          <label className="ic-field"><span className="ic-label">Quantidade</span><input type="number" min="0.0001" step="any" value={quantity} onChange={event => setQuantity(event.target.value)} placeholder="0,00" /></label>
          <label className="ic-field"><span className="ic-label">Documento / NF / Pedido</span><input value={documento} onChange={event => setDocumento(event.target.value)} placeholder="NF, pedido de compra, requisição" /></label>
          <label className="ic-field"><span className="ic-label">Origem</span><select value={origem} onChange={event => setOrigem(event.target.value)}><option>Manual</option><option>Compra</option><option>Produção</option><option>Devolução</option><option>Inventário</option><option>Transferência</option><option>Venda</option></select></label>
          <label className="ic-field ic-span-2"><span className="ic-label">Observação / rastreabilidade</span><textarea rows={3} value={observacao} onChange={event => setObservacao(event.target.value)} placeholder="Lote, fornecedor, conferência, motivo ou responsável" /></label>
          {selected && !isEntry && <div className={`ic-alert ic-span-2 ${qty > balance ? 'ic-alert--error' : 'ic-alert--success'}`}><AlertTriangle size={15} />{qty > balance ? 'Saída superior ao saldo disponível.' : `Saldo suficiente. Após a saída: ${numberBR(balance - qty, 6)} ${selected.unidade || ''}.`}</div>}
          {selected && isEntry && qty > 0 && <div className="ic-alert ic-alert--success ic-span-2"><CheckCircle2 size={15} />Novo saldo estimado: {numberBR(balance + qty, 6)} {selected.unidade || ''}.</div>}
          <div className="ic-actions ic-span-2">
            <button type="button" className="ic-btn" onClick={() => { setProductSearch(''); setProductId(''); setLocationId(''); setQuantity(''); setDocumento(''); setObservacao('') }}><X size={14} /> Limpar formulário</button>
            <button type="submit" className="ic-btn ic-btn--action" disabled={busy || !canMove || !selected || !locationId || qty <= 0 || (!isEntry && qty > balance)}>{busy ? 'Gravando…' : title}</button>
          </div>
        </div>
      </form>
    </section>
  )
}

function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: [string, string][] }) {
  return <label className="ic-field"><span className="ic-label">{label}</span><select value={value} onChange={event => onChange(event.target.value)}><option value="">Selecione</option>{options.map(([optionValue, text]) => <option key={optionValue} value={optionValue}>{text}</option>)}</select></label>
}
