import { supabase } from './supabaseClient'
type SupabaseClient = typeof supabase
const asDate = (value: Date) => {
  if (!(value instanceof Date) || !Number.isFinite(value.getTime())) throw new Error('Data de referência do servidor inválida.')
  return value.toISOString().slice(0, 10)
}
export async function openFiscalYear(client: SupabaseClient, empresaId: string, year: number, serverDate: Date): Promise<void> {
  if (!empresaId) throw new Error('Empresa não identificada.')
  if (!Number.isInteger(year) || year < 2000 || year > 2100) throw new Error('Informe um exercício entre 2000 e 2100.')
  const existing = await client.from('erp_anos_fiscais').select('id,status').eq('empresa_id', empresaId).eq('ano', year).maybeSingle()
  if (existing.error) throw existing.error
  if (existing.data) throw new Error(existing.data.status === 'FECHADO' ? 'Este exercício já está fechado. A reabertura exige procedimento contábil autorizado.' : 'Este exercício fiscal já está cadastrado.')
  const inserted = await client.from('erp_anos_fiscais').insert({ empresa_id: empresaId, ano: year, status: 'ABERTO', data_abertura: asDate(serverDate) }).select('id').maybeSingle()
  if (inserted.error) throw inserted.error
  if (!inserted.data?.id) throw new Error('O banco não confirmou a abertura do exercício fiscal.')
}
export async function closeFiscalYear(client: SupabaseClient, empresaId: string, yearId: string, serverDate: Date): Promise<boolean> {
  if (!empresaId || !yearId) throw new Error('Empresa ou exercício não identificado.')
  const updated = await client.from('erp_anos_fiscais').update({ status: 'FECHADO', data_fechamento: asDate(serverDate) }).eq('id', yearId).eq('empresa_id', empresaId).eq('status', 'ABERTO').select('id').maybeSingle()
  if (updated.error) throw updated.error
  return Boolean(updated.data?.id)
}
