/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-04
 * @REVISAO: REV-PCP-MRP-IMPORTS-20261204-01
 * @FINALIDADE: Calcular explosão MRP e necessidades líquidas de materiais por empresa.
 * @STATUS_APROVACAO: CORREÇÃO DE IMPORTS E ROTA DE COMPATIBILIDADE; VALIDAÇÃO FUNCIONAL PENDENTE.
 */
/**
 * @REVISAO: REV-MRP-SEM-TRUNCAMENTO-20261104-01 — a lista de produtos do seletor parava em 3000 por causa do .limit(): em cadastro maior, itens deixavam de aparecer para o cálculo e o nome caía no código bruto. Passa a usar fetchAllPages, a mesma origem paginada das outras telas de PCP.
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-01
 * @REVISAO: REV-MRP-UI-005 — formulário, indicadores e grades reorganizados no padrão do ERP; escopo multiempresa e cálculo real preservados.
 * @REVISAO: REV-PADRAO-TELAS-20261030-02 — card de abertura padrao (PageIntroCard) e identificacao de autoria
 * @STATUS_APROVACAO: PADRAO DE ABERTURA APLICADO A TODAS AS TELAS EM 2026-10-30, AUTORIZADO PELO PROPRIETARIO
 */
import { useEffect, useState } from 'react'
import { Boxes, RefreshCw, Play } from 'lucide-react'
import { supabase } from '../../lib/supabaseClient'
import { fetchAllPages } from '../../lib/supabasePagination'

type Product={id:string;codigo:string;nome:string;estoque_atual:number;fabricado:boolean}
type Need={id:string;componente_id:string;nivel:number;quantidade_bruta:number;estoque_atual:number;reservado:number;quantidade_disponivel:number;necessidade_liquida:number;sugestao:string}
type Run={id:string;produto_raiz_id:string;quantidade_raiz:number;demanda_ref:string|null;status:string;created_at:string}

export default function MRPIndustrial(){
 const[products,setProducts]=useState<Product[]>([])
 const[runs,setRuns]=useState<Run[]>([])
 const[needs,setNeeds]=useState<Need[]>([])
 const[productId,setProductId]=useState('')
 const[quantity,setQuantity]=useState('')
 const[demandRef,setDemandRef]=useState('')
 const[selectedRun,setSelectedRun]=useState('')
 const[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState('')

 async function load(){
  setBusy(true);setError('')
  try{
   const company = await supabase.rpc('erp_current_empresa_id')
   if (company.error || !company.data) throw company.error ?? new Error('Empresa da sessão não identificada.')
   const empresaId = String(company.data)
   const [p,history]=await Promise.all([
    fetchAllPages<Product>((from,to)=>supabase.from('erp_produtos').select('id,codigo,nome,estoque_atual,fabricado',{count:'exact'}).eq('empresa_id',empresaId).eq('ativo',true).order('codigo').range(from,to)),
    fetchAllPages<Run>((from,to)=>supabase.from('erp_mrp_runs').select('id,produto_raiz_id,quantidade_raiz,demanda_ref,status,created_at',{count:'exact'}).eq('empresa_id',empresaId).order('created_at',{ascending:false}).range(from,to))
   ])
   setProducts(p);setRuns(history)
   if(!selectedRun&&history[0]){setSelectedRun(history[0].id);await loadNeeds(history[0].id)}
  }catch(e){setError(e instanceof Error?e.message:'Falha ao carregar MRP.')}finally{setBusy(false)}
 }
 async function loadNeeds(runId:string){
  setSelectedRun(runId)
  try{
   const company=await supabase.rpc('erp_current_empresa_id')
   if(company.error||!company.data)throw company.error??new Error('Empresa da sessão não identificada.')
   const empresaId=String(company.data)
   const r=await supabase.from('erp_mrp_necessidades').select('id,componente_id,nivel,quantidade_bruta,estoque_atual,reservado,quantidade_disponivel,necessidade_liquida,sugestao').eq('empresa_id',empresaId).eq('run_id',runId).order('nivel').order('componente_id')
   if(r.error)throw r.error
   setNeeds((r.data??[]) as Need[])
  }catch(e){
   setNeeds([])
   setError(e instanceof Error?e.message:'Falha ao carregar necessidades do MRP.')
  }
 }
 useEffect(()=>{void load()},[])
 async function calculate(){
  const qty=Number(quantity)
  if(!productId||qty<=0){setError('Selecione o produto e informe uma quantidade maior que zero.');return}
  setBusy(true);setError('');setMessage('')
  try{
   const r=await supabase.rpc('erp_mrp_explodir',{p_produto_id:productId,p_quantidade:qty,p_demanda_ref:demandRef.trim()||null})
   if(r.error)throw r.error
   const runId=String(r.data);setSelectedRun(runId);setMessage('MRP calculado pela estrutura multinível da ficha técnica, considerando perda, estoque e reservas.');await load();await loadNeeds(runId)
  }catch(e){setError(e instanceof Error?e.message:'Não foi possível executar o MRP.')}finally{setBusy(false)}
 }
 const productName=(id:string)=>{const p=products.find(x=>x.id===id);return p?p.codigo+' • '+p.nome:id}
 return <main className="industrial-form-page pcp-mrp-page">
  <style>{`
   .pcp-mrp-page{max-width:1560px;margin:0 auto;padding:16px;min-height:100%}
   .pcp-mrp-actions{display:flex;justify-content:flex-end;gap:8px;margin-bottom:14px}
   .pcp-mrp-actions .industrial-secondary,.pcp-mrp-page .industrial-primary,.pcp-mrp-page .industrial-secondary{min-height:38px;border-radius:7px;font-size:12px}
   .pcp-mrp-page .industrial-primary{background:#1683b4;color:#fff}
   .pcp-mrp-page .process-section-heading h2{font-size:19px}
   .pcp-mrp-page .process-form-grid{grid-template-columns:minmax(220px,2fr) minmax(140px,.75fr) minmax(220px,1.3fr) auto;align-items:end;gap:12px}
   .pcp-mrp-page .process-form-grid label{font-size:11px}
   .pcp-mrp-page .industrial-table thead{background:#123b50;color:#fff}
   .pcp-mrp-page .industrial-table th{height:40px;padding:10px 12px;white-space:nowrap}
   .pcp-mrp-page .industrial-table td{padding:10px 12px;font-size:12px}
   .pcp-mrp-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin:0 0 14px}
   .pcp-mrp-kpi{min-height:84px;padding:14px 16px;border:1px solid #d9e5eb;border-radius:10px;background:#fff;box-shadow:0 2px 8px rgb(15 55 75 / 5%)}
   .pcp-mrp-kpi span{display:block;color:#5b7180;font-size:10px;font-weight:800;letter-spacing:.06em;text-transform:uppercase}
   .pcp-mrp-kpi strong{display:block;margin-top:6px;color:#123b50;font-size:25px;line-height:1.1;font-variant-numeric:tabular-nums}
   .pcp-mrp-page .industrial-panel{border-radius:10px;box-shadow:0 2px 8px rgb(15 55 75 / 5%)}
   @media(max-width:900px){.pcp-mrp-page .process-form-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.pcp-mrp-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}}
   @media(max-width:560px){.pcp-mrp-page{padding:10px}.pcp-mrp-page .process-form-grid,.pcp-mrp-kpis{grid-template-columns:1fr}.pcp-mrp-actions button{width:100%}}
  `}</style>
  <header className="pcp-mrp-actions"><button className="industrial-secondary" type="button" onClick={()=>void load()} disabled={busy}><RefreshCw size={16} className={busy?'animate-spin':''}/>{busy?'Atualizando…':'Atualizar MRP'}</button></header>
  {(message||error)&&<div className={error?'error':'notice'} style={{margin:'12px 0'}}>{error||message}</div>}
  <section className="pcp-mrp-kpis" aria-label="Resumo da execução MRP">
   <article className="pcp-mrp-kpi"><span>Itens analisados</span><strong>{needs.length}</strong></article>
   <article className="pcp-mrp-kpi"><span>Itens com falta</span><strong>{needs.filter(n=>n.necessidade_liquida>0).length}</strong></article>
   <article className="pcp-mrp-kpi"><span>Sugestões de compra</span><strong>{needs.filter(n=>n.sugestao==='COMPRAR'&&n.necessidade_liquida>0).length}</strong></article>
   <article className="pcp-mrp-kpi"><span>Ordens sugeridas</span><strong>{needs.filter(n=>n.sugestao==='PRODUZIR'&&n.necessidade_liquida>0).length}</strong></article>
  </section>
  <section className="industrial-panel" style={{marginBottom:16}}>
   <div className="process-section-heading"><span>EXECUTAR MRP</span><h2>Demanda de fabricação</h2><p>O cálculo usa a ficha técnica ativa e percorre BOMs filhas sem permitir ciclos.</p></div>
   <div className="process-form-grid">
    <label>Produto raiz<select value={productId} onChange={e=>setProductId(e.target.value)}><option value="">Selecione o produto</option>{products.map(p=><option key={p.id} value={p.id}>{p.codigo} — {p.nome}</option>)}</select></label>
    <label>Quantidade<input type="number" min="0.001" step="0.001" value={quantity} onChange={e=>setQuantity(e.target.value)}/></label>
    <label>Referência da demanda<input value={demandRef} onChange={e=>setDemandRef(e.target.value)} placeholder="Pedido, OP, previsão…"/></label>
    <div style={{display:'flex',alignItems:'end'}}><button className="industrial-primary" type="button" onClick={()=>void calculate()} disabled={busy}><Play size={16}/>{busy?'Calculando…':'Calcular MRP'}</button></div>
   </div>
  </section>
  <section className="industrial-panel" style={{marginBottom:16}}>
   <div className="process-section-heading"><span>HISTÓRICO</span><h2>Execuções MRP</h2></div>
   <div className="industrial-table-scroll"><table className="industrial-table"><thead><tr><th>Data</th><th>Produto raiz</th><th>Qtd.</th><th>Referência</th><th>Status</th><th></th></tr></thead><tbody>{runs.map(r=><tr key={r.id}><td>{new Date(r.created_at).toLocaleString('pt-BR')}</td><td>{productName(r.produto_raiz_id)}</td><td>{r.quantidade_raiz}</td><td>{r.demanda_ref||'—'}</td><td>{r.status}</td><td><button className="industrial-secondary" onClick={()=>void loadNeeds(r.id)}>Abrir</button></td></tr>)}</tbody></table></div>
  </section>
  <section className="industrial-panel">
   <div className="process-section-heading"><span>EXPLOSÃO MULTINÍVEL</span><h2>Necessidades calculadas</h2></div>
   {!selectedRun?<p className="py-8 text-center text-sm text-slate-500">Nenhuma execução selecionada.</p>:<div className="industrial-table-scroll"><table className="industrial-table"><thead><tr><th>Nível</th><th>Código / Componente</th><th>Necessidade bruta</th><th>Estoque</th><th>Reservado</th><th>Disponível</th><th>Necessidade líquida</th><th>Sugestão</th></tr></thead><tbody>{needs.length===0?<tr><td colSpan={8} className="py-8 text-center text-slate-500">Esta execução não retornou componentes para a estrutura ativa.</td></tr>:needs.map(n=><tr key={n.id}><td>{n.nivel}</td><td>{productName(n.componente_id)}</td><td>{Number(n.quantidade_bruta).toLocaleString('pt-BR',{maximumFractionDigits:3})}</td><td>{Number(n.estoque_atual).toLocaleString('pt-BR',{maximumFractionDigits:3})}</td><td>{Number(n.reservado).toLocaleString('pt-BR',{maximumFractionDigits:3})}</td><td>{Number(n.quantidade_disponivel).toLocaleString('pt-BR',{maximumFractionDigits:3})}</td><td><strong>{Number(n.necessidade_liquida).toLocaleString('pt-BR',{maximumFractionDigits:3})}</strong></td><td><strong>{n.sugestao.replaceAll('_',' ')}</strong></td></tr>)}</tbody></table></div>}
  </section>
  <div className="pcp-info" style={{marginTop:16}}><Boxes size={20}/><div><strong>Arquitetura aplicada</strong><p>Technical/BOM → MRP → Planning/PCP → Production → Warehouse/Quality. O motor é tenant-aware e executa no PostgreSQL, não no navegador.</p></div></div>
 </main>
}
