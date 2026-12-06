/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-06
 * @REVISAO: REV-FISCAL-IBS-CBS-RBAC-20261206-01
 * @FINALIDADE: Apuração e auditoria IBS/CBS por empresa ativa.
 * @STATUS_APROVACAO: IMPLEMENTAÇÃO EM VALIDAÇÃO; NÃO HOMOLOGADA. Leitura finance.read; gravações condicionadas a finance.create/update, products.update e companies.update, além de RLS.
 * @REGISTRO_MUDANCAS: Integrada em /pageprincipal/fiscal/ibs-cbs e /fiscal/ibs-cbs; menu Fiscal atualizado; policy RESTRICTIVE exige companies.update para alterar cadastro da empresa.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Download, FileCheck2, Plus, RefreshCw, Save, Settings2, ShieldCheck, X } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import { fetchAllPages } from '../lib/supabasePagination'
import FiscalSidebar from '../components/fiscal/FiscalSidebar'

type Tab = 'documentos' | 'produtos' | 'emitente'
type Doc = { id:string; empresa_id:string; pedido_origem:string|null; tp_regime_ibs_cbs:string|null; v_bc_ibs_cbs:number|null; v_ibs:number|null; v_cbs:number|null; evento_tributacao_sn:string|null; criado_em:string }
type Product = { id:string; codigo:string; nome:string; c_ativ_sn:string|null; cst_ibs_cbs:string|null; c_class_trib:string|null }
type Company = { id:string; razao_social:string; crt:string|null; tp_regime_ibs_cbs:string|null }
type Draft = { id:string|null; pedido_origem:string; tp_regime_ibs_cbs:string; v_bc_ibs_cbs:string; v_ibs:string; v_cbs:string; evento_tributacao_sn:string }
const blank=():Draft=>({id:null,pedido_origem:'',tp_regime_ibs_cbs:'',v_bc_ibs_cbs:'',v_ibs:'',v_cbs:'',evento_tributacao_sn:''})
const money=(v:number)=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(Number(v)||0)
const num=(v:string)=>{if(!v.trim())return null;const n=Number(v.replace(',','.'));return Number.isFinite(n)&&n>=0?n:null}
const input='h-9 w-full rounded-lg border border-[#c6d8e1] bg-white px-2.5 text-xs text-[#123B50] outline-none focus:border-[#2D8DB8] focus:ring-2 focus:ring-[#2D8DB8]/15'
const label='mb-1 block text-[10px] font-bold uppercase tracking-wide text-[#496779]'
const primary='inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[#2D8DB8] bg-[#2D8DB8] px-3 text-xs font-bold text-white disabled:opacity-50'
const secondary='inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[#c6d8e1] bg-white px-3 text-xs font-bold text-[#123B50] disabled:opacity-50'
const panel='rounded-xl border border-[#d5e3e9] bg-white p-3 shadow-sm'

export default function FiscalIbsCbsScreen(){
 const [tab,setTab]=useState<Tab>('documentos'),[companyId,setCompanyId]=useState(''),[company,setCompany]=useState<Company|null>(null)
 const [docs,setDocs]=useState<Doc[]>([]),[products,setProducts]=useState<Product[]>([]),[drafts,setDrafts]=useState<Record<string,Partial<Product>>>({})
 const [crt,setCrt]=useState(''),[regime,setRegime]=useState(''),[start,setStart]=useState(''),[end,setEnd]=useState(''),[pedido,setPedido]=useState(''),[regimeFilter,setRegimeFilter]=useState('')
 const [search,setSearch]=useState(''),[docPage,setDocPage]=useState(1),[productPage,setProductPage]=useState(1)
 const [form,setForm]=useState<Draft>(blank()),[modal,setModal]=useState(false),[busy,setBusy]=useState(false),[savingProducts,setSavingProducts]=useState(false)
 const [canCreateDoc,setCanCreateDoc]=useState(false),[canUpdateDoc,setCanUpdateDoc]=useState(false),[canUpdateProducts,setCanUpdateProducts]=useState(false),[canUpdateCompany,setCanUpdateCompany]=useState(false)
 const [error,setError]=useState(''),[message,setMessage]=useState('')
 const load=useCallback(async()=>{
  setBusy(true);setError('');setMessage('')
  try{
   const {data:cid,error:ce}=await supabase.rpc('erp_current_empresa_id')
   if(ce)throw ce
   if(!cid)throw new Error('Empresa ativa não identificada pela sessão.')
   const id=String(cid)
   const [financeCreate,financeUpdate,productsUpdate,companiesUpdate]=await Promise.all([
    supabase.rpc('erp_has_permission',{p_code:'finance.create'}),
    supabase.rpc('erp_has_permission',{p_code:'finance.update'}),
    supabase.rpc('erp_has_permission',{p_code:'products.update'}),
    supabase.rpc('erp_has_permission',{p_code:'companies.update'})
   ])
   for(const permission of [financeCreate,financeUpdate,productsUpdate,companiesUpdate]) if(permission.error) throw permission.error
   setCanCreateDoc(financeCreate.data===true);setCanUpdateDoc(financeUpdate.data===true)
   setCanUpdateProducts(productsUpdate.data===true);setCanUpdateCompany(companiesUpdate.data===true)
   const [co,ds,ps]=await Promise.all([
    supabase.from('erp_empresas').select('id,razao_social,crt,tp_regime_ibs_cbs').eq('id',id).single(),
    fetchAllPages<Doc>((from,to)=>supabase.from('erp_fiscal_documentos').select('id,empresa_id,pedido_origem,tp_regime_ibs_cbs,v_bc_ibs_cbs,v_ibs,v_cbs,evento_tributacao_sn,criado_em',{count:'exact'}).eq('empresa_id',id).order('criado_em',{ascending:false}).range(from,to)),
    fetchAllPages<Product>((from,to)=>supabase.from('erp_produtos').select('id,codigo,nome,c_ativ_sn,cst_ibs_cbs,c_class_trib',{count:'exact'}).eq('empresa_id',id).eq('ativo',true).order('codigo').range(from,to))
   ])
   if(co.error)throw co.error
   setCompanyId(id);setCompany(co.data as Company);setCrt(co.data.crt??'');setRegime(co.data.tp_regime_ibs_cbs??'')
   setDocs(ds);setProducts(ps);setDrafts({})
  }catch(e){setCompanyId('');setCompany(null);setDocs([]);setProducts([]);setDrafts({});setError(e instanceof Error?e.message:'Falha ao carregar dados fiscais.')}
  finally{setBusy(false)}
 },[])
 useEffect(()=>{void load()},[load])
 const filteredDocs=useMemo(()=>docs.filter(d=>{
  const date=d.criado_em?.slice(0,10)??''
  return (!start||date>=start)&&(!end||date<=end)&&(!pedido||String(d.pedido_origem??'').toLowerCase().includes(pedido.toLowerCase()))&&(!regimeFilter||d.tp_regime_ibs_cbs===regimeFilter)
 }),[docs,start,end,pedido,regimeFilter])
 const filteredProducts=useMemo(()=>products.filter(p=>!search||(p.codigo+' '+p.nome).toLowerCase().includes(search.toLowerCase())),[products,search])
 const totals=useMemo(()=>docs.reduce((a,d)=>({base:a.base+Number(d.v_bc_ibs_cbs??0),ibs:a.ibs+Number(d.v_ibs??0),cbs:a.cbs+Number(d.v_cbs??0)}),{base:0,ibs:0,cbs:0}),[docs])
 const size=20,docPages=Math.max(1,Math.ceil(filteredDocs.length/size)),productPages=Math.max(1,Math.ceil(filteredProducts.length/size))
 const visibleDocs=filteredDocs.slice((docPage-1)*size,docPage*size),visibleProducts=filteredProducts.slice((productPage-1)*size,productPage*size)
 useEffect(()=>setDocPage(1),[start,end,pedido,regimeFilter]);useEffect(()=>setProductPage(1),[search])
 const edit=(d:Doc)=>{setForm({id:d.id,pedido_origem:d.pedido_origem??'',tp_regime_ibs_cbs:d.tp_regime_ibs_cbs??'',v_bc_ibs_cbs:String(d.v_bc_ibs_cbs??''),v_ibs:String(d.v_ibs??''),v_cbs:String(d.v_cbs??''),evento_tributacao_sn:d.evento_tributacao_sn??''});setModal(true);setError('')}
 const saveDoc=async()=>{
  if(form.id?!canUpdateDoc:!canCreateDoc){setError(form.id?'Seu perfil não possui finance.update para retificar registros.':'Seu perfil não possui finance.create para lançar registros.');return}
  const base=num(form.v_bc_ibs_cbs),ibs=num(form.v_ibs),cbs=num(form.v_cbs)
  if(!companyId||base===null||ibs===null||cbs===null){setError('Informe empresa ativa e valores numéricos válidos, não negativos.');return}
  setBusy(true);setError('');setMessage('')
  try{
   const payload={pedido_origem:form.pedido_origem.trim()||null,tp_regime_ibs_cbs:form.tp_regime_ibs_cbs.trim()||null,v_bc_ibs_cbs:base,v_ibs:ibs,v_cbs:cbs,evento_tributacao_sn:form.evento_tributacao_sn.trim()||null}
   const r=form.id?await supabase.from('erp_fiscal_documentos').update(payload).eq('id',form.id).eq('empresa_id',companyId).select('id').single():await supabase.from('erp_fiscal_documentos').insert({...payload,empresa_id:companyId}).select('id').single()
   if(r.error)throw r.error;if(!r.data?.id)throw new Error('O banco não confirmou a gravação.')
   setModal(false);setMessage(form.id?'Registro fiscal retificado.':'Registro fiscal lançado.');await load()
  }catch(e){setError(e instanceof Error?e.message:'Falha ao salvar registro. Verifique finance.create/update.')}
  finally{setBusy(false)}
 }
 const saveCompany=async()=>{
  if(!canUpdateCompany){setError('Seu perfil não possui companies.update para alterar parâmetros do emitente.');return}
  if(!companyId)return;if(crt==='4'&&regime.trim()){setError('CRT 4 (MEI) não deve informar tpRegimeIBSCBS conforme a NT 2026.005.');return}setBusy(true);setError('');setMessage('')
  try{const r=await supabase.from('erp_empresas').update({crt:crt.trim()||null,tp_regime_ibs_cbs:regime.trim()||null}).eq('id',companyId).select('id,razao_social,crt,tp_regime_ibs_cbs').single();if(r.error)throw r.error;if(!r.data?.id)throw new Error('O banco não confirmou a atualização.');setCompany(r.data as Company);setMessage('Parâmetros do emitente salvos.')}
  catch(e){setError(e instanceof Error?e.message:'Falha ao salvar parâmetros do emitente.')}finally{setBusy(false)}
 }
 const saveProduct=async(p:Product)=>{
  if(!canUpdateProducts)throw new Error('Seu perfil não possui products.update para alterar a parametrização fiscal dos produtos.')
  const d=drafts[p.id];if(!d||!companyId)return
  const r=await supabase.from('erp_produtos').update({c_ativ_sn:d.c_ativ_sn??p.c_ativ_sn,cst_ibs_cbs:d.cst_ibs_cbs??p.cst_ibs_cbs,c_class_trib:d.c_class_trib??p.c_class_trib}).eq('id',p.id).eq('empresa_id',companyId).select('id').single()
  if(r.error)throw r.error;if(!r.data?.id)throw new Error('Banco não confirmou o produto '+p.codigo)
 }
 const saveProducts=async()=>{
  if(!canUpdateProducts){setError('Seu perfil não possui products.update para alterar a parametrização fiscal dos produtos.');return}
  const changed=products.filter(p=>drafts[p.id]);if(!changed.length){setMessage('Nenhuma alteração pendente.');return}
  setSavingProducts(true);setError('');setMessage('');let ok=0;const failed:string[]=[]
  try{
   for(const p of changed){try{await saveProduct(p);ok++}catch(e){failed.push(p.codigo+': '+(e instanceof Error?e.message:'erro'))}}
   if(ok){const fresh=await fetchAllPages<Product>((from,to)=>supabase.from('erp_produtos').select('id,codigo,nome,c_ativ_sn,cst_ibs_cbs,c_class_trib',{count:'exact'}).eq('empresa_id',companyId).eq('ativo',true).order('codigo').range(from,to));setProducts(fresh);setDrafts({})}
   if(failed.length)setError(ok+' salvo(s); '+failed.length+' falha(s): '+failed.join(' | '));else setMessage(ok+' produto(s) atualizado(s).')
  }catch(e){setError(e instanceof Error?e.message:'Falha ao atualizar os produtos. Revise os registros e tente novamente.')}
  finally{setSavingProducts(false)}
 }
 const exportCsv=()=>{
  const cols=['pedido_origem','tp_regime_ibs_cbs','v_bc_ibs_cbs','v_ibs','v_cbs','evento_tributacao_sn','criado_em']
  const rows=[cols.join(';'),...filteredDocs.map(d=>cols.map(k=>'"'+String(d[k as keyof Doc]??'').replaceAll('"','""')+'"').join(';'))]
  const url=URL.createObjectURL(new Blob(['\ufeff'+rows.join('\r\n')],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='relatorio-fiscal-ibs-cbs.csv';a.click();URL.revokeObjectURL(url)
 }
 const configured=company?.tp_regime_ibs_cbs||company?.crt
 const snEligible=['1','2'].includes(company?.crt??'')||(company?.crt==='3'&&['2','3','4'].includes(company?.tp_regime_ibs_cbs??''))
 return <main className="min-h-full bg-[#F4FBFD] p-3 text-[#123B50]">
  <header className="mb-3 flex min-h-16 flex-wrap items-center justify-between gap-3 rounded-xl bg-[#123B50] px-4 py-3 text-white">
   <div><div className="text-[9px] font-bold tracking-widest text-[#b9dbe8]">FISCAL &amp; TRIBUTÁRIO &gt; ADEQUAÇÃO NT 2026.005 (IBS / CBS)</div><h1 className="mt-1 text-sm font-extrabold">Apuração e Auditoria Fiscal IBS / CBS</h1><p className="text-[10px] text-slate-200">Empresa ativa · dados reais do Supabase</p></div>
   <div className="flex flex-wrap gap-2"><button className={secondary} onClick={()=>void load()} disabled={busy}><RefreshCw size={13}/>Atualizar</button><button className={secondary} onClick={()=>void load().then(()=>setMessage('Parâmetros sincronizados por nova leitura do banco.'))} disabled={busy}><Settings2 size={13}/>Sincronizar Parâmetros da Empresa</button><button className={secondary} onClick={exportCsv} disabled={!filteredDocs.length}><Download size={13}/>Exportar Relatório Fiscal</button></div>
  </header>
  <FiscalSidebar/>
  {error&&<div role="alert" className="my-3 rounded-lg border border-red-200 bg-red-50 p-2 text-xs text-red-800">{error}</div>}
  {message&&<div role="status" className="my-3 rounded-lg border border-emerald-200 bg-emerald-50 p-2 text-xs text-emerald-800">{message}</div>}
  <section className="my-3 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
   {[['Regime IBS/CBS Ativo',busy?'Consultando…':configured||'Não configurado',company?.crt?'CRT '+company.crt:'CRT não informado'],['Total Base Cálculo IBS/CBS',money(totals.base),'Soma integral da empresa'],['Total IBS Apurado',money(totals.ibs),'Soma integral da empresa'],['Total CBS Apurado',money(totals.cbs),'Soma integral da empresa']].map(([title,value,sub])=><article className={panel} key={title}><div className="text-[10px] font-bold uppercase text-[#527184]">{title}</div><div className="mt-2 text-lg font-extrabold tabular-nums">{value}</div><div className="mt-1 text-[10px] text-slate-500">{sub}</div></article>)}
  </section>
  <div className="mb-3 flex flex-wrap gap-1 rounded-xl border border-[#d5e3e9] bg-white p-1">
   {([['documentos','Registros Fiscais IBS/CBS',FileCheck2],['produtos','Parametrização Fiscal por Produto',Settings2],['emitente','Parâmetros do Emitente',ShieldCheck]] as const).map(([id,title,Icon])=><button key={id} role="tab" aria-selected={tab===id} onClick={()=>setTab(id)} className={'inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-bold '+(tab===id?'bg-[#123B50] text-white':'text-[#456678] hover:bg-[#edf6f9]')}><Icon size={13}/>{title}</button>)}
  </div>
  {tab==='documentos'&&<section className={panel}>
   <div className="mb-3 flex flex-wrap items-end justify-between gap-2"><div><h2 className="text-sm font-extrabold">Registros Fiscais IBS/CBS</h2><p className="text-[10px] text-slate-500">{filteredDocs.length} resultado(s) · {docs.length} registros da empresa</p></div><button className={primary} onClick={()=>{setForm(blank());setModal(true);setError('')}} disabled={!companyId||busy||!canCreateDoc}><Plus size={13}/>Lançar registro</button></div>
   <div className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
    <label><span className={label}>Data inicial</span><input className={input} type="date" value={start} onChange={e=>setStart(e.target.value)}/></label><label><span className={label}>Data final</span><input className={input} type="date" value={end} onChange={e=>setEnd(e.target.value)}/></label>
    <label><span className={label}>Pedido de origem</span><input className={input} value={pedido} onChange={e=>setPedido(e.target.value)}/></label>
    <label><span className={label}>Regime (C21a)</span><select className={input} value={regimeFilter} onChange={e=>setRegimeFilter(e.target.value)}><option value="">Todos</option>{Array.from(new Set(docs.map(d=>d.tp_regime_ibs_cbs).filter((v):v is string=>!!v))).sort().map(v=><option key={v}>{v}</option>)}</select></label>
   </div>
   <div className="overflow-x-auto rounded-lg border border-[#d9e5eb]"><table className="w-full min-w-[850px] text-left text-xs"><thead className="bg-[#123B50] text-[10px] uppercase text-white"><tr>{['Pedido / Documento','Regime (C21a)','Base Cálculo (W03)','Valor IBS','Valor CBS','Evento SN (412140)','Data',''].map(h=><th key={h} className="px-2 py-2">{h}</th>)}</tr></thead><tbody>
    {visibleDocs.map(d=><tr key={d.id} className="border-b border-[#e5edf1] odd:bg-white even:bg-[#f6fbfd]"><td className="px-2 py-2 font-semibold">{d.pedido_origem||'Sem pedido'}<div className="text-[9px] text-slate-400">{d.id.slice(0,8)}</div></td><td className="px-2 py-2">{d.tp_regime_ibs_cbs||'—'}</td><td className="px-2 py-2 text-right">{money(Number(d.v_bc_ibs_cbs??0))}</td><td className="px-2 py-2 text-right">{money(Number(d.v_ibs??0))}</td><td className="px-2 py-2 text-right">{money(Number(d.v_cbs??0))}</td><td className="px-2 py-2">{d.evento_tributacao_sn||'—'}</td><td className="px-2 py-2">{new Date(d.criado_em).toLocaleDateString('pt-BR')}</td><td className="px-2 py-2"><button className={secondary} onClick={()=>edit(d)}>Retificar</button></td></tr>)}
    {!visibleDocs.length&&<tr><td colSpan={8} className="px-3 py-10 text-center text-xs text-slate-500">{busy?'Carregando…':docs.length?'Nenhum registro corresponde aos filtros.':'Ainda não existem registros fiscais IBS/CBS lançados para esta empresa.'}</td></tr>}
   </tbody></table></div>
   <div className="mt-3 flex items-center justify-between text-[10px]"><span>Página {docPage} de {docPages}</span><div className="flex gap-1"><button className={secondary} disabled={docPage<=1} onClick={()=>setDocPage(p=>p-1)}>Anterior</button><button className={secondary} disabled={docPage>=docPages} onClick={()=>setDocPage(p=>p+1)}>Próxima</button></div></div>
  </section>}
  {tab==='produtos'&&<section className={panel}>
   <div className="mb-3 flex flex-wrap items-end justify-between gap-2"><div><h2 className="text-sm font-extrabold">Parametrização Fiscal por Produto</h2><p className="text-[10px] text-slate-500">{products.length} produtos ativos carregados integralmente</p></div><button className={primary} onClick={()=>void saveProducts()} disabled={!Object.keys(drafts).length||savingProducts||!canUpdateProducts}><Save size={13}/>Salvar alterações ({Object.keys(drafts).length})</button></div>
   <label className="mb-3 block max-w-sm"><span className={label}>Pesquisar produto</span><input className={input} value={search} onChange={e=>setSearch(e.target.value)} placeholder="Código ou descrição"/></label>
   <div className="overflow-x-auto rounded-lg border border-[#d9e5eb]"><table className="w-full min-w-[850px] text-left text-xs"><thead className="bg-[#123B50] text-[10px] uppercase text-white"><tr>{['Código','Produto','c_ativ_sn · I17d','cst_ibs_cbs · UB','c_class_trib','Ação'].map(h=><th key={h} className="px-2 py-2">{h}</th>)}</tr></thead><tbody>
    {visibleProducts.map(p=><tr key={p.id} className="border-b border-[#e5edf1] odd:bg-white even:bg-[#f6fbfd]"><td className="px-2 py-2 font-semibold">{p.codigo}</td><td className="px-2 py-2">{p.nome}</td>{(['c_ativ_sn','cst_ibs_cbs','c_class_trib'] as const).map(k=><td key={k} className="px-2 py-2">{k==='c_ativ_sn'?<select className={input} aria-label={k+' '+p.codigo} disabled={!snEligible||!canUpdateProducts} value={String(drafts[p.id]?.[k]??p[k]??'')} onChange={e=>setDrafts(prev=>({...prev,[p.id]:{...prev[p.id],[k]:e.target.value||null}}))}><option value="">Não informado</option>{[['01','Revenda / mercadorias industrializadas — Anexo I'],['02','Demais bens materiais sem ICMS — Anexo I'],['03','Industrialização incentivada ZFM — Anexo II'],['04','Demais bens materiais ZFM sem ICMS — Anexo II'],['90','Operações não tributáveis']].map(([v,t])=><option key={v} value={v}>{v} — {t}</option>)}</select>:<input className={input} aria-label={k+' '+p.codigo} disabled={!canUpdateProducts} value={String(drafts[p.id]?.[k]??p[k]??'')} onChange={e=>setDrafts(prev=>({...prev,[p.id]:{...prev[p.id],[k]:e.target.value||null}}))}/>}</td>)}<td className="px-2 py-2"><button className={secondary} disabled={!drafts[p.id]||savingProducts||!canUpdateProducts} onClick={()=>void saveProduct(p).then(()=>{const d=drafts[p.id]??{};setProducts(prev=>prev.map(x=>x.id===p.id?{...x,...d}:x));setDrafts(prev=>{const n={...prev};delete n[p.id];return n});setMessage('Produto '+p.codigo+' salvo e atualizado na tela.')}).catch(e=>setError(e instanceof Error?e.message:'Falha ao salvar produto.'))}>Salvar</button></td></tr>)}
    {!visibleProducts.length&&<tr><td colSpan={6} className="px-3 py-10 text-center text-xs text-slate-500">{busy?'Carregando…':products.length?'Nenhum produto encontrado.':'Não há produtos ativos cadastrados para esta empresa.'}</td></tr>}
   </tbody></table></div>
   <div className="mt-3 flex items-center justify-between text-[10px]"><span>Página {productPage} de {productPages} · {filteredProducts.length} produto(s)</span><div className="flex gap-1"><button className={secondary} disabled={productPage<=1} onClick={()=>setProductPage(p=>p-1)}>Anterior</button><button className={secondary} disabled={productPage>=productPages} onClick={()=>setProductPage(p=>p+1)}>Próxima</button></div></div>
  </section>}
  {tab==='emitente'&&<section className={panel}><div className="mb-3"><h2 className="text-sm font-extrabold">Parâmetros do Emitente</h2><p className="text-[10px] text-slate-500">{company?.razao_social||'Empresa ativa não identificada'}</p></div><div className="grid max-w-3xl grid-cols-1 gap-3 sm:grid-cols-2"><label><span className={label}>CRT — Código de Regime Tributário</span><select className={input} value={crt} disabled={!canUpdateCompany} onChange={e=>{setCrt(e.target.value);if(e.target.value==='4')setRegime('')}}><option value="">Não informado</option><option value="1">1 — Simples Nacional</option><option value="2">2 — Simples Nacional, excesso sublimite</option><option value="3">3 — Regime Normal</option><option value="4">4 — MEI</option></select></label><label><span className={label}>Regime IBS/CBS (C21a)</span><select className={input} value={regime} disabled={crt==='4'||!canUpdateCompany} onChange={e=>setRegime(e.target.value)}><option value="">Não informar / não aplicável</option><option value="1">1 — SN optante pelo regime regular</option><option value="2">2 — CRT 3 com opção pendente CRT 1</option><option value="3">3 — CRT 3 com opção pendente CRT 2</option><option value="4">4 — CRT 3 com opção pendente e regime regular</option></select></label></div><div className="mt-4 flex gap-2"><button className={primary} onClick={()=>void saveCompany()} disabled={busy||!companyId||!canUpdateCompany}><Save size={13}/>Salvar parâmetros</button><button className={secondary} onClick={()=>{setCrt(company?.crt??'');setRegime(company?.tp_regime_ibs_cbs??'')}}>Descartar alterações</button></div><p className="mt-3 text-[10px] text-slate-500">Informe somente o enquadramento fiscal confirmado pela contabilidade. A tela não presume o regime.</p></section>}
  {modal&&<div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-3" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setModal(false)}}><section role="dialog" aria-modal="true" aria-labelledby="ibs-modal-title" className="w-full max-w-2xl rounded-xl border border-[#d5e3e9] bg-white p-4 shadow-2xl"><div className="mb-4 flex items-center justify-between"><div><h2 id="ibs-modal-title" className="text-sm font-extrabold">{form.id?'Retificar registro fiscal IBS/CBS':'Lançar registro fiscal IBS/CBS'}</h2><p className="text-[10px] text-slate-500">Empresa ativa · gravação protegida por RLS</p></div><button className={secondary} aria-label="Fechar" onClick={()=>setModal(false)}><X size={14}/></button></div><div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
   <label><span className={label}>Pedido / Documento</span><input className={input} value={form.pedido_origem} onChange={e=>setForm(f=>({...f,pedido_origem:e.target.value}))}/></label><label><span className={label}>Regime (C21a)</span><select className={input} value={form.tp_regime_ibs_cbs} disabled={company?.crt==='4'} onChange={e=>setForm(f=>({...f,tp_regime_ibs_cbs:e.target.value}))}><option value="">Não informado</option><option value="1">1 — SN com regime regular</option><option value="2">2 — CRT 3 / opção pendente CRT 1</option><option value="3">3 — CRT 3 / opção pendente CRT 2</option><option value="4">4 — CRT 3 / opção pendente com regime regular</option></select></label>
   <label><span className={label}>Base de cálculo (W03) · R$</span><input className={input} inputMode="decimal" value={form.v_bc_ibs_cbs} onChange={e=>setForm(f=>({...f,v_bc_ibs_cbs:e.target.value}))}/></label><label><span className={label}>Valor IBS · R$</span><input className={input} inputMode="decimal" value={form.v_ibs} onChange={e=>setForm(f=>({...f,v_ibs:e.target.value}))}/></label>
   <label><span className={label}>Valor CBS · R$</span><input className={input} inputMode="decimal" value={form.v_cbs} onChange={e=>setForm(f=>({...f,v_cbs:e.target.value}))}/></label><label><span className={label}>Evento SN (412140)</span><input className={input+" bg-slate-100"} value={form.evento_tributacao_sn} readOnly aria-readonly="true"/><span className="text-[9px] text-slate-500">Evento gerado automaticamente pela Administração Tributária; este campo é somente de consulta.</span></label>
  </div><div className="mt-4 flex justify-end gap-2"><button className={secondary} onClick={()=>setModal(false)}>Cancelar</button><button className={primary} onClick={()=>void saveDoc()} disabled={busy||(form.id?!canUpdateDoc:!canCreateDoc)}><Save size={13}/>{busy?'Salvando…':'Salvar registro'}</button></div></section></div>}
 </main>
}
