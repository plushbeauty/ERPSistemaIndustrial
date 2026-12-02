/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-01
 * @REVISAO: REV-MOBILE-SCANNER-QR-20261201-01
 * @STATUS_APROVACAO: TELA UTILITÁRIA AUTORIZADA; token temporário de uso único; validação real de câmera e sessão pendente.
 */
import { useEffect, useRef, useState } from 'react'
import { BrowserMultiFormatReader, type IScannerControls } from '@zxing/browser'
import { Camera, CheckCircle2, RefreshCw, ShieldCheck } from 'lucide-react'
import { useParams } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'

export default function MobileScannerQRScreen() {
  const { sessao_id: sessionId = '' } = useParams<{ sessao_id: string }>()
  const videoRef = useRef<HTMLVideoElement>(null)
  const controlsRef = useRef<IScannerControls | null>(null)
  const [token] = useState(() => new URLSearchParams(window.location.search).get('token') ?? '')
  const [camera, setCamera] = useState(false)
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const [lastRead, setLastRead] = useState('')

  useEffect(() => {
    if (!camera || !sessionId || !token || sent) return
    let active = true
    let controls: IScannerControls | null = null
    void (async () => {
      try {
        if (!videoRef.current) return
        const reader = new BrowserMultiFormatReader()
        const onDecode = (result: Parameters<NonNullable<Parameters<BrowserMultiFormatReader['decodeFromConstraints']>[2]>>[0]) => {
          if (!result || !active || busy) return
          const value = result.getText().trim()
          if (!value) return
          active = false
          controls?.stop()
          controlsRef.current?.stop()
          setLastRead(value)
          setCamera(false)
          setBusy(true)
          void supabase.rpc('erp_mobile_scanner_receber', {
            p_sessao_id: sessionId,
            p_token: token,
            p_resultado: value,
            p_formato: result.getBarcodeFormat().toString(),
          }).then(({ error: rpcError }) => {
            if (rpcError) throw rpcError
            setSent(true)
          }).catch(cause => {
            setError(cause instanceof Error ? cause.message : 'Não foi possível enviar a leitura.')
            setCamera(false)
          }).finally(() => setBusy(false))
        }
        try {
          controls = await reader.decodeFromConstraints(
            { audio: false, video: { facingMode: { ideal: 'environment' } } },
            videoRef.current,
            onDecode,
          )
        } catch {
          // Alguns navegadores móveis não interpretam facingMode; usa a câmera traseira
          // identificada após a permissão, com fallback para a primeira câmera disponível.
          const devices = await BrowserMultiFormatReader.listVideoInputDevices()
          if (!active) return
          const preferred = devices.find(device => /back|rear|environment|traseira/i.test(device.label))?.deviceId ?? devices[0]?.deviceId
          if (!preferred) throw new Error('Nenhuma câmera disponível neste aparelho.')
          controls = await reader.decodeFromVideoDevice(preferred, videoRef.current, onDecode)
        }
        controlsRef.current = controls
      } catch (cause) {
        if (!active) return
        setError(cause instanceof Error ? cause.message : 'Não foi possível abrir a câmera.')
        setCamera(false)
      }
    })()
    return () => {
      active = false
      controls?.stop()
      controlsRef.current?.stop()
      controlsRef.current = null
    }
  }, [camera, sessionId, token, sent, busy])

  if (!sessionId || !token || token.length < 40) {
    return <main className="min-h-screen bg-slate-950 p-5 text-white"><section className="mx-auto mt-16 max-w-md rounded-2xl border border-white/10 bg-slate-900 p-6 text-center"><ShieldCheck className="mx-auto mb-3" size={32}/><h1 className="text-xl font-bold">Sessão de scanner inválida</h1><p className="mt-2 text-sm text-slate-300">Abra o QR Code gerado dentro do SYSNQRA. O link é temporário e de uso único.</p></section></main>
  }

  return <main className="min-h-screen bg-slate-950 px-4 py-6 text-white">
    <section className="mx-auto max-w-md">
      <header className="mb-5 flex items-center gap-3"><div className="rounded-xl bg-cyan-500/15 p-3 text-cyan-300"><Camera size={24}/></div><div><p className="text-xs font-bold uppercase tracking-[.18em] text-cyan-300">SYSNQRA ERP INDUSTRIAL</p><h1 className="text-xl font-bold">Scanner Mobile</h1><p className="text-xs text-slate-400">Leitura segura • sessão temporária</p></div></header>
      <div className="rounded-2xl border border-white/10 bg-slate-900 p-4 shadow-xl">
        {sent ? <div className="py-8 text-center"><CheckCircle2 className="mx-auto mb-3 text-emerald-400" size={42}/><h2 className="text-lg font-bold">Leitura enviada</h2><p className="mt-2 text-sm text-slate-300">O ERP recebeu o código. Você já pode fechar esta página.</p><p className="mt-4 break-all rounded-lg bg-slate-950 p-3 text-left font-mono text-xs">{lastRead}</p></div> : <>
          <p className="mb-3 text-sm text-slate-300">Aponte a câmera para o código de barras ou QR Code. O resultado será enviado ao computador automaticamente.</p>
          <div className="overflow-hidden rounded-xl bg-black">{camera ? <video ref={videoRef} autoPlay muted playsInline className="aspect-[4/5] w-full object-cover"/> : <div className="flex aspect-[4/5] items-center justify-center text-slate-500"><Camera size={44}/></div>}</div>
          {error && <p role="alert" className="mt-3 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200">{error}</p>}
          <button type="button" disabled={busy} onClick={() => { setError(''); setCamera(value => !value) }} className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-cyan-600 font-bold text-white disabled:opacity-50">{busy ? <RefreshCw className="animate-spin" size={17}/> : <Camera size={17}/>} {camera ? 'Parar câmera' : 'Iniciar leitura'}</button>
          <p className="mt-3 text-center text-[11px] text-slate-500">A sessão expira em até 10 minutos e aceita uma única leitura. A câmera exige HTTPS e permissão do navegador.</p>
        </>}
      </div>
    </section>
  </main>
}
