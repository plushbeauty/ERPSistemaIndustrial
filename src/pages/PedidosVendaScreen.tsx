/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-01
 * @REVISAO: REV-CARTEIRA-PEDIDOS-VENDA-20261201-01
 * @STATUS_APROVACAO: TELA EXISTENTE AUTORIZADA PARA PERMANECER NO ROTEADOR; validação visual e funcional pendente.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FilePlus2, RefreshCw, Search, CircleHelp, Factory, PackageCheck, CalendarClock } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import { fetchAllPages } from '../lib/supabasePagination'
import VendasLayout from './VendasLayout'

type Pedido={id:string;numero:number;cliente_id:string;status:string;total:number;created_at:string;data_entrega_prometida:string|null;pedido_cliente:string|null}
type Cliente={id:string;nome:string;documento:string|null}
type Reserva={pedido_venda_id:string;quantidade:number;status:string}
type MRP={demanda_ref:string|null;status:string}
type Item={pedido_id:string;quantidade:number;produto_cliente:string|null;descricao:string}

const money=(v:number)=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(Number.isFinite(v)?v:0)
const date=(v:string|null)=>v?new Date(v+'T00:00:00').toLocaleDateString('pt-BR'):'—'
const isDraft=(status:string)=>['RASCUNHO','ORCAMENTO','ORÇAMENTO','PROPOSTA'].includes(status.toUpperCase())

export default function PedidosVendaScreen(){
 const navigate=useNavigate()
 const [empresa,setEmpresa]=useState('')
 const [pedidos,setPedidos]=useState<Pedido[]>([])
 const [clientes,setClientes]=useState<Cliente[]>([])
 const [reservas,setReservas]=useState<Reserva[]>([])
 const [mrp,setMrp]=useState<MRP[]>([])
 const [itens,setItens]=useState<Item[]>([])
 const [query,setQuery]=useState('')
 const [status,setStatus]=useState('TODOS')
 const [loading,setLoading]=useState(false)
 const [error,setError]=useState('')
 const [help,setHelp]=useState(false)

 const load=useCallback(async()=>{
  setLoading(true);setError('')
  try{
   const current=await supabase.rpc('erp_current_empresa_id')
   if(current.error||!current.data)throw current.error??new Error('Empresa ativa não identificada.')
   const id=String(current.data);setEmpresa(id)
   const [p,c,r,m,i]=await Promise.all([
    fetchAllPages<Pedido>((from,to)=>supabase.from('erp_pedidos_venda').select('id,numero,cliente_id,status,total,created_at,data_entrega_prometida,pedido_cliente',{count:'exact'}).eq('empresa_id',id).order('created_at',{ascending:false}).range(from,to)),
    fetchAllPages<Cliente>((from,to)=>supabase.from('erp_clientes').select('id,nome,documento',{count:'exact'}).eq('empresa_id',id).range(from,to)),
    fetchAllPages<Reserva>((from,to)=>supabase.from('erp_estoque_reservas').select('pedido_venda_id,quantidade,status',{count:'exact'}).eq('empresa_id',id).eq('status','ATIVA').range(from,to)),
    fetchAllPages<MRP>((from,to)=>supabase.from('erp_mrp_runs').select('demanda_ref,status',{count:'exact'}).eq('empresa_id',id).like('demanda_ref','PEDIDO_VENDA:%').range(from,to)),
    fetchAllPages<Item>((from,to)=>supabase.from('erp_pedidos_venda_itens').select('pedido_id,quantidade,produto_cliente,descricao',{count:'exact'}).eq('empresa_id',id).range(from,to)),
   ])
   setPedidos(p);setClientes(c);setReservas(r);setMrp(m);setItens(i)
  }catch(cause){setError(cause instanceof Error?cause.message:'Falha ao consultar carteira comercial.')}
  finally{setLoading(false)}
 },[])
 useEffect(()=>{void load()},[load])

 const clientMap=useMemo(()=>new Map(clientes.map(c=>[c.id,c])),[clientes])
 const rows=useMemo(()=>pedidos.filter(p=>{
  const customer=clientMap.get(p.cliente_id)
  const needle=query.trim().toLocaleLowerCase('pt-BR')
  const match=!needle||String(p.numero).includes(needle)||(p.pedido_cliente??'').toLowerCase().includes(needle)||(customer?.nome??'').toLowerCase().includes(needle)||(customer?.documento??'').toLowerCase().includes(needle)
  return match&&(status==='TODOS'||(status==='ORCAMENTOS'?isDraft(p.status):status==='APROVADOS'?!isDraft(p.status):p.status.toUpperCase()===status))
 }),[pedidos,clientMap,query,status])
 const now=new Date()
 const monthPrefix=now.toISOString().slice(0,7)
 const openQuotes=pedidos.filter(p=>isDraft(p.status)).length
 const approved=pedidos.filter(p=>!isDraft(p.status)&&!['CANCELADO','CANCELADA','CONCLUIDO','CONCLUIDA','FATURADO'].includes(p.status.toUpperCase())).length
 const sold=pedidos.filter(p=>!isDraft(p.status)&&p.created_at.slice(0,7)===monthPrefix).reduce((s,p)=>s+Number(p.total||0),0)
 const critical=pedidos.filter(p=>p.data_entrega_prometida&&p.data_entrega_prometida<now.toISOString().slice(0,10)&&!['CANCELADO','CANCELADA','CONCLUIDO','CONCLUIDA','FATURADO'].includes(p.status.toUpperCase())).length
 const countItems=(id:string)=>itens.filter(i=>i.pedido_id===id).length
 const reserved=(id:string)=>reservas.filter(r=>r.pedido_venda_id===id).reduce((s,r)=>s+Number(r.quantidade||0),0)
 const mrpReady=(id:string)=>mrp.some(r=>r.demanda_ref===`PEDIDO_VENDA:${id}`)

 return <VendasLayout title="Orçamentos & Pedidos de Venda" subtitle="Carteira comercial • reservas de estoque • PCP/MRP" onRefresh={()=>void load()}><main className="min-h-full space-y-4 bg-slate-50 p-3 text-slate-800 md:p-5">
  <header className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-4"><div><p className="text-[10px] font-bold uppercase tracking-widest text-cyan-700">Comercial · Carteira industrial</p><h1 className="text-lg font-extrabold text-[#123B50]">Orçamentos & Pedidos de Venda</h1><p className="text-xs text-slate-500">Pedidos e propostas reais da empresa ativa.</p></div><div className="flex gap-2"><button type="button" onClick={()=>setHelp(v=>!v)} className="inline-flex h-9 items-center gap-2 rounded-md border border-slate-300 px-3 text-xs font-bold"><CircleHelp size={14}/> ? Ajuda</button><button type="button" onClick={()=>navigate('/pageprincipal/vendas/novo-pedido')} className="inline-flex h-9 items-center gap-2 rounded-md bg-[#F97316] px-3 text-xs font-bold text-white"><FilePlus2 size={14}/> Novo orçamento / pedido</button></div></header>
  {help&&<section className="rounded-lg border border-cyan-200 bg-cyan-50 p-3 text-xs text-slate-700"><strong>Como usar:</strong> filtre a carteira por número, cliente ou status; abra um registro para acompanhar os detalhes; crie uma nova proposta no formulário comercial. Ao finalizar, o sistema reserva o saldo disponível e gera uma explosão MRP por item. A separação consome as reservas; a expedição fiscal ocorre após a NF-e autorizada.</section>}
  {error&&<p role="alert" className="rounded-md border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{error}</p>}
  <section className="grid grid-cols-2 gap-3 xl:grid-cols-4"><article className="rounded-lg border border-slate-200 bg-white p-3"><p className="text-[10px] font-bold text-slate-500">ORÇAMENTOS EM ABERTO</p><strong className="mt-1 block text-xl">{openQuotes}</strong></article><article className="rounded-lg border border-slate-200 bg-white p-3"><p className="text-[10px] font-bold text-slate-500">PEDIDOS EM CARTEIRA</p><strong className="mt-1 block text-xl">{approved}</strong></article><article className="rounded-lg border border-slate-200 bg-white p-3"><p className="text-[10px] font-bold text-slate-500">TOTAL VENDIDO NO MÊS</p><strong className="mt-1 block text-xl">{money(sold)}</strong></article><article className="rounded-lg border border-slate-200 bg-white p-3"><p className="text-[10px] font-bold text-slate-500">PRAZO CRÍTICO / VENCIDO</p><strong className="mt-1 block text-xl">{critical}</strong></article></section>
  <section className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-white p-3"><label className="min-w-[240px] flex-1 text-[10px] font-bold uppercase text-slate-500">Buscar pedido / cliente<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Número, pedido do cliente, nome ou CNPJ" className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 text-sm font-normal normal-case"/></label><label className="flex min-w-[190px] flex-col gap-1 text-[10px] font-bold uppercase text-slate-500">Status<select value={status} onChange={e=>setStatus(e.target.value)} className="h-9 rounded-md border border-slate-300 px-3 text-xs"><option value="TODOS">Todos</option><option value="ORCAMENTOS">Orçamentos / rascunhos</option><option value="APROVADOS">Pedidos aprovados</option></select></label><button type="button" onClick={()=>void load()} disabled={loading} className="inline-flex h-9 items-center gap-2 rounded-md border border-slate-300 px-3 text-xs font-bold"><RefreshCw size={14}/> Atualizar</button><span className="ml-auto text-[10px] text-slate-500">Empresa: {empresa||'—'}</span></section>
  <section className="overflow-hidden rounded-lg border border-slate-200 bg-white"><div className="flex items-center justify-between border-b border-slate-200 p-3"><h2 className="text-xs font-extrabold text-[#123B50]">Carteira de orçamentos e pedidos</h2><span className="text-[10px] text-slate-500">{rows.length} registro(s)</span></div><div className="overflow-auto"><table className="w-full min-w-[900px] text-left text-xs"><thead className="bg-slate-100 text-[10px] uppercase text-slate-600"><tr><th className="p-3">Nº Doc.</th><th className="p-3">Tipo / Status</th><th className="p-3">Cliente</th><th className="p-3">Entrega</th><th className="p-3 text-right">Itens</th><th className="p-3 text-right">Reservado p/ separação</th><th className="p-3">PCP / MRP</th><th className="p-3 text-right">Total</th><th className="p-3">Ação</th></tr></thead><tbody>{rows.map(p=>{const customer=clientMap.get(p.cliente_id);const draft=isDraft(p.status);const late=Boolean(p.data_entrega_prometida&&p.data_entrega_prometida<now.toISOString().slice(0,10));const mrpDone=mrpReady(p.id);return <tr key={p.id} className="border-t border-slate-100 hover:bg-cyan-50"><td className="p-3 font-bold">#{p.numero}</td><td className="p-3"><span className={draft?'rounded bg-slate-100 px-2 py-1 text-slate-700':'rounded bg-emerald-50 px-2 py-1 text-emerald-800'}>{draft?'ORÇAMENTO':p.status}</span></td><td className="p-3">{customer?.nome??'Cliente não localizado'}<small className="block text-[10px] text-slate-500">{customer?.documento??''}</small></td><td className={late?'p-3 font-bold text-rose-700':'p-3'}>{date(p.data_entrega_prometida)}</td><td className="p-3 text-right tabular-nums">{countItems(p.id)}</td><td className="p-3 text-right tabular-nums">{reserved(p.id).toLocaleString('pt-BR')}</td><td className="p-3">{draft?'Aguardando aprovação':mrpDone?<span className="inline-flex items-center gap-1 text-emerald-700"><Factory size={13}/> Explosão gerada</span>:'MRP não localizado'}</td><td className="p-3 text-right font-bold tabular-nums">{money(Number(p.total))}</td><td className="p-3"><button type="button" onClick={()=>navigate('/pageprincipal/vendas/pedido/'+p.id)} className="rounded border border-slate-300 px-2 py-1 text-[10px] font-bold">Abrir</button></td></tr>})}{!rows.length&&<tr><td colSpan={9} className="p-10 text-center text-slate-400">{loading?'Consultando carteira…':'Nenhum orçamento ou pedido registrado para esta empresa.'}</td></tr>}</tbody></table></div></section>
  <p className="flex items-center gap-2 text-[10px] text-slate-500"><PackageCheck size={13}/> A quantidade reservada vem de erp_estoque_reservas (status ATIVA); nenhum saldo é simulado. <CalendarClock size={13}/> A data prometida vem do pedido gravado.</p>
 </main></VendasLayout>
}
