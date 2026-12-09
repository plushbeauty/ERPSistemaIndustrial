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
Use o código com cuidado.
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
setNotice(Parâmetros NT 2026.005 salvos para o produto ${prod.codigo}.)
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
const csv = '\ufeff' + rows.map((r) => r.map((c) => "${String(c).replace(/"/g, '""')}").join(';')).join('\r\n')
const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
const url = URL.createObjectURL(blob)
const a = document.createElement('a')
a.href = url
a.download = apuracao-ibs-cbs-nt2026005.csv
a.click()
setTimeout(() => URL.revokeObjectURL(url), 1000)
}
return (


{/* Cabeçalho Padrão SYSNQRA */}
FISCAL & TRIBUTÁRIO



Adequação NT 2026.005 (IBS / CBS)
Registros fiscais Grupo W03, classificação por item (I17d/UB) e regime do emitente (C21a)
<button
type="button"
onClick={() => setShowHelp((v) => !v)}
className={${button} h-7 border border-white/25 bg-white/10 text-white}
>
 Ajuda

<button
type="button"
onClick={() => void load()}
disabled={loading || busy}
className={${button} h-7 border border-white/25 bg-white/10 text-white}
>
<RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Atualizar


{/* Navegação de Abas */}

{[
['DOCUMENTOS', 'Registros Fiscais IBS/CBS (W03)'],
['PRODUTOS', 'Parametrização Produtos (I17d / UB)'],
['EMITENTE', 'Parâmetros Emitente (C21a)'],
].map(([id, text]) => (
<button
key={id}
type="button"
onClick={() => {
setTab(id as Tab)
setError('')
setNotice('')
}}
className={${button} ${ tab === id ? 'bg-[#123B50] text-white' : 'bg-white text-slate-600 hover:bg-slate-50' }}
>
{text}

))}
{showHelp && (


Guia Rápido — NT 2026.005 (LC nº 214/2025)
<button type="button" onClick={() => setShowHelp(false)}>


Configure primeiro o CRT e o tpRegimeIBSCBS (Tag C21a) na aba Emitente,
vincule o código de atividade (cAtivSN — Tag I17d) e CST/cClassTrib nos produtos, e confira
os totalizadores (Grupo W03) e eventos de apuração assistida (412140) nos
documentos fiscais.
)}
{error && (

{error}

)}
{notice && (

 {notice}

)}
{/* 4 KPIs Superiores */}
Regime IBS/CBS Ativo (C21a)

{kpis.regime}



Base de Cálculo IBS/CBS (W03)


{money(kpis.totalBc)}




Total IBS Apurado


{money(kpis.totalIbs)}




Total CBS Apurado


{money(kpis.totalCbs)}

{/* ABA 1: REGISTROS FISCAIS IBS/CBS */}
{tab === 'DOCUMENTOS' && (
Registros de Documentos Fiscais — Grupo W03 & Eventos SN
Paginação completa em erp_fiscal_documentos · empresa ativa
<button
type="button"
onClick={exportCsv}
disabled={filteredDocs.length === 0}
className={${button} border border-slate-200 bg-white text-slate-700 hover:bg-slate-50}
>
 Exportar CSV

<button
type="button"
onClick={openNewDoc}
className={${button} bg-[#2D8DB8] text-white hover:bg-[#237599]}
>
 Novo Registro NF


<input
className={${input} pl-8}
value={searchDoc}
onChange={(e) => {
setSearchDoc(e.target.value)
setDocPage(0)
}}
placeholder="Pesquisar pedido de origem, termo legal ou evento 412140..."
/>

<select
className={input}
value={regimeFilter}
onChange={(e) => {
setRegimeFilter(e.target.value)
setDocPage(0)
}}
>
Todos os regimes (C21a)
1 — Regime Único SN (DAS)
2 — Regime Regular IBS/CBS

{paginatedDocs.map((doc) => (
))}
{!loading && paginatedDocs.length === 0 && (
)}

Pedido / Origem	Regime (C21a)	Base Cálculo (W03)	Valor IBS	Valor CBS	Evento SN	Data	Ação
{doc.pedido_origem || 'Sem pedido'}
	{regimeLabel(doc.tp_regime_ibs_cbs)}	{money(doc.v_bc_ibs_cbs)}	{money(doc.v_ibs)}	{money(doc.v_cbs)}	{doc.evento_tributacao_sn || '—'}	{doc.criado_em ? new Date(doc.criado_em).toLocaleDateString('pt-BR') : '—'}	
Nenhum registro fiscal IBS/CBS encontrado para a empresa ativa.

Exibindo {paginatedDocs.length} de {filteredDocs.length} documentos


<button
type="button"
disabled={docPage === 0}
onClick={() => setDocPage((p) => Math.max(0, p - 1))}
className="rounded border border-slate-200 bg-white px-2.5 py-1 font-bold text-slate-700 disabled:opacity-40"
>
Anterior


Página {Math.min(docPage + 1, docTotalPages)} de {docTotalPages}

<button
type="button"
disabled={docPage + 1 >= docTotalPages}
onClick={() => setDocPage((p) => p + 1)}
className="rounded border border-slate-200 bg-white px-2.5 py-1 font-bold text-slate-700 disabled:opacity-40"
>
Próxima



)}
{/* ABA 2: PARAMETRIZAÇÃO FISCAL POR PRODUTO (TAG I17d E GRUPO UB) */}
{tab === 'PRODUTOS' && (
Classificação Tributária por Item (Tag I17d & Grupo UB)
Defina cAtivSN, CST IBS/CBS e cClassTrib diretamente nos produtos ativos de erp_produtos
<input
className={${input} pl-8}
value={searchProd}
onChange={(e) => {
setSearchProd(e.target.value)
setProdPage(0)
}}
placeholder="Filtrar código ou nome do produto..."
/>

{paginatedProducts.map((prod) => {
const draft = prodDrafts[prod.id] ?? {
c_ativ_sn: prod.c_ativ_sn ?? '',
cst_ibs_cbs: prod.cst_ibs_cbs ?? '',
c_class_trib: prod.c_class_trib ?? '',
}
return (
)
})}
{!loading && paginatedProducts.length === 0 && (
)}

Código	Produto	cAtivSN (Tag I17d)	CST IBS/CBS (Grupo UB)	cClassTrib	Gravar
{prod.codigo}
	{prod.nome}				
Nenhum produto ativo encontrado para parametrização.

Exibindo {paginatedProducts.length} de {filteredProducts.length} produtos


<button
type="button"
disabled={prodPage === 0}
onClick={() => setProdPage((p) => Math.max(0, p - 1))}
className="rounded border border-slate-200 bg-white px-2.5 py-1 font-bold text-slate-700 disabled:opacity-40"
>
Anterior


Página {Math.min(prodPage + 1, prodTotalPages)} de {prodTotalPages}

<button
type="button"
disabled={prodPage + 1 >= prodTotalPages}
onClick={() => setProdPage((p) => p + 1)}
className="rounded border border-slate-200 bg-white px-2.5 py-1 font-bold text-slate-700 disabled:opacity-40"
>
Próxima



)}
{/* ABA 3: PARÂMETROS DO EMITENTE (TAG C21a) */}
{tab === 'EMITENTE' && (
Configuração Tributária do Emitente — Tag C21a (tpRegimeIBSCBS)
Empresa ativa: {empresa?.razao_social || empresa?.nome_fantasia || companyId}
<form onSubmit={(e) => void saveEmitente(e)} className="grid max-w-2xl gap-4 sm:grid-cols-2">
Código de Regime Tributário (CRT)
<select className={input} value={crtInput} onChange={(e) => setCrtInput(e.target.value)}>
Selecione o CRT
1 — Simples Nacional
2 — Simples Nacional (Excesso Sublimite)
3 — Regime Normal (Lucro Presumido / Real)
4 — Simples Nacional (MEI)

Regime de Apuração IBS/CBS (Tag C21a)
<select
className={input}
value={regimeEmitenteInput}
onChange={(e) => setRegimeEmitenteInput(e.target.value)}
>
Não definido
1 — Recolhimento pelo Regime Único (DAS)
2 — Apuração pelo Regime Regular IBS/CBS

<button
type="submit"
disabled={busy}
className={${button} bg-[#2D8DB8] text-white hover:bg-[#237599]}
>
 {busy ? 'Salvando...' : 'Salvar Parâmetros do Emitente'}



)}
 Isolamento multi-empresa ativo via RLS e erp_current_empresa_id().

{/* MODAL DE LANÇAMENTO / EDIÇÃO DE DOCUMENTO FISCAL IBS/CBS */}
{showDocModal && (
{editingDocId ? 'Editar Registro Fiscal IBS/CBS' : 'Novo Registro Fiscal IBS/CBS (NT 2026.005)'}
Persistência direta em erp_fiscal_documentos da empresa ativa
<button type="button" onClick={() => setShowDocModal(false)} className="text-white/80 hover:text-white">


<form onSubmit={(e) => void saveDocument(e)} className="space-y-3 p-4">

Pedido / Documento de Origem
<input
className={input}
value={pedidoOrigem}
onChange={(e) => setPedidoOrigem(e.target.value)}
placeholder="Ex: PV-00124 ou NF 4510"
/>

Regime IBS/CBS (Tag C21a)
<select className={input} value={docRegime} onChange={(e) => setDocRegime(e.target.value)}>
Não informado
1 — Regime Único SN (DAS)
2 — Regime Regular IBS/CBS


Base de Cálculo IBS/CBS — Grupo W03 (R$) *
<input
type="number"
min="0"
step="0.01"
required
className={input}
value={vBcIbsCbs}
onChange={(e) => setVBcIbsCbs(e.target.value)}
/>

Evento Tributação SN (Ex: 412140)
<input
className={input}
value={eventoSn}
onChange={(e) => setEventoSn(e.target.value)}
placeholder="412140"
/>

Valor Total IBS (R$) *
<input
type="number"
min="0"
step="0.01"
required
className={input}
value={vIbs}
onChange={(e) => setVIbs(e.target.value)}
/>

Valor Total CBS (R$) *
<input
type="number"
min="0"
step="0.01"
required
className={input}
value={vCbs}
onChange={(e) => setVCbs(e.target.value)}
/>

Datas de Venda Vinculadas
<input className={input} value={datasVenda} onChange={(e) => setDatasVenda(e.target.value)} />

Termo Legal / Referência Devolução
<input className={input} value={termoLegal} onChange={(e) => setTermoLegal(e.target.value)} />

<button
type="button"
onClick={() => setShowDocModal(false)}
className={${button} border border-slate-200 bg-white text-slate-600}
>
Cancelar

<button
type="submit"
disabled={busy}
className={${button} bg-[#2D8DB8] text-white hover:bg-[#237599]}
>
{busy ? 'Salvando...' : 'Gravar Registro Fiscal'}




)}

)
}
