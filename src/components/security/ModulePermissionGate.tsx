/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-04
 * @REVISAO: REV-SECURITY-MODULE-PERMISSION-GATE-20261204-01
 * @FINALIDADE: Validar sessão Supabase e permissão RBAC antes de renderizar módulos.
 * @STATUS_APROVACAO: COMPONENTE ADITIVO; RLS E AUTORIZAÇÃO NO BANCO PERMANECEM OBRIGATÓRIOS.
 */
import { useEffect, useState, type ReactNode } from 'react'
import { supabase } from '../../lib/supabaseClient'

type Props = { permissionCode: string; children: ReactNode }

export function ModulePermissionGate({ permissionCode, children }: Props) {
  const [state, setState] = useState<'checking' | 'allowed' | 'denied' | 'error'>('checking')
  useEffect(() => {
    let active = true
    const validate = async () => {
      try {
        const { data: authData, error: authError } = await supabase.auth.getUser()
        if (authError) throw authError
        if (!authData.user) { if (active) setState('denied'); return }
        const { data, error } = await supabase.rpc('erp_has_permission', { p_code: permissionCode })
        if (error) throw error
        if (active) setState(data === true ? 'allowed' : 'denied')
      } catch {
        if (active) setState('error')
      }
    }
    void validate()
    return () => { active = false }
  }, [permissionCode])
  if (state === 'checking') return <section role="status" aria-live="polite" className="rounded-lg border border-slate-200 bg-white p-4 text-xs text-slate-600">Validando sessão e permissão do módulo…</section>
  if (state === 'denied') return <section role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs font-semibold text-amber-900">Acesso não autorizado. Seu perfil não possui a permissão necessária.</section>
  if (state === 'error') return <section role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-900">Não foi possível validar a permissão no Supabase. O acesso foi bloqueado por segurança.</section>
  return <>{children}</>
}
