import { Component, type ComponentType, lazy, Suspense, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import IndustrialLoginDirect from './IndustrialLoginDirect'
import PublicSiteShell from './components/layout/PublicSiteShell'
import { supabase, supabaseConfigurado } from './lib/supabaseClient'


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
import './styles/index.css'
import './styles/public-industrial.css'
import './styles/public-home-v2.css'
import './styles/industrial-public-restoration.css'
import './styles/visual-showcase-2026.css'

const _PublicIndustrialHome = lazyPage(() => import('./PublicIndustrialHome'), 'PublicIndustrialHome')
const PublicIndustrialHomeRedesign = lazyPage(() => import('./PublicIndustrialHomeRedesign'), 'PublicIndustrialHomeRedesign')
const AppEntryV2 = lazyPage(() => import('./AppEntryV2'), 'AppEntryV2')
const SetupADMInicial = lazyPage(() => import('./pages/SetupADMInicial'), 'SetupADMInicial')
const StaffOperatorLogin = lazyPage(() => import('./pages/StaffOperatorLogin'), 'StaffOperatorLogin')
const publicPaths = new Set(['/','/home','/login','/login-operador','/planos','/cadastro-empresa','/ativar-acesso','/blog','/contato'])

class BootstrapBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) { return { error } }
  render() {
    if (this.state.error) return (
      <main style={{minHeight:'100vh',display:'grid',placeItems:'center',padding:24,background:'#f4f7f5',fontFamily:'Inter,system-ui,sans-serif',color:'#17342f'}}>
        <section style={{width:'min(680px,100%)',border:'1px solid #d9e3df',borderRadius:24,padding:28,background:'#fff',boxShadow:'0 30px 90px rgba(20,55,49,.12)'}}>
          <div style={{fontSize:11,fontWeight:900,letterSpacing:'.18em',color:'#9a763b'}}>SYSNQRA ERP & SGQ INDUSTRIAL • SYSNQRA</div>
          <h1 style={{fontSize:28,margin:'10px 0 8px'}}>O ambiente encontrou uma falha ao iniciar</h1>
          <p style={{color:'#667975',lineHeight:1.7,margin:0}}>A inicialização falhou. Esta tela evita o antigo estado azul/blank e permite reiniciar o bootstrap.</p>
          <pre style={{whiteSpace:'pre-wrap',wordBreak:'break-word',marginTop:18,padding:16,borderRadius:14,background:'#f2f5f3',color:'#8a5d23',fontSize:12}}>{this.state.error.message}</pre>
          <div style={{display:'flex',gap:10,flexWrap:'wrap',marginTop:18}}>
            <button type="button" onClick={() => location.reload()} style={{border:0,borderRadius:12,padding:'12px 18px',fontWeight:900,cursor:'pointer',background:'#0f766e',color:'#fff'}}>Recarregar ambiente</button>
            <button type="button" onClick={() => { void supabase.auth.signOut(); location.replace('/login') }} style={{border:'1px solid #d7e1dc',borderRadius:12,padding:'12px 18px',fontWeight:900,cursor:'pointer',background:'#fff',color:'#17342f'}}>Limpar sessão e entrar</button>
            <a href="/" style={{border:'1px solid #d7e1dc',borderRadius:12,padding:'12px 18px',fontWeight:900,color:'#17342f',textDecoration:'none'}}>Voltar ao site</a>
          </div>
        </section>
      </main>
    )
    return this.props.children
  }
}

function Loading({ label = 'Carregando SYSNQRA ERP & SGQ INDUSTRIAL…' }: { label?: string }) {
  return <div role="status" aria-live="polite" style={{minHeight:'100vh',display:'grid',placeItems:'center',fontFamily:'Inter,system-ui,sans-serif',background:'#f4f7f5',color:'#17342f'}}>
    <div style={{textAlign:'center'}}><div style={{margin:'0 auto 14px',width:34,height:34,border:'4px solid #dbe5e1',borderTopColor:'#0f766e',borderRadius:'50%',animation:'sgqspin .8s linear infinite'}}/><strong>{label}</strong></div>
    <style>{'@keyframes sgqspin{to{transform:rotate(360deg)}}'}</style>
  </div>
}

function LoginBootstrap() {
  const [ready,setReady] = useState(false)
  useEffect(() => {
    let alive = true
    if (!supabaseConfigurado) { setReady(true); return () => { alive = false } }
    void supabase.auth.getSession().finally(() => { if (alive) setReady(true) })
    return () => { alive = false }
  }, [])
  if (!ready) return <Loading label="Preparando acesso seguro…" />
  const params = new URLSearchParams(window.location.search)
  const returnTo = params.get('returnTo') ?? ''
  return <IndustrialLoginDirect returnTo={returnTo || undefined} masterMode={params.get('mode') === 'master'} />
}

function AccessGate({ children }: { children: ReactNode }) {
  const [state,setState] = useState<'checking'|'allowed'|'denied'>('checking')
  useEffect(() => {
    let alive = true
    void (async () => {
      try {
        if (!supabaseConfigurado) throw new Error('SUPABASE_ENV_NOT_CONFIGURED')
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession()
        if (sessionError) throw sessionError
        const user = sessionData.session?.user
        if (!user) { if (alive) setState('denied'); return }
        const { data: profile, error: profileError } = await supabase
          .from('erp_usuarios')
          .select('id,auth_user_id,empresa_id,ativo,is_master,nivel_admin,perfil,deleted_at')
          .eq('auth_user_id', user.id).eq('ativo', true).is('deleted_at', null).maybeSingle()
        if (profileError) throw profileError
        // ORDEM MASTER 2026-11-06 §5: identidade e autorização vêm exclusivamente do cadastro
        // ativo em erp_usuarios — sem fallback para a tabela legada `usuarios` (PGRST205).
        // O contrato estrito é o do banco: erp_is_master() (migration 20261012180000) e a Edge
        // erp-master-bootstrap gravam perfil 'MASTER'; aceitar 'SUPER_ADMIN' aqui trancaria o dono.
        if (!profile || profile.auth_user_id !== user.id) {
          if (alive) setState('denied')
          return
        }
        const perfil = String(profile.perfil ?? '').trim().toUpperCase()
        // Compatibilidade com erp_is_master(): aceita MASTER (cadastro atual) e SUPER_ADMIN.
        const master =
          profile.is_master === true &&
          Number(profile.nivel_admin) >= 100 &&
          (perfil === 'MASTER' || perfil === 'SUPER_ADMIN') &&
          profile.empresa_id === null
        const empresaId = profile.empresa_id ?? null
        if (!master && !empresaId) { if (alive) setState('denied'); return }
        if (!master) {
          const { data: empresa, error: empresaError } = await supabase.from('erp_empresas').select('id,ativo').eq('id', empresaId).eq('ativo', true).maybeSingle()
          if (empresaError) throw empresaError
          if (!empresa?.ativo) { if (alive) setState('denied'); return }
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
    return <Loading label="Redirecionando para o login…" />
  }
  return <>{children}</>
}

export default function AppBootstrap() {
  const path = window.location.pathname
  if (path === '/login') return <BootstrapBoundary><LoginBootstrap /></BootstrapBoundary>
  if (path === '/login-operador') return <BootstrapBoundary><Suspense fallback={<Loading label="Preparando acesso do operador…" />}><StaffOperatorLogin /></Suspense></BootstrapBoundary>
  if (path === '/cadastro-master') return <BootstrapBoundary><Suspense fallback={<Loading label="Abrindo cadastro Master…" />}><SetupADMInicial /></Suspense></BootstrapBoundary>
  if (path === '/' || path === '/home') return <BootstrapBoundary><PublicSiteShell><Suspense fallback={<Loading label="Abrindo SYSNQRA ERP & SGQ INDUSTRIAL…" />}><PublicIndustrialHomeRedesign /></Suspense></PublicSiteShell></BootstrapBoundary>
  const app = <BootstrapBoundary><Suspense fallback={<Loading />}><AppEntryV2 /></Suspense></BootstrapBoundary>
  // Scanner móvel é público somente pela rota com token efêmero; não carrega sessão ERP no celular.
  if (path.startsWith('/scanner-mobile/')) return app
  const isPublic = publicPaths.has(path) || path.startsWith('/modulos/')
  return isPublic ? <PublicSiteShell>{app}</PublicSiteShell> : <AccessGate>{app}</AccessGate>
}

