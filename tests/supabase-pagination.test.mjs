/*
@REVISAO: REV-DASHBOARD-PAGINACAO-TESTES-20261129-01
@DATA_REVISAO: 2026-11-29
@ALTERACOES: protege cobertura completa, paginação além de mil linhas e preservação parcial em falha.
@STATUS_APROVACAO: PENDENTE_VALIDACAO
*/
import test from 'node:test'
import assert from 'node:assert/strict'
import { fetchCompleteRows } from '../src/lib/fetchCompleteRows.ts'

test('marca uma base pequena como completa quando count exact corresponde', async () => {
  const calls = []
  const result = await fetchCompleteRows(async (from, to) => {
    calls.push([from, to])
    return { data: [{ id: 1 }, { id: 2 }], count: 2, error: null }
  })

  assert.equal(result.complete, true)
  assert.equal(result.error, null)
  assert.equal(result.count, 2)
  assert.deepEqual(result.data, [{ id: 1 }, { id: 2 }])
  assert.deepEqual(calls, [[0, 999]])
})

test('pagina além de mil linhas sem perder cobertura', async () => {
  const rows = Array.from({ length: 1001 }, (_, index) => ({ id: index + 1 }))
  const calls = []
  const result = await fetchCompleteRows(async (from, to) => {
    calls.push([from, to])
    return { data: rows.slice(from, to + 1), count: rows.length, error: null }
  })

  assert.equal(result.complete, true)
  assert.equal(result.error, null)
  assert.equal(result.data.length, 1001)
  assert.deepEqual(calls, [[0, 999], [1000, 1999]])
})

test('preserve as linhas lidas e sinalize falha de uma página', async () => {
  const firstPage = Array.from({ length: 1000 }, (_, index) => ({ id: index + 1 }))
  const result = await fetchCompleteRows(async (from) => from === 0
    ? { data: firstPage, count: 1001, error: null }
    : { data: null, count: 1001, error: { message: 'falha de leitura' } })

  assert.equal(result.complete, false)
  assert.equal(result.error, 'falha de leitura')
  assert.deepEqual(result.data, firstPage)
})

