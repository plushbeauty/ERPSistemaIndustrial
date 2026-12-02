/*
@REVISAO: REV-SINO-SETOR-COMPLETO-20261129-04
@DATA_REVISAO: 2026-11-29
@ALTERACOES: contexto tenant/setor validado, filtro de período, Realtime restrito, atualização serializada, troca segura de sessão e leitura confirmada antes da navegação.
@STATUS_APROVACAO: PENDENTE_VALIDACAO
*/
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Bell, Check, ExternalLink, X } from 'lucide-react'
import { supabase } from '../../lib/supabaseClient'
import { fetchCompleteRows } from '../../lib/fetchCompleteRows'
import { relogioDoServidor } from '../../lib/serverClock'
import {
  buildNotificationView,
  confirmNotificationRead,
  createRefreshCoordinator,
  createRequestGate,
  notificationRealtimeFilter,
  resolveNotificationContext,
  type NotificationPeriod,
  type NotificationProfile,
  type Sector,
  type SectorNotification,
} from '../../lib/sectorNotifications'

type Notification = SectorNotification

const dateLabel = (value: string) => new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
}).format(new Date(value))

const PERIOD_LABELS: Array<{ value: NotificationPeriod; label: string }> = [
  { value: '24h', label: 'Últimas 24 horas' },
  { value: '7d', label: 'Últimos 7 dias' },
  { value: '30d', label: 'Últimos 30 dias' },
  { value: 'all', label: 'Todas as ativas' },
]

export default function NotificacoesSetorBell({ onNavigate }: { onNavigate: (route: string) => void }) {
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState<Notification[]>([])
  const [company, setCompany] = useState('')
  const [sector, setSector] = useState<Sector | null>(null)
  const [serverNow, setServerNow] = useState<Date | null>(null)
  const [period, setPeriod] = useState<NotificationPeriod>('all')
  const [error, setError] = useState('')
  const [realtimeError, setRealtimeError] = useState('')
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const [visibleLimit, setVisibleLimit] = useState(100)
  const [channelSuffix] = useState(() => globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2))
  const [requestGate] = useState(() => createRequestGate())
  const notificationRef = useRef<HTMLDivElement>(null)
  const notificationTriggerRef = useRef<HTMLButtonElement>(null)
  const mountedRef = useRef(false)
  const authUserRef = useRef<string | null>(null)
  const authVersionRef = useRef(0)

  const clearNotificationState = useCallback(() => {
    setItems([])
    setCompany('')
    setSector(null)
    setServerNow(null)
    setError('')
    setRealtimeError('')
    setLoading(false)
    setBusy(null)
  }, [])

  const closeNotifications = useCallback((returnFocus = true) => {
    setOpen(false)
    if (returnFocus) window.requestAnimationFrame(() => notificationTriggerRef.current?.focus())
  }, [])

  const load = useCallback(async () => {
    if (!mountedRef.current) return
    const request = requestGate.begin()
    let contextResolved = false
    setLoading(true)
    try {
      const auth = await supabase.auth.getUser()
      if (!mountedRef.current || !requestGate.isCurrent(request)) return
      if (auth.error) {
        clearNotificationState()
        setOpen(false)
        setError('Sessão encerrada ou inválida. Entre novamente para ver as notificações.')
        return
      }
      if (!auth.data.user) {
        clearNotificationState()
        setOpen(false)
        return
      }
      const result = await supabase.from('erp_usuarios')
        .select('empresa_id,perfil,erp_setores(codigo,nome)')
        .eq('auth_user_id', auth.data.user.id)
        .eq('ativo', true)
        .is('deleted_at', null)
        .maybeSingle<NotificationProfile>()
      if (!mountedRef.current || !requestGate.isCurrent(request)) return
      if (result.error) throw result.error
      if (!result.data) {
        clearNotificationState()
        throw new Error('Cadastro do usuário não encontrado.')
      }
      const context = resolveNotificationContext(result.data)
      if (!context.ok) {
        clearNotificationState()
        setError(context.error)
        return
      }
      contextResolved = true
      setCompany(context.companyId)
      setSector(context.sector)

      const clock = await relogioDoServidor()
      if (!mountedRef.current || !requestGate.isCurrent(request)) return
      const agora = clock.agora
      if (!agora) throw new Error(clock.aviso || 'Relógio do servidor indisponível.')
      const active = await fetchCompleteRows<Notification>((from, to) => supabase
        .from('erp_notificacoes_setor')
        .select('id,empresa_id,setor_origem,setor_destino,titulo,mensagem,referencia_tipo,referencia_id,rota_destino,lida,lida_em,created_at,expira_em', { count: 'exact' })
        .eq('empresa_id', context.companyId)
        .eq('setor_destino', context.sector)
        .gt('expira_em', agora.toISOString())
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .range(from, to))
      if (!mountedRef.current || !requestGate.isCurrent(request)) return
      if (!active.complete) throw new Error(active.error || 'A lista de notificações ficou parcial.')

      setItems(active.data.filter((item) => item.empresa_id === context.companyId && item.setor_destino === context.sector))
      setServerNow(agora)
      setError('')
    } catch (cause) {
      if (!mountedRef.current || !requestGate.isCurrent(request)) return
      setItems([])
      if (!contextResolved) {
        setCompany('')
        setSector(null)
        setServerNow(null)
      }
      setError(cause instanceof Error ? cause.message : 'Não foi possível carregar as notificações.')
    } finally {
      if (mountedRef.current && requestGate.isCurrent(request)) setLoading(false)
    }
  }, [clearNotificationState, requestGate])

  const refreshCoordinator = useMemo(() => createRefreshCoordinator(load), [load])
  const refresh = refreshCoordinator.refresh

  useEffect(() => {
    mountedRef.current = true
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const userId = session?.user.id ?? null
      if (authUserRef.current === userId) return
      authUserRef.current = userId
      authVersionRef.current += 1
      requestGate.invalidate()
      if (!session?.user) {
        clearNotificationState()
        setOpen(false)
        return
      }
      clearNotificationState()
      setOpen(false)
      void refresh()
    })
    return () => {
      mountedRef.current = false
      authUserRef.current = null
      authVersionRef.current += 1
      requestGate.invalidate()
      subscription.unsubscribe()
    }
  }, [clearNotificationState, refresh, requestGate])

  useEffect(() => {
    if (!company) return
    const timer = window.setInterval(() => void refresh(), 30000)
    return () => window.clearInterval(timer)
  }, [company, refresh])

  useEffect(() => {
    if (!company || !sector) return
    let active = true
    setRealtimeError('')
    const channel = supabase
      .channel(`erp-notificacoes-setor-${channelSuffix}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'erp_notificacoes_setor',
        filter: notificationRealtimeFilter(company, sector),
      }, () => void refresh())
      .subscribe((status) => {
        if (!active) return
        if (status === 'SUBSCRIBED') setRealtimeError('')
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          setRealtimeError('Tempo real indisponível. A atualização automática continua ativa.')
        }
      })
    return () => {
      active = false
      void supabase.removeChannel(channel)
    }
  }, [channelSuffix, company, refresh, sector])

  useEffect(() => {
    if (!open) return
    notificationRef.current?.querySelector<HTMLButtonElement>('button[aria-label="Fechar notificações"]')?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeNotifications()
    }
    const onPointerDown = (event: MouseEvent) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) closeNotifications(false)
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('mousedown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('mousedown', onPointerDown)
    }
  }, [closeNotifications, open])

  const view = company && sector && serverNow
    ? buildNotificationView({ items, companyId: company, sector, period, now: serverNow })
    : { items: [], unread: 0, totalActive: 0 }
  const unread = view.unread

  const openItem = async (item: Notification) => {
    if (busy) return
    if (!company || !sector) {
      setError('Contexto de empresa e setor indisponível. Atualize as notificações.')
      return
    }
    const navigationAuthVersion = authVersionRef.current
    setBusy(item.id)
    setError('')
    try {
      if (!item.lida) {
        const clock = await relogioDoServidor()
        if (!clock.agora) throw new Error(clock.aviso || 'Relógio do servidor indisponível.')
        const readAt = clock.agora.toISOString()
        await confirmNotificationRead({ item, companyId: company, sector, readAt }, (confirmedAt) => supabase
          .from('erp_notificacoes_setor')
          .update({ lida: true, lida_em: confirmedAt })
          .eq('id', item.id)
          .eq('empresa_id', company)
          .eq('setor_destino', sector)
          .select('id,empresa_id,setor_destino,lida,lida_em'))
        if (!mountedRef.current || authVersionRef.current !== navigationAuthVersion) return
        setItems((current) => current.map((row) => row.id === item.id ? { ...row, lida: true, lida_em: readAt } : row))
      }
      if (!mountedRef.current || authVersionRef.current !== navigationAuthVersion) return
      closeNotifications()
      if (item.rota_destino) onNavigate(item.rota_destino)
    } catch (cause) {
      if (mountedRef.current && authVersionRef.current === navigationAuthVersion) {
        setError(cause instanceof Error ? cause.message : 'Não foi possível abrir a notificação.')
      }
    } finally {
      if (mountedRef.current && authVersionRef.current === navigationAuthVersion) setBusy(null)
    }
  }

  const visible = view.items.slice(0, visibleLimit)
  return <div className="erp-sector-notification" ref={notificationRef}>
    <span className="erp-sector-notification-live" aria-live="polite">{unread} notificações não lidas</span>
    <button
      ref={notificationTriggerRef}
      type="button"
      className="erp-sector-notification-trigger"
      aria-label={`Notificações do setor${sector ? ` ${sector}` : ''}: ${unread} não lidas`}
      aria-controls="erp-sector-notification-panel"
      aria-haspopup="dialog"
      aria-expanded={open}
      onClick={() => setOpen((value) => !value)}
    >
      <Bell size={17}/>
      {unread > 0 && <span className="erp-sector-notification-count" aria-hidden="true">{unread > 99 ? '99+' : unread}</span>}
    </button>
    {open && <section id="erp-sector-notification-panel" className="erp-sector-notification-panel" role="dialog" aria-label="Notificações do setor" aria-modal="false" aria-busy={loading}>
      <header>
        <div><strong>Notificações</strong><small>{sector || 'Setor não identificado'} · notificações ativas</small></div>
        <button type="button" onClick={() => closeNotifications()} aria-label="Fechar notificações"><X size={16}/></button>
      </header>
      <div className="erp-sector-notification-filter">
        <label htmlFor="erp-sector-notification-period">Período</label>
        <select
          id="erp-sector-notification-period"
          value={period}
          onChange={(event) => {
            setPeriod(event.target.value as NotificationPeriod)
            setVisibleLimit(100)
          }}
        >
          {PERIOD_LABELS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      </div>
      {error && <p className="erp-sector-notification-error" role="alert">{error}</p>}
      {!error && realtimeError && <p className="erp-sector-notification-status" role="status">{realtimeError}</p>}
      <div className="erp-sector-notification-list">
        {loading && view.items.length === 0 && !error && <p className="erp-sector-notification-empty">Carregando notificações…</p>}
        {!loading && visible.length === 0 && !error && <p className="erp-sector-notification-empty">Nenhuma notificação ativa no período selecionado.</p>}
        {visible.map((item) => <button
          type="button"
          key={item.id}
          disabled={busy !== null}
          aria-busy={busy === item.id}
          onClick={() => void openItem(item)}
          className={'erp-sector-notification-item ' + (item.lida ? 'is-read' : 'is-unread')}
        >
          <span className="erp-sector-notification-item-icon">{item.lida ? <Check size={14}/> : <i/>}</span>
          <span className="erp-sector-notification-item-body">
            <strong>{item.titulo}</strong>
            <span>{item.mensagem}</span>
            <small>{item.setor_origem} · {dateLabel(item.created_at)}{busy === item.id ? ' · confirmando leitura…' : ''}</small>
          </span>
          {item.rota_destino && <ExternalLink size={13}/>}
        </button>)}
        {visible.length < view.items.length && <button type="button" className="erp-sector-notification-more" onClick={() => setVisibleLimit((value) => value + 100)}>Mostrar mais notificações</button>}
      </div>
      <footer>
        <span>{unread} não lida(s) · {view.items.length} no período</span>
        <button type="button" onClick={() => void refresh()} disabled={loading}>{loading ? 'Atualizando…' : 'Atualizar'}</button>
      </footer>
    </section>}
  </div>
}

