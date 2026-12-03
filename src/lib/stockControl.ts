/** @AUTOR: FernandoSchu · REV-ESTOQUE-CONTROLE-20261203-02 — funções puras de filtro e consolidação sobre dados reais do estoque. */
export type StockProduct = {
  id: string
  codigo: string
  nome: string
  categoria: string | null
  unidade: string | null
  estoque_atual: number | null
  ponto_reposicao: number | null
}

export type StockMovement = {
  id: string
  produto_id: string
  tipo: string
  quantidade: number
  origem: string | null
  documento: string | null
  ordem_producao_id?: string | null
  observacao: string | null
  created_at: string
}

type ProductFilters = { query?: string; category?: string }
type MovementFilters = { query?: string; from?: string; to?: string }

const normalize = (value: unknown) => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR').trim()

export function filterStockProducts<T extends StockProduct>(products: readonly T[], filters: ProductFilters): T[] {
  const query = normalize(filters.query)
  const category = normalize(filters.category)
  return products.filter(product => {
    const matchesQuery = !query || normalize(product.codigo).includes(query) || normalize(product.nome).includes(query) || normalize(product.categoria).includes(query)
    const matchesCategory = !category || category === 'todos' || normalize(product.categoria) === category
    return matchesQuery && matchesCategory
  })
}

export function filterStockProductOptions<T extends StockProduct>(products: readonly T[], query: string): T[] {
  const term = normalize(query)
  if (!term) return products.slice(0, 30)
  return products.filter(product => normalize(product.codigo).includes(term) || normalize(product.nome).includes(term)).slice(0, 50)
}

export function resolveStockStatus(product: StockProduct): { code: 'SEM_ESTOQUE' | 'REPOR' | 'OK'; label: string } {
  const balance = Number(product.estoque_atual ?? 0)
  const minimum = Number(product.ponto_reposicao ?? 0)
  if (balance <= 0) return { code: 'SEM_ESTOQUE', label: 'Sem estoque' }
  if (minimum > 0 && balance <= minimum) return { code: 'REPOR', label: 'Abaixo do mínimo' }
  return { code: 'OK', label: 'Disponível' }
}

export function filterStockMovements<P extends StockProduct, M extends StockMovement>(
  products: readonly P[],
  movements: readonly M[],
  filters: MovementFilters,
): M[] {
  const productById = new Map(products.map(product => [product.id, product]))
  const query = normalize(filters.query)
  const from = filters.from ? new Date(filters.from + 'T00:00:00').getTime() : null
  const to = filters.to ? new Date(filters.to + 'T23:59:59.999').getTime() : null
  return movements.filter(movement => {
    const timestamp = new Date(movement.created_at).getTime()
    if (from !== null && timestamp < from) return false
    if (to !== null && timestamp > to) return false
    if (!query) return true
    const product = productById.get(movement.produto_id)
    return [
      movement.tipo, movement.origem, movement.documento, movement.observacao,
      product?.codigo, product?.nome,
    ].some(value => normalize(value).includes(query))
  })
}

export function summarizeStock<P extends StockProduct, M extends StockMovement>(
  products: readonly P[],
  movements: readonly M[],
  filters: Pick<MovementFilters, 'from' | 'to'>,
) {
  const balances = products.map(product => Number(product.estoque_atual ?? 0))
  const units = new Set(products.map(product => normalize(product.unidade)).filter(Boolean))
  return {
    saldoTotal: balances.reduce((sum, value) => sum + value, 0),
    unidadesMistas: units.size > 1,
    abaixoMinimo: products.filter(product => {
      const minimum = Number(product.ponto_reposicao ?? 0)
      return minimum > 0 && Number(product.estoque_atual ?? 0) <= minimum
    }).length,
    semEstoque: products.filter(product => Number(product.estoque_atual ?? 0) <= 0).length,
    movimentacoes: filterStockMovements(products, movements, filters).length,
  }
}

type InventoryQuantity = {
  produto_id: string
  quantidade_sistema_congelada: number
  quantidade_venda_concorrente: number
  quantidade_contada: number | null
}

export function summarizeInventoryQuantities<P extends StockProduct, I extends InventoryQuantity>(
  items: readonly I[],
  products: readonly P[],
) {
  const productById = new Map(products.map(product => [product.id, product]))
  const group = (field: 'quantidade_sistema_congelada' | 'quantidade_venda_concorrente') => {
    const totals = new Map<string, number>()
    for (const item of items) {
      const unit = productById.get(item.produto_id)?.unidade || 'UN'
      totals.set(unit, (totals.get(unit) ?? 0) + Number(item[field] ?? 0))
    }
    return [...totals.entries()].map(([unidade, quantidade]) => ({ unidade, quantidade }))
  }
  return {
    frozenByUnit: group('quantidade_sistema_congelada'),
    concurrentSalesByUnit: group('quantidade_venda_concorrente'),
    counted: items.filter(item => item.quantidade_contada !== null).length,
    total: items.length,
  }
}
