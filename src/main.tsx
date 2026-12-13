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
Use o código com cuidado.

2. src/AppEntryV2.tsx (Ajuste visual do LoadingWorkspace)

Em src/AppEntryV2.tsx, a única parte visual direta é o componente LoadingWorkspace. Substitua apenas a função LoadingWorkspace no seu src/AppEntryV2.tsx pelo bloco abaixo para manter a continuidade visual SGQ durante a troca de rotas:
tsx
function LoadingWorkspace() {
  return (
    <main
      role="status"
      aria-live="polite"
      className="grid min-h-[60vh] place-items-center bg-[#F4F8FA] p-4 font-sans text-[#123B50]"
    >
      <div className="w-full max-w-sm rounded-[3px] border border-[#D6E0E7] border-t-4 border-t-[#123B50] bg-white p-6 text-center shadow-sm">
        <div
          className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-[3px] border-[#D6E0E7] border-t-[#087F9D]"
          aria-hidden="true"
        />
        <span className="block text-[10px] font-extrabold uppercase tracking-widest text-[#587080]">
          SYSNQRA ERP INDUSTRIAL
        </span>
        <strong className="mt-1 block text-xs font-bold text-[#123B50]">
          Carregando módulo…
        </strong>
      </div>
    </main>
  )
}
Use o código com cuidado.

3. src/GlobalHelp.tsx (Assistente de Ajuda IA no padrão azul-marinho SGQ e mobile-friendly)

Atualiza o botão flutuante e o painel lateral da Ajuda IA para o padrão #123B50 / #087F9D / #F4F8FA, com campos h-[30px], bordas rounded-[3px] e adaptação para telas de celular.
tsx
/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-13
 * @REVISAO: REV-GLOBAL-HELP-SGQ-NAVY-20261213-01 — painel de ajuda IA alinhado ao padrão visual SGQ e responsivo para mobile
 * @STATUS_APROVACAO: SUBSTITUIÇÃO VISUAL AUTORIZADA; integração com erp_ajuda_documentos, erp-ai-help e voz preservada
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, Bot, ImagePlus, Link2, Loader2, Mic, Search, Volume2, VolumeX, X } from 'lucide-react'
import { supabase } from './lib/supabaseClient'

type HelpDoc = { id: string; slug: string; titulo: string; resumo: string; conteudo: string; palavras_chave: string[]; rota: string | null; ordem: number }
type Action = { label: string; route: string }
interface SpeechRecognitionEventLike extends Event { results: { [index: number]: { [index: number]: { transcript?: string } } } }
interface SpeechRecognitionLike extends EventTarget { lang: string; interimResults: boolean; continuous: boolean; onresult: ((event: SpeechRecognitionEventLike) => void) | null; onerror: (() => void) | null; onend: (() => void) | null; start(): void; stop(): void }
interface WindowWithSpeech extends Window { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike }

const fallback: HelpDoc[] = [
  { id: 'fallback-dashboard', slug: 'dashboard', titulo: 'Dashboard', resumo: 'Visão executiva da operação.', conteudo: 'Use os indicadores e atalhos para acompanhar a operação industrial.', palavras_chave: ['dashboard', 'indicadores', 'KPI'], rota: '/', ordem: 1 },
]
const routeSlug: Record<string, string> = {
  '/': 'dashboard',
  '/login': 'login',
  '/cadastro-empresa': 'cadastro-empresa',
  '/qualidade': 'qualidade',
  '/fiscal': 'fiscal',
  '/pcp': 'pcp-mrp',
  '/master': 'usuarios-permissoes',
  '/erp-industrial': 'dashboard',
}
const normalize = (v: string) => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const MAX = 6 * 1024 * 1024

export default function GlobalHelp() {
  const [open, setOpen] = useState(false)
  const [docs, setDocs] = useState<HelpDoc[]>(fallback)
  const [search, setSearch] = useState('')
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [actions, setActions] = useState<Action[]>([])
  const = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [listening, setListening] = useState(false)
  const [path, setPath] = useState(location.pathname)
  const inputRef = useRef<HTMLInputElement>(null)
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)

  useEffect(() => {
    const f = () => setPath(location.pathname)
    addEventListener('popstate', f)
    return () => removeEventListener('popstate', f)
  }, [])

  useEffect(() => {
    void loadDocs()
  }, [])

  async function loadDocs() {
    const { data } = await supabase
      .from('erp_ajuda_documentos')
      .select('id,slug,titulo,resumo,conteudo,palavras_chave,rota,ordem')
      .eq('publico', true)
      .order('ordem')
    if (data?.length) setDocs(data as HelpDoc[])
  }

  const current = useMemo(
    () => docs.find(d => d.slug === routeSlug[path]) || docs.find(d => d.slug === 'dashboard') || docs[0],
    [docs, path],
  )
  const results = useMemo(() => {
    const term = normalize(search.trim())
    if (!term) return docs.slice(0, 8)
    return docs.filter(d => normalize([d.titulo, d.resumo, d.conteudo, ...d.palavras_chave].join(' ')).includes(term)).slice(0, 8)
  }, [docs, search])

  async function readImage(file: File) {
    if (file.size > MAX) {
      setAnswer('A imagem deve ter no máximo 6 MB.')
      return
    }
    if (!file.type.startsWith('image/')) {
      setAnswer('Envie uma imagem PNG, JPG, WEBP ou similar.')
      return
    }
    const r = new FileReader()
    r.onload = () => setImage(String(r.result))
    r.readAsDataURL(file)
  }

  function speak(text: string) {
    if (!('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(text.replace(/[*#_]/g, ''))
    u.lang = 'pt-BR'
    u.rate = 0.98
    u.onend = () => setSpeaking(false)
    u.onerror = () => setSpeaking(false)
    setSpeaking(true)
    window.speechSynthesis.speak(u)
  }

  function stopSpeaking() {
    window.speechSynthesis?.cancel()
    setSpeaking(false)
  }

  function toggleListening() {
    const speechWindow = window as WindowWithSpeech
    const Recognition = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition
    if (!Recognition) {
      setAnswer('O reconhecimento de voz não está disponível neste navegador.')
      return
    }
    if (listening) {
      recognitionRef.current?.stop()
      setListening(false)
      return
    }
    const r = new Recognition()
    r.lang = 'pt-BR'
    r.interimResults = false
    r.continuous = false
    r.onresult = (e: SpeechRecognitionEventLike) => setQuestion(String(e.results?.[0]?.[0]?.transcript || ''))
    r.onerror = () => setListening(false)
    r.onend = () => setListening(false)
    recognitionRef.current = r
    r.start()
    setListening(true)
  }

  async function ask() {
    const clean = question.trim()
    if ((!clean && !image) || loading) return
    setLoading(true)
    setAnswer('')
    setActions([])
    try {
      const { data, error } = await supabase.functions.invoke('erp-ai-help', {
        body: { pergunta: clean || 'Analise esta imagem e explique o que devo fazer.', imagem: image },
      })
      if (error) throw error
      const next = String(data?.answer || 'Não consegui interpretar a solicitação.')
      setAnswer(next)
      setActions(Array.isArray(data?.actions) ? data.actions : [])
      setQuestion('')
      speak(next)
    } catch {
      setAnswer('Não consegui consultar a IA agora. Verifique se o provedor está configurado e tente novamente.')
    } finally {
      setLoading(false)
    }
  }

  const btnAction = 'inline-flex h-[30px] items-center justify-center gap-1.5 rounded-[2px] border border-slate-300 bg-white px-2.5 text-[11px] font-bold text-[#123B50] hover:border-[#2D8DB8] hover:bg-sky-50'

  return (
    <>
      <button
        type="button"
        aria-label="Abrir Ajuda IA"
        title="Ajuda IA"
        onClick={() => setOpen(true)}
        className="no-print fixed bottom-14 right-3 z-30 inline-flex h-9 items-center gap-2 rounded-[3px] border border-[#087F9D] bg-[#123B50] px-3 text-xs font-bold text-white shadow-lg transition-colors hover:bg-[#087F9D]"
      >
        <Bot size={17} />
        <span>Ajuda IA</span>
      </button>

      {open && (
        <aside
          role="dialog"
          aria-label="Ajuda IA do SGQ ERP"
          className="no-print fixed inset-y-0 right-0 z-50 flex w-full max-w-[420px] flex-col border-l border-slate-300 bg-[#F4F8FA] text-slate-900 shadow-2xl"
        >
          <header className="flex items-center justify-between gap-2 bg-[#123B50] px-3.5 py-2.5 text-white">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[2px] bg-[#087F9D] text-white">
                <Bot size={18} />
              </span>
              <div className="min-w-0">
                <strong className="block truncate text-xs font-extrabold tracking-tight">Ajuda IA · SYSNQRA</strong>
                <small className="block truncate text-[10px] text-sky-100">{current?.titulo || 'SGQ ERP'} · texto, imagem e voz</small>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {speaking && (
                <button type="button" onClick={stopSpeaking} aria-label="Parar voz" className="grid h-7 w-7 place-items-center rounded-[2px] hover:bg-white/15">
                  <VolumeX size={16} />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  stopSpeaking()
                  setOpen(false)
                }}
                aria-label="Fechar"
                className="grid h-7 w-7 place-items-center rounded-[2px] hover:bg-white/15"
              >
                <X size={17} />
              </button>
            </div>
          </header>

          <div className="flex-1 space-y-2.5 overflow-y-auto p-3">
            {answer && (
              <div className="rounded-[2px] border border-[#2D8DB8]/40 bg-white p-3 text-xs leading-5 text-slate-800 shadow-xs">
                <div className="mb-1.5 flex items-center justify-between border-b border-slate-100 pb-1">
                  <span className="border-l-4 border-[#2D8DB8] pl-2 text-[10px] font-bold uppercase text-[#123B50]">Resposta do Assistente</span>
                  <button
                    type="button"
                    onClick={() => (speaking ? stopSpeaking() : speak(answer))}
                    title={speaking ? 'Parar leitura' : 'Ouvir resposta'}
                    className="inline-flex items-center gap-1 text-[10px] font-bold text-[#087F9D] hover:underline"
                  >
                    {speaking ? <VolumeX size={14} /> : <Volume2 size={14} />}
                    {speaking ? 'Parar' : 'Ouvir'}
                  </button>
                </div>
                <div className="whitespace-pre-wrap">{answer}</div>
              </div>
            )}

            {actions.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {actions.map(a => (
                  <a
                    key={a.route + a.label}
                    href={a.route}
                    className="inline-flex h-[30px] items-center gap-1.5 rounded-[2px] border border-[#087F9D] bg-sky-50 px-2.5 text-[11px] font-bold text-[#123B50] hover:bg-[#087F9D] hover:text-white"
                  >
                    <Link2 size={13} />
                    {a.label}
Use o código com cuidado.
))}

)}
{image && (


<button type="button" onClick={() => setImage(null)} className="mt-1.5 text-[11px] font-bold text-rose-700 hover:underline">
Remover imagem


)}
Perguntar ao Assistente Industrial
<textarea
value={question}
onChange={e => setQuestion(e.target.value)}
rows={3}
placeholder="Pergunte sobre uma rotina, erro ou envie um print da tela..."
className="w-full resize-y rounded-[2px] border border-slate-300 bg-white p-2 text-xs text-slate-800 outline-none focus:border-[#2D8DB8]"
/>


<Mic size={14} className={listening ? 'text-rose-600' : ''} />
{listening ? 'Ouvindo…' : 'Falar'}

<button type="button" onClick={() => inputRef.current?.click()} className={btnAction}>
 Imagem

<input
ref={inputRef}
type="file"
accept="image/*"
hidden
onChange={e => {
const f = e.target.files?.[0]
if (f) void readImage(f)
e.currentTarget.value = ''
}}
/>
<button
type="button"
onClick={() => void ask()}
disabled={loading || (!question.trim() && !image)}
className="ml-auto inline-flex h-[30px] items-center justify-center gap-1.5 rounded-[2px] bg-[#087F9D] px-3 text-[11px] font-bold text-white hover:bg-[#0B6C86] disabled:opacity-50"
>
{loading ?  : }
Perguntar

<input
value={search}
onChange={e => setSearch(e.target.value)}
placeholder="Pesquisar na base de conhecimento..."
className="h-[30px] w-full rounded-[2px] border border-slate-300 bg-white pl-8 pr-2 text-xs text-slate-800 outline-none focus:border-[#2D8DB8]"
/>
{!search ? (

{current?.titulo || 'SGQ ERP'}
{current?.conteudo || current?.resumo || 'Consulte a base de conhecimento do sistema.'}
{current?.rota && current.rota !== path && (

Abrir módulo 

)}

) : (

{results.map(d => (
<button
type="button"
key={d.id}
onClick={() => {
setSearch('')
if (d.rota && d.rota !== path) location.href = d.rota
}}
className="block w-full py-2 text-left hover:bg-sky-50"
>
{d.titulo}
{d.resumo}

))}
{!results.length && Nenhum tópico encontrado.}

)}
Segurança por perfil ativa
A base interna está sempre disponível conforme as permissões da empresa.


)}
</>
)
}
