/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-02
 * @REVISAO: REV-ESTORNO-TENANT-PADRAO-VISUAL-20261202-01
 * @STATUS_APROVACAO: CONSULTA EXPLICITAMENTE ISOLADA POR EMPRESA; RPC TRANSACIONAL EXISTENTE PRESERVADA.
 */
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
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
    setLoading(true)
    setError('')
    try {
      const tenant = await supabase.rpc('erp_current_empresa_id')
      if (tenant.error) throw tenant.error
      if (!tenant.data) throw new Error('Empresa da sessão não identificada. A consulta foi bloqueada.')
      const activeCompany = String(tenant.data)
      setEmpresaId(activeCompany)

      const result = await supabase.from('erp_fiscal_estornos')
        .select('id,documento_alvo,data_estorno,justificativa,criado_em')
        .eq('empresa_id', activeCompany)
        .order('criado_em', { ascending: false })
        .limit(100)
      if (result.error) throw result.error
      setRows((result.data ?? []) as ReversalRequest[])
    } catch (cause) {
      setRows([])
      setEmpresaId('')
      setError(cause instanceof Error ? cause.message : 'Não foi possível carregar as solicitações de estorno.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void load() }, [load])

  const registerRequest = async () => {
    setError('')
    setMessage('')
    if (!empresaId) {
      setError('Empresa da sessão não identificada. A gravação foi bloqueada.')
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
      // A RPC SECURITY INVOKER resolve erp_current_empresa_id() no servidor e grava
      // empresa_id internamente. Não se envia tenant escolhido pelo navegador.
      const result = await supabase.rpc('erp_fiscal_estornar_documento', {
        p_documento: document.trim(),
        p_data: reversalDate,
        p_justificativa: justification.trim(),
      })
      if (result.error) throw result.error
      setDocument('')
      setJustification('')
      setReversalDate(defaultDate())
      setMessage('Solicitação registrada para a empresa ativa. Esta tela não reverte lançamentos nem cancela NF-e.')
      await load()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Falha ao registrar a solicitação de estorno.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="fiscal-workspace min-h-full p-3">
      <div className="mx-auto max-w-[1400px] space-y-3">
        <header className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-white p-3">
          <Link to="/fiscal" className="erp-btn-secondary inline-flex items-center">Voltar ao Fiscal</Link>
          <div>
            <p className="text-xs font-semibold uppercase text-slate-600">Fiscal / Contabilidade</p>
            <h1 className="text-lg font-semibold text-slate-900">Solicitações de estorno contábil</h1>
          </div>
        </header>
        <section className="border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
          Esta operação registra uma solicitação com documento, data e justificativa. A RPC disponível
          não executa reversão contábil nem cancela NF-e.
        </section>
        {error && <div role="alert" className="border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-900">{error}</div>}
        {message && <div role="status" className="border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">{message}</div>}
        <section className="border border-slate-200 bg-white p-3">
          <div className="flex flex-wrap items-end gap-2">
            <label className="grid gap-1 text-xs font-medium text-slate-700">
              Documento alvo
              <input value={document} onChange={(event) => setDocument(event.target.value)} disabled={!empresaId || busy} />
            </label>
            <label className="grid gap-1 text-xs font-medium text-slate-700">
              Data solicitada
              <input type="date" value={reversalDate} onChange={(event) => setReversalDate(event.target.value)} disabled={!empresaId || busy} />
            </label>
            <label className="grid min-w-64 flex-1 gap-1 text-xs font-medium text-slate-700">
              Justificativa
              <input className="w-full" value={justification} onChange={(event) => setJustification(event.target.value)} disabled={!empresaId || busy} />
            </label>
            <button type="button" className="erp-btn-primary" onClick={() => void registerRequest()} disabled={!empresaId || busy}>
              {busy ? 'Registrando…' : 'Registrar solicitação'}
            </button>
          </div>
          <p className="mt-2 text-xs text-slate-600">{empresaId ? 'Empresa da sessão validada.' : 'Aguardando identificação segura da empresa.'}</p>
        </section>
        <section className="overflow-x-auto border border-slate-200 bg-white">
          <table className="w-full min-w-[900px] border-collapse text-left">
            <thead><tr><th>Documento</th><th>Data solicitada</th><th>Justificativa</th><th>Registrado em</th></tr></thead>
            <tbody>
              {loading && <tr><td colSpan={4} className="p-6 text-center text-slate-600">Carregando solicitações…</td></tr>}
              {!loading && rows.map((row) => <tr key={row.id}>
                <td className="font-mono">{row.documento_alvo}</td>
                <td>{new Date(`${row.data_estorno}T00:00:00`).toLocaleDateString('pt-BR')}</td>
                <td className="max-w-[560px] whitespace-pre-wrap">{row.justificativa}</td>
                <td>{new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(row.criado_em))}</td>
              </tr>)}
              {!loading && !rows.length && <tr><td colSpan={4} className="p-6 text-center text-slate-600">Nenhuma solicitação registrada para esta empresa.</td></tr>}
            </tbody>
          </table>
        </section>
      </div>
    </main>
  )
}
