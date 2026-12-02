/**
 * @DATA_REVISAO_APROVACAO: 2026-11-29
 * @REVISAO: REV-DASHBOARD-PAGINACAO-COMPLETA-20261129-01
 * @ALTERACOES: paginação Supabase com count exact e bloqueio explícito de cobertura parcial.
 * @STATUS_APROVACAO: PENDENTE_VALIDACAO
 */

export type PageResponse<T> = {
  data: T[] | null
  error: { message: string } | null
  count: number | null
}

export type CompleteRows<T> = {
  data: T[]
  count: number
  complete: boolean
  error: string | null
}

const PAGE_SIZE = 1000
const MAX_PAGES = 100

export async function fetchCompleteRows<T>(
  fetchPage: (from: number, to: number) => PromiseLike<PageResponse<T>>,
): Promise<CompleteRows<T>> {
  const rows: T[] = []
  let expected: number | null = null

  for (let page = 0; page < MAX_PAGES; page++) {
    const response = await fetchPage(rows.length, rows.length + PAGE_SIZE - 1)
    if (response.error) {
      return { data: rows, count: expected ?? rows.length, complete: false, error: response.error.message }
    }
    if (page === 0) expected = response.count
    rows.push(...(response.data ?? []))
    if (expected !== null && rows.length >= expected) break
    if ((response.data ?? []).length < PAGE_SIZE) break
  }

  if (expected === null || rows.length !== expected) {
    return {
      data: rows,
      count: expected ?? rows.length,
      complete: false,
      error: expected === null
        ? 'A contagem exata não foi devolvida; a carga foi marcada como parcial.'
        : 'A contagem exata ou o limite de paginação não corresponde à cobertura integral.',
    }
  }

  return { data: rows, count: expected, complete: true, error: null }
}

