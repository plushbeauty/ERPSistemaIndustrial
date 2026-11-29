/**
 * @DATA_REVISAO_APROVACAO: 2026-11-29
 * @REVISAO: REV-AJUDA-CONTEXTUAL-CANONICA-20261129-01
 * @ALTERACOES: loader de testes para imports TypeScript compatíveis com Vite.
 * @STATUS_APROVACAO: PENDENTE_VALIDACAO
 */
import { readFile } from 'node:fs/promises'
import { stripTypeScriptTypes } from 'node:module'

export async function resolve(specifier, context, nextResolve) {
  try {
    return await nextResolve(specifier, context)
  } catch (error) {
    if (!specifier.startsWith('.') || error?.code !== 'ERR_MODULE_NOT_FOUND') throw error
    for (const suffix of ['.ts', '.tsx', '/index.ts']) {
      try {
        return await nextResolve(specifier + suffix, context)
      } catch (candidateError) {
        if (candidateError?.code !== 'ERR_MODULE_NOT_FOUND') throw candidateError
      }
    }
    throw error
  }
}

export async function load(url, context, nextLoad) {
  if (!url.endsWith('.ts')) return nextLoad(url, context)
  const source = await readFile(new URL(url), 'utf8')
  return {
    format: 'module',
    source: stripTypeScriptTypes(source, { mode: 'strip' }),
    shortCircuit: true,
  }
}

