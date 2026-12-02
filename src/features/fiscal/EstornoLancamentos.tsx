/**
 * @AUTOR: FernandoSch
 * @REVISAO: REV-FISCAL-ESTORNO-TENANT-20261202-01
 * @STATUS: REGISTRO DE SOLICITAÇÃO VIA RPC; NÃO EXECUTA ESTORNO CONTÁBIL NEM CANCELA NF-E.
 */
import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'

type ReversalRequest = {
  id: string
  documento_alvo: string
  data_estorno: string
  justificativa: string
  criado_em: string
}

const defaultDate = () => {
  const date = new Date()
  date.setDate(date.getDate() + 1)
  return date.toISOString().slice(0, 10)
}

export default function EstornoLancamentos() {
  const [empresaId, setEmpresaId] = useState('')
  const [document, setDocument] = useState('')
  const [reversalDate, setReversalDate] = useState(defaultDate())
  const [justification, setJustification] = useState('')
  const [rows, setRows] = useState<ReversalRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const load = useCallback(async () => {
    setError('')
    setLoading(true)
    try {
      const company = await supabase.rpc('erp_current_empresa_id')
      if (company.error) throw company.error
      if (!company.data) throw new Error('Selecione uma empresa na sessão. Esta tela não consulta solicitações de todos os tenants.')
      const tenant = String(company.data)
      setEmpresaId(tenant)
      const result = await supabase.from('erp_fiscal_estornos')
        .select('id,documento_alvo,data_estorno,justificativa,criado_em')
        .eq('empresa_id', tenant)
        .order('criado_em', { ascending: false })
        .limit(100)
      if (result.error) throw result.error
      setRows((result.data ?? []) as ReversalRequest[])
    } catch (cause) {
      setRows([])
      setEmpresaId('')
      setError(cause instanceof Error ? cause.message : 'Falha ao consultar solicitações de estorno.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void load() }, [load])

  const registerRequest = async () => {
    setError('')
    setMessage('')
    if (!empresaId) {
      setError('Selecione uma empresa antes de registrar a solicitação.')
      return
    }
    if (!document.trim() || !justification.trim()) {
      setError('Documento e justificativa são obrigatórios.')
      return
    }
    const validDate = /^\d{4}-\d{2}-\d{2}$/.test(reversalDate)
      && Number.isFinite(Date.parse(`${reversalDate}T00:00:00Z`))
      && new Date(`${reversalDate}T00:00:00Z`).toISOString().slice(0, 10) === reversalDate
    if (!validDate) {
      setError('Informe uma data de estorno válida.')
      return
    }

    setBusy(true)
    try {
      const result = await supabase.rpc('erp_fiscal_estornar_documento', {
        p_documento: document.trim(),
        p_data: reversalDate,
        p_justificativa: justification.trim(),
      })
      if (result.error) throw result.error
      setDocument('')
      setJustification('')
      setReversalDate(defaultDate())
      setMessage('Solicitação registrada. A RPC não reverte lançamentos contábeis nem cancela NF-e.')
      await load()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Falha ao registrar a solicitação de estorno.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="erp-dense fiscal-workspace min-h-full bg-slate-50 p-3 text-slate-900">
      <div className="mx-auto max-w-[1400px] space-y-3">
        <section className="border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
          Esta operação registra uma solicitação com documento, data e justificativa. Não executa estorno contábil nem cancelamento de NF-e.
        </section>
        {error && <div role="alert" className="border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-900">{error}</div>}
        {message && <div role="status" className="border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">{message}</div>}
        <section className="border border-slate-200 bg-white p-3">
          <div className="mb-3 text-xs text-slate-500">{empresaId ? 'Empresa da sessão confirmada' : 'Aguardando empresa da sessão'}</div>
          <div className="flex flex-wrap items-end gap-2">
            <label className="grid gap-1 text-xs font-medium text-slate-700">Documento alvo
              <input className="erp-field-number h-10 rounded-sm border border-slate-300 px-2 text-sm" value={document} onChange={event => setDocument(event.target.value)} disabled={!empresaId || busy} />
            </label>
            <label className="grid gap-1 text-xs font-medium text-slate-700">Data solicitada
              <input type="date" className="erp-field-date h-10 rounded-sm border border-slate-300 px-2 text-sm" value={reversalDate} onChange={event => setReversalDate(event.target.value)} disabled={!empresaId || busy} />
            </label>
            <label className="grid min-w-64 flex-1 gap-1 text-xs font-medium text-slate-700">Justificativa
              <input className="h-10 w-full rounded-sm border border-slate-300 px-2 text-sm" value={justification} onChange={event => setJustification(event.target.value)} disabled={!empresaId || busy} />
            </label>
            <button type="button" onClick={() => void registerRequest()} disabled={!empresaId || busy} className="h-10 rounded-sm bg-blue-800 px-3 text-sm font-semibold text-white disabled:opacity-50">
              {busy ? 'Registrando…' : 'Registrar solicitação'}
            </button>
          </div>
        </section>
        <section className="overflow-x-auto border border-slate-200 bg-white">
          <table className="w-full min-w-[900px] border-collapse text-left text-sm">
            <thead className="bg-slate-100 text-xs uppercase text-slate-600">
              <tr><th className="px-3 py-2">Documento</th><th className="px-3 py-2">Data solicitada</th><th className="px-3 py-2">Justificativa</th><th className="px-3 py-2">Registrado em</th></tr>
            </thead>
            <tbody>
              {loading ? <tr><td colSpan={4} className="p-6 text-center text-slate-600">Carregando solicitações…</td></tr> : rows.map(row => <tr key={row.id} className="border-t border-slate-100">
                <td className="px-3 py-2 font-mono">{row.documento_alvo}</td>
                <td className="px-3 py-2">{new Date(`${row.data_estorno}T00:00:00`).toLocaleDateString('pt-BR')}</td>
                <td className="max-w-[560px] whitespace-pre-wrap px-3 py-2">{row.justificativa}</td>
                <td className="px-3 py-2">{new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(row.criado_em))}</td>
              </tr>)}
              {!loading && !rows.length && <tr><td colSpan={4} className="p-6 text-center text-slate-600">Nenhuma solicitação registrada nesta empresa.</td></tr>}
            </tbody>
          </table>
        </section>
      </div>
    </main>
  )
}
