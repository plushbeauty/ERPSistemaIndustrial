/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-11-30
 * @REVISAO: REV-PCP-TERMINAL-OPERADOR-20261130-01 — removido título duplicado no shell, estados de conexão com contraste adequado e altura adaptada ao espaço de trabalho.
 * @STATUS_APROVACAO: FILA OFFLINE, ESCOPO DE EMPRESA E APONTAMENTO OPERACIONAL PRESERVADOS.
  * @REVISAO: REV-REFERENCIA-TELAS-20261130-01 — revisão visual transversal aplicada ao padrão azul, densidade e barra do sistema em 2026-11-30.
*/
import { useCallback, useEffect, useState } from 'react'
import { CheckCircle, CloudOff, LogOut, RefreshCw, ShieldAlert, Wifi } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import { relogioDoServidor } from '../lib/serverClock'
import {
  criarApontamentoPendente,
  enviarApontamento,
  lerFila,
  removerDaFila,
  resolverEscopo,
  salvarNaFila,
  type PcpTabletScope,
  type PendingApontamento,
} from '../lib/pcpTabletApontamento'
import { cn } from '../utils/cn'
import '../styles/synqra-premium.css'

type OP = {
  id: string
  numero_op: number
  produto_id: string | null
  maquina_id: string | null
  quantidade_planejada: number
}

type LoadState = 'loading' | 'success' | 'empty' | 'error'

function networkFailure(error: unknown): boolean {
  if (!navigator.onLine) return true
  if (error instanceof TypeError) return true
  if (typeof error !== 'object' || error === null || !('code' in error)) return false
  const code = String(error.code)
  return code.startsWith('08') || code === 'PGRST000' || code === 'PGRST001' || code === 'PGRST003'
}

function tenantIdFromRpc(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

export default function PCPTabletOperador() {
  const [ops, setOps] = useState<OP[]>([])
  const [opId, setOpId] = useState('')
  const [found, setFound] = useState(0)
  const [defects, setDefects] = useState(0)
  const [reason, setReason] = useState('')
  const [instrument, setInstrument] = useState('')
  const [instrumentValid, setInstrumentValid] = useState(false)
  const [blocked, setBlocked] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [online, setOnline] = useState(navigator.onLine)
  const [scope, setScope] = useState<PcpTabletScope | null>(null)
  const [pendingCount, setPendingCount] = useState(0)
  const [loadState, setLoadState] = useState<LoadState>('loading')
  const [loadError, setLoadError] = useState('')

  const load = useCallback(async () => {
    setLoadState('loading')
    setLoadError('')
    setScope(null)
    setOps([])
    setOpId('')
    setPendingCount(0)

    try {
      const currentScope = await resolverEscopo(supabase)
      const empresaId = currentScope.empresaId
      setScope(currentScope)
      setPendingCount(lerFila(localStorage, currentScope).length)

      const result = await supabase
        .from('erp_ordens_producao')
        .select('id,numero_op,produto_id,maquina_id,quantidade_planejada')
        .eq('empresa_id', empresaId)
        .in('status', ['pendente', 'EM_EXECUCAO', 'EM_PRODUCAO', 'em_execucao'])
        .order('numero_op', { ascending: false })
        .limit(200)

      if (result.error) throw result.error

      const rows = (result.data ?? []) as OP[]
      setOps(rows)
      setLoadState(rows.length ? 'success' : 'empty')
    } catch (cause) {
      setLoadState('error')
      setLoadError(cause instanceof Error ? cause.message : 'Falha técnica ao carregar as ordens de produção do Supabase.')
    }
  }, [])

  const syncQueue = useCallback(async () => {
    if (!navigator.onLine || busy) return

    setBusy(true)
    setMessage('Sincronizando apontamentos pendentes…')
    let currentScope: PcpTabletScope | null = null

    try {
      currentScope = await resolverEscopo(supabase)
      setScope(currentScope)
      const queue = lerFila(localStorage, currentScope)
      if (!queue.length) {
        setPendingCount(0)
        setMessage('SUCCESS · Nenhum apontamento pendente para este operador.')
        return
      }

      for (const item of queue) {
        await enviarApontamento(supabase, item, relogioDoServidor)
        removerDaFila(localStorage, currentScope, item.id)
      }
      setPendingCount(lerFila(localStorage, currentScope).length)
      setMessage('SUCCESS · Apontamentos sincronizados com sucesso.')
    } catch (cause) {
      setPendingCount(currentScope ? lerFila(localStorage, currentScope).length : 0)
      setMessage(
        networkFailure(cause)
          ? 'OFFLINE · Conexão instável. O apontamento permanece protegido na fila local.'
          : cause instanceof Error
            ? cause.message
            : 'Falha técnica ao sincronizar apontamentos.',
      )
    } finally {
      setBusy(false)
    }
  }, [busy])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    const handleOnline = () => {
      setOnline(true)
      void syncQueue()
    }
    const handleOffline = () => {
      setOnline(false)
      setMessage('OFFLINE · Novos apontamentos serão protegidos na fila local.')
    }

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [syncQueue])

  useEffect(() => {
    if (online) void syncQueue()
  }, [online, syncQueue])

  const op = ops.find((entry) => entry.id === opId)
  const good = Math.max(0, found - defects)
  const quality = found > 0 ? (good / found) * 100 : 0
  const canSave = !busy && Boolean(scope) && Boolean(op) && found > 0 && (defects === 0 || reason.trim().length > 0) && instrumentValid
  const statusText = online ? 'ONLINE' : 'OFFLINE • FILA LOCAL ATIVA'

  const check = async () => {
    const normalizedInstrument = instrument.trim().toUpperCase()
    setInstrument(normalizedInstrument)

    if (!normalizedInstrument) {
      setInstrumentValid(false)
      setBlocked('TAG do instrumento obrigatória.')
      return false
    }

    try {
      const tenant = await supabase.rpc('erp_current_empresa_id')
      if (tenant.error) throw tenant.error
      const empresaId = tenantIdFromRpc(tenant.data)
      if (!empresaId) throw new Error('Empresa do operador não identificada.')

      const result = await supabase
        .from('erp_equipamentos_medicao')
        .select('status,proxima_calibracao')
        .eq('empresa_id', empresaId)
        .eq('codigo', normalizedInstrument)
        .maybeSingle()

      if (result.error) throw result.error

      const relogio = await relogioDoServidor()
      if (!relogio.agora) throw new Error(relogio.aviso || 'Relógio do servidor indisponível.')
      const expired = Boolean(
        result.data?.proxima_calibracao &&
        new Date(result.data.proxima_calibracao + 'T23:59:59') < relogio.agora,
      )
      const approved = String(result.data?.status ?? '').trim().toUpperCase() === 'APROVADO'
      const valid = Boolean(result.data) && approved && !expired

      setInstrumentValid(valid)
      setBlocked(valid ? '' : 'TAG bloqueada: calibração vencida ou instrumento não aprovado no banco.')
      return valid
    } catch (cause) {
      setInstrumentValid(false)
      setBlocked(cause instanceof Error ? cause.message : 'Falha técnica ao validar a TAG no Supabase.')
      return false
    }
  }

  const save = async () => {
    if (busy) return
    if (!canSave) {
      setMessage('DISABLED · Complete OP, quantidade, refugo, motivo quando aplicável e TAG calibrada antes de gravar.')
      return
    }

    setBusy(true)
    let pendingItem: PendingApontamento | null = null
    let pendingScope: PcpTabletScope | null = null
    try {
      const currentScope = navigator.onLine ? await resolverEscopo(supabase) : scope
      if (!currentScope) throw new Error('Sessão do operador não identificada para proteger o apontamento.')
      pendingScope = currentScope
      setScope(currentScope)

      pendingItem = await criarApontamentoPendente({
        id: crypto.randomUUID(),
        opId,
        found,
        defects,
        reason: reason.trim(),
        instrument: instrument.trim().toUpperCase(),
      }, currentScope, navigator.onLine, relogioDoServidor)

      if (!navigator.onLine) {
        salvarNaFila(localStorage, currentScope, pendingItem)
        setPendingCount(lerFila(localStorage, currentScope).length)
        setMessage('OFFLINE · Apontamento protegido na fila local para sincronização automática.')
        setFound(0)
        setDefects(0)
        setReason('')
        return
      }

      const result = await enviarApontamento(supabase, pendingItem, relogioDoServidor)
      setMessage(
        result.duplicado
          ? 'SUCCESS · Apontamento já registrado; duplicidade bloqueada.'
          : 'SUCCESS · Apontamento gravado no Supabase.',
      )
      setFound(0)
      setDefects(0)
      setReason('')
    } catch (cause) {
      if (networkFailure(cause) && pendingScope && pendingItem) {
        salvarNaFila(localStorage, pendingScope, pendingItem)
        setPendingCount(lerFila(localStorage, pendingScope).length)
        setMessage('OFFLINE · Conexão instável. Apontamento protegido na fila local.')
        setFound(0)
        setDefects(0)
        setReason('')
      } else {
        setMessage(cause instanceof Error ? cause.message : 'Falha técnica ao gravar apontamento.')
      }
    } finally {
      setBusy(false)
    }
  }

  const step = (
    setter: (update: (value: number) => number) => void,
    delta: number,
    max = Number.POSITIVE_INFINITY,
  ) => {
    if (busy) return
    setter((value) => Math.max(0, Math.min(max, value + delta)))
  }

  const statePanel = loadState === 'loading'
    ? <div className="rounded-xl border border-slate-200 bg-white p-5 text-slate-800">LOADING · Carregando OPs reais do Supabase…</div>
    : loadState === 'error'
      ? (
        <div className="rounded-xl border border-rose-500/40 bg-rose-50 p-5 text-rose-800">
          <strong>ERROR · Falha técnica do Supabase</strong>
          <p className="mt-2 break-words text-sm">{loadError}</p>
          <button type="button" onClick={() => void load()} className="mt-4 min-h-[60px] rounded-xl bg-rose-600 px-5 font-black text-white hover:bg-rose-500">
            <RefreshCw className="mr-2 inline" size={18} /> Recarregar OPs
          </button>
        </div>
      )
      : loadState === 'empty'
        ? <div className="rounded-xl border border-amber-500/40 bg-amber-50 p-5 text-amber-800">EMPTY · Nenhuma OP disponível para o operador nesta empresa.</div>
        : <div className="rounded-xl border border-emerald-500/30 bg-emerald-50 p-5 text-emerald-800">SUCCESS · OPs carregadas do banco e isoladas pelo contexto da empresa.</div>

  return (
    <main className="min-h-full bg-[#F5F7FB] p-3 text-slate-900 md:p-5">
      <div className="mx-auto max-w-[1600px]">
        <header className="flex flex-col gap-4 border-b border-slate-200 pb-4 md:flex-row md:items-start md:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <span className={cn(
                'inline-flex min-h-[54px] items-center gap-2 rounded-xl border px-4 text-sm font-black',
                online
                  ? 'border-emerald-500/40 bg-emerald-50 text-emerald-800'
                  : 'border-amber-500/40 bg-amber-50 text-amber-800',
              )}>
                {online ? <Wifi size={18} /> : <CloudOff size={18} />}
                {statusText}
              </span>
              {pendingCount > 0 && (
                <span className="inline-flex min-h-[54px] items-center rounded-xl border border-sky-500/40 bg-[#EEF4FF] px-4 text-sm font-black text-[#1D5FD1]">
                  {pendingCount} pendente{pendingCount === 1 ? '' : 's'}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() => void supabase.auth.signOut().then(() => window.location.replace('/login'))}
            className="inline-flex h-[64px] w-full items-center justify-center rounded-xl bg-red-600 px-5 text-lg font-black text-white shadow-[0_4px_16px_rgba(11,37,69,0.06)] shadow-red-950/40 hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50 md:w-auto"
            aria-label="Sair do terminal tablet"
          >
            <LogOut className="mr-2" size={26} />
            ❌ SAIR DO TERMINAL TABLET
          </button>
        </header>

        <div className="my-5">{statePanel}</div>

        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_8px_30px_rgba(11,37,69,0.08)] md:p-6">
          <label className="block text-sm font-black uppercase tracking-wide text-slate-600">
            Ordem de produção
            <select
              value={opId}
              onChange={(event) => setOpId(event.target.value)}
              disabled={busy || loadState !== 'success'}
              className="mt-2 min-h-[60px] w-full rounded-xl border border-slate-200 bg-[#F5F7FB] px-4 text-lg font-black text-slate-900 outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-400/20 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <option value="">Selecione uma OP real</option>
              {ops.map((entry) => (
                <option key={entry.id} value={entry.id}>OP-{entry.numero_op}</option>
              ))}
            </select>
          </label>
        </section>

        <div className="my-5 grid gap-5 lg:grid-cols-2">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_8px_30px_rgba(11,37,69,0.08)] md:p-6">
            <p className="text-xs font-black uppercase tracking-[0.18em] text-[#1D5FD1]">APONTAMENTO REAL</p>
            <h2 className="mt-1 text-2xl font-black text-slate-900">Produção e refugo</h2>

            <div className="mt-7 space-y-7">
              <div>
                <h3 className="text-sm font-black uppercase tracking-wide text-slate-600">Peças encontradas</h3>
                <div className="mt-3 grid grid-cols-5 gap-2">
                  {[-10, -1].map((delta) => (
                    <button key={delta} type="button" disabled={busy} onClick={() => step(setFound, delta)} className="min-h-[64px] rounded-xl bg-slate-100 text-xl font-black text-slate-900 hover:bg-slate-200 disabled:opacity-40">{delta}</button>
                  ))}
                  <strong className="grid min-h-[64px] place-items-center rounded-xl border border-slate-200 bg-[#F5F7FB] text-4xl tabular-nums text-slate-900">{found}</strong>
                  {[1, 10].map((delta) => (
                    <button key={delta} type="button" disabled={busy} onClick={() => step(setFound, delta)} className="min-h-[64px] rounded-xl bg-[#1D5FD1] text-xl font-black text-white hover:bg-[#174FB3] disabled:opacity-40">+{delta}</button>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-black uppercase tracking-wide text-slate-600">Refugo</h3>
                <div className="mt-3 grid grid-cols-5 gap-2">
                  {[-10, -1].map((delta) => (
                    <button key={delta} type="button" disabled={busy} onClick={() => step(setDefects, delta, found)} className="min-h-[64px] rounded-xl bg-slate-100 text-xl font-black text-slate-900 hover:bg-slate-200 disabled:opacity-40">{delta}</button>
                  ))}
                  <strong className="grid min-h-[64px] place-items-center rounded-xl border border-slate-200 bg-[#F5F7FB] text-4xl tabular-nums text-slate-900">{defects}</strong>
                  {[1, 10].map((delta) => (
                    <button key={delta} type="button" disabled={busy} onClick={() => step(setDefects, delta, found)} className="min-h-[64px] rounded-xl bg-red-700 text-xl font-black text-white hover:bg-red-600 disabled:opacity-40">+{delta}</button>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {defects > 0 && (
                  <label className="text-sm font-black uppercase tracking-wide text-slate-600">
                    Motivo do refugo · obrigatório
                    <input
                      required
                      value={reason}
                      onChange={(event) => setReason(event.target.value)}
                      disabled={busy}
                      className="mt-2 min-h-[60px] w-full rounded-xl border border-red-500/50 bg-[#F5F7FB] px-3 text-base font-bold normal-case text-slate-900 outline-none focus:border-red-400 disabled:opacity-50"
                    />
                  </label>
                )}
                <label className="text-sm font-black uppercase tracking-wide text-slate-600">
                  TAG do paquímetro / instrumento
                  <input
                    value={instrument}
                    onChange={(event) => {
                      setInstrument(event.target.value.toUpperCase())
                      setInstrumentValid(false)
                      setBlocked('')
                    }}
                    onBlur={() => void check()}
                    disabled={busy}
                    placeholder="BIPAR / DIGITAR TAG"
                    className="mt-2 min-h-[60px] w-full rounded-xl border border-slate-300 bg-[#F5F7FB] px-3 text-base font-black uppercase text-slate-900 outline-none focus:border-sky-400 disabled:opacity-50"
                  />
                  <span className={cn(
                    'mt-2 flex min-h-[44px] items-center rounded-lg px-3 text-xs font-black',
                    instrumentValid
                      ? 'bg-emerald-500/10 text-emerald-300'
                      : 'bg-rose-500/10 text-rose-300',
                  )}>
                    {instrumentValid ? 'CALIBRAÇÃO VÁLIDA · APONTAMENTO LIBERADO' : 'TAG NÃO VALIDADA · BOTÃO MESTRE BLOQUEADO'}
                  </span>
                </label>
              </div>

              {blocked && (
                <div className="flex items-start gap-3 rounded-xl border border-rose-500/40 bg-rose-50 p-4 text-rose-800">
                  <ShieldAlert className="mt-0.5 shrink-0" size={20} />
                  <strong>{blocked}</strong>
                </div>
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_8px_30px_rgba(11,37,69,0.08)] md:p-6">
            <p className="text-xs font-black uppercase tracking-[0.18em] text-emerald-600">CONFERÊNCIA</p>
            <h2 className="mt-1 text-2xl font-black text-slate-900">Resultado em tempo real</h2>

            <div className="mt-6 grid grid-cols-2 gap-3">
              {[
                ['PLANEJADA', op?.quantidade_planejada ?? 0],
                ['ENCONTRADAS', found],
                ['PEÇAS BOAS', good],
                ['REFUGO', defects],
                ['QUALIDADE', quality.toFixed(1) + '%'],
              ].map(([label, value]) => (
                <article key={String(label)} className="rounded-xl border border-slate-200 bg-[#F5F7FB] p-4">
                  <span className="text-xs font-black uppercase tracking-wide text-slate-500">{label}</span>
                  <strong className="mt-2 block text-2xl tabular-nums text-slate-900 md:text-3xl">{value}</strong>
                </article>
              ))}
            </div>

            <div className="mt-4 rounded-xl border border-sky-500/30 bg-[#F5F8FF] p-4">
              <p className="text-xs font-black uppercase tracking-wide text-[#1D5FD1]">Equação operacional</p>
              <p className="mt-1 text-xl font-black tabular-nums text-slate-900">Peças Boas = Peças Encontradas − Peças Defeituosas</p>
              <p className="mt-1 text-2xl font-black tabular-nums text-[#1D5FD1]">{found} − {defects} = {good}</p>
            </div>

            {pendingCount > 0 && (
              <button
                type="button"
                disabled={busy || !online}
                onClick={() => void syncQueue()}
                className="mt-4 inline-flex min-h-[60px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 font-black text-slate-900 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <RefreshCw size={18} /> Sincronizar fila
              </button>
            )}

            <button
              type="button"
              onClick={() => void save()}
              disabled={!canSave}
              className="mt-5 min-h-[68px] w-full rounded-xl bg-emerald-600 px-5 text-lg font-black text-white shadow-[0_4px_16px_rgba(11,37,69,0.06)] shadow-emerald-950/40 hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
            >
              <CheckCircle className="mr-2 inline" size={22} />
              {busy ? 'GRAVANDO / SINCRONIZANDO…' : 'CONFERIR E GRAVAR APONTAMENTO'}
            </button>

            <p className="mt-3 text-center text-xs font-bold text-slate-500">
              {busy ? 'DISABLED · Operação protegida contra cliques duplicados.' : 'O botão mestre só libera após OP + quantidade + TAG calibrada válida.'}
            </p>
          </section>
        </div>

        {message && (
          <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm font-bold text-slate-800" role="status">
            {message}
          </div>
        )}
      </div>
    </main>
  )
}
