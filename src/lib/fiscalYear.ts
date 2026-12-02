import type { SupabaseClient } from '@supabase/supabase-js'

export type FiscalYearRow = {
  id: string
  ano: number
  status: 'ABERTO' | 'FECHADO'
  data_abertura: string
  data_fechamento: string | null
}

const isoDate = (date: Date) => date.toISOString().slice(0, 10)

export async function openFiscalYear(
  client: SupabaseClient,
  empresaId: string,
  ano: number,
  serverDate: Date,
): Promise<void> {
  if (!empresaId) throw new Error('Empresa ativa obrigatória.')
  if (!Number.isInteger(ano) || ano < 2000 || ano > 2100) throw new Error('Informe um exercício entre 2000 e 2100.')

  const existing = await client
    .from('erp_anos_fiscais')
    .select('id,status')
    .eq('empresa_id', empresaId)
    .eq('ano', ano)
    .maybeSingle()
  if (existing.error) throw existing.error
  if (existing.data) throw new Error('O exercício já existe. Esta rotina não reabre exercícios existentes.')

  const inserted = await client
    .from('erp_anos_fiscais')
    .insert({
      empresa_id: empresaId,
      ano,
      status: 'ABERTO',
      data_abertura: isoDate(serverDate),
      data_fechamento: null,
    })
  if (inserted.error) throw inserted.error
}

export async function closeFiscalYear(
  client: SupabaseClient,
  empresaId: string,
  id: string,
  serverDate: Date,
): Promise<boolean> {
  if (!empresaId || !id) return false

  const updated = await client
    .from('erp_anos_fiscais')
    .update({ status: 'FECHADO', data_fechamento: isoDate(serverDate) })
    .eq('empresa_id', empresaId)
    .eq('id', id)
    .eq('status', 'ABERTO')
    .select('id')
    .maybeSingle()
  if (updated.error) throw updated.error
  return Boolean(updated.data?.id)
}
