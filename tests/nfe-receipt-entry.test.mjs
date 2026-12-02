/*
@REVISAO: REV-NFE-CHAVE-TESTES-20261129-04
@DATA_REVISAO: 2026-11-29
@ALTERACOES: remove asserções textuais de rotas e componentes; mantém apenas comportamento real da chave NF-e.
@STATUS_APROVACAO: PENDENTE_VALIDACAO
*/
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { test } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'

const root = fileURLToPath(new URL('..', import.meta.url))
const helperPath = path.join(root, 'src', 'lib', 'nfeAccessKey.ts')
const validKey = '35260112345678000189550010000001231234567894'

async function loadHelper() {
  assert.ok(existsSync(helperPath), 'helper de validação da chave NF-e ainda não existe')
  return import(pathToFileURL(helperPath).href)
}

test('normalização da chave NF-e preserva zeros e remove apenas formatação', async () => {
  const { normalizeNfeAccessKey } = await loadHelper()

  assert.equal(
    normalizeNfeAccessKey('3526 0112-3456.7800/0189-5500 1000 0001 2312 3456 7894'),
    validKey,
  )
  assert.equal(normalizeNfeAccessKey('  ' + validKey + '  '), validKey)
  assert.equal(normalizeNfeAccessKey(''), '')
  assert.equal(normalizeNfeAccessKey('NF-e 123'), '123')
})

test('validação da chave NF-e aceita os 44 dígitos com dígito verificador correto', async () => {
  const { isValidNfeAccessKey } = await loadHelper()

  assert.equal(isValidNfeAccessKey(validKey), true)
  assert.equal(isValidNfeAccessKey(' ' + validKey + '  '), true)
})

test('validação da chave NF-e rejeita tamanho, conteúdo e dígito verificador inválidos', async () => {
  const { isValidNfeAccessKey } = await loadHelper()

  assert.equal(isValidNfeAccessKey(''), false)
  assert.equal(isValidNfeAccessKey(validKey.slice(0, 43)), false)
  assert.equal(isValidNfeAccessKey(validKey + '0'), false)
  assert.equal(isValidNfeAccessKey(validKey.slice(0, 43) + '5'), false)
  assert.equal(isValidNfeAccessKey(validKey.slice(0, 43) + 'A'), false)
})

