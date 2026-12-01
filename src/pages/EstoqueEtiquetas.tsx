/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-11-02
 * @REVISAO: REV-ESTOQUE-REGUA-30PX-20261102-01 — ordem do proprietário: "todos os edits do módulo estoque estão desalinhados e fora de tamanho". Campos, botões e tabelas na régua de 30px via [data-synqra-density='30px'] e um único card de abertura (PageIntroCard).
 * @STATUS_APROVACAO: CONSULTAS E RPCs REAIS PRESERVADAS; REV-PADRAO-TELAS-20261030-02 CONTINUA VALIDA — o card de abertura passa a ser o único cabeçalho da tela
 */
/**
 * REVISÃO 2026-10-23 — Etiquetas do Estoque.
 * Integração da geração ZPL por produto ativo, com consulta limitada à empresa da sessão.
 * Copiar/baixar gera arquivo; não afirma acionamento direto da impressora.
 */
import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, Barcode, CheckCircle2, Copy, Download, Package, Printer } from 'lucide-react'
import MobileScannerPairingButton from '../components/scanner/MobileScannerPairingButton'
import { supabase } from '../lib/supabaseClient'

type P = { id: string; codigo: string; nome: string; codigo_barras?: string | null }
const input = 'h-[30px] w-full min-w-0 rounded-[2px] border border-slate-300 bg-white px-2 text-[11px] font-semibold text-slate-800 outline-none transition focus:border-[#2D8DB8] focus:ring-1 focus:ring-[#2D8DB8]/20 disabled:bg-slate-50'
const label = 'grid min-w-0 gap-1 text-[9px] font-bold uppercase tracking-wider text-slate-500'

export default function EstoqueEtiquetas() {
  const [products, setProducts] = useState<P[]>([])
  const [id, setId] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      setLoading(true)
      setError('')
      try {
        const auth = await supabase.auth.getUser()
        if (auth.error) throw auth.error
        if (!auth.data.user) throw new Error('Sessão corporativa não autenticada.')
        const profile = await supabase
          .from('erp_usuarios')
          .select('empresa_id')
          .eq('auth_user_id', auth.data.user.id)
          .eq('ativo', true)
          .is('deleted_at', null)
          .maybeSingle()
        if (profile.error) throw profile.error
        if (!profile.data?.empresa_id) throw new Error('Empresa da sessão não identificada.')
        const result = await supabase
          .from('erp_produtos')
          .select('id,codigo,nome,codigo_barras')
          .eq('empresa_id', profile.data.empresa_id)
          .eq('ativo', true)
          .order('codigo')
        if (result.error) throw result.error
        if (!cancelled) setProducts((result.data ?? []) as P[])
      } catch (cause) {
        if (!cancelled) setError(cause instanceof Error ? cause.message : 'Falha ao carregar produtos ativos.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    useEffect(() => {
    const receiveMobileScan = (event: Event) => {
      const detail = (event as CustomEvent<{ value?: string; finalidade?: string }>).detail
      if (detail?.finalidade !== 'ESTOQUE_ETIQUETAS' || !detail.value) return
      const found = products.find(item => item.codigo.trim().toLowerCase() === detail.value!.trim().toLowerCase() || item.codigo_barras?.trim() === detail.value!.trim())
      if (!found) { setError('Código lido pelo celular não localizado no catálogo desta empresa.'); return }
      setId(found.id); setError(''); setMessage('Produto identificado pelo scanner mobile: ' + found.codigo + ' • ' + found.nome + '.')
    }
    window.addEventListener('erp:mobile-scan-result', receiveMobileScan)
    return () => window.removeEventListener('erp:mobile-scan-result', receiveMobileScan)
  }, [products])

  return () => { cancelled = true }
  }, [])

  const product = products.find(item => item.id === id)
  const zpl = useMemo(() => product ? Array.from({ length: quantity }, () => [
    '^XA', '^CI28', '^FO30,30^A0N,30,30^FDSYSNQRA ERP INDUSTRIAL^FS',
    '^FO30,70^A0N,28,28^FDSKU: ' + product.codigo + '^FS',
    '^FO30,115^BY2,3,55^BCN,55,Y,N,N^FD' + product.codigo + '^FS', '^XZ',
  ].join('\n')).join('\n') : '', [product, quantity])

  const copy = async () => {
    if (!zpl) return
    setMessage('')
    setError('')
    try {
      await navigator.clipboard.writeText(zpl)
      setMessage('ZPL copiado. Nenhuma impressora foi acionada.')
    } catch {
      setError('Não foi possível copiar automaticamente. Baixe o arquivo ZPL.')
    }
  }

  const download = () => {
    if (!zpl) return
    const url = URL.createObjectURL(new Blob([zpl], { type: 'text/plain;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'etiqueta-' + (product?.codigo || 'produto') + '.zpl'
    anchor.click()
    URL.revokeObjectURL(url)
    setMessage('Arquivo ZPL baixado para envio à ponte de impressão.')
    setError('')
  }

  return (
    <main data-synqra-density="30px" className="mx-auto w-full max-w-[1500px] space-y-3 p-2 text-[11px] text-slate-800" aria-busy={loading}>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-2">
        <p className="flex items-center gap-1 text-[9px] font-black uppercase tracking-wider text-sky-700"><Barcode size={12} /> Etiquetas industriais · código de barras</p>
        <div className="flex flex-wrap items-center gap-2"><MobileScannerPairingButton finalidade="ESTOQUE_ETIQUETAS" referencia="etiquetas-estoque"/><span className="inline-flex h-7 items-center gap-1.5 rounded-[2px] border border-slate-200 bg-white px-2.5 text-[9px] font-bold uppercase text-slate-600"><Printer size={12} /> Saída ZPL</span></div>
      </header>

      {error && <div role="alert" className="flex items-start gap-1.5 rounded-[2px] border border-rose-200 bg-rose-50 p-2 text-[10px] font-bold text-rose-800"><AlertTriangle size={13} className="mt-0.5 shrink-0" />{error}</div>}
      {message && <div role="status" className="flex items-start gap-1.5 rounded-[2px] border border-emerald-200 bg-emerald-50 p-2 text-[10px] font-bold text-emerald-800"><CheckCircle2 size={13} className="mt-0.5 shrink-0" />{message}</div>}

      <div className="grid grid-cols-1 gap-3 rounded-[2px] border border-slate-200 bg-white p-3 md:grid-cols-12">
        <label className={label + ' md:col-span-8'}><span className="flex items-center gap-1"><Package size={10} /> Produto ativo</span>
          <select className={input} value={id} onChange={event => { setId(event.target.value); setMessage(''); setError('') }} disabled={loading || !!error}>
            <option value="">{loading ? 'Carregando catálogo…' : 'Selecione um produto'}</option>
            {products.map(item => <option key={item.id} value={item.id}>{item.codigo} · {item.nome}</option>)}
          </select>
        </label>
        <label className={label + ' md:col-span-2'}>Quantidade de etiquetas
          <input className={input + ' text-center font-mono'} type="number" min={1} max={100} step={1} value={quantity} onChange={event => setQuantity(Math.max(1, Math.min(100, Math.floor(Number(event.target.value) || 1))))} />
        </label>
        <div className="flex flex-wrap items-end gap-1.5 md:col-span-2">
          <button type="button" disabled={!zpl} onClick={() => void copy()} className="inline-flex h-[30px] flex-1 items-center justify-center gap-1 rounded-[2px] bg-[#2D8DB8] px-2 text-[9px] font-black uppercase text-white transition-colors hover:bg-[#246f91] disabled:cursor-not-allowed disabled:opacity-50"><Copy size={12} /> Copiar</button>
          <button type="button" disabled={!zpl} onClick={download} className="inline-flex h-[30px] flex-1 items-center justify-center gap-1 rounded-[2px] border border-slate-300 bg-white px-2 text-[9px] font-black uppercase text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"><Download size={12} /> Baixar</button>
        </div>
      </div>

      <section className="overflow-hidden rounded-[2px] border border-slate-200 bg-white">
        <header className="flex h-8 items-center justify-between border-b border-slate-200 bg-slate-50 px-3">
          <h3 className="text-[9px] font-black uppercase tracking-wider text-slate-700">Pré-visualização do comando</h3>
          <span className="font-mono text-[9px] text-slate-500">{product ? `${product.codigo} · ${quantity} un.` : 'Aguardando seleção'}</span>
        </header>
        <pre className="max-h-[360px] min-h-[120px] overflow-auto bg-[#10222d] p-3 font-mono text-[10px] leading-5 text-cyan-100" aria-label="Conteúdo ZPL gerado">{zpl || (loading ? 'Carregando catálogo…' : 'Selecione um produto para visualizar o ZPL.')}</pre>
      </section>
    </main>
  )
}
