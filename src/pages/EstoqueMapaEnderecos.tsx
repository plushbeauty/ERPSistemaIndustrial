/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-01
 * @REVISAO: REV-WMS-MAPA-ENDERECOS-20261201-01
 * @STATUS_APROVACAO: IMPLEMENTACAO INICIAL COM LEITURA REAL; OPERACOES BLOQUEADAS ATE CONTRATO TRANSACIONAL
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { AlertTriangle, Boxes, CheckCircle2, ClipboardList, MapPin, Package, RefreshCw, Search, ShieldAlert, Warehouse } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'

type Endereco = { id:string; codigo:string; descricao:string|null; tipo:string; rua:string; prateleira:string; nivel:string; ativo:boolean }
type Lote = { id:string; produto_id:string; numero_lote:string; validade_em:string|null; status:string }
type Saldo = { id:string; produto_id:string; lote_id:string; endereco_id:string; quantidade:number }
type Produto = { id:string; codigo:string; descricao_tecnica:string; unidade_medida:string }
type Rnc = { id:string; codigo:string; lote_id:string|null; disposicao:string|null; status:string; descricao:string }
type Posicao = { endereco:Endereco; saldos:Saldo[] }

const fmt = (n:number) => Number(n||0).toLocaleString('pt-BR',{maximumFractionDigits:3})
const sector = (codigo:string) => codigo.startsWith('EXP-')?'EXP':codigo.startsWith('AC-')?'AC':codigo.startsWith('QUAL-')?'QUAL':codigo.startsWith('AMB-')?'AMB':'OUTROS'
const stateOf = (lote:Lote|undefined, endereco:Endereco) => {
  if (sector(endereco.codigo)==='QUAL' || endereco.tipo==='quarentena' || lote?.status==='bloqueado') return 'reprovado'
  if (sector(endereco.codigo)==='AC') return 'acabamento'
  if (lote?.status==='liberado') return 'aprovado'
  return 'pendente'
}
const stateLabel:Record<string,string> = { aprovado:'Aprovado / expedição', acabamento:'Aguardando acabamento', reprovado:'Segregado / qualidade', pendente:'Pendente de liberação', livre:'Livre' }

export default function EstoqueMapaEnderecos() {
  const [empresaId,setEmpresaId]=useState('')
  const [enderecos,setEnderecos]=useState<Endereco[]>([])
  const [saldos,setSaldos]=useState<Saldo[]>([])
  const [lotes,setLotes]=useState<Lote[]>([])
  const [produtos,setProdutos]=useState<Produto[]>([])
  const [rncs,setRncs]=useState<Rnc[]>([])
  const [selecionado,setSelecionado]=useState('')
  const [setor,setSetor]=useState('TODOS')
  const [busca,setBusca]=useState('')
  const [erro,setErro]=useState('')
  const [pendencias,setPendencias]=useState<string[]>([])
  const [carregando,setCarregando]=useState(true)

  const carregar=useCallback(async()=>{
    setCarregando(true);setErro('');setPendencias([])
    try{
      const empresa=await supabase.rpc('erp_current_empresa_id')
      if(empresa.error) throw empresa.error
      if(typeof empresa.data!=='string'||!empresa.data) throw new Error('Empresa da sessão não identificada.')
      const id=empresa.data
      const [e,s,l,p,r]=await Promise.all([
        supabase.from('estoque_enderecos').select('id,codigo,descricao,tipo,rua,prateleira,nivel,ativo').eq('empresa_id',id).eq('ativo',true).order('codigo'),
        supabase.from('estoque_saldos').select('id,produto_id,lote_id,endereco_id,quantidade').eq('empresa_id',id).gt('quantidade',0),
        supabase.from('estoque_lotes').select('id,produto_id,numero_lote,validade_em,status').eq('empresa_id',id),
        supabase.from('engenharia_produtos').select('id,codigo,descricao_tecnica,unidade_medida').eq('empresa_id',id).eq('ativo',true),
        supabase.from('qualidade_rnc_capa').select('id,codigo,lote_id,disposicao,status,descricao').eq('empresa_id',id).order('created_at',{ascending:false}),
      ])
      const failed=[['estoque_enderecos',e.error],['estoque_saldos',s.error],['estoque_lotes',l.error],['engenharia_produtos',p.error],['qualidade_rnc_capa',r.error]].filter(([,err])=>Boolean(err))
      if(failed.length) setPendencias(failed.map(([name,err])=>String(name)+': '+String((err as {message?:string})?.message||'consulta indisponível')))
      if(e.error) throw e.error
      setEmpresaId(id);setEnderecos(e.data||[]);setSaldos(s.data||[]);setLotes(l.data||[]);setProdutos(p.data||[]);setRncs(r.data||[])
      setSelecionado(current=>current && (e.data||[]).some(x=>x.id===current)?current:(e.data?.[0]?.id||''))
    }catch(cause){setErro(cause instanceof Error?cause.message:'Não foi possível carregar o mapa.')}
    finally{setCarregando(false)}
  },[])
  useEffect(()=>{void carregar()},[carregar])

  const loteMap=useMemo(()=>new Map(lotes.map(x=>[x.id,x])),[lotes])
  const produtoMap=useMemo(()=>new Map(produtos.map(x=>[x.id,x])),[produtos])
  const rncMap=useMemo(()=>new Map(rncs.filter(x=>x.lote_id).map(x=>[x.lote_id!,x])),[rncs])
  const posicoes=useMemo<Posicao[]>(()=>enderecos.map(endereco=>({endereco,saldos:saldos.filter(s=>s.endereco_id===endereco.id)})),[enderecos,saldos])
  const filtradas=useMemo(()=>posicoes.filter(pos=>{
    const key=sector(pos.endereco.codigo)
    const text=[pos.endereco.codigo,pos.endereco.descricao,...pos.saldos.flatMap(s=>[loteMap.get(s.lote_id)?.numero_lote,produtoMap.get(s.produto_id)?.codigo,produtoMap.get(s.produto_id)?.descricao_tecnica])].join(' ').toLowerCase()
    return (setor==='TODOS'||setor===key)&&(!busca||text.includes(busca.toLowerCase()))
  }),[posicoes,setor,busca,loteMap,produtoMap])
  const atual=posicoes.find(x=>x.endereco.id===selecionado)
  const total=posicoes.length
  const ocupadas=posicoes.filter(x=>x.saldos.length>0)
  const aprovado=ocupadas.filter(x=>x.saldos.some(s=>stateOf(loteMap.get(s.lote_id),x.endereco)==='aprovado')).length
  const acabamento=ocupadas.filter(x=>sector(x.endereco.codigo)==='AC').length
  const segregado=ocupadas.filter(x=>sector(x.endereco.codigo)==='QUAL'||x.saldos.some(s=>loteMap.get(s.lote_id)?.status==='bloqueado')).length

  return <main className="min-h-full bg-[#F4FBFD] p-3 text-[#123B50] sm:p-4" data-synqra-density="30px">
    <header className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#D3E3EA] pb-3">
      <div className="flex items-center gap-2"><Warehouse size={20}/><div><div className="text-[11px] font-semibold uppercase tracking-wide text-[#2D8DB8]">Logística & Qualidade / Estoque</div><h1 className="text-base font-bold">Mapa visual de prateleiras e endereços</h1><p className="text-xs text-slate-500">Posições físicas, lotes e segregação por situação real do estoque.</p></div></div>
      <button onClick={()=>void carregar()} disabled={carregando} className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#D3E3EA] bg-white px-3 text-xs font-semibold disabled:opacity-50"><RefreshCw size={14}/> Atualizar</button>
    </header>
    <section className="mb-3 grid grid-cols-2 gap-2 xl:grid-cols-4">
      {([{label:'Total de posições',value:total,Icon:MapPin},{label:'Ocupadas aprovadas',value:aprovado,Icon:CheckCircle2},{label:'Aguardando acabamento',value:acabamento,Icon:Package},{label:'Segregados / reprovados',value:segregado,Icon:ShieldAlert}] as const).map(({label,value,Icon})=><article key={label} className="rounded-xl border border-[#D3E3EA] bg-white p-3 shadow-sm"><div className="flex items-center gap-2 text-[11px] font-bold uppercase text-slate-500"><Icon size={15}/>{label}</div><div className="mt-1 text-2xl font-bold tabular-nums">{fmt(value)}</div></article>)}
    </section>
    <section className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-[#D3E3EA] bg-white p-3">
      <select aria-label="Setor" value={setor} onChange={e=>setSetor(e.target.value)} className="h-9 rounded-lg border border-[#D3E3EA] px-2 text-xs"><option value="TODOS">Todos os setores</option><option value="EXP">Expedição</option><option value="AC">Acabamento</option><option value="QUAL">Qualidade / Reprovados</option><option value="AMB">Ambiental</option></select>
      <div className="relative min-w-[220px] flex-1"><Search size={14} className="absolute left-3 top-3 text-slate-400"/><input value={busca} onChange={e=>setBusca(e.target.value)} placeholder="Buscar endereço, produto ou lote…" className="h-9 w-full rounded-lg border border-[#D3E3EA] pl-9 pr-3 text-xs outline-none focus:border-[#2D8DB8]"/></div>
      <span className="text-[11px] text-slate-500">{filtradas.length} posições exibidas · Empresa {empresaId?empresaId.slice(0,8):'—'}</span>
    </section>
    {erro&&<div role="alert" className="mb-3 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"><AlertTriangle className="mr-2 inline" size={14}/>{erro}</div>}
    {pendencias.length>0&&<div className="mb-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900"><strong>Consultas parciais:</strong> {pendencias.join(' · ')}. Os indicadores não substituem dados indisponíveis.</div>}
    {carregando?<div className="rounded-xl border border-[#D3E3EA] bg-white p-8 text-center text-sm">Carregando posições reais do banco…</div>:
    <div className="grid grid-cols-1 gap-3 xl:grid-cols-[1.25fr_.75fr]">
      <section className="rounded-xl border border-[#D3E3EA] bg-white p-3">
        <div className="mb-3 flex items-center justify-between"><h2 className="flex items-center gap-2 text-sm font-bold"><Boxes size={16}/> Mapa de posições</h2><span className="text-[11px] text-slate-500">Selecione um endereço para ver os lotes</span></div>
        <div className="mb-3 flex flex-wrap gap-2 text-[10px]">{Object.entries(stateLabel).filter(([key])=>key!=='livre').map(([key,label])=><span key={key} className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-2 py-1"><i className={'h-2 w-2 rounded-full '+(key==='aprovado'?'bg-emerald-500':key==='acabamento'?'bg-amber-500':key==='reprovado'?'bg-rose-500':'bg-slate-400')}/>{label}</span>)}<span className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-2 py-1"><i className="h-2 w-2 rounded-full bg-slate-200"/>Livre</span></div>
        {filtradas.length===0?<div className="rounded-lg border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500">Nenhum endereço cadastrado para este filtro. Cadastre primeiro em Estoque → Endereços físicos.</div>:
        <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
          {filtradas.map(pos=>{
            const first=pos.saldos[0],lot=first?loteMap.get(first.lote_id):undefined
            const state=first?stateOf(lot,pos.endereco):'livre'
            const selected=selecionado===pos.endereco.id
            const cls=state==='aprovado'?'border-emerald-300 bg-emerald-50':state==='acabamento'?'border-amber-300 bg-amber-50':state==='reprovado'?'border-rose-300 bg-rose-50':state==='pendente'?'border-slate-300 bg-slate-50':'border-[#D3E3EA] bg-white'
            return <button key={pos.endereco.id} onClick={()=>setSelecionado(pos.endereco.id)} className={'min-h-[112px] rounded-xl border p-3 text-left transition hover:shadow-sm '+cls+(selected?' ring-2 ring-[#2D8DB8]':'')}>
              <div className="flex items-start justify-between gap-2"><strong className="break-all text-xs">{pos.endereco.codigo}</strong><span className="text-[9px] font-bold uppercase">{pos.saldos.length?'OCUPADO':'LIVRE'}</span></div>
              <div className="mt-2 text-[10px] text-slate-600">{pos.endereco.descricao||pos.endereco.tipo} · {pos.endereco.rua}/{pos.endereco.prateleira}/{pos.endereco.nivel}</div>
              <div className="mt-2 text-[11px] font-semibold">{pos.saldos.length?fmt(pos.saldos.reduce((sum,s)=>sum+Number(s.quantidade),0))+' un.':stateLabel.livre}</div>
              {first&&<div className="mt-1 truncate text-[10px] text-slate-600">{lot?.numero_lote||'Lote sem identificação'}</div>}
            </button>
          })}
        </div>}
      </section>
      <aside className="rounded-xl border border-[#D3E3EA] bg-white p-3">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-bold"><ClipboardList size={16}/> Detalhes do endereço</h2>
        {!atual?<p className="text-xs text-slate-500">Selecione uma posição no mapa.</p>:<>
          <div className="rounded-lg bg-[#F4FBFD] p-3"><div className="text-[10px] font-bold uppercase text-[#2D8DB8]">Endereço selecionado</div><div className="mt-1 text-base font-bold">{atual.endereco.codigo}</div><div className="text-xs text-slate-500">{atual.endereco.descricao||atual.endereco.tipo}</div></div>
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs"><div><span className="text-slate-500">Rua / prateleira</span><strong className="block">{atual.endereco.rua} / {atual.endereco.prateleira}</strong></div><div><span className="text-slate-500">Nível</span><strong className="block">{atual.endereco.nivel}</strong></div><div><span className="text-slate-500">Setor</span><strong className="block">{sector(atual.endereco.codigo)}</strong></div><div><span className="text-slate-500">Situação</span><strong className="block">{atual.saldos.length?'Ocupado':'Livre'}</strong></div></div>
          <div className="mt-4 border-t border-slate-100 pt-3"><h3 className="mb-2 text-xs font-bold">Lotes e saldos vinculados</h3>
            {atual.saldos.length===0?<p className="text-xs text-slate-500">Endereço sem saldo registrado.</p>:<div className="space-y-2">{atual.saldos.map(s=>{
              const lot=loteMap.get(s.lote_id),prod=produtoMap.get(s.produto_id),rnc=rncMap.get(s.lote_id)
              return <article key={s.id} className="rounded-lg border border-slate-200 p-2 text-xs"><div className="flex justify-between gap-2"><strong>{prod?.codigo||'Produto sem cadastro'}</strong><strong className="tabular-nums">{fmt(Number(s.quantidade))} {prod?.unidade_medida||'un.'}</strong></div><div className="mt-1 text-slate-600">{prod?.descricao_tecnica||'Descrição indisponível'}</div><div className="mt-1 flex flex-wrap gap-2 text-[10px]"><span>Lote: {lot?.numero_lote||'—'}</span><span>Validade: {lot?.validade_em||'—'}</span><span>Status: {lot?.status||'—'}</span></div>
                {sector(atual.endereco.codigo)==='EXP'&&<div className="mt-2 rounded bg-slate-50 p-2 text-[10px] text-slate-600">Reserva de pedido: não exibida porque o contrato consultado não fornece vínculo de reserva por lote/endereço.</div>}
                {sector(atual.endereco.codigo)==='AC'&&<div className="mt-2 rounded bg-amber-50 p-2 text-[10px] text-amber-900">C.C.P.P.: vínculo não disponível nas colunas do contrato WMS consultado; não será inferido.</div>}
                {(sector(atual.endereco.codigo)==='QUAL'||lot?.status==='bloqueado')&&<div className="mt-2 rounded bg-rose-50 p-2 text-[10px] text-rose-900">Não conforme · RNC: {rnc?.codigo||'sem RNC vinculada'} · FRT-GQ-004: vínculo documental não consta no contrato consultado.</div>}
              </article>
            })}</div>}
          </div>
        </>}
        <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-[10px] leading-relaxed text-amber-900"><strong>Operações protegidas:</strong> transferência, bloqueio, liberação, reserva e impressão de etiqueta ficam desabilitados nesta entrega inicial. O schema consultado não oferece RPC transacional confirmada para essas ações nem campos C.C.P.P./FRT-GQ-004. Não será alterado saldo diretamente pela tela.</div>
      </aside>
    </div>}
    <footer className="mt-3 text-[10px] text-slate-500">Leitura tenant-scoped via erp_current_empresa_id() e RLS · {saldos.length} linhas de saldo positivas · {rncs.length} registros RNC consultados.</footer>
  </main>
}
