/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-03
 * @REVISAO: REV-PCP-GANTT-REAL-20261203-02
 * Gantt sobre pcp_agenda_maquinas e contratos existentes.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { AlertTriangle, CalendarDays, Clock3, RefreshCw } from 'lucide-react'
import { supabase } from '../../lib/supabaseClient'
import { fetchAllPages } from '../../lib/supabasePagination'

type Machine={id:string;codigo:string;nome:string;setor:string|null;status:string|null;ativo:boolean;horas_capacidade_dia:number|null;dias_trabalho_semana:number|null}
type Order={id:string;numero_op:string|number;produto_id:string|null;ficha_id:string|null;status:string;data_prevista:string|null;prazo_entrega:string|null}
type Product={id:string;codigo:string;nome:string}
type Mold={id:string;codigo:string;nome:string;ativo:boolean}
type Slot={id:string;maquina_id:string;ordem_producao_id:string;molde_id:string|null;quantidade_programada:number;lote_producao:string|null;data_hora_inicio:string;data_hora_fim:string;status:string}
type Operation={id:string;ficha_id:string;sequencia:number;operacao:string;maquina_id:string|null;molde_id:string|null;setup_min:number;ciclo_seg:number}
type Setup={id:string;maquina_id:string;ordem_producao_id:string;molde_anterior_id:string|null;molde_proximo_id:string;inicio_setup_em:string|null;fim_setup_em:string|null;status:string;meta_setup_segundos:number;tempo_acumulado_segundos:number}
type Calendar={dias_trabalho:string[];horario_inicio_jornada:string;horario_fim_jornada:string}
type Scale='hora'|'turno'|'dia'
const DAY=86400000
const startDay=(d:Date)=>{const x=new Date(d);x.setHours(0,0,0,0);return x}
const monday=(d:Date)=>{const x=startDay(d);x.setDate(x.getDate()-((x.getDay()+6)%7));return x}
const iso=(d:Date)=>{const x=new Date(d.getTime()-d.getTimezoneOffset()*60000);return x.toISOString().slice(0,10)}
const daysKeys=['seg','ter','qua','qui','sex','sab','dom']
const keyDay=(d:Date)=>daysKeys[(d.getDay()+6)%7]
const fmt=(n:number)=>n.toLocaleString('pt-BR',{maximumFractionDigits:1})
const unionHours=(items:{start:string;end:string}[],from:number,to:number)=>{const ranges=items.map(x=>[Math.max(from,new Date(x.start).getTime()),Math.min(to,new Date(x.end).getTime())] as [number,number]).filter(x=>x[1]>x[0]).sort((a,b)=>a[0]-b[0]);let total=0,lo=0,hi=0,open=false;for(const [a,b] of ranges){if(!open){lo=a;hi=b;open=true}else if(a<=hi){hi=Math.max(hi,b)}else{total+=hi-lo;lo=a;hi=b}}if(open)total+=hi-lo;return total/3600000}
const closed=new Set(['concluida','concluído','finalizada','finalizado','cancelada','cancelado','encerrada','encerrado'])
const errorMessage=(e:unknown)=>e instanceof Error?e.message:'Falha ao carregar a programação.'

export default function PCPProgramacaoGanttReal(){
 const [company,setCompany]=useState('')
 const [canEdit,setCanEdit]=useState(false)
 const [machines,setMachines]=useState<Machine[]>([])
 const [orders,setOrders]=useState<Order[]>([])
 const [operations,setOperations]=useState<Operation[]>([])
 const [setups,setSetups]=useState<Setup[]>([])
 const [products,setProducts]=useState<Product[]>([])
 const [molds,setMolds]=useState<Mold[]>([])
 const [slots,setSlots]=useState<Slot[]>([])
 const [calendar,setCalendar]=useState<Calendar|null>(null)
 const [start,setStart]=useState(()=>monday(new Date()))
 const [end,setEnd]=useState(()=>{const d=monday(new Date());d.setDate(d.getDate()+6);return d})
 const [machineId,setMachineId]=useState('TODAS')
 const [scale,setScale]=useState<Scale>('hora')
 const [hideDone,setHideDone]=useState(true)
 const [busy,setBusy]=useState(false)
 const [dragId,setDragId]=useState('')
 const [error,setError]=useState('')
 const [notice,setNotice]=useState('')
 const load=useCallback(async()=>{
  setBusy(true);setError('');setCompany('');setCanEdit(false);setMachines([]);setOrders([]);setOperations([]);setSetups([]);setProducts([]);setMolds([]);setSlots([]);setCalendar(null)
  try{
   const [tenant,permission,editPermission,productionRead,productionUpdate]=await Promise.all([supabase.rpc('erp_current_empresa_id'),supabase.rpc('erp_has_permission',{p_modulo:'pcp',p_acao:'visualizar'}),supabase.rpc('erp_has_permission',{p_modulo:'pcp',p_acao:'editar'}),supabase.rpc('erp_has_permission',{p_code:'production.read'}),supabase.rpc('erp_has_permission',{p_code:'production.update'})])
   if(tenant.error)throw tenant.error
   for(const result of [permission,editPermission,productionRead,productionUpdate])if(result.error)throw result.error
   if(permission.data!==true||productionRead.data!==true)throw new Error('Perfil sem permissão de consulta PCP/produção.')
   setCanEdit(editPermission.data===true&&productionUpdate.data===true)
   if(typeof tenant.data!=='string'||!tenant.data)throw new Error('Empresa da sessão não identificada.')
   const companyId=tenant.data;setCompany(companyId)
   const until=new Date(end);until.setDate(until.getDate()+1)
   const [m,o,ops,a,setupsData,moldsData,c]=await Promise.all([
    fetchAllPages<Machine>((f,t)=>supabase.from('erp_maquinas').select('id,codigo,nome,setor,status,ativo,horas_capacidade_dia,dias_trabalho_semana',{count:'exact'}).eq('empresa_id',companyId).eq('ativo',true).order('codigo').range(f,t)),
    fetchAllPages<Order>((f,t)=>supabase.from('erp_ordens_producao').select('id,numero_op,produto_id,ficha_id,status,data_prevista,prazo_entrega',{count:'exact'}).eq('empresa_id',companyId).order('numero_op',{ascending:false}).range(f,t)),
    fetchAllPages<Operation>((f,t)=>supabase.from('erp_ficha_operacoes').select('id,ficha_id,sequencia,operacao,maquina_id,molde_id,setup_min,ciclo_seg',{count:'exact'}).eq('empresa_id',companyId).order('sequencia').range(f,t)),
    fetchAllPages<Slot>((f,t)=>supabase.from('pcp_agenda_maquinas').select('id,maquina_id,ordem_producao_id,molde_id,quantidade_programada,lote_producao,data_hora_inicio,data_hora_fim,status',{count:'exact'}).eq('empresa_id',companyId).neq('status','cancelada').lt('data_hora_inicio',until.toISOString()).gt('data_hora_fim',start.toISOString()).order('data_hora_inicio').range(f,t)),
    fetchAllPages<Setup>((f,t)=>supabase.from('erp_trocas_molde_setup').select('id,maquina_id,ordem_producao_id,molde_anterior_id,molde_proximo_id,inicio_setup_em,fim_setup_em,status,meta_setup_segundos,tempo_acumulado_segundos',{count:'exact'}).eq('empresa_id',companyId).not('inicio_setup_em','is',null).lt('inicio_setup_em',until.toISOString()).order('inicio_setup_em').range(f,t)),
    fetchAllPages<Mold>((f,t)=>supabase.from('erp_moldes').select('id,codigo,nome,ativo',{count:'exact'}).eq('empresa_id',companyId).eq('ativo',true).order('codigo').range(f,t)),
    supabase.from('erp_pcp_calendario_trabalho').select('dias_trabalho,horario_inicio_jornada,horario_fim_jornada').eq('empresa_id',companyId).maybeSingle()
   ])
   if(c.error)throw c.error
   const ids=Array.from(new Set(o.map(x=>x.produto_id).filter((x):x is string=>Boolean(x))))
   const pr:Product[]=[]
   for(let i=0;i<ids.length;i+=100){const r=await supabase.from('erp_produtos').select('id,codigo,nome').eq('empresa_id',companyId).in('id',ids.slice(i,i+100));if(r.error)throw r.error;pr.push(...((r.data??[]) as Product[]))}
   setMachines(m);setOrders(o);setOperations(ops);setSlots(a);setSetups(setupsData);setMolds(moldsData);setProducts(pr);if(c.data)setCalendar(c.data as Calendar)
  }catch(e){setError(errorMessage(e))}
  finally{setBusy(false)}
 },[start,end])
 useEffect(()=>{void load()},[load])
 const days=useMemo(()=>{const arr:Date[]=[];const n=Math.max(1,Math.min(31,Math.floor((startDay(end).getTime()-startDay(start).getTime())/DAY)+1));for(let i=0;i<n;i++){const d=new Date(start);d.setDate(d.getDate()+i);arr.push(d)}return arr},[start,end])
 const orderMap=useMemo(()=>new Map(orders.map(x=>[x.id,x])),[orders])
 const productMap=useMemo(()=>new Map(products.map(x=>[x.id,x])),[products])
 const moldMap=useMemo(()=>new Map(molds.map(x=>[x.id,x])),[molds])
 const operationMap=useMemo(()=>new Map(operations.map(x=>[x.ficha_id+':'+(x.maquina_id??''),x])),[operations])
 const visibleMachines=machines.filter(m=>machineId==='TODAS'||(machineId.startsWith('SETOR:')?m.setor===machineId.slice(6):m.id===machineId))
 const visibleSlots=slots.filter(s=>!hideDone||!closed.has(s.status.toLowerCase()))
 const byMachine=useMemo(()=>{const map=new Map<string,Slot[]>();visibleSlots.forEach(s=>map.set(s.maquina_id,[...(map.get(s.maquina_id)??[]),s]));return map},[visibleSlots])
 const allByMachine=useMemo(()=>{const map=new Map<string,Slot[]>();slots.forEach(s=>map.set(s.maquina_id,[...(map.get(s.maquina_id)??[]),s]));return map},[slots])
 const workDays=days.filter(d=>calendar?.dias_trabalho?.includes(keyDay(d))).length
 const shiftStart=calendar?.horario_inicio_jornada??'06:00:00',shiftEnd=calendar?.horario_fim_jornada??'22:00:00'
 const startMin=Number(shiftStart.slice(0,2))*60+Number(shiftStart.slice(3,5)),endMin=Number(shiftEnd.slice(0,2))*60+Number(shiftEnd.slice(3,5))
 const capacityFor=(m:Machine)=>{const daily=Number(m.horas_capacidade_dia),weekly=Number(m.dias_trabalho_semana);if(m.horas_capacidade_dia===null||m.dias_trabalho_semana===null||!Number.isFinite(daily)||daily<=0||daily>24||!Number.isInteger(weekly)||weekly<1||weekly>7)return null;return daily*Math.min(workDays,weekly*days.length/7)}
 const capacity=visibleMachines.reduce((sum,m)=>sum+(capacityFor(m)??0),0)
  const visibleSetups=setups.filter(x=>x.inicio_setup_em&&new Date(x.inicio_setup_em).getTime()<new Date(end.getTime()+DAY).getTime()&&new Date(x.fim_setup_em??new Date().toISOString()).getTime()>start.getTime())
  const rangeFrom=start.getTime(),rangeTo=end.getTime()+DAY
  const loadFor=(m:Machine)=>unionHours([...(allByMachine.get(m.id)??[]).map(x=>({start:x.data_hora_inicio,end:x.data_hora_fim})),...visibleSetups.filter(x=>x.maquina_id===m.id).map(x=>({start:x.inicio_setup_em as string,end:x.fim_setup_em??new Date().toISOString()}))],rangeFrom,rangeTo)
  const allocated=visibleMachines.reduce((sum,m)=>sum+loadFor(m),0)
  const utilization=capacity>0?allocated/capacity*100:null
  const lateOrders=new Set(slots.filter(s=>visibleMachines.some(m=>m.id===s.maquina_id)).filter(s=>{const o=orderMap.get(s.ordem_producao_id),due=o?.prazo_entrega||o?.data_prevista;return Boolean(due&&!closed.has(o?.status.toLowerCase()??'')&&new Date(due+'T23:59:59').getTime()<Date.now())}).map(s=>s.ordem_producao_id)).size
  const bottlenecks=visibleMachines.map(m=>({machine:m,load:loadFor(m),capacity:capacityFor(m)})).filter(x=>x.capacity!==null&&x.capacity>0).map(x=>({...x,occupancy:x.load/(x.capacity as number)*100})).sort((a,b)=>b.occupancy-a.occupancy).slice(0,3)
  const average=visibleMachines.length?allocated/visibleMachines.length:0
 const dayWidth=scale==='hora'?24*38:scale==='turno'?180:150
 const totalWidth=days.length*dayWidth
 const canSwap=(a:Slot,b:Slot)=>a.id!==b.id&&a.maquina_id===b.maquina_id&&new Date(a.data_hora_inicio).toDateString()===new Date(b.data_hora_inicio).toDateString()&&['planejada','confirmada'].includes(a.status)&&['planejada','confirmada'].includes(b.status)
 const position=(slot:Slot)=>{
  const s=Math.max(startDay(start).getTime(),new Date(slot.data_hora_inicio).getTime()),e=Math.min(new Date(end.getTime()+DAY).getTime(),new Date(slot.data_hora_fim).getTime())
  if(e<=s)return null
  if(scale==='hora')return {left:(s-startDay(start).getTime())/3600000*38,width:Math.max(25,(e-s)/3600000*38-3)}
  const day=new Date(s);day.setHours(0,0,0,0);const index=Math.floor((day.getTime()-startDay(start).getTime())/DAY)
  const min=scale==='turno'?startMin:0,max=scale==='turno'?endMin:1440,base=day.getTime()+min*60000,range=(max-min)*60000
  return {left:index*dayWidth+Math.max(0,(s-base)/range)*dayWidth,width:Math.max(24,(e-s)/range*dayWidth-3)}
 }
 async function drop(target:Slot){
  if(!canEdit){setError('Seu perfil possui somente consulta; reordenação exige pcp.editar e production.update.');setDragId('');return}
  if(!dragId||dragId===target.id)return
  const source=slots.find(s=>s.id===dragId);setDragId('')
  if(!source)return
  if(!canSwap(source,target)){setError('A RPC atual só permite trocar OPs planejadas/confirmadas da mesma máquina e do mesmo dia. Não permite mudar máquina ou editar livremente o horário.');return}
  setBusy(true);setError('');setNotice('')
  try{const r=await supabase.rpc('erp_pcp_reordenar_agenda_maquinas',{p_agenda_id:source.id,p_vizinha_id:target.id});if(r.error)throw r.error;setNotice('Troca de sequência confirmada pela RPC transacional.');await load()}catch(e){setError(errorMessage(e))}finally{setBusy(false)}
 }
 return <main className="erp-horizontal-workspace pcp-modern-page pcp-hosted-by-synqra min-w-0 space-y-3 p-3 md:p-4">
  <section className="rounded-xl border border-[#d3e3ea] bg-white p-3">
   <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-[10px] font-black uppercase tracking-[.14em] text-[#2d8db8]">PCP · Planejamento industrial</p><h1 className="text-lg font-black text-[#123b50]">Programação de Produção · Gantt</h1></div><button type="button" onClick={()=>void load()} disabled={busy} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#123b50] px-3 text-xs font-bold text-white disabled:opacity-50"><RefreshCw size={14}/>{busy?'Atualizando':'Atualizar'}</button></div>
   <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-5">
    <label className="text-[10px] font-bold uppercase text-slate-600">Período · início<input type="date" value={iso(start)} max={iso(end)} onChange={e=>setStart(new Date(e.target.value+'T00:00:00'))} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-2 text-xs"/></label>
    <label className="text-[10px] font-bold uppercase text-slate-600">Período · fim<input type="date" value={iso(end)} min={iso(start)} onChange={e=>setEnd(new Date(e.target.value+'T00:00:00'))} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-2 text-xs"/></label>
    <label className="text-[10px] font-bold uppercase text-slate-600">Máquina / setor<select value={machineId} onChange={e=>setMachineId(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-2 text-xs"><option value="TODAS">Todas as máquinas / setores</option>{Array.from(new Set(machines.map(m=>m.setor).filter((x):x is string=>Boolean(x)))).map(sector=><option key={"SETOR:"+sector} value={"SETOR:"+sector}>Setor · {sector}</option>)}{machines.map(m=><option key={m.id} value={m.id}>{m.codigo} · {m.nome}</option>)}</select></label>
    <label className="text-[10px] font-bold uppercase text-slate-600">Visualização<select value={scale} onChange={e=>setScale(e.target.value as Scale)} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-2 text-xs"><option value="hora">Hora</option><option value="turno">Turno / jornada</option><option value="dia">Dia</option></select></label>
    <label className="flex min-h-10 items-center gap-2 self-end rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700"><input type="checkbox" checked={hideDone} onChange={e=>setHideDone(e.target.checked)} className="h-4 w-4"/>Ocultar concluídas</label>
   </div>
   {calendar&&<p className="mt-2 text-[10px] text-slate-500">Calendário: {calendar.dias_trabalho.join(', ')} · jornada {shiftStart.slice(0,5)}–{shiftEnd.slice(0,5)}. Turno representa a jornada diária cadastrada, pois a agenda não possui associação a turnos individuais.</p>}
  </section>
  {error&&<div role="alert" className="flex items-start gap-2 rounded-lg border border-rose-300 bg-rose-50 p-3 text-xs text-rose-800"><AlertTriangle size={15}/>{error}</div>}
  {notice&&<div role="status" className="rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-xs text-emerald-800">{notice}</div>}
  {busy&&<div role="status" className="rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-600">Consultando agenda real no Supabase…</div>}
  <section className="overflow-hidden rounded-xl border border-[#d3e3ea] bg-white">
   <div className="flex flex-wrap gap-3 border-b border-slate-200 px-3 py-2 text-[10px] font-semibold text-slate-600"><span>Azul: planejada/confirmada</span><span>Verde: em execução</span><span>Vermelho: OP atrasada</span><span className="rounded bg-[#e6a34a] px-1 text-white">Setup</span><span className="ml-auto">{canEdit?'Arraste um bloco sobre outro para trocar a sequência permitida':'Somente consulta · reordenação desabilitada'}</span></div>
   <div className="grid min-w-0 grid-cols-[130px_minmax(0,1fr)] md:grid-cols-[210px_minmax(0,1fr)]">
    <div className="border-r border-slate-200 bg-slate-50"><div className="flex items-end border-b border-slate-200 px-3 pb-2 text-[10px] font-black uppercase text-slate-500" style={{height:scale==="hora"?82:58}}>Máquinas</div>{visibleMachines.map(m=><div key={m.id} className="flex h-16 flex-col justify-center border-b border-slate-100 px-2 md:px-3"><strong className="truncate text-[11px] text-[#123b50]">{m.codigo}</strong><span className="truncate text-[10px] text-slate-500">{m.nome}</span></div>)}{!visibleMachines.length&&<div className="p-4 text-xs text-slate-500">Nenhuma máquina ativa.</div>}</div>
    <div className="overflow-x-auto"><div style={{width:totalWidth,minWidth:'100%'}}>
     <div className="flex h-[58px] border-b border-slate-200 bg-slate-50">{days.map(d=><div key={iso(d)} style={{width:dayWidth}} className="shrink-0 border-r border-slate-200 px-2 pt-2 text-[10px] font-bold text-[#123b50]"><div>{d.toLocaleDateString('pt-BR',{weekday:'short',day:'2-digit',month:'2-digit'})}</div><div className="mt-1 font-normal text-slate-500">{scale==='hora'?'00h–24h':scale==='turno'?shiftStart.slice(0,5)+'–'+shiftEnd.slice(0,5):'Dia completo'}</div></div>)}</div>
     {scale==='hora'&&<div className="flex h-6 border-b border-slate-200 bg-white">{days.map(d=><div key={'hours-'+iso(d)} style={{width:dayWidth}} className="flex shrink-0 border-r border-slate-200">{Array.from({length:24},(_,hour)=><span key={hour} style={{width:38}} className="shrink-0 border-r border-slate-100 pt-1 text-center text-[8px] text-slate-500">{String(hour).padStart(2,'0')}</span>)}</div>)}</div>}
     {scale==='hora'&&<div className="flex h-6 border-b border-slate-200 bg-white">{days.map(d=><div key={'hours-'+iso(d)} style={{width:dayWidth}} className="flex shrink-0 border-r border-slate-200">{Array.from({length:24},(_,hour)=><span key={hour} style={{width:38}} className="shrink-0 border-r border-slate-100 pt-1 text-center text-[8px] text-slate-500">{String(hour).padStart(2,'0')}</span>)}</div>)}</div>}
     {visibleMachines.map(machine=><div key={machine.id} className="relative h-16 border-b border-slate-100" style={{width:totalWidth,backgroundImage:'linear-gradient(to right,#d3e3ea 1px,transparent 1px)',backgroundSize:(scale==='hora'?38:dayWidth)+'px 100%'}}>
      {visibleSetups.filter(x=>x.maquina_id===machine.id&&x.inicio_setup_em).map(setup=>{const setupSlot:Slot={id:setup.id,maquina_id:setup.maquina_id,ordem_producao_id:setup.ordem_producao_id,molde_id:setup.molde_proximo_id,quantidade_programada:0,lote_producao:null,data_hora_inicio:setup.inicio_setup_em as string,data_hora_fim:setup.fim_setup_em??new Date().toISOString(),status:'setup'};const pos=position(setupSlot);if(!pos)return null;const order=orderMap.get(setup.ordem_producao_id),oldMold=setup.molde_anterior_id?moldMap.get(setup.molde_anterior_id):undefined,nextMold=moldMap.get(setup.molde_proximo_id);return <div key={'setup-'+setup.id} title={'SETUP · OP-'+(order?.numero_op??'—')+' · '+(oldMold?.codigo??'sem molde anterior')+' → '+(nextMold?.codigo??'molde seguinte')+' · '+setup.status} className="absolute top-1 flex h-6 items-center overflow-hidden rounded border border-[#b87916] bg-[#e6a34a] px-1 text-white shadow-sm" style={{left:pos.left,width:pos.width,minWidth:22}}><strong className="truncate text-[9px]">SETUP · OP-{order?.numero_op??'—'}</strong></div>})}
       {(byMachine.get(machine.id)??[]).map(slot=>{const pos=position(slot);if(!pos)return null;const order=orderMap.get(slot.ordem_producao_id),product=order?.produto_id?productMap.get(order.produto_id):undefined,mold=slot.molde_id?moldMap.get(slot.molde_id):undefined,operation=order?.ficha_id?operationMap.get(order.ficha_id+':'+slot.maquina_id):undefined,due=order?.prazo_entrega||order?.data_prevista;const late=Boolean(due&&!closed.has(order?.status.toLowerCase()??'')&&new Date(due+'T23:59:59').getTime()<new Date(slot.data_hora_fim).getTime());const tone=late?'bg-[#d65b61]':slot.status==='em_execucao'?'bg-[#3a9d78]':'bg-[#2d8db8]';return <div key={slot.id} draggable={canEdit&&['planejada','confirmada'].includes(slot.status)} onDragStart={e=>{setDragId(slot.id);e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',slot.id)}} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();void drop(slot)}} title={'OP-'+(order?.numero_op??'—')+' · '+(product?.nome??'Produto não vinculado')+' · '+(mold?.codigo??'Molde não vinculado')+' · '+slot.data_hora_inicio+' – '+slot.data_hora_fim} className={'absolute top-2 flex h-12 cursor-grab flex-col justify-center overflow-hidden rounded-md px-2 text-white shadow-sm '+tone+(dragId===slot.id?' opacity-40':'')} style={{left:pos.left,width:pos.width,minWidth:26}}><strong className="truncate text-[10px]">OP-{order?.numero_op??'—'} · {fmt(Number(slot.quantidade_programada))} un</strong><span className="truncate text-[9px]">{product?.codigo??'—'}{mold?' · Molde '+mold.codigo:''}{operation?' · Seq '+operation.sequencia+' '+operation.operacao:''}</span></div>})}
     </div>)}
    </div></div>
   </div>
   <div className="border-t border-slate-200 px-3 py-2 text-[10px] text-slate-500">Setup vem dos registros reais de erp_trocas_molde_setup. A ficha técnica informa sequência por operação (erp_ficha_operacoes.sequencia), mas não há vínculo de dependência entre OPs na agenda. A RPC troca apenas intervalos planejados/confirmados da mesma máquina e do mesmo dia.</div>
  </section>
  <section className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
   <article className="rounded-xl border border-[#d3e3ea] bg-white p-3"><p className="text-[10px] font-bold uppercase text-slate-500">Utilização total</p><strong className="mt-1 block text-xl text-[#123b50]">{utilization===null?'—':fmt(utilization)+'%'}</strong><span className="text-[10px] text-slate-500">{fmt(allocated)} h / {fmt(capacity)} h disponíveis</span></article>
   <article className="rounded-xl border border-[#d3e3ea] bg-white p-3"><p className="text-[10px] font-bold uppercase text-slate-500">OPs em atraso</p><strong className="mt-1 block text-xl text-[#d65b61]">{lateOrders}</strong><span className="text-[10px] text-slate-500">Prazo vencido com agenda ativa</span></article>
   <article className="rounded-xl border border-[#d3e3ea] bg-white p-3"><p className="text-[10px] font-bold uppercase text-slate-500">Gargalos · Top 3</p>{bottlenecks.length?bottlenecks.map(x=><span key={x.machine.id} className="block truncate text-[10px] font-semibold text-[#123b50]">{x.machine.codigo}: {fmt(x.occupancy)}% · {fmt(x.load)} h</span>):<span className="text-xs text-slate-500">Sem capacidade cadastrada nas máquinas</span>}</article>
   <article className="rounded-xl border border-[#d3e3ea] bg-white p-3"><p className="text-[10px] font-bold uppercase text-slate-500">Carga média</p><strong className="mt-1 block text-xl text-[#123b50]">{fmt(average)} h</strong><span className="text-[10px] text-slate-500">Horas por máquina no período</span></article>
  </section>
  <p className="text-[10px] text-slate-500"><CalendarDays size={12} className="mr-1 inline"/>Empresa {company?company.slice(0,8)+'…':'—'} · isolamento por empresa e RLS. <Clock3 size={12} className="ml-2 mr-1 inline"/>Carga inclui agenda e setups reais, sem dupla contagem de intervalos sobrepostos. Capacidade usa os campos cadastrados por máquina e os dias úteis do calendário.</p>
 </main>
}
