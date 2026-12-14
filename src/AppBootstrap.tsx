/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-13
 * @REVISAO: REV-BOOTSTRAP-ROTAS-SEGURAS-20261213-02 — telas de carregamento e falha no padrão visual azul-marinho SGQ, responsivo para celular
 * @STATUS_APROVACAO: ROTAS /, /home, login, operador e área autenticada restauradas; AccessGate, sessão e regras MASTER/empresa preservados
 */
import { Component, type ComponentType, lazy, Suspense, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import IndustrialLoginDirect from './IndustrialLoginDirect'
import { supabase, supabaseConfigurado } from './lib/supabaseClient'

import './styles/index.css'
import './styles/public-industrial.css'
import './styles/public-home-v2.css'
import './styles/industrial-public-restoration.css'
import './styles/visual-showcase-2026.css'

type LazyModule = { default?: ComponentType<unknown>; [key: string]: unknown }

function lazyPage(loader: () => Promise<LazyModule>, exportName: string) {
  return lazy(async () => {
    const module = await loader()
    const component = module.default ?? module[exportName]
    if (typeof component !== 'function' && typeof component !== 'object') {
      throw new Error('LAZY_EXPORT_MISSING: ' + exportName)
    }
    return { default: component as ComponentType<unknown> }
  })
}

const PublicIndustrialHome = lazyPage(() => import('./PublicIndustrialHome'), 'PublicIndustrialHome')
const AppEntryV2 = lazyPage(() => import('./AppEntryV2'), 'AppEntryV2')
const SetupADMInicial = lazyPage(() => import('./pages/SetupADMInicial'), 'SetupADMInicial')
const StaffOperatorLogin = lazyPage(() => import('./pages/StaffOperatorLogin'), 'StaffOperatorLogin')
const publicPaths = new Set(['/', '/home', '/login', '/login-operador', '/planos', '/cadastro-empresa', '/ativar-acesso', '/blog', '/contato'])

const bootstrapStyles = `
.sgq-boot-screen{--sgq-ink:#123b50;--sgq-action:#087f9d;--sgq-line:#d6e0e7;--sgq-surface:#f4f8fa;--sgq-muted:#587080;min-height:100vh;min-height:100dvh;display:grid;place-items:center;padding:16px;background:var(--sgq-surface);color:var(--sgq-ink);font-family:Inter,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;box-sizing:border-box}
.sgq-boot-screen *{box-sizing:border-box}
.sgq-boot-card{width:min(580px,100%);background:#fff;border:1px solid var(--sgq-line);border-top:4px solid var(--sgq-ink);border-radius:3px;padding:20px;box-shadow:0 12px 32px rgba(18,59,80,.08)}
.sgq-boot-eyebrow{display:inline-flex;align-items:center;gap:6px;font-size:10px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--sgq-action);margin:0 0 8px}
.sgq-boot-title{margin:0 0 8px;font-size:21px;line-height:1.25;font-weight:800;letter-spacing:-.02em;color:var(--sgq-ink)}
.sgq-boot-desc{margin:0;font-size:13px;line-height:1.55;color:var(--sgq-muted)}
.sgq-boot-log{margin:14px 0 0;padding:12px;border:1px solid #fecdd3;border-radius:3px;background:#fff1f2;color:#9f1239;font-size:11px;line-height:1.45;white-space:pre-wrap;word-break:break-word;overflow-wrap:anywhere;max-height:180px;overflow-y:auto}
.sgq-boot-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}
.sgq-boot-btn,.sgq-boot-btn-primary{display:inline-flex;align-items:center;justify-content:center;min-height:36px;padding:0 14px;border-radius:3px;font-size:12px;font-weight:700;cursor:pointer;text-decoration:none;transition:background-color .15s,border-color .15s}
.sgq-boot-btn-primary{border:1px solid var(--sgq-action);background:var(--sgq-action);color:#fff}
.sgq-boot-btn-primary:hover{background:#0b6c86;border-color:#0b6c86}
.sgq-boot-btn{border:1px solid var(--sgq-line);background:#fff;color:var(--sgq-ink)}
.sgq-boot-btn:hover{border-color:var(--sgq-action);background:#edf7fa}
.sgq-boot-loader-card{width:min(400px,100%);background:#fff;border:1px solid var(--sgq-line);border-top:4px solid var(--sgq-ink);border-radius:3px;padding:24px 20px;text-align:center;box-shadow:0 10px 28px rgba(18,59,80,.06)}
.sgq-boot-spinner{margin:0 auto 14px;width:34px;height:34px;border:3px solid #d6e0e7;border-top-color:var(--sgq-action);border-radius:50%;animation:sgqspin .75s linear infinite}
.sgq-boot-loader-brand{display:block;font-size:10px;font-weight:800;letter-spacing:.12em;color:var(--sgq-muted);margin-bottom:4px}
.sgq-boot-loader-label{display:block;font-size:13px;font-weight:700;color:var(--sgq-ink);line-height:1.4}
@keyframes sgqspin{to{transform:rotate(360deg)}}
@media(max-width:600px){
  .sgq-boot-screen{padding:12px}
  .sgq-boot-card{padding:16px}
  .sgq-boot-title{font-size:18px}
  .sgq-boot-actions{flex-direction:column}
  .sgq-boot-btn,.sgq-boot-btn-primary{width:100%;min-height:42px;font-size:13px}
}
@media(prefers-reduced-motion:reduce){.sgq-boot-spinner{animation:none}}
`

class BootstrapBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) { return { error } }
  render() {
    if (this.state.error) {
      return (
        <main className="sgq-boot-screen">
          <style>{bootstrapStyles}</style>
          <section className="sgq-boot-card" role="alert">
            <p className="sgq-boot-eyebrow">SYSNQRA · ERP &amp; SGQ INDUSTRIAL</p>
            <h1 className="sgq-boot-title">O ambiente encontrou uma falha ao iniciar</h1>
            <p className="sgq-boot-desc">
              A inicialização foi interrompida com segurança. Utilize uma das opções abaixo para reiniciar a sessão ou voltar ao início.
            </p>
            <pre className="sgq-boot-log">{this.state.error.message}</pre>
            <div className="sgq-boot-actions">
              <button type="button" className="sgq-boot-btn-primary" onClick={() => location.reload()}>
                Recarregar ambiente
              </button>
              <button
                type="button"
                className="sgq-boot-btn"
                onClick={() => {
                  void supabase.auth.signOut()
                  location.replace('/login')
                }}
              >
                Limpar sessão e entrar
              </button>
              <a href="/" className="sgq-boot-btn">
                Voltar ao site
              </a>
            </div>
          </section>
        </main>
      )
    }
    return this.props.children
  }
}

function Loading({ label = 'Carregando SYSNQRA ERP & SGQ INDUSTRIAL…' }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="sgq-boot-screen">
      <style>{bootstrapStyles}</style>
      <div className="sgq-boot-loader-card">
        <div className="sgq-boot-spinner" aria-hidden="true" />
        <span className="sgq-boot-loader-brand">SYSNQRA ERP INDUSTRIAL</span>
        <strong className="sgq-boot-loader-label">{label}</strong>
      </div>
    </div>
  )
}

function LoginBootstrap() {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    let alive = true
    if (!supabaseConfigurado) {
      setReady(true)
      return () => { alive = false }
    }
    void supabase.auth.getSession().finally(() => {
      if (alive) setReady(true)
    })
    return () => { alive = false }
  }, [])
  if (!ready) return <Loading label="Preparando acesso seguro…" />
  const params = new URLSearchParams(window.location.search)
  const returnTo = params.get('returnTo') ?? ''
  return <IndustrialLoginDirect returnTo={returnTo || undefined} masterMode={params.get('mode') === 'master'} />
}

function LoginModalBootstrap() {
  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = previousOverflow }
  }, [])
  const close = () => window.location.replace('/')
  return (
    <>
      <PublicIndustrialHome />
      <div className="ph-login-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) close() }}>
        <section className="ph-login-modal" role="dialog" aria-modal="true" aria-label="Entrar no SYSNQRA ERP Industrial">
          <button type="button" className="ph-login-modal-close" onClick={close} aria-label="Fechar login">×</button>
          <LoginBootstrap />
        </section>
      </div>
    </>
  )
}

function AccessGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<'checking' | 'allowed' | 'denied'>('checking')
  useEffect(() => {
    let alive = true
    void (async () => {
      try {
        if (!supabaseConfigurado) throw new Error('SUPABASE_ENV_NOT_CONFIGURED')
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession()
        if (sessionError) throw sessionError
        const user = sessionData.session?.user
        if (!user) {
          if (alive) setState('denied')
          return
        }
        const { data: profile, error: profileError } = await supabase
          .from('erp_usuarios')
          .select('id,auth_user_id,empresa_id,ativo,is_master,nivel_admin,perfil,deleted_at')
          .eq('auth_user_id', user.id)
          .eq('ativo', true)
          .is('deleted_at', null)
          .maybeSingle()
        if (profileError) throw profileError
        // ORDEM MASTER 2026-11-06 §5: identidade e autorização vêm exclusivamente do cadastro
        // ativo em erp_usuarios — sem fallback para a tabela legada `usuarios` (PGRST205).
        if (!profile || profile.auth_user_id !== user.id) {
          if (alive) setState('denied')
          return
        }
        const master =
          profile.is_master === true &&
          Number(profile.nivel_admin) >= 100 &&
          String(profile.perfil ?? '').trim().toUpperCase() === 'MASTER' &&
          profile.empresa_id === null
        const empresaId = profile.empresa_id ?? null
        if (!master && !empresaId) {
          if (alive) setState('denied')
          return
        }
        if (!master) {
          const { data: empresa, error: empresaError } = await supabase
            .from('erp_empresas')
            .select('id,ativo')
            .eq('id', empresaId)
            .eq('ativo', true)
            .maybeSingle()
          if (empresaError) throw empresaError
          if (!empresa?.ativo) {
            if (alive) setState('denied')
            return
          }
        }
        if (alive) setState('allowed')
      } catch (error) {
        console.error('[Protected route bootstrap]', error)
        if (alive) setState('denied')
      }
    })()
    return () => { alive = false }
  }, [])
  if (state === 'checking') return <Loading label="Validando empresa, perfil e permissões…" />
  if (state === 'denied') {
    const returnTo = `${window.location.pathname}${window.location.search}`
    window.location.replace(`/login?returnTo=${encodeURIComponent(returnTo)}`)
    return null
  }
  return <>{children}</>
}

export default function AppBootstrap() {
  const path = window.location.pathname

  if (path === '/login') {
    return (
      <BootstrapBoundary>
        <Suspense fallback={<Loading label="Carregando página inicial…" />}>
          <LoginModalBootstrap />
        </Suspense>
      </BootstrapBoundary>
    )
  }

  if (path === '/login-operador') {
    return (
      <BootstrapBoundary>
        <Suspense fallback={<Loading label="Preparando acesso do operador…" />}>
          <StaffOperatorLogin />
        </Suspense>
      </BootstrapBoundary>
    )
  }

  if (path === '/cadastro-master') {
    return (
      <BootstrapBoundary>
        <Suspense fallback={<Loading label="Preparando configuração Master…" />}>
          <SetupADMInicial />
        </Suspense>
      </BootstrapBoundary>
    )
  }

  if (path === '/' || path === '/home') {
    return (
      <BootstrapBoundary>
        <Suspense fallback={<Loading label="Carregando página inicial…" />}>
          <PublicIndustrialHome />
        </Suspense>
      </BootstrapBoundary>
    )
  }

  const app = (
    <Suspense fallback={<Loading />}>
      <AppEntryV2 />
    </Suspense>
  )
  const isPublic = publicPaths.has(path) || path.startsWith('/modulos/')

  return (
    <BootstrapBoundary>
      {isPublic ? app : <AccessGate>{app}</AccessGate>}
    </BootstrapBoundary>
  )
}
