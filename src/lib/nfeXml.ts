/*
@REVISAO: REV-NFE-XML-20261129-02
@DATA_REVISAO: 2026-11-29
@ALTERACOES: valida entrada em produção, totais dos itens e o payload final de recebimento antes do RPC.
@STATUS_APROVACAO: PENDENTE_VALIDACAO
*/
import { isValidNfeAccessKey, normalizeNfeAccessKey } from './nfeAccessKey'

export type NfeHeader = {
  numero_nfe: string
  serie: string
  chave_acesso: string
  data_emissao: string
  cnpj_fornecedor: string
  valor_total: string
  xml_nome_arquivo: string
  xml_hash: string
}

export type NfeItem = {
  item_nfe: number
  codigo_produto: string
  descricao_produto: string
  unidade: string
  quantidade_total: number
  valor_unitario: number
  valor_total: number
}

export type NfeXmlLot = {
  item_nfe: number
  lote_fabricante: string
  data_validade: string
  quantidade: number
}

export type NfeLotDraft = {
  id: string
  item_nfe: number
  lote_fabricante: string
  lote_interno: string
  data_validade: string
  quantidade: number
}

export type ParsedNfeXml = {
  header: NfeHeader
  items: NfeItem[]
  lots: NfeXmlLot[]
}

export type NfeOperationContext = {
  tpNF: string
  tpAmb: string
  protocoloTpAmb: string
}

export type NfeReceiptPayload = {
  header: NfeHeader
  items: NfeItem[]
  lots: NfeLotDraft[]
}

const tag = (root: Element, name: string) => Array.from(root.getElementsByTagName('*')).find(node => node.localName === name)?.textContent?.trim() ?? ''
const element = (root: Element, name: string) => Array.from(root.getElementsByTagName('*')).find(node => node.localName === name) ?? null
const digits = (value: string) => value.replace(/\D/g, '')
const decimal = (value: string) => value.trim() ? Number(value) : 0
const dateText = (value: string) => value.trim().slice(0, 10)

export function validateNfeOperationContext(context: NfeOperationContext): void {
  if (context.tpNF !== '0') {
    throw new Error('A NF-e recebida deve ser uma operação de entrada (tpNF 0).')
  }
  if (context.tpAmb !== '1' || context.protocoloTpAmb !== '1') {
    throw new Error('O recebimento exige NF-e e protocolo de autorização em produção (tpAmb 1); homologação não comprova operação fiscal real.')
  }
}

export function validateNfeHeaderAgainstKey(header: NfeHeader): void {
  const key = normalizeNfeAccessKey(header.chave_acesso)
  if (!isValidNfeAccessKey(key)) throw new Error('A chave de acesso do XML está ausente ou inválida.')
  const paddedSeries = /^\d{1,3}$/.test(header.serie) ? header.serie.padStart(3, '0') : ''
  const paddedNumber = /^\d{1,9}$/.test(header.numero_nfe) ? header.numero_nfe.padStart(9, '0') : ''
  const issuedAt = Date.parse(header.data_emissao)
  const issueDate = header.data_emissao.trim().slice(0, 10)
  const keyYearMonth = /^\d{4}-\d{2}-\d{2}$/.test(issueDate) ? issueDate.slice(2, 4) + issueDate.slice(5, 7) : ''
  const total = decimal(header.valor_total)
  if (
    key.slice(20, 22) !== '55'
    || key.slice(2, 6) !== keyYearMonth
    || key.slice(22, 25) !== paddedSeries
    || key.slice(25, 34) !== paddedNumber
    || key.slice(6, 20) !== digits(header.cnpj_fornecedor)
    || !header.valor_total.trim()
    || !Number.isFinite(total)
    || total < 0
    || !Number.isFinite(issuedAt)
  ) {
    throw new Error('Os dados de emitente, modelo, série, número, data ou total não correspondem à chave e ao cabeçalho da NF-e.')
  }
}

export function validateNfeItems(items: NfeItem[]): void {
  if (!items.length) throw new Error('A NF-e não contém itens.')
  const seen = new Set<number>()
  for (const item of items) {
    if (!Number.isInteger(item.item_nfe) || item.item_nfe <= 0 || seen.has(item.item_nfe)) {
      throw new Error('O XML contém item com número inválido ou duplicado.')
    }
    seen.add(item.item_nfe)
    if (
      !item.codigo_produto.trim()
      || !item.descricao_produto.trim()
      || !item.unidade.trim()
      || !Number.isFinite(item.quantidade_total)
      || item.quantidade_total <= 0
      || !Number.isFinite(item.valor_unitario)
      || item.valor_unitario < 0
      || !Number.isFinite(item.valor_total)
      || item.valor_total < 0
    ) {
      throw new Error('O XML contém item sem código, descrição, unidade ou quantidade/valores válidos.')
    }
    if (Math.abs(item.valor_total - item.quantidade_total * item.valor_unitario) > 0.01) {
      throw new Error('O XML contém item cujo valor total não confere com quantidade e valor unitário.')
    }
  }
}

export function createNfeLotDrafts(
  items: NfeItem[],
  xmlLots: NfeXmlLot[],
  idFactory: () => string = () => crypto.randomUUID(),
): NfeLotDraft[] {
  return items.flatMap((item) => {
    const lots = xmlLots.filter(lot => lot.item_nfe === item.item_nfe)
    if (!lots.length) {
      return [{ id: idFactory(), item_nfe: item.item_nfe, lote_fabricante: '', lote_interno: '', data_validade: '', quantidade: item.quantidade_total }]
    }
    return lots.map(lot => ({
      id: idFactory(),
      item_nfe: item.item_nfe,
      lote_fabricante: lot.lote_fabricante,
      lote_interno: '',
      data_validade: lot.data_validade,
      quantidade: Number.isFinite(lot.quantidade) && lot.quantidade > 0 ? lot.quantidade : 0
    }))
  })
}

export function prepareNfeReceipt({ header, items, lots }: NfeReceiptPayload): NfeReceiptPayload {
  const normalizedHeader = { ...header, chave_acesso: normalizeNfeAccessKey(header.chave_acesso) }
  validateNfeHeaderAgainstKey(normalizedHeader)
  validateNfeItems(items)

  const itemNumbers = new Set(items.map(item => item.item_nfe))
  if (lots.some(lot => !itemNumbers.has(lot.item_nfe))) {
    throw new Error('A NF-e contém lote vinculado a item inexistente.')
  }
  for (const item of items) {
    const rows = lots.filter(lot => lot.item_nfe === item.item_nfe)
    if (!rows.length) throw new Error('A NF-e contém item sem lote de recebimento.')
    if (rows.some(lot => !lot.lote_interno.trim() || !Number.isFinite(lot.quantidade) || lot.quantidade <= 0)) {
      throw new Error('A NF-e contém lote sem identificação interna ou quantidade válida.')
    }
    const total = rows.reduce((sum, lot) => sum + lot.quantidade, 0)
    if (Math.abs(total - item.quantidade_total) > 0.00001) {
      throw new Error('A soma das quantidades dos lotes não confere com a quantidade do item.')
    }
  }

  return { header: normalizedHeader, items, lots }
}

export function parseNfeXml(xml: string): ParsedNfeXml {
  const doc = new DOMParser().parseFromString(xml, 'application/xml')
  if (doc.querySelector('parsererror')) throw new Error('O arquivo selecionado não é um XML válido.')
  const inf = Array.from(doc.getElementsByTagName('*')).find(node => node.localName === 'infNFe')
  if (!inf) throw new Error('O XML não possui a estrutura de uma NF-e.')
  const ide = element(inf, 'ide') ?? inf
  const emit = element(inf, 'emit') ?? inf
  const total = element(inf, 'ICMSTot') ?? inf
  const protocol = element(doc.documentElement, 'infProt')
  const key = (inf.getAttribute('Id') || '').replace(/^NFe/, '')
  const protocolKey = protocol ? tag(protocol, 'chNFe') : ''
  const protocolStatus = protocol ? tag(protocol, 'cStat') : ''
  if (!protocol || protocolKey !== key || !['100', '150'].includes(protocolStatus) || !tag(protocol, 'nProt')) {
    throw new Error('O XML precisa conter protocolo autorizado compatível com a chave (cStat 100 ou 150). XML assinado sem protocolo não comprova autorização.')
  }
  validateNfeOperationContext({
    tpNF: tag(ide, 'tpNF'),
    tpAmb: tag(ide, 'tpAmb'),
    protocoloTpAmb: tag(protocol, 'tpAmb'),
  })
  const header: NfeHeader = {
    numero_nfe: tag(ide, 'nNF'),
    serie: tag(ide, 'serie'),
    chave_acesso: key,
    data_emissao: tag(ide, 'dhEmi') || tag(ide, 'dEmi'),
    cnpj_fornecedor: tag(emit, 'CNPJ'),
    valor_total: tag(total, 'vNF'),
    xml_nome_arquivo: '',
    xml_hash: ''
  }
  validateNfeHeaderAgainstKey(header)
  const dets = Array.from(inf.getElementsByTagName('*')).filter(node => node.localName === 'det')
  const items = dets.map((det, index) => {
    const prod = element(det, 'prod') ?? det
    return {
      item_nfe: Number(det.getAttribute('nItem') || index + 1),
      codigo_produto: tag(prod, 'cProd'),
      descricao_produto: tag(prod, 'xProd'),
      unidade: tag(prod, 'uCom') || 'UN',
      quantidade_total: decimal(tag(prod, 'qCom')),
      valor_unitario: decimal(tag(prod, 'vUnCom')),
      valor_total: decimal(tag(prod, 'vProd'))
    }
  })
  validateNfeItems(items)
  const lots = dets.flatMap((det, index) => {
    const itemNumber = Number(det.getAttribute('nItem') || index + 1)
    return Array.from(det.getElementsByTagName('*'))
      .filter(node => node.localName === 'rastro')
      .map((rastro) => ({
        item_nfe: itemNumber,
        lote_fabricante: tag(rastro, 'nLote'),
        data_validade: dateText(tag(rastro, 'dVal')),
        quantidade: decimal(tag(rastro, 'qLote'))
      }))
  })
  return { header, items, lots }
}

