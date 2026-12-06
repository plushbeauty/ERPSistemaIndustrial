/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-04
 * @REVISAO: REV-PCP-ORDENS-PRODUCAO-20261204-01
 * @FINALIDADE: Gerenciar ordens de produção com permissões de produção, vendas e MRP.
 * @STATUS_APROVACAO: INTEGRAÇÃO DE ROTA AUTORIZADA EM 2026-12-04; PADRONIZAÇÃO VISUAL E HOMOLOGAÇÃO FUNCIONAL PENDENTES.
 */
/**
 * @AUTOR: FernandoSchu
 * @DATA_REVISAO: 2026-12-04
 * @REVISAO: REV-PCP-ORDENS-RESTAURACAO-20261204-01
 * Permissões alinhadas às políticas RLS de produção, vendas e MRP.
 */
import { useEffect, useState } from 'react'
import { AlertTriangle, ShieldCheck } from 'lucide-react'
import { supabase } from '../../../lib/supabaseClient'
import PCPOrdens from '../../PCPOrdens'

export default function PCPOrdensProducao() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [canEdit, setCanEdit] = useState(false)
  const [canReadSales, setCanReadSales] = useState(false)

  useEffect(() => {
    let active = true
    async function check() {
      try {
        const [tenant, view, edit, productionRead, productionUpdate, productionCreate, salesRead, purchasesRead, purchasesCreate, purchasesUpdate, purchasesApprove, comprasRead, master] = await Promise.all([
          supabase.rpc('erp_current_empresa_id'),
          supabase.rpc('erp_has_permission', { p_modulo: 'pcp', p_acao: 'visualizar' }),
          supabase.rpc('erp_has_permission', { p_modulo: 'pcp', p_acao: 'editar' }),
          supabase.rpc('erp_has_permission', { p_code: 'production.read' }),
          supabase.rpc('erp_has_permission', { p_code: 'production.update' }),
          supabase.rpc('erp_has_permission', { p_code: 'production.create' }),
          supabase.rpc('erp_has_permission', { p_code: 'sales.read' }),
          supabase.rpc('erp_has_permission', { p_code: 'purchases.read' }),
          supabase.rpc('erp_has_permission', { p_code: 'purchases.create' }),
          supabase.rpc('erp_has_permission', { p_code: 'purchases.update' }),
          supabase.rpc('erp_has_permission', { p_code: 'purchases.approve' }),
          supabase.rpc('erp_has_permission', { p_modulo: 'compras', p_acao: 'ver' }),
          supabase.rpc('erp_is_master')
        ])
        if (tenant.error) throw tenant.error
        for (const result of [view, edit, productionRead, productionUpdate, productionCreate, salesRead, purchasesRead, purchasesCreate, purchasesUpdate, purchasesApprove, comprasRead, master]) {
          if (result.error) throw result.error
        }
        if (typeof tenant.data !== 'string' || !tenant.data) throw new Error('Empresa da sessão não identificada.')
        if (view.data !== true || productionRead.data !== true) throw new Error('Seu perfil não possui permissão de consulta PCP/produção para Ordens de Produção.')
        const isMaster = master.data === true
        const mayCalculateMRP = isMaster || (productionCreate.data === true && (purchasesRead.data === true || purchasesCreate.data === true || purchasesUpdate.data === true || purchasesApprove.data === true || comprasRead.data === true))
        if (active) {
          setCanEdit(isMaster || (edit.data === true && productionUpdate.data === true && productionCreate.data === true && mayCalculateMRP))
          setCanReadSales(isMaster || salesRead.data === true)
        }
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Falha ao validar permissões do PCP.')
      } finally {
        if (active) setLoading(false)
      }
    }
    void check()
    return () => { active = false }
  }, [])

  if (loading) return <main className="erp-horizontal-workspace pcp-modern-page pcp-hosted-by-synqra p-4" role="status">Validando empresa e permissões do PCP…</main>
  if (error) return <main className="erp-horizontal-workspace pcp-modern-page pcp-hosted-by-synqra p-4"><div role="alert" className="flex items-center gap-2 rounded-lg border border-rose-300 bg-rose-50 p-3 text-sm text-rose-800"><AlertTriangle size={16} />{error}</div></main>
  if (!canReadSales) return <main className="erp-horizontal-workspace pcp-modern-page pcp-hosted-by-synqra p-4"><div role="alert" className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">Seu perfil não possui a permissão sales.read necessária para consultar pedidos vinculados às ordens de produção.</div></main>
  return <div className="erp-horizontal-workspace pcp-modern-page pcp-hosted-by-synqra min-w-0">
    {!canEdit && <div role="status" className="mx-3 mt-3 flex items-center gap-2 rounded-lg border border-sky-200 bg-sky-50 p-2 text-xs text-sky-900"><ShieldCheck size={14} />Acesso somente para consulta. As ações de edição e liberação estão desabilitadas.</div>}
    <fieldset disabled={!canEdit} className="min-w-0 border-0 p-0" style={{ minInlineSize: 0 }}>
      <PCPOrdens />
    </fieldset>
  </div>
}
