/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-02
 * @REVISAO: REV-FISCAL-ANO-FECHADO-20261202-01
 * Operações de exercício fiscal com tenant explícito e sem reabertura via upsert.
 */
import type { SupabaseClient } from '@supabase/supabase-js'

export async function openFiscalYear(
  client: SupabaseClient,
  empresaId: string,
  ano: number,
  serverDate: Date,
): Promise<void> {
  if (!empresaId) throw new Error('Empresa da sessão não identificada.')
  if (!Number.isInteger(ano) || ano < 2000 || ano > 2100) throw new Error('Ano fiscal inválido.')
  if (!Number.isFinite(serverDate.getTime())) throw new Error('Data do servidor inválida.')

  const result = await client.from('erp_anos_fiscais').insert({
    empresa_id: empresaId,
    ano,
    status: 'ABERTO',
    data_abertura: serverDate.toISOString().slice(0, 10),
    data_fechamento: null,
  })
  if (result.error?.code === '23505') {
    throw new Error('Este exercício já existe. Exercícios existentes não são reabertos por esta operação.')
  }
  if (result.error) throw new Error(result.error.message)
}

export async function closeFiscalYear(
  client: SupabaseClient,
  empresaId: string,
  id: string,
  serverDate: Date,
): Promise<boolean> {
  if (!empresaId || !id) throw new Error('Empresa ou exercício não identificado.')
  if (!Number.isFinite(serverDate.getTime())) throw new Error('Data do servidor inválida.')

  const result = await client.from('erp_anos_fiscais')
    .update({ status: 'FECHADO', data_fechamento: serverDate.toISOString().slice(0, 10) })
    .eq('id', id)
    .eq('empresa_id', empresaId)
    .eq('status', 'ABERTO')
    .select('id')
    .maybeSingle()

  if (result.error) throw new Error(result.error.message)
  return Boolean(result.data?.id)
}
