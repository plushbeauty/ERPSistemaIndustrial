import type { SupabaseClient } from '@supabase/supabase-js'

export type FiscalLedgerRow = {
  id: string
  documento: string | null
  descricao: string
  debito: number
  credito: number
  criado_em: string
}

export type FiscalLedgerResult = {
  rows: FiscalLedgerRow[]
  balance: number
}

/**
 * Carrega os 100 movimentos mais recentes e solicita ao banco o saldo integral.
 * Recebe o cliente Supabase do chamador para manter a injeção de dependência do serviço.
 * O saldo não é recalculado a partir da grade limitada.
 */
export async function loadFiscalLedger(
  client: SupabaseClient,
  empresaId: string,
  contaId: string,
): Promise<FiscalLedgerResult> {
  if (!empresaId || !contaId) {
    throw new Error('Empresa e conta bancária são obrigatórias para consultar o razão.')
  }

  const [ledgerResult, balanceResult] = await Promise.all([
    client
      .from('erp_fiscal_razao_lancamentos')
      .select('id,documento,descricao,debito,credito,criado_em')
      .eq('empresa_id', empresaId)
      .eq('conta_bancaria_id', contaId)
      .order('criado_em', { ascending: false })
      .limit(100),
    client.rpc('erp_fiscal_saldo_razao', { p_conta_id: contaId }),
  ])

  if (ledgerResult.error) throw ledgerResult.error
  if (balanceResult.error) throw balanceResult.error

  return {
    rows: (ledgerResult.data ?? []) as FiscalLedgerRow[],
    balance: Number(balanceResult.data ?? 0),
  }
}
