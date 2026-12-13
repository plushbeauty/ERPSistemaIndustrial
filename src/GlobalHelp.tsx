/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-13
 * @REVISAO: REV-GLOBAL-HELP-SGQ-NAVY-20261213-01 — painel de ajuda IA alinhado ao padrão azul-marinho e responsivo
 * @STATUS_APROVACAO: EVOLUÇÃO VISUAL AUTORIZADA; consulta erp_ajuda_documentos, Edge Function erp-ai-help, voz e anexos preservados
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, Bot, ImagePlus, Link2, Loader2, Mic, Search, Volume2, VolumeX, X } from 'lucide-react'
import { supabase } from './lib/supabaseClient'

type HelpDoc = {
  id: string
  slug: string
  titulo: string
  resumo: string
  conteudo: string
  palavras_chave: string[]
  rota: string | null
  ordem: number
}
type Action = { label: string; route: string }
interface SpeechRecognitionEventLike extends Event {
  results: { [index: number]: { [index: number]: { transcript?: string } } }
}
interface SpeechRecognitionLike extends EventTarget {
  lang: string
  interimResults: boolean
  continuous: boolean
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onerror: (() => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
}
interface WindowWithSpeech extends Window {
  SpeechRecognition?: new () => SpeechRecognitionLike
  webkitSpeechRecognition?: new () => SpeechRecognitionLike
}

const fallback: HelpDoc[] = [
  {
    id: 'fallback-dashboard',
    slug: 'dashboard',
    titulo: 'Dashboard',
    resumo: 'Visão executiva da operação.',
    conteudo: 'Use os indicadores e atalhos para acompanhar a operação industrial.',
    palavras_chave: ['dashboard', 'indicadores', 'KPI'],
    rota: '/',
    ordem: 1,
  },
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
const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const MAX_IMAGE_BYTES = 6 * 1024 * 1024

export default function GlobalHelp() {
  const [open, setOpen] = useState(false)
  const [docs, setDocs] = useState<HelpDoc[]>(fallback)
  const [search, setSearch] = useState('')
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [actions, setActions] = useState<Action[]>([])
  const [image, setImage] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [listening, setListening] = useState(false)
  const [path, setPath] = useState(location.pathname)
  const inputRef = useRef<HTMLInputElement>(null)
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)

  useEffect(() => {
    const updatePath = () => setPath(location.pathname)
    addEventListener('popstate', updatePath)
    return () => removeEventListener('popstate', updatePath)
  }, [])

  useEffect(() => {
    let active = true
    void (async () => {
      const { data, error } = await supabase
        .from('erp_ajuda_documentos')
        .select('id,slug,titulo,resumo,conteudo,palavras_chave,rota,ordem')
        .eq('publico', true)
        .order('ordem')
      if (error) {
        console.error('[GlobalHelp] Falha ao carregar a base de ajuda:', error)
        return
      }
      if (active && data?.length) setDocs(data as HelpDoc[])
    })()
    return () => { active = false }
  }, [])

  const current = useMemo(
    () => docs.find(doc => doc.slug === routeSlug[path]) || docs.find(doc => doc.slug === 'dashboard') || docs[0],
    [docs, path],
  )
  const results = useMemo(() => {
    const term = normalize(search.trim())
    if (!term) return docs.slice(0, 8)
    return docs
      .filter(doc => normalize([doc.titulo, doc.resumo, doc.conteudo, ...doc.palavras_chave].join(' ')).includes(term))
      .slice(0, 8)
  }, [docs, search])

  async function readImage(file: File) {
    if (file.size > MAX_IMAGE_BYTES) {
      setAnswer('A imagem deve ter no máximo 6 MB.')
      return
    }
    if (!file.type.startsWith('image/')) {
      setAnswer('Envie uma imagem PNG, JPG, WEBP ou similar.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => setImage(String(reader.result))
    reader.readAsDataURL(file)
  }

  function speak(text: string) {
    if (!('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text.replace(/[*#_]/g, ''))
    utterance.lang = 'pt-BR'
    utterance.rate = 0.98
    utterance.onend = () => setSpeaking(false)
    utterance.onerror = () => setSpeaking(false)
    setSpeaking(true)
    window.speechSynthesis.speak(utterance)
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
    const recognition = new Recognition()
    recognition.lang = 'pt-BR'
    recognition.interimResults = false
    recognition.continuous = false
    recognition.onresult = event => setQuestion(String(event.results?.[0]?.[0]?.transcript || ''))
    recognition.onerror = () => setListening(false)
    recognition.onend = () => setListening(false)
    recognitionRef.current = recognition
    recognition.start()
    setListening(true)
  }

  async function ask() {
    const cleanQuestion = question.trim()
    if ((!cleanQuestion && !image) || loading) return
    setLoading(true)
    setAnswer('')
    setActions([])
    try {
      const { data, error } = await supabase.functions.invoke('erp-ai-help', {
        body: {
          pergunta: cleanQuestion || 'Analise esta imagem e explique o que devo fazer.',
          imagem: image,
        },
      })
      if (error) throw error
      const nextAnswer = String(data?.answer || 'Não consegui interpretar a solicitação.')
      setAnswer(nextAnswer)
      setActions(Array.isArray(data?.actions) ? data.actions : [])
      setQuestion('')
      speak(nextAnswer)
    } catch (error) {
      console.error('[GlobalHelp] Falha na consulta ao assistente:', error)
      setAnswer('Não consegui consultar a IA agora. Verifique se o provedor está configurado e tente novamente.')
    } finally {
      setLoading(false)
    }
  }

  const actionButton = 'inline-flex h-[30px] items-center justify-center gap-1.5 rounded-[2px] border border-slate-300 bg-white px-2.5 text-[11px] font-bold text-[#123B50] hover:border-[#2D8DB8] hover:bg-sky-50'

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
          aria-modal="true"
          aria-label="Ajuda IA do SGQ ERP"
          className="no-print fixed inset-y-0 right-0 z-50 flex w-full max-w-[420px] flex-col border-l border-[#D3E3EA] bg-[#F4F8FA] text-slate-900 shadow-2xl"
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
              <div aria-live="polite" className="rounded-[2px] border border-[#2D8DB8]/40 bg-white p-3 text-xs leading-5 text-slate-800 shadow-sm">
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
                {actions.map(action => (
                  <a
                    key={action.route + action.label}
                    href={action.route}
                    className="inline-flex h-[30px] items-center gap-1.5 rounded-[2px] border border-[#087F9D] bg-sky-50 px-2.5 text-[11px] font-bold text-[#123B50] hover:bg-[#087F9D] hover:text-white"
                  >
                    <Link2 size={13} />
                    {action.label}
                    <ArrowRight size={13} />
                  </a>
                ))}
              </div>
            )}

            {image && (
              <div className="rounded-[2px] border border-[#D3E3EA] bg-white p-2">
                <img src={image} alt="Imagem enviada para análise" className="max-h-48 w-full rounded-[2px] object-contain" />
                <button type="button" onClick={() => setImage(null)} className="mt-1.5 text-[11px] font-bold text-rose-700 hover:underline">
                  Remover imagem
                </button>
              </div>
            )}

            <section className="rounded-[2px] border border-[#D3E3EA] bg-white p-2.5">
              <div className="mb-2 flex items-center gap-2">
                <Search size={15} className="shrink-0 text-[#087F9D]" />
                <input
                  aria-label="Pesquisar ajuda"
                  value={search}
                  onChange={event => setSearch(event.target.value)}
                  placeholder="Pesquisar na base de conhecimento..."
                  className="h-[30px] w-full rounded-[2px] border border-slate-300 bg-white px-2 text-xs text-slate-800 outline-none focus:border-[#2D8DB8]"
                />
              </div>
              <h3 className="mb-1 text-[10px] font-extrabold uppercase tracking-wider text-[#123B50]">Perguntar ao Assistente Industrial</h3>
              <textarea
                value={question}
                onChange={event => setQuestion(event.target.value)}
                rows={3}
                placeholder="Pergunte sobre uma rotina, erro ou envie um print da tela..."
                className="w-full resize-y rounded-[2px] border border-slate-300 bg-white p-2 text-xs text-slate-800 outline-none focus:border-[#2D8DB8]"
              />
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <button type="button" onClick={toggleListening} className={actionButton}>
                  <Mic size={14} className={listening ? 'text-rose-600' : ''} />
                  {listening ? 'Ouvindo…' : 'Falar'}
                </button>
                <button type="button" onClick={() => inputRef.current?.click()} className={actionButton}>
                  <ImagePlus size={14} />
                  Imagem
                </button>
                <input
                  ref={inputRef}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={event => {
                    const file = event.target.files?.[0]
                    if (file) void readImage(file)
                    event.currentTarget.value = ''
                  }}
                />
                <button
                  type="button"
                  onClick={() => void ask()}
                  disabled={loading || (!question.trim() && !image)}
                  className="ml-auto inline-flex h-[30px] items-center justify-center gap-1.5 rounded-[2px] bg-[#087F9D] px-3 text-[11px] font-bold text-white hover:bg-[#0B6C86] disabled:opacity-50"
                >
                  {loading ? <Loader2 size={14} className="animate-spin" /> : <Bot size={14} />}
                  Perguntar
                </button>
              </div>
            </section>

            {!search ? (
              <section className="rounded-[2px] border border-[#D3E3EA] bg-white p-3">
                <h3 className="mb-1 text-xs font-bold text-[#123B50]">{current?.titulo || 'SGQ ERP'}</h3>
                <p className="whitespace-pre-wrap text-xs leading-5 text-slate-700">
                  {current?.conteudo || current?.resumo || 'Consulte a base de conhecimento do sistema.'}
                </p>
                {current?.rota && current.rota !== path && (
                  <a href={current.rota} className="mt-2 inline-flex h-[30px] items-center gap-1.5 rounded-[2px] border border-[#087F9D] px-2.5 text-[11px] font-bold text-[#123B50] hover:bg-sky-50">
                    Abrir módulo <ArrowRight size={14} />
                  </a>
                )}
              </section>
            ) : (
              <section className="rounded-[2px] border border-[#D3E3EA] bg-white p-2">
                <div className="mb-1 text-[10px] font-extrabold uppercase tracking-wider text-[#123B50]">Resultados da pesquisa</div>
                {results.map(doc => (
                  <button
                    type="button"
                    key={doc.id}
                    onClick={() => {
                      setSearch('')
                      if (doc.rota && doc.rota !== path) location.href = doc.rota
                    }}
                    className="block w-full rounded-[2px] px-2 py-2 text-left hover:bg-sky-50"
                  >
                    <span className="block text-xs font-bold text-[#123B50]">{doc.titulo}</span>
                    <small className="block text-[11px] text-slate-600">{doc.resumo}</small>
                  </button>
                ))}
                {!results.length && <div className="px-2 py-3 text-xs text-slate-500">Nenhum tópico encontrado.</div>}
              </section>
            )}

            <footer className="rounded-[2px] border border-[#D3E3EA] bg-white px-3 py-2 text-[10px] text-slate-600">
              <strong className="mr-1 text-[#123B50]">Segurança por perfil ativa.</strong>
              A base interna está disponível conforme as permissões da empresa.
            </footer>
          </div>
        </aside>
      )}
    </>
  )
}
