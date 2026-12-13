/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-11-01
 * @REVISAO: REV-LOGIN-FOTO-INDUSTRIAL-20261101-01 — tela de acesso sobre a foto da planta, com cartão flutuante à direita
 * @STATUS_APROVACAO: LAYOUT APROVADO PELO PROPRIETÁRIO EM 2026-11-01 · contrato de autenticação inalterado
 */
import { FormEvent, ReactNode, useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { BadgeCheck, Building2, Eye, EyeOff, Gauge, Handshake, Lock, Mail, ShieldCheck, Sparkles } from 'lucide-react'
import { supabase, supabaseConfigurado } from './lib/supabaseClient'
import './styles/industrial-login.css'
import { getPublicSiteUrl } from './lib/siteUrl'

// Production marker: native Supabase Auth login.

type Props = {
  returnTo?: string
  masterMode?: boolean
  onLoginStateChange?: (state: 'idle' | 'authenticating' | 'unlocked' | 'error') => void
}

const pilaresSistema = [
  { rotulo: 'Produtividade', icone: Gauge },
  { rotulo: 'Qualidade', icone: BadgeCheck },
  { rotulo: 'Confiabilidade', icone: ShieldCheck },
  { rotulo: 'Parceria', icone: Handshake },
]

function AuthFrame({ children }: { children: ReactNode }) {
  return (
    <motion.main
      className="auth-screen"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.32 }}
    >
      <p className="auth-sr-only">
        SYSNQRA ERP &amp; SGQ Industrial — planta industrial iluminada no fim do expediente.
      </p>
      <div className="auth-shell">
        <header className="auth-brand">
          <span className="auth-brand-logo">
            <img src="/logo/logo-marca.png" alt="" />
            <span>SYSNQRA</span>
          </span>
          <div className="auth-brand-copy">
            <h2>Planejar. Controlar. <em>Evoluir.</em></h2>
            <p>Gestão inteligente para uma indústria mais eficiente.</p>
          </div>
        </header>
        {children}
      </div>
      <footer className="auth-statusbar">
        <span><b>SYSNQRA</b>&nbsp;ERP &amp; SGQ INDUSTRIAL</span>
        <span>Versão <em>{__APP_VERSION__}</em> · Autenticação Supabase</span>
        <span>Sua indústria <em>sempre à frente</em></span>
      </footer>
    </motion.main>
  )
}

function safeReturnTo(value?: string | null) {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/login')) {
    return '/pageprincipal'
  }
  return value
}

function normalizeIndustrialLogin(value: string) {
  return value.trim().toLowerCase()
}

type IndustrialDestination = { profile: Record<string, unknown>; empresa: Record<string, unknown> | null; isMaster: boolean; perfil: string }

function isTabletDevice() {
  if (typeof navigator === 'undefined') return false
  return /Tablet|iPad|Android(?!.*Mobile)/i.test(navigator.userAgent) || Math.min(window.innerWidth, window.innerHeight) >= 600 && Math.max(window.innerWidth, window.innerHeight) <= 1366 && navigator.maxTouchPoints > 1
}

function destinationAfterLogin(result: IndustrialDestination, requested?: string | null) {
  if (result.isMaster) return '/pageprincipal/master'
  if (isTabletDevice() || result.perfil === 'OPERADOR_FABRIL') return '/pageprincipal/chao-de-fabrica/portal-operador'
  const desktopProfiles = new Set(['DIRETOR', 'ADMINISTRADOR', 'ADMIN', 'PCP', 'PCPISTA', 'PLANEJADOR', 'PLANEJADOR_PCP'])
  if (desktopProfiles.has(result.perfil)) return '/pageprincipal'
  return safeReturnTo(requested)
}

async function validateIndustrialSession(userId: string): Promise<IndustrialDestination> {
  const { data: profile, error: profileError } = await supabase
    .from('erp_usuarios')
    .select('id,auth_user_id,empresa_id,nivel_admin,ativo,is_master,perfil,deleted_at,setor_id')
    .eq('auth_user_id', userId)
    .eq('ativo', true)
    .is('deleted_at', null)
    .maybeSingle()

  if (profileError) throw profileError
  if (!profile) throw new Error('Usuário autenticado, mas sem perfil ERP ativo.')
  if (profile.auth_user_id !== userId) {
    throw new Error('O vínculo entre Supabase Auth e o perfil ERP é inválido.')
  }

  const perfil = String(profile.perfil ?? '').trim().toUpperCase()
  const nivel = Number(profile.nivel_admin ?? 0)
  const isMaster =
    profile.is_master === true &&
    nivel >= 100 &&
    perfil === 'MASTER' &&
    profile.empresa_id === null &&
    (profile.setor_id === null || profile.setor_id === undefined)

  if (isMaster) {
    return { profile, empresa: null, isMaster: true, perfil }
  }

  if (profile.is_master === true || perfil === 'MASTER' || nivel >= 100) {
    throw new Error('Registro administrativo inconsistente. Acesso bloqueado.')
  }

  if (!profile.empresa_id) {
    throw new Error('Usuário autenticado sem empresa industrial vinculada.')
  }

  const { data: empresa, error: empresaError } = await supabase
    .from('erp_empresas')
    .select('id,razao_social,nome_fantasia,ativo')
    .eq('id', profile.empresa_id)
    .eq('ativo', true)
    .maybeSingle()

  if (empresaError) throw empresaError
  if (!empresa) {
    throw new Error('A empresa vinculada ao usuário está inexistente ou inativa.')
  }

  return { profile, empresa, isMaster: false, perfil }
}

export default function IndustrialLoginDirect({ returnTo, masterMode = false, onLoginStateChange }: Props) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    let alive = true

    async function bootstrap() {
      if (!supabaseConfigurado) {
        if (alive) setChecking(false)
        return
      }

      try {
        const { data, error: sessionError } = await supabase.auth.getSession()
        if (sessionError) throw sessionError

        const user = data.session?.user
        if (!user) {
          if (alive) setChecking(false)
          return
        }

        const result = await validateIndustrialSession(user.id)

        if (masterMode && !result.isMaster) {
          await supabase.auth.signOut()
          if (alive) {
            setError('Esta sessão não possui perfil MASTER autorizado.')
            setChecking(false)
          }
          return
        }

        if (alive) window.location.replace(destinationAfterLogin(result, returnTo))
      } catch (err) {
        console.error('[ERP login bootstrap]', err)
        await supabase.auth.signOut().catch(() => undefined)

        if (alive) {
          setError('A sessão anterior não possui acesso válido ao SYSNQRA ERP & SGQ INDUSTRIAL. Entre novamente.')
          setChecking(false)
        }
      }
    }

    void bootstrap()

    return () => {
      alive = false
    }
  }, [masterMode, returnTo])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setNotice('')

    if (!supabaseConfigurado) {
      setError('O ambiente do ERP não está configurado. Verifique VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY na Vercel.')
      return
    }

    const normalizedEmail = normalizeIndustrialLogin(email)

    if (!normalizedEmail || !password) {
      setError('Informe seu e-mail e sua senha.')
      return
    }

    if (!normalizedEmail.includes('@')) {
      setError('Use o e-mail cadastrado para entrar no SYSNQRA ERP & SGQ INDUSTRIAL.')
      return
    }

    setBusy(true)
    onLoginStateChange?.('authenticating')

    try {
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      })

      if (authError) throw authError
      if (!data.user) throw new Error('O Supabase não retornou uma sessão válida.')

      const result = await validateIndustrialSession(data.user.id)

      if (masterMode && !result.isMaster) {
        throw new Error('Este acesso não possui perfil MASTER autorizado.')
      }

      const destination = destinationAfterLogin(result, returnTo)
      const destinationName =
        result.empresa?.nome_fantasia ||
        result.empresa?.razao_social ||
        'ambiente Master'

      setNotice(
        `Acesso validado para ${destinationName}. Abrindo o ERP…`,
      )

      if (onLoginStateChange) {
        onLoginStateChange('unlocked')
        await new Promise(resolve => window.setTimeout(resolve, 650))
      }

      window.location.replace(destination)
    } catch (err) {
      console.error('[ERP login]', err)
      await supabase.auth.signOut().catch(() => undefined)

      const message = err instanceof Error ? err.message : 'Não foi possível entrar no ERP.'
      const friendly =
        /invalid login credentials/i.test(message)
          ? 'E-mail ou senha incorretos.'
          : /email not confirmed/i.test(message)
            ? 'O e-mail ainda não foi confirmado no Supabase.'
            : message

      setError(friendly)
      onLoginStateChange?.('error')
    } finally {
      setBusy(false)
    }
  }

  async function recover() {
    setError('')
    setNotice('')

    if (!supabaseConfigurado) {
      setError('O ambiente Supabase não está configurado na Vercel.')
      return
    }

    const normalizedEmail = normalizeIndustrialLogin(email)

    if (!normalizedEmail || !normalizedEmail.includes('@')) {
      setError('Informe seu e-mail corporativo para receber o link de recuperação.')
      return
    }

    setBusy(true)

    try {
      const { error: recoveryError } = await supabase.auth.resetPasswordForEmail(
        normalizedEmail,
        { redirectTo: `${getPublicSiteUrl()}/recuperar-senha` },
      )

      if (recoveryError) throw recoveryError

      setNotice(
        'Se o e-mail estiver cadastrado, as instruções de recuperação serão enviadas.',
      )
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível solicitar a recuperação.',
      )
    } finally {
      setBusy(false)
    }
  }

  if (checking) {
    return (
      <AuthFrame>
        <section className="auth-panel" aria-busy="true">
          <div className="auth-loading-card">
            <span className="auth-overline">SYSNQRA • ACESSO SEGURO</span>
            <h1>Preparando seu<br /><em>acesso.</em></h1>
            <p className="auth-description">
              Validando a sessão do SYSNQRA ERP &amp; SGQ INDUSTRIAL no Supabase Auth e no perfil ERP da sua empresa…
            </p>
            <div className="auth-loading-bar"><i /></div>
            <div className="auth-security-note">
              <ShieldCheck size={16} />
              <span>Nenhum dado é liberado antes da validação do perfil, da empresa vinculada e do status do acesso.</span>
            </div>
          </div>
        </section>
      </AuthFrame>
    )
  }

  return (
    <AuthFrame>
      <section className="auth-panel" aria-label="Formulário de acesso ao SYSNQRA ERP &amp; SGQ INDUSTRIAL">
        <div className="auth-panel-inner">
          <div className="auth-heading">
            <span className="auth-overline">{masterMode ? 'SYSNQRA • LOGIN MASTER' : 'SYSNQRA • ACESSO SEGURO'}</span>
            <span className="auth-status"><i /> Ambiente protegido</span>
          </div>

          <h1>
            {masterMode ? 'Telas Master' : 'Bem-vindo ao SYSNQRA'}<br />
            <em>{masterMode ? 'Área do proprietário' : 'ERP Industrial'}</em>
          </h1>

          <p className="auth-description">
            {masterMode
              ? 'Área reservada ao proprietário do projeto. O perfil MASTER é conferido no banco antes de qualquer tela abrir.'
              : 'Acesse sua conta para continuar. Empresa, perfil e status são conferidos no banco antes de liberar o ambiente.'}
          </p>

          <form className="auth-form" onSubmit={submit}>
            <label htmlFor="erp-direct-email">E-mail</label>
            <div className="auth-input-wrap">
              <Mail size={17} className="auth-input-icon" aria-hidden="true" />
              <input
                id="erp-direct-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="seu@email.com"
                autoComplete="username"
                autoFocus
                required
              />
            </div>

            <div className="auth-label-row">
              <label htmlFor="erp-direct-password">Senha</label>
              <button type="button" className="auth-text-button" onClick={recover} disabled={busy}>
                Esqueci minha senha
              </button>
            </div>

            <div className="auth-input-wrap">
              <Lock size={17} className="auth-input-icon" aria-hidden="true" />
              <input
                id="erp-direct-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Digite sua senha"
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="auth-password-toggle"
                aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                onClick={() => setShowPassword((value) => !value)}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            {error && <div className="auth-message auth-error" role="alert">{error}</div>}
            {notice && <div className="auth-message auth-notice" role="status">{notice}</div>}

            <motion.button
              className="auth-submit"
              type="submit"
              disabled={busy}
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.985 }}
            >
              {busy ? (
                <>
                  <span className="auth-spinner" />
                  Entrando…
                </>
              ) : (
                <>
                  Entrar no sistema
                </>
              )}
            </motion.button>

          </form>

          {!masterMode && (
            <>
              <div className="auth-divider">Ainda não tem ambiente</div>
              <a className="auth-register" href="/cadastro-empresa">
                <Building2 size={16} /> Cadastrar minha empresa
              </a>
              <a className="auth-trial" href={'/cadastro-empresa?modo=trial&plano=profissional'}>
                <Sparkles size={16} /> Começar teste grátis de 15 dias
              </a>
            </>
          )}

          <div className="auth-divider">{masterMode ? 'Princípios do painel' : 'Pilares do sistema'}</div>
          <ul className="auth-pillars">
            {pilaresSistema.map(({ rotulo, icone: Icone }) => (
              <li key={rotulo}>
                <Icone size={16} aria-hidden="true" />
                <span>{rotulo}</span>
              </li>
            ))}
          </ul>

          <div className="auth-security-note">
            <ShieldCheck size={16} />
            <span>Autenticação feita pelo Supabase Auth. Nenhuma senha é armazenada no navegador.</span>
          </div>

          <div className="auth-footer">
            <a href="/planos">Ver planos</a>
            <span>·</span>
            <a href="/">Site institucional</a>
            <span>·</span>
            <a href="/contato">Suporte</a>
          </div>
        </div>
      </section>
    </AuthFrame>
  )
}
