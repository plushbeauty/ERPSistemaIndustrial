/*
@REVISAO: REV-SCANNER-ESTOQUE-20261129-01
@DATA_REVISAO: 2026-11-29
@ALTERACOES: consulta por HID e câmera traseira com RPC somente leitura, detalhes de produto/lote e endereço padrão.
@STATUS_APROVACAO: PENDENTE_VALIDACAO
*/

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { BrowserMultiFormatReader } from '@zxing/browser'
import type { IScannerControls } from '@zxing/browser'
import { Barcode, Camera, MapPin, Package, RefreshCw, ScanLine, Search, ShieldAlert, X } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import {
  normalizeScanCode,
  parseBarcodeMetadata,
  resolveStockScanDetails,
  type DadosConsultaResultado,
  type StockScanLocation,
  type StockScanProduct,
  type StockScanView,
} from '../lib/barcodeMetadata'

interface StockScannerProps {
  companyId: string
}

type ScanDetails = {
  product: StockScanProduct | null
  location: StockScanLocation | null
}

const formatQuantity = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 6 })

export default function StockScanner({ companyId }: StockScannerProps) {
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [metadata, setMetadata] = useState<DadosConsultaResultado | null>(null)
  const [details, setDetails] = useState<ScanDetails>({ product: null, location: null })
  const [cameraOpen, setCameraOpen] = useState(false)
  const [cameraError, setCameraError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const cameraCloseRef = useRef<HTMLButtonElement>(null)
  const controlsRef = useRef<IScannerControls | null>(null)
  const mountedRef = useRef(true)
  const lookupSequence = useRef(0)

  useEffect(() => {
    mountedRef.current = true
    inputRef.current?.focus()
    return () => { mountedRef.current = false }
  }, [])

  const lookup = useCallback(async (rawCode: string) => {
    const normalized = normalizeScanCode(rawCode)
    if (!normalized) {
      setError('Informe um código interno ou barcode com até 160 caracteres.')
      inputRef.current?.focus()
      return
    }
    if (!companyId) {
      setError('Empresa da sessão não identificada.')
      return
    }

    const requestId = ++lookupSequence.current
    setLoading(true)
    setError('')
    setMetadata(null)
    setDetails({ product: null, location: null })

    try {
      const { data, error: rpcError } = await supabase.rpc('erp_scan_barcode_metadata', { barcode_string: normalized })
      if (rpcError) throw rpcError
      const parsed = parseBarcodeMetadata(data)
      if (!parsed) throw new Error('Nenhum registro válido foi retornado para este código.')

      let product: StockScanProduct | null = null
      let location: StockScanLocation | null = null
      if (parsed.tipo_modulo !== 'QUALIDADE') {
        const productResult = await supabase
          .from('erp_produtos')
          .select('id,codigo,nome,unidade,estoque_atual,codigo_barras,localizacao_padrao_id,ativo')
          .eq('empresa_id', companyId)
          .eq('id', parsed.id_registro)
          .maybeSingle<StockScanProduct>()
        if (productResult.error) throw productResult.error
        product = productResult.data

        if (product?.localizacao_padrao_id) {
          const locationResult = await supabase
            .from('erp_estoque_localizacoes')
            .select('id,codigo,nome')
            .eq('empresa_id', companyId)
            .eq('id', product.localizacao_padrao_id)
            .maybeSingle<StockScanLocation>()
          if (locationResult.error) throw locationResult.error
          location = locationResult.data
        }
      }

      if (!mountedRef.current || requestId !== lookupSequence.current) return
      setMetadata(parsed)
      setDetails({ product, location })
      setCode(normalized)
    } catch (cause) {
      if (!mountedRef.current || requestId !== lookupSequence.current) return
      setError(cause instanceof Error ? cause.message : 'Falha na consulta. Verifique a sessão e a permissão de acesso.')
    } finally {
      if (mountedRef.current && requestId === lookupSequence.current) {
        setLoading(false)
        window.requestAnimationFrame(() => inputRef.current?.focus())
      }
    }
  }, [companyId])

  const submitLookup = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!loading) void lookup(code)
  }

  const closeCamera = useCallback(() => {
    setCameraOpen(false)
    controlsRef.current?.stop()
    controlsRef.current = null
    window.requestAnimationFrame(() => inputRef.current?.focus())
  }, [])

  useEffect(() => {
    if (!cameraOpen) return
    let active = true
    let controls: IScannerControls | null = null
    setCameraError('')

    void (async () => {
      try {
        if (!videoRef.current) throw new Error('Elemento de vídeo indisponível.')
        const reader = new BrowserMultiFormatReader()
        controls = await reader.decodeFromConstraints(
          { video: { facingMode: { ideal: 'environment' } } },
          videoRef.current,
          (result) => {
            if (!active || !result) return
            const scanned = result.getText()
            setCameraOpen(false)
            void lookup(scanned)
          },
        )
        if (!active) {
          controls.stop()
          return
        }
        controlsRef.current = controls
      } catch (cause) {
        if (!active) return
        setCameraOpen(false)
        setCameraError(cause instanceof Error ? cause.message : 'Câmera indisponível. Digite ou use o coletor HID.')
      }
    })()

    return () => {
      active = false
      controls?.stop()
      if (controlsRef.current === controls) controlsRef.current = null
    }
  }, [cameraOpen, lookup])

  useEffect(() => {
    if (!cameraOpen) return
    cameraCloseRef.current?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeCamera()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [cameraOpen, closeCamera])

  const view: StockScanView | null = resolveStockScanDetails(metadata, details.product, details.location)

  return (
    <section className="erp-card stock-scanner" aria-labelledby="stock-scanner-title">
      <div className="stock-card-head">
        <div>
          <span className="v2-eyebrow">CONSULTA SOMENTE LEITURA</span>
          <h2 id="stock-scanner-title">Consulta rápida de estoque</h2>
          <p>Código interno, barcode, lote ou RNC/RPNC. A leitura não registra entrada, saída, transferência ou ajuste.</p>
        </div>
        <span className="stock-pill">HID + câmera</span>
      </div>

      <form onSubmit={submitLookup} className="grid grid-cols-1 items-end gap-3 md:grid-cols-[minmax(0,1fr)_auto_auto]">
        <label>
          Código interno ou barcode
          <div className="stock-search-box">
            <Search size={14} aria-hidden="true" />
            <input
              ref={inputRef}
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder="Leia o código ou digite e pressione Enter"
              autoComplete="off"
              spellCheck={false}
              maxLength={160}
              aria-describedby="stock-scanner-hid-help"
            />
            {code && <button type="button" aria-label="Limpar código consultado" onClick={() => { setCode(''); setMetadata(null); setError('') }}><X size={14} /></button>}
          </div>
        </label>
        <button type="submit" className="stock-action-blue" disabled={loading || !code.trim() || !companyId}>
          {loading ? <RefreshCw size={14} className="animate-spin" /> : <ScanLine size={14} />}
          {loading ? 'Consultando…' : 'Consultar'}
        </button>
        <button type="button" className="secondary-v2" disabled={!companyId || loading} onClick={() => setCameraOpen(true)}>
          <Camera size={14} /> Usar câmera
        </button>
      </form>
      <p id="stock-scanner-hid-help" className="stock-scanner-help">
        Coletores Zebra, SEUIC ou iData em modo HID podem preencher o campo; configure o sufixo Enter no coletor. A câmera usa o navegador e requer HTTPS ou localhost.
      </p>

      {cameraOpen && (
        <div className="stock-scanner-camera" role="region" aria-label="Leitura pela câmera">
          <div className="stock-scanner-camera-head">
            <strong>Aponte a câmera para o código</strong>
            <button ref={cameraCloseRef} type="button" className="secondary-v2" onClick={closeCamera}><X size={14} /> Fechar câmera</button>
          </div>
          <video ref={videoRef} muted playsInline autoPlay aria-label="Imagem da câmera para leitura de código" />
        </div>
      )}
      {cameraError && <div role="alert" className="error"><ShieldAlert size={14} /> {cameraError}</div>}
      {error && <div role="alert" className="error"><ShieldAlert size={14} /> {error}</div>}

      {view && metadata && (
        <div className="stock-scanner-result" aria-live="polite">
          <div className="stock-scanner-result-head">
            <div className="min-w-0">
              <span className="v2-eyebrow">{view.kind === 'LOTE' ? 'LOTE LOCALIZADO' : view.kind === 'QUALIDADE' ? 'RNC/RPNC LOCALIZADA' : 'PRODUTO LOCALIZADO'}</span>
              <h3>{view.productName}</h3>
              <p>{metadata.subtitulo_detalhe}</p>
            </div>
            <span className="stock-pill">{metadata.status_operacional} · {metadata.tipo_modulo}</span>
          </div>

          <dl className="stock-scanner-facts">
            <div><dt>Código consultado</dt><dd>{metadata.codigo_varrido}</dd></div>
            {view.internalCode && <div><dt>Código interno</dt><dd>{view.internalCode}</dd></div>}
            {view.barcode && <div><dt>Barcode cadastrado</dt><dd>{view.barcode}</dd></div>}
            {view.unit && <div><dt>Unidade</dt><dd>{view.unit}</dd></div>}
            {view.productBalance !== null && <div><dt>Saldo total do produto</dt><dd>{formatQuantity(view.productBalance)} {view.unit}</dd></div>}
            {view.lotCode && <div><dt>Lote</dt><dd>{view.lotCode}</dd></div>}
            {view.lotBalance !== null && <div><dt>Saldo disponível do lote</dt><dd>{formatQuantity(view.lotBalance)} {view.unit}</dd></div>}
            {view.inspectionStatus && <div><dt>Inspeção do lote</dt><dd>{view.inspectionStatus}</dd></div>}
            <div><dt>Endereço padrão</dt><dd>{view.locationCode ? `${view.locationCode} · ${view.locationName}` : 'Não cadastrado'}</dd></div>
          </dl>

          {view.kind !== 'QUALIDADE' && (
            <p className="stock-scanner-help"><MapPin size={13} /> O endereço exibido é o padrão do produto. O contrato atual informa saldo total e saldo do lote, mas não saldo por endereço.</p>
          )}
          {!details.product && view.kind !== 'QUALIDADE' && (
            <p className="stock-scanner-help"><Package size={13} /> O cadastro completo do produto não foi retornado; somente os dados disponíveis na consulta são exibidos.</p>
          )}
          <p className="stock-scanner-code"><Barcode size={13} /> {metadata.codigo_varrido}</p>
        </div>
      )}
    </section>
  )
}

