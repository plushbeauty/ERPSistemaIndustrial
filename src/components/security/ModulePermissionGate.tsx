import { useEffect, useState, type ReactNode } from 'react'
import { supabase } from '../../lib/supabaseClient'

type AccessState =
  | { status: 'loading'; message: string }
  | { status: 'allowed'; message: '' }
  | { status: 'denied'; message: string }

type ModulePermissionGateProps = {
  permissionCode: string
  children: ReactNode
}

/**
 * Fail-closed guard for module entry points.
 * The RPCs run with the authenticated session; RLS remains the data boundary.
 */
export function ModulePermissionGate({ permissionCode, children }: ModulePermissionGateProps) {
  const [access, setAccess] = useState<AccessState>({
    status: 'loading',
    message: 'Validando sessão, empresa e permissão…',
  })

  useEffect(() => {
    let active = true

    const validate = async () => {
      try {
        const userResult = await supabase.auth.getUser()
        if (userResult.error || !userResult.data.user) {
          throw new Error('Sessão autenticada não encontrada.')
        }

        const [permissionResult, companyResult, masterResult] = await Promise.all([
          supabase.rpc('erp_has_permission', { p_code: permissionCode }),
          supabase.rpc('erp_current_empresa_id'),
          supabase.rpc('erp_is_master'),
        ])

        if (permissionResult.error) throw permissionResult.error
        if (companyResult.error) throw companyResult.error
        if (masterResult.error) throw masterResult.error
        if (permissionResult.data !== true) {
          throw new Error('Seu perfil não possui a permissão necessária para este módulo.')
        }
        if (!companyResult.data && masterResult.data !== true) {
          throw new Error('Nenhuma empresa ativa foi identificada para esta sessão.')
        }

        if (active) setAccess({ status: 'allowed', message: '' })
      } catch (error) {
        if (!active) return
        setAccess({
          status: 'denied',
          message: error instanceof Error
            ? error.message
            : 'Não foi possível validar o acesso. A operação foi bloqueada por segurança.',
        })
      }
    }

    void validate()
    return () => { active = false }
  }, [permissionCode])

  if (access.status === 'loading') {
    return <main className="grid min-h-[220px] place-items-center p-6 text-sm text-[#123B50]" role="status" aria-live="polite">{access.message}</main>
  }

  if (access.status === 'denied') {
    return <main className="mx-auto my-8 max-w-xl rounded-lg border border-[#D3E3EA] bg-white p-6 text-sm text-[#123B50]" role="alert">
      <h1 className="mb-2 text-base font-bold">Acesso não autorizado</h1>
      <p>{access.message}</p>
    </main>
  }

  return <>{children}</>
}
