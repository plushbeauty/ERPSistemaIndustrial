/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-01
 * @REVISAO: REV-MOAGEM-REAPROVEITAMENTO-IT-AC-001-20261201-01
 * @STATUS_APROVACAO: IMPLEMENTACAO INICIAL AUTORIZADA PELO PROPRIETARIO; EFETIVACAO AGUARDA RPC TRANSACIONAL E CONTRATO DE ESTOQUE
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { AlertTriangle, Factory, RefreshCw, Scale, ShieldAlert, Recycle, Printer, FileText } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'

type Rpnc = {
  id: string
  numero_rpnc: string
  descricao_nao_conformidade: string
  status: string
  sgq_origem: string | null
  sgq_severidade: string | null
  quantidade_segregada: number | null
  quantidade_afetada: number | null
  criado_em: string
}
type Classificacao = { polimero: string; cor: string; origem: 'RPNC' | 'CANAL' | 'BORRA' | 'BORRACHA' }
const POLIMEROS = ['PP', 'ABS', 'PA', 'PEAD', 'PEBD', 'PS', 'PC', 'POM', 'PVC', 'OUTRO']
const CORES = ['PRETO', 'NATURAL', 'BRANCO', 'AZUL', 'VERMELHO', 'AMARELO', 'OUTRA']
const fmt = (value: number) => Number(value || 0).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 3 })
const input = 'h-9 w-full rounded-lg border border-[#D3E3EA] bg-white px-2.5 text-xs font-semibold text-[#123B50] outline-none focus:border-[#2D8DB8]'

export default function ControleMoagemReaproveitamento() {
  const [empresaId, setEmpresaId] = useState('')
  const [records, setRecords] = useState<Rpnc[]>([])
  const [selected, setSelected] = useState<string[]>([])
  const [classifications, setClassifications] = useState<Record<string, Classificacao>>({})
  const [weightsKg, setWeightsKg] = useState<Record<string, string>>({})
  const [polimeroFiltro, setPolimeroFiltro] = useState('TODOS')
  const [corFiltro, setCorFiltro] = useState('TODAS')
  const [origemFiltro, setOrigemFiltro] = useState('TODAS')
  const [polimeroLote, setPolimeroLote] = useState('PP')
  const [corLote, setCorLote] = useState('PRETO')
  const [equipamento, setEquipamento] = useState('')
  const [pesoLiquido, setPesoLiquido] = useState('')
  const [endereco, setEndereco] = useState('')
  const [operador, setOperador] = useState('')
  const borrachaKg: number | null = null
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try {
      const tenant = await supabase.rpc('erp_current_empresa_id')
      if (tenant.error) throw tenant.error
      if (typeof tenant.data !== 'string' || !tenant.data) throw new Error('Empresa da sessão não identificada.')
      const result = await supabase.from('erp_rpnc')
        .select('id,numero_rpnc,descricao_nao_conformidade,status,sgq_origem,sgq_severidade,quantidade_segregada,quantidade_afetada,criado_em')
        .eq('empresa_id', tenant.data)
        .order('criado_em', { ascending: false })
        .limit(250)
      if (result.error) throw result.error
      setEmpresaId(tenant.data)
      setRecords((result.data ?? []) as Rpnc[])
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Falha ao carregar a fila real de RPNCs.')
    } finally { setLoading(false) }
  }, [])

  useEffect(() => { void load() }, [load])

  const queue = useMemo(() => records.filter(row => {
    const classification = classifications[row.id]
    const originOk = origemFiltro === 'TODAS' || (classification?.origem ?? 'RPNC') === origemFiltro
    const polymerOk = polimeroFiltro === 'TODOS' || classification?.polimero === polimeroFiltro
    const colorOk = corFiltro === 'TODAS' || classification?.cor === corFiltro
    return originOk && polymerOk && colorOk
  }), [records, classifications, origemFiltro, polimeroFiltro, corFiltro])

  const selectedRows = useMemo(() => records.filter(row => selected.includes(row.id)), [records, selected])
  const inputKg = selectedRows.reduce((sum, row) => sum + Number(weightsKg[row.id] ?? 0), 0)
  const outputKg = Number(pesoLiquido)
  const lossKg = Number.isFinite(outputKg) && outputKg >= 0 ? Math.max(0, inputKg - outputKg) : 0
  const lossPercent = inputKg > 0 ? (lossKg / inputKg) * 100 : 0
  const hasRubber = selectedRows.some(row => classifications[row.id]?.origem === 'BORRACHA')
  const mixValid = selectedRows.length > 0 && selectedRows.every(row =>
    classifications[row.id]?.polimero === polimeroLote &&
    classifications[row.id]?.cor === corLote &&
    classifications[row.id]?.origem !== 'BORRACHA' &&
    Boolean(classifications[row.id]?.polimero) && Boolean(classifications[row.id]?.cor),
  )
  const pendingClassification = selectedRows.some(row => !classifications[row.id]?.polimero || !classifications[row.id]?.cor)
  const pendingWeight = selectedRows.some(row => !(Number(weightsKg[row.id]) > 0))
  const awaiting = records.filter(row => !['ENCERRADA', 'CANCELADA', 'CONCLUIDA'].includes(String(row.status).toUpperCase()))
    .reduce((sum, row) => sum + Number(row.quantidade_segregada ?? row.quantidade_afetada ?? 0), 0)

  const toggle = (row: Rpnc) => {
    const isSelected = selected.includes(row.id)
    setSelected(current => isSelected ? current.filter(id => id !== row.id) : [...current, row.id])
    if (!isSelected && !classifications[row.id]) setClassifications(current => ({
      ...current, [row.id]: { polimero: '', cor: '', origem: 'RPNC' },
    }))
  }
  const updateClassification = (id: string, patch: Partial<Classificacao>) => {
    setClassifications(current => ({ ...current, [id]: { ...(current[id] ?? { polimero: '', cor: '', origem: 'RPNC' }), ...patch } }))
  }

  const notifyBlocked = () => {
    setError('Confirmação bloqueada: o repositório ainda não possui RPC/migration transacional de moagem que crie genealogia, movimento de estoque, custo de sucata e MTR atomicamente. Nenhum saldo foi alterado.')
    setNotice('')
  }

  return <main data-synqra-density="30px" className="min-h-full bg-[#F4FBFD] p-3 text-[#123B50] sm:p-4">
    <header className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#D3E3EA] pb-3">
      <div className="flex items-center gap-2"><Factory size={21}/><div>
        <div className="text-[10px] font-bold uppercase tracking-wider text-[#2D8DB8]">Produção & Qualidade · IT-AC-001 · item 5.7</div>
        <h1 className="text-base font-black">Controle de Moagem e Reaproveitamento de Plásticos</h1>
        <p className="text-xs text-slate-500">Fila real de RPNCs, segregação por polímero/cor e balanço de massa preliminar.</p>
      </div></div>
      <button onClick={() => void load()} disabled={loading} className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#D3E3EA] bg-white px-3 text-xs font-bold"><RefreshCw size={14}/> Atualizar fila</button>
    </header>

    <section className="mb-4 grid grid-cols-1 items-end gap-2 rounded-xl border border-[#D3E3EA] bg-white p-3 md:grid-cols-[1fr_1fr_1.15fr_auto_auto]">
      <label className="grid gap-1 text-[10px] font-bold uppercase text-slate-500">Tipo polímero / material
        <select className={input} value={polimeroFiltro} onChange={e=>setPolimeroFiltro(e.target.value)}><option value="TODOS">Todos os polímeros</option>{POLIMEROS.map(x=><option key={x}>{x}</option>)}</select>
      </label>
      <label className="grid gap-1 text-[10px] font-bold uppercase text-slate-500">Cor / pigmentação
        <select className={input} value={corFiltro} onChange={e=>setCorFiltro(e.target.value)}><option value="TODAS">Todas as cores</option>{CORES.map(x=><option key={x}>{x}</option>)}</select>
      </label>
      <label className="grid gap-1 text-[10px] font-bold uppercase text-slate-500">Origem do material
        <select className={input} value={origemFiltro} onChange={e=>setOrigemFiltro(e.target.value)}><option value="TODAS">Todas as origens</option><option value="RPNC">RPNC</option><option value="CANAL">Canal</option><option value="BORRA">Borra plástica</option><option value="BORRACHA">Borracha vulcanizada</option></select>
      </label>
      <button onClick={()=>void load()} className="h-9 rounded-lg bg-[#123B50] px-4 text-xs font-bold text-white">Puxar fila</button>
      <button onClick={()=>{setSelected([]);setPesoLiquido('');setEquipamento('');setEndereco('');setOperador('');setNotice('Novo apontamento iniciado. Selecione e classifique as fontes reais antes de qualquer confirmação.')}} className="h-9 rounded-lg border border-[#E6A34A] bg-[#FFF7E8] px-4 text-xs font-bold text-[#9A5B00]">+ Novo lote</button>
    </section>

    <section className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <article className="min-h-[92px] rounded-xl border border-[#D3E3EA] bg-white p-3"><div className="text-[10px] font-bold uppercase text-slate-500">Quantidade segregada · RPNC</div><strong className="mt-2 block text-2xl tabular-nums">{fmt(awaiting)}</strong><span className="text-[10px] text-slate-500">Unidade original não definida no contrato · {records.length} registros</span></article>
      <article className="min-h-[92px] rounded-xl border border-[#D3E3EA] bg-white p-3"><div className="text-[10px] font-bold uppercase text-slate-500">Selecionado para moagem</div><strong className="mt-2 block text-2xl tabular-nums">{fmt(inputKg)} kg</strong><span className="text-[10px] text-slate-500">{selectedRows.length} itens selecionados</span></article>
      <article className="min-h-[92px] rounded-xl border border-[#D3E3EA] bg-white p-3"><div className="text-[10px] font-bold uppercase text-slate-500">Peso líquido informado</div><strong className="mt-2 block text-2xl tabular-nums">{fmt(Number.isFinite(outputKg)?outputKg:0)} kg</strong><span className="text-[10px] text-slate-500">Informação local, ainda não persistida</span></article>
      <article className="min-h-[92px] rounded-xl border border-[#D3E3EA] bg-white p-3"><div className="flex items-center gap-1 text-[10px] font-bold uppercase text-slate-500"><Recycle size={13}/> Borracha p/ coleta ambiental</div><strong className="mt-2 block text-2xl tabular-nums">{borrachaKg === null ? '—' : fmt(borrachaKg)} kg</strong><span className="text-[10px] text-slate-500">Saldo não consultável: falta contrato de rejeitos/MTR</span></article>
    </section>

    {error && <div role="alert" className="mb-3 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"><AlertTriangle className="mr-2 inline" size={14}/>{error}</div>}
    {notice && <div role="status" className="mb-3 rounded-lg border border-sky-200 bg-sky-50 p-3 text-xs text-sky-900">{notice}</div>}
    <div className="grid grid-cols-1 gap-3 xl:grid-cols-[1.1fr_.9fr]">
      <section className="rounded-xl border border-[#D3E3EA] bg-white p-3">
        <h2 className="mb-2 text-sm font-black">1. Fila de peças injetadas condenadas & canais para moagem</h2>
        <div className="overflow-x-auto rounded-lg border border-[#D3E3EA]">
          <table className="w-full min-w-[840px] text-left text-xs">
            <thead className="bg-[#EAF4F8] text-[10px] uppercase text-[#123B50]"><tr><th className="p-2">Sel.</th><th className="p-2">Origem / Ref.</th><th className="p-2">Polímero</th><th className="p-2">Cor</th><th className="p-2 text-right">Qtd. seg.</th><th className="p-2">Peso aferido (kg)</th><th className="p-2">Status</th></tr></thead>
            <tbody>{queue.map(row=>{const c=classifications[row.id]??{polimero:'',cor:'',origem:'RPNC' as const};return <tr key={row.id} className="border-t border-slate-100">
              <td className="p-2"><input type="checkbox" checked={selected.includes(row.id)} onChange={()=>toggle(row)} aria-label={'Selecionar '+row.numero_rpnc}/></td>
              <td className="p-2"><strong>{row.numero_rpnc}</strong><div className="max-w-[260px] truncate text-[10px] text-slate-500">{row.descricao_nao_conformidade}</div><select aria-label="Origem do material" className="mt-1 h-7 max-w-[170px] rounded border border-slate-200 px-1 text-[10px]" value={c.origem} onChange={e=>updateClassification(row.id,{origem:e.target.value as Classificacao['origem']})}><option value="RPNC">RPNC · plástico injetado</option><option value="CANAL">Canal de injeção</option><option value="BORRA">Borra plástica</option><option value="BORRACHA">Borracha vulcanizada · AMB-COLETA</option></select></td>
              <td className="p-2"><select className="h-8 rounded border border-slate-200 px-1" value={c.polimero} onChange={e=>updateClassification(row.id,{polimero:e.target.value})}><option value="">Classificar…</option>{POLIMEROS.map(x=><option key={x}>{x}</option>)}</select></td>
              <td className="p-2"><select className="h-8 rounded border border-slate-200 px-1" value={c.cor} onChange={e=>updateClassification(row.id,{cor:e.target.value})}><option value="">Classificar…</option>{CORES.map(x=><option key={x}>{x}</option>)}</select></td>
              <td className="p-2 text-right tabular-nums">{fmt(Number(row.quantidade_segregada??row.quantidade_afetada??0))}</td><td className="p-2"><input aria-label={"Peso aferido em kg para "+row.numero_rpnc} type="number" min="0" step="0.001" className="h-8 w-28 rounded border border-slate-200 px-2 text-right" value={weightsKg[row.id]??''} onChange={e=>setWeightsKg(current=>({...current,[row.id]:e.target.value}))} placeholder="kg"/></td>
              <td className="p-2"><span className="rounded bg-amber-50 px-2 py-1 text-[10px] font-bold text-amber-800">{row.status}</span></td>
            </tr>})}
            {queue.length===0&&<tr><td colSpan={7} className="p-6 text-center text-slate-500">{loading?'Carregando RPNCs…':'Nenhuma RPNC encontrada para este filtro.'}</td></tr>}</tbody>
          </table>
        </div>
        <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900">
          <div className="flex items-center gap-2 font-black"><ShieldAlert size={15}/> 3. Controle de rejeitos de borracha vulcanizada</div>
          <p className="mt-1">IT-AC-001 (5.7): peças prensadas de borracha vulcanizada NÃO podem entrar no moinho. Devem ser segregadas na área física AMB-COLETA e destinadas por empresa licenciada, com emissão e registro do MTR.</p>
          <div className="mt-2 flex flex-wrap items-center gap-2"><span className="font-bold">Saldo acumulado:</span><strong>{borrachaKg===null?'Não consultado':fmt(borrachaKg)+' kg'}</strong><button onClick={notifyBlocked} className="inline-flex h-8 items-center gap-1 rounded border border-rose-300 bg-white px-3 text-[10px] font-bold"><FileText size={13}/> Registrar / emitir MTR</button></div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2"><button onClick={notifyBlocked} className="h-9 rounded-lg border border-[#D3E3EA] bg-white px-3 text-xs font-bold">Histórico de lotes moídos</button><button onClick={notifyBlocked} className="h-9 rounded-lg border border-[#D3E3EA] bg-white px-3 text-xs font-bold">Relatório abatimento sucata / custo</button></div>
      </section>

      <section className="rounded-xl border border-[#D3E3EA] bg-white p-3">
        <h2 className="mb-3 text-sm font-black">2. Apontamento de moagem & geração de lote</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-[10px] font-bold uppercase text-slate-500">Equipamento / moinho<input className={input} value={equipamento} onChange={e=>setEquipamento(e.target.value)} placeholder="Selecione o moinho cadastrado"/></label>
          <label className="grid gap-1 text-[10px] font-bold uppercase text-slate-500">Tipo polímero segregado<select className={input} value={polimeroLote} onChange={e=>setPolimeroLote(e.target.value)}>{POLIMEROS.map(x=><option key={x}>{x}</option>)}</select></label>
          <label className="grid gap-1 text-[10px] font-bold uppercase text-slate-500">Cor / classificação<select className={input} value={corLote} onChange={e=>setCorLote(e.target.value)}>{CORES.map(x=><option key={x}>{x}</option>)}</select></label>
          <label className="grid gap-1 text-[10px] font-bold uppercase text-slate-500">Endereço estoque moído<input className={input} value={endereco} onChange={e=>setEndereco(e.target.value)} placeholder="Endereço validado no estoque"/></label>
          <label className="grid gap-1 text-[10px] font-bold uppercase text-slate-500">Peso bruto selecionado (kg)<input className={input+' bg-slate-50'} readOnly value={fmt(inputKg)}/></label>
          <label className="grid gap-1 text-[10px] font-bold uppercase text-slate-500">Peso líquido moído (kg)<input className={input} type="number" min="0" step="0.001" value={pesoLiquido} onChange={e=>setPesoLiquido(e.target.value)} placeholder="Peso real da balança"/></label>
          <label className="grid gap-1 text-[10px] font-bold uppercase text-slate-500">Perda / finos (kg · %)<input className={input+' bg-slate-50'} readOnly value={fmt(lossKg)+' kg · '+fmt(lossPercent)+'%'}/></label>
          <label className="grid gap-1 text-[10px] font-bold uppercase text-slate-500">Operador moagem<input className={input} value={operador} onChange={e=>setOperador(e.target.value)} placeholder="Identificação do operador"/></label>
        </div>
        <div className="mt-3 rounded-lg border border-[#D3E3EA] bg-[#F4FBFD] p-3 text-xs">
          <div className="font-black">Balanço de massa</div>
          <div className="mt-2 grid grid-cols-3 gap-2"><div><span className="text-slate-500">Entrada</span><strong className="block">{fmt(inputKg)} kg</strong></div><div><span className="text-slate-500">Saída</span><strong className="block">{fmt(Number.isFinite(outputKg)?outputKg:0)} kg</strong></div><div><span className="text-slate-500">Perda</span><strong className="block">{fmt(lossKg)} kg</strong></div></div>
        </div>
        {(hasRubber||pendingClassification||!mixValid)&&<div className="mt-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900"><strong>Trava de qualidade:</strong> {hasRubber?'Borracha vulcanizada selecionada: moagem proibida. ':''}{pendingClassification?'Classifique polímero e cor de todos os itens. ':''}{pendingWeight?'Informe o peso aferido em kg de cada origem selecionada. ':''}{selectedRows.length>0&&!hasRubber&&!pendingClassification&&!mixValid?'Os itens não correspondem ao polímero e à cor do lote.':''}</div>}
        <div className="mt-3 flex flex-wrap gap-2">
          <button onClick={notifyBlocked} className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#E6A34A] bg-[#FFF7E8] px-3 text-xs font-bold text-[#9A5B00]"><Printer size={14}/> Imprimir etiqueta moído</button>
          <button onClick={notifyBlocked} disabled={!mixValid||hasRubber||pendingClassification||pendingWeight||!equipamento.trim()||!endereco.trim()||!operador.trim()||!(outputKg>0)||outputKg>inputKg} className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#123B50] px-4 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-40"><Scale size={14}/> Confirmar moagem & estoque</button>
        </div>
        <p className="mt-3 text-[10px] leading-relaxed text-slate-500">A classificação de polímero/cor e os pesos aferidos desta tela ainda são locais e não ficam gravados. A quantidade segregada da RPNC não foi presumida como kg. A efetivação de moagem, geração de lote, genealogia, movimento de estoque e abatimento financeiro só será habilitada após contrato RPC atômico validado no banco. Nenhum saldo é atualizado pelo navegador.</p>
      </section>
    </div>
    <footer className="mt-3 text-[10px] text-slate-500">Consultas reais tenant-scoped em erp_rpnc · Empresa {empresaId ? empresaId.slice(0,8) : '—'} · Dados demonstrativos não utilizados.</footer>
  </main>
}
