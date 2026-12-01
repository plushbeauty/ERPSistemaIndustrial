import { useEffect, useState } from 'react'
import { QrCode, Smartphone, X } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { supabase } from '../lib/supabaseClient'

type SessionPayload = { sessao_id: string; token: string; expira_em: string }
type SessionRow = { status: string; resultado: string | null; formato: string | null; expira_em: string }

export default function MobileScannerPairingButton({ finalidade = 'GERAL', referencia = '' }: { finalidade?: string; referencia?: string }) {
  const [open, setOpen] = useState(false)
  const [session, setSession] = useState<SessionPayload | null>(null)
  const [result, setResult] = useState<SessionRow | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const createSession = async () => {
    setLoading(true); setError(''); setSession(null); setResult(null)
    try {
      const { data, error: rpcError } = await supabase.rpc('erp_mobile_scanner_criar_sessao', { p_finalidade: finalidade, p_referencia: referencia || null })
      if (rpcError) throw rpcError
      const value = data as SessionPayload
      if (!value?.sessao_id || !value?.token) throw new Error('O servidor não retornou uma sessão válida.')
      setSession(value)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível criar a sessão mobile.')
    } finally { setLoading(false) }
  }

  useEffect(() => {
    if (!open || !session?.sessao_id) return
    let active = true
    const loadCurrent = async () => {
      const { data, error: queryError } = await supabase.from('erp_mobile_scanner_sessoes').select('status,resultado,formato,expira_em').eq('id', session.sessao_id).maybeSingle()
      if (active && !queryError && data) setResult(data as SessionRow)
    }
    void loadCurrent()
    const channel = supabase.channel('mobile-scanner-' + session.sessao_id).on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'erp_mobile_scanner_sessoes', filter: 'id=eq.' + session.sessao_id }, payload => {
      if (active) setResult(payload.new as SessionRow)
    }).subscribe()
    return () => { active = false; void supabase.removeChannel(channel) }
  }, [open, session?.sessao_id])

  const url = session ? window.location.origin + '/scanner-mobile/' + session.sessao_id + '?token=' + encodeURIComponent(session.token) : ''
  return <>
    <button type="button" onClick={() => { setOpen(true); if (!session) void createSession() }} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-cyan-700 bg-white px-3 text-xs font-bold text-cyan-800 hover:bg-cyan-50"><Smartphone size={14}/> Scanner mobile</button>
    {open && <div className="fixed inset-0 z-[2500] flex items-center justify-center bg-slate-950/60 p-4" role="dialog" aria-modal="true" aria-label="Parear scanner mobile"><section className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-5 text-slate-800 shadow-2xl">
      <header className="mb-3 flex items-center justify-between"><h2 className="flex items-center gap-2 text-sm font-extrabold"><QrCode size={17}/> Parear celular</h2><button type="button" onClick={() => setOpen(false)} aria-label="Fechar"><X size={17}/></button></header>
      {loading && <p className="py-8 text-center text-sm text-slate-500">Criando sessão segura…</p>}
      {error && <p role="alert" className="rounded-md bg-rose-50 p-3 text-xs text-rose-700">{error}</p>}
      {session && !result?.resultado && <div className="flex flex-col items-center"><div className="rounded-lg border border-slate-200 bg-white p-3"><QRCodeSVG value={url} size={220} level="M"/></div><p className="mt-3 text-center text-xs text-slate-600">Leia este QR Code com a câmera do celular. A sessão expira em 10 minutos.</p></div>}
      {result?.resultado && <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3"><strong className="text-xs text-emerald-800">Leitura recebida via Realtime</strong><p className="mt-2 break-all font-mono text-sm text-slate-800">{result.resultado}</p><p className="mt-1 text-[10px] text-slate-500">{result.formato ?? 'Código'}</p><button type="button" className="mt-3 h-8 rounded-md bg-emerald-700 px-3 text-xs font-bold text-white" onClick={() => { window.dispatchEvent(new CustomEvent('erp:mobile-scan-result', { detail: { value: result.resultado, finalidade } })); setOpen(false) }}>Usar leitura no formulário</button></div>}
      {!loading && !session && <button type="button" onClick={() => void createSession()} className="mt-3 h-9 w-full rounded-md bg-cyan-700 text-xs font-bold text-white">Gerar novo QR Code</button>}
      {session && <button type="button" onClick={() => void createSession()} className="mt-3 h-9 w-full rounded-md border border-slate-300 text-xs font-bold text-slate-700">Gerar outra sessão</button>}
    </section></div>}
  </>
}
