/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO: 2026-12-01
 * @REVISAO: REV-MTR-COLETA-BORRACHA-IT-AC-001-20261201-01
 * @STATUS: INTERFACE INICIAL; PERSISTENCIA BLOQUEADA ATE CONTRATO AMBIENTAL/RPC/RLS
 */
import { useCallback, useEffect, useState } from 'react'
import { AlertTriangle, FileText, RefreshCw, ShieldAlert, Truck, Scale, Paperclip, Recycle } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'

type RpncAmbiental = {
  id: string
  numero_rpnc: string
  descricao_nao_conformidade: string | null
  status: string | null
  origem: string | null
  disposicao_fisica: string | null
  quantidade_segregada: number | null
  quantidade_afetada: number | null
  criado_em: string
}
const input = 'h-9 w-full rounded-lg border border-[#D3E3EA] bg-white px-2.5 text-xs font-semibold text-[#123B50] outline-none focus:border-[#2D8DB8]'
const label = 'grid gap-1 text-[10px] font-bold uppercase tracking-wide text-slate-500'
const fmt = (n:number) => Number(n || 0).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:3})

export default function ManifestoAmbientalMTR() {
  const [empresaId,setEmpresaId] = useState('')
  const [records,setRecords] = useState<RpncAmbiental[]>([])
  const [selected,setSelected] = useState<string[]>([])
  const [mtrBusca,setMtrBusca] = useState('')
  const [statusFiltro,setStatusFiltro] = useState('TODOS')
  const [codigoResiduo,setCodigoResiduo] = useState('07 02 99')
  const [classe,setClasse] = useState('Pendente de classificação técnica')
  const [acondicionamento,setAcondicionamento] = useState('Sólido / embalagem a definir')
  const [transportador,setTransportador] = useState('')
  const [licencaTransp,setLicencaTransp] = useState('')
  const [validadeTransp,setValidadeTransp] = useState('')
  const [destinador,setDestinador] = useState('')
  const [licencaDest,setLicencaDest] = useState('')
  const [validadeDest,setValidadeDest] = useState('')
  const [placa,setPlaca] = useState('')
  const [motorista,setMotorista] = useState('')
  const [pesoSaida,setPesoSaida] = useState('')
  const [responsavel,setResponsavel] = useState('')
  const [mtrNumero,setMtrNumero] = useState('')
  const [error,setError] = useState('')
  const [loading,setLoading] = useState(true)
  const [notice,setNotice] = useState('')

  const load = useCallback(async()=>{
    setLoading(true);setError('')
    try {
      const tenant=await supabase.rpc('erp_current_empresa_id')
      if(tenant.error) throw tenant.error
      if(typeof tenant.data!=='string'||!tenant.data) throw new Error('Empresa da sessão não identificada.')
      const result=await supabase.from('erp_rpnc')
        .select('id,numero_rpnc,descricao_nao_conformidade,status,origem,disposicao_fisica,quantidade_segregada,quantidade_afetada,criado_em')
        .eq('empresa_id',tenant.data).order('criado_em',{ascending:false}).limit(500)
      if(result.error) throw result.error
      setEmpresaId(tenant.data);setRecords((result.data??[]) as RpncAmbiental[])
    } catch(cause) { setError(cause instanceof Error?cause.message:'Falha ao consultar rejeitos reais da Qualidade.') }
    finally { setLoading(false) }
  },[])
  useEffect(()=>{void load()},[load])

  const rejected=records.filter(r=>String(r.disposicao_fisica??'').toUpperCase().includes('AMB-COLETA'))
  const visible=rejected.filter(r=>(!mtrBusca||r.numero_rpnc.toLowerCase().includes(mtrBusca.toLowerCase()))&&(statusFiltro==='TODOS'||String(r.status).toUpperCase()===statusFiltro))
  const selectedRows=rejected.filter(r=>selected.includes(r.id))
  const total=selectedRows.reduce((s,r)=>s+Number(r.quantidade_segregada??r.quantidade_afetada??0),0)
  const pendentes=0
  const yearTotal='—'
  const block=()=>{
    setNotice('')
    setError('Operação bloqueada com segurança: o banco conectado não possui tabelas/contratos de MTR, transportadores/destinadores licenciados, CDF ou baixa ambiental. Não foi gerado manifesto nem alterado estoque.')
  }
  const licenseOk=(date:string)=>Boolean(date)&&new Date(date+'T23:59:59').getTime()>=Date.now()
  const licensesValid=licenseOk(validadeTransp)&&licenseOk(validadeDest)
  const ready=selectedRows.length>0&&transportador.trim()&&destinador.trim()&&placa.trim()&&motorista.trim()&&responsavel.trim()&&Number(pesoSaida)>0&&licensesValid

  return <main data-synqra-density="30px" className="min-h-full bg-[#F4FBFD] p-3 text-[#123B50] sm:p-4">
    <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <div><div className="text-[10px] font-bold uppercase tracking-wider text-[#2D8DB8]">Qualidade & Meio Ambiente / IT-AC-001 · Item 5.7</div><h1 className="text-lg font-black">Manifesto Ambiental (MTR) & Coleta de Borracha Rejeitada</h1><p className="text-[11px] text-slate-500">Segregação de borracha vulcanizada · AMB-COLETA · rastreabilidade do CDF</p></div>
      <button onClick={()=>void load()} className="inline-flex h-8 items-center gap-2 rounded-lg border border-[#D3E3EA] bg-white px-3 text-xs font-bold"><RefreshCw size={14}/> Atualizar</button>
    </header>
    <section className="mb-3 grid grid-cols-1 gap-2 lg:grid-cols-[1fr_1fr_1fr_auto_auto]">
      <input className={input} value={mtrBusca} onChange={e=>setMtrBusca(e.target.value)} placeholder="Nº MTR / RPNC (busca)"/>
      <select className={input} value={codigoResiduo} onChange={e=>setCodigoResiduo(e.target.value)}><option>07 02 99</option><option>Consultar classificação IBAMA</option></select>
      <select className={input} value={statusFiltro} onChange={e=>setStatusFiltro(e.target.value)}><option value="TODOS">Todos os status</option><option value="ABERTO">Aguardando coleta / MTR</option><option value="COLETADO">Coletado</option><option value="CDF_PENDENTE">CDF pendente</option><option value="CONCLUIDO">Concluído</option></select>
      <button onClick={()=>void load()} className="h-9 rounded-lg border border-[#D3E3EA] bg-white px-3 text-xs font-bold">Puxar saldo</button>
      <button onClick={block} className="h-9 rounded-lg bg-[#E6A34A] px-3 text-xs font-black text-[#123B50]">+ Novo MTR</button>
    </section>
    <section className="mb-3 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <article className="min-h-[92px] rounded-xl border border-[#D3E3EA] bg-white p-3"><div className="text-[10px] font-bold uppercase text-slate-500">Saldo rejeitado em AMB-COLETA</div><strong className="mt-2 block text-2xl">—</strong><span className="text-[10px] text-slate-500">Sem saldo ambiental persistido no banco</span></article>
      <article className="min-h-[92px] rounded-xl border border-[#D3E3EA] bg-white p-3"><div className="text-[10px] font-bold uppercase text-slate-500">Peso selecionado para coleta</div><strong className="mt-2 block text-2xl tabular-nums">{fmt(total)}</strong><span className="text-[10px] text-slate-500">Quantidade informada na RPNC; unidade não confirmada como kg</span></article>
      <article className="min-h-[92px] rounded-xl border border-[#D3E3EA] bg-white p-3"><div className="text-[10px] font-bold uppercase text-slate-500">Destinado no ano</div><strong className="mt-2 block text-2xl">{yearTotal}</strong><span className="text-[10px] text-slate-500">Histórico de manifestos ainda não disponível</span></article>
      <article className="min-h-[92px] rounded-xl border border-[#D3E3EA] bg-white p-3"><div className="text-[10px] font-bold uppercase text-slate-500">Certificados CDF pendentes</div><strong className="mt-2 block text-2xl">{pendentes.toString().padStart(2,'0')}</strong><span className="text-[10px] text-slate-500">Controle CDF ainda não cadastrado</span></article>
    </section>
    {error&&<div role="alert" className="mb-3 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"><AlertTriangle className="mr-2 inline" size={14}/>{error}</div>}
    {notice&&<div role="status" className="mb-3 rounded-lg border border-sky-200 bg-sky-50 p-3 text-xs">{notice}</div>}
    <div className="grid grid-cols-1 gap-3 xl:grid-cols-[1.1fr_.9fr]">
      <section className="rounded-xl border border-[#D3E3EA] bg-white p-3">
        <h2 className="mb-2 text-sm font-black">1. Lotes / caixas de borracha vulcanizada rejeitada (5.7)</h2>
        <div className="overflow-x-auto rounded-lg border border-[#D3E3EA]"><table className="w-full min-w-[680px] text-left text-xs"><thead className="bg-[#EAF4F8] text-[10px] uppercase"><tr><th className="p-2">Sel.</th><th className="p-2">Origem / RPNC</th><th className="p-2">Descrição / elastômero</th><th className="p-2">Disposição</th><th className="p-2 text-right">Quantidade</th></tr></thead><tbody>
        {visible.map(r=><tr key={r.id} className="border-t border-slate-100"><td className="p-2"><input type="checkbox" checked={selected.includes(r.id)} onChange={()=>setSelected(s=>s.includes(r.id)?s.filter(id=>id!==r.id):[...s,r.id])}/></td><td className="p-2 font-bold">{r.numero_rpnc}</td><td className="p-2">{r.descricao_nao_conformidade||'—'}</td><td className="p-2">{r.disposicao_fisica||'—'}</td><td className="p-2 text-right tabular-nums">{fmt(Number(r.quantidade_segregada??r.quantidade_afetada??0))}</td></tr>)}
        {!visible.length&&<tr><td colSpan={5} className="p-6 text-center text-slate-500">{loading?'Consultando RPNCs...':'Nenhuma RPNC com disposição AMB-COLETA encontrada. Nenhum registro fictício foi criado.'}</td></tr>}
        </tbody></table></div>
        <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900"><div className="flex items-center gap-2 font-black"><ShieldAlert size={15}/> Regra IT-AC-001 (5.7)</div><p className="mt-1">Borracha vulcanizada prensada não pode ser enviada ao moinho. A destinação deve ocorrer por transportador e destinador licenciados, com MTR e CDF vinculados à origem e à pesagem.</p><p className="mt-1 font-bold">Registros atualmente identificados em AMB-COLETA: {rejected.length} · Empresa: {empresaId?empresaId.slice(0,8):'—'}</p></div>
        <div className="mt-3 flex flex-wrap gap-2"><button onClick={block} className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#D3E3EA] px-3 text-xs font-bold"><FileText size={14}/> Imprimir etiqueta de rejeitado</button><button onClick={block} className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#D3E3EA] px-3 text-xs font-bold"><Paperclip size={14}/> Anexar CDF de retorno</button></div>
      </section>
      <section className="rounded-xl border border-[#D3E3EA] bg-white p-3">
        <h2 className="mb-3 text-sm font-black">2. Transportador, destinador licenciado & emissão MTR</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className={label}>Código resíduo IBAMA<input className={input} value={codigoResiduo} onChange={e=>setCodigoResiduo(e.target.value)}/></label>
          <label className={label}>Classe NBR 10004<select className={input} value={classe} onChange={e=>setClasse(e.target.value)}><option>Pendente de classificação técnica</option><option>Classe I — Perigoso</option><option>Classe II A — Não inerte</option><option>Classe II B — Inerte</option></select></label>
          <label className={label}>Estado físico / acondicionamento<input className={input} value={acondicionamento} onChange={e=>setAcondicionamento(e.target.value)}/></label>
          <div className="sm:col-span-2 border-t border-slate-100 pt-2 text-[11px] font-black uppercase text-slate-600"><Truck className="mr-1 inline" size={14}/> Empresa transportadora licenciada</div>
          <label className={label}>Transportador<input className={input} value={transportador} onChange={e=>setTransportador(e.target.value)} placeholder="Selecionar cadastro homologado"/></label>
          <label className={label}>Licença ambiental / LO<input className={input} value={licencaTransp} onChange={e=>setLicencaTransp(e.target.value)} placeholder="Nº da licença"/></label>
          <label className={label}>Validade da licença<input className={input} type="date" value={validadeTransp} onChange={e=>setValidadeTransp(e.target.value)}/></label>
          <div className="sm:col-span-2 border-t border-slate-100 pt-2 text-[11px] font-black uppercase text-slate-600"><Recycle className="mr-1 inline" size={14}/> Destinador final licenciado</div>
          <label className={label}>Destinador<input className={input} value={destinador} onChange={e=>setDestinador(e.target.value)} placeholder="Selecionar cadastro homologado"/></label>
          <label className={label}>Licença de operação / LO<input className={input} value={licencaDest} onChange={e=>setLicencaDest(e.target.value)} placeholder="Nº da licença"/></label>
          <label className={label}>Validade da licença<input className={input} type="date" value={validadeDest} onChange={e=>setValidadeDest(e.target.value)}/></label>
          <label className={label}>Placa do veículo<input className={input} value={placa} onChange={e=>setPlaca(e.target.value)} placeholder="Placa"/></label>
          <label className={label}>Motorista<input className={input} value={motorista} onChange={e=>setMotorista(e.target.value)} placeholder="Nome do motorista"/></label>
          <div className="sm:col-span-2 border-t border-slate-100 pt-2 text-[11px] font-black uppercase text-slate-600"><Scale className="mr-1 inline" size={14}/> Conferência de saída & CDF</div>
          <label className={label}>Peso conferido na balança (kg)<input className={input} type="number" min="0" step="0.001" value={pesoSaida} onChange={e=>setPesoSaida(e.target.value)}/></label>
          <label className={label}>Responsável Qualidade / Expedição<input className={input} value={responsavel} onChange={e=>setResponsavel(e.target.value)}/></label>
          <label className={label}>Nº MTR externo<input className={input} value={mtrNumero} onChange={e=>setMtrNumero(e.target.value)} placeholder="Preencher após emissão no sistema ambiental"/></label>
        </div>
        <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-900"><strong>Validação de compliance:</strong> as duas datas de validade precisam estar vigentes. O formulário ainda não consulta cadastros oficiais nem valida autenticidade das licenças. {licensesValid?'Datas informadas ainda exigem conferência documental.':'Licenças sem validade confirmada.'}</div>
        <div className="mt-3 flex flex-wrap gap-2"><button onClick={block} className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#D3E3EA] bg-white px-3 text-xs font-bold"><FileText size={14}/> Gerar PDF MTR</button><button onClick={block} disabled={!ready} className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#123B50] px-4 text-xs font-bold text-white disabled:opacity-40">Confirmar coleta & baixa</button></div>
        <p className="mt-3 text-[10px] leading-relaxed text-slate-500">Campos desta tela são rascunho local. Não há tabela MTR/CDF, cadastro de licenças ambientais, armazenamento de anexos ou RPC de baixa ambiental no projeto conectado. A emissão e a baixa permanecem bloqueadas até migration aditiva, RLS/grants, validação documental e RPC atômica. Nenhum manifesto foi emitido.</p>
      </section>
    </div>
    <section className="mt-3 rounded-xl border border-[#D3E3EA] bg-white p-3"><h2 className="mb-2 text-sm font-black">3. Histórico de coletas & certificados de destinação final (CDF)</h2><div className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">Histórico MTR/CDF indisponível: não existe contrato de persistência ambiental no schema atual. Anexe o CDF somente após o módulo ambiental ser habilitado.</div></section>
  </main>
}
