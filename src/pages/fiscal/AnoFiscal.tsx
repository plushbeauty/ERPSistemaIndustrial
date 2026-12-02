/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-02
 * @REVISAO: REV-FISCAL-ANO-FECHADO-20261202-01 — leitura paginada por empresa, relógio do servidor e fechamento condicional; não reabre exercícios existentes.
 * @STATUS_APROVACAO: INTEGRADO AO SHELL FISCAL; VALIDACAO AUTOMATIZADA PENDENTE.
 */
import { ArrowLeft, Lock, Save } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import IndustrialPageShell, { Field, SectionCard, Table } from '../../components/industrial/IndustrialPageShell'
import { closeFiscalYear, openFiscalYear } from '../../lib/fiscalYear'
import { supabase } from '../../lib/supabaseClient'
import { fetchAllPages } from '../../lib/supabasePagination'
import { relogioDoServidor } from '../../lib/serverClock'

type Year = {
  id: string
  ano: number
  status: 'ABERTO' | 'FECHADO'
  data_abertura: string
  data_fechamento: string | null
}

const formatDate = (value: string | null) => value
  ? new Intl.DateTimeFormat('pt-BR').format(new Date(value.slice(0, 10) + 'T00:00:00'))
  : '—'

export default function AnoFiscal() {
  const navigate = useNavigate()
  const [empresaId, setEmpresaId] = useState('')
  const [serverDate, setServerDate] = useState<Date | null>(null)
  const [ano, setAno] = useState('')
  const [rows, setRows] = useState<Year[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [closingId, setClosingId] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const loadYears = async (tenant: string) => {
    const data = await fetchAllPages<Year>((from, to) => supabase
      .from('erp_anos_fiscais')
      .select('id,ano,status,data_abertura,data_fechamento', { count: 'exact' })
      .eq('empresa_id', tenant)
      .order('ano', { ascending: false })
      .range(from, to))
    setRows(data)
  }

  useEffect(() => {
    let active = true
    const initialize = async () => {
      setLoading(true)
      setError('')
      setMessage('')
      try {
        const [tenant, clock] = await Promise.all([
          supabase.rpc('erp_current_empresa_id'),
          relogioDoServidor(),
        ])
        if (tenant.error) throw new Error(tenant.error.message)
        if (!tenant.data) throw new Error('Empresa da sessão não identificada.')
        if (!clock.agora) throw new Error(clock.aviso || 'Relógio do servidor indisponível.')
        const tenantId = String(tenant.data)
        const data = await fetchAllPages<Year>((from, to) => supabase
          .from('erp_anos_fiscais')
          .select('id,ano,status,data_abertura,data_fechamento', { count: 'exact' })
          .eq('empresa_id', tenantId)
          .order('ano', { ascending: false })
          .range(from, to))
        if (!active) return
        setEmpresaId(tenantId)
        setServerDate(clock.agora)
        setAno(String(clock.agora.getFullYear()))
        setRows(data)
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Não foi possível carregar os exercícios fiscais.')
      } finally {
        if (active) setLoading(false)
      }
    }
    void initialize()
    return () => { active = false }
  }, [])

  const save = async () => {
    const year = Number(ano)
    if (!empresaId || !serverDate) {
      setError('Empresa ou relógio do servidor não identificado.')
      return
    }
    if (!Number.isInteger(year) || year < 2000 || year > 2100) {
      setError('Informe um exercício entre 2000 e 2100.')
      return
    }
    setSaving(true)
    setError('')
    setMessage('')
    try {
      await openFiscalYear(supabase, empresaId, year, serverDate)
      setMessage('Exercício fiscal aberto.')
      await loadYears(empresaId)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível abrir o exercício fiscal.')
    } finally {
      setSaving(false)
    }
  }

  const close = async (row: Year) => {
    if (!empresaId || !serverDate || row.status !== 'ABERTO') {
      setError('O exercício não está aberto ou a sessão não está pronta.')
      return
    }
    setClosingId(row.id)
    setError('')
    setMessage('')
    try {
      const closed = await closeFiscalYear(supabase, empresaId, row.id, serverDate)
      if (!closed) throw new Error('O exercício não estava aberto ou não pertence à empresa da sessão.')
      setMessage('Exercício ' + row.ano + ' fechado. A reabertura não é permitida por esta tela.')
      await loadYears(empresaId)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível fechar o exercício fiscal.')
    } finally {
      setClosingId('')
    }
  }

  const connection = loading
    ? { status: 'consultando' as const, message: 'Consultando exercícios fiscais no servidor.' }
    : error
      ? { status: 'erro' as const, message: 'Falha na consulta dos exercícios fiscais.' }
      : { status: 'ok' as const, message: 'Exercícios fiscais consultados no servidor.' }

  return (
    <IndustrialPageShell
      module="Fiscal"
      title="Ano Fiscal"
      connection={connection}
      actions={[
        { label: 'Voltar', icon: <ArrowLeft size={12} />, onClick: () => navigate(-1) },
        { label: saving ? 'Abrindo' : 'Abrir Ano', type: 'primary', icon: <Save size={12} />, disabled: loading || saving || !empresaId || !serverDate, onClick: () => void save() },
      ]}
    >
      {error && <div className="ips-alert" role="alert">{error}</div>}
      {message && <div className="ips-notice" role="status">{message}</div>}
      <SectionCard title="Abrir exercício fiscal">
        <div className="ips-grid-3">
          <Field label="Ano">
            <input type="number" min="2000" max="2100" value={ano} onChange={(event) => setAno(event.target.value)} disabled={loading || saving} />
          </Field>
          <Field label="Empresa / Tenant">
            <input value={empresaId ? 'Empresa da sessão' : 'Não identificada'} readOnly />
          </Field>
          <Field label="Data de referência">
            <input value={serverDate ? serverDate.toISOString().slice(0, 10) : 'Indisponível'} readOnly />
          </Field>
        </div>
        <p className="ips-hint">Um exercício já existente não é reaberto por esta tela. O fechamento é condicionado ao status ABERTO e à empresa da sessão.</p>
      </SectionCard>
      <SectionCard title="Exercícios da empresa">
        {loading ? <div className="ips-empty">Carregando exercícios fiscais...</div> : (
          <Table>
            <thead><tr><th>Ano</th><th>Abertura</th><th>Fechamento</th><th>Status</th><th>Ação</th></tr></thead>
            <tbody>
              {rows.length === 0 && <tr><td colSpan={5} className="ips-empty">Nenhum exercício fiscal cadastrado.</td></tr>}
              {rows.map((row) => (
                <tr key={row.id}>
                  <td><strong>{row.ano}</strong></td>
                  <td>{formatDate(row.data_abertura)}</td>
                  <td>{formatDate(row.data_fechamento)}</td>
                  <td><span className={'ips-tag ' + (row.status === 'ABERTO' ? 'ips-tag-entrada' : 'ips-tag-pendente')}>{row.status}</span></td>
                  <td>
                    {row.status === 'ABERTO' && (
                      <button type="button" className="ips-action ips-action-danger ips-action-mini" disabled={closingId === row.id || saving} onClick={() => void close(row)}>
                        <Lock size={11} />{closingId === row.id ? 'Fechando' : 'Fechar'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </SectionCard>
    </IndustrialPageShell>
  )
}
