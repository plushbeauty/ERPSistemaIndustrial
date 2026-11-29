/*
@REVISAO: REV-NFE-EMISSAO-TESTES-20261129-01
@DATA_REVISAO: 2026-11-29
@ALTERACOES: cobre emitente, documentos, permissão, tenant, regras tributárias, totais e evidência de autorização com fixtures independentes.
@STATUS_APROVACAO: PENDENTE_VALIDACAO
*/
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { test } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'

const root = fileURLToPath(new URL('..', import.meta.url))
const modulePath = path.join(root, 'src', 'lib', 'nfeEmission.ts')
const accessKey = '35260112345678000189550010000001231234567894'
const protocol = '135260001234567'

async function loadModule() {
  assert.ok(existsSync(modulePath), 'módulo de regras de emissão NF-e ainda não existe')
  return import(pathToFileURL(modulePath).href)
}

function issuerFixture() {
  return {
    razao_social: 'Indústria Exemplo LTDA',
    cnpj: '12.345.678/0001-95',
    endereco: 'Rua das Máquinas, 100',
    cidade: 'Curitiba',
    uf: 'PR',
    cep: '80000-000',
  }
}

function destinationFixture() {
  return {
    nome: 'Cliente Exemplo',
    documento: '529.982.247-25',
    endereco: 'Avenida Central, 200',
    bairro: 'Centro',
    cep: '80010-000',
    cidade: 'Curitiba',
    uf: 'PR',
  }
}

function documentFixture() {
  return { modelo: '55', tipo: 'NF-e', status: 'Rascunho', numero: 123, serie: 1, ambiente: 'homologacao' }
}

function taxRuleFixture(overrides = {}) {
  return {
    id: 'regra-especifica',
    ncm: '12345678',
    cfop: '5102',
    regime_empresa: 'SIMPLES_NACIONAL',
    uf_destino: 'PR',
    icms_aliquota: 18,
    cst_csosn_icms: '102',
    ipi_aliquota: 10,
    cst_ipi: '50',
    pis_aliquota: 1.65,
    pis_cst: '01',
    cofins_aliquota: 7.6,
    cofins_cst: '01',
    ...overrides,
  }
}

function itemFixture(overrides = {}) {
  return {
    item_numero: 1,
    codigo_produto: 'P-001',
    descricao_produto: 'Produto de teste',
    ncm: '12.3456-78',
    cfop: '5.102',
    origem: '0',
    quantidade: 2,
    valor_unitario: 10,
    valor_total: 19,
    valor_desconto: 1,
    unidade: 'UN',
    cst_csosn: '102',
    icms_aliquota: 18,
    ipi_aliquota: 10,
    pis_aliquota: 1.65,
    cofins_aliquota: 7.6,
    pis_cst: '01',
    cofins_cst: '01',
    lote: null,
    ...overrides,
  }
}

function totalsFixture() {
  return {
    header: {
      valor_produtos: 34,
      valor_frete: 2,
      valor_outras_despesas: 1,
      valor_desconto: 0.5,
      base_calculo_icms: 34,
      valor_icms: 6.12,
      valor_ipi: 3.4,
      valor_pis: 0.56,
      valor_cofins: 2.58,
      valor_icms_st: 4,
      valor_total: 43.9,
    },
    items: [
      itemFixture({ quantidade: 2, valor_unitario: 10, valor_total: 19, valor_desconto: 1 }),
      itemFixture({
        item_numero: 2,
        codigo_produto: 'P-002',
        quantidade: 3,
        valor_unitario: 5,
        valor_total: 15,
        valor_desconto: 0,
      }),
    ],
  }
}

function authorizedXml(cStat = '100') {
  return `<?xml version="1.0" encoding="UTF-8"?>
<nfeProc xmlns="http://www.portalfiscal.inf.br/nfe">
  <NFe><infNFe Id="NFe${accessKey}"><chNFe>${accessKey}</chNFe></infNFe></NFe>
  <protNFe><infProt><nProt>${protocol}</nProt><cStat>${cStat}</cStat></infProt></protNFe>
</nfeProc>`
}

test('emissão exige razão social, CNPJ e endereço fiscal do emitente', async () => {
  const { validateNfeIssuer } = await loadModule()
  assert.doesNotThrow(() => validateNfeIssuer(issuerFixture()))
  assert.throws(() => validateNfeIssuer({ ...issuerFixture(), razao_social: ' ' }), /razão social/i)
  assert.throws(() => validateNfeIssuer({ ...issuerFixture(), cnpj: '12345678000196' }), /CNPJ/i)
  assert.throws(() => validateNfeIssuer({ ...issuerFixture(), endereco: '' }), /endereço/i)
  assert.throws(() => validateNfeIssuer({ ...issuerFixture(), uf: 'PARANA' }), /UF/i)
  assert.throws(() => validateNfeIssuer({ ...issuerFixture(), cep: '123' }), /CEP/i)
})

test('documento fiscal normaliza CPF/CNPJ sem perder zeros e rejeita dígitos inválidos', async () => {
  const { normalizeFiscalDocument, isValidFiscalDocument, validateNfeDestination } = await loadModule()
  assert.equal(normalizeFiscalDocument('529.982.247-25'), '52998224725')
  assert.equal(normalizeFiscalDocument('12.345.678/0001-95'), '12345678000195')
  assert.equal(isValidFiscalDocument('52998224725'), true)
  assert.equal(isValidFiscalDocument('12345678000195'), true)
  assert.equal(isValidFiscalDocument('52998224726'), false)
  assert.equal(isValidFiscalDocument('12345678000196'), false)
  assert.equal(isValidFiscalDocument(''), false)
  assert.doesNotThrow(() => validateNfeDestination(destinationFixture()))
  assert.throws(() => validateNfeDestination({ ...destinationFixture(), documento: '52998224726' }), /CPF\/CNPJ/i)
  assert.throws(() => validateNfeDestination({ ...destinationFixture(), cep: '80010' }), /CEP/i)
})

test('transmissão recusa modelo, tipo, status, numeração ou permissão inválidos', async () => {
  const { assertNfeTransmissionAllowed } = await loadModule()
  assert.doesNotThrow(() => assertNfeTransmissionAllowed({ document: documentFixture(), permitted: true }))
  assert.throws(() => assertNfeTransmissionAllowed({ document: documentFixture(), permitted: false }), /permissão/i)
  assert.throws(() => assertNfeTransmissionAllowed({ document: { ...documentFixture(), modelo: '65' }, permitted: true }), /modelo 55/i)
  assert.throws(() => assertNfeTransmissionAllowed({ document: { ...documentFixture(), tipo: 'Entrada' }, permitted: true }), /saída/i)
  assert.throws(() => assertNfeTransmissionAllowed({ document: { ...documentFixture(), status: 'Autorizada' }, permitted: true }), /rascunho/i)
  assert.throws(() => assertNfeTransmissionAllowed({ document: { ...documentFixture(), numero: 0 }, permitted: true }), /número/i)
  assert.throws(() => assertNfeTransmissionAllowed({ document: { ...documentFixture(), ambiente: 'invalido' }, permitted: true }), /ambiente/i)
})

test('acesso fiscal bloqueia usuário inativo e documento de outra empresa', async () => {
  const { assertNfeTenantAccess } = await loadModule()
  const profile = { empresa_id: 'empresa-a', is_master: false, ativo: true, deleted_at: null }
  assert.doesNotThrow(() => assertNfeTenantAccess({ profile, documentEmpresaId: 'empresa-a' }))
  assert.throws(() => assertNfeTenantAccess({ profile, documentEmpresaId: 'empresa-b' }), /tenant/i)
  assert.throws(() => assertNfeTenantAccess({ profile: { ...profile, ativo: false }, documentEmpresaId: 'empresa-a' }), /inativo/i)
  assert.throws(() => assertNfeTenantAccess({ profile: { ...profile, deleted_at: '2026-11-29' }, documentEmpresaId: 'empresa-a' }), /inativo/i)
  assert.doesNotThrow(() => assertNfeTenantAccess({ profile: { ...profile, is_master: true, empresa_id: null }, documentEmpresaId: 'empresa-b' }))
})

test('regra tributária escolhe a correspondência mais específica e rejeita ambiguidade', async () => {
  const { selectNfeTaxRule } = await loadModule()
  const generic = taxRuleFixture({ id: 'generica', ncm: null, cfop: null, regime_empresa: null, uf_destino: null, icms_aliquota: 0 })
  const specific = taxRuleFixture()
  assert.equal(selectNfeTaxRule({ rules: [generic, specific], ncm: '12345678', cfop: '5102', regime: 'SIMPLES_NACIONAL', uf: 'PR' }).id, 'regra-especifica')
  assert.throws(() => selectNfeTaxRule({ rules: [specific, { ...specific, id: 'duplicada' }], ncm: '12345678', cfop: '5102', regime: 'SIMPLES_NACIONAL', uf: 'PR' }), /única/i)
  assert.throws(() => selectNfeTaxRule({ rules: [], ncm: '12345678', cfop: '5102', regime: 'SIMPLES_NACIONAL', uf: 'PR' }), /regra/i)
})

test('payload do item usa a regra do regime e recusa CST ou alíquota inválidos', async () => {
  const { buildNfeProviderItem } = await loadModule()
  assert.deepEqual(buildNfeProviderItem(itemFixture(), taxRuleFixture(), 'SIMPLES_NACIONAL'), {
    codigo: 'P-001',
    descricao: 'Produto de teste',
    ncm: '12345678',
    cfop: '5102',
    origem: '0',
    quantidade: 2,
    valorUnitario: 10,
    valorTotal: 19,
    valorDesconto: 1,
    unidade: 'UN',
    cstIpi: '50',
    cstPis: '01',
    cstCofins: '01',
    aliquotaIcms: 18,
    aliquotaIpi: 10,
    aliquotaPis: 1.65,
    aliquotaCofins: 7.6,
    csosn: '102',
  })
  assert.equal(buildNfeProviderItem(itemFixture(), taxRuleFixture(), 'LUCRO_PRESUMIDO').cst, '102')
  assert.throws(() => buildNfeProviderItem(itemFixture({ ncm: '123' }), taxRuleFixture(), 'SIMPLES_NACIONAL'), /NCM/i)
  assert.throws(() => buildNfeProviderItem(itemFixture({ quantidade: 0 }), taxRuleFixture(), 'SIMPLES_NACIONAL'), /quantidade/i)
  assert.throws(() => buildNfeProviderItem(itemFixture({ valor_total: 19.01 }), taxRuleFixture(), 'SIMPLES_NACIONAL'), /total divergente/i)
  assert.throws(() => buildNfeProviderItem(itemFixture(), taxRuleFixture({ ipi_aliquota: 101 }), 'SIMPLES_NACIONAL'), /alíquotas/i)
  assert.throws(() => buildNfeProviderItem(itemFixture(), taxRuleFixture({ pis_cst: '' }), 'SIMPLES_NACIONAL'), /CST/i)
})

test('totais tributários conferem cálculo manual e divergência bloqueia a transmissão', async () => {
  const { calculateNfeTotals, validateNfeTotals } = await loadModule()
  const { header, items } = totalsFixture()
  assert.deepEqual(calculateNfeTotals(items, header), {
    produtos: 34,
    frete: 2,
    outras: 1,
    desconto: 0.5,
    base: 34,
    icms: 6.12,
    ipi: 3.4,
    pis: 0.56,
    cofins: 2.58,
    icmsSt: 4,
    total: 43.9,
  })
  assert.doesNotThrow(() => validateNfeTotals(items, header))
  assert.throws(() => validateNfeTotals(items, { ...header, valor_total: 43.91 }), /total/i)
  assert.throws(() => validateNfeTotals(items, { ...header, valor_ipi: 3.41 }), /IPI/i)
})

test('totais tributários rejeitam valores negativos no cabeçalho', async () => {
  const { validateNfeTotals } = await loadModule()
  const { header, items } = totalsFixture()
  assert.throws(() => validateNfeTotals(items, { ...header, valor_frete: -2, valor_total: 39.9 }), /frete/i)
})

test('totais tributários arredondam a soma das alíquotas como a tela fiscal', async () => {
  const { calculateNfeTotals } = await loadModule()
  const items = [1, 2, 3].map((itemNumero) => itemFixture({
    item_numero: itemNumero,
    quantidade: 1,
    valor_unitario: 0.05,
    valor_total: 0.05,
    valor_desconto: 0,
    ipi_aliquota: 10,
  }))
  assert.equal(calculateNfeTotals(items, {}).ipi, 0.02)
})

test('XML malformado ou sem protocolo compatível nunca é tratado como autorização', async () => {
  const { verifyNfeAuthorizationXml } = await loadModule()
  assert.deepEqual(verifyNfeAuthorizationXml(authorizedXml(), accessKey, protocol), {
    chave: accessKey,
    protocolo: protocol,
    cStat: '100',
  })
  assert.throws(() => verifyNfeAuthorizationXml('<nfeProc><NFe></nfeProc>', accessKey, protocol), /XML/i)
  assert.throws(() => verifyNfeAuthorizationXml(authorizedXml('110'), accessKey, protocol), /cStat/i)
  assert.throws(() => verifyNfeAuthorizationXml(authorizedXml(), accessKey.slice(0, 43) + '5', protocol), /chave/i)
  assert.throws(() => verifyNfeAuthorizationXml(authorizedXml(), accessKey, '999'), /protocolo/i)
  const misleadingStatus = authorizedXml('110').replace('<protNFe>', '<cStat>100</cStat><protNFe>')
  assert.throws(() => verifyNfeAuthorizationXml(misleadingStatus, accessKey, protocol), /cStat/i)
})

test('resposta rejeitada, indisponível ou sem prova permanece processando', async () => {
  const { classifyNfeTransmission } = await loadModule()
  const accepted = { httpStatus: 202, body: { invoiceId: 'invoice-1', status: 'issued', chaveAcesso: accessKey, nProt: protocol }, xml: authorizedXml() }
  assert.deepEqual(classifyNfeTransmission(accepted), {
    ok: true,
    status: 'Autorizada',
    invoiceId: 'invoice-1',
    chave_acesso: accessKey,
    protocolo_autorizacao: protocol,
    cStat: '100',
  })
  assert.equal(classifyNfeTransmission({ ...accepted, xml: authorizedXml('150') }).cStat, '150')
  assert.equal(classifyNfeTransmission({ httpStatus: 503, body: { error: 'indisponível' } }).status, 'Processando')
  assert.equal(classifyNfeTransmission({ httpStatus: 202, body: { status: 'processing' } }).status, 'Processando')
  assert.equal(classifyNfeTransmission({ ...accepted, body: { ...accepted.body, status: 'error' } }).status, 'Processando')
  assert.equal(classifyNfeTransmission({ ...accepted, xml: '' }).status, 'Processando')
  assert.equal(classifyNfeTransmission({ ...accepted, xml: authorizedXml('110') }).status, 'Processando')
})

