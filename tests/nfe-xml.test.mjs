/*
@REVISAO: REV-NFE-XML-TESTES-20261129-04
@DATA_REVISAO: 2026-11-29
@ALTERACOES: remove verificações de existência de símbolos e mantém apenas asserções comportamentais.
@STATUS_APROVACAO: PENDENTE_VALIDACAO
*/
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { test } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'

const root = fileURLToPath(new URL('..', import.meta.url))
const modulePath = path.join(root, 'src', 'lib', 'nfeXml.ts')
const validKey = '35260112345678000189550010000001231234567894'

async function loadModule() {
  assert.ok(existsSync(modulePath), 'módulo de validação do XML NF-e ainda não existe')
  return import(pathToFileURL(modulePath).href)
}

function validHeader() {
  return {
    numero_nfe: '000000123',
    serie: '001',
    chave_acesso: validKey,
    data_emissao: '2026-01-29',
    cnpj_fornecedor: '12.345.678/0001-89',
    valor_total: '10.00',
    xml_nome_arquivo: 'nfe.xml',
    xml_hash: ''
  }
}

test('valida cabeçalho NF-e contra chave, modelo, série, número, CNPJ, data e total', async () => {
  const { validateNfeHeaderAgainstKey } = await loadModule()
  assert.doesNotThrow(() => validateNfeHeaderAgainstKey(validHeader()))
  assert.throws(() => validateNfeHeaderAgainstKey({ ...validHeader(), numero_nfe: '000000124' }), /não correspondem à chave/)
  assert.throws(() => validateNfeHeaderAgainstKey({ ...validHeader(), serie: '002' }), /não correspondem à chave/)
  assert.throws(() => validateNfeHeaderAgainstKey({ ...validHeader(), cnpj_fornecedor: '00.000.000/0000-00' }), /não correspondem à chave/)
  assert.throws(() => validateNfeHeaderAgainstKey({ ...validHeader(), data_emissao: 'data inválida' }), /não correspondem à chave/)
  assert.throws(() => validateNfeHeaderAgainstKey({ ...validHeader(), data_emissao: '2026-10-29' }), /não correspondem à chave/)
  assert.throws(() => validateNfeHeaderAgainstKey({ ...validHeader(), valor_total: '-1' }), /não correspondem à chave/)
})

test('valida itens NF-e sem aceitar duplicidade, quantidade inválida ou valores negativos', async () => {
  const { validateNfeItems } = await loadModule()
  const item = { item_nfe: 1, codigo_produto: 'P1', descricao_produto: 'Produto', unidade: 'UN', quantidade_total: 2, valor_unitario: 5, valor_total: 10 }
  assert.doesNotThrow(() => validateNfeItems([item]))
  assert.throws(() => validateNfeItems([item, { ...item }]), /duplicado/)
  assert.throws(() => validateNfeItems([{ ...item, quantidade_total: 0 }]), /item sem código|quantidade/)
  assert.throws(() => validateNfeItems([{ ...item, valor_unitario: -1 }]), /item sem código|valores/)
  assert.throws(() => validateNfeItems([]), /não contém itens/)
})

test('monta lotes iniciais preservando lote do fabricante e validade quando presentes no XML', async () => {
  const { createNfeLotDrafts } = await loadModule()
  const items = [
    { item_nfe: 1, codigo_produto: 'P1', descricao_produto: 'Produto 1', unidade: 'UN', quantidade_total: 8, valor_unitario: 1, valor_total: 8 },
    { item_nfe: 2, codigo_produto: 'P2', descricao_produto: 'Produto 2', unidade: 'UN', quantidade_total: 3, valor_unitario: 1, valor_total: 3 }
  ]
  const lots = createNfeLotDrafts(items, [{ item_nfe: 1, lote_fabricante: 'FAB-1', data_validade: '2027-01-31', quantidade: 8 }], () => 'lot-id')
  assert.equal(lots.length, 2)
  assert.equal(lots[0].lote_fabricante, 'FAB-1')
  assert.equal(lots[0].data_validade, '2027-01-31')
  assert.equal(lots[0].lote_interno, '')
  assert.equal(lots[0].quantidade, 8)
  assert.equal(lots[1].lote_fabricante, '')
  assert.equal(lots[1].data_validade, '')
  assert.equal(lots[1].quantidade, 3)

  const incomplete = createNfeLotDrafts(items, [
    { item_nfe: 1, lote_fabricante: 'FAB-1', data_validade: '2027-01-31', quantidade: 5 },
    { item_nfe: 1, lote_fabricante: 'FAB-2', data_validade: '2027-02-01', quantidade: 0 }
  ], () => 'lot-id')
  assert.equal(incomplete[0].quantidade, 5)
  assert.equal(incomplete[1].quantidade, 0)
})

test('rejeita NF-e que não seja entrada de produção ou cujo protocolo esteja em outro ambiente', async () => {
  const { validateNfeOperationContext } = await loadModule()

  assert.doesNotThrow(() => validateNfeOperationContext({ tpNF: '0', tpAmb: '1', protocoloTpAmb: '1' }))
  assert.throws(() => validateNfeOperationContext({ tpNF: '1', tpAmb: '1', protocoloTpAmb: '1' }), /entrada/)
  assert.throws(() => validateNfeOperationContext({ tpNF: '0', tpAmb: '2', protocoloTpAmb: '2' }), /produção/)
  assert.throws(() => validateNfeOperationContext({ tpNF: '0', tpAmb: '1', protocoloTpAmb: '2' }), /protocolo/)
  assert.throws(() => validateNfeOperationContext({ tpNF: '', tpAmb: '1', protocoloTpAmb: '1' }), /entrada/)
})

test('valida o valor total do item contra quantidade e valor unitário', async () => {
  const { validateNfeItems } = await loadModule()
  const item = { item_nfe: 1, codigo_produto: 'P1', descricao_produto: 'Produto', unidade: 'UN', quantidade_total: 2, valor_unitario: 5, valor_total: 10 }

  assert.doesNotThrow(() => validateNfeItems([item]))
  assert.throws(() => validateNfeItems([{ ...item, valor_total: 10.02 }]), /valor total/)
  assert.throws(() => validateNfeItems([{ ...item, valor_total: 9.98 }]), /valor total/)
})

test('monta payload de recebimento somente com chave normalizada, cabeçalho compatível e lotes fechados', async () => {
  const { prepareNfeReceipt } = await loadModule()
  const header = { ...validHeader(), chave_acesso: '3526 0112-3456.7800/0189-5500 1000 0001 2312 3456 7894' }
  const items = [{ item_nfe: 1, codigo_produto: 'P1', descricao_produto: 'Produto', unidade: 'UN', quantidade_total: 2, valor_unitario: 5, valor_total: 10 }]
  const lots = [{ id: 'lot-id', item_nfe: 1, lote_fabricante: 'FAB-1', lote_interno: 'LOT-1', data_validade: '2027-01-31', quantidade: 2 }]

  const payload = prepareNfeReceipt({ header, items, lots })
  assert.equal(payload.header.chave_acesso, validKey)
  assert.equal(payload.items, items)
  assert.equal(payload.lots, lots)
  assert.throws(() => prepareNfeReceipt({ header: { ...header, numero_nfe: '000000124' }, items, lots }), /não correspondem à chave/)
  assert.throws(() => prepareNfeReceipt({ header, items, lots: [{ ...lots[0], quantidade: 1 }] }), /lotes/)
  assert.throws(() => prepareNfeReceipt({ header, items, lots: [{ ...lots[0], item_nfe: 2 }] }), /item/)
})

