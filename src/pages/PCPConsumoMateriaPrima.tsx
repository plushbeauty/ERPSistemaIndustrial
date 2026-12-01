import { useEffect,useMemo,useState } from 'react'
import { AlertTriangle,Barcode,Factory,RefreshCw,ScanLine,ShieldCheck } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
type OP={id:string;numero_op:string;produto_id:string|null;status:string;ficha_id:string|null;maquina_id:string|null;quantidade:number|null}
type Machine={id:string;codigo:string;nome:string;status:string|null}
type Product={id:string;codigo:string;nome:string;unidade:string|null}
type Bom={componente_id:string;quantidade:number;unidade_medida:string|null;vigente:boolean|null}
type Lot={id:string;produto_id:string;lote:string;tipo:'recebimento'|'producao';saldo:number;qualidade:string}
type Address={endereco_id:string;saldo:number}
type AddressRow={endereco_id:string;quantidade_disponivel:number|string}
type OutputLot={id:string;lote_interno:string;produto_id:string}
const field='h-9 w-full rounded-md border border-[#C9DCE5] bg-white px-3 text-xs text-[#123B50] outline-none focus:border-[#2D8DB8]'
const btn='inline-flex h-9 items-center justify-center gap-2 rounded-md px-3 text-xs font-bold disabled:opacity-40'
const fmt=(n:number)=>Number(n||0).toLocaleString('pt-BR',{maximumFractionDigits:3})
export default function PCPConsumoMateriaPrima(){
 const [ops,setOps]=useState<OP[]>([]),[machines,setMachines]=useState<Machine[]>([]),[products,setProducts]=useState<Record<string,Product>>({})
 const [bom,setBom]=useState<Bom[]>([]),[outputLots,setOutputLots]=useState<OutputLot[]>([])
 const [opId,setOpId]=useState(''),[machineId,setMachineId]=useState(''),[outputLotId,setOutputLotId]=useState('')
 const [scan,setScan]=useState(''),[lot,setLot]=useState<Lot|null>(null),[addresses,setAddresses]=useState<Address[]>([]),[addressId,setAddressId]=useState('')
 const [quantity,setQuantity]=useState(''),[note,setNote]=useState(''),[loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('')
 const op=ops.find(x=>x.id===opId),bomIds=useMemo(()=>new Set(bom.filter(x=>x.vigente!==false).map(x=>x.componente_id)),[bom])
 const machine=machines.find(x=>x.id===machineId),material=lot?products[lot.produto_id]:undefined
 useEffect(()=>{void(async()=>{setLoading(true);try{
  const [o,m]=await Promise.all([supabase.from('erp_ordens_producao').select('id,numero_op,produto_id,status,ficha_id,maquina_id,quantidade').not('status','in','("ENCERRADA","CANCELADA")').order('criado_em',{ascending:false}).limit(200),supabase.from('erp_maquinas').select('id,codigo,nome,status').eq('ativo',true).order('codigo')])
  if(o.error)throw o.error;if(m.error)throw m.error
  setOps((o.data??[]) as OP[]);setMachines((m.data??[]) as Machine[])
  const ids=[...new Set(((o.data??[]) as OP[]).map((x:OP)=>x.produto_id).filter(Boolean))]
  if(ids.length){const p=await supabase.from('erp_produtos').select('id,codigo,nome,unidade').in('id',ids);if(p.error)throw p.error;setProducts(Object.fromEntries((p.data??[]).map((x:Product)=>[x.id,x])))}
 }catch(e){setError(e instanceof Error?e.message:'Falha ao carregar OPs e máquinas.')}finally{setLoading(false)}})()},[])
 useEffect(()=>{void(async()=>{setBom([]);setOutputLots([]);setOutputLotId('');if(!op)return
  if(op.ficha_id){const b=await supabase.from('erp_ficha_itens').select('componente_id,quantidade,unidade_medida,vigente').eq('ficha_id',op.ficha_id).eq('vigente',true).order('sequencia');if(b.error){setError(b.error.message);return}setBom((b.data??[]) as Bom[]);const componentIds=[...new Set(((b.data??[]) as Bom[]).map((x:Bom)=>x.componente_id))];if(componentIds.length){const cp=await supabase.from('erp_produtos').select('id,codigo,nome,unidade').in('id',componentIds);if(cp.error){setError(cp.error.message);return}setProducts(prev=>({...prev,...Object.fromEntries((cp.data??[]).map((x:Product)=>[x.id,x]))}))}}
  const l=await supabase.from('erp_estoque_lotes').select('id,lote_interno,produto_id').eq('ordem_producao_id',op.id).order('created_at',{ascending:false});if(l.error){setError(l.error.message);return}setOutputLots(l.data??[])
  setMachineId(op.maquina_id??'')
 })()},[op])
 const findLot=async()=>{const code=scan.trim();if(!code)return;setError('');setNotice('');setLot(null);setAddresses([]);setAddressId('')
  try{const [r,p]=await Promise.all([supabase.from('erp_estoque_lotes_rastreabilidade').select('id,produto_id,lote_fornecedor,quantidade_disponivel,status_qualidade').eq('lote_fornecedor',code).maybeSingle(),supabase.from('erp_estoque_lotes').select('id,produto_id,lote_interno,quantidade_disponivel,status_inspecao').eq('lote_interno',code).maybeSingle()])
   if(r.error)throw r.error;if(p.error)throw p.error
   const found:Lot|null=r.data?{id:r.data.id,produto_id:r.data.produto_id,lote:r.data.lote_fornecedor,tipo:'recebimento',saldo:Number(r.data.quantidade_disponivel),qualidade:r.data.status_qualidade}:p.data?{id:p.data.id,produto_id:p.data.produto_id,lote:p.data.lote_interno,tipo:'producao',saldo:Number(p.data.quantidade_disponivel),qualidade:p.data.status_inspecao}:null
   if(!found){setError('Lote não localizado. Leia o lote interno ou o lote do fornecedor impresso na etiqueta.');return}setLot(found)
   const prod=await supabase.from('erp_produtos').select('id,codigo,nome,unidade').eq('id',found.produto_id).maybeSingle<Product>();if(prod.error)throw prod.error;if(prod.data)setProducts(v=>({...v,[prod.data!.id]:prod.data!}))
   const a=await supabase.from('erp_estoque_lote_enderecos').select('endereco_id,quantidade_disponivel').eq('lote_id',found.id).eq('lote_tipo',found.tipo).gt('quantidade_disponivel',0).order('quantidade_disponivel',{ascending:false});if(a.error)throw a.error
   const rows=((a.data??[]) as AddressRow[]).map((x:AddressRow)=>({endereco_id:x.endereco_id,saldo:Number(x.quantidade_disponivel)}));setAddresses(rows);setAddressId(rows[0]?.endereco_id??'')
   setNotice('Lote identificado. O servidor ainda validará qualidade, BOM, reserva, saldo e endereço.')
  }catch(e){setError(e instanceof Error?e.message:'Falha ao localizar o lote.')}
 }
 const confirm=async()=>{if(!op||!outputLotId||!lot||!addressId||Number(quantity)<=0){setError('Informe OP, lote de saída, lote de matéria-prima, endereço e quantidade válida.');return}
  if(!bomIds.has(lot.produto_id)){setError('O material escaneado não consta na ficha técnica ativa desta OP.');return}
  if(!['APROVADO','LIBERADO'].includes((lot.qualidade||'').toUpperCase())){setError('Lote bloqueado: qualidade não está APROVADO/LIBERADO.');return}
  setSaving(true);setError('');setNotice('');try{const r=await supabase.rpc('erp_registrar_consumo_lote_producao_endereco_v2',{p_ordem_producao_id:op.id,p_lote_acabado_id:outputLotId,p_lote_insumo_id:lot.id,p_quantidade:Number(quantity),p_endereco_id:addressId,p_observacao:note||'Consumo apontado por leitura de lote na máquina'});if(r.error)throw r.error;setNotice('Consumo confirmado. Genealogia e movimento registrados. Registro: '+String(r.data));setScan('');setLot(null);setAddresses([]);setQuantity('');setNote('')}catch(e){setError(e instanceof Error?e.message:'A transação foi recusada pelo servidor.')}finally{setSaving(false)}
 }
 return <main className="mx-auto w-full max-w-[1500px] space-y-3 p-3" data-synqra-density="30px">
  <header className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#D3E3EA] bg-white px-4 py-3"><div><div className="text-[10px] font-bold uppercase tracking-[.16em] text-[#2D8DB8]">Chão de Fábrica · Consumo de materiais</div><h1 className="text-base font-black text-[#123B50]">Apontamento de Consumo de Matéria-Prima na Máquina</h1><p className="text-[11px] text-slate-500">OP, máquina, ficha técnica, leitura de lote e baixa rastreada.</p></div><button className={btn+' border border-[#D3E3EA] bg-white text-[#123B50]'} onClick={()=>location.reload()}><RefreshCw size={14}/> Atualizar</button></header>
  {error&&<div role="alert" className="rounded-md border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"><AlertTriangle size={14} className="mr-2 inline"/>{error}</div>}{notice&&<div role="status" className="rounded-md border border-sky-200 bg-sky-50 p-3 text-xs text-sky-900">{notice}</div>}
  <section className="grid grid-cols-1 gap-3 lg:grid-cols-3">
   <label className="rounded-lg border border-[#D3E3EA] bg-white p-3 text-[10px] font-bold text-slate-600">ORDEM DE PRODUÇÃO<select className={field+' mt-1'} value={opId} onChange={e=>{setOpId(e.target.value);setLot(null)}}><option value="">Selecione a OP</option>{ops.map(x=><option key={x.id} value={x.id}>{x.numero_op} · {x.status}</option>)}</select></label>
   <label className="rounded-lg border border-[#D3E3EA] bg-white p-3 text-[10px] font-bold text-slate-600">MÁQUINA<select className={field+' mt-1'} value={op?.maquina_id??''} disabled><option value="">{opId?'OP sem máquina vinculada':'Selecione primeiro a OP'}</option>{machines.map(x=><option key={x.id} value={x.id}>{x.codigo} · {x.nome}</option>)}</select></label>
   <label className="rounded-lg border border-[#D3E3EA] bg-white p-3 text-[10px] font-bold text-slate-600">LOTE PRODUZIDO / SAÍDA<select className={field+' mt-1'} value={outputLotId} onChange={e=>setOutputLotId(e.target.value)}><option value="">Selecione lote vinculado à OP</option>{outputLots.map((x:OutputLot)=><option key={x.id} value={x.id}>{x.lote_interno} · {products[x.produto_id]?.codigo??x.produto_id}</option>)}</select></label>
  </section>
  <section className="grid grid-cols-1 gap-3 xl:grid-cols-2">
   <article className="rounded-lg border border-[#D3E3EA] bg-white p-3"><h2 className="mb-2 flex items-center gap-2 text-sm font-black text-[#123B50]"><ScanLine size={16}/> Leitura da matéria-prima</h2><div className="flex gap-2"><input className={field+' min-w-0 flex-1 font-mono'} value={scan} onChange={e=>setScan(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();void findLot()}}} placeholder="Leia o código do lote / saco e pressione Enter"/><button className={btn+' bg-[#123B50] text-white'} onClick={()=>void findLot()}><Barcode size={14}/> Ler lote</button></div>
   {lot&&<div className="mt-3 rounded-md border border-[#B9D8E4] bg-[#F4FBFD] p-3 text-xs"><div className="flex justify-between gap-2"><strong>{lot.lote}</strong><b>{lot.qualidade||'SEM STATUS'}</b></div><div className="mt-2 grid grid-cols-2 gap-2"><div>Material<br/><b>{material?.codigo} · {material?.nome}</b></div><div>Saldo disponível<br/><b>{fmt(lot.saldo)} {material?.unidade||''}</b></div><div>Origem<br/><b>{lot.tipo==='recebimento'?'Fornecedor':'Produção'}</b></div><div>BOM ativa<br/><b>{bomIds.has(lot.produto_id)?'Componente válido':'Não consta na BOM'}</b></div></div></div>}
   <label className="mt-3 block text-[10px] font-bold text-slate-600">Endereço com saldo<select className={field+' mt-1'} value={addressId} onChange={e=>setAddressId(e.target.value)}><option value="">Selecione</option>{addresses.map(a=><option key={a.endereco_id} value={a.endereco_id}>{a.endereco_id} · {fmt(a.saldo)}</option>)}</select></label>
   </article>
   <article className="rounded-lg border border-[#D3E3EA] bg-white p-3"><h2 className="mb-3 flex items-center gap-2 text-sm font-black text-[#123B50]"><Factory size={16}/> Conferência do consumo</h2><div className="grid grid-cols-2 gap-2 text-xs"><div className="rounded bg-[#F4FBFD] p-2">OP<br/><b>{op?.numero_op||'—'}</b></div><div className="rounded bg-[#F4FBFD] p-2">Máquina<br/><b>{machine?.codigo||'—'}</b></div><div className="rounded bg-[#F4FBFD] p-2">Produto OP<br/><b>{op?.produto_id?products[op.produto_id]?.nome||op.produto_id:'—'}</b></div><div className="rounded bg-[#F4FBFD] p-2">Lote saída<br/><b>{outputLots.find((x:OutputLot)=>x.id===outputLotId)?.lote_interno||'—'}</b></div></div>
   <label className="mt-3 block text-[10px] font-bold text-slate-600">Quantidade consumida<input className={field+' mt-1'} type="number" min="0.0001" step="0.0001" value={quantity} onChange={e=>setQuantity(e.target.value)}/></label><label className="mt-2 block text-[10px] font-bold text-slate-600">Observações<textarea className={field+' mt-1 h-16 py-2'} value={note} onChange={e=>setNote(e.target.value)}/></label>
   <button disabled={saving||!op||!outputLotId||!lot||!addressId||!quantity||!bomIds.has(lot?.produto_id||'')||!['APROVADO','LIBERADO'].includes(lot?.qualidade?.toUpperCase()||'')} onClick={()=>void confirm()} className={btn+' mt-3 w-full bg-[#123B50] text-white'}><ShieldCheck size={14}/>{saving?'Confirmando...':'Confirmar consumo rastreado'}</button><p className="mt-2 text-[10px] text-slate-500">RPC valida empresa, OP, qualidade, BOM, reserva, saldo e endereço; registra genealogia e movimento em transação.</p>
   </article>
  </section>
  <section className="rounded-lg border border-[#D3E3EA] bg-white p-3"><h2 className="mb-2 text-sm font-black text-[#123B50]">Materiais previstos na ficha técnica</h2><div className="overflow-x-auto"><table className="w-full min-w-[480px] text-left text-xs"><thead className="bg-[#EAF4F8] text-[10px] uppercase"><tr><th className="p-2">Código</th><th className="p-2">Componente</th><th className="p-2 text-right">Qtd. BOM</th><th className="p-2 text-right">Previsto na OP</th><th className="p-2">Unidade</th></tr></thead><tbody>{bom.map(b=><tr key={b.componente_id} className="border-t border-slate-100"><td className="p-2">{products[b.componente_id]?.codigo||'—'}</td><td className="p-2">{products[b.componente_id]?.nome||b.componente_id}</td><td className="p-2 text-right">{fmt(Number(b.quantidade))}</td><td className="p-2 text-right">{fmt(Number(b.quantidade)*Number(op?.quantidade??0))}</td><td className="p-2">{b.unidade_medida||'—'}</td></tr>)}{!bom.length&&<tr><td colSpan={5} className="p-5 text-center text-slate-500">{loading?'Carregando...':'Selecione OP com ficha técnica ativa.'}</td></tr>}</tbody></table></div></section>
 </main>
}
