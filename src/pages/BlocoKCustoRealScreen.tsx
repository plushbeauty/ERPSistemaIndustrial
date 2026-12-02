/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-01
 * @REVISAO: REV-BLOCO-K-CUSTO-REAL-20261201-01
 * @STATUS_APROVACAO: TELA EXISTENTE AUTORIZADA PARA PERMANECER NO ROTEADOR; homologação visual e funcional pendente.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Download, RefreshCw, ShieldAlert, FileText, CircleHelp } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'

type OP = { id:string; numero_op:string; produto_id:string|null; quantidade_planejada:number; quantidade_produzida:number; status:string|null; created_at:string|null }
type Produto = { id:string; codigo:string; nome:string; unidade:string|null; custo_medio:number|null; custo_ultimo:number|null }
type Custo = { ordem_producao_id:string|null; tipo:string; descricao:string; valor:number; horas:number; custo_hora:number; ocorrido_em:string }
type Movimento = { ordem_producao_id:string|null; produto_id:string|null; tipo:string; quantidade:number; created_at:string }
type KApontamento = { ordem_producao_id:string; produto_acabado_id:string|null; quantidade_produzida_boa:number; quantidade_refugo:number|null; data_apontamento:string|null; lote_producao:string|null; bloqueado_qualidade:boolean|null }
type Refugo = { ordem_producao_id:string|null; produto_id:string|null; tipo:string; quantidade:number; custo:number|null; created_at:string }
type K200Fechamento = { id:string; competencia:string; encerrado_em:string; quantidade_itens:number; status:string }
type K200Item = { codigo_item:string; descricao:string; unidade_medida:string; quantidade_saldo:number; tipo_item:string; lote_rastreabilidade:string|null; indicador_estoque:string; codigo_participante:string|null }
type Aproveitamento = { ordem_producao_id:string; tipo_operacao:string; produto_entrada_id:string; produto_saida_id:string; quantidade_entrada:number; quantidade_saida:number; valor_credito_real:number; custo_servico_real:number; terceiro_nome:string|null; referencia_origem:string; status:string; ocorrido_em:string }
type CustoApurado = { ordem_producao_id:string; custo_material:number|null; custo_mao_obra:number|null; custo_overhead:number|null; custo_total:number|null; custo_unitario:number|null; quantidade_produzida:number|null; status_apuracao:string|null; apurado_em:string|null }
type Linha = { op:OP; produto:Produto|null; padrao:number|null; real:number; desvio:number|null; produzido:number; refugo:number; apontamentos:KApontamento[]; custos:Custo[]; movimentos:Movimento[]; custoApurado:CustoApurado|null }

const brl=(v:number)=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(Number.isFinite(v)?v:0)
const monthValue=()=>new Date().toISOString().slice(0,7)
const fmtDate=(v:string|null)=>v?new Date(v).toLocaleDateString('pt-BR'):'—'

export default function BlocoKCustoRealScreen(){
 const [empresa,setEmpresa]=useState('')
 const [competencia,setCompetencia]=useState(monthValue())
 const [ops,setOps]=useState<OP[]>([])
 const [produtos,setProdutos]=useState<Produto[]>([])
 const [custos,setCustos]=useState<Custo[]>([])
 const [custosApurados,setCustosApurados]=useState<CustoApurado[]>([])
 const [movimentos,setMovimentos]=useState<Movimento[]>([])
 const [apontamentos,setApontamentos]=useState<KApontamento[]>([])
 const [refugos,setRefugos]=useState<Refugo[]>([])
 const [estoque,setEstoque]=useState<Array<{id:string;codigo_item:string;descricao:string;unidade_medida:string;quantidade_saldo:number;tipo_item:string;lote_rastreabilidade:string|null;indicador_estoque:string|null;codigo_participante:string|null}>>([])
 const [k200Fechamento,setK200Fechamento]=useState<K200Fechamento|null>(null)
 const [k200Itens,setK200Itens]=useState<K200Item[]>([])
 const [aproveitamentos,setAproveitamentos]=useState<Aproveitamento[]>([])
 const [fechandoK200,setFechandoK200]=useState(false)
 const [salvandoClassificacao,setSalvandoClassificacao]=useState<string|null>(null)
 const [padroes,setPadroes]=useState<Record<string,number>>({})
 const [selected,setSelected]=useState('')
 const [loading,setLoading]=useState(false)
 const [error,setError]=useState('')
 const [help,setHelp]=useState(false)
 const [apurando,setApurando]=useState(false)
 const [validationMessage,setValidationMessage]=useState('')

 const load=useCallback(async()=>{
  setLoading(true);setError('')
  try{
   const current=await supabase.rpc('erp_current_empresa_id')
   if(current.error||!current.data)throw current.error??new Error('Empresa ativa não identificada.')
   const company=String(current.data);setEmpresa(company)
   const [year,month]=competencia.split('-').map(Number)
   const start=new Date(Date.UTC(year,month-1,1)).toISOString()
   const end=new Date(Date.UTC(year,month,1)).toISOString()
   const [opRes,prodRes,costRes,realCostRes,movRes,kRes,stockRes,scrapRes,k200Res,aproveitamentoRes]=await Promise.all([
    supabase.from('erp_ordens_producao').select('id,numero_op,produto_id,quantidade_planejada,quantidade_produzida,status,created_at').eq('empresa_id',company).in('status',['CONCLUIDO','CONCLUIDA','concluido','concluida','ENCERRADA','encerrada','FINALIZADA','finalizada']).order('created_at',{ascending:false}).limit(1500),
    supabase.from('erp_produtos').select('id,codigo,nome,unidade,custo_medio,custo_ultimo').eq('empresa_id',company).eq('ativo',true).limit(5000),
    supabase.from('erp_custos_apontamentos').select('ordem_producao_id,tipo,descricao,valor,horas,custo_hora,ocorrido_em').eq('empresa_id',company).gte('ocorrido_em',start).lt('ocorrido_em',end).limit(5000),
    supabase.from('erp_financeiro_custo_op').select('ordem_producao_id,custo_material,custo_mao_obra,custo_overhead,custo_total,custo_unitario,quantidade_produzida,status_apuracao,apurado_em').eq('empresa_id',company).gte('apurado_em',start).lt('apurado_em',end).order('apurado_em',{ascending:false}).limit(5000),
    supabase.from('erp_estoque_movimentos').select('ordem_producao_id,produto_id,tipo,quantidade,created_at').eq('empresa_id',company).not('ordem_producao_id','is',null).gte('created_at',start).lt('created_at',end).limit(10000),
    supabase.from('erp_bloco_k_apontamentos').select('ordem_producao_id,produto_acabado_id,quantidade_produzida_boa,quantidade_refugo,data_apontamento,lote_producao,bloqueado_qualidade').eq('empresa_id',company).gte('data_apontamento',start).lt('data_apontamento',end).limit(10000),
    supabase.from('erp_bloco_k_estoque').select('id,codigo_item,descricao,unidade_medida,quantidade_saldo,tipo_item,lote_rastreabilidade,indicador_estoque,codigo_participante').eq('empresa_id',company).order('codigo_item').limit(10000),
    supabase.from('erp_refugos_retrabalhos').select('ordem_producao_id,produto_id,tipo,quantidade,custo,created_at').eq('empresa_id',company).gte('created_at',start).lt('created_at',end).limit(10000),
    supabase.from('erp_bloco_k200_fechamentos').select('id,competencia,encerrado_em,quantidade_itens,status').eq('empresa_id',company).eq('competencia',`${competencia}-01`).maybeSingle(),
    supabase.from('erp_producao_aproveitamento').select('ordem_producao_id,tipo_operacao,produto_entrada_id,produto_saida_id,quantidade_entrada,quantidade_saida,valor_credito_real,custo_servico_real,terceiro_nome,referencia_origem,status,ocorrido_em').eq('empresa_id',company).gte('ocorrido_em',start).lt('ocorrido_em',end).order('ocorrido_em',{ascending:false}).limit(10000),
   ])
   for(const r of [opRes,prodRes,costRes,realCostRes,movRes,kRes,stockRes,scrapRes,k200Res,aproveitamentoRes])if(r.error)throw r.error
   const kRows=(kRes.data??[]) as KApontamento[]
   const k200Header=(k200Res.data??null) as K200Fechamento|null
   const k200Detail=k200Header?.id
     ? await supabase.from('erp_bloco_k200_itens').select('codigo_item,descricao,unidade_medida,quantidade_saldo,tipo_item,lote_rastreabilidade,indicador_estoque,codigo_participante').eq('empresa_id',company).eq('fechamento_id',k200Header.id).order('codigo_item')
     : {data:[],error:null}
   if(k200Detail.error)throw k200Detail.error
   const reuseRows=(aproveitamentoRes.data??[]) as Aproveitamento[]
   const closedOpIds=new Set(kRows.map(row=>row.ordem_producao_id))
   const opRows=((opRes.data??[]) as OP[]).filter(row=>closedOpIds.has(row.id))
   const prodRows=(prodRes.data??[]) as Produto[]
   const stockRows=(stockRes.data??[]) as typeof estoque
   setOps(opRows);setProdutos(prodRows);setCustos((costRes.data??[]) as Custo[]);setCustosApurados((realCostRes.data??[]) as CustoApurado[]);setMovimentos((movRes.data??[]) as Movimento[]);setApontamentos(kRows);setEstoque(stockRows);setRefugos((scrapRes.data??[]) as Refugo[]);setK200Fechamento(k200Header);setK200Itens((k200Detail.data??[]) as K200Item[]);setAproveitamentos(reuseRows)
   const bomResult=stockRows.length?await supabase.from('erp_bloco_k_bom').select('produto_acabado_id,materia_prima_id,quantidade_consumo_padrao').in('produto_acabado_id',stockRows.map(row=>row.id)).limit(10000):{data:[],error:null}
   if(bomResult.error)throw bomResult.error
   const stockMap=new Map(stockRows.map(row=>[row.id,row]))
   const productByCode=new Map(prodRows.map(row=>[row.codigo,row]))
   const materialCost=new Map<string,number>()
   const bomFound=new Set<string>()
   const invalidBom=new Set<string>()
   for(const bom of bomResult.data??[]){
    const finished=stockMap.get(bom.produto_acabado_id)
    const material=stockMap.get(bom.materia_prima_id)
    if(!finished||!material)continue
    const finishedProduct=productByCode.get(finished.codigo_item)
    const materialProduct=productByCode.get(material.codigo_item)
    if(!finishedProduct)continue
    bomFound.add(finishedProduct.id)
    if(!materialProduct){invalidBom.add(finishedProduct.id);continue}
    const unitCost=Number(materialProduct.custo_medio)||Number(materialProduct.custo_ultimo)||0
    if(!unitCost){invalidBom.add(finishedProduct.id);continue}
    materialCost.set(finishedProduct.id,(materialCost.get(finishedProduct.id)??0)+Number(bom.quantidade_consumo_padrao)*unitCost)
   }
   const ids=[...new Set(opRows.map(x=>x.produto_id).filter((x):x is string=>Boolean(x)))]
   const costs:Record<string,number>={}
   await Promise.all(ids.map(async id=>{const result=await supabase.rpc('erp_obter_custo_industrial_produto',{p_produto_id:id});if(!result.error&&Number.isFinite(Number(result.data))&&bomFound.has(id)&&!invalidBom.has(id))costs[id]=(materialCost.get(id)??0)+Number(result.data)}))
   for(const id of invalidBom)delete costs[id]
   setPadroes(costs)
  }catch(cause){setError(cause instanceof Error?cause.message:'Falha ao consultar registros fiscais e de produção.')}
  finally{setLoading(false)}
 },[competencia])
 useEffect(()=>{void load()},[load])

 const productMap=useMemo(()=>new Map(produtos.map(p=>[p.id,p])),[produtos])
 const linhas=useMemo<Linha[]>(()=>ops.map(op=>{
  const custoApurado=custosApurados.find(row=>row.ordem_producao_id===op.id)??null
  const cs=custos.filter(c=>c.ordem_producao_id===op.id)
  const ms=movimentos.filter(m=>m.ordem_producao_id===op.id)
  const ks=apontamentos.filter(a=>a.ordem_producao_id===op.id)
  const rs=refugos.filter(r=>r.ordem_producao_id===op.id)
  const real=custoApurado?.custo_total!==null&&custoApurado?.custo_total!==undefined?Number(custoApurado.custo_total):cs.reduce((s,c)=>s+Number(c.valor||0),0)+rs.reduce((s,r)=>s+Number(r.custo||0),0)
  const produced=ks.reduce((s,k)=>s+Number(k.quantidade_produzida_boa||0),0)
  const scrap=ks.reduce((s,k)=>s+Number(k.quantidade_refugo||0),0)+rs.filter(r=>/REFUG/i.test(r.tipo)).reduce((s,r)=>s+Number(r.quantidade||0),0)
  const standard=op.produto_id?padroes[op.produto_id]:undefined
  const standardTotal=standard===undefined?null:standard*Number(op.quantidade_planejada||0)
  return {op,produto:op.produto_id?productMap.get(op.produto_id)??null:null,padrao:standardTotal,real,desvio:standardTotal&&standardTotal>0?(real-standardTotal)/standardTotal*100:null,produzido:produced,refugo:scrap,apontamentos:ks,custos:cs,movimentos:ms,custoApurado}
 }),[ops,custos,custosApurados,movimentos,apontamentos,refugos,productMap,padroes])
 const selectedLine=linhas.find(x=>x.op.id===selected)??linhas[0]??null
 const totalStandard=linhas.reduce((s,l)=>s+(l.padrao??0),0)
 const totalReal=linhas.reduce((s,l)=>s+l.real,0)
 const k200=k200Itens.length
 const [anoCompetencia,mesCompetencia]=competencia.split('-').map(Number)
 const ultimoDiaCompetencia=new Date(anoCompetencia,mesCompetencia,0).toDateString()===new Date().toDateString()
 const k200Catalog=estoque.length
 const k230=apontamentos.length
 const k235=movimentos.filter(m=>/CONSUMO|BAIXA|SA[IÍ]DA/i.test(m.tipo)).length
 const incomplete=k200===0||linhas.some(l=>l.padrao===null)||linhas.some(l=>!l.custoApurado)||linhas.some(l=>l.apontamentos.length===0)||linhas.some(l=>l.movimentos.length===0)

 const validateBlock=async()=>{
  setValidationMessage('')
  if(!empresa){setValidationMessage('Empresa ativa não identificada.');return}
  if(!incomplete){setValidationMessage('Não há lacunas nos dados de custo, produção e consumo disponíveis para esta competência. K250/K255 continuam pendentes de origem de industrialização de terceiros.');return}
  const details=[]
  if(!k200Fechamento)details.push('K200 sem snapshot fechado para a competência; o fechamento só ocorre no último dia do mês com saldos e classificação de propriedade completos')
  if(!aproveitamentos.some(a=>a.tipo_operacao==='TERCEIROS'&&a.status==='CONFIRMADO'))details.push('Sem operação de industrialização de terceiros confirmada para K250/K255 nesta competência')
  if(aproveitamentos.some(a=>a.status==='PENDENTE'))details.push('Há operações de moagem/terceiros aguardando aprovação; não entram no custo real')
  if(linhas.some(l=>l.padrao===null))details.push('OP sem custo padrão BOM completo')
  if(linhas.some(l=>!l.custoApurado))details.push('OP sem apuração de custo real na view erp_financeiro_custo_op')
  if(linhas.some(l=>l.apontamentos.length===0))details.push('OP sem apontamento K230')
  if(linhas.some(l=>l.movimentos.length===0))details.push('OP sem movimento de consumo K235')
  try{
   const result=await supabase.rpc('erp_bloco_k_notificar_inconsistencia',{p_competencia:competencia,p_mensagem:details.join('; ')||'Dados fiscais incompletos'})
   if(result.error)throw result.error
   setValidationMessage('Pendência registrada e enviada ao sino de notificações do setor Financeiro.')
  }catch(cause){setValidationMessage(cause instanceof Error?cause.message:'Não foi possível registrar o alerta no sino.')}
 }
 const alterarClassificacaoK200=(id:string,campo:'indicador_estoque'|'codigo_participante',valor:string)=>{
  setEstoque(atual=>atual.map(item=>item.id===id?{...item,[campo]:valor}:item))
 }
 const salvarClassificacaoK200=async(item:typeof estoque[number])=>{
  setSalvandoClassificacao(item.id);setValidationMessage('');setError('')
  try{
   const indicador=item.indicador_estoque
   const participante=(item.codigo_participante??'').trim()
   if(!indicador||!['0','1','2'].includes(indicador))throw new Error('Selecione IND_EST 0, 1 ou 2.')
   if(indicador!=='0'&&!participante)throw new Error('Informe COD_PART para estoque de terceiros.')
   const result=await supabase.from('erp_bloco_k_estoque')
    .update({indicador_estoque:indicador,codigo_participante:indicador==='0'?null:participante})
    .eq('id',item.id).eq('empresa_id',empresa).select('id').maybeSingle()
   if(result.error)throw result.error
   if(!result.data)throw new Error('Classificação não gravada: confira a permissão inventory.update da empresa.')
   setValidationMessage('Classificação fiscal de propriedade salva para '+item.codigo_item+'.')
   await load()
  }catch(cause){setError(cause instanceof Error?cause.message:'Falha ao salvar classificação fiscal.')}
  finally{setSalvandoClassificacao(null)}
 }
 const fecharK200=async()=>{
  setFechandoK200(true);setValidationMessage('');setError('')
  try{
   const result=await supabase.rpc('erp_bloco_k200_fechar_competencia',{p_competencia:`${competencia}-01`})
   if(result.error)throw result.error
   setValidationMessage('Snapshot K200 fechado com '+Number(result.data?.quantidade_itens??0)+' item(ns).')
   await load()
  }catch(cause){setError(cause instanceof Error?cause.message:'Não foi possível fechar o K200.')}
  finally{setFechandoK200(false)}
 }
 const apurarMes=async()=>{
   setApurando(true);setValidationMessage('');setError('')
   try{
    const pendentes=ops.filter(op=>!custosApurados.some(row=>row.ordem_producao_id===op.id))
    if(!ops.length){setValidationMessage('Nenhuma OP encerrada com produção apontada nesta competência.');return}
    if(!pendentes.length){setValidationMessage('Todas as OPs encerradas desta competência já possuem apuração real registrada.');return}
    let sucesso=0
    const falhas:string[]=[]
    for(const op of pendentes){
     const result=await supabase.rpc('erp_financeiro_custo_op_apurar',{p_ordem_producao_id:op.id})
     if(result.error)falhas.push(op.numero_op+': '+result.error.message)
     else sucesso++
    }
    await load()
    setValidationMessage(sucesso+' OP(s) apurada(s) com registros reais. '+falhas.length+' OP(s) não puderam ser apuradas.')
    if(falhas.length)setError(falhas.slice(0,5).join(' • '))
   }catch(cause){setError(cause instanceof Error?cause.message:'Falha ao apurar custos reais das OPs.')}
   finally{setApurando(false)}
  }
  const exportTxt=()=>{
  const lines:string[]=[]
  const [year,month]=competencia.split('-')
  const dt='01'+month+year
  lines.push(['K001','0'].join('|'))
  lines.push(['K100',dt].join('|'))
  if(k200Fechamento){
   const [year,month]=competencia.split('-').map(Number)
   const endDay=new Date(year,month,0).getDate()
   const dateK200=String(endDay).padStart(2,'0')+String(month).padStart(2,'0')+String(year)
   for(const item of k200Itens){
    lines.push(['K200',dateK200,item.codigo_item,Number(item.quantidade_saldo).toFixed(3).replace('.',','),item.indicador_estoque,item.codigo_participante??''].join('|'))
   }
  }
  for(const line of linhas){
   const k=[...line.apontamentos].sort((a,b)=>String(a.data_apontamento).localeCompare(String(b.data_apontamento)))
   if(k.length){
    const first=k[0].data_apontamento,last=k[k.length-1].data_apontamento
    const prod=line.produto
    lines.push(['K230',first?new Date(first).toLocaleDateString('pt-BR').replaceAll('/',''):'',last?new Date(last).toLocaleDateString('pt-BR').replaceAll('/',''):'',line.op.numero_op,prod?.codigo??'',line.produzido.toFixed(3).replace('.',','),''].join('|'))
   }
   for(const m of line.movimentos.filter(x=>/CONSUMO|BAIXA|SA[IÍ]DA/i.test(x.tipo))){
    const product=m.produto_id?productMap.get(m.produto_id):null
    if(product)lines.push(['K235',product.codigo,Number(m.quantidade).toFixed(3).replace('.',','),''].join('|'))
   }
  }
  const content=lines.map(row=>'|'+row+'|').join('\r\n')+'\r\n'
  const blob=new Blob([content],{type:'text/plain;charset=utf-8'})
  const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='SYSNQRA_BLOCO_K_'+competencia.replace('-','')+'.txt';a.click();URL.revokeObjectURL(url)
 }
 const variation=totalStandard>0?(totalReal-totalStandard)/totalStandard*100:0
 return <div className="min-h-full space-y-4 bg-slate-50 p-3 text-slate-800 md:p-5">
  <header className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-4"><div><p className="text-[10px] font-bold uppercase tracking-widest text-cyan-700">Fiscal & Controladoria</p><h1 className="text-lg font-extrabold text-[#123B50]">SPED Bloco K & Custo Real de Produção</h1><p className="text-xs text-slate-500">Apuração por competência com dados reais do PCP, estoque e custos.</p></div><button type="button" onClick={()=>setHelp(v=>!v)} className="inline-flex h-9 items-center gap-2 rounded-md border border-slate-300 px-3 text-xs font-bold"><CircleHelp size={14}/> ? Ajuda</button></header>
  {help&&<section className="rounded-lg border border-cyan-200 bg-cyan-50 p-3 text-xs text-slate-700"><strong>Como utilizar:</strong> selecione a competência; confira as OPs e os custos apontados; selecione uma OP para consultar seus lançamentos; valide a cobertura K200/K230/K235 antes de exportar. K250/K255 dependem de registros de industrialização de terceiros e não serão inventados.</section>}
  <section className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-white p-3"><label className="flex flex-col gap-1 text-[10px] font-bold uppercase text-slate-500">Competência<input type="month" value={competencia} onChange={e=>setCompetencia(e.target.value)} className="h-9 rounded-md border border-slate-300 px-2 text-sm text-slate-800"/></label><button type="button" onClick={()=>void apurarMes()} disabled={loading||apurando} className="inline-flex h-9 items-center gap-2 rounded-md bg-[#123B50] px-4 text-xs font-bold text-white disabled:opacity-50"><RefreshCw size={14} className={apurando?"animate-spin":""}/> {apurando?"Apurando…":"Apurar mês"}</button><button type="button" onClick={()=>void validateBlock()} className="inline-flex h-9 items-center gap-2 rounded-md border border-amber-500 px-4 text-xs font-bold text-amber-800">Validar Bloco K</button><button type="button" onClick={()=>void fecharK200()} disabled={loading||fechandoK200||Boolean(k200Fechamento)||!ultimoDiaCompetencia} title="Disponível no último dia da competência, com saldo e classificação de propriedade completos." className="inline-flex h-9 items-center gap-2 rounded-md border border-emerald-700 px-4 text-xs font-bold text-emerald-800 disabled:opacity-50">{fechandoK200?'Fechando…':k200Fechamento?'K200 fechado':'Fechar K200'}</button><button type="button" onClick={exportTxt} disabled={!k200&&!k230&&!k235} className="inline-flex h-9 items-center gap-2 rounded-md border border-cyan-700 px-4 text-xs font-bold text-cyan-800 disabled:opacity-50"><Download size={14}/> Exportar prévia TXT</button><span className="ml-auto text-[10px] text-slate-500">Empresa: {empresa||'—'}</span></section>
  {error&&<p role="alert" className="rounded-md border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{error}</p>}
  {validationMessage&&<p role="status" className="rounded-md border border-cyan-200 bg-cyan-50 p-3 text-xs text-cyan-900">{validationMessage}</p>}
  <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
   <div className="border-b border-slate-200 p-3"><h2 className="text-xs font-extrabold text-[#123B50]">Classificação fiscal de estoque · K200</h2><p className="mt-1 text-[10px] text-slate-500">IND_EST 0 = estoque próprio; 1 = estoque de terceiros em poder da empresa; 2 = estoque próprio em poder de terceiros. COD_PART é obrigatório para 1 e 2.</p></div>
   <div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left text-xs">
    <thead className="bg-slate-100 text-[10px] uppercase text-slate-600"><tr><th className="p-2">Item</th><th className="p-2 text-right">Saldo fiscal atual</th><th className="p-2">Tipo item</th><th className="p-2">IND_EST</th><th className="p-2">COD_PART</th><th className="p-2">Ação</th></tr></thead>
    <tbody>{estoque.map(item=><tr key={item.id} className="border-t border-slate-100">
     <td className="p-2"><strong>{item.codigo_item}</strong><span className="block text-[10px] text-slate-500">{item.descricao}</span></td>
     <td className="p-2 text-right tabular-nums">{Number(item.quantidade_saldo).toLocaleString('pt-BR')}</td>
     <td className="p-2">{item.tipo_item}</td>
     <td className="p-2"><select aria-label={'IND_EST '+item.codigo_item} className="h-8 rounded border border-slate-300 bg-white px-2" value={item.indicador_estoque??''} onChange={e=>alterarClassificacaoK200(item.id,'indicador_estoque',e.target.value)}><option value="">Classificar</option><option value="0">0 · Próprio</option><option value="1">1 · Terceiro na empresa</option><option value="2">2 · Próprio em terceiro</option></select></td>
     <td className="p-2"><input aria-label={'COD_PART '+item.codigo_item} className="h-8 w-40 rounded border border-slate-300 px-2" maxLength={60} value={item.codigo_participante??''} disabled={item.indicador_estoque==='0'} onChange={e=>alterarClassificacaoK200(item.id,'codigo_participante',e.target.value)} placeholder="Código 0150"/></td>
     <td className="p-2"><button type="button" disabled={salvandoClassificacao===item.id||!item.indicador_estoque||(item.indicador_estoque!=='0'&&!item.codigo_participante?.trim())} onClick={()=>void salvarClassificacaoK200(item)} className="h-8 border border-[#2D8DB8] px-2 text-[10px] font-bold text-[#176487] disabled:opacity-40">{salvandoClassificacao===item.id?'Salvando…':'Salvar'}</button></td>
    </tr>)}{!estoque.length&&<tr><td colSpan={6} className="p-6 text-center text-slate-500">Nenhum saldo fiscal cadastrado em erp_bloco_k_estoque. O K200 não será fechado com dados fictícios.</td></tr>}</tbody>
   </table></div>
  </section>
  <section className="grid grid-cols-2 gap-3 xl:grid-cols-4"><article className="rounded-lg border border-slate-200 bg-white p-3"><p className="text-[10px] font-bold text-slate-500">CUSTO PADRÃO BOM + MÁQUINA</p><strong className="mt-1 block text-lg">{brl(totalStandard)}</strong></article><article className="rounded-lg border border-slate-200 bg-white p-3"><p className="text-[10px] font-bold text-slate-500">CUSTO REAL APONTADO</p><strong className="mt-1 block text-lg">{brl(totalReal)}</strong></article><article className="rounded-lg border border-slate-200 bg-white p-3"><p className="text-[10px] font-bold text-slate-500">VARIAÇÃO DO CUSTO</p><strong className="mt-1 block text-lg">{variation.toFixed(1)}%</strong></article><article className="rounded-lg border border-slate-200 bg-white p-3"><p className="text-[10px] font-bold text-slate-500">REGISTROS K200 / K230 / K235</p><strong className="mt-1 block text-lg">{k200} / {k230} / {k235}</strong></article></section>
  {incomplete&&<div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900"><ShieldAlert size={16} className="mt-0.5 shrink-0"/>Há lacunas para homologação: o K200 depende do fechamento mensal com saldo e classificação de propriedade (IND_EST/COD_PART); OPs podem não ter custo BOM/apontamentos/consumos completos; K250/K255 dependem de operações de terceiros efetivamente registradas e confirmadas. A prévia TXT não substitui validação fiscal no PVA. A exportação é somente uma prévia técnica e não substitui validação fiscal no PVA.</div>}
  <section className="grid gap-4 xl:grid-cols-[1.2fr_.8fr]"><article className="overflow-hidden rounded-lg border border-slate-200 bg-white"><div className="border-b border-slate-200 p-3"><h2 className="text-xs font-extrabold text-[#123B50]">Confronto por ordem de produção</h2></div><div className="overflow-auto"><table className="w-full min-w-[760px] text-left text-xs"><thead className="bg-slate-100 text-[10px] uppercase text-slate-600"><tr><th className="p-2">OP</th><th className="p-2">Produto / SKU</th><th className="p-2 text-right">Qtd. OP</th><th className="p-2 text-right">Custo padrão</th><th className="p-2 text-right">Custo real</th><th className="p-2 text-right">Desvio</th></tr></thead><tbody>{linhas.map(l=><tr key={l.op.id} onClick={()=>setSelected(l.op.id)} className={`cursor-pointer border-t border-slate-100 hover:bg-cyan-50 ${selectedLine?.op.id===l.op.id?'bg-cyan-50':''}`}><td className="p-2 font-bold">{l.op.numero_op}</td><td className="p-2">{l.produto?.codigo??'—'} · {l.produto?.nome??'Produto não vinculado'}</td><td className="p-2 text-right tabular-nums">{Number(l.op.quantidade_planejada).toLocaleString('pt-BR')}</td><td className="p-2 text-right tabular-nums">{l.padrao===null?'Sem base':brl(l.padrao)}</td><td className="p-2 text-right tabular-nums">{brl(l.real)}</td><td className="p-2 text-right tabular-nums">{l.desvio===null?'—':l.desvio.toFixed(1)+'%'}</td></tr>)}{!linhas.length&&<tr><td colSpan={6} className="p-8 text-center text-slate-400">{loading?'Consultando dados…':'Nenhuma OP encontrada na competência.'}</td></tr>}</tbody></table></div></article>
  <article className="rounded-lg border border-slate-200 bg-white p-3"><h2 className="mb-3 text-xs font-extrabold text-[#123B50]">Composição da OP selecionada</h2>{selectedLine?<><p className="mb-2 text-xs font-bold">{selectedLine.op.numero_op} · {selectedLine.produto?.nome??'Produto não vinculado'}</p><div className="space-y-2 text-xs">{selectedLine.custoApurado?<><div className="flex justify-between gap-3 border-b border-slate-100 pb-1"><span>Matéria-prima</span><strong>{brl(Number(selectedLine.custoApurado.custo_material??0))}</strong></div><div className="flex justify-between gap-3 border-b border-slate-100 pb-1"><span>Mão de obra</span><strong>{brl(Number(selectedLine.custoApurado.custo_mao_obra??0))}</strong></div><div className="flex justify-between gap-3 border-b border-slate-100 pb-1"><span>Máquinas, energia, perdas e overhead</span><strong>{brl(Number(selectedLine.custoApurado.custo_overhead??0))}</strong></div><p className="text-[10px] text-emerald-700">Apuração {selectedLine.custoApurado.status_apuracao??'REAL'} · {fmtDate(selectedLine.custoApurado.apurado_em)}</p></>:selectedLine.custos.map((c,i)=><div key={i} className="flex justify-between gap-3 border-b border-slate-100 pb-1"><span>{c.tipo} · {c.descricao}</span><strong>{brl(Number(c.valor))}</strong></div>)}{selectedLine.movimentos.filter(m=>/CONSUMO|BAIXA|SA[IÍ]DA/i.test(m.tipo)).map((m,i)=><div key={'m'+i} className="flex justify-between gap-3 border-b border-slate-100 pb-1"><span>Consumo · {m.tipo}</span><strong>{Number(m.quantidade).toLocaleString('pt-BR')}</strong></div>)}<div className="flex justify-between pt-2 text-sm font-extrabold"><span>Custo real apontado</span><strong>{brl(selectedLine.real)}</strong></div><p className="rounded bg-amber-50 p-2 text-[10px] text-amber-900">Crédito de moagem interna: não apurado. O schema consultado não possui lançamento de crédito de moagem vinculado à OP; não é subtraído do custo.</p></div></>:<p className="py-8 text-center text-xs text-slate-400">Selecione uma ordem de produção.</p>}</article></section>
  <section className="rounded-lg border border-slate-200 bg-white p-3"><h2 className="mb-2 flex items-center gap-2 text-xs font-extrabold text-[#123B50]"><FileText size={15}/> Auditoria de registros fiscais</h2><div className="grid gap-2 text-xs md:grid-cols-4"><div className="rounded bg-slate-50 p-2">K200 · Snapshot {k200Fechamento?'fechado':'pendente'} <strong className="block text-base">{k200}</strong></div><div className="rounded bg-slate-50 p-2">K230 · Produção OP <strong className="block text-base">{k230}</strong></div><div className="rounded bg-slate-50 p-2">K235 · Consumos reconhecidos <strong className="block text-base">{k235}</strong></div><div className="rounded bg-amber-50 p-2 text-amber-900">K250/K255 · Terceiros <strong className="block text-base">{aproveitamentos.filter(a=>a.tipo_operacao==='TERCEIROS'&&a.status==='CONFIRMADO').length} operação(ões) confirmada(s)</strong></div></div><p className="mt-3 text-[10px] text-slate-500">Cadastro atual Bloco K: {k200Catalog} item(ns). Snapshot fechado: {k200Fechamento?fmtDate(k200Fechamento.encerrado_em):'não disponível'}. Para gerar K200, classifique IND_EST (0/1/2) e informe COD_PART quando for estoque de terceiros. A tela não cria saldos, custos ou consumos fictícios.</p></section>
 </div>
}
