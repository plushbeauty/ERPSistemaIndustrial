/*
@REVISAO: REV-SCANNER-ESTOQUE-20261129-01
@DATA_REVISAO: 2026-11-29
@ALTERACOES: parser compatível do RPC de código e projeção explícita dos dados reais disponíveis para o scanner.
@STATUS_APROVACAO: PENDENTE_VALIDACAO
*/

export type TracingNode = {
  id: string
  codigo_lote: string
  tipo_componente: string
  status_inspecao: 'APROVADO' | 'REJEITADO' | 'EM_SETUP'
  quantidade: number
}

export type DadosConsultaResultado = {
  id_registro: string
  codigo_varrido: string
  tipo_modulo: 'PCP' | 'QUALIDADE' | 'SUPRIMENTOS'
  titulo_principal: string
  subtitulo_detalhe: string
  status_operacional: 'Online' | 'Offline' | 'Bloqueado' | 'Em Setup'
  arvore_rastreabilidade: TracingNode[]
}

export type StockScanProduct = {
  id: string
  codigo: string
  nome: string
  unidade: string | null
  estoque_atual: number
  codigo_barras: string | null
  localizacao_padrao_id: string | null
  ativo: boolean
}

export type StockScanLocation = {
  id: string
  codigo: string
  nome: string
}

export type StockScanView = {
  kind: 'PRODUTO' | 'LOTE' | 'QUALIDADE'
  productId: string | null
  productName: string
  internalCode: string | null
  unit: string | null
  productBalance: number | null
  barcode: string | null
  lotCode: string | null
  lotBalance: number | null
  inspectionStatus: TracingNode['status_inspecao'] | null
  locationCode: string | null
  locationName: string | null
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function nonEmptyString(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null
}

function finiteNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  if (typeof value !== 'string' || !value.trim()) return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

export function normalizeScanCode(value: string): string | null {
  const normalized = value.trim().toUpperCase()
  if (!normalized || normalized.length > 160) return null
  for (const character of normalized) {
    const codePoint = character.charCodeAt(0)
    if (codePoint <= 31 || codePoint === 127) return null
  }
  return normalized
}

export function parseBarcodeMetadata(value: unknown): DadosConsultaResultado | null {
  const row = Array.isArray(value) ? value[0] : value
  if (!isRecord(row)) return null

  const validModules = ['PCP', 'QUALIDADE', 'SUPRIMENTOS']
  const validStatuses = ['Online', 'Offline', 'Bloqueado', 'Em Setup']
  if (
    typeof row.id_registro !== 'string' ||
    typeof row.codigo_varrido !== 'string' ||
    typeof row.titulo_principal !== 'string' ||
    typeof row.subtitulo_detalhe !== 'string' ||
    !validModules.includes(String(row.tipo_modulo)) ||
    !validStatuses.includes(String(row.status_operacional)) ||
    !Array.isArray(row.arvore_rastreabilidade)
  ) return null

  const nodes: TracingNode[] = []
  for (const item of row.arvore_rastreabilidade) {
    if (
      !isRecord(item) ||
      typeof item.id !== 'string' ||
      typeof item.codigo_lote !== 'string' ||
      typeof item.tipo_componente !== 'string' ||
      !['APROVADO', 'REJEITADO', 'EM_SETUP'].includes(String(item.status_inspecao)) ||
      finiteNumber(item.quantidade) === null
    ) return null

    nodes.push({
      id: item.id,
      codigo_lote: item.codigo_lote,
      tipo_componente: item.tipo_componente,
      status_inspecao: item.status_inspecao as TracingNode['status_inspecao'],
      quantidade: finiteNumber(item.quantidade) as number,
    })
  }

  return {
    id_registro: row.id_registro,
    codigo_varrido: row.codigo_varrido,
    tipo_modulo: row.tipo_modulo as DadosConsultaResultado['tipo_modulo'],
    titulo_principal: row.titulo_principal,
    subtitulo_detalhe: row.subtitulo_detalhe,
    status_operacional: row.status_operacional as DadosConsultaResultado['status_operacional'],
    arvore_rastreabilidade: nodes,
  }
}

export function resolveStockScanDetails(
  metadata: DadosConsultaResultado | null,
  product: StockScanProduct | null,
  location: StockScanLocation | null,
): StockScanView | null {
  if (!metadata) return null

  const lotNode = metadata.arvore_rastreabilidade.find((node) => node.tipo_componente.toLowerCase().includes('lote')) ?? null
  const productNode = metadata.arvore_rastreabilidade.find((node) => node.tipo_componente.toLowerCase().includes('produto')) ?? null
  const kind = metadata.tipo_modulo === 'QUALIDADE'
    ? 'QUALIDADE'
    : lotNode && metadata.tipo_modulo === 'SUPRIMENTOS'
      ? 'LOTE'
      : 'PRODUTO'
  const defaultLocation = product?.localizacao_padrao_id && product.localizacao_padrao_id === location?.id ? location : null

  return {
    kind,
    productId: kind === 'QUALIDADE' ? null : metadata.id_registro,
    productName: nonEmptyString(product?.nome) ?? metadata.titulo_principal,
    internalCode: nonEmptyString(product?.codigo) ?? nonEmptyString(productNode?.codigo_lote),
    unit: nonEmptyString(product?.unidade),
    productBalance: finiteNumber(product?.estoque_atual),
    barcode: nonEmptyString(product?.codigo_barras),
    lotCode: nonEmptyString(lotNode?.codigo_lote),
    lotBalance: finiteNumber(lotNode?.quantidade),
    inspectionStatus: lotNode?.status_inspecao ?? null,
    locationCode: nonEmptyString(defaultLocation?.codigo),
    locationName: nonEmptyString(defaultLocation?.nome),
  }
}

