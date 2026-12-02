/*
@REVISAO: REV-NFE-RECEBIMENTO-TESTES-20261129-01
@DATA_REVISAO: 2026-11-29
@ALTERACOES: testa o envio real do recebimento ao RPC, sem inspecionar texto-fonte do componente.
@STATUS_APROVACAO: PENDENTE_VALIDACAO
*/
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { test } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'

const root = fileURLToPath(new URL('..', import.meta.url))
const modulePath = path.join(root, 'src', 'lib', 'nfeReceipt.ts')
const validKey = '35260112345678000189550010000001231234567894'

async function loadModule() {
  assert.ok(existsSync(modulePath), 'módulo de confirmação do recebimento NF-e ainda não existe')
  return import(pathToFileURL(modulePath).href)
}

function receiptFixture() {
  return {
    header: {
      numero_nfe: '000000123',
      serie: '001',
      chave_acesso: '3526 0112-3456.7800/0189-5500 1000 0001 2312 3456 7894',
      data_emissao: '2026-01-29',
      cnpj_fornecedor: '12.345.678/0001-89',
      valor_total: '10.00',
      xml_nome_arquivo: 'nfe.xml',
      xml_hash: ''
    },
    items: [
      { item_nfe: 1, codigo_produto: 'P1', descricao_produto: 'Produto', unidade: 'UN', quantidade_total: 2, valor_unitario: 5, valor_total: 10 }
    ],
    lots: [
      { id: 'lot-id', item_nfe: 1, lote_fabricante: 'FAB-1', lote_interno: 'LOT-1', data_validade: '2027-01-31', quantidade: 2 }
    ]
  }
}

test('confirmação envia payload validado e chave normalizada ao RPC existente', async () => {
  const { confirmNfeReceipt } = await loadModule()
  const calls = []
  const client = {
    rpc: async (name, args) => {
      calls.push({ name, args })
      return { data: 'receipt-id', error: null }
    }
  }

  const result = await confirmNfeReceipt(client, receiptFixture())

  assert.equal(result, 'receipt-id')
  assert.equal(calls.length, 1)
  assert.equal(calls[0].name, 'erp_confirmar_recebimento_nfe')
  assert.deepEqual(calls[0].args, {
    p_header: { ...receiptFixture().header, chave_acesso: validKey },
    p_items: receiptFixture().items,
    p_lotes: receiptFixture().lots
  })
})

test('confirmação bloqueada por lote inconsistente não chama o RPC', async () => {
  const { confirmNfeReceipt } = await loadModule()
  let calls = 0
  const client = {
    rpc: async () => {
      calls += 1
      return { data: 'receipt-id', error: null }
    }
  }
  const receipt = receiptFixture()
  receipt.lots[0].quantidade = 1

  await assert.rejects(() => confirmNfeReceipt(client, receipt), /lotes/)
  assert.equal(calls, 0)
})

test('confirmação propaga erro do RPC sem apresentar recebimento como concluído', async () => {
  const { confirmNfeReceipt } = await loadModule()
  const failure = new Error('Usuário sem permissão para receber materiais.')
  const client = { rpc: async () => ({ data: null, error: failure }) }

  await assert.rejects(() => confirmNfeReceipt(client, receiptFixture()), error => error === failure)
})

test('confirmação rejeita retorno vazio do RPC em vez de inventar identificador', async () => {
  const { confirmNfeReceipt } = await loadModule()
  const client = { rpc: async () => ({ data: null, error: null }) }

  await assert.rejects(() => confirmNfeReceipt(client, receiptFixture()), /não retornou/)
})

