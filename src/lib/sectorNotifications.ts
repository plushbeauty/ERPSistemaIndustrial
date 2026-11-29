/*
@REVISAO: REV-SINO-SETOR-CONTRATO-20261129-01
@DATA_REVISAO: 2026-11-29
@ALTERACOES: concentra contexto, filtro, isolamento, coordenação e confirmação de leitura do sino.
@STATUS_APROVACAO: PENDENTE_VALIDACAO
*/
export type Sector = 'VENDAS' | 'PCP' | 'COMPRAS' | 'ALMOXARIFADO' | 'SGQ' | 'FINANCEIRO'
export type NotificationPeriod = '24h' | '7d' | '30d' | 'all'

export type SectorNotification = {
  id: string
  empresa_id: string
  setor_origem: Sector
  setor_destino: Sector
  titulo: string
  mensagem: string
  referencia_tipo: string | null
  referencia_id: string | null
  rota_destino: string | null
  lida: boolean
  lida_em: string | null
  created_at: string
  expira_em: string
}

export type NotificationProfile = {
  empresa_id: string | null
  perfil?: string | null
  erp_setores: { codigo?: string | null; nome?: string | null } | { codigo?: string | null; nome?: string | null }[] | null
}

export type NotificationContext =
  | { ok: true; companyId: string; sector: Sector }
  | { ok: false; error: string }

export type ConfirmedNotificationRead = {
  id: string
  empresa_id: string
  setor_destino: Sector
  lida: boolean
  lida_em: string
}

const SECTOR_CODES: Record<string, Sector> = {
  VENDAS: 'VENDAS',
  VDA: 'VENDAS',
  COMERCIAL: 'VENDAS',
  PCP: 'PCP',
  COM: 'COMPRAS',
  COMPRAS: 'COMPRAS',
  ALM: 'ALMOXARIFADO',
  ALMOX: 'ALMOXARIFADO',
  ESTOQUE: 'ALMOXARIFADO',
  QUA: 'SGQ',
  SGQ: 'SGQ',
  FIN: 'FINANCEIRO',
  FINANCEIRO: 'FINANCEIRO',
  FISCAL: 'FINANCEIRO',
}

const SECTOR_NAMES: Array<{ sector: Sector; terms: string[] }> = [
  { sector: 'VENDAS', terms: ['VENDA', 'COMERCIAL'] },
  { sector: 'PCP', terms: ['PCP'] },
  { sector: 'COMPRAS', terms: ['COMPRA'] },
  { sector: 'ALMOXARIFADO', terms: ['ALMOX', 'ESTOQUE'] },
  { sector: 'SGQ', terms: ['QUALIDADE', 'SGQ'] },
  { sector: 'FINANCEIRO', terms: ['FINANCEIRO', 'FISCAL'] },
]

const PERIOD_MS: Record<Exclude<NotificationPeriod, 'all'>, number> = {
  '24h': 24 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
  '30d': 30 * 24 * 60 * 60 * 1000,
}

function normalizeText(value: string | null | undefined): string {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .replace(/\s+/g, ' ')
    .toUpperCase()
}

function sectorOf(row: NotificationProfile['erp_setores']): Sector | null {
  const sectorRow = Array.isArray(row) ? row[0] : row
  if (!sectorRow) return null
  const code = normalizeText(sectorRow.codigo)
  const byCode = SECTOR_CODES[code]
  if (byCode) return byCode
  const name = normalizeText(sectorRow.nome)
  return SECTOR_NAMES.find((entry) => entry.terms.some((term) => name.includes(term)))?.sector ?? null
}

export function resolveNotificationContext(profile: NotificationProfile): NotificationContext {
  const companyId = String(profile.empresa_id ?? '').trim()
  if (!companyId) return { ok: false, error: 'Usuário sem empresa vinculada.' }
  const sector = sectorOf(profile.erp_setores)
  if (!sector) return { ok: false, error: 'Usuário sem setor vinculado.' }
  return { ok: true, companyId, sector }
}

export function buildNotificationView(input: {
  items: SectorNotification[]
  companyId: string
  sector: Sector
  period: NotificationPeriod
  now: Date
}): { items: SectorNotification[]; unread: number; totalActive: number } {
  const nowMs = input.now.getTime()
  if (!Number.isFinite(nowMs)) return { items: [], unread: 0, totalActive: 0 }
  const cutoff = input.period === 'all' ? null : nowMs - PERIOD_MS[input.period]
  const seen = new Set<string>()
  const items = input.items
    .filter((item) => {
      if (item.empresa_id !== input.companyId || item.setor_destino !== input.sector || seen.has(item.id)) return false
      const expiresAt = Date.parse(item.expira_em)
      const createdAt = Date.parse(item.created_at)
      if (!Number.isFinite(expiresAt) || expiresAt <= nowMs || !Number.isFinite(createdAt)) return false
      if (cutoff !== null && createdAt < cutoff) return false
      seen.add(item.id)
      return true
    })
    .sort((left, right) => {
      const byDate = Date.parse(right.created_at) - Date.parse(left.created_at)
      return byDate || (left.id < right.id ? 1 : left.id > right.id ? -1 : 0)
    })
  return { items, unread: items.filter((item) => !item.lida).length, totalActive: items.length }
}

export function notificationRealtimeFilter(companyId: string, sector: Sector): string {
  return `empresa_id=eq.${companyId},setor_destino=eq.${sector}`
}

export function createRefreshCoordinator(refresh: () => Promise<void>): { refresh: () => Promise<void> } {
  let active: Promise<void> | null = null
  let queued = false
  const run = () => {
    if (active) {
      queued = true
      return active
    }
    active = (async () => {
      do {
        queued = false
        await refresh()
      } while (queued)
    })().finally(() => {
      active = null
    })
    return active
  }
  return { refresh: run }
}

export function createRequestGate(): { begin: () => number; invalidate: () => number; isCurrent: (request: number) => boolean } {
  let current = 0
  return {
    begin: () => { current += 1; return current },
    invalidate: () => { current += 1; return current },
    isCurrent: (request: number) => request === current,
  }
}

export async function confirmNotificationRead(input: {
  item: SectorNotification
  companyId: string
  sector: Sector
  readAt: string
}, update: (readAt: string) => PromiseLike<{ data: ConfirmedNotificationRead[] | null; error: { message: string } | null }>): Promise<ConfirmedNotificationRead> {
  const readAtMs = Date.parse(input.readAt)
  if (!Number.isFinite(readAtMs) || Date.parse(input.item.expira_em) <= readAtMs) {
    throw new Error('A notificação expirou antes da confirmação de leitura.')
  }
  const response = await update(input.readAt)
  if (response.error) throw new Error(response.error.message)
  const confirmed = response.data?.length === 1 ? response.data[0] : null
  if (
    !confirmed
    || confirmed.id !== input.item.id
    || confirmed.empresa_id !== input.companyId
    || confirmed.setor_destino !== input.sector
    || confirmed.lida !== true
    || !Number.isFinite(Date.parse(confirmed.lida_em))
    || Date.parse(confirmed.lida_em) !== readAtMs
  ) {
    throw new Error('Não foi possível confirmar a leitura da notificação.')
  }
  return confirmed
}

