/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-02
 * @REVISAO: REV-ESTORNO-FISCAL-RPC-TRANSACIONAL-TENANT-20261202-02
 * @STATUS_APROVACAO: UTILIZA SOMENTE A ASSINATURA TRANSACIONAL ATIVA; NÃO CANCELA NF-e.
 */
import { RefreshCw, ShieldCheck } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { fetchAllPages } from '../../lib/supabasePagination'
import { relogioDoServidor } from '../../lib/serverClock'

type SourceTable = 'erp_financeiro_titulos' | 'erp_notas_debito_financeiras'
type DocumentKind = 'TITULO' | 'NOTA_DEBITO'
type ReversalAction = 'MANTER' | 'REABRIR' | 'CANCELAR'

type Estornavel = {
  id: string
  documento: string
  descricao: string
  status: string
  valor: number
  criado_em: string
  sourceTable: SourceTable
  documentKind: DocumentKind
}

type ReversalRequest = {
  id: string
  documento_alvo: string
  data_estorno: string
  justificativa: string
  criado_em: string
  status: string
  tipo_documento: string
  acao_titulo: string
  valor_estornado: number
}

const money = (value: number) => value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

export default function EstornoLancamentos() {
  const [empresaId, setEmpresaId] = useState('')
  const [serverDate, setServerDate] = useState<Date | null>(null)
  const [reversalDate, setReversalDate] = useState('')
  const [documents, setDocuments] = useState<Estornavel[]>([])
  const [selectedId, setSelectedId] = useState('')
  const [action, setAction] = useState<ReversalAction>('MANTER')
  const [justification, setJustification] = useState('')
  const [rows, setRows] = useState<ReversalRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const selected = useMemo(() => documents.find((item) => item.id === selectedId), [documents, selectedId])

  const load = useCallback(async (tenant: string) => {
    const [titles, debitNotes, history] = await Promise.all([
      fetchAllPages<{ id: string; documento: string | null; descricao: string; valor_total: number; status: string; criado_em: string; tipo: string }>((from, to) =>
        supabase.from('erp_financeiro_titulos')
          .select('id,documento,descricao,valor_total,status,criado_em,tipo', { count: 'exact' })
          .eq('empresa_id', tenant)
          .order('criado_em', { ascending: false })
          .range(from, to)),
      fetchAllPages<{ id: string; numero_nota: string | null; documento_ref: string | null; descricao: string; valor_total: number; status: string; created_at: string }>((from, to) =>
        supabase.from('erp_notas_debito_financeiras')
          .select('id,numero_nota,documento_ref,descricao,valor_total,status,created_at', { count: 'exact' })
          .eq('empresa_id', tenant)
          .order('created_at', { ascending: false })
          .range(from, to)),
      fetchAllPages<ReversalRequest>((from, to) =>
        supabase.from('erp_fiscal_estornos')
          .select('id,documento_alvo,data_estorno,justificativa,criado_em,status,tipo_documento,acao_titulo,valor_estornado', { count: 'exact' })
          .eq('empresa_id', tenant)
          .order('criado_em', { ascending: false })
          .range(from, to)),
    ])

    const titleOptions: Estornavel[] = titles.map((row) => ({
      id: row.id,
      documento: row.documento?.trim() || row.id,
      descricao: row.descricao,
      status: row.status,
      valor: Number(row.valor_total),
      criado_em: row.criado_em,
      sourceTable: 'erp_financeiro_titulos',
      documentKind: 'TITULO',
    }))
    const noteOptions: Estornavel[] = debitNotes.map((row) => ({
      id: row.id,
      documento: row.numero_nota?.trim() || row.documento_ref?.trim() || row.id,
      descricao: row.descricao,
      status: row.status,
      valor: Number(row.valor_total),
      criado_em: row.created_at,
      sourceTable: 'erp_notas_debito_financeiras',
      documentKind: 'NOTA_DEBITO',
    }))

    setDocuments([...titleOptions, ...noteOptions].sort((a, b) => b.criado_em.localeCompare(a.criado_em)))
    setRows(history)
  }, [])

  useEffect(() => {
    let active = true
    const initialize = async () => {
      setLoading(true)
      setError('')
      try {
        const [company, clock] = await Promise.all([
          supabase.rpc('erp_current_empresa_id'),
          relogioDoServidor(),
        ])
        if (company.error) throw company.error
        if (!company.data) throw new Error('Empresa ativa não identificada.')
        if (!clock.agora) throw new Error(clock.aviso || 'Relógio do servidor indisponível.')
        const tenant = String(company.data)
        if (!active) return
        setEmpresaId(tenant)
        setServerDate(clock.agora)
        setReversalDate(clock.agora.toISOString().slice(0, 10))
        await load(tenant)
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Falha ao carregar os documentos elegíveis.')
      } finally {
        if (active) setLoading(false)
      }
    }
    void initialize()
    return () => { active = false }
  }, [load])

  const refresh = async () => {
    if (!empresaId) return
    setLoading(true)
    setError('')
    try { await load(empresaId) }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Falha ao atualizar o histórico.') }
    finally { setLoading(false) }
  }

  const registerReversal = async () => {
    setError('')
    setMessage('')
    if (!empresaId || !serverDate || !selected) return setError('Selecione um documento da empresa ativa.')
    if (!justification.trim() || justification.trim().length < 25) return setError('A justificativa deve conter pelo menos 25 caracteres.')
    const validDate = /^\d{4}-\d{2}-\d{2}$/.test(reversalDate)
      && Number.isFinite(Date.parse(`${reversalDate}T00:00:00Z`))
      && new Date(`${reversalDate}T00:00:00Z`).toISOString().slice(0, 10) === reversalDate
    if (!validDate) return setError('Informe uma data de estorno válida.')
    if (reversalDate > serverDate.toISOString().slice(0, 10)) return setError('A data de estorno não pode ser futura.')

    setBusy(true)
    try {
      const result = await supabase.rpc('erp_fiscal_estornar_documento', {
        p_documento: selected.documento,
        p_documento_id: selected.id,
        p_source_table: selected.sourceTable,
        p_tipo_documento: selected.documentKind,
        p_data: reversalDate,
        p_acao_titulo: action,
        p_justificativa: justification.trim(),
        p_comprovante_path: null,
      })
      if (result.error) throw result.error
      setMessage(`Estorno transacional registrado: ${selected.documento}. Lançamentos inversos e status do título foram processados no servidor.`)
      setSelectedId('')
      setJustification('')
      await load(empresaId)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Falha ao executar estorno documental.')
    } finally {
      setBusy(false)
    }
  }

  const input = 'h-[36px] rounded-md border border-[#d3e3ea] bg-white px-3 text-[12px] text-[#123b50]'
  return (
    <main className="erp-dense fiscal-workspace min-h-full bg-[#f4fbfd] p-3 text-[#123b50]">
      <div className="mx-auto max-w-[1500px] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h1 className="text-[13px] font-bold">Fiscal / Controladoria · Estorno documental</h1><p className="text-[11px] text-[#5d7482]">Estorno contábil transacional com trilha de auditoria por empresa.</p></div>
          <button type="button" onClick={() => void refresh()} disabled={loading || busy || !empresaId} className="inline-flex h-[36px] items-center gap-2 rounded-md border border-[#d3e3ea] bg-white px-3 text-[11px] font-bold"><RefreshCw size={14} className={loading ? 'animate-spin' : ''} />Atualizar</button>
        </div>
        <div className="rounded-lg border border-[#2d8db8]/25 bg-[#eef7fb] p-3 text-[11px] leading-5 text-[#123b50]">
          <div className="flex items-center gap-2 font-bold"><ShieldCheck size={14} />Rotina segura e limitada</div>
          A RPC ativa aceita títulos financeiros e notas de débito. Ela valida empresa, permissão, período fechado, baixas e recorrência; gera lançamentos inversos em transação. Não cancela NF-e e não substitui a rotina específica de reversão de pagamentos baixados.
        </div>
        {error && <div role="alert" className="ips-alert">{error}</div>}
        {message && <div role="status" className="ips-notice">{message}</div>}
        <section className="rounded-lg border border-[#d3e3ea] bg-white p-3 shadow-sm">
          <div className="mb-3 text-[11px] font-bold uppercase tracking-wide">Documento e ação de estorno</div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-[minmax(280px,1.6fr)_180px_160px_minmax(300px,2fr)_auto]">
            <label className="grid gap-1 text-[11px] font-semibold">Documento financeiro / Nota de débito
              <select className={input} value={selectedId} onChange={(event) => setSelectedId(event.target.value)} disabled={loading || busy}>
                <option value="">{loading ? 'Carregando documentos…' : 'Selecione um documento'}</option>
                {documents.map((item) => <option key={item.id} value={item.id}>{item.documentKind === 'TITULO' ? 'TÍTULO' : 'NOTA DÉBITO'} · {item.documento} · {item.descricao} · {money(item.valor)} · {item.status}</option>)}
              </select>
            </label>
            <label className="grid gap-1 text-[11px] font-semibold">Data do estorno
              <input className={input} type="date" value={reversalDate} max={serverDate?.toISOString().slice(0, 10)} onChange={(event) => setReversalDate(event.target.value)} disabled={loading || busy} />
            </label>
            <label className="grid gap-1 text-[11px] font-semibold">Ação do título
              <select className={input} value={action} onChange={(event) => setAction(event.target.value as ReversalAction)} disabled={loading || busy}>
                <option value="MANTER">Manter status</option><option value="REABRIR">Reabrir título</option><option value="CANCELAR">Cancelar título</option>
              </select>
            </label>
            <label className="grid gap-1 text-[11px] font-semibold">Justificativa · mínimo 25 caracteres
              <input className={input} value={justification} onChange={(event) => setJustification(event.target.value)} disabled={loading || busy} maxLength={1000} />
            </label>
            <button type="button" onClick={() => void registerReversal()} disabled={loading || busy || !selected || !empresaId} className="inline-flex h-[36px] items-center justify-center self-end rounded-md bg-[#2d8db8] px-3 text-[11px] font-bold text-white disabled:opacity-50">
              {busy ? 'Processando…' : 'Executar estorno'}
            </button>
          </div>
          {selected && <p className="mt-3 text-[11px] text-[#5d7482]">Selecionado: {selected.documento} · {selected.sourceTable} · {money(selected.valor)} · {selected.status}</p>}
        </section>
        <section className="max-h-[360px] overflow-auto rounded-lg border border-[#d3e3ea] bg-white shadow-sm">
          <table className="w-full min-w-[980px] border-collapse text-[11px]">
            <thead className="sticky top-0 bg-[#123b50] text-white"><tr><th className="px-3 py-2 text-left">Documento</th><th className="px-3 py-2 text-left">Tipo</th><th className="px-3 py-2 text-left">Data</th><th className="px-3 py-2 text-left">Ação</th><th className="px-3 py-2 text-right">Valor estornado</th><th className="px-3 py-2 text-left">Status</th><th className="px-3 py-2 text-left">Justificativa</th></tr></thead>
            <tbody>
              {loading && <tr><td colSpan={7} className="p-8 text-center">Carregando histórico da empresa…</td></tr>}
              {!loading && rows.map((row) => <tr key={row.id} className="border-t border-[#d3e3ea] even:bg-[#f4fbfd]">
                <td className="px-3 py-2 font-mono">{row.documento_alvo}</td><td className="px-3 py-2">{row.tipo_documento}</td><td className="px-3 py-2">{new Date(`${row.data_estorno}T00:00:00`).toLocaleDateString('pt-BR')}</td><td className="px-3 py-2">{row.acao_titulo}</td><td className="px-3 py-2 text-right tabular-nums">{money(Number(row.valor_estornado))}</td><td className="px-3 py-2">{row.status}</td><td className="max-w-[360px] whitespace-pre-wrap px-3 py-2">{row.justificativa}</td>
              </tr>)}
              {!loading && !rows.length && <tr><td colSpan={7} className="p-8 text-center text-[#5d7482]">Nenhum estorno registrado nesta empresa.</td></tr>}
            </tbody>
          </table>
        </section>
      </div>
    </main>
  )
}
