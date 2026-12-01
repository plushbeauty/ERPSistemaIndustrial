/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO: 2026-12-01
 * @REVISAO: REV-SUPRIMENTOS-IQF-20261201-01
 * @ESCOPO: homologacao, scorecard IQF, certificados e SCAR por empresa.
 * @REGRA: indicadores sem fonte de dados suficiente permanecem N/D; nunca usar dados ficticios.
 */
import { useCallback, useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react'
import { AlertTriangle, BadgeCheck, CircleHelp, FileText, Filter, Plus, Printer, RefreshCw, Save, Search, ShieldAlert, Upload, X } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import { fetchAllPages } from '../lib/supabasePagination'

type Supplier = {
  id: string; empresa_id: string; codigo: string | null; razao_social: string; nome_fantasia: string | null
  documento: string | null; email: string | null; telefone: string | null; contato: string | null
  ativo: boolean; iso_9001_certificado: boolean; iso_certificado_validade: string | null
  iso_certificado_numero: string | null; categoria: string | null; status_homologacao: string
  iqf_minimo: number; bloqueia_compra: boolean
}
type Purchase = { id: string; fornecedor_id: string | null; status: string | null; data_prevista: string | null; recebido_em: string | null }
type Inspection = { id: string; ordem_compra_id: string | null; resultado: string; created_at: string }
type SupplierDocument = { id: string; fornecedor_id: string; tipo_documento: string; nome_arquivo: string; numero_documento: string | null; validade_ate: string | null; storage_path: string; obrigatorio: boolean; status: string }
type Config = { id?: string; empresa_id: string; categoria: string; peso_qualidade: number; peso_pontualidade: number; peso_documentacao: number; nota_minima: number; tolerancia_entrega_dias: number; documentos_obrigatorios: string[] }
type Scar = { id: string; numero: number; fornecedor_id: string; status: string; severidade: string; descricao: string; prazo_resposta: string | null; created_at: string }
type Metrics = { quality: number | null; delivery: number | null; docs: number | null; total: number | null; inspections: number; ordersDue: number; openScars: number }

const today = new Date().toISOString().slice(0, 10)
const defaultConfig: Omit<Config, 'empresa_id' | 'categoria'> = {
  peso_qualidade: 60, peso_pontualidade: 30, peso_documentacao: 10,
  nota_minima: 95, tolerancia_entrega_dias: 0, documentos_obrigatorios: ['ISO_9001']
}
const inputClass = 'iqf-control'
const formatPct = (n: number | null) => n === null ? 'N/D' : n.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%'
const formatDate = (v: string | null) => v ? new Date(v.length === 10 ? v + 'T12:00:00' : v).toLocaleDateString('pt-BR') : '—'
const normalize = (v: string | null | undefined) => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toUpperCase()
const isApproved = (v: string) => ['APROVADO','APROVADA','CONFORME','OK','LIBERADO'].includes(normalize(v))
const isRejected = (v: string) => ['REPROVADO','REPROVADA','NAO CONFORME','QUARENTENA','REJEITADO'].includes(normalize(v))
const statusLabel: Record<string,string> = { HOMOLOGADO:'Homologado', CONDICIONAL:'Condicional', BLOQUEADO:'Bloqueado', EM_ANALISE:'Em análise' }

function scoreColor(value: number | null) {
  if (value === null) return 'neutral'
  if (value >= 95) return 'good'
  if (value >= 85) return 'warn'
  return 'bad'
}
function scoreClass(value: number | null) { return 'iqf-score iqf-score--' + scoreColor(value) }

export default function FornecedoresIQF() {
  const [empresaId, setEmpresaId] = useState('')
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [orders, setOrders] = useState<Purchase[]>([])
  const [inspections, setInspections] = useState<Inspection[]>([])
  const [documents, setDocuments] = useState<SupplierDocument[]>([])
  const [configs, setConfigs] = useState<Config[]>([])
  const [scars, setScars] = useState<Scar[]>([])
  const [selectedId, setSelectedId] = useState('')
  const [query, setQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [periodStart, setPeriodStart] = useState(new Date(new Date().getFullYear(), new Date().getMonth() - 5, 1).toISOString().slice(0,10))
  const [periodEnd, setPeriodEnd] = useState(today)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [helpOpen, setHelpOpen] = useState(false)
  const [configOpen, setConfigOpen] = useState(false)
  const [scarOpen, setScarOpen] = useState(false)
  const [docOpen, setDocOpen] = useState(false)
  const [statusDraft, setStatusDraft] = useState('EM_ANALISE')
  const [blockDraft, setBlockDraft] = useState(false)
  const [configDraft, setConfigDraft] = useState<Config | null>(null)
  const [scarDescription, setScarDescription] = useState('')
  const [scarSeverity, setScarSeverity] = useState('MEDIA')
  const [scarDeadline, setScarDeadline] = useState('')
  const [docType, setDocType] = useState('ISO_9001')
  const [docNumber, setDocNumber] = useState('')
  const [docExpiry, setDocExpiry] = useState('')
  const [docFile, setDocFile] = useState<File | null>(null)

  const load = useCallback(async () => {
    setLoading(true); setError(''); setNotice('')
    try {
      const company = await supabase.rpc('erp_current_empresa_id')
      if (company.error || typeof company.data !== 'string' || !company.data) throw company.error ?? new Error('Empresa da sessão não identificada.')
      const companyId = company.data
      setEmpresaId(companyId)
      const [supplierRows, orderRows, inspectionRows, documentRows, configRows, scarRows] = await Promise.all([
        fetchAllPages<Supplier>((from:number,to:number)=>supabase.from('erp_fornecedores').select('*',{count:'exact'}).eq('empresa_id',companyId).order('razao_social').range(from,to)),
        fetchAllPages<Purchase>((from:number,to:number)=>supabase.from('erp_pedidos_compra').select('id,fornecedor_id,status,data_prevista,recebido_em',{count:'exact'}).eq('empresa_id',companyId).range(from,to)),
        fetchAllPages<Inspection>((from:number,to:number)=>supabase.from('qualidade_inspecoes').select('id,ordem_compra_id,resultado,created_at',{count:'exact'}).eq('empresa_id',companyId).gte('created_at',periodStart + 'T00:00:00').lte('created_at',periodEnd + 'T23:59:59').range(from,to)),
        fetchAllPages<SupplierDocument>((from:number,to:number)=>supabase.from('erp_fornecedor_documentos').select('*',{count:'exact'}).eq('empresa_id',companyId).range(from,to)),
        fetchAllPages<Config>((from:number,to:number)=>supabase.from('erp_fornecedor_iqf_config').select('*',{count:'exact'}).eq('empresa_id',companyId).range(from,to)),
        fetchAllPages<Scar>((from:number,to:number)=>supabase.from('erp_fornecedor_scars').select('id,numero,fornecedor_id,status,severidade,descricao,prazo_resposta,created_at',{count:'exact'}).eq('empresa_id',companyId).order('created_at',{ascending:false}).range(from,to))
      ])
      setSuppliers(supplierRows); setOrders(orderRows); setInspections(inspectionRows); setDocuments(documentRows); setConfigs(configRows); setScars(scarRows)
      setSelectedId(current => supplierRows.some(s=>s.id===current) ? current : supplierRows[0]?.id ?? '')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Falha ao carregar o IQF de fornecedores.')
    } finally { setLoading(false) }
  }, [periodStart, periodEnd])

  useEffect(() => { void load() }, [load])

  const configFor = useCallback((supplier: Supplier): Config => {
    const category = supplier.categoria?.trim() || 'GERAL'
    return configs.find(c=>c.categoria===category) ?? configs.find(c=>c.categoria==='GERAL') ?? {
      empresa_id: empresaId, categoria: category, ...defaultConfig
    }
  }, [configs, empresaId])

  const metricsBySupplier = useMemo(() => {
    const map = new Map<string, Metrics>()
    for (const supplier of suppliers) {
      const supplierOrders = orders.filter(o=>o.fornecedor_id===supplier.id && (
        (!!o.data_prevista && o.data_prevista>=periodStart && o.data_prevista<=periodEnd) ||
        (!!o.recebido_em && o.recebido_em.slice(0,10)>=periodStart && o.recebido_em.slice(0,10)<=periodEnd)
      ))
      const orderIds = new Set(supplierOrders.map(o=>o.id))
      const supplierInspections = inspections.filter(i=>i.ordem_compra_id && orderIds.has(i.ordem_compra_id))
      const knownInspections = supplierInspections.filter(i=>isApproved(i.resultado)||isRejected(i.resultado))
      const quality = knownInspections.length ? knownInspections.filter(i=>isApproved(i.resultado)).length / knownInspections.length * 100 : null
      const tolerance = configFor(supplier).tolerancia_entrega_dias
      const eligibleOrders = supplierOrders.filter(o=>o.data_prevista && (o.recebido_em || o.data_prevista < today))
      const onTimeOrders = eligibleOrders.filter(o=>{
        if (!o.recebido_em || !o.data_prevista) return false
        const actual = o.recebido_em.slice(0,10)
        const due = new Date(o.data_prevista + 'T12:00:00')
        due.setDate(due.getDate()+tolerance)
        return actual <= due.toISOString().slice(0,10)
      })
      const delivery = eligibleOrders.length ? onTimeOrders.length / eligibleOrders.length * 100 : null
      const cfg = configFor(supplier)
      const supplierDocs = documents.filter(d=>d.fornecedor_id===supplier.id && d.status!=='CANCELADO')
      const requiredDocs = cfg.documentos_obrigatorios ?? []
      const validDocs = requiredDocs.filter(type=>{
        if (type==='ISO_9001') return supplier.iso_9001_certificado && (!supplier.iso_certificado_validade || supplier.iso_certificado_validade>=today)
        return supplierDocs.some(d=>d.tipo_documento===type && d.status==='VIGENTE' && (!d.validade_ate || d.validade_ate>=today))
      })
      const docs = requiredDocs.length ? validDocs.length / requiredDocs.length * 100 : 100
      const total = quality===null || delivery===null ? null : (
        quality*cfg.peso_qualidade + delivery*cfg.peso_pontualidade + docs*cfg.peso_documentacao
      ) / 100
      map.set(supplier.id,{quality,delivery,docs,total,inspections:knownInspections.length,ordersDue:eligibleOrders.length,openScars:scars.filter(s=>s.fornecedor_id===supplier.id && s.status!=='ENCERRADA' && s.status!=='CANCELADA').length})
    }
    return map
  }, [suppliers,orders,inspections,documents,scars,configFor,periodStart,periodEnd])

  const filtered = useMemo(()=>suppliers.filter(s=>{
    const text = [s.razao_social,s.nome_fantasia,s.documento,s.codigo].join(' ').toLowerCase()
    return (!query || text.includes(query.toLowerCase())) && (!categoryFilter || (s.categoria||'GERAL')===categoryFilter) && (!statusFilter || s.status_homologacao===statusFilter)
  }),[suppliers,query,categoryFilter,statusFilter])
  const selected = suppliers.find(s=>s.id===selectedId) ?? null
  const selectedMetrics = selected ? metricsBySupplier.get(selected.id) ?? null : null
  const selectedConfig = selected ? configFor(selected) : null
  const selectedDocs = selected ? documents.filter(d=>d.fornecedor_id===selected.id) : []
  const selectedScars = selected ? scars.filter(s=>s.fornecedor_id===selected.id) : []
  const iqfValues = suppliers.map(s=>metricsBySupplier.get(s.id)?.total).filter((v):v is number=>v!==null&&v!==undefined)
  const avgIqf = iqfValues.length ? iqfValues.reduce((a,b)=>a+b,0)/iqfValues.length : null
  const expiredDocs = documents.filter(d=>d.validade_ate && d.validade_ate<today && d.status!=='CANCELADO').length + suppliers.filter(s=>s.iso_9001_certificado && s.iso_certificado_validade && s.iso_certificado_validade<today).length
  const quarantineOrders = new Set(inspections.filter(i=>normalize(i.resultado).includes('QUARENTENA')||isRejected(i.resultado)).map(i=>i.ordem_compra_id).filter(Boolean))
  const periodOrders = orders.filter(o=>(!!o.data_prevista&&o.data_prevista>=periodStart&&o.data_prevista<=periodEnd)||(!!o.recebido_em&&o.recebido_em.slice(0,10)>=periodStart&&o.recebido_em.slice(0,10)<=periodEnd))
  const quarantineCount = periodOrders.filter(o=>o.id&&quarantineOrders.has(o.id)).length
  const categories = Array.from(new Set(suppliers.map(s=>s.categoria).filter((v):v is string=>!!v))).sort()

  useEffect(()=>{ if(selected){setStatusDraft(selected.status_homologacao||'EM_ANALISE');setBlockDraft(selected.bloqueia_compra)} },[selectedId,selected?.status_homologacao,selected?.bloqueia_compra])

  async function saveHomologation(event:FormEvent) {
    event.preventDefault(); if(!selected) return
    setSaving(true); setError(''); setNotice('')
    try {
      const blocked = statusDraft==='BLOQUEADO' || blockDraft
      const {error:e}=await supabase.from('erp_fornecedores').update({status_homologacao:statusDraft,bloqueia_compra:blocked,homologacao_atualizada_em:new Date().toISOString(),updated_at:new Date().toISOString()}).eq('id',selected.id).eq('empresa_id',empresaId)
      if(e) throw e
      setNotice('Homologação atualizada. O banco aplicará a trava em novas compras quando o fornecedor estiver bloqueado.')
      await load()
    } catch(e) { setError(e instanceof Error?e.message:'Falha ao atualizar homologação.') } finally { setSaving(false) }
  }

  async function saveConfig(event:FormEvent) {
    event.preventDefault(); if(!configDraft) return
    const sum=Number(configDraft.peso_qualidade)+Number(configDraft.peso_pontualidade)+Number(configDraft.peso_documentacao)
    if(Math.abs(sum-100)>0.01) { setError('A soma dos pesos precisa ser exatamente 100%.'); return }
    setSaving(true); setError('')
    try {
      const {data:userData}=await supabase.auth.getUser()
      const user = userData.user ? await supabase.from('erp_usuarios').select('id').eq('auth_user_id',userData.user.id).eq('empresa_id',empresaId).maybeSingle() : {data:null}
      const payload={empresa_id:empresaId,categoria:configDraft.categoria.trim()||'GERAL',peso_qualidade:configDraft.peso_qualidade,peso_pontualidade:configDraft.peso_pontualidade,peso_documentacao:configDraft.peso_documentacao,nota_minima:configDraft.nota_minima,tolerancia_entrega_dias:configDraft.tolerancia_entrega_dias,documentos_obrigatorios:configDraft.documentos_obrigatorios,atualizado_por:user.data?.id??null,updated_at:new Date().toISOString()}
      const {error:e}=await supabase.from('erp_fornecedor_iqf_config').upsert(payload,{onConflict:'empresa_id,categoria'})
      if(e) throw e
      setConfigOpen(false); setNotice('Critérios IQF salvos para a categoria.'); await load()
    } catch(e) { setError(e instanceof Error?e.message:'Falha ao salvar os critérios IQF.') } finally { setSaving(false) }
  }

  async function uploadDocument(event:FormEvent) {
    event.preventDefault(); if(!selected||!docFile) return
    setSaving(true); setError('')
    const safe=docFile.name.normalize('NFKD').replace(/[^a-zA-Z0-9._-]/g,'_')
    const path=empresaId+'/'+selected.id+'/docs/'+Date.now()+'-'+safe
    try {
      const upload=await supabase.storage.from('erp-fornecedor-certificados').upload(path,docFile,{upsert:false,contentType:docFile.type||'application/octet-stream'})
      if(upload.error) throw upload.error
      const {data:userData}=await supabase.auth.getUser()
      const user = userData.user ? await supabase.from('erp_usuarios').select('id').eq('auth_user_id',userData.user.id).eq('empresa_id',empresaId).maybeSingle() : {data:null}
      const {error:e}=await supabase.from('erp_fornecedor_documentos').insert({empresa_id:empresaId,fornecedor_id:selected.id,tipo_documento:docType,nome_arquivo:docFile.name,numero_documento:docNumber.trim()||null,validade_ate:docExpiry||null,storage_path:path,obrigatorio:true,created_by:user.data?.id??null})
      if(e) { await supabase.storage.from('erp-fornecedor-certificados').remove([path]); throw e }
      setDocOpen(false); setDocFile(null); setDocNumber(''); setDocExpiry(''); setNotice('Documento anexado ao fornecedor.'); await load()
    } catch(e) { setError(e instanceof Error?e.message:'Falha ao anexar documento.') } finally { setSaving(false) }
  }

  async function createScar(event:FormEvent) {
    event.preventDefault(); if(!selected||!scarDescription.trim()) return
    setSaving(true); setError('')
    try {
      const {data:userData}=await supabase.auth.getUser()
      const user = userData.user ? await supabase.from('erp_usuarios').select('id').eq('auth_user_id',userData.user.id).eq('empresa_id',empresaId).maybeSingle() : {data:null}
      const {error:e}=await supabase.from('erp_fornecedor_scars').insert({empresa_id:empresaId,fornecedor_id:selected.id,severidade:scarSeverity,descricao:scarDescription.trim(),prazo_resposta:scarDeadline||null,created_by:user.data?.id??null})
      if(e) throw e
      setScarOpen(false); setScarDescription(''); setScarDeadline(''); setNotice('SCAR criada e vinculada ao fornecedor.'); await load()
    } catch(e) { setError(e instanceof Error?e.message:'Falha ao emitir SCAR.') } finally { setSaving(false) }
  }

  const printReport=()=>window.print()
  const openConfig=()=>{if(!selected)return;setConfigDraft({...configFor(selected)});setConfigOpen(true)}
  const handleFile=(e:ChangeEvent<HTMLInputElement>)=>setDocFile(e.target.files?.[0]??null)

  return <main className="iqf-page">
    <header className="iqf-header">
      <div><div className="iqf-eyebrow">SUPRIMENTOS • QUALIDADE • ISO 9001 8.4</div><h1>Gestão de Fornecedores & IQF</h1><p>Homologação, recebimento, certificados, desempenho e ações corretivas.</p></div>
      <div className="iqf-actions"><button className="iqf-btn iqf-btn--light" type="button" onClick={()=>setHelpOpen(true)}><CircleHelp size={14}/> Ajuda</button><button className="iqf-btn iqf-btn--light" type="button" onClick={printReport}><Printer size={14}/> Relatório IQF</button><button className="iqf-btn iqf-btn--primary" type="button" onClick={()=>{window.location.href='/pageprincipal/cadastros/fornecedores'}}><Plus size={14}/> Novo fornecedor</button></div>
    </header>
    <section className="iqf-filter">
      <label>Fornecedor / CNPJ<input className={inputClass} value={query} onChange={e=>setQuery(e.target.value)} placeholder="Pesquisar fornecedor"/></label>
      <label>Categoria<select className={inputClass} value={categoryFilter} onChange={e=>setCategoryFilter(e.target.value)}><option value="">Todas</option>{categories.map(c=><option key={c} value={c}>{c}</option>)}</select></label>
      <label>Status SGQ<select className={inputClass} value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}><option value="">Todos</option>{Object.entries(statusLabel).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
      <label>De<input className={inputClass} type="date" value={periodStart} onChange={e=>setPeriodStart(e.target.value)}/></label>
      <label>Até<input className={inputClass} type="date" value={periodEnd} onChange={e=>setPeriodEnd(e.target.value)}/></label>
      <button className="iqf-btn iqf-btn--light" type="button" onClick={()=>void load()} disabled={loading}><RefreshCw size={13}/> Atualizar</button>
    </section>
    <section className="iqf-kpis">
      <article><span>FORNECEDORES HOMOLOGADOS</span><strong>{suppliers.filter(s=>s.status_homologacao==='HOMOLOGADO'&&!s.bloqueia_compra).length}</strong><small>Cadastro da empresa atual</small></article>
      <article><span>IQF MÉDIO GLOBAL</span><strong>{formatPct(avgIqf)}</strong><small>{iqfValues.length} fornecedor(es) com dados suficientes</small></article>
      <article><span>LOTES EM QUARENTENA / REPROVADOS</span><strong>{quarantineCount}</strong><small>Inspeções vinculadas a pedidos</small></article>
      <article><span>CERTIFICADOS VENCIDOS</span><strong>{expiredDocs}</strong><small>Documentos com validade expirada</small></article>
    </section>
    {error&&<div className="iqf-alert iqf-alert--error" role="alert"><AlertTriangle size={15}/>{error}</div>}
    {notice&&<div className="iqf-alert iqf-alert--success" role="status"><BadgeCheck size={15}/>{notice}</div>}
    {loading?<div className="iqf-empty">Carregando dados reais de fornecedores, compras e inspeções…</div>:<section className="iqf-workspace">
      <article className="iqf-panel iqf-ranking">
        <div className="iqf-panel-head"><div><h2>Ranking & desempenho</h2><p>IQF ponderado por qualidade, pontualidade e documentação.</p></div><span>{filtered.length} fornecedor(es)</span></div>
        <div className="iqf-table-wrap"><table><thead><tr><th>Fornecedor</th><th>Categoria</th><th>Inspeções</th><th>Qualidade</th><th>Prazo</th><th>IQF</th><th>Status</th></tr></thead><tbody>
          {filtered.map(s=>{const m=metricsBySupplier.get(s.id);return <tr key={s.id} className={selectedId===s.id?'is-selected':''} onClick={()=>setSelectedId(s.id)}><td><strong>{s.razao_social}</strong><small>{s.documento||s.codigo||'Sem CNPJ/código'}</small></td><td>{s.categoria||'GERAL'}</td><td>{m?.inspections??0}</td><td>{formatPct(m?.quality??null)}</td><td>{formatPct(m?.delivery??null)}</td><td><span className={scoreClass(m?.total??null)}>{formatPct(m?.total??null)}</span></td><td><span className={'iqf-status iqf-status--'+(s.status_homologacao||'EM_ANALISE').toLowerCase()}>{statusLabel[s.status_homologacao]||'Em análise'}</span></td></tr>})}
          {!filtered.length&&<tr><td colSpan={7} className="iqf-empty-cell">Nenhum fornecedor encontrado para os filtros selecionados.</td></tr>}
        </tbody></table></div>
      </article>
      <aside className="iqf-panel iqf-details">
        {!selected?<div className="iqf-empty">Selecione um fornecedor para consultar homologação, documentos e SCAR.</div>:<>
          <div className="iqf-panel-head"><div><h2>Ficha de homologação</h2><p>{selected.razao_social}</p></div><span className={scoreClass(selectedMetrics?.total??null)}>{formatPct(selectedMetrics?.total??null)}</span></div>
          <div className="iqf-profile"><div><small>CNPJ</small><strong>{selected.documento||'—'}</strong></div><div><small>Categoria</small><strong>{selected.categoria||'GERAL'}</strong></div><div><small>Certificação ISO 9001</small><strong>{selected.iso_9001_certificado?'Declarada':'Não informada'}</strong></div><div><small>Validade ISO</small><strong>{formatDate(selected.iso_certificado_validade)}</strong></div></div>
          <div className="iqf-weights"><h3>Composição do IQF</h3><div><span>Qualidade de recebimento</span><strong>{selectedConfig?.peso_qualidade??60}%</strong><em>{formatPct(selectedMetrics?.quality??null)}</em></div><div><span>Pontualidade de entrega</span><strong>{selectedConfig?.peso_pontualidade??30}%</strong><em>{formatPct(selectedMetrics?.delivery??null)}</em></div><div><span>Documentação obrigatória</span><strong>{selectedConfig?.peso_documentacao??10}%</strong><em>{formatPct(selectedMetrics?.docs??null)}</em></div><small>Inspeções: {selectedMetrics?.inspections??0} • Entregas avaliadas: {selectedMetrics?.ordersDue??0} • Meta: {selectedConfig?.nota_minima??selected.iqf_minimo??95}%</small></div>
          <form className="iqf-homologation" onSubmit={saveHomologation}><h3>Status SGQ e bloqueio de compras</h3><div className="iqf-form-row"><label>Status<select className={inputClass} value={statusDraft} onChange={e=>setStatusDraft(e.target.value)}>{Object.entries(statusLabel).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label><label className="iqf-check"><input type="checkbox" checked={blockDraft} onChange={e=>setBlockDraft(e.target.checked)}/> Bloquear novas compras</label></div><div className="iqf-form-actions"><button className="iqf-btn iqf-btn--light" type="button" onClick={openConfig}><Filter size={13}/> Critérios IQF</button><button className="iqf-btn iqf-btn--primary" type="submit" disabled={saving}><Save size={13}/> Salvar homologação</button></div></form>
          <div className="iqf-detail-actions"><button className="iqf-btn iqf-btn--light" type="button" onClick={()=>setDocOpen(true)}><Upload size={13}/> Anexar certificado</button><button className="iqf-btn iqf-btn--light" type="button" onClick={()=>setScarOpen(true)}><ShieldAlert size={13}/> Emitir SCAR</button></div>
          <div className="iqf-subsection"><h3>Documentos e certificados</h3>{selectedDocs.length?selectedDocs.map(d=><div className="iqf-doc-row" key={d.id}><FileText size={14}/><span>{d.tipo_documento} • {d.nome_arquivo}</span><small>{d.validade_ate?formatDate(d.validade_ate):'Sem validade'}</small></div>):<small>Nenhum documento adicional registrado.</small>}</div>
          <div className="iqf-subsection"><h3>SCAR em andamento</h3>{selectedScars.length?selectedScars.map(s=><div className="iqf-scar-row" key={s.id}><strong>SCAR-{s.numero}</strong><span>{s.status.replaceAll('_',' ')}</span><small>Prazo: {formatDate(s.prazo_resposta)}</small></div>):<small>Nenhuma SCAR registrada para este fornecedor.</small>}</div>
        </>}
      </aside>
    </section>}
    {configOpen&&configDraft&&<div className="iqf-modal-backdrop" role="presentation"><form className="iqf-modal" onSubmit={saveConfig}><div className="iqf-modal-head"><div><h2>Configurar critérios IQF</h2><p>Pesos por categoria; a soma deve ser 100%.</p></div><button type="button" onClick={()=>setConfigOpen(false)} aria-label="Fechar"><X size={17}/></button></div><label>Categoria<input className={inputClass} value={configDraft.categoria} onChange={e=>setConfigDraft({...configDraft,categoria:e.target.value})}/></label><div className="iqf-config-grid">{(['peso_qualidade','peso_pontualidade','peso_documentacao'] as const).map((key)=> <label key={key}>{key==='peso_qualidade'?'Peso qualidade':key==='peso_pontualidade'?'Peso pontualidade':'Peso documentação'}<input className={inputClass} type="number" min="0" max="100" step="0.1" value={configDraft[key]} onChange={e=>setConfigDraft({...configDraft,[key]:Number(e.target.value)})}/></label>)}<label>Nota mínima<input className={inputClass} type="number" min="0" max="100" step="0.1" value={configDraft.nota_minima} onChange={e=>setConfigDraft({...configDraft,nota_minima:Number(e.target.value)})}/></label><label>Tolerância de entrega (dias)<input className={inputClass} type="number" min="0" max="90" value={configDraft.tolerancia_entrega_dias} onChange={e=>setConfigDraft({...configDraft,tolerancia_entrega_dias:Number(e.target.value)})}/></label></div><label>Documentos obrigatórios (separados por vírgula)<input className={inputClass} value={configDraft.documentos_obrigatorios.join(', ')} onChange={e=>setConfigDraft({...configDraft,documentos_obrigatorios:e.target.value.split(',').map(v=>v.trim()).filter(Boolean)})}/></label><div className="iqf-modal-actions"><button className="iqf-btn iqf-btn--light" type="button" onClick={()=>setConfigOpen(false)}>Cancelar</button><button className="iqf-btn iqf-btn--primary" type="submit" disabled={saving}>Salvar critérios</button></div></form></div>}
    {docOpen&&selected&&<div className="iqf-modal-backdrop" role="presentation"><form className="iqf-modal" onSubmit={uploadDocument}><div className="iqf-modal-head"><div><h2>Anexar documento do fornecedor</h2><p>O arquivo será salvo no bucket privado de certificados.</p></div><button type="button" onClick={()=>setDocOpen(false)} aria-label="Fechar"><X size={17}/></button></div><label>Tipo de documento<select className={inputClass} value={docType} onChange={e=>setDocType(e.target.value)}><option value="ISO_9001">ISO 9001</option><option value="LICENCA_AMBIENTAL">Licença ambiental</option><option value="ALVARA">Alvará</option><option value="CERTIFICADO_ANALISE">Certificado de análise</option><option value="CALIBRACAO">Certificado de calibração</option><option value="OUTRO">Outro</option></select></label><label>Número<input className={inputClass} value={docNumber} onChange={e=>setDocNumber(e.target.value)}/></label><label>Validade<input className={inputClass} type="date" value={docExpiry} onChange={e=>setDocExpiry(e.target.value)}/></label><label>Arquivo<input className={inputClass} type="file" accept=".pdf,image/*" onChange={handleFile} required/></label><div className="iqf-modal-actions"><button className="iqf-btn iqf-btn--light" type="button" onClick={()=>setDocOpen(false)}>Cancelar</button><button className="iqf-btn iqf-btn--primary" type="submit" disabled={saving||!docFile}>Enviar documento</button></div></form></div>}
    {scarOpen&&selected&&<div className="iqf-modal-backdrop" role="presentation"><form className="iqf-modal" onSubmit={createScar}><div className="iqf-modal-head"><div><h2>Solicitação de ação corretiva (SCAR)</h2><p>Fornecedor: {selected.razao_social}</p></div><button type="button" onClick={()=>setScarOpen(false)} aria-label="Fechar"><X size={17}/></button></div><label>Severidade<select className={inputClass} value={scarSeverity} onChange={e=>setScarSeverity(e.target.value)}><option value="BAIXA">Baixa</option><option value="MEDIA">Média</option><option value="ALTA">Alta</option><option value="CRITICA">Crítica</option></select></label><label>Descrição da não conformidade<textarea className={inputClass} value={scarDescription} onChange={e=>setScarDescription(e.target.value)} required rows={4}/></label><label>Prazo para resposta<input className={inputClass} type="date" value={scarDeadline} onChange={e=>setScarDeadline(e.target.value)}/></label><div className="iqf-modal-actions"><button className="iqf-btn iqf-btn--light" type="button" onClick={()=>setScarOpen(false)}>Cancelar</button><button className="iqf-btn iqf-btn--primary" type="submit" disabled={saving}>Emitir SCAR</button></div></form></div>}
    {helpOpen&&<div className="iqf-modal-backdrop" role="presentation"><section className="iqf-modal iqf-help"><div className="iqf-modal-head"><div><h2>Ajuda • Gestão de fornecedores e IQF</h2><p>Critérios operacionais e evidências ISO 9001:2015 — item 8.4.</p></div><button type="button" onClick={()=>setHelpOpen(false)} aria-label="Fechar"><X size={17}/></button></div><h3>1. Cálculo automático do IQF</h3><p>O índice cruza inspeções de recebimento vinculadas ao pedido, datas previstas e efetivas de recebimento e documentos obrigatórios vigentes. Os pesos são configuráveis por categoria. Se não houver histórico suficiente, o indicador aparece como N/D.</p><h3>2. Trava de compra e recebimento</h3><p>Fornecedor com status Bloqueado ou flag de bloqueio não pode receber novo pedido de compra. A regra é validada no banco, além do aviso visual. Fornecedor Condicional permanece sujeito à decisão registrada pela Qualidade e Compras.</p><h3>3. SCAR e rastreabilidade</h3><p>A SCAR registra severidade, descrição, prazo de resposta e situação. O plano de contenção, causa raiz, ação corretiva e verificação de eficácia podem ser acompanhados até o encerramento.</p><h3>4. Prestadores críticos</h3><p>Use a categoria para diferenciar matéria-prima, laboratório de calibração, serviços críticos e empresas de destinação ambiental. Configure os documentos obrigatórios aplicáveis a cada categoria.</p><div className="iqf-modal-actions"><button className="iqf-btn iqf-btn--primary" type="button" onClick={()=>setHelpOpen(false)}>Fechar ajuda</button></div></div></div>}
    <style>{styles}</style>
  </main>
}

const styles = `
.iqf-page{min-height:100%;padding:16px;background:#F4F8FA;color:#173447;font-family:Inter,system-ui,sans-serif;font-size:12px}
.iqf-header{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;margin-bottom:14px}
.iqf-eyebrow{font-size:10px;font-weight:800;letter-spacing:.08em;color:#0E7C86}
.iqf-header h1{margin:3px 0;font-size:20px;font-weight:750;color:#0D1F2D}
.iqf-header p{margin:0;color:#647987;font-size:11px}
.iqf-actions,.iqf-form-actions,.iqf-detail-actions,.iqf-modal-actions{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.iqf-btn{height:36px;display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:0 12px;border-radius:7px;border:1px solid #D8E4EA;background:#fff;color:#173447;font-size:11px;font-weight:650;cursor:pointer}
.iqf-btn:disabled{opacity:.55;cursor:not-allowed}
.iqf-btn--primary{background:#0E7C86;border-color:#0E7C86;color:#fff}
.iqf-btn--light{background:#fff}
.iqf-control{width:100%;height:36px;min-width:0;border:1px solid #CBD9E0;border-radius:7px;padding:0 9px;background:#fff;color:#173447;font:inherit;font-size:11px;box-sizing:border-box}
.iqf-control:focus{outline:2px solid #48B7C7;outline-offset:1px;border-color:#0E7C86}
.iqf-filter{display:grid;grid-template-columns:2fr 1fr 1fr 1fr 1fr auto;gap:10px;align-items:end;padding:12px;background:#fff;border:1px solid #D8E4EA;border-radius:10px;margin-bottom:12px}
.iqf-filter label,.iqf-modal label,.iqf-config-grid label{display:grid;gap:5px;font-size:10px;font-weight:700;color:#647987}
.iqf-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-bottom:12px}
.iqf-kpis article{min-height:90px;background:#fff;border:1px solid #D8E4EA;border-radius:10px;padding:13px 15px;display:flex;flex-direction:column;gap:5px}
.iqf-kpis span{font-size:9px;font-weight:800;letter-spacing:.04em;color:#647987}
.iqf-kpis strong{font-size:23px;line-height:1.1;color:#0D1F2D;font-variant-numeric:tabular-nums}
.iqf-kpis small,.iqf-panel-head p,.iqf-weights small{font-size:10px;color:#647987}
.iqf-workspace{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(420px,.8fr);gap:12px;align-items:start}
.iqf-panel{background:#fff;border:1px solid #D8E4EA;border-radius:10px;min-width:0;overflow:hidden}
.iqf-panel-head{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:13px 15px;border-bottom:1px solid #E7EEF2}
.iqf-panel-head h2{margin:0;font-size:13px;color:#0D1F2D}
.iqf-panel-head p{margin:3px 0 0}
.iqf-panel-head>span{font-size:10px;color:#647987}
.iqf-table-wrap{overflow:auto}
.iqf-table-wrap table{width:100%;border-collapse:collapse;min-width:760px;font-size:10px}
.iqf-table-wrap th{padding:10px 9px;background:#0D1F2D;color:#fff;text-align:left;font-size:9px;white-space:nowrap}
.iqf-table-wrap td{padding:10px 9px;border-bottom:1px solid #E7EEF2;white-space:nowrap}
.iqf-table-wrap tbody tr{cursor:pointer}
.iqf-table-wrap tbody tr:hover{background:#F3F8FA}
.iqf-table-wrap tbody tr.is-selected{background:#E8F4F5}
.iqf-table-wrap td strong{display:block;color:#173447;font-size:10px}
.iqf-table-wrap td small{display:block;color:#718491;font-size:9px;margin-top:3px}
.iqf-score{display:inline-flex;padding:4px 7px;border-radius:99px;font-weight:800;font-size:10px}
.iqf-score--good{background:#E8F5EF;color:#247A59}.iqf-score--warn{background:#FFF3DF;color:#9A6500}.iqf-score--bad{background:#FCEBEC;color:#B42318}.iqf-score--neutral{background:#EEF2F4;color:#647987}
.iqf-status{display:inline-flex;padding:4px 7px;border-radius:99px;font-size:9px;font-weight:750;background:#EEF2F4;color:#647987}
.iqf-status--homologado{background:#E8F5EF;color:#247A59}.iqf-status--condicional{background:#FFF3DF;color:#9A6500}.iqf-status--bloqueado{background:#FCEBEC;color:#B42318}
.iqf-details{padding-bottom:12px}
.iqf-profile{display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:12px 15px;border-bottom:1px solid #E7EEF2}
.iqf-profile div{display:grid;gap:3px}.iqf-profile small{font-size:9px;color:#718491}.iqf-profile strong{font-size:10px;color:#173447}
.iqf-weights{padding:12px 15px;border-bottom:1px solid #E7EEF2}
.iqf-weights h3,.iqf-homologation h3,.iqf-subsection h3{margin:0 0 9px;font-size:11px;color:#0E7C86}
.iqf-weights>div{display:grid;grid-template-columns:1fr 42px 60px;gap:8px;padding:6px 0;border-bottom:1px solid #F0F4F6;font-size:10px}
.iqf-weights strong{text-align:right}.iqf-weights em{text-align:right;font-style:normal;font-weight:750}
.iqf-weights small{display:block;margin-top:8px}
.iqf-homologation{padding:12px 15px;border-bottom:1px solid #E7EEF2}
.iqf-form-row{display:flex;gap:12px;align-items:end;flex-wrap:wrap}
.iqf-form-row label{display:grid;gap:5px;min-width:170px;font-size:10px;color:#647987;font-weight:700}
.iqf-check{display:flex!important;align-items:center;gap:7px;padding-bottom:9px}.iqf-check input{accent-color:#0E7C86}
.iqf-form-actions{margin-top:10px}
.iqf-detail-actions{padding:10px 15px}
.iqf-subsection{padding:10px 15px;border-top:1px solid #E7EEF2}
.iqf-doc-row,.iqf-scar-row{display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid #F0F4F6;font-size:10px}
.iqf-doc-row span,.iqf-scar-row span{flex:1}.iqf-doc-row small,.iqf-scar-row small{color:#718491;font-size:9px}
.iqf-scar-row strong{color:#0E7C86}
.iqf-empty,.iqf-empty-cell{padding:24px;text-align:center;color:#718491;font-size:11px}
.iqf-alert{display:flex;align-items:center;gap:8px;padding:10px 12px;border-radius:8px;margin-bottom:10px;font-size:11px}
.iqf-alert--error{background:#FCEBEC;color:#B42318}.iqf-alert--success{background:#E8F5EF;color:#247A59}
.iqf-modal-backdrop{position:fixed;inset:0;z-index:1000;background:rgba(7,25,36,.55);display:grid;place-items:center;padding:18px}
.iqf-modal{width:min(560px,100%);max-height:90vh;overflow:auto;background:#fff;border-radius:12px;padding:18px;display:grid;gap:12px;box-shadow:0 18px 60px rgba(7,25,36,.22)}
.iqf-modal-head{display:flex;justify-content:space-between;gap:12px;align-items:flex-start}
.iqf-modal-head h2{margin:0;color:#0D1F2D;font-size:16px}.iqf-modal-head p{margin:4px 0 0;color:#647987;font-size:10px}
.iqf-modal-head>button{border:0;background:transparent;color:#647987;cursor:pointer}
.iqf-modal h3{margin:4px 0 -7px;color:#0E7C86;font-size:11px}.iqf-modal p{margin:0;color:#415A69;font-size:11px;line-height:1.55}
.iqf-config-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.iqf-modal-actions{justify-content:flex-end;margin-top:5px}
@media(max-width:1100px){.iqf-filter{grid-template-columns:repeat(3,minmax(0,1fr))}.iqf-workspace{grid-template-columns:1fr}}
@media(max-width:700px){.iqf-page{padding:10px}.iqf-filter,.iqf-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.iqf-actions{width:100%}.iqf-btn{flex:1}.iqf-config-grid{grid-template-columns:1fr}}
@media print{.iqf-page{background:#fff;padding:0}.iqf-actions,.iqf-filter,.iqf-homologation,.iqf-detail-actions,.iqf-modal-backdrop{display:none!important}.iqf-workspace{grid-template-columns:1fr}.iqf-panel{break-inside:avoid}}
`
