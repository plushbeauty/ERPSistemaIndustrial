/**
 * @AUTOR: FernandoSchu
 * @DATA_REVISAO_APROVACAO: 2026-12-02
 * @REVISAO: REV-PCP-MOAGEM-MISTURA-REAL-20261202-02 — CRUD via RPCs reais, RLS por empresa, paginação completa e touch tablet.
 * @STATUS_APROVACAO: Tela consolidada no módulo PCP; sem mocks ou tabelas paralelas.
 */
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { AlertTriangle, CheckCircle2, Factory, Plus, RefreshCw, Recycle, Search, Trash2 } from 'lucide-react'
import { supabase } from '../../../lib/supabaseClient'
import { fetchAllPages } from '../../../lib/supabasePagination'

type LoteMoido = {
  id: string
  empresa_id: string
  codigo_lote_moido: string
  polimero_codigo: string
  polimero_descricao: string | null
  tipo_origem: string
  lote_virgem_origem: string | null
  ordem_producao_origem: string | null
  maquina_origem: string | null
  peso_gerado_kg: number
  saldo_disponivel_kg: number
  status: string
  created_at: string
}

type RastreabilidadeMistura = {
  empresa_id: string
  mistura_id: string
  codigo_lote_mistura: string
  lote_principal_virgem: string
  produto_destino_codigo: string | null
  peso_total_mistura_kg: number
  data_mistura: string
  tipo_material: string
  codigo_lote_componente: string
  percentual: number
  peso_componente_kg: number
}

type ComponenteReciclado = {
  lote_moido_id: string
  codigo_lote: string
  percentual: number
}

const inputClass = 'erp-input w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900'
const buttonClass = 'inline-flex min-h-9 items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50'
const numberPt = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 3 })
const datePt = (value?: string | null) => value ? new Date(value).toLocaleDateString('pt-BR') : '—'

export default function ControleMoagemMistura() {
  const [empresaId, setEmpresaId] = useState<string | null>(null)
  const [canEdit, setCanEdit] = useState(false)
  const [loading, setLoading] = useState(true)
  const [savingLote, setSavingLote] = useState(false)
  const [savingMistura, setSavingMistura] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [lotesMoidos, setLotesMoidos] = useState<LoteMoido[]>([])
  const [misturas, setMisturas] = useState<RastreabilidadeMistura[]>([])
  const [busca, setBusca] = useState('')
  const [filtroStatus, setFiltroStatus] = useState('TODOS')

  const [codigoLoteMoido, setCodigoLoteMoido] = useState('')
  const [polimeroCodigo, setPolimeroCodigo] = useState('')
  const [tipoOrigem, setTipoOrigem] = useState('GALHO_INJECAO')
  const [loteVirgemOrigem, setLoteVirgemOrigem] = useState('')
  const [ordemProducaoOrigem, setOrdemProducaoOrigem] = useState('')
  const [maquinaOrigem, setMaquinaOrigem] = useState('')
  const [pesoGeradoKg, setPesoGeradoKg] = useState('')

  const [codigoLoteMistura, setCodigoLoteMistura] = useState('')
  const [lotePrincipalVirgem, setLotePrincipalVirgem] = useState('')
  const [produtoDestinoCodigo, setProdutoDestinoCodigo] = useState('')
  const [pesoTotalKg, setPesoTotalKg] = useState('')
  const [loteRecicladoSelecionadoId, setLoteRecicladoSelecionadoId] = useState('')
  const [percentualRecicladoAdd, setPercentualRecicladoAdd] = useState('')
  const [recicladosAdicionados, setRecicladosAdicionados] = useState<ComponenteReciclado[]>([])

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [tenant, viewPermission, editPermission] = await Promise.all([
        supabase.rpc('erp_current_empresa_id'),
        supabase.rpc('erp_has_permission', { p_modulo: 'pcp', p_acao: 'visualizar' }),
        supabase.rpc('erp_has_permission', { p_modulo: 'pcp', p_acao: 'editar' }),
      ])
      for (const result of [tenant, viewPermission, editPermission]) if (result.error) throw result.error
      if (typeof tenant.data !== 'string' || !tenant.data) throw new Error('Empresa ativa não identificada na sessão.')
      if (viewPermission.data !== true) throw new Error('Perfil sem permissão pcp.visualizar para acessar Moagem & Mistura.')
      const id = tenant.data
      setEmpresaId(id)
      setCanEdit(editPermission.data === true)

      const [lotes, rastreabilidade] = await Promise.all([
        fetchAllPages<LoteMoido>((from, to) => supabase
          .from('erp_moagem_lotes')
          .select('id,empresa_id,codigo_lote_moido,polimero_codigo,polimero_descricao,tipo_origem,lote_virgem_origem,ordem_producao_origem,maquina_origem,peso_gerado_kg,saldo_disponivel_kg,status,created_at', { count: 'exact' })
          .eq('empresa_id', id)
          .order('created_at', { ascending: false })
          .range(from, to)),
        fetchAllPages<RastreabilidadeMistura>((from, to) => supabase
          .from('vw_pcp_rastreabilidade_mistura')
          .select('empresa_id,mistura_id,codigo_lote_mistura,lote_principal_virgem,produto_destino_codigo,peso_total_mistura_kg,data_mistura,tipo_material,codigo_lote_componente,percentual,peso_componente_kg', { count: 'exact' })
          .eq('empresa_id', id)
          .order('data_mistura', { ascending: false })
          .range(from, to)),
      ])
      setLotesMoidos(lotes)
      setMisturas(rastreabilidade)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Falha ao carregar dados reais de moagem e mistura.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void load() }, [load])

  const lotesFiltrados = useMemo(() => {
    const term = busca.trim().toLocaleLowerCase('pt-BR')
    return lotesMoidos.filter(lote => {
      const statusOk = filtroStatus === 'TODOS' || lote.status === filtroStatus
      const termOk = !term || [lote.codigo_lote_moido, lote.polimero_codigo, lote.polimero_descricao, lote.lote_virgem_origem, lote.ordem_producao_origem]
        .some(value => String(value ?? '').toLocaleLowerCase('pt-BR').includes(term))
      return statusOk && termOk
    })
  }, [lotesMoidos, busca, filtroStatus])

  const misturasFiltradas = useMemo(() => {
    const term = busca.trim().toLocaleLowerCase('pt-BR')
    return misturas.filter(item => !term || [item.codigo_lote_mistura, item.lote_principal_virgem, item.codigo_lote_componente, item.produto_destino_codigo]
      .some(value => String(value ?? '').toLocaleLowerCase('pt-BR').includes(term)))
  }, [misturas, busca])

  const totalSaldo = lotesMoidos.reduce((sum, lote) => sum + Number(lote.saldo_disponivel_kg || 0), 0)
  const lotesDisponiveis = lotesMoidos.filter(lote => lote.status === 'DISPONIVEL' && Number(lote.saldo_disponivel_kg) > 0).length
  const percentualReciclado = recicladosAdicionados.reduce((sum, item) => sum + item.percentual, 0)
  const percentualVirgem = 100 - percentualReciclado
  const pesoTotalNum = Number(pesoTotalKg.replace(',', '.')) || 0
  const pesoVirgemKg = pesoTotalNum * percentualVirgem / 100

  async function registrarLoteMoido(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!empresaId || !canEdit) return
    const peso = Number(pesoGeradoKg.replace(',', '.'))
    if (!codigoLoteMoido.trim() || !polimeroCodigo.trim() || !Number.isFinite(peso) || peso <= 0) {
      setError('Informe código do lote, código real do polímero e peso maior que zero.')
      return
    }
    setSavingLote(true)
    setError('')
    setMessage('')
    try {
      const { error: rpcError } = await supabase.rpc('erp_prod_registrar_lote_moagem', {
        p_codigo_lote_moido: codigoLoteMoido.trim(),
        p_polimero_codigo: polimeroCodigo.trim(),
        p_tipo_origem: tipoOrigem,
        p_lote_virgem_origem: loteVirgemOrigem.trim() || null,
        p_ordem_producao_origem: ordemProducaoOrigem.trim() || null,
        p_maquina_origem: maquinaOrigem.trim() || null,
        p_peso_gerado_kg: peso,
      })
      if (rpcError) throw rpcError
      setCodigoLoteMoido('')
      setPolimeroCodigo('')
      setLoteVirgemOrigem('')
      setOrdemProducaoOrigem('')
      setMaquinaOrigem('')
      setPesoGeradoKg('')
      setMessage('Lote moído registrado com rastreabilidade.')
      await load()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível registrar o lote moído.')
    } finally {
      setSavingLote(false)
    }
  }

  function adicionarReciclado() {
    setError('')
    const percentual = Number(percentualRecicladoAdd.replace(',', '.'))
    const lote = lotesMoidos.find(item => item.id === loteRecicladoSelecionadoId)
    if (!lote || lote.status !== 'DISPONIVEL' || Number(lote.saldo_disponivel_kg) <= 0) {
      setError('Selecione um lote moído disponível com saldo positivo.')
      return
    }
    if (!Number.isFinite(percentual) || percentual <= 0 || percentual >= 100 || percentualReciclado + percentual >= 100) {
      setError('O percentual reciclado deve ser positivo e deixar pelo menos uma parcela virgem na mistura.')
      return
    }
    if (recicladosAdicionados.some(item => item.lote_moido_id === lote.id)) {
      setError('Esse lote reciclado já foi incluído na composição.')
      return
    }
    const pesoPrevisto = pesoTotalNum * percentual / 100
    if (pesoTotalNum > 0 && pesoPrevisto > Number(lote.saldo_disponivel_kg)) {
      setError('O peso previsto supera o saldo disponível do lote reciclado.')
      return
    }
    setRecicladosAdicionados(items => [...items, { lote_moido_id: lote.id, codigo_lote: lote.codigo_lote_moido, percentual }])
    setLoteRecicladoSelecionadoId('')
    setPercentualRecicladoAdd('')
  }

  async function registrarMistura(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!empresaId || !canEdit) return
    if (!codigoLoteMistura.trim() || !lotePrincipalVirgem.trim() || pesoTotalNum <= 0 || !Number.isFinite(pesoTotalNum)) {
      setError('Informe código da mistura, lote virgem rastreável e peso total positivo.')
      return
    }
    if (recicladosAdicionados.length === 0 || percentualVirgem <= 0 || Math.abs(percentualVirgem + percentualReciclado - 100) > 0.01) {
      setError('A composição precisa conter um lote virgem e pelo menos um lote reciclado, totalizando 100%.')
      return
    }

    let pesoAlocado = 0
    const componentes: Array<Record<string, string | number | null>> = [{
      tipo_material: 'VIRGEM',
      lote_moido_id: null,
      codigo_lote: lotePrincipalVirgem.trim(),
      percentual: Number(percentualVirgem.toFixed(3)),
      peso_kg: Number(pesoVirgemKg.toFixed(3)),
    }]
    pesoAlocado += Number(pesoVirgemKg.toFixed(3))

    for (let index = 0; index < recicladosAdicionados.length; index += 1) {
      const item = recicladosAdicionados[index]
      const lote = lotesMoidos.find(row => row.id === item.lote_moido_id)
      if (!lote || lote.status !== 'DISPONIVEL') {
        setError('Um dos lotes reciclados deixou de estar disponível. Atualize a lista e tente novamente.')
        return
      }
      const peso = index === recicladosAdicionados.length - 1
        ? Number((pesoTotalNum - pesoAlocado).toFixed(3))
        : Number((pesoTotalNum * item.percentual / 100).toFixed(3))
      if (peso <= 0 || peso > Number(lote.saldo_disponivel_kg)) {
        setError('O saldo de um lote reciclado é insuficiente para a composição informada.')
        return
      }
      componentes.push({
        tipo_material: 'RECICLADO',
        lote_moido_id: item.lote_moido_id,
        codigo_lote: item.codigo_lote,
        percentual: Number(item.percentual.toFixed(3)),
        peso_kg: peso,
      })
      pesoAlocado += peso
    }

    setSavingMistura(true)
    setError('')
    setMessage('')
    try {
      const { error: rpcError } = await supabase.rpc('erp_prod_criar_mistura_rastreavel', {
        p_codigo_lote_mistura: codigoLoteMistura.trim(),
        p_lote_principal_virgem: lotePrincipalVirgem.trim(),
        p_produto_destino_codigo: produtoDestinoCodigo.trim() || null,
        p_peso_total_kg: pesoTotalNum,
        p_componentes: componentes,
      })
      if (rpcError) throw rpcError
      setCodigoLoteMistura('')
      setLotePrincipalVirgem('')
      setProdutoDestinoCodigo('')
      setPesoTotalKg('')
      setRecicladosAdicionados([])
      setMessage('Mistura gravada; saldo dos lotes reciclados foi atualizado na mesma transação.')
      await load()
    } catch (cause) {
      const detail = cause instanceof Error ? cause.message : 'Não foi possível registrar a mistura.'
      setError(detail)
    } finally {
      setSavingMistura(false)
    }
  }

  return (
    <div className="pcp-modern-page pcp-hosted-by-synqra erp-horizontal-workspace pcp-moagem-touch" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <style>{`@media (max-width: 1024px) { .pcp-moagem-touch button, .pcp-moagem-touch input, .pcp-moagem-touch select, .pcp-moagem-touch textarea { min-height: 40px !important; } }`}</style>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500"><Factory size={15} /> Produção · PCP</div>
          <h1 className="text-xl font-bold text-slate-900">Controle de Moagem & Mistura</h1>
          <p className="text-sm text-slate-600">Lotes moídos, composição de resina e rastreabilidade por empresa.</p>
        </div>
        <button type="button" className={buttonClass + ' border border-slate-300 bg-white text-slate-700'} onClick={() => void load()} disabled={loading}>
          <RefreshCw size={15} /> Atualizar dados
        </button>
      </header>

      {error && <div role="alert" className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800"><AlertTriangle size={16} />{error}</div>}
      {message && <div role="status" className="flex items-start gap-2 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"><CheckCircle2 size={16} />{message}</div>}
      {!canEdit && empresaId && <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Perfil somente leitura. A gravação exige permissão pcp.editar.</div>}

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-white p-4"><div className="text-xs text-slate-500">Lotes moídos cadastrados</div><div className="mt-1 text-2xl font-bold text-slate-900">{lotesMoidos.length}</div></div>
        <div className="rounded-lg border border-slate-200 bg-white p-4"><div className="text-xs text-slate-500">Lotes disponíveis</div><div className="mt-1 text-2xl font-bold text-slate-900">{lotesDisponiveis}</div></div>
        <div className="rounded-lg border border-slate-200 bg-white p-4"><div className="text-xs text-slate-500">Saldo reciclado disponível</div><div className="mt-1 text-2xl font-bold text-slate-900">{numberPt.format(totalSaldo)} kg</div></div>
        <div className="rounded-lg border border-slate-200 bg-white p-4"><div className="text-xs text-slate-500">Linhas de rastreabilidade</div><div className="mt-1 text-2xl font-bold text-slate-900">{misturas.length}</div></div>
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <form onSubmit={event => void registrarLoteMoido(event)} className="rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="mb-1 flex items-center gap-2 font-bold text-slate-900"><Recycle size={17} /> Registrar lote moído</h2>
          <p className="mb-4 text-xs text-slate-500">O código do polímero deve existir no cadastro de produtos da empresa.</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold text-slate-700">Código do lote moído<input className={inputClass} value={codigoLoteMoido} onChange={e => setCodigoLoteMoido(e.target.value)} required /></label>
            <label className="text-xs font-semibold text-slate-700">Código do polímero<input className={inputClass} value={polimeroCodigo} onChange={e => setPolimeroCodigo(e.target.value)} required /></label>
            <label className="text-xs font-semibold text-slate-700">Tipo de origem<select className={inputClass} value={tipoOrigem} onChange={e => setTipoOrigem(e.target.value)}><option value="GALHO_INJECAO">Galho de injeção</option><option value="APARA">Apara</option><option value="PECA_REFUGO">Peça refug ada</option></select></label>
            <label className="text-xs font-semibold text-slate-700">Peso gerado (kg)<input className={inputClass} type="number" min="0.001" step="0.001" value={pesoGeradoKg} onChange={e => setPesoGeradoKg(e.target.value)} required /></label>
            <label className="text-xs font-semibold text-slate-700">Lote virgem de origem<input className={inputClass} value={loteVirgemOrigem} onChange={e => setLoteVirgemOrigem(e.target.value)} placeholder="Lote aprovado/liberado no estoque" /></label>
            <label className="text-xs font-semibold text-slate-700">Ordem de produção<input className={inputClass} value={ordemProducaoOrigem} onChange={e => setOrdemProducaoOrigem(e.target.value)} placeholder="Número real da OP" /></label>
            <label className="text-xs font-semibold text-slate-700 sm:col-span-2">Máquina de origem<input className={inputClass} value={maquinaOrigem} onChange={e => setMaquinaOrigem(e.target.value)} placeholder="Código ou nome cadastrado" /></label>
          </div>
          <button type="submit" className={buttonClass + ' mt-4 bg-[#0e7c86] text-white'} disabled={!canEdit || savingLote || loading}>
            <Plus size={15} /> {savingLote ? 'Gravando...' : 'Registrar lote moído'}
          </button>
        </form>

        <form onSubmit={event => void registrarMistura(event)} className="rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="mb-1 flex items-center gap-2 font-bold text-slate-900"><Recycle size={17} /> Registrar mistura rastreável</h2>
          <p className="mb-4 text-xs text-slate-500">O lote virgem é referência rastreável; a transação atualiza o saldo dos lotes reciclados selecionados.</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold text-slate-700">Código do lote de mistura<input className={inputClass} value={codigoLoteMistura} onChange={e => setCodigoLoteMistura(e.target.value)} required /></label>
            <label className="text-xs font-semibold text-slate-700">Lote principal virgem<input className={inputClass} value={lotePrincipalVirgem} onChange={e => setLotePrincipalVirgem(e.target.value)} required placeholder="Lote aprovado/liberado no estoque" /></label>
            <label className="text-xs font-semibold text-slate-700">Produto de destino (opcional)<input className={inputClass} value={produtoDestinoCodigo} onChange={e => setProdutoDestinoCodigo(e.target.value)} placeholder="Código de produto cadastrado" /></label>
            <label className="text-xs font-semibold text-slate-700">Peso total da mistura (kg)<input className={inputClass} type="number" min="0.001" step="0.001" value={pesoTotalKg} onChange={e => setPesoTotalKg(e.target.value)} required /></label>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_120px_auto] sm:items-end">
            <label className="text-xs font-semibold text-slate-700">Lote reciclado<select className={inputClass} value={loteRecicladoSelecionadoId} onChange={e => setLoteRecicladoSelecionadoId(e.target.value)}><option value="">Selecione um lote disponível</option>{lotesMoidos.filter(lote => lote.status === 'DISPONIVEL' && Number(lote.saldo_disponivel_kg) > 0).map(lote => <option key={lote.id} value={lote.id}>{lote.codigo_lote_moido} · {numberPt.format(Number(lote.saldo_disponivel_kg))} kg</option>)}</select></label>
            <label className="text-xs font-semibold text-slate-700">% reciclado<input className={inputClass} type="number" min="0.001" max="99.999" step="0.001" value={percentualRecicladoAdd} onChange={e => setPercentualRecicladoAdd(e.target.value)} /></label>
            <button type="button" className={buttonClass + ' bg-slate-100 text-slate-800'} onClick={adicionarReciclado} disabled={!canEdit || !loteRecicladoSelecionadoId || !percentualRecicladoAdd}><Plus size={14} /> Incluir</button>
          </div>
          <div className="mt-4 overflow-x-auto rounded-md border border-slate-200">
            <table className="w-full min-w-[520px] text-left text-xs">
              <thead className="bg-slate-50 text-slate-600"><tr><th className="p-2">Tipo</th><th className="p-2">Lote</th><th className="p-2">%</th><th className="p-2">Peso calculado</th><th className="p-2">Ação</th></tr></thead>
              <tbody>
                <tr className="border-t border-slate-100"><td className="p-2 font-semibold">VIRGEM</td><td className="p-2">{lotePrincipalVirgem || '—'}</td><td className="p-2">{numberPt.format(percentualVirgem)}%</td><td className="p-2">{numberPt.format(pesoVirgemKg)} kg</td><td className="p-2">Principal</td></tr>
                {recicladosAdicionados.map(item => {
                  const lote = lotesMoidos.find(row => row.id === item.lote_moido_id)
                  return <tr key={item.lote_moido_id} className="border-t border-slate-100"><td className="p-2 font-semibold">RECICLADO</td><td className="p-2">{item.codigo_lote}</td><td className="p-2">{numberPt.format(item.percentual)}%</td><td className="p-2">{numberPt.format(pesoTotalNum * item.percentual / 100)} kg</td><td className="p-2"><button type="button" className="text-red-700 disabled:opacity-50" onClick={() => setRecicladosAdicionados(rows => rows.filter(row => row.lote_moido_id !== item.lote_moido_id))} disabled={!canEdit || !lote}><Trash2 size={14} /></button></td></tr>
                })}
              </tbody>
            </table>
          </div>
          <div className={'mt-3 flex items-center justify-between rounded-md border p-3 text-sm font-semibold ' + (Math.abs(percentualVirgem + percentualReciclado - 100) <= 0.01 && percentualVirgem > 0 ? 'border-teal-300 bg-teal-50 text-teal-900' : 'border-amber-300 bg-amber-50 text-amber-900')}>
            <span>Composição total</span><span>{numberPt.format(percentualVirgem + percentualReciclado)}% · {numberPt.format(pesoTotalNum)} kg</span>
          </div>
          <button type="submit" className={buttonClass + ' mt-4 w-full bg-[#0e7c86] text-white'} disabled={!canEdit || savingMistura || loading || !codigoLoteMistura.trim() || !lotePrincipalVirgem.trim() || pesoTotalNum <= 0 || recicladosAdicionados.length === 0 || Math.abs(percentualVirgem + percentualReciclado - 100) > 0.01}>
            {savingMistura ? 'Gravando...' : 'Gravar mistura e rastreabilidade'}
          </button>
        </form>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-bold text-slate-900">Lotes moídos · saldo real</h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative"><Search className="absolute left-2 top-2.5 text-slate-400" size={14} /><input className={inputClass + ' pl-7'} value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar lote, polímero ou OP" /></div>
            <select className={inputClass + ' w-auto'} value={filtroStatus} onChange={e => setFiltroStatus(e.target.value)}><option value="TODOS">Todos os status</option><option value="DISPONIVEL">Disponível</option><option value="CONSUMIDO">Consumido</option><option value="BLOQUEADO">Bloqueado</option></select>
          </div>
        </div>
        {loading ? <p className="py-6 text-center text-sm text-slate-500">Carregando lotes reais...</p> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead className="bg-slate-50 text-slate-600"><tr><th className="p-2">Lote moído</th><th className="p-2">Polímero</th><th className="p-2">Origem</th><th className="p-2">Peso gerado</th><th className="p-2">Saldo disponível</th><th className="p-2">Status</th><th className="p-2">Data</th></tr></thead>
              <tbody>
                {lotesFiltrados.map(lote => <tr key={lote.id} className="border-t border-slate-100"><td className="p-2 font-semibold">{lote.codigo_lote_moido}</td><td className="p-2">{lote.polimero_codigo} · {lote.polimero_descricao || '—'}</td><td className="p-2">{lote.tipo_origem}<div className="text-slate-500">{lote.ordem_producao_origem || lote.maquina_origem || '—'}</div></td><td className="p-2">{numberPt.format(Number(lote.peso_gerado_kg))} kg</td><td className="p-2">{numberPt.format(Number(lote.saldo_disponivel_kg))} kg</td><td className="p-2">{lote.status}</td><td className="p-2">{datePt(lote.created_at)}</td></tr>)}
                {lotesFiltrados.length === 0 && <tr><td colSpan={7} className="p-6 text-center text-slate-500">Nenhum lote real encontrado para os filtros.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="mb-3 font-bold text-slate-900">Rastreabilidade de misturas · histórico real</h2>
        {loading ? <p className="py-6 text-center text-sm text-slate-500">Carregando rastreabilidade...</p> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-xs">
              <thead className="bg-slate-50 text-slate-600"><tr><th className="p-2">Lote mistura</th><th className="p-2">Lote componente</th><th className="p-2">Tipo</th><th className="p-2">Produto destino</th><th className="p-2">Percentual</th><th className="p-2">Peso</th><th className="p-2">Total mistura</th><th className="p-2">Data</th></tr></thead>
              <tbody>
                {misturasFiltradas.map((item, index) => <tr key={item.mistura_id + ':' + item.codigo_lote_componente + ':' + index} className="border-t border-slate-100"><td className="p-2 font-semibold">{item.codigo_lote_mistura}<div className="text-slate-500">Virgem: {item.lote_principal_virgem}</div></td><td className="p-2">{item.codigo_lote_componente}</td><td className="p-2">{item.tipo_material}</td><td className="p-2">{item.produto_destino_codigo || '—'}</td><td className="p-2">{numberPt.format(Number(item.percentual))}%</td><td className="p-2">{numberPt.format(Number(item.peso_componente_kg))} kg</td><td className="p-2">{numberPt.format(Number(item.peso_total_mistura_kg))} kg</td><td className="p-2">{datePt(item.data_mistura)}</td></tr>)}
                {misturasFiltradas.length === 0 && <tr><td colSpan={8} className="p-6 text-center text-slate-500">Nenhuma mistura real registrada.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
