/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-02
 * @REVISAO: REV-FISCAL-AUDITORIA-DOCUMENTAL-20261202-02 — tenant explícito e exclusão RBAC restrita aos IDs visíveis da empresa.
 * @STATUS_APROVACAO: EXCLUSÃO PERMANENTE PROTEGIDA POR RLS/RBAC E CONFIRMAÇÃO EXPLÍCITA.
 */
import { RefreshCw, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'

type Doc = {
  id: string
  pedido_origem: string | null
  datas_venda: string | null
  termo_legal: string | null
  anexo_digital: boolean
  desconto_nota: boolean
  criado_em?: string
}

export default function AuditoriaDocumental() {
  const [empresaId, setEmpresaId] = useState('')
  const [docs, setDocs] = useState<Doc[]>([])
  const [pedido, setPedido] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')

  const load = useCallback(async () => {
    setError('')
    setNotice('')
    setLoading(true)
    try {
      let tenantId = empresaId
      if (!tenantId) {
        const tenant = await supabase.rpc('erp_current_empresa_id')
        if (tenant.error) throw new Error(tenant.error.message)
        if (!tenant.data) throw new Error('Empresa da sessão não identificada.')
        tenantId = String(tenant.data)
        setEmpresaId(tenantId)
      }
      const result = await supabase.from('erp_fiscal_documentos')
        .select('id,pedido_origem,datas_venda,termo_legal,anexo_digital,desconto_nota,criado_em')
        .eq('empresa_id', tenantId)
        .order('criado_em', { ascending: false })
        .limit(100)
      if (result.error) throw new Error(result.error.message)
      setDocs((result.data ?? []) as Doc[])
    } catch (cause) {
      setDocs([])
      setError(cause instanceof Error ? cause.message : 'Não foi possível carregar os documentos fiscais.')
    } finally {
      setLoading(false)
    }
  }, [empresaId])

  useEffect(() => { void load() }, [load])

  const selected = useMemo(() => docs.find((doc) => doc.pedido_origem?.trim() === pedido.trim()), [docs, pedido])
  const unlinked = useMemo(() => docs.filter((doc) => !doc.pedido_origem?.trim()), [docs])

  const clearUnlinked = async () => {
    if (!empresaId || !unlinked.length || busy) return
    const ids = unlinked.map((doc) => doc.id)
    const confirmed = window.confirm(`Excluir permanentemente ${ids.length} documento(s) sem pedido vinculado entre os 100 registros exibidos?`)
    if (!confirmed) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const result = await supabase.from('erp_fiscal_documentos')
        .delete()
        .eq('empresa_id', empresaId)
        .in('id', ids)
        .select('id')
      if (result.error) throw new Error(result.error.message)
      const deleted = result.data?.length ?? 0
      if (!deleted) throw new Error('Nenhum documento foi excluído. Verifique a permissão finance.update/finance.approve e o escopo da empresa.')
      setNotice(`${deleted} documento(s) sem pedido foram excluídos.`)
      await load()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível excluir os documentos sem pedido.')
    } finally {
      setBusy(false)
    }
  }

  const fieldClass = 'h-10 rounded-sm border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-100'

  return (
    <main className="erp-dense fiscal-workspace min-h-full bg-slate-50 p-3 text-slate-900">
      <section className="rounded-sm border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Governança e auditoria documental</h2>
            <p className="mt-1 text-xs text-slate-600">Consulta os 100 documentos mais recentes da empresa da sessão. A exclusão é limitada aos registros exibidos, exige confirmação e respeita as permissões RBAC do banco.</p>
          </div>
          <button type="button" onClick={() => void load()} disabled={loading || busy} className="inline-flex h-10 items-center gap-2 rounded-sm bg-[#2D8DB8] px-3 text-sm font-semibold text-white hover:bg-[#23769b] disabled:opacity-50">
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} /> Atualizar
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <label className="grid gap-1 text-xs font-medium text-slate-700">Pedido de origem
            <input className={fieldClass} value={pedido} onChange={(event) => setPedido(event.target.value)} placeholder="Informe o pedido" />
          </label>
          <label className="grid gap-1 text-xs font-medium text-slate-700">Datas de venda cruzadas
            <input className={fieldClass + ' bg-slate-50'} readOnly value={selected?.datas_venda ?? ''} placeholder="Sem datas vinculadas" />
          </label>
          <label className="grid gap-1 text-xs font-medium text-slate-700">Termo legal do contrato
            <input className={fieldClass + ' bg-slate-50'} readOnly value={selected?.termo_legal ?? ''} placeholder="Sem termo registrado" />
          </label>
        </div>

        {error && <div role="alert" className="mt-4 border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</div>}
        {notice && <div role="status" className="mt-4 border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{notice}</div>}

        <div className="mt-4 overflow-x-auto rounded-sm border border-slate-200">
          <table className="w-full min-w-[680px] border-collapse text-sm">
            <thead className="bg-slate-100 text-left text-xs font-semibold uppercase tracking-wide text-slate-700">
              <tr><th className="px-3 py-3">Pedido de origem</th><th className="px-3 py-3">Datas de venda</th><th className="px-3 py-3 text-center">Anexo digital</th><th className="px-3 py-3 text-center">Desconto na nota</th></tr>
            </thead>
            <tbody>
              {loading ? <tr><td colSpan={4} className="p-8 text-center text-slate-600">Carregando documentos fiscais…</td></tr>
                : docs.map((doc) => <tr key={doc.id} className="border-t border-slate-100 odd:bg-white even:bg-slate-50">
                  <td className="px-3 py-3 font-medium">{doc.pedido_origem ?? 'Sem pedido'}</td>
                  <td className="px-3 py-3">{doc.datas_venda || '—'}</td>
                  <td className="px-3 py-3 text-center">{doc.anexo_digital ? 'Possui' : 'Não possui'}</td>
                  <td className="px-3 py-3 text-center">{doc.desconto_nota ? 'Sim' : 'Não'}</td>
                </tr>)}
              {!loading && !docs.length && <tr><td colSpan={4} className="p-8 text-center text-slate-600">Nenhum documento fiscal encontrado.</td></tr>}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <p className="text-xs text-slate-600" aria-live="polite">{selected
            ? 'Pedido ' + selected.pedido_origem + ': ' + (selected.anexo_digital ? 'possui arquivo digital' : 'sem arquivo digital') + '.'
            : docs.length + ' registro(s) carregado(s); ' + unlinked.length + ' sem pedido vinculado.'}</p>
          <button type="button" onClick={() => void clearUnlinked()} disabled={!unlinked.length || loading || busy || !empresaId} className="inline-flex h-10 items-center gap-2 rounded-sm bg-red-700 px-3 text-sm font-semibold text-white hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-50">
            <Trash2 size={15} /> {busy ? 'Excluindo…' : `Excluir sem pedido (${unlinked.length})`}
          </button>
        </div>
      </section>
    </main>
  )
}
