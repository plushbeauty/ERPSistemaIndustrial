/**
 * @AUTOR: FernandoSchu
 * @DATA_REVISAO: 2026-12-02
 * @REVISAO: PCP-ORDENS-PRODUCAO-ROTA-RBAC-001
 * Reutiliza o fluxo de OP/MRP existente, com verificação RBAC e escopo de empresa.
 */
import { useEffect, useState } from 'react'
import { AlertTriangle, ShieldCheck } from 'lucide-react'
import { supabase } from '../../../lib/supabaseClient'
import PCPOrdens from '../../PCPOrdens'

export default function PCPOrdensProducao(){
 const [loading,setLoading]=useState(true)
 const [error,setError]=useState('')
 const [canEdit,setCanEdit]=useState(false)
 useEffect(()=>{
  let active=true
  async function check(){
   try{
    const [tenant,view,edit]=await Promise.all([
     supabase.rpc('erp_current_empresa_id'),
     supabase.rpc('erp_has_permission',{p_modulo:'pcp',p_acao:'visualizar'}),
     supabase.rpc('erp_has_permission',{p_modulo:'pcp',p_acao:'editar'})
    ])
    if(tenant.error)throw tenant.error
    if(view.error)throw view.error
    if(edit.error)throw edit.error
    if(typeof tenant.data!=='string'||!tenant.data)throw new Error('Empresa da sessão não identificada.')
    if(view.data!==true)throw new Error('Seu perfil não possui permissão para visualizar Ordens de Produção.')
    if(active)setCanEdit(edit.data===true)
   }catch(e){if(active)setError(e instanceof Error?e.message:'Falha ao validar permissões do PCP.')}
   finally{if(active)setLoading(false)}
  }
  void check()
  return()=>{active=false}
 },[])
 if(loading)return <main className="erp-horizontal-workspace pcp-modern-page pcp-hosted-by-synqra p-4" role="status">Validando empresa e permissões do PCP…</main>
 if(error)return <main className="erp-horizontal-workspace pcp-modern-page pcp-hosted-by-synqra p-4"><div role="alert" className="flex items-center gap-2 rounded-lg border border-rose-300 bg-rose-50 p-3 text-sm text-rose-800"><AlertTriangle size={16}/>{error}</div></main>
 return <div className="erp-horizontal-workspace pcp-modern-page pcp-hosted-by-synqra min-w-0">
  {!canEdit&&<div role="status" className="mx-3 mt-3 flex items-center gap-2 rounded-lg border border-sky-200 bg-sky-50 p-2 text-xs text-sky-900"><ShieldCheck size={14}/>Acesso somente para consulta. As ações de edição estão desabilitadas.</div>}
  <fieldset disabled={!canEdit} className="min-w-0 border-0 p-0" style={{minInlineSize:0}}><PCPOrdens/></fieldset>
 </div>
}
