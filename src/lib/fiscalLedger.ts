import { supabase } from './supabaseClient'
type SupabaseClient = typeof supabase
export type FiscalLedgerRow = { id: string; documento: string | null; descricao: string; debito: number; credito: number; criado_em: string }
export async function loadFiscalLedger(client: SupabaseClient, empresaId: string, accountId: string): Promise<{ rows: FiscalLedgerRow[]; balance: number }> {
  if (!empresaId || !accountId) throw new Error('Empresa e conta bancária são obrigatórias para consultar o razão.')
  const [ledger, balance] = await Promise.all([
    client.from('erp_fiscal_razao_lancamentos').select('id,documento,descricao,debito,credito,criado_em').eq('empresa_id', empresaId).eq('conta_bancaria_id', accountId).order('criado_em', { ascending: false }).limit(100),
    client.rpc('erp_fiscal_saldo_razao', { p_conta_id: accountId }),
  ])
  if (ledger.error) throw ledger.error
  if (balance.error) throw balance.error
  return { rows: (ledger.data ?? []) as FiscalLedgerRow[], balance: Number(balance.data ?? 0) }
}
