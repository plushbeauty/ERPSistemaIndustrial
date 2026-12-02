/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-02
 * @REVISAO: REV-AUDITORIA-DOCUMENTAL-TENANT-READONLY-20261202-01
 * @STATUS_APROVACAO: LEITURA ISOLADA POR EMPRESA; EXCLUSÃO DESABILITADA ATÉ EXISTIR SOFT DELETE/AUDIT TRAIL VALIDADO.
 */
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

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const tenant = await supabase.rpc('erp_current_empresa_id')
      if (tenant.error) throw tenant.error
      if (!tenant.data) throw new Error('Empresa da sessão não identificada. A consulta foi bloqueada.')
      const activeCompany = String(tenant.data)
      setEmpresaId(activeCompany)

      const result = await supabase.from('erp_fiscal_documentos')
        .select('id,pedido_origem,datas_venda,termo_legal,anexo_digital,desconto_nota,criado_em')
        .eq('empresa_id', activeCompany)
        .order('criado_em', { ascending: false })
        .limit(100)
      if (result.error) throw result.error
      setDocs((result.data ?? []) as Doc[])
    } catch (cause) {
      setDocs([])
      setEmpresaId('')
      setError(cause instanceof Error ? cause.message : 'Não foi possível carregar os documentos fiscais.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void load() }, [load])

  const selected = useMemo(() => docs.find((doc) => doc.pedido_origem === pedido.trim()), [docs, pedido])
  const unlinked = useMemo(() => docs.filter((doc) => !doc.pedido_origem), [docs])

  return (
    <main className="fiscal-workspace min-h-full p-3">
      <section className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-base font-semibold text-slate-900">Governança e auditoria documental</h1>
            <p className="mt-1 text-xs text-slate-600">Documentos fiscais da empresa ativa, limitados aos 100 registros mais recentes.</p>
          </div>
          <button type="button" className="erp-btn-secondary" onClick={() => void load()} disabled={loading}>
            {loading ? 'Atualizando…' : 'Atualizar'}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <label className="grid gap-1 text-xs font-medium text-slate-700">Pedido de origem
            <input value={pedido} onChange={(event) => setPedido(event.target.value)} placeholder="Informe o pedido" />
          </label>
          <label className="grid gap-1 text-xs font-medium text-slate-700">Datas de venda cruzadas
            <input readOnly value={selected?.datas_venda ?? ''} placeholder="Sem datas vinculadas" />
          </label>
          <label className="grid gap-1 text-xs font-medium text-slate-700">Termo legal do contrato
            <input readOnly value={selected?.termo_legal ?? ''} placeholder="Sem termo registrado" />
          </label>
        </div>

        {error && <div role="alert" className="mt-4 border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</div>}

        <div className="mt-4 overflow-x-auto rounded-md border border-slate-200">
          <table className="w-full min-w-[680px] border-collapse text-left">
            <thead>
              <tr><th>Pedido de origem</th><th>Datas de venda</th><th className="text-center">Anexo digital</th><th className="text-center">Desconto na nota</th></tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={4} className="p-8 text-center text-slate-600">Carregando documentos fiscais…</td></tr>}
              {!loading && docs.map((doc) => <tr key={doc.id}>
                <td className="font-medium">{doc.pedido_origem ?? 'Sem pedido'}</td>
                <td>{doc.datas_venda || '—'}</td>
                <td className="text-center">{doc.anexo_digital ? 'Possui' : 'Não possui'}</td>
                <td className="text-center">{doc.desconto_nota ? 'Sim' : 'Não'}</td>
              </tr>)}
              {!loading && !docs.length && <tr><td colSpan={4} className="p-8 text-center text-slate-600">Nenhum documento fiscal cadastrado para esta empresa.</td></tr>}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <p className="text-xs text-slate-600" aria-live="polite">
            {selected ? `Anexo do pedido ${selected.pedido_origem}: ${selected.anexo_digital ? 'possui arquivo digital' : 'sem arquivo digital'}.` : `${docs.length} registro(s) carregado(s); ${unlinked.length} sem pedido vinculado.`}
          </p>
          <p className="text-xs text-slate-600">
            Exclusão permanente desativada: a tabela atual não possui soft delete nem trilha de auditoria de exclusão confirmada.
          </p>
        </div>
      </section>
    </main>
  )
}
