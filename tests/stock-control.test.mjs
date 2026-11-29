/*
@REVISAO: REV-ESTOQUE-CONTROLE-TESTES-20261129-01
@DATA_REVISAO: 2026-11-29
@ALTERACOES: protege filtros, período, classificação e indicadores do Controle de Estoque com dados reais.
@STATUS_APROVACAO: PENDENTE_VALIDACAO
*/
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { test } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'

const root = fileURLToPath(new URL('..', import.meta.url))
const modulePath = path.join(root, 'src', 'lib', 'stockControl.ts')

async function loadModule() {
  assert.ok(existsSync(modulePath), 'módulo de indicadores e filtros do estoque ainda não existe')
  return import(pathToFileURL(modulePath).href)
}

const products = [
  { id: 'p1', codigo: 'PRD-001', nome: 'Bomba Centrífuga 3HP', categoria: 'Produto Acabado', estoque_atual: 12, ponto_reposicao: 5, unidade: 'UN' },
  { id: 'p2', codigo: 'PRD-002', nome: 'Motor Elétrico 2HP', categoria: 'Produto Acabado', estoque_atual: 3, ponto_reposicao: 4, unidade: 'UN' },
  { id: 'p3', codigo: 'MP-003', nome: 'Chapa de Aço', categoria: 'Matéria-Prima', estoque_atual: 0, ponto_reposicao: 0, unidade: 'KG' },
]

const movements = [
  { id: 'm1', produto_id: 'p1', tipo: 'entrada', quantidade: 8, origem: 'Compra', documento: 'NF-1', observacao: 'Recebimento', created_at: '2026-11-01T12:00:00' },
  { id: 'm2', produto_id: 'p2', tipo: 'saida', quantidade: 2, origem: 'Venda', documento: 'PED-2', observacao: 'Expedição', created_at: '2026-11-30T12:00:00' },
  { id: 'm3', produto_id: 'p1', tipo: 'saida', quantidade: 1, origem: 'Produção', documento: 'OP-3', observacao: 'Consumo', created_at: '2026-12-01T12:00:00' },
]

test('classifica saldo sem presumir reposição quando o mínimo não foi cadastrado', async () => {
  const { resolveStockStatus } = await loadModule()

  assert.equal(resolveStockStatus(products[0]).code, 'DISPONIVEL')
  assert.equal(resolveStockStatus(products[1]).code, 'REPOR')
  assert.equal(resolveStockStatus(products[2]).code, 'SEM_ESTOQUE')
  assert.equal(resolveStockStatus({ ...products[0], ponto_reposicao: 0 }).code, 'DISPONIVEL')
})

test('filtra produtos por termo e categoria normalizada sem depender de caixa ou acento', async () => {
  const { filterStockProducts } = await loadModule()

  assert.deepEqual(filterStockProducts(products, { query: 'CENTRIFUGA', category: 'todos' }).map(row => row.id), ['p1'])
  assert.deepEqual(filterStockProducts(products, { query: '', category: 'materia-prima' }).map(row => row.id), ['p3'])
  assert.deepEqual(filterStockProducts(products, { query: '', category: 'produto-acabado' }).map(row => row.id), ['p1', 'p2'])
  assert.deepEqual(filterStockProducts(products, { query: 'inexistente', category: 'todos' }), [])
})

test('aplica período inclusivo e pesquisa no histórico sem misturar movimentos fora do intervalo', async () => {
  const { filterStockMovements } = await loadModule()

  const rows = filterStockMovements(products, movements, { query: '', from: '2026-11-01', to: '2026-11-30' })
  assert.deepEqual(rows.map(row => row.id), ['m1', 'm2'])
  assert.deepEqual(filterStockMovements(products, movements, { query: 'expedicao', from: '2026-11-01', to: '2026-11-30' }).map(row => row.id), ['m2'])
  assert.deepEqual(filterStockMovements(products, movements, { query: '', from: '', to: '' }).map(row => row.id), ['m1', 'm2', 'm3'])
})

test('calcula KPIs somente com registros carregados e explica a soma de unidades heterogêneas', async () => {
  const { summarizeStock } = await loadModule()

  assert.deepEqual(summarizeStock(products, movements, { from: '2026-11-01', to: '2026-11-30' }), {
    saldoTotal: 15,
    abaixoMinimo: 1,
    semEstoque: 1,
    movimentacoes: 2,
    unidadesMistas: true,
  })
  assert.deepEqual(summarizeStock([], [], { from: '', to: '' }), {
    saldoTotal: 0,
    abaixoMinimo: 0,
    semEstoque: 0,
    movimentacoes: 0,
    unidadesMistas: false,
  })
})

