/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-02
 * @REVISAO: REV-FISCAL-AUDITORIA-DOCUMENTAL-TENANT-20261202-02
 * @STATUS_APROVACAO: CONSULTA E EXCLUSÃO LIMITADA À EMPRESA ATIVA; EXCLUSÃO EXIGE CONFIRMAÇÃO.
 */
import { RefreshCw, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'

type Doc = { id: string; pedido_origem: string | null; datas_venda: string | null; termo_legal: string | null; anexo_digital: boolean; desconto_nota: boolean; criado_em?: string }

export default function AuditoriaDocumental() {
  const [empresaId, setEmpresaId] = useState('')
  const [docs, setDocs] = useState<Doc[]>([])
  const [pedido, setPedido] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')

  const load = useCallback(async (tenant: string) => {
    setError('')
    setLoading(true)
    try {
      const result = await supabase.from('erp_fiscal_documentos')
        .select('id,pedido_origem,datas_venda,termo_legal,anexo_digital,desconto_nota,criado_em')
        .eq('empresa_id', tenant)
        .order('criado_em', { ascending: false })
        .limit(100)
      if (result.error) throw result.error
      setDocs((result.data ?? []) as Doc[])
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Falha ao carregar documentos fiscais.')
      setDocs([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    const initialize = async () => {
      setLoading(true)
      try {
        const company = await supabase.rpc('erp_current_empresa_id')
        if (company.error) throw company.error
        if (!company.data) throw new Error('Empresa da sessão não identificada.')
        const tenant = String(company.data)
        if (!active) return
        setEmpresaId(tenant)
        await load(tenant)
      } catch (cause) {
        if (active) { setError(cause instanceof Error ? cause.message : 'Falha ao identificar empresa.'); setLoading(false) }
      }
    }
    void initialize()
    return () => { active = false }
  }, [load])

  const selected = useMemo(() => docs.find((doc) => doc.pedido_origem === pedido.trim()), [docs, pedido])
  const unlinked = useMemo(() => docs.filter((doc) => !doc.pedido_origem), [docs])

  const clearUnlinked = async () => {
    if (!empresaId || !unlinked.length || busy) return
    const confirmed = window.confirm(`Excluir permanentemente ${unlinked.length} registro(s) sem pedido vinculado desta empresa, entre os 100 registros exibidos?`)
    if (!confirmed) return
    setBusy(true); setError(''); setNotice('')
    try {
      const result = await supabase.from('erp_fiscal_documentos').delete()
        .eq('empresa_id', empresaId)
        .in('id', unlinked.map((doc) => doc.id))
      if (result.error) throw result.error
      setNotice(`${unlinked.length} registro(s) sem pedido foram excluídos da empresa ativa.`)
      await load(empresaId)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Falha ao excluir documentos sem pedido.')
    } finally { setBusy(false) }
  }

  const fieldClass = 'h-[36px] rounded-md border border-[#d3e3ea] bg-white px-3 text-[12px] text-[#123b50]'
  return (
    <main className="erp-dense fiscal-workspace min-h-full bg-[#f4fbfd] p-3 text-[#123b50]">
      <section className="rounded-lg border border-[#d3e3ea] bg-white p-3 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="text-[12px] font-bold uppercase tracking-wide">Governança e auditoria documental</h2><p className="mt-1 text-[11px] text-[#5d7482]">Consulta os 100 documentos fiscais mais recentes da empresa ativa.</p></div>
          <button type="button" onClick={() => empresaId && void load(empresaId)} disabled={loading || busy || !empresaId} className="inline-flex h-[36px] items-center gap-2 rounded-md bg-[#2d8db8] px-3 text-[11px] font-bold text-white disabled:opacity-50"><RefreshCw size={14} className={loading ? 'animate-spin' : ''} />Atualizar</button>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <label className="grid gap-1 text-[11px] font-semibold">Pedido de origem<input className={fieldClass} value={pedido} onChange={(event) => setPedido(event.target.value)} placeholder="Informe o pedido" /></label>
          <label className="grid gap-1 text-[11px] font-semibold">Datas de venda cruzadas<input className={`${fieldClass} bg-[#f4fbfd]`} readOnly value={selected?.datas_venda ?? ''} placeholder="Sem datas vinculadas" /></label>
          <label className="grid gap-1 text-[11px] font-semibold">Termo legal do contrato<input className={`${fieldClass} bg-[#f4fbfd]`} readOnly value={selected?.termo_legal ?? ''} placeholder="Sem termo registrado" /></label>
        </div>
        {error && <div role="alert" className="ips-alert mt-3">{error}</div>}
        {notice && <div role="status" className="ips-notice mt-3">{notice}</div>}
        <div className="mt-3 max-h-[320px] overflow-auto rounded-md border border-[#d3e3ea]">
          <table className="w-full min-w-[680px] border-collapse text-[11px]">
            <thead className="sticky top-0 bg-[#123b50] text-left text-white"><tr><th className="px-3 py-2">Pedido de origem</th><th className="px-3 py-2">Datas de venda</th><th className="px-3 py-2 text-center">Anexo digital</th><th className="px-3 py-2 text-center">Desconto na nota</th></tr></thead>
            <tbody>
              {loading && <tr><td colSpan={4} className="p-8 text-center">Carregando documentos fiscais…</td></tr>}
              {!loading && docs.map((doc) => <tr key={doc.id} className="border-t border-[#d3e3ea] odd:bg-white even:bg-[#f4fbfd]"><td className="px-3 py-2">{doc.pedido_origem ?? 'Sem pedido'}</td><td className="px-3 py-2">{doc.datas_venda || '—'}</td><td className="px-3 py-2 text-center">{doc.anexo_digital ? 'Possui' : 'Não possui'}</td><td className="px-3 py-2 text-center">{doc.desconto_nota ? 'Sim' : 'Não'}</td></tr>)}
              {!loading && !docs.length && <tr><td colSpan={4} className="p-8 text-center text-[#5d7482]">Nenhum documento fiscal encontrado nesta empresa.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#d3e3ea] pt-3">
          <p className="text-[11px] text-[#5d7482]">{selected ? `Pedido ${selected.pedido_origem}: ${selected.anexo_digital ? 'possui arquivo digital' : 'sem arquivo digital'}.` : `${docs.length} registro(s) carregado(s); ${unlinked.length} sem pedido vinculado.`}</p>
          <button type="button" onClick={() => void clearUnlinked()} disabled={!unlinked.length || loading || busy || !empresaId} className="inline-flex h-[36px] items-center gap-2 rounded-md bg-[#b43c45] px-3 text-[11px] font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"><Trash2 size={14} />{busy ? 'Excluindo…' : `Excluir sem pedido (${unlinked.length})`}</button>
        </div>
      </section>
    </main>
  )
}
