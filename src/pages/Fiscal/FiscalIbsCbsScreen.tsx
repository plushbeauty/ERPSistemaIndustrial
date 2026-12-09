/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-04
 * @REVISAO: REV-FISCAL-NT2026005-IBSCBS-20261204-01 — Tela de Apuração, Parametrização e Auditoria Fiscal IBS/CBS (NT 2026.005 v1.00).
 * @STATUS_APROVACAO: PENDENTE_VALIDACAO
 */
/**
 * SYSNQRA ERP INDUSTRIAL — Adequação Fiscal NT 2026.005 (IBS / CBS)
 * Utiliza exclusivamente colunas reais de erp_empresas, erp_produtos e erp_fiscal_documentos; isolamento via RLS e erp_current_empresa_id().
 * Não utiliza dados fictícios ou valores simulados.
 */
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  Building2,
  CheckCircle2,
  CircleHelp,
  FilePlus2,
  FileSpreadsheet,
  Package,
  Pencil,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react'
import { supabase } from '../../lib/supabaseClient'
import { fetchAllPages } from '../../lib/supabasePagination'

type Tab = 'DOCUMENTOS' | 'PRODUTOS' | 'EMITENTE'

type FiscalDoc = {
  id: string
  pedido_origem: string | null
  datas_venda: string | null
  termo_legal: string | null
  tp_regime_ibs_cbs: string | null
  v_bc_ibs_cbs: number
  v_ibs: number
  v_cbs: number
  evento_tributacao_sn: string | null
  criado_em?: string
}

type FiscalProduct = {
  id: string
  codigo: string
  nome: string
  c_ativ_sn: string | null
  cst_ibs_cbs: string | null
  c_class_trib: string | null
}

type EmpresaFiscal = {
  id: string
  razao_social?: string
  nome_fantasia?: string
  crt: string | null
  tp_regime_ibs_cbs: string | null
}

const input = 'h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs text-slate-800 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100'
const label = 'mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500'
const button = 'inline-flex h-9 items-center justify-center gap-2 rounded-md px-3 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-50'

const money = (v: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(v || 0))

const errText = (e: unknown) =>
  e instanceof Error ? e.message : 'Não foi possível concluir a operação fiscal.'

const regimeLabel = (code: string | null) => {
  if (code === '1') return '1 — Regime Único SN (DAS)'
  if (code === '2') return '2 — Regime Regular IBS/CBS'
  return code || 'Não informado'
}

export default function FiscalIbsCbsScreen() {
  const [tab, setTab] = useState<Tab>('DOCUMENTOS')
  const [companyId, setCompanyId] = useState('')
  const [empresa, setEmpresa] = useState<EmpresaFiscal | null>(null)
  const [docs, setDocs] = useState<FiscalDoc[]>([])
  const [products, setProducts] = useState<FiscalProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [showHelp, setShowHelp] = useState(false)

  // Filtros Aba Documentos
  const [searchDoc, setSearchDoc] = useState('')
  const [regimeFilter, setRegimeFilter] = useState('TODOS')
  const [docPage, setDocPage] = useState(0)
  const PAGE_SIZE = 25

  // Modal Lançamento / Edição Documento IBS/CBS
  const [showDocModal, setShowDocModal] = useState(false)
  const [editingDocId, setEditingDocId] = useState<string | null>(null)
  const [pedidoOrigem, setPedidoOrigem] = useState('')
  const [datasVenda, setDatasVenda] = useState('')
  const [termoLegal, setTermoLegal] = useState('')
  const [docRegime, setDocRegime] = useState('')
  const [vBcIbsCbs, setVBcIbsCbs] = useState('0')
  const [vIbs, setVIbs] = useState('0')
  const [vCbs, setVCbs] = useState('0')
  const [eventoSn, setEventoSn] = useState('')

  // Filtros e Edição Aba Produtos
  const [searchProd, setSearchProd] = useState('')
  const [prodPage, setProdPage] = useState(0)
  const [prodDrafts, setProdDrafts] = useState<
    Record<string, { c_ativ_sn: string; cst_ibs_cbs: string; c_class_trib: string }>
  >({})

  // Form Aba Emitente
  const [crtInput, setCrtInput] = useState('')
  const [regimeEmitenteInput, setRegimeEmitenteInput] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const companyRes = await supabase.rpc('erp_current_empresa_id')
      if (companyRes.error) throw companyRes.error
      if (typeof companyRes.data !== 'string' || !companyRes.data) {
        throw new Error('Empresa ativa não identificada. Confira a sessão e o vínculo do usuário.')
      }
      const id = companyRes.data
      setCompanyId(id)

      const [empRes, docRows, prodRows] = await Promise.all([
        supabase
          .from('erp_empresas')
          .select('id,razao_social,nome_fantasia,crt,tp_regime_ibs_cbs')
          .eq('id', id)
          .maybeSingle(),
        fetchAllPages<FiscalDoc>((from, to) =>
          supabase
            .from('erp_fiscal_documentos')
            .select(
              'id,pedido_origem,datas_venda,termo_legal,tp_regime_ibs_cbs,v_bc_ibs_cbs,v_ibs,v_cbs,evento_tributacao_sn,criado_em',
              { count: 'exact' }
            )
            .eq('empresa_id', id)
            .order('criado_em', { ascending: false })
            .order('id', { ascending: false })
            .range(from, to)
        ),
        fetchAllPages<FiscalProduct>((from, to) =>
          supabase
            .from('erp_produtos')
            .select('id,codigo,nome,c_ativ_sn,cst_ibs_cbs,c_class_trib', { count: 'exact' })
            .eq('empresa_id', id)
            .eq('ativo', true)
            .order('codigo', { ascending: true })
            .order('id', { ascending: true })
            .range(from, to)
        ),
      ])

      if (empRes.error) throw empRes.error
      const empData = (empRes.data as EmpresaFiscal | null) ?? null
      setEmpresa(empData)
      setCrtInput(empData?.crt ?? '')
      setRegimeEmitenteInput(empData?.tp_regime_ibs_cbs ?? '')
      setDocs(docRows)
      setProducts(prodRows)
    } catch (e) {
      setError(errText(e))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const kpis = useMemo(() => {
    const totalBc = docs.reduce((s, d) => s + Number(d.v_bc_ibs_cbs || 0), 0)
    const totalIbs = docs.reduce((s, d) => s + Number(d.v_ibs || 0), 0)
    const totalCbs = docs.reduce((s, d) => s + Number(d.v_cbs || 0), 0)
    return {
      regime: empresa?.tp_regime_ibs_cbs ? regimeLabel(empresa.tp_regime_ibs_cbs) : 'Não configurado',
      totalBc,
      totalIbs,
      totalCbs,
    }
  }, [docs, empresa])

  const filteredDocs = useMemo(() => {
    const term = searchDoc.trim().toLowerCase()
    return docs.filter((d) => {
      if (regimeFilter !== 'TODOS' && (d.tp_regime_ibs_cbs ?? '') !== regimeFilter) return false
      if (!term) return true
      return [d.pedido_origem ?? '', d.termo_legal ?? '', d.evento_tributacao_sn ?? '']
        .join(' ')
        .toLowerCase()
        .includes(term)
    })
  }, [docs, searchDoc, regimeFilter])

  const docTotalPages = Math.max(1, Math.ceil(filteredDocs.length / PAGE_SIZE))
  const paginatedDocs = useMemo(() => {
    const safe = Math.min(docPage, docTotalPages - 1)
    return filteredDocs.slice(safe * PAGE_SIZE, (safe + 1) * PAGE_SIZE)
  }, [filteredDocs, docPage, docTotalPages])

  const filteredProducts = useMemo(() => {
    const term = searchProd.trim().toLowerCase()
    if (!term) return products
    return products.filter((p) =>
      [p.codigo, p.nome, p.c_ativ_sn ?? '', p.cst_ibs_cbs ?? '', p.c_class_trib ?? '']
        .join(' ')
        .toLowerCase()
        .includes(term)
    )
  }, [products, searchProd])

  const prodTotalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE))
  const paginatedProducts = useMemo(() => {
    const safe = Math.min(prodPage, prodTotalPages - 1)
    return filteredProducts.slice(safe * PAGE_SIZE, (safe + 1) * PAGE_SIZE)
  }, [filteredProducts, prodPage, prodTotalPages])

  function openNewDoc() {
    setEditingDocId(null)
    setPedidoOrigem('')
    setDatasVenda('')
    setTermoLegal('')
    setDocRegime(empresa?.tp_regime_ibs_cbs ?? '')
    setVBcIbsCbs('0')
    setVIbs('0')
    setVCbs('0')
    setEventoSn('')
    setError('')
    setNotice('')
    setShowDocModal(true)
  }

  function openEditDoc(doc: FiscalDoc) {
    setEditingDocId(doc.id)
    setPedidoOrigem(doc.pedido_origem ?? '')
    setDatasVenda(doc.datas_venda ?? '')
    setTermoLegal(doc.termo_legal ?? '')
    setDocRegime(doc.tp_regime_ibs_cbs ?? '')
    setVBcIbsCbs(String(doc.v_bc_ibs_cbs ?? 0))
    setVIbs(String(doc.v_ibs ?? 0))
    setVCbs(String(doc.v_cbs ?? 0))
    setEventoSn(doc.evento_tributacao_sn ?? '')
    setError('')
    setNotice('')
    setShowDocModal(true)
  }

  async function saveDocument(e: FormEvent) {
    e.preventDefault()
    if (!companyId) return
    const bc = Number(vBcIbsCbs)
    const ibs = Number(vIbs)
    const cbs = Number(vCbs)
    if (!Number.isFinite(bc) || bc < 0 || !Number.isFinite(ibs) || ibs < 0 || !Number.isFinite(cbs) || cbs < 0) {
      setError('Os valores de Base de Cálculo, IBS e CBS não podem ser negativos.')
      return
    }

    setBusy(true)
    setError('')
    setNotice('')
    try {
      const payload = {
        empresa_id: companyId,
        pedido_origem: pedidoOrigem.trim() || null,
        datas_venda: datasVenda.trim() || null,
        termo_legal: termoLegal.trim() || null,
        tp_regime_ibs_cbs: docRegime || null,
        v_bc_ibs_cbs: Number(bc.toFixed(2)),
        v_ibs: Number(ibs.toFixed(2)),
        v_cbs: Number(cbs.toFixed(2)),
        evento_tributacao_sn: eventoSn.trim() || null,
      }

      if (editingDocId) {
        const res = await supabase
          .from('erp_fiscal_documentos')
          .update(payload)
          .eq('id', editingDocId)
          .eq('empresa_id', companyId)
        if (res.error) throw res.error
        setNotice('Registro fiscal IBS/CBS atualizado com sucesso.')
      } else {
        const res = await supabase.from('erp_fiscal_documentos').insert(payload)
        if (res.error) throw res.error
        setNotice('Registro fiscal IBS/CBS gravado com sucesso.')
      }
      setShowDocModal(false)
      await load()
    } catch (err) {
      setError(errText(err))
    } finally {
      setBusy(false)
    }
  }

  async function saveProductRow(prod: FiscalProduct) {
    if (!companyId) return
    const draft = prodDrafts[prod.id] ?? {
      c_ativ_sn: prod.c_ativ_sn ?? '',
      cst_ibs_cbs: prod.cst_ibs_cbs ?? '',
      c_class_trib: prod.c_class_trib ?? '',
    }
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const res = await supabase
        .from('erp_produtos')
        .update({
          c_ativ_sn: draft.c_ativ_sn.trim() || null,
          cst_ibs_cbs: draft.cst_ibs_cbs.trim() || null,
          c_class_trib: draft.c_class_trib.trim() || null,
        })
        .eq('id', prod.id)
        .eq('empresa_id', companyId)
      if (res.error) throw res.error
      setNotice('Parâmetros NT 2026.005 salvos para o produto ' + prod.codigo + '.')
      await load()
    } catch (err) {
      setError(errText(err))
    } finally {
      setBusy(false)
    }
  }

  async function saveEmitente(e: FormEvent) {
    e.preventDefault()
    if (!companyId) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const res = await supabase
        .from('erp_empresas')
        .update({
          crt: crtInput.trim() || null,
          tp_regime_ibs_cbs: regimeEmitenteInput || null,
        })
        .eq('id', companyId)
      if (res.error) throw res.error
      setNotice('Parâmetros tributários do emitente (NT 2026.005) atualizados.')
      await load()
    } catch (err) {
      setError(errText(err))
    } finally {
      setBusy(false)
    }
  }

  function exportCsv() {
    const rows = [
      ['Pedido Origem', 'Regime IBS/CBS (C21a)', 'Base Calculo (W03)', 'Valor IBS', 'Valor CBS', 'Evento SN (412140)', 'Data'],
      ...filteredDocs.map((d) => [
        d.pedido_origem ?? '',
        d.tp_regime_ibs_cbs ?? '',
        String(d.v_bc_ibs_cbs ?? 0),
        String(d.v_ibs ?? 0),
        String(d.v_cbs ?? 0),
        d.evento_tributacao_sn ?? '',
        d.criado_em ? new Date(d.criado_em).toLocaleDateString('pt-BR') : '',
      ]),
    ]
    const csv = '\ufeff' + rows.map((r) => r.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(';')).join(String.fromCharCode(13, 10))
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'apuracao-ibs-cbs-nt2026005.csv'
    a.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <div className="flex flex-col gap-4 text-slate-800">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-[#123B50] p-4 text-white">
        <div className="flex items-center gap-3">
          <Building2 size={22} />
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-white/70">Fiscal & Tributário</p>
            <h1 className="text-base font-bold">Adequação NT 2026.005 (IBS / CBS)</h1>
            <p className="text-xs text-white/80">Registros fiscais Grupo W03, classificação por item (I17d/UB) e regime do emitente (C21a).</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setShowHelp((v) => !v)} className={button + ' h-7 border border-white/25 bg-white/10 text-white'}>
            <CircleHelp size={13} /> Ajuda
          </button>
          <button type="button" onClick={() => void load()} disabled={loading || busy} className={button + ' h-7 border border-white/25 bg-white/10 text-white'}>
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Atualizar
          </button>
        </div>
      </header>

      <nav className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {([
          ['DOCUMENTOS', 'Registros Fiscais IBS/CBS (W03)'],
          ['PRODUTOS', 'Parametrização Produtos (I17d / UB)'],
          ['EMITENTE', 'Parâmetros Emitente (C21a)'],
        ] as Array<[Tab, string]>).map(([id, text]) => (
          <button key={id} type="button" onClick={() => { setTab(id); setError(''); setNotice('') }} className={button + ' ' + (tab === id ? 'bg-[#123B50] text-white' : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200')}>
            {text}
          </button>
        ))}
      </nav>

      {showHelp && (
        <section className="rounded-md border border-sky-200 bg-sky-50 p-3 text-xs text-sky-900">
          <div className="mb-2 flex items-center justify-between">
            <strong>Guia Rápido — NT 2026.005 (LC nº 214/2025)</strong>
            <button type="button" onClick={() => setShowHelp(false)} aria-label="Fechar ajuda"><X size={15} /></button>
          </div>
          Configure primeiro o CRT e o tpRegimeIBSCBS (Tag C21a) na aba Emitente, vincule o código de atividade (cAtivSN — Tag I17d) e CST/cClassTrib nos produtos, e confira os totalizadores (Grupo W03) e eventos de apuração assistida (412140) nos documentos fiscais.
        </section>
      )}
      {error && <div role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-800">{error}</div>}
      {notice && <div role="status" className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800"><CheckCircle2 size={15} />{notice}</div>}

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <article className="rounded-md border border-slate-200 bg-white p-3">
          <p className={label}>Regime IBS/CBS Ativo (C21a)</p>
          <strong className="text-sm">{kpis.regime}</strong>
        </article>
        <article className="rounded-md border border-slate-200 bg-white p-3">
          <p className={label}>Base de Cálculo IBS/CBS (W03)</p>
          <strong className="text-sm">{money(kpis.totalBc)}</strong>
        </article>
        <article className="rounded-md border border-slate-200 bg-white p-3">
          <p className={label}>Total IBS Apurado</p>
          <strong className="text-sm">{money(kpis.totalIbs)}</strong>
        </article>
        <article className="rounded-md border border-slate-200 bg-white p-3">
          <p className={label}>Total CBS Apurado</p>
          <strong className="text-sm">{money(kpis.totalCbs)}</strong>
        </article>
      </section>

      {tab === 'DOCUMENTOS' && (
        <section className="flex flex-col gap-3 rounded-md border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold">Registros de Documentos Fiscais — Grupo W03 & Eventos SN</h2>
              <p className="text-[11px] text-slate-500">Paginação completa em erp_fiscal_documentos · empresa ativa</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={exportCsv} disabled={filteredDocs.length === 0} className={button + ' border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}>
                <FileSpreadsheet size={14} /> Exportar CSV
              </button>
              <button type="button" onClick={openNewDoc} className={button + ' bg-[#2D8DB8] text-white hover:bg-[#237599]'}>
                <FilePlus2 size={14} /> Novo Registro NF
              </button>
            </div>
          </div>
          <div className="grid gap-2 sm:grid-cols-[1fr_220px]">
            <label className="relative">
              <Search size={14} className="absolute left-3 top-3 text-slate-400" />
              <input className={input + ' pl-8'} value={searchDoc} onChange={(e) => { setSearchDoc(e.target.value); setDocPage(0) }} placeholder="Pesquisar pedido de origem, termo legal ou evento 412140..." />
            </label>
            <select className={input} value={regimeFilter} onChange={(e) => { setRegimeFilter(e.target.value); setDocPage(0) }}>
              <option value="TODOS">Todos os regimes (C21a)</option>
              <option value="1">1 — Regime Único SN (DAS)</option>
              <option value="2">2 — Regime Regular IBS/CBS</option>
            </select>
          </div>
          <div className="overflow-x-auto rounded-md border border-slate-200">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead className="bg-[#123B50] text-white"><tr>
                {['Pedido / Origem','Regime C21a','Base W03','IBS','CBS','Evento SN','Data','Ações'].map((v) => <th key={v} className="px-3 py-2">{v}</th>)}
              </tr></thead>
              <tbody>
                {paginatedDocs.map((doc) => (
                  <tr key={doc.id} className="border-t border-slate-100 hover:bg-slate-50">
                    <td className="px-3 py-2">{doc.pedido_origem ?? '—'}</td>
                    <td className="px-3 py-2">{regimeLabel(doc.tp_regime_ibs_cbs)}</td>
                    <td className="px-3 py-2">{money(doc.v_bc_ibs_cbs)}</td>
                    <td className="px-3 py-2">{money(doc.v_ibs)}</td>
                    <td className="px-3 py-2">{money(doc.v_cbs)}</td>
                    <td className="px-3 py-2">{doc.evento_tributacao_sn ?? '—'}</td>
                    <td className="px-3 py-2">{doc.criado_em ? new Date(doc.criado_em).toLocaleDateString('pt-BR') : '—'}</td>
                    <td className="px-3 py-2"><button type="button" onClick={() => openEditDoc(doc)} className="inline-flex items-center gap-1 font-bold text-sky-700"><Pencil size={13} /> Editar</button></td>
                  </tr>
                ))}
                {!loading && paginatedDocs.length === 0 && <tr><td colSpan={8} className="px-3 py-6 text-center text-slate-500">Nenhum documento fiscal encontrado.</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span>Exibindo {paginatedDocs.length} de {filteredDocs.length} documentos</span>
            <div className="flex items-center gap-2">
              <button type="button" disabled={docPage === 0} onClick={() => setDocPage((p) => Math.max(0, p - 1))} className="rounded border border-slate-200 bg-white px-3 py-1 font-bold disabled:opacity-40">Anterior</button>
              <span>Página {Math.min(docPage + 1, docTotalPages)} de {docTotalPages}</span>
              <button type="button" disabled={docPage + 1 >= docTotalPages} onClick={() => setDocPage((p) => p + 1)} className="rounded border border-slate-200 bg-white px-3 py-1 font-bold disabled:opacity-40">Próxima</button>
            </div>
          </div>
        </section>
      )}

      {tab === 'PRODUTOS' && (
        <section className="flex flex-col gap-3 rounded-md border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div><h2 className="text-sm font-bold">Parametrização Fiscal por Produto</h2><p className="text-[11px] text-slate-500">cAtivSN (I17d), CST IBS/CBS e cClassTrib (UB)</p></div>
            <Package size={20} className="text-slate-500" />
          </div>
          <label className="relative">
            <Search size={14} className="absolute left-3 top-3 text-slate-400" />
            <input className={input + ' pl-8'} value={searchProd} onChange={(e) => { setSearchProd(e.target.value); setProdPage(0) }} placeholder="Pesquisar código, descrição ou classificação..." />
          </label>
          <div className="overflow-x-auto rounded-md border border-slate-200">
            <table className="w-full min-w-[820px] text-left text-xs">
              <thead className="bg-[#123B50] text-white"><tr>
                {['Código','Produto','cAtivSN (I17d)','CST IBS/CBS (UB)','cClassTrib','Gravar'].map((v) => <th key={v} className="px-3 py-2">{v}</th>)}
              </tr></thead>
              <tbody>
                {paginatedProducts.map((prod) => {
                  const draft = prodDrafts[prod.id] ?? {
                    c_ativ_sn: prod.c_ativ_sn ?? '',
                    cst_ibs_cbs: prod.cst_ibs_cbs ?? '',
                    c_class_trib: prod.c_class_trib ?? '',
                  }
                  return (
                    <tr key={prod.id} className="border-t border-slate-100">
                      <td className="px-3 py-2 font-bold">{prod.codigo}</td>
                      <td className="px-3 py-2">{prod.nome}</td>
                      <td className="px-3 py-2"><input className={input} value={draft.c_ativ_sn} onChange={(e) => setProdDrafts((prev) => ({ ...prev, [prod.id]: { ...draft, c_ativ_sn: e.target.value } }))} /></td>
                      <td className="px-3 py-2"><input className={input} value={draft.cst_ibs_cbs} onChange={(e) => setProdDrafts((prev) => ({ ...prev, [prod.id]: { ...draft, cst_ibs_cbs: e.target.value } }))} /></td>
                      <td className="px-3 py-2"><input className={input} value={draft.c_class_trib} onChange={(e) => setProdDrafts((prev) => ({ ...prev, [prod.id]: { ...draft, c_class_trib: e.target.value } }))} /></td>
                      <td className="px-3 py-2"><button type="button" onClick={() => void saveProductRow(prod)} disabled={busy} className={button + ' bg-[#2D8DB8] text-white'}><Save size={13} /> Salvar</button></td>
                    </tr>
                  )
                })}
                {!loading && paginatedProducts.length === 0 && <tr><td colSpan={6} className="px-3 py-6 text-center text-slate-500">Nenhum produto ativo encontrado para parametrização.</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span>Exibindo {paginatedProducts.length} de {filteredProducts.length} produtos</span>
            <div className="flex items-center gap-2">
              <button type="button" disabled={prodPage === 0} onClick={() => setProdPage((p) => Math.max(0, p - 1))} className="rounded border border-slate-200 bg-white px-3 py-1 font-bold disabled:opacity-40">Anterior</button>
              <span>Página {Math.min(prodPage + 1, prodTotalPages)} de {prodTotalPages}</span>
              <button type="button" disabled={prodPage + 1 >= prodTotalPages} onClick={() => setProdPage((p) => p + 1)} className="rounded border border-slate-200 bg-white px-3 py-1 font-bold disabled:opacity-40">Próxima</button>
            </div>
          </div>
        </section>
      )}

      {tab === 'EMITENTE' && (
        <section className="rounded-md border border-slate-200 bg-white p-4">
          <div className="mb-3 flex items-center gap-2"><Building2 size={18} /><h2 className="text-sm font-bold">Configuração Tributária do Emitente — Tag C21a</h2></div>
          <p className="mb-4 text-xs text-slate-500">Empresa ativa: {empresa?.razao_social || empresa?.nome_fantasia || companyId}</p>
          <form onSubmit={(e) => void saveEmitente(e)} className="grid max-w-2xl gap-4 sm:grid-cols-2">
            <label className="grid gap-1 text-xs font-bold">Código de Regime Tributário (CRT)
              <select className={input} value={crtInput} onChange={(e) => setCrtInput(e.target.value)}>
                <option value="">Selecione o CRT</option>
                <option value="1">1 — Simples Nacional</option>
                <option value="2">2 — Simples Nacional (Excesso Sublimite)</option>
                <option value="3">3 — Regime Normal (Lucro Presumido / Real)</option>
                <option value="4">4 — Simples Nacional (MEI)</option>
              </select>
            </label>
            <label className="grid gap-1 text-xs font-bold">Regime de Apuração IBS/CBS (Tag C21a)
              <select className={input} value={regimeEmitenteInput} onChange={(e) => setRegimeEmitenteInput(e.target.value)}>
                <option value="">Não definido</option>
                <option value="1">1 — Recolhimento pelo Regime Único (DAS)</option>
                <option value="2">2 — Apuração pelo Regime Regular IBS/CBS</option>
              </select>
            </label>
            <button type="submit" disabled={busy} className={button + ' bg-[#2D8DB8] text-white sm:col-span-2'}>
              <Save size={14} /> {busy ? 'Salvando...' : 'Salvar Parâmetros do Emitente'}
            </button>
          </form>
          <p className="mt-4 flex items-center gap-2 text-[11px] text-slate-500"><ShieldCheck size={14} /> Isolamento multi-empresa ativo via RLS e erp_current_empresa_id().</p>
        </section>
      )}

      {showDocModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <section role="dialog" aria-modal="true" aria-labelledby="fiscal-doc-modal-title" className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg bg-white shadow-xl">
            <header className="flex items-center justify-between gap-3 rounded-t-lg bg-[#123B50] p-4 text-white">
              <div><h2 id="fiscal-doc-modal-title" className="text-sm font-bold">{editingDocId ? 'Editar Registro Fiscal IBS/CBS' : 'Novo Registro Fiscal IBS/CBS (NT 2026.005)'}</h2><p className="text-[11px] text-white/75">Persistência em erp_fiscal_documentos da empresa ativa</p></div>
              <button type="button" onClick={() => setShowDocModal(false)} aria-label="Fechar" className="text-white/80 hover:text-white"><X size={18} /></button>
            </header>
            <form onSubmit={(e) => void saveDocument(e)} className="grid gap-3 p-4 sm:grid-cols-2">
              <label className="grid gap-1 text-xs font-bold sm:col-span-2">Pedido / Documento de Origem
                <input className={input} value={pedidoOrigem} onChange={(e) => setPedidoOrigem(e.target.value)} placeholder="Ex: PV-00124 ou NF 4510" />
              </label>
              <label className="grid gap-1 text-xs font-bold">Regime IBS/CBS (Tag C21a)
                <select className={input} value={docRegime} onChange={(e) => setDocRegime(e.target.value)}>
                  <option value="">Não informado</option>
                  <option value="1">1 — Regime Único SN (DAS)</option>
                  <option value="2">2 — Regime Regular IBS/CBS</option>
                </select>
              </label>
              <label className="grid gap-1 text-xs font-bold">Evento Tributação SN (Ex: 412140)
                <input className={input} value={eventoSn} onChange={(e) => setEventoSn(e.target.value)} placeholder="412140" />
              </label>
              <label className="grid gap-1 text-xs font-bold">Base de Cálculo IBS/CBS — Grupo W03 (R$) *
                <input type="number" min="0" step="0.01" required className={input} value={vBcIbsCbs} onChange={(e) => setVBcIbsCbs(e.target.value)} />
              </label>
              <label className="grid gap-1 text-xs font-bold">Valor Total IBS (R$) *
                <input type="number" min="0" step="0.01" required className={input} value={vIbs} onChange={(e) => setVIbs(e.target.value)} />
              </label>
              <label className="grid gap-1 text-xs font-bold">Valor Total CBS (R$) *
                <input type="number" min="0" step="0.01" required className={input} value={vCbs} onChange={(e) => setVCbs(e.target.value)} />
              </label>
              <label className="grid gap-1 text-xs font-bold">Datas de Venda Vinculadas
                <input className={input} value={datasVenda} onChange={(e) => setDatasVenda(e.target.value)} />
              </label>
              <label className="grid gap-1 text-xs font-bold sm:col-span-2">Termo Legal / Referência Devolução
                <input className={input} value={termoLegal} onChange={(e) => setTermoLegal(e.target.value)} />
              </label>
              <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
                <button type="button" onClick={() => setShowDocModal(false)} className={button + ' border border-slate-200 bg-white text-slate-600'}>Cancelar</button>
                <button type="submit" disabled={busy} className={button + ' bg-[#2D8DB8] text-white'}><Save size={14} /> {busy ? 'Salvando...' : 'Gravar Registro Fiscal'}</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}
