/*
@REVISAO: REV-NFE-RECEBIMENTO-20261129-01
@DATA_REVISAO: 2026-11-29
@ALTERACOES: centraliza validação do payload e chamada do RPC transacional de recebimento.
@STATUS_APROVACAO: PENDENTE_VALIDACAO
*/
import type { SupabaseClient } from '@supabase/supabase-js'
import { prepareNfeReceipt, type NfeReceiptPayload } from './nfeXml'

export async function confirmNfeReceipt(
  client: Pick<SupabaseClient, 'rpc'>,
  receipt: NfeReceiptPayload,
): Promise<string> {
  const payload = prepareNfeReceipt(receipt)
  const { data, error } = await client.rpc('erp_confirmar_recebimento_nfe', {
    p_header: payload.header,
    p_items: payload.items,
    p_lotes: payload.lots,
  })
  if (error) throw error
  if (!data) throw new Error('O banco não retornou o número do recebimento.')
  return String(data)
}

