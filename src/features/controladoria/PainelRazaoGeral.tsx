/**
 * SYSNQRA — Fiscal / Controladoria | Razão Geral (GL).
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-02
 * @REVISAO: REV-RAZAO-GERAL-GL-TENANT-RPC-ALERTAS-20261202-02
 * @STATUS_APROVACAO: IMPLEMENTAÇÃO E INTEGRAÇÃO AUTORIZADAS PELO PROPRIETÁRIO EM 2026-12-02.
 * Consulta 100 movimentos recentes; saldo integral é calculado no banco por RPC.
 */
import { ArrowLeft, Info, RefreshCw } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import { fetchAllPages } from '../../lib/supabasePagination'
import { loadFiscalLedger, type FiscalLedgerRow } from '../../lib/fiscalLedger'
import { createSectorNotification } from '../../services/sectorNotifications'

type Account = {
  id: string
  codigo: string
  nome: string
  banco: string | null
  moeda: string
  saldo_inicial: number
  ativo: boolean
}

const money = (value: number) =>
  value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

const dateTime = (value: string) => {
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime())
    ? '—'
    : new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(parsed)
}

export default function PainelRazaoGeral() {
  const navigate = useNavigate()
  const [accounts, setAccounts] = useState<Account[]>([])
  const [accountId, setAccountId] = useState('')
  const [rows, setRows] = useState<FiscalLedgerRow[]>([])
  const [balance, setBalance] = useState<number | null>(null)
  const [empresaId, setEmpresaId] = useState('')
  const [error, setError] = useState('')
  const [notificationWarning, setNotificationWarning] = useState('')
  const [loadingAccounts, setLoadingAccounts] = useState(true)
  const [loading, setLoading] = useState(false)
  const [filtered, setFiltered] = useState(false)
  const notifiedNegativeAccounts = useRef(new Set<string>())

  useEffect(() => {
    let active = true

    const loadAccounts = async () => {
      setLoadingAccounts(true)
      setError('')
      try {
        const company = await supabase.rpc('erp_current_empresa_id')
        if (company.error) throw company.error
        if (!company.data) throw new Error('Empresa de trabalho não identificada na sessão autenticada.')

        const tenant = String(company.data)
        const accountRows = await fetchAllPages<Account>((from, to) =>
          supabase
            .from('erp_contas_bancarias')
            .select('id,codigo,nome,banco,moeda,saldo_inicial,ativo', { count: 'exact' })
            .eq('empresa_id', tenant)
            .eq('ativo', true)
            .order('nome')
            .range(from, to),
        )

        if (!active) return
        setEmpresaId(tenant)
        setAccounts(accountRows)
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Falha ao carregar as contas da empresa.')
      } finally {
        if (active) setLoadingAccounts(false)
      }
    }

    void loadAccounts()
    return () => {
      active = false
    }
  }, [])

  async function loadLedger() {
    setError('')
    setNotificationWarning('')
    if (!empresaId) {
      setError('Não foi possível identificar a empresa autenticada.')
      return
    }
    if (!accountId) {
      setRows([])
      setBalance(null)
      setFiltered(false)
      setError('Selecione uma conta bancária ou diário para consultar o razão.')
      return
    }

    setLoading(true)
    setFiltered(false)
    try {
      const ledger = await loadFiscalLedger(supabase, empresaId, accountId)
      setRows(ledger.rows)
      setBalance(ledger.balance)
      setFiltered(true)

      if (ledger.balance < 0) {
        if (!notifiedNegativeAccounts.current.has(accountId)) {
          notifiedNegativeAccounts.current.add(accountId)
          const account = accounts.find((item) => item.id === accountId)
          try {
            await createSectorNotification({
              empresa_id: empresaId,
              setor_origem: 'FINANCEIRO',
              setor_destino: 'FINANCEIRO',
              titulo: 'Saldo negativo no Razão Geral',
              mensagem: `A conta ${account?.codigo ?? ''} · ${account?.nome ?? accountId} apresenta saldo integral negativo de ${money(ledger.balance)}.`,
              rota_destino: '/pageprincipal/controladoria/razao-geral',
            })
          } catch (cause) {
            notifiedNegativeAccounts.current.delete(accountId)
            setNotificationWarning(
              cause instanceof Error
                ? `Saldo negativo identificado; não foi possível registrar o alerta setorial: ${cause.message}`
                : 'Saldo negativo identificado; não foi possível registrar o alerta setorial.',
            )
          }
        }
      } else {
        notifiedNegativeAccounts.current.delete(accountId)
      }
    } catch (cause) {
      setRows([])
      setBalance(null)
      setError(cause instanceof Error ? cause.message : 'Falha ao consultar o razão geral.')
    } finally {
      setLoading(false)
    }
  }

  const totalDebit = useMemo(
    () => rows.reduce((sum, row) => sum + Number(row.debito ?? 0), 0),
    [rows],
  )
  const totalCredit = useMemo(
    () => rows.reduce((sum, row) => sum + Number(row.credito ?? 0), 0),
    [rows],
  )
  const selectedAccount = accounts.find((account) => account.id === accountId)

  return (
    <main className="fiscal-workspace min-h-full bg-[#f4fbfd] p-3 text-[#123b50]">
      <div className="mx-auto max-w-[1600px] space-y-4">
        <div className="flex min-h-[36px] flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <span className="rounded-md border border-[#d3e3ea] bg-white px-3 py-2 text-[11px] font-semibold text-[#3a9d78]">
              {filtered ? 'Razão consultado no servidor' : 'Aguardando consulta'}
            </span>
            <span className="truncate text-[11px] text-[#5d7482]">
              Fiscal / Controladoria · Razão Geral
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="erp-btn-secondary inline-flex h-[36px] min-w-[115px] items-center justify-center gap-2 px-3"
            >
              <ArrowLeft size={14} />
              Voltar
            </button>
            <button
              type="button"
              onClick={() => void loadLedger()}
              disabled={loading || loadingAccounts || !accountId}
              className="erp-btn-primary inline-flex h-[36px] min-w-[110px] items-center justify-center gap-2 px-3"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              {loading ? 'Consultando…' : 'Atualizar'}
            </button>
          </div>
        </div>

        <section className="rounded-lg border border-[#d3e3ea] bg-white p-3 shadow-sm">
          <div className="mb-3 text-[11px] font-bold uppercase tracking-wide text-[#123b50]">
            Conta bancária · Filtro multiempresa
          </div>
          <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-2 xl:grid-cols-[minmax(220px,1fr)_minmax(280px,1.4fr)_160px_220px]">
            <div className="min-w-0">
              <label htmlFor="razao-empresa" className="mb-1 block">Empresa / Tenant</label>
              <input
                id="razao-empresa"
                className="w-full"
                value={empresaId ? `Empresa ativa · ${empresaId}` : 'Identificando empresa…'}
                readOnly
                disabled
              />
            </div>
            <div className="min-w-0">
              <label htmlFor="razao-conta" className="mb-1 block">Banco / Diário</label>
              <select
                id="razao-conta"
                className="w-full"
                value={accountId}
                onChange={(event) => {
                  setAccountId(event.target.value)
                  setRows([])
                  setBalance(null)
                  setFiltered(false)
                  setError('')
                  setNotificationWarning('')
                }}
                disabled={loadingAccounts}
              >
                <option value="">{loadingAccounts ? 'Carregando contas…' : 'Selecione a conta / diário'}</option>
                {accounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.codigo} · {account.nome}{account.banco ? ` — ${account.banco}` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div className="min-w-0">
              <label htmlFor="razao-moeda" className="mb-1 block">Moeda de exibição</label>
              <input id="razao-moeda" value="BRL" readOnly disabled />
            </div>
            <div className="min-w-0">
              <label htmlFor="razao-cobertura" className="mb-1 block">Cobertura da grade</label>
              <input id="razao-cobertura" value="100 movimentos recentes" readOnly disabled />
            </div>
          </div>
          <p className="mt-3 flex items-start gap-2 text-[11px] leading-5 text-[#5d7482]">
            <Info size={14} className="mt-0.5 shrink-0 text-[#2d8db8]" />
            O saldo integral é calculado pela RPC no servidor sobre todo o histórico da conta; a grade apresenta somente os 100 movimentos mais recentes.
          </p>
          {error && (
            <div role="alert" className="mt-3 rounded-md border border-[#d65b61]/30 bg-[#fff5f5] px-3 py-2 text-[11px] text-[#a33b42]">
              {error}
            </div>
          )}
          {notificationWarning && (
            <div role="status" className="mt-3 rounded-md border border-[#e6a34a]/40 bg-[#fffaf2] px-3 py-2 text-[11px] text-[#80561c]">
              {notificationWarning}
            </div>
          )}
        </section>

        <section className="overflow-hidden rounded-lg border border-[#d3e3ea] bg-white shadow-sm">
          <div className="border-b border-[#d3e3ea] px-3 py-2">
            <h2 className="text-[11px] font-bold uppercase tracking-wide text-[#123b50]">
              Lançamentos contábeis / bancários
            </h2>
          </div>
          <div className="max-h-[260px] overflow-auto">
            <table className="w-full min-w-[720px] border-collapse">
              <thead className="sticky top-0 z-[1]">
                <tr>
                  <th className="px-3 py-2 text-left">Data / Hora</th>
                  <th className="px-3 py-2 text-left">Documento</th>
                  <th className="px-3 py-2 text-left">Descrição / Histórico</th>
                  <th className="px-3 py-2 text-right">Débito</th>
                  <th className="px-3 py-2 text-right">Crédito</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td className="whitespace-nowrap px-3 py-2">{dateTime(row.criado_em)}</td>
                    <td className="px-3 py-2">{row.documento ?? '—'}</td>
                    <td className="px-3 py-2">{row.descricao}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums">{money(Number(row.debito ?? 0))}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums">{money(Number(row.credito ?? 0))}</td>
                  </tr>
                ))}
                {!rows.length && (
                  <tr>
                    <td colSpan={5} className="h-[180px] px-4 text-center text-[12px] text-[#5d7482]">
                      {loading
                        ? 'Consultando lançamentos reais do servidor…'
                        : filtered
                          ? 'Nenhum lançamento encontrado para esta conta.'
                          : 'Selecione uma conta para consultar os lançamentos.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          <section className="flex min-h-[92px] flex-col justify-center rounded-lg border border-[#d3e3ea] bg-white px-4 py-3 shadow-sm">
            <span className="text-[10px] font-bold uppercase tracking-wide text-[#5d7482]">Conta selecionada</span>
            <strong className="mt-1 truncate text-[14px] font-bold text-[#123b50]">
              {selectedAccount ? `${selectedAccount.codigo} · ${selectedAccount.nome}` : '—'}
            </strong>
          </section>
          <section className={`ips-kpi flex min-h-[92px] flex-col justify-center rounded-lg border border-[#d3e3ea] bg-white px-4 py-3 shadow-sm ${balance !== null && balance < 0 ? 'ips-kpi-neg' : ''}`}>
            <span className="text-[10px] font-bold uppercase tracking-wide text-[#5d7482]">Saldo integral · RPC do servidor</span>
            <strong className="mt-1 text-[17px] font-bold tabular-nums text-[#123b50]">
              {balance === null ? '—' : money(balance)}
            </strong>
            {balance !== null && balance < 0 && (
              <span className="mt-1 text-[10px] font-semibold text-[#c24141]">Saldo negativo · alerta setorial enviado ao Financeiro</span>
            )}
          </section>
        </div>

        <div className="flex flex-wrap justify-between gap-3 text-[11px] text-[#5d7482]">
          <span>Totais da grade de 100 movimentos · Débitos: <strong className="tabular-nums text-[#123b50]">{money(totalDebit)}</strong></span>
          <span>Créditos: <strong className="tabular-nums text-[#123b50]">{money(totalCredit)}</strong></span>
        </div>
      </div>
    </main>
  )
}
