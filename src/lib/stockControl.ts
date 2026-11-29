/*
@REVISAO: REV-ESTOQUE-CONTROLE-20261129-01
@DATA_REVISAO: 2026-11-29
@ALTERACOES: centraliza classificação, filtros e indicadores reais do Controle de Estoque.
@STATUS_APROVACAO: PENDENTE_VALIDACAO
*/
export type StockProduct = {
  id: string
  codigo: string
  nome: string
  categoria?: string | null
  estoque_atual: number
  ponto_reposicao?: number | null
  unidade?: string | null
}

export type StockMovement = {
  id: string
  produto_id: string | null
  tipo: string
  quantidade: number
  origem?: string | null
  documento?: string | null
  observacao?: string | null
  created_at: string
}

export type StockProductFilter = { query: string; category: string }
export type StockMovementFilter = { query: string; from: string; to: string }

const normalizeText = (value: unknown) => String(value ?? '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .trim()
  .toLowerCase()

export function stockCategoryKey(value: string | null | undefined): string {
  const category = normalizeText(value)
  if (category.includes('materia')) return 'materia-prima'
  if (category.includes('acabado')) return 'produto-acabado'
  if (category.includes('acabamento') || category.includes('semi') || category === 'wip') return 'acabamento'
  if (category.includes('escrit')) return 'material-escritorio'
  if (category.includes('limpez')) return 'limpeza'
  return category || 'outros'
}

export function resolveStockStatus(product: Pick<StockProduct, 'estoque_atual' | 'ponto_reposicao'>) {
  const quantity = Number(product.estoque_atual)
  const minimum = Number(product.ponto_reposicao ?? 0)
  if (!Number.isFinite(quantity) || quantity <= 0) return { code: 'SEM_ESTOQUE', label: 'Sem estoque' }
  if (Number.isFinite(minimum) && minimum > 0 && quantity <= minimum) return { code: 'REPOR', label: 'Abaixo do mínimo' }
  return { code: 'DISPONIVEL', label: 'Normal' }
}

export function filterStockProducts<T extends StockProduct>(products: T[], filter: StockProductFilter): T[] {
  const query = normalizeText(filter.query)
  return products.filter(product => {
    const categoryMatches = filter.category === 'todos' || stockCategoryKey(product.categoria) === filter.category
    const queryMatches = !query || normalizeText(`${product.codigo} ${product.nome} ${product.categoria ?? ''}`).includes(query)
    return categoryMatches && queryMatches
  })
}

function localDateKey(value: string): string | null {
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return null
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function validDateKey(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(new Date(`${value}T12:00:00`).getTime())
}

export function filterStockMovements<T extends StockMovement>(products: StockProduct[], movements: T[], filter: StockMovementFilter): T[] {
  if (filter.from && filter.to && filter.from > filter.to) return []
  if ((filter.from && !validDateKey(filter.from)) || (filter.to && !validDateKey(filter.to))) return []
  const productMap = new Map(products.map(product => [product.id, product]))
  const query = normalizeText(filter.query)
  return movements.filter(movement => {
    const product = movement.produto_id ? productMap.get(movement.produto_id) : undefined
    const text = normalizeText(`${product?.codigo ?? ''} ${product?.nome ?? ''} ${movement.tipo} ${movement.origem ?? ''} ${movement.documento ?? ''} ${movement.observacao ?? ''}`)
    if (query && !text.includes(query)) return false
    if (!filter.from && !filter.to) return true
    const dateKey = localDateKey(movement.created_at)
    if (!dateKey) return false
    return (!filter.from || dateKey >= filter.from) && (!filter.to || dateKey <= filter.to)
  })
}

export function summarizeStock(products: StockProduct[], movements: StockMovement[], period: Pick<StockMovementFilter, 'from' | 'to'>) {
  const saldoTotal = products.reduce((sum, product) => sum + (Number.isFinite(Number(product.estoque_atual)) ? Number(product.estoque_atual) : 0), 0)
  const abaixoMinimo = products.filter(product => {
    const minimum = Number(product.ponto_reposicao ?? 0)
    return Number.isFinite(minimum) && minimum > 0 && Number(product.estoque_atual) < minimum
  }).length
  const semEstoque = products.filter(product => Number(product.estoque_atual) <= 0).length
  const units = new Set(products.map(product => normalizeText(product.unidade)).filter(Boolean))
  return {
    saldoTotal,
    abaixoMinimo,
    semEstoque,
    movimentacoes: filterStockMovements(products, movements, { query: '', ...period }).length,
    unidadesMistas: units.size > 1,
  }
}

