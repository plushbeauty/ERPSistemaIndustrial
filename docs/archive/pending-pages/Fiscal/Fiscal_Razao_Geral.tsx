/**
 * @AUTOR: FernandoSch
 * @REVISAO: REV-FISCAL-RAZAO-COMPLETO-20261130-01
 * @DATA_REVISAO_APROVACAO: 2026-11-30
 * @ALTERACOES: revisado fluxo e hierarquia visual; saldo integral via RPC, empresa explícita, estado de consulta e cobertura de 100 movimentos recentes.
 * @STATUS_APROVACAO: REVISÃO VISUAL E DE CÓDIGO CONCLUÍDA; DADOS DEPENDEM DAS CONTAS E LANÇAMENTOS CADASTRADOS.
 */
import { ArrowLeft, RefreshCw } from 'lucide-react'
import { useEffect, useState } from 'react'
import IndustrialPageShell, { Field, SectionCard, Table } from '../../components/industrial/IndustrialPageShell'
import { loadFiscalLedger, type FiscalLedgerRow } from '../../lib/fiscalLedger'
import { supabase } from '../../lib/supabaseClient'
import { fetchAllPages } from '../../lib/supabasePagination'

type Account = { id: string; codigo: string; nome: string; banco: string | null; saldo_inicial: number; ativo: boolean }

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export default function PainelRazaoGeral() {
  const [empresaId, setEmpresaId] = useState('')
  const [accounts, setAccounts] = useState<Account[]>([])
  const [accountId, setAccountId] = useState('')
  const [rows, setRows] = useState<FiscalLedgerRow[]>([])
  const [balance, setBalance] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [loadingRows, setLoadingRows] = useState(false)
  const [reload, setReload] = useState(0)
  const [error, setError] = useState('')

  const loadAccounts = async (tenant: string) => {
    const data = await fetchAllPages<Account>((from, to) => supabase
      .from('erp_contas_bancarias')
      .select('id,codigo,nome,banco,saldo_inicial,ativo', { count: 'exact' })
      .eq('empresa_id', tenant)
      .eq('ativo', true)
      .order('nome')
      .range(from, to))
    setAccounts(data)
    if (accountId && !data.some((account) => account.id === accountId)) setAccountId('')
  }

  const initialize = async () => {
    setLoading(true)
    setError('')
    try {
      const tenant = await supabase.rpc('erp_current_empresa_id')
      if (tenant.error) throw new Error(tenant.error.message)
      if (!tenant.data) throw new Error('Empresa da sessão não identificada.')
      setEmpresaId(String(tenant.data))
      await loadAccounts(String(tenant.data))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível carregar o razão geral.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void initialize() }, [])

  useEffect(() => {
    let active = true
    const run = async () => {
      if (!empresaId || !accountId) {
        setRows([])
        setBalance(null)
        return
      }
      setLoadingRows(true)
      setError('')
      try {
        const snapshot = await loadFiscalLedger(supabase, empresaId, accountId)
        if (!active) return
        setRows(snapshot.rows)
        setBalance(snapshot.balance)
      } catch (cause) {
        if (!active) return
        setRows([])
        setBalance(null)
        setError(cause instanceof Error ? cause.message : 'Não foi possível carregar os lançamentos.')
      } finally {
        if (active) setLoadingRows(false)
      }
    }
    void run()
    return () => { active = false }
  }, [empresaId, accountId, reload])

  const refresh = async () => {
    if (!empresaId) {
      await initialize()
      return
    }
    setRefreshing(true)
    setError('')
    try {
      await loadAccounts(empresaId)
      setReload((value) => value + 1)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível atualizar o razão geral.')
    } finally {
      setRefreshing(false)
    }
  }

  const account = accounts.find((item) => item.id === accountId)
  const connection = loading
    ? { status: 'consultando' as const, message: 'Consultando o razão geral no servidor.' }
    : error
      ? { status: 'erro' as const, message: 'Falha na consulta do razão geral.' }
      : { status: 'ok' as const, message: 'Razão geral consultado no servidor.' }

  return (
    <IndustrialPageShell
      module="Fiscal"
      title="Razão Geral"
      connection={connection}
      actions={[
        { label: 'Voltar', icon: <ArrowLeft size={12} />, onClick: () => window.history.back() },
        { label: refreshing ? 'Atualizando' : 'Atualizar', type: 'primary', icon: <RefreshCw size={12} />, disabled: loading || refreshing, onClick: () => void refresh() },
      ]}
    >
      {error && <div className="ips-alert" role="alert">{error}</div>}
      <SectionCard title="Conta bancária">
        <div className="ips-grid-4">
          <Field label="Empresa / Tenant">
            <input value={empresaId ? 'Empresa da sessão' : 'Não identificada'} readOnly />
          </Field>
          <Field label="Banco / Diário">
            <select value={accountId} onChange={(event) => setAccountId(event.target.value)} disabled={loading || refreshing}>
              <option value="">Selecione</option>
              {accounts.map((item) => <option key={item.id} value={item.id}>{item.codigo} — {item.nome}</option>)}
            </select>
          </Field>
          <Field label="Moeda de exibição">
            <input value="BRL" readOnly />
          </Field>
          <Field label="Cobertura da grade">
            <input value="100 movimentos recentes" readOnly />
          </Field>
        </div>
        <p className="ips-hint">O saldo abaixo é calculado pela RPC sobre todos os lançamentos da conta; a grade mostra somente os 100 movimentos recentes.</p>
      </SectionCard>

      <SectionCard title="Lançamentos">
        {loadingRows ? <div className="ips-empty">Carregando lançamentos...</div> : (
          <Table>
            <thead><tr><th>Data</th><th>Documento</th><th>Descrição</th><th className="ips-num">Débito</th><th className="ips-num">Crédito</th></tr></thead>
            <tbody>
              {rows.length === 0 && <tr><td colSpan={5} className="ips-empty">{accountId ? 'Nenhum lançamento encontrado para esta conta.' : 'Selecione uma conta para consultar.'}</td></tr>}
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>{new Date(row.criado_em).toLocaleString('pt-BR')}</td>
                  <td>{row.documento ?? '—'}</td>
                  <td>{row.descricao}</td>
                  <td className="ips-num">{currency.format(Number(row.debito))}</td>
                  <td className="ips-num">{currency.format(Number(row.credito))}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </SectionCard>

      <div className="ips-grid-2">
        <div className="ips-kpi"><span>Conta selecionada</span><strong>{account?.nome ?? '—'}</strong></div>
        <div className={`ips-kpi${balance != null && balance < 0 ? ' ips-kpi-neg' : ''}`}><span>Saldo integral</span><strong>{balance == null ? '—' : currency.format(balance)}</strong></div>
      </div>
    </IndustrialPageShell>
  )
}
