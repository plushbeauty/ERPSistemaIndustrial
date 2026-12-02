/**
 * @AUTOR: FernandoSch
 * @REVISAO: REV-FISCAL-AUDITORIA-DOCUMENTAL-TENANT-20261202-01
 * @STATUS: CONSULTA REAL POR EMPRESA; EXCLUSÃO PERMANENTE REMOVIDA ATÉ EXISTIR FLUXO AUDITÁVEL.
 */
import { RefreshCw, Search } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'

type Doc = {
  id: string
  pedido_origem: string | null
  datas_venda: string | null
  termo_legal: string | null
  anexo_digital: boolean
  desconto_nota: boolean
  criado_em: string | null
}

export default function AuditoriaDocumental() {
  const [empresaId, setEmpresaId] = useState('')
  const [docs, setDocs] = useState<Doc[]>([])
  const [pedido, setPedido] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    setNotice('')
    try {
      const company = await supabase.rpc('erp_current_empresa_id')
      if (company.error) throw company.error
      if (!company.data) throw new Error('Selecione uma empresa na sessão para consultar a auditoria documental. O Master não consulta documentos de todos os tenants nesta tela.')
      const tenant = String(company.data)
      setEmpresaId(tenant)
      const result = await supabase.from('erp_fiscal_documentos')
        .select('id,pedido_origem,datas_venda,termo_legal,anexo_digital,desconto_nota,criado_em')
        .eq('empresa_id', tenant)
        .order('criado_em', { ascending: false })
        .limit(100)
      if (result.error) throw result.error
      setDocs((result.data ?? []) as Doc[])
      setNotice('Consulta concluída no escopo da empresa selecionada.')
    } catch (cause) {
      setDocs([])
      setEmpresaId('')
      setError(cause instanceof Error ? cause.message : 'Não foi possível consultar os documentos fiscais.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void load() }, [load])

  const selected = useMemo(() => docs.find(doc => doc.pedido_origem === pedido.trim()), [docs, pedido])
  const unlinked = useMemo(() => docs.filter(doc => !doc.pedido_origem), [docs])
  const fieldClass = 'h-10 rounded-sm border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-100'

  return (
    <main className="erp-dense fiscal-workspace min-h-full bg-slate-50 p-3 text-slate-900">
      <section className="rounded-sm border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Governança e auditoria documental</h2>
            <p className="mt-1 text-xs text-slate-600">Até 100 documentos recentes da empresa selecionada; sem leitura global entre empresas.</p>
          </div>
          <button type="button" onClick={() => void load()} disabled={loading} className="inline-flex h-10 items-center gap-2 rounded-sm bg-[#2D8DB8] px-3 text-sm font-semibold text-white hover:bg-[#23769b] disabled:opacity-50">
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} /> Atualizar
          </button>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <label className="grid gap-1 text-xs font-medium text-slate-700">Pedido de origem
            <div className="relative"><Search size={14} className="absolute left-3 top-3 text-slate-400" /><input className={fieldClass + ' w-full pl-8'} value={pedido} onChange={event => setPedido(event.target.value)} placeholder="Informe o pedido" /></div>
          </label>
          <label className="grid gap-1 text-xs font-medium text-slate-700">Datas de venda cruzadas
            <input className={fieldClass + ' bg-slate-50'} readOnly value={selected?.datas_venda ?? ''} placeholder="Sem datas vinculadas" />
          </label>
          <label className="grid gap-1 text-xs font-medium text-slate-700">Termo legal do contrato
            <input className={fieldClass + ' bg-slate-50'} readOnly value={selected?.termo_legal ?? ''} placeholder="Sem termo registrado" />
          </label>
        </div>
        {error && <div role="alert" className="mt-4 border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</div>}
        {notice && <div role="status" className="mt-4 border border-sky-200 bg-sky-50 px-3 py-2 text-sm text-sky-900">{notice}</div>}
        <div className="mt-4 overflow-x-auto rounded-sm border border-slate-200">
          <table className="w-full min-w-[680px] border-collapse text-sm">
            <thead className="bg-slate-100 text-left text-xs font-semibold uppercase tracking-wide text-slate-700">
              <tr><th className="px-3 py-3">Pedido de origem</th><th className="px-3 py-3">Datas de venda</th><th className="px-3 py-3 text-center">Anexo digital</th><th className="px-3 py-3 text-center">Desconto na nota</th></tr>
            </thead>
            <tbody>
              {loading ? <tr><td colSpan={4} className="p-8 text-center text-slate-600">Carregando documentos fiscais…</td></tr>
                : docs.map(doc => <tr key={doc.id} className="border-t border-slate-100 odd:bg-white even:bg-slate-50">
                  <td className="px-3 py-3 font-medium">{doc.pedido_origem ?? 'Sem pedido'}</td>
                  <td className="px-3 py-3">{doc.datas_venda || '—'}</td>
                  <td className="px-3 py-3 text-center">{doc.anexo_digital ? 'Possui' : 'Não possui'}</td>
                  <td className="px-3 py-3 text-center">{doc.desconto_nota ? 'Sim' : 'Não'}</td>
                </tr>)}
              {!loading && !docs.length && <tr><td colSpan={4} className="p-8 text-center text-slate-600">Nenhum documento fiscal encontrado para esta empresa.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <p className="text-xs text-slate-600" aria-live="polite">{empresaId ? `${docs.length} registro(s) carregado(s); ${unlinked.length} sem pedido vinculado.` : 'Empresa não selecionada.'}</p>
          <p className="text-xs font-medium text-amber-800">Exclusão permanente desativada: a tabela não possui nesta tela uma rotina de arquivamento e trilha de auditoria para essa ação.</p>
        </div>
      </section>
    </main>
  )
}
