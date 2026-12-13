/*
  @AUDIT_REVISION: #AUDIT-ERP-20261213-02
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
import { applyPublicSiteMetadata } from './lib/siteUrl'

import './styles/index.css'
import './styles/sysnqra-premium-tokens.css'
import './styles/erp-reference-ux-2026.css'
import './styles/industrial-command-center-2026.css'
import './styles/design-system-2026.css'
import './styles/form-system-2026.css'
import './styles/erp-mobile-first-20261104.css'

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

const AppBootstrap = lazyPage(() => import('./AppBootstrap'), 'AppBootstrap')

const ERP_BOOTSTRAP_VERSION = '2026-12-13-sgq-navy-v10'

const rootBootStyles = `
.sgq-root-screen{min-height:100vh;min-height:100dvh;display:grid;place-items:center;padding:16px;background:#f4f8fa;color:#123b50;font-family:Inter,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;box-sizing:border-box}
.sgq-root-screen *{box-sizing:border-box}
.sgq-root-card{width:min(580px,100%);background:#fff;border:1px solid #d6e0e7;border-top:4px solid #123b50;border-radius:3px;padding:20px;box-shadow:0 12px 32px rgba(18,59,80,.08)}
.sgq-root-eyebrow{display:block;font-size:10px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:#087f9d;margin-bottom:8px}
.sgq-root-title{margin:0 0 8px;font-size:21px;line-height:1.25;font-weight:800;color:#123b50}
.sgq-root-desc{margin:0;font-size:13px;line-height:1.55;color:#587080}
.sgq-root-log{margin:14px 0 0;padding:12px;border:1px solid #fecdd3;border-radius:3px;background:#fff1f2;color:#9f1239;font-size:11px;line-height:1.45;white-space:pre-wrap;word-break:break-word;max-height:180px;overflow-y:auto}
.sgq-root-btn{margin-top:16px;display:inline-flex;align-items:center;justify-content:center;min-height:36px;padding:0 16px;border:1px solid #087f9d;border-radius:3px;background:#087f9d;color:#fff;font-size:12px;font-weight:700;cursor:pointer}
.sgq-root-btn:hover{background:#0b6c86;border-color:#0b6c86}
.sgq-root-loader{width:min(400px,100%);background:#fff;border:1px solid #d6e0e7;border-top:4px solid #123b50;border-radius:3px;padding:24px 20px;text-align:center;box-shadow:0 10px 28px rgba(18,59,80,.06)}
.sgq-root-spin{margin:0 auto 14px;width:34px;height:34px;border:3px solid #d6e0e7;border-top-color:#087f9d;border-radius:50%;animation:sgqrootspin .75s linear infinite}
@keyframes sgqrootspin{to{transform:rotate(360deg)}}
@media(max-width:600px){.sgq-root-screen{padding:12px}.sgq-root-card{padding:16px}.sgq-root-btn{width:100%;min-height:42px;font-size:13px}}
`

function FatalBootstrap({ error, retry }: { error: unknown; retry: () => void }) {
  const message = error instanceof Error ? error.message : String(error)
  return (
    <main className="sgq-root-screen">
      <style>{rootBootStyles}</style>
      <section className="sgq-root-card" role="alert">
        <strong className="sgq-root-eyebrow">SYSNQRA ERP &amp; SGQ INDUSTRIAL · BOOTSTRAP</strong>
        <h1 className="sgq-root-title">Falha ao carregar o aplicativo</h1>
        <p className="sgq-root-desc">O navegador carregou a página, mas o módulo principal não iniciou. Detalhes técnicos abaixo:</p>
        <pre className="sgq-root-log">{message}</pre>
        <button type="button" onClick={retry} className="sgq-root-btn">Recarregar aplicativo</button>
      </section>
    </main>
  )
}

function BootstrapLoader() {
  return (
    <Suspense
      fallback={
        <div role="status" aria-live="polite" className="sgq-root-screen">
          <style>{rootBootStyles}</style>
          <div className="sgq-root-loader">
            <div className="sgq-root-spin" aria-hidden="true" />
            <span className="sgq-root-eyebrow" style={{ marginBottom: 4 }}>SYSNQRA ERP INDUSTRIAL</span>
            <strong style={{ fontSize: 13 }}>Carregando SYSNQRA ERP &amp; SGQ INDUSTRIAL…</strong>
          </div>
        </div>
      }
    >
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

applyPublicSiteMetadata()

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
