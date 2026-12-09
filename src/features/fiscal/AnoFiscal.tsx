/**
 * @AUTOR: FernandoSch
 * @REVISAO: REV-FISCAL-ANO-FECHADO-20261130-01
 * @DATA_REVISAO_APROVACAO: 2026-11-30
 * @ALTERACOES: conferência visual na régua do shell compartilhado; datas da tabela formatadas para leitura pt-BR. Mantém relógio do servidor, escopo por empresa e bloqueio de reabertura.
 * @STATUS_APROVACAO: REVISÃO VISUAL E DE FLUXO CONCLUÍDA EM 2026-11-30
  * @REVISAO: REV-RECUPERACAO-FISCAL-ANO-COMPLETO-20261209-01 — Versão arquivada restaurada após comparação funcional; relógio do servidor, abertura/fechamento e paginação preservados.
*/
import { ArrowLeft, Lock, Save } from 'lucide-react'
import { useEffect, useState } from 'react'
import IndustrialPageShell, { Field, SectionCard, Table } from '../../components/industrial/IndustrialPageShell'
import { supabase } from '../../lib/supabaseClient'
import { fetchAllPages } from '../../lib/supabasePagination'
import { relogioDoServidor } from '../../lib/serverClock'
type Year = { id: string; ano: number; status: 'ABERTO' | 'FECHADO'; data_abertura: string; data_fechamento: string | null }

const openFiscalYear = async (empresaId: string, ano: number, serverDate: Date) => {
  const existing = await supabase.from('erp_anos_fiscais').select('id,status').eq('empresa_id', empresaId).eq('ano', ano).maybeSingle()
  if (existing.error) throw existing.error
  if (existing.data?.status === 'FECHADO') throw new Error('Exercício fiscal fechado não pode ser reaberto.')
  if (existing.data) throw new Error('Este exercício fiscal já está aberto.')
  const created = await supabase.from('erp_anos_fiscais').insert({
    empresa_id: empresaId,
    ano,
    status: 'ABERTO',
    data_abertura: serverDate.toISOString().slice(0, 10),
  })
  if (created.error) throw created.error
}

const closeFiscalYear = async (empresaId: string, id: string, serverDate: Date) => {
  const result = await supabase.from('erp_anos_fiscais')
    .update({ status: 'FECHADO', data_fechamento: serverDate.toISOString().slice(0, 10) })
    .eq('id', id)
    .eq('empresa_id', empresaId)
    .eq('status', 'ABERTO')
    .select('id')
    .maybeSingle()
  if (result.error) throw result.error
  return Boolean(result.data)
}

const formatDate = (value: string | null) => value
  ? new Intl.DateTimeFormat('pt-BR').format(new Date(`${value.slice(0, 10)}T00:00:00`))
  : '—'

export default function AnoFiscal() {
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
      setEmpresaId(String(tenant.data))
      setServerDate(clock.agora)
      setAno(clock.agora.toISOString().slice(0, 4))
      await loadYears(String(tenant.data))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível carregar os exercícios fiscais.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void initialize() }, [])

  const save = async () => {
    if (!empresaId || !serverDate) {
      setError('Empresa ou relógio do servidor não identificado.')
      return
    }
    setSaving(true)
    setError('')
    setMessage('')
    try {
      await openFiscalYear(empresaId, Number(ano), serverDate)
      setMessage('Exercício fiscal aberto.')
      await loadYears(empresaId)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível abrir o exercício fiscal.')
    } finally {
      setSaving(false)
    }
  }

  const close = async (row: Year) => {
    if (!empresaId || !serverDate) {
      setError('Empresa ou relógio do servidor não identificado.')
      return
    }
    setClosingId(row.id)
    setError('')
    setMessage('')
    try {
      const closed = await closeFiscalYear(empresaId, row.id, serverDate)
      if (!closed) throw new Error('O exercício não estava aberto ou não pertence à empresa da sessão.')
      setMessage(`Exercício ${row.ano} fechado.`)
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
        { label: 'Voltar', icon: <ArrowLeft size={12} />, onClick: () => window.history.back() },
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
        <p className="ips-hint">Um exercício já existente não é reaberto por esta tela. Para reabrir, utilize o procedimento contábil autorizado.</p>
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
                  <td><span className={`ips-tag ${row.status === 'ABERTO' ? 'ips-tag-entrada' : 'ips-tag-pendente'}`}>{row.status}</span></td>
                  <td>
                    {row.status === 'ABERTO' && (
                      <button type="button" className="ips-action ips-action-danger ips-action-mini" disabled={closingId === row.id} onClick={() => void close(row)}>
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
