/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-03
 * @REVISAO: REV-PRODUCAO-CONTROLE-RECICLADOS-20261203-01
 * @FINALIDADE: Consultar aproveitamento e reciclagem com rastreabilidade, quantidades, créditos, custos e aprovações reais.
 * @STATUS_APROVACAO: INTEGRAÇÃO ADITIVA AUTORIZADA PELO PROPRIETÁRIO EM 2026-12-03.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Download, RefreshCw, Recycle } from 'lucide-react'
import { supabase } from '../../../lib/supabaseClient'
import { fetchAllPages } from '../../../lib/supabasePagination'

type Row = { id:string; empresa_id:string; ordem_producao_id:string|null; tipo_operacao:string; produto_entrada_id:string|null; produto_saida_id:string|null; lote_entrada_id:string|null; lote_saida_id:string|null; quantidade_entrada:number; quantidade_saida:number; valor_credito_real:number; custo_servico_real:number; terceiro_nome:string|null; terceiro_documento:string|null; referencia_origem:string|null; documento_fiscal_referencia:string|null; ocorrido_em:string; status:string; registrado_por:string|null; aprovado_por:string|null; aprovado_em:string|null; observacao:string|null; created_at:string }
const money=(v:number)=>Number(v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
const qty=(v:number)=>Number(v||0).toLocaleString('pt-BR',{maximumFractionDigits:4})
export default function ControleReciclados(){
 const [rows,setRows]=useState<Row[]>([]),[search,setSearch]=useState(''),[status,setStatus]=useState(''),[loading,setLoading]=useState(true),[error,setError]=useState(''),[loaded,setLoaded]=useState(false)
 const load=useCallback(async()=>{
  setLoading(true);setError('')
  try{
   const [tenant,productionRead,inventoryRead]=await Promise.all([supabase.rpc('erp_current_empresa_id'),supabase.rpc('erp_has_permission',{p_code:'production.read'}),supabase.rpc('erp_has_permission',{p_code:'inventory.read'})])
   for(const result of [tenant,productionRead,inventoryRead])if(result.error)throw result.error
   if(!tenant.data)throw new Error('Empresa da sessão não identificada.')
   if(productionRead.data!==true&&inventoryRead.data!==true)throw new Error('Perfil sem permissão para consultar o controle de reciclados.')
   const data=await fetchAllPages<Row>((from,to)=>supabase.from('erp_producao_aproveitamento').select('id,empresa_id,ordem_producao_id,tipo_operacao,produto_entrada_id,produto_saida_id,lote_entrada_id,lote_saida_id,quantidade_entrada,quantidade_saida,valor_credito_real,custo_servico_real,terceiro_nome,terceiro_documento,referencia_origem,documento_fiscal_referencia,ocorrido_em,status,registrado_por,aprovado_por,aprovado_em,observacao,created_at',{count:'exact'}).eq('empresa_id',String(tenant.data)).order('ocorrido_em',{ascending:false}).order('id',{ascending:false}).range(from,to))
   setRows(data);setLoaded(true)
  }catch(e){setRows([]);setError(e instanceof Error?e.message:'Falha ao consultar o histórico real de aproveitamento.')}
  finally{setLoading(false)}
 },[])
 useEffect(()=>{void load()},[load])
 const filtered=useMemo(()=>{const term=search.trim().toLocaleLowerCase('pt-BR');return rows.filter(row=>(!status||row.status===status)&&(!term||[row.tipo_operacao,row.status,row.terceiro_nome,row.referencia_origem,row.documento_fiscal_referencia,row.observacao,row.id].filter(Boolean).join(' ').toLocaleLowerCase('pt-BR').includes(term)))},[rows,search,status])
 const totals=useMemo(()=>filtered.reduce((s,r)=>({entrada:s.entrada+Number(r.quantidade_entrada||0),saida:s.saida+Number(r.quantidade_saida||0),credito:s.credito+Number(r.valor_credito_real||0),custo:s.custo+Number(r.custo_servico_real||0)}),{entrada:0,saida:0,credito:0,custo:0}),[filtered])
 const statuses=[...new Set(rows.map(r=>r.status).filter(Boolean))].sort()
 const exportCsv=()=>{const data=[['Data','Operação','Status','OP','Lote entrada','Lote saída','Qtd entrada','Qtd saída','Crédito real','Custo serviço','Terceiro','Documento fiscal','Referência'],...filtered.map(r=>[r.ocorrido_em,r.tipo_operacao,r.status,r.ordem_producao_id??'',r.lote_entrada_id??'',r.lote_saida_id??'',r.quantidade_entrada,r.quantidade_saida,r.valor_credito_real,r.custo_servico_real,r.terceiro_nome??'',r.documento_fiscal_referencia??'',r.referencia_origem??''])];const csv='\ufeff'+data.map(line=>line.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(';')).join('\r\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.download='controle-reciclados.csv';a.click();URL.revokeObjectURL(a.href)}
 return <main className="erp-page-v3">
  <header className="erp-page-header-v3"><div><span className="erp-eyebrow">PRODUÇÃO · RASTREABILIDADE</span><h1>Controle de Reciclados</h1><p>Histórico de aproveitamento e transformação de materiais com dados reais da empresa autenticada.</p></div><div className="flex flex-wrap gap-2"><button type="button" className="erp-btn-secondary" onClick={()=>void load()} disabled={loading}><RefreshCw size={15}/> Atualizar</button><button type="button" className="erp-btn-secondary" onClick={exportCsv} disabled={!loaded||!filtered.length}><Download size={15}/> Exportar CSV</button></div></header>
  <section className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[['Entrada total',qty(totals.entrada)],['Saída total',qty(totals.saida)],['Crédito real',money(totals.credito)],['Custo de serviço',money(totals.custo)]].map(([label,value])=><article key={label} className="erp-card-v3 min-h-[92px] p-3"><span className="erp-eyebrow">{label}</span><strong className="mt-2 block text-lg text-[#123B50]">{value}</strong></article>)}</section>
  <section className="erp-card-v3 mb-4 grid gap-3 p-3 sm:grid-cols-[minmax(220px,1fr)_200px_auto]"><label className="grid gap-1 text-xs font-semibold">Pesquisar operação, terceiro ou documento<input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Pesquisar nos registros reais"/></label><label className="grid gap-1 text-xs font-semibold">Status<select value={status} onChange={e=>setStatus(e.target.value)}><option value="">Todos</option>{statuses.map(s=><option key={s}>{s}</option>)}</select></label><div className="flex items-end text-xs text-slate-500"><Recycle size={15} className="mr-2"/> {filtered.length} de {rows.length} registros</div></section>
  {error&&<div className="erp-alert-error mb-3" role="alert">{error}</div>}
  <section className="erp-card-v3 overflow-hidden">{loading?<p className="p-8 text-center text-sm text-slate-500">Consultando registros reais…</p>:!filtered.length?<p className="grid min-h-48 place-items-center p-8 text-center text-sm text-slate-500">{loaded?'Nenhum registro de aproveitamento encontrado para a empresa e os filtros atuais.':'Não foi possível carregar os registros.'}</p>:<div className="overflow-x-auto"><table className="w-full min-w-[1100px] text-left text-xs"><thead className="bg-[#EAF4F8] text-[#123B50]"><tr>{['Data/hora','Operação','Status','OP','Lote entrada','Lote saída','Qtd. entrada','Qtd. saída','Crédito real','Custo serviço','Terceiro'].map(x=><th key={x} className="px-3 py-2 font-bold">{x}</th>)}</tr></thead><tbody>{filtered.map(r=><tr key={r.id} className="border-t border-[#D3E3EA] hover:bg-[#F4FBFD]"><td className="px-3 py-2 whitespace-nowrap">{new Date(r.ocorrido_em).toLocaleString('pt-BR')}</td><td className="px-3 py-2">{r.tipo_operacao}</td><td className="px-3 py-2">{r.status}</td><td className="px-3 py-2 font-mono">{r.ordem_producao_id??'—'}</td><td className="px-3 py-2 font-mono">{r.lote_entrada_id??'—'}</td><td className="px-3 py-2 font-mono">{r.lote_saida_id??'—'}</td><td className="px-3 py-2 text-right">{qty(r.quantidade_entrada)}</td><td className="px-3 py-2 text-right">{qty(r.quantidade_saida)}</td><td className="px-3 py-2 text-right">{money(r.valor_credito_real)}</td><td className="px-3 py-2 text-right">{money(r.custo_servico_real)}</td><td className="px-3 py-2">{r.terceiro_nome??'—'}</td></tr>)}</tbody></table></div>}</section>
 </main>
}
