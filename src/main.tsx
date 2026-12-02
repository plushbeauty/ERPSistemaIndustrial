/*
  @AUDIT_REVISION: #AUDIT-ERP-20260920-01
  @STATUS: VERIFIED_GREEN
  @SCOPE: src/main.tsx
  @CHECKLIST: No-Duplicate-Actions | Valid-Canonical-Links | Active-Noop-Callbacks
*/
import { Component, StrictMode, Suspense, lazy, type ComponentType, type ErrorInfo, type ReactNode } from 'react'
import { BrowserRouter } from 'react-router-dom'
import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'motion/react'
import { PontoProvider } from './context/PontoContext'
import { ThemeProvider } from './context/ThemeContext'
import { SidebarProvider } from './context/SidebarContext'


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
import './styles/sysnqra-premium-tokens.css'
import './styles/erp-reference-ux-2026.css'
import './styles/industrial-command-center-2026.css'
import './styles/design-system-2026.css'
import './styles/form-system-2026.css'
import './styles/erp-mobile-first-20261104.css'
import './styles/sysnqra-components.css'
import './styles/erp-horizontal-workspace-standard-20261201.css'

const AppBootstrap = lazyPage(() => import('./AppBootstrap'), 'AppBootstrap')

const ERP_BOOTSTRAP_VERSION = '2026-09-18-browser-auth-v9'

function FatalBootstrap({ error, retry }: { error: unknown; retry: () => void }) {
  const message = error instanceof Error ? error.message : String(error)
  return (
    <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, background: '#f4f7f5', color: '#17342f', fontFamily: 'Inter,system-ui,sans-serif' }}>
      <section style={{ width: 'min(680px,100%)', background: '#fff', border: '1px solid #d9e3df', borderRadius: 24, padding: 28, boxShadow: '0 30px 90px rgba(20,55,49,.12)' }}>
        <strong style={{ fontSize: 11, letterSpacing: '.18em', color: '#9a763b' }}>SYSNQRA ERP & SGQ INDUSTRIAL • BOOTSTRAP</strong>
        <h1 style={{ fontSize: 28, margin: '10px 0 8px' }}>Falha ao carregar o aplicativo</h1>
        <p style={{ color: '#667975', lineHeight: 1.7 }}>O navegador conseguiu carregar o HTML, mas o módulo principal não iniciou. O erro real está abaixo.</p>
        <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', marginTop: 18, padding: 16, borderRadius: 14, background: '#f2f5f3', color: '#8a5d23', fontSize: 12 }}>{message}</pre>
        <button type="button" onClick={retry} style={{ marginTop: 18, border: 0, borderRadius: 12, padding: '12px 18px', fontWeight: 900, cursor: 'pointer', background: '#0f766e', color: '#fff' }}>Recarregar aplicativo</button>
      </section>
    </main>
  )
}

function BootstrapLoader() {
  return (
    <Suspense fallback={<div role="status" aria-live="polite" style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', fontFamily: 'Inter,system-ui,sans-serif', background: '#f4f5f3', color: '#17342f' }}><strong>Carregando SYSNQRA ERP & SGQ INDUSTRIAL…</strong></div>}>
      <AppBootstrap />
    </Suspense>
  )
}

class BootstrapBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[ERP] falha ao iniciar o aplicativo:', error, info.componentStack)
  }

  render() {
    if (this.state.error) return <FatalBootstrap error={this.state.error} retry={() => window.location.reload()} />
    return this.props.children
  }
}

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('Elemento raiz #root não encontrado.')

console.info(`[ERP] bootstrap ${ERP_BOOTSTRAP_VERSION}`)
createRoot(rootElement).render(
  <StrictMode>
    <MotionConfig reducedMotion="user" transition={{ duration: 0.22, ease: 'easeOut' }}>
      <ThemeProvider>
        <BrowserRouter>
          <SidebarProvider>
            <PontoProvider>
              <BootstrapBoundary>
                <BootstrapLoader />
              </BootstrapBoundary>
            </PontoProvider>
          </SidebarProvider>
        </BrowserRouter>
      </ThemeProvider>
    </MotionConfig>
  </StrictMode>,
)

const LEGACY_PWA_CLEANUP_KEY = 'erp-industrial-legacy-pwa-cleanup-v2'

async function limparAplicacaoPwaLegadaUmaVez() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return
  if (window.localStorage.getItem(LEGACY_PWA_CLEANUP_KEY) === '1') return
  try {
    const registrations = await navigator.serviceWorker.getRegistrations()
    await Promise.allSettled(registrations.map(registration => registration.unregister()))
    if ('caches' in window) {
      const keys = await caches.keys()
      await Promise.allSettled(keys.map(key => caches.delete(key)))
    }
    window.localStorage.setItem(LEGACY_PWA_CLEANUP_KEY, '1')
  } catch (error) {
    console.warn('[ERP] limpeza única de cache legado ignorada:', error)
  }
}

void limparAplicacaoPwaLegadaUmaVez()
