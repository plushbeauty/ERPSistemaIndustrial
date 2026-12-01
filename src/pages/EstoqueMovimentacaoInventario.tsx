import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle, ArrowLeftRight, Barcode, ClipboardList, PackageCheck, RefreshCw, ScanLine, Search, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'

type Product = { id:string; codigo:string; codigo_barras:string|null; nome:string; unidade:string|null }
type Position = { id:string; produto_id:string; lote_id:string|null; lote_tipo:string|null; endereco_id:string|null; quantidade_sistema_congelada:number; contagem_1:number|null; contagem_2:number|null; variancia:number|null; ajustado:boolean }
type Inventory = { id:string; status:string; observacao:string|null; iniciado_em:string }
const field='h-9 w-full rounded-md border border-[#C9DCE5] bg-white px-3 text-xs text-[#123B50] outline-none focus:border-[#2D8DB8] focus:ring-2 focus:ring-[#2D8DB8]/15'
const btn='inline-flex h-9 items-center justify-center gap-2 rounded-md px-3 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-40'
const fmt=(n:number)=>Number(n||0).toLocaleString('pt-BR',{maximumFractionDigits:3})
export default function EstoqueMovimentacaoInventario(){
 const [mode,setMode]=useState<'transferencia'|'inventario'|'separacao'>('inventario')
 const [scan,setScan]=useState('')
 const [product,setProduct]=useState<Product|null>(null)
 const [inventory,setInventory]=useState<Inventory|null>(null)
 const [positions,setPositions]=useState<Position[]>([])
 const [products,setProducts]=useState<Record<string,Product>>({})
 const [selected,setSelected]=useState<Position|null>(null)
 const [originCode,setOriginCode]=useState('')
 const [destinationCode,setDestinationCode]=useState('')
 const [origin,setOrigin]=useState<{id:string;codigo:string;nome:string}|null>(null)
 const [destination,setDestination]=useState<{id:string;codigo:string;nome:string}|null>(null)
 const [transferQty,setTransferQty]=useState('')
 const [count,setCount]=useState('')
 const [reason,setReason]=useState('')
 const [loading,setLoading]=useState(false)
 const [saving,setSaving]=useState(false)
 const [error,setError]=useState('')
 const [notice,setNotice]=useState('')
 const inputRef=useRef<HTMLInputElement>(null)
 const load=useCallback(async()=>{
  setLoading(true);setError('')
  try{
   const inv=await supabase.from('erp_estoque_inventarios').select('id,status,observacao,iniciado_em').eq('status','aberto').order('iniciado_em',{ascending:false}).limit(1).maybeSingle<Inventory>()
   if(inv.error)throw inv.error
   setInventory(inv.data??null)
   if(inv.data){
    const pos=await supabase.from('erp_estoque_inventario_posicoes').select('id,produto_id,lote_id,lote_tipo,endereco_id,quantidade_sistema_congelada,contagem_1,contagem_2,variancia,ajustado').eq('inventario_id',inv.data.id).order('created_at')
    if(pos.error)throw pos.error
    const rows=(pos.data??[]) as Position[];setPositions(rows)
    const ids=[...new Set(rows.map(x=>x.produto_id))]
    if(ids.length){const pr=await supabase.from('erp_produtos').select('id,codigo,codigo_barras,nome,unidade').in('id',ids);if(pr.error)throw pr.error;setProducts(Object.fromEntries((pr.data??[]).map((x:Product)=>[x.id,x])))}
   }else{setPositions([]);setProducts({})}
  }catch(e){setError(e instanceof Error?e.message:'Falha ao carregar inventário.')}
  finally{setLoading(false)}
 },[])
 useEffect(()=>{void load();inputRef.current?.focus()},[load])
 const completed=positions.filter(p=>p.contagem_1!==null||p.contagem_2!==null).length
 const scanProduct=async()=>{
  const code=scan.trim();if(!code)return
  setError('');setNotice('')
  const bySku=await supabase.from('erp_produtos').select('id,codigo,codigo_barras,nome,unidade').eq('codigo',code).limit(1).maybeSingle<Product>()
  if(bySku.error){setError(bySku.error.message);return}
  const q=bySku.data?bySku:await supabase.from('erp_produtos').select('id,codigo,codigo_barras,nome,unidade').eq('codigo_barras',code).limit(1).maybeSingle<Product>()
  if(q.error){setError(q.error.message);return}
  if(!q.data){setProduct(null);setError('Produto não localizado pelo código/SKU ou código de barras.');return}
  setProduct(q.data)
  const pos=positions.find(p=>p.produto_id===q.data!.id&&!p.ajustado)
  if(pos){setSelected(pos);setCount(String(pos.contagem_1??''));setNotice('Produto localizado no inventário aberto. Informe a contagem física.')}
  else setNotice('Produto localizado. Não há posição aberta deste produto no inventário atual.')
 }
 const startInventory=async()=>{
  setSaving(true);setError('');setNotice('')
  try{
   const r=await supabase.rpc('erp_estoque_inventario_iniciar_v3',{p_escopo_tipo:'geral',p_observacao:'Inventário físico iniciado pelo leitor de código de barras',p_limite_critico_quantidade:10,p_limite_critico_percentual:10})
   if(r.error)throw r.error
   setNotice('Inventário físico aberto. Posições congeladas pelo servidor.');await load()
  }catch(e){setError(e instanceof Error?e.message:'Não foi possível iniciar o inventário.')}
  finally{setSaving(false)}
 }
 const approveAndAdjust=async()=>{
  if(!inventory||!selected||reason.trim().length<10){setError('Informe justificativa com pelo menos 10 caracteres.');return}
  setSaving(true);setError('');setNotice('')
  try{
   const approval=await supabase.rpc('erp_estoque_inventario_aprovar_v3',{p_inventario_id:inventory.id,p_posicao_id:selected.id,p_justificativa:reason.trim()})
   if(approval.error)throw approval.error
   if(approval.data){const applied=await supabase.rpc('erp_estoque_inventario_aplicar_ajuste_v3',{p_inventario_id:inventory.id,p_posicao_id:selected.id});if(applied.error)throw applied.error;setNotice('Divergência aprovada e ajuste aplicado pelo servidor. Movimento: '+String(applied.data))}
   else setNotice('Contagem conferida sem divergência. Posição finalizada pelo servidor.')
   setSelected(null);setProduct(null);setScan('');setCount('');setReason('');await load()
  }catch(e){setError(e instanceof Error?e.message:'Falha na aprovação/aplicação do ajuste.')}
  finally{setSaving(false)}
 }
 const resolveLocation=async(code:string,kind:'origin'|'destination')=>{
  const value=code.trim();if(!value)return
  setError('');const result=await supabase.from('erp_estoque_localizacoes').select('id,codigo,nome').eq('codigo',value).eq('ativo',true).maybeSingle()
  if(result.error){setError(result.error.message);return}
  if(!result.data){setError('Endereço não localizado ou inativo.');return}
  const item={id:result.data.id,codigo:result.data.codigo,nome:result.data.nome}
  if(kind==='origin')setOrigin(item);else setDestination(item)
  setNotice('Endereço identificado: '+item.codigo+' · '+item.nome)
 }
 const saveCount=async()=>{
  if(!inventory||!selected||count===''||!Number.isFinite(Number(count))||Number(count)<0){setError('Selecione uma posição e informe uma contagem válida.');return}
  setSaving(true);setError('');setNotice('')
  try{
   const number=selected.contagem_1===null?1:2
   await supabase.rpc('erp_estoque_inventario_contar_v3',{p_inventario_id:inventory.id,p_posicao_id:selected.id,p_quantidade:Number(count),p_numero_contagem:number}).then(({error})=>{if(error)throw error})
   setNotice(number===1?'Primeira contagem registrada. Divergências exigem segunda contagem e aprovação.':'Segunda contagem registrada; ajuste continua sujeito à aprovação.');
   setSelected(null);setProduct(null);setScan('');setCount('');await load();inputRef.current?.focus()
  }catch(e){setError(e instanceof Error?e.message:'Falha ao registrar contagem.')}
  finally{setSaving(false)}
 }
 const selectedName=selected?products[selected.produto_id]?.nome??'Produto':product?.nome??'—'
 const diff=selected&&count!==''?Number(count)-Number(selected.quantidade_sistema_congelada):null
 const queue=useMemo(()=>positions.filter(p=>!p.ajustado),[positions])
 return <main className="mx-auto w-full max-w-[1500px] space-y-3 p-3" data-synqra-density="30px">
  <header className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#D3E3EA] bg-white px-4 py-3">
   <div><div className="text-[10px] font-bold uppercase tracking-[.16em] text-[#2D8DB8]">Estoque · Operação física</div><h1 className="text-base font-black text-[#123B50]">Movimentação & Inventário Físico</h1><p className="text-[11px] text-slate-500">Leitura de produto, lote, contagem e rastreabilidade com validação no servidor.</p></div>
   <button className={btn+' border border-[#D3E3EA] bg-white text-[#123B50]'} onClick={()=>void load()}><RefreshCw size={14}/> Atualizar</button>
  </header>
  <section className="grid grid-cols-1 gap-2 md:grid-cols-3">
   {[{id:'transferencia',title:'Transferência',desc:'Origem, destino e movimentação de endereço',icon:ArrowLeftRight},{id:'inventario',title:'Inventário físico',desc:'Contagem por produto, lote e endereço',icon:ClipboardList},{id:'separacao',title:'Separação de OP',desc:'Separação de material com rastreabilidade',icon:PackageCheck}].map(x=>{const I=x.icon;return <button key={x.id} onClick={()=>setMode(x.id as typeof mode)} className={'rounded-lg border p-3 text-left '+(mode===x.id?'border-[#2D8DB8] bg-[#EAF4F8] ring-1 ring-[#2D8DB8]':'border-[#D3E3EA] bg-white')}><span className="flex items-center gap-2 text-xs font-black text-[#123B50]"><I size={16}/>{x.title}</span><span className="mt-1 block text-[10px] text-slate-500">{x.desc}</span></button>})}
  </section>
  <section className="rounded-lg border border-[#D3E3EA] bg-white p-3">
   <div className="mb-2 flex items-center gap-2 text-xs font-black text-[#123B50]"><ScanLine size={16}/> LEITOR DE CÓDIGO DE BARRAS</div>
   <div className="flex flex-col gap-2 sm:flex-row"><input ref={inputRef} className={field+' min-w-0 flex-1 font-mono'} value={scan} onChange={e=>setScan(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();void scanProduct()}}} placeholder="Leia ou digite o código de barras / SKU e pressione Enter"/><button className={btn+' bg-[#123B50] text-white'} onClick={()=>void scanProduct()}><Search size={14}/> Localizar</button><button className={btn+' border border-[#D3E3EA] bg-white text-[#123B50]'} onClick={()=>{setScan('');setProduct(null);setSelected(null);inputRef.current?.focus()}}>Limpar</button></div>
   {product&&<div className="mt-2 rounded-md border border-[#B9D8E4] bg-[#F4FBFD] p-2 text-xs"><strong>{product.codigo} · {product.nome}</strong><span className="ml-2 text-slate-500">{product.codigo_barras||'Sem código de barras cadastrado'}</span></div>}
  </section>
  {error&&<div role="alert" className="rounded-md border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"><AlertTriangle size={14} className="mr-2 inline"/>{error}</div>}
  {notice&&<div role="status" className="rounded-md border border-sky-200 bg-sky-50 p-3 text-xs text-sky-900">{notice}</div>}
  {mode==='inventario'?<section className="grid grid-cols-1 gap-3 xl:grid-cols-[1.2fr_.8fr]">
   <article className="rounded-lg border border-[#D3E3EA] bg-white p-3">
    <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-sm font-black text-[#123B50]">Fila de contagem</h2><p className="text-[10px] text-slate-500">{inventory?('Inventário aberto · '+completed+' de '+positions.length+' posições contadas'):'Nenhum inventário físico aberto'}</p></div>{!inventory&&<button disabled={saving} onClick={()=>void startInventory()} className={btn+' bg-[#123B50] text-white'}><ClipboardList size={14}/> Iniciar inventário</button>}</div>
    <div className="mt-3 max-h-[460px] overflow-auto rounded-md border border-[#D3E3EA]"><table className="w-full min-w-[620px] text-left text-xs"><thead className="sticky top-0 bg-[#EAF4F8] text-[10px] uppercase text-[#123B50]"><tr><th className="p-2">Produto</th><th className="p-2">Lote</th><th className="p-2 text-right">Sistema</th><th className="p-2 text-right">Contado</th><th className="p-2">Status</th></tr></thead><tbody>{queue.map(p=><tr key={p.id} onClick={()=>{setSelected(p);setCount(String(p.contagem_1??''));setProduct(products[p.produto_id]??null)}} className={'cursor-pointer border-t border-slate-100 hover:bg-sky-50 '+(selected?.id===p.id?'bg-sky-50':'')}><td className="p-2 font-semibold">{products[p.produto_id]?.codigo} · {products[p.produto_id]?.nome??p.produto_id.slice(0,8)}</td><td className="p-2 font-mono">{p.lote_id?.slice(0,8)??'—'}</td><td className="p-2 text-right tabular-nums">{fmt(Number(p.quantidade_sistema_congelada))}</td><td className="p-2 text-right tabular-nums">{p.contagem_2??p.contagem_1??'—'}</td><td className="p-2">{p.ajustado?'Ajustado':p.contagem_1===null?'Pendente':p.variancia?'Divergente':'Contado'}</td></tr>)}{!queue.length&&<tr><td colSpan={5} className="p-8 text-center text-slate-500">{loading?'Carregando...':'Inicie um inventário para congelar os saldos reais.'}</td></tr>}</tbody></table></div>
   </article>
   <article className="rounded-lg border border-[#D3E3EA] bg-white p-3"><h2 className="text-sm font-black text-[#123B50]">Conferência da posição</h2><p className="mb-3 text-[10px] text-slate-500">A contagem é registrada pela RPC com sessão, empresa e inventário aberto.</p>
    <div className="space-y-2 text-xs"><div className="rounded-md bg-[#F4FBFD] p-3"><div className="text-[10px] font-bold uppercase text-slate-500">Produto selecionado</div><strong>{selectedName}</strong><div className="mt-2 grid grid-cols-2 gap-2"><div><span className="block text-[10px] text-slate-500">Saldo congelado</span><b>{selected?fmt(Number(selected.quantidade_sistema_congelada)):'—'}</b></div><div><span className="block text-[10px] text-slate-500">Variação prevista</span><b>{diff===null?'—':fmt(diff)}</b></div></div></div>
     <label className="block text-[10px] font-bold text-slate-600">Quantidade física<input className={field+' mt-1'} type="number" min="0" step="0.001" value={count} onChange={e=>setCount(e.target.value)} placeholder="0,000"/></label>
     <label className="block text-[10px] font-bold text-slate-600">Justificativa / observação<textarea className={field+' mt-1 h-20 py-2'} value={reason} onChange={e=>setReason(e.target.value)} placeholder="Motivo da divergência, quando houver"/></label>
     <button disabled={!inventory||!selected||saving||count===''} onClick={()=>void saveCount()} className={btn+' w-full bg-[#123B50] text-white'}><ShieldCheck size={14}/> Registrar contagem</button>
     <button disabled={!inventory||!selected||saving||reason.trim().length<10||(Number(selected?.variancia??0)!==0&&selected?.contagem_2===null)} onClick={()=>void approveAndAdjust()} className={btn+' w-full border border-[#2D8DB8] bg-[#EAF4F8] text-[#123B50]'}>Aprovar divergência e aplicar ajuste</button>
     <p className="text-[10px] leading-relaxed text-slate-500">A aprovação exige segunda contagem quando há divergência, justificativa mínima e permissão de aprovação. O banco registra a movimentação e a trilha de auditoria.</p>
    </div>
   </article>
  </section>:mode==='transferencia'?<section className="grid grid-cols-1 gap-3 xl:grid-cols-[1fr_1fr]">
   <article className="rounded-lg border border-[#D3E3EA] bg-white p-3"><h2 className="text-sm font-black text-[#123B50]">Transferência entre endereços</h2><p className="mt-1 text-[10px] text-slate-500">Leia o produto e os endereços físicos. A gravação só será liberada quando houver RPC transacional validada.</p>
    <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
     <label className="text-[10px] font-bold text-slate-600">ENDEREÇO DE ORIGEM<input className={field+' mt-1'} value={originCode} onChange={e=>setOriginCode(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();void resolveLocation(originCode,'origin')}}} placeholder="Leia código da origem"/><button className={btn+' mt-1 border border-[#D3E3EA] text-[#123B50]'} onClick={()=>void resolveLocation(originCode,'origin')}>Validar origem</button></label>
     <label className="text-[10px] font-bold text-slate-600">ENDEREÇO DE DESTINO<input className={field+' mt-1'} value={destinationCode} onChange={e=>setDestinationCode(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();void resolveLocation(destinationCode,'destination')}}} placeholder="Leia código do destino"/><button className={btn+' mt-1 border border-[#D3E3EA] text-[#123B50]'} onClick={()=>void resolveLocation(destinationCode,'destination')}>Validar destino</button></label>
    </div>
    <div className="mt-3 grid grid-cols-2 gap-2 text-xs"><div className="rounded bg-[#F4FBFD] p-2">Origem<br/><b>{origin?origin.codigo+' · '+origin.nome:'Não validada'}</b></div><div className="rounded bg-[#F4FBFD] p-2">Destino<br/><b>{destination?destination.codigo+' · '+destination.nome:'Não validado'}</b></div></div>
   </article>
   <article className="rounded-lg border border-[#D3E3EA] bg-white p-3"><h2 className="text-sm font-black text-[#123B50]">Produto e quantidade</h2><p className="mt-1 text-[10px] text-slate-500">Use o leitor no campo superior para localizar o SKU ou código de barras.</p>
    <div className="mt-3 rounded bg-[#F4FBFD] p-3 text-xs"><b>{product?product.codigo+' · '+product.nome:'Nenhum produto localizado'}</b></div>
    <label className="mt-3 block text-[10px] font-bold text-slate-600">Quantidade a transferir<input className={field+' mt-1'} type="number" min="0.001" step="0.001" value={transferQty} onChange={e=>setTransferQty(e.target.value)} placeholder="0,000"/></label>
    <button disabled className={btn+' mt-3 w-full bg-slate-200 text-slate-500'}>Confirmar transferência · aguardando RPC</button>
    <p className="mt-2 text-[10px] text-amber-800">A confirmação permanece bloqueada para impedir alteração direta de saldos sem validação atômica de lote, reserva e endereço.</p>
   </article>
  </section>:<section className="rounded-lg border border-[#D3E3EA] bg-white p-4"><h2 className="text-sm font-black text-[#123B50]">Separação de material para OP</h2><p className="mt-2 text-xs text-slate-600">A separação transacional está disponível na rotina dedicada, que valida OP, produto e lote.</p><div className="mt-3 flex flex-wrap gap-2"><Link className={btn+' bg-[#123B50] text-white'} to="/pageprincipal/estoque/separacao">Abrir separação de OP</Link></div></section>}
 </main>
}
