/*
@REVISAO: REV-NFE-EMISSAO-20261129-01
@DATA_REVISAO: 2026-11-29
@ALTERACOES: extrai validações fiscais puras, seleção de regras, conferência de totais e prova de autorização XML para uso na Edge Function.
@STATUS_APROVACAO: PENDENTE_VALIDACAO
*/
import { XMLParser, XMLValidator } from 'fast-xml-parser'

type JsonRecord = Record<string, unknown>

export type NfeIssuer = {
  razao_social?: unknown
  cnpj?: unknown
  endereco?: unknown
  cidade?: unknown
  uf?: unknown
  cep?: unknown
}

export type NfeDestination = {
  nome?: unknown
  documento?: unknown
  endereco?: unknown
  bairro?: unknown
  cep?: unknown
  cidade?: unknown
  uf?: unknown
}

export type NfeTaxRule = {
  id?: unknown
  ncm?: unknown
  cfop?: unknown
  regime_empresa?: unknown
  uf_destino?: unknown
  icms_aliquota?: unknown
  cst_csosn_icms?: unknown
  ipi_aliquota?: unknown
  cst_ipi?: unknown
  pis_aliquota?: unknown
  pis_cst?: unknown
  cofins_aliquota?: unknown
  cofins_cst?: unknown
}

export type NfeEmissionItem = {
  item_numero?: unknown
  codigo_produto?: unknown
  descricao_produto?: unknown
  ncm?: unknown
  cfop?: unknown
  origem?: unknown
  quantidade?: unknown
  valor_unitario?: unknown
  valor_total?: unknown
  valor_desconto?: unknown
  unidade?: unknown
  icms_aliquota?: unknown
  ipi_aliquota?: unknown
  pis_aliquota?: unknown
  cofins_aliquota?: unknown
}

export type NfeTotalsHeader = {
  valor_produtos?: unknown
  valor_frete?: unknown
  valor_outras_despesas?: unknown
  valor_desconto?: unknown
  base_calculo_icms?: unknown
  valor_icms?: unknown
  valor_ipi?: unknown
  valor_pis?: unknown
  valor_cofins?: unknown
  valor_icms_st?: unknown
  valor_total?: unknown
}

const text = (value: unknown): string => String(value ?? '').trim()
const digits = (value: unknown): string => text(value).replace(/\D/g, '')
const round2 = (value: number): number => Math.round((value + Number.EPSILON) * 100) / 100
const finiteNumber = (value: unknown): number | null => {
  if (value === null || value === undefined || text(value) === '') return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

export function normalizeFiscalDocument(value: unknown): string {
  const raw = text(value).toUpperCase()
  return /^[A-Z0-9./()\s-]+$/.test(raw) ? raw.replace(/[./()\s-]/g, '') : ''
}

function cpfCheckDigit(value: string, length: number): number {
  const sum = value.slice(0, length).split('').reduce(
    (total, current, index) => total + Number(current) * (length + 1 - index),
    0,
  )
  const remainder = (sum * 10) % 11
  return remainder === 10 ? 0 : remainder
}

export function isValidCpf(value: string): boolean {
  if (!/^\d{11}$/.test(value) || /^(\d)\1{10}$/.test(value)) return false
  return cpfCheckDigit(value, 9) === Number(value[9]) && cpfCheckDigit(value, 10) === Number(value[10])
}

function alphanumericValue(character: string): number {
  const code = character.charCodeAt(0)
  if (code >= 48 && code <= 57) return code - 48
  if (code >= 65 && code <= 90) return code - 55
  return -1
}

function cnpjCheckDigit(base: string): number {
  const weights = base.length === 12
    ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
    : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
  const sum = base.split('').reduce(
    (total, current, index) => total + alphanumericValue(current) * weights[index],
    0,
  )
  const remainder = sum % 11
  return remainder < 2 ? 0 : 11 - remainder
}

export function isValidCnpj(value: string): boolean {
  if (!/^[A-Z0-9]{12}\d{2}$/.test(value) || /^([A-Z0-9])\1{13}$/.test(value)) return false
  return cnpjCheckDigit(value.slice(0, 12)) === Number(value[12]) &&
    cnpjCheckDigit(value.slice(0, 13)) === Number(value[13])
}

export function isValidFiscalDocument(value: unknown): boolean {
  const normalized = normalizeFiscalDocument(value)
  return normalized.length === 11 ? isValidCpf(normalized) : normalized.length === 14 && isValidCnpj(normalized)
}

export function validateNfeIssuer(issuer: NfeIssuer): void {
  if (!text(issuer.razao_social)) throw new Error('Razão social do emitente é obrigatória.')
  if (!isValidCnpj(normalizeFiscalDocument(issuer.cnpj))) throw new Error('CNPJ do emitente inválido.')
  if (!text(issuer.endereco)) throw new Error('Endereço do emitente é obrigatório.')
  if (!text(issuer.cidade)) throw new Error('Município do emitente é obrigatório.')
  if (!/^[A-Z]{2}$/.test(text(issuer.uf).toUpperCase())) throw new Error('UF do emitente deve ter 2 letras.')
  if (digits(issuer.cep).length !== 8) throw new Error('CEP do emitente deve ter 8 dígitos.')
}

export function validateNfeDestination(destination: NfeDestination): string {
  const document = normalizeFiscalDocument(destination.documento)
  if (!text(destination.nome)) throw new Error('Nome do destinatário é obrigatório.')
  if (!isValidFiscalDocument(document)) throw new Error('CPF/CNPJ do destinatário inválido.')
  if (!text(destination.endereco)) throw new Error('Logradouro do destinatário é obrigatório.')
  if (!text(destination.bairro)) throw new Error('Bairro do destinatário é obrigatório.')
  if (digits(destination.cep).length !== 8) throw new Error('CEP do destinatário deve ter 8 dígitos.')
  if (!text(destination.cidade)) throw new Error('Município do destinatário é obrigatório.')
  if (!/^[A-Z]{2}$/.test(text(destination.uf).toUpperCase())) throw new Error('UF do destinatário deve ter 2 letras.')
  return document
}

export function assertNfeTransmissionAllowed({ document, permitted }: { document: JsonRecord; permitted: boolean }): void {
  if (!permitted) throw new Error('Usuário sem permissão fiscal para emitir NF-e.')
  if (text(document.modelo) !== '55') throw new Error('Somente NF-e modelo 55 é aceita.')
  if (text(document.tipo) !== 'NF-e') throw new Error('Este integrador transmite somente NF-e de saída.')
  if (text(document.status) !== 'Rascunho') throw new Error('Somente rascunhos podem ser enviados.')
  if (!Number.isInteger(Number(document.numero)) || Number(document.numero) <= 0 ||
      !Number.isInteger(Number(document.serie)) || Number(document.serie) <= 0) {
    throw new Error('Série e número fiscal reservados são obrigatórios.')
  }
  if (!['homologacao', 'producao'].includes(text(document.ambiente).toLowerCase())) {
    throw new Error('Ambiente fiscal deve ser homologação ou produção.')
  }
}

export function assertNfeTenantAccess({ profile, documentEmpresaId }: {
  profile: { empresa_id?: unknown; is_master?: unknown; ativo?: unknown; deleted_at?: unknown }
  documentEmpresaId: unknown
}): void {
  if (!profile.ativo || profile.deleted_at) throw new Error('Usuário ERP inativo.')
  if (!profile.is_master && text(profile.empresa_id) !== text(documentEmpresaId)) {
    throw new Error('Acesso fora do tenant.')
  }
}

export function selectNfeTaxRule({ rules, ncm, cfop, regime, uf }: {
  rules: NfeTaxRule[]
  ncm: string
  cfop: string
  regime: string
  uf: string
}): NfeTaxRule {
  const normalizedNcm = digits(ncm)
  const normalizedCfop = digits(cfop)
  const normalizedRegime = text(regime).toUpperCase()
  const normalizedUf = text(uf).toUpperCase()
  const candidates = rules.filter((rule) =>
    (!text(rule.ncm) || digits(rule.ncm) === normalizedNcm) &&
    (!text(rule.cfop) || digits(rule.cfop) === normalizedCfop) &&
    (!text(rule.regime_empresa) || text(rule.regime_empresa).toUpperCase() === normalizedRegime) &&
    (!text(rule.uf_destino) || text(rule.uf_destino).toUpperCase() === normalizedUf)
  )
  if (!candidates.length) throw new Error('Nenhuma regra tributária compatível foi encontrada.')
  const specificity = candidates.map((rule) =>
    Number(Boolean(text(rule.ncm))) + Number(Boolean(text(rule.cfop))) +
    Number(Boolean(text(rule.regime_empresa))) + Number(Boolean(text(rule.uf_destino)))
  )
  const best = Math.max(...specificity)
  const matched = candidates.filter((_, index) => specificity[index] === best)
  if (matched.length !== 1) throw new Error('É necessária uma regra tributária única para o item.')
  return matched[0]
}

export function buildNfeProviderItem(item: NfeEmissionItem, rule: NfeTaxRule, regime: string): JsonRecord {
  const codigo = text(item.codigo_produto)
  const descricao = text(item.descricao_produto)
  const ncm = digits(item.ncm)
  const cfop = digits(item.cfop)
  const origem = digits(item.origem)
  const unidade = text(item.unidade)
  const quantity = finiteNumber(item.quantidade)
  const unitValue = finiteNumber(item.valor_unitario)
  const lineTotal = finiteNumber(item.valor_total)
  const discount = finiteNumber(item.valor_desconto) ?? 0
  if (!codigo || !descricao || ncm.length !== 8 || cfop.length !== 4 || !/^[0-8]$/.test(origem) || !unidade) {
    throw new Error(`Item ${text(item.item_numero)} sem código, descrição, NCM, CFOP, origem ou unidade válidos.`)
  }
  if (quantity === null || quantity <= 0) throw new Error(`Quantidade do item ${text(item.item_numero)} deve ser maior que zero.`)
  if (unitValue === null || unitValue < 0 || lineTotal === null || lineTotal < 0 || discount < 0) {
    throw new Error(`Valores do item ${text(item.item_numero)} inválidos.`)
  }
  if (round2(lineTotal) !== round2(quantity * unitValue - discount)) {
    throw new Error(`Item ${text(item.item_numero)} com total divergente de quantidade, valor unitário e desconto.`)
  }
  const rates = [rule.icms_aliquota, rule.ipi_aliquota, rule.pis_aliquota, rule.cofins_aliquota]
  if (rates.some((rate) => finiteNumber(rate) === null || Number(rate) < 0 || Number(rate) > 100)) {
    throw new Error('Uma ou mais alíquotas da regra tributária estão fora do intervalo aceito.')
  }
  if (!text(rule.cst_csosn_icms) || !text(rule.cst_ipi) || !text(rule.pis_cst) || !text(rule.cofins_cst)) {
    throw new Error('Regra tributária sem CST/CSOSN de ICMS, IPI, PIS ou COFINS.')
  }
  const value: JsonRecord = {
    codigo,
    descricao,
    ncm,
    cfop,
    origem,
    quantidade: quantity,
    valorUnitario: unitValue,
    valorTotal: lineTotal,
    valorDesconto: discount,
    unidade,
    cstIpi: text(rule.cst_ipi),
    cstPis: text(rule.pis_cst),
    cstCofins: text(rule.cofins_cst),
    aliquotaIcms: Number(rule.icms_aliquota),
    aliquotaIpi: Number(rule.ipi_aliquota),
    aliquotaPis: Number(rule.pis_aliquota),
    aliquotaCofins: Number(rule.cofins_aliquota),
  }
  value[text(regime).toUpperCase() === 'SIMPLES_NACIONAL' ? 'csosn' : 'cst'] = text(rule.cst_csosn_icms)
  return value
}

export function calculateNfeTotals(items: NfeEmissionItem[], header: NfeTotalsHeader) {
  let produtos = 0
  let icms = 0
  let ipi = 0
  let pis = 0
  let cofins = 0
  for (const item of items) {
    const quantity = finiteNumber(item.quantidade) ?? 0
    const unitValue = finiteNumber(item.valor_unitario) ?? 0
    const discount = finiteNumber(item.valor_desconto) ?? 0
    const lineTotal = round2(quantity * unitValue - discount)
    produtos = round2(produtos + lineTotal)
    icms += lineTotal * (finiteNumber(item.icms_aliquota) ?? 0) / 100
    ipi += lineTotal * (finiteNumber(item.ipi_aliquota) ?? 0) / 100
    pis += lineTotal * (finiteNumber(item.pis_aliquota) ?? 0) / 100
    cofins += lineTotal * (finiteNumber(item.cofins_aliquota) ?? 0) / 100
  }
  const frete = finiteNumber(header.valor_frete) ?? 0
  const outras = finiteNumber(header.valor_outras_despesas) ?? 0
  const desconto = finiteNumber(header.valor_desconto) ?? 0
  const icmsSt = finiteNumber(header.valor_icms_st) ?? 0
  return {
    produtos,
    frete,
    outras,
    desconto,
    base: produtos,
    icms: round2(icms),
    ipi: round2(ipi),
    pis: round2(pis),
    cofins: round2(cofins),
    icmsSt,
    total: round2(produtos + frete + outras + ipi + icmsSt - desconto),
  }
}

export function validateNfeTotals(items: NfeEmissionItem[], header: NfeTotalsHeader): void {
  const expected = calculateNfeTotals(items, header)
  const comparisons: [string, unknown, number][] = [
    ['produtos', header.valor_produtos, expected.produtos],
    ['frete', header.valor_frete, expected.frete],
    ['outras despesas', header.valor_outras_despesas, expected.outras],
    ['desconto', header.valor_desconto, expected.desconto],
    ['base de cálculo', header.base_calculo_icms, expected.base],
    ['ICMS', header.valor_icms, expected.icms],
    ['IPI', header.valor_ipi, expected.ipi],
    ['PIS', header.valor_pis, expected.pis],
    ['COFINS', header.valor_cofins, expected.cofins],
    ['ICMS-ST', header.valor_icms_st, expected.icmsSt],
    ['total', header.valor_total, expected.total],
  ]
  for (const [label, actual, wanted] of comparisons) {
    const parsed = finiteNumber(actual)
    if (parsed === null || parsed < 0 || round2(parsed) !== round2(wanted)) {
      throw new Error(`Divergência fiscal no campo ${label} do documento.`)
    }
  }
}

function xmlDirectChildren(value: unknown, name: string): unknown[] {
  if (Array.isArray(value)) return value.flatMap((entry) => xmlDirectChildren(entry, name))
  if (!value || typeof value !== 'object') return []
  const entry = (value as JsonRecord)[name]
  if (entry === undefined) return []
  return Array.isArray(entry) ? entry : [entry]
}

function singleXmlChild(value: unknown, name: string): unknown {
  const entries = xmlDirectChildren(value, name)
  if (entries.length !== 1) throw new Error(`XML fiscal sem elemento ${name} único.`)
  return entries[0]
}

function xmlScalar(value: unknown): string {
  if (value && typeof value === 'object' && '#text' in (value as JsonRecord)) return text((value as JsonRecord)['#text'])
  return text(value)
}

export function verifyNfeAuthorizationXml(xml: string, expectedKey: string, expectedProtocol: string): {
  chave: string
  protocolo: string
  cStat: string
} {
  const validation = XMLValidator.validate(xml)
  if (validation !== true) throw new Error('XML fiscal inválido ou malformado.')
  const parsed = new XMLParser({
    ignoreAttributes: false,
    removeNSPrefix: true,
    parseTagValue: false,
    trimValues: true,
    processEntities: false,
  }).parse(xml) as JsonRecord
  const root = singleXmlChild(parsed, 'nfeProc')
  const nfe = singleXmlChild(root, 'NFe')
  const infNFe = singleXmlChild(nfe, 'infNFe')
  const protNFe = singleXmlChild(root, 'protNFe')
  const infProt = singleXmlChild(protNFe, 'infProt')
  const chave = digits(xmlScalar(singleXmlChild(infNFe, 'chNFe')))
  const protocolo = xmlScalar(singleXmlChild(infProt, 'nProt'))
  const cStat = xmlScalar(singleXmlChild(infProt, 'cStat'))
  if (chave.length !== 44 || chave !== digits(expectedKey)) throw new Error('Chave do XML não confere com a autorização informada.')
  if (!protocolo || protocolo !== text(expectedProtocol)) throw new Error('Protocolo do XML não confere com a autorização informada.')
  if (!['100', '150'].includes(cStat)) throw new Error('XML não contém cStat 100/150 de autorização.')
  return { chave, protocolo, cStat }
}

export type NfeTransmissionResult = {
  ok: boolean
  status: 'Autorizada' | 'Processando'
  invoiceId?: string
  chave_acesso?: string
  protocolo_autorizacao?: string
  cStat?: string
  error?: string
}

export function classifyNfeTransmission({ httpStatus, body, xml }: {
  httpStatus: number
  body: JsonRecord
  xml?: string
}): NfeTransmissionResult {
  const invoiceId = text(body.invoiceId ?? body.id)
  if (httpStatus !== 202 || !invoiceId || text(body.status).toLowerCase() !== 'issued') {
    const detail = text(body.message ?? body.error ?? body.xMotivo)
    return {
      ok: false,
      status: 'Processando',
      ...(invoiceId ? { invoiceId } : {}),
      ...(detail ? { error: detail } : {}),
    }
  }
  try {
    if (!xml) throw new Error('XML autorizado não retornado.')
    const proof = verifyNfeAuthorizationXml(
      xml,
      text(body.chaveAcesso ?? body.chave_acesso),
      text(body.nProt ?? body.protocolo),
    )
    return {
      ok: true,
      status: 'Autorizada',
      invoiceId,
      chave_acesso: proof.chave,
      protocolo_autorizacao: proof.protocolo,
      cStat: proof.cStat,
    }
  } catch (error) {
    return {
      ok: false,
      status: 'Processando',
      invoiceId,
      error: error instanceof Error ? error.message : 'Prova de autorização inválida.',
    }
  }
}

