import { useEffect, useState, type ReactNode } from 'react'
import { supabase } from '../../lib/supabaseClient'

type Props = { children: ReactNode }

export default function PCPRouteSecurityGate({ children }: Props) {
  const [state, setState] = useState<{ loading: boolean; error: string }>({ loading: true, error: '' })

  useEffect(() => {
    let active = true
    const validate = async () => {
      try {
        const { data: authData, error: authError } = await supabase.auth.getUser()
        if (authError) throw authError
        if (!authData.user) throw new Error('Sessão não autenticada.')

        const { data: usuario, error: usuarioError } = await supabase
          .from('erp_usuarios')
          .select('empresa_id')
          .eq('auth_user_id', authData.user.id)
          .eq('ativo', true)
          .is('deleted_at', null)
          .maybeSingle()
        if (usuarioError) throw usuarioError
        if (!usuario?.empresa_id) throw new Error('Usuário sem empresa ativa vinculada.')

        const { data: permitido, error: permissionError } = await supabase.rpc('erp_has_permission', {
          p_modulo: 'production',
          p_acao: 'read',
        })
        if (permissionError) throw permissionError
        if (permitido !== true) throw new Error('Perfil sem permissão production.read para consultar máquinas, OPs e programação.')
        if (active) setState({ loading: false, error: '' })
      } catch (cause) {
        if (active) setState({
          loading: false,
          error: cause instanceof Error ? cause.message : 'Falha ao validar sessão, empresa e permissão do PCP.',
        })
      }
    }
    void validate()
    return () => { active = false }
  }, [])

  if (state.loading) return <div className="flex min-h-[180px] items-center justify-center text-sm text-[#123B50]" role="status">Validando sessão, empresa e permissões do PCP...</div>
  if (state.error) return <div className="rounded border border-[#D3E3EA] bg-[#F4FBFD] p-4 text-sm text-[#123B50]" role="alert">{state.error}</div>
  return <>{children}</>
}
