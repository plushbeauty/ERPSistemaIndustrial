/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-03
 * @REVISAO: REV-CONTROLE-MOAGEM-MISTURA-20261203-01 — moagem de resíduos de injeção, composição rastreável, saldo por empresa e bloqueio de polímero incompatível.
 * @STATUS_APROVACAO: NOVA TELA AUTORIZADA PELO PROPRIETÁRIO EM 2026-12-03; integrada à rota, menu e painel Tablet de Produção.
 */

import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '../../../lib/supabaseClient'

type LoteMoidoRow = {
  id: string
  codigo_lote_moido: string
  polimero_codigo: string
  polimero_descricao: string
  tipo_origem: 'GALHO_INJECAO' | 'APARA' | 'PECA_REFUGO'
  lote_virgem_origem: string | null
  ordem_producao_origem: string | null
  maquina_origem: string | null
  peso_gerado_kg: number
  saldo_disponivel_kg: number
  status: 'DISPONIVEL' | 'CONSUMIDO' | 'BLOQUEADO'
  data_moagem: string
  created_at: string
}

type RastreabilidadeRow = {
  mistura_id: string
  empresa_id: string
  codigo_lote_mistura: string
  lote_principal_virgem: string
  produto_destino_codigo: string | null
  peso_total_mistura_kg: number
  data_mistura: string
  tipo_material: 'VIRGEM' | 'RECICLADO'
  codigo_lote_componente: string
  percentual: number
  peso_componente_kg: number
  lote_virgem_origem: string | null
  ordem_producao_origem: string | null
  maquina_origem: string | null
}

const fmtKg = (value: number) =>
  Number(value || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 3 })

const fmtDate = (value: string) => {
  if (!value) return '—'
  const dateOnly = /^(\\d{4})-(\\d{2})-(\\d{2})$/.exec(value)
  if (dateOnly) return `${dateOnly[3]}/${dateOnly[2]}/${dateOnly[1]}`
  return new Date(value).toLocaleDateString('pt-BR')
}

export default function ControleMoagemMistura() {
  const [empresaId, setEmpresaId] = useState<string | null>(null)
  const [canEdit, setCanEdit] = useState(false)
  const [authLoading, setAuthLoading] = useState(true)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const [lotesMoidos, setLotesMoidos] = useState<LoteMoidoRow[]>([])
  const [rastreabilidade, setRastreabilidade] = useState<RastreabilidadeRow[]>([])
  const [busca, setBusca] = useState('')
  const [filtroPolimero, setFiltroPolimero] = useState('')
  const [filtroStatus, setFiltroStatus] = useState('TODOS')

  const [codigoLoteMoido, setCodigoLoteMoido] = useState('')
  const [polimeroCodigo, setPolimeroCodigo] = useState('')
  const [polimeroMisturaCodigo, setPolimeroMisturaCodigo] = useState('')
  const [tipoOrigem, setTipoOrigem] = useState<LoteMoidoRow['tipo_origem']>('GALHO_INJECAO')
  const [loteVirgemOrigem, setLoteVirgemOrigem] = useState('')
  const [opOrigem, setOpOrigem] = useState('')
  const [maquinaOrigem, setMaquinaOrigem] = useState('')
  const [pesoGerado, setPesoGerado] = useState('')

  const [codigoMistura, setCodigoMistura] = useState('')
  const [loteVirgem, setLoteVirgem] = useState('')
  const [produtoDestino, setProdutoDestino] = useState('')
  const [pesoTotal, setPesoTotal] = useState('100')
  const [loteRecicladoId, setLoteRecicladoId] = useState('')
  const [percentualReciclado, setPercentualReciclado] = useState('30')

  useEffect(() => {
    let active = true
    const validarSessao = async () => {
      try {
        const { data: authData, error: authError } = await supabase.auth.getUser()
        if (authError) throw authError
        if (!authData.user) throw new Error('Sessão não autenticada.')

        const { data: usuario, error: usuarioError } = await supabase
          .from('erp_usuarios')
          .select('empresa_id')
          .eq('auth_user_id', authData.user.id)
          .eq('ativo', true)
          .is('deleted_at', null)
          .maybeSingle()

        if (usuarioError) throw usuarioError
        if (!usuario?.empresa_id) throw new Error('Usuário sem empresa ativa vinculada.')

        const [visualizar, editar] = await Promise.all([
          supabase.rpc('erp_has_permission', { p_modulo: 'pcp', p_acao: 'visualizar' }),
          supabase.rpc('erp_has_permission', { p_modulo: 'pcp', p_acao: 'editar' }),
        ])
        if (visualizar.error) throw visualizar.error
        if (editar.error) throw editar.error
        if (visualizar.data !== true) throw new Error('Perfil sem permissão pcp.visualizar para acessar Controle de Lotes de Moagem & Mistura.')

        if (active) {
          setEmpresaId(usuario.empresa_id)
          setCanEdit(editar.data === true)
        }
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Falha ao validar sessão e permissões.')
      } finally {
        if (active) setAuthLoading(false)
      }
    }
    void validarSessao()
    return () => { active = false }
  }, [])

  const carregarDados = useCallback(async () => {
    if (!empresaId) return
    setLoading(true)
    setError('')
    try {
      const [lotesResult, misturaResult] = await Promise.all([
        supabase
          .from('erp_moagem_lotes')
          .select('id,codigo_lote_moido,polimero_codigo,polimero_descricao,tipo_origem,lote_virgem_origem,ordem_producao_origem,maquina_origem,peso_gerado_kg,saldo_disponivel_kg,status,data_moagem,created_at')
          .eq('empresa_id', empresaId)
          .order('created_at', { ascending: false })
          .limit(500),
        supabase
          .from('vw_pcp_rastreabilidade_mistura')
          .select('mistura_id,empresa_id,codigo_lote_mistura,lote_principal_virgem,produto_destino_codigo,peso_total_mistura_kg,data_mistura,tipo_material,codigo_lote_componente,percentual,peso_componente_kg,lote_virgem_origem,ordem_producao_origem,maquina_origem')
          .eq('empresa_id', empresaId)
          .order('data_mistura', { ascending: false })
          .limit(500),
      ])
      if (lotesResult.error) throw lotesResult.error
      if (misturaResult.error) throw misturaResult.error
      setLotesMoidos((lotesResult.data ?? []) as LoteMoidoRow[])
      setRastreabilidade((misturaResult.data ?? []) as RastreabilidadeRow[])
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível carregar os registros reais de moagem e mistura.')
    } finally {
      setLoading(false)
    }
  }, [empresaId])

  useEffect(() => {
    if (empresaId) void carregarDados()
  }, [empresaId, carregarDados])

  const lotesFiltrados = useMemo(() => {
    const termo = busca.trim().toLocaleLowerCase('pt-BR')
    return lotesMoidos.filter((lote) => {
      const correspondeStatus = filtroStatus === 'TODOS' || lote.status === filtroStatus
      const correspondePolimero = !filtroPolimero || lote.polimero_codigo === filtroPolimero
      const correspondeBusca = !termo || [
        lote.codigo_lote_moido,
        lote.polimero_codigo,
        lote.polimero_descricao,
        lote.lote_virgem_origem ?? '',
        lote.ordem_producao_origem ?? '',
      ].some((value) => value.toLocaleLowerCase('pt-BR').includes(termo))
      return correspondeStatus && correspondePolimero && correspondeBusca
    })
  }, [busca, filtroPolimero, filtroStatus, lotesMoidos])

  const lotesDisponiveis = useMemo(
    () => lotesMoidos.filter((lote) => lote.status === 'DISPONIVEL' && Number(lote.saldo_disponivel_kg) > 0),
    [lotesMoidos],
  )
  const loteSelecionado = lotesDisponiveis.find((lote) => lote.id === loteRecicladoId)
  const pesoTotalNum = Math.max(Number(pesoTotal) || 0, 0)
  const percentualRecicladoNum = Math.min(Math.max(Number(percentualReciclado) || 0, 0), 100)
  const percentualVirgemNum = 100 - percentualRecicladoNum
  const pesoRecicladoKg = Number((pesoTotalNum * percentualRecicladoNum / 100).toFixed(3))
  const pesoVirgemKg = Number((pesoTotalNum - pesoRecicladoKg).toFixed(3))
  const saldoTotalDisponivel = lotesDisponiveis.reduce((total, lote) => total + Number(lote.saldo_disponivel_kg || 0), 0)
  const misturasCount = new Set(rastreabilidade.map((item) => item.mistura_id)).size
  const polymerOptions = [...new Set(lotesMoidos.map((lote) => lote.polimero_codigo))].sort()

  const registrarLoteMoido = async () => {
    if (!empresaId || !canEdit) return
    const peso = Number(pesoGerado)
    if (!codigoLoteMoido.trim() || !polimeroCodigo.trim() || !Number.isFinite(peso) || peso <= 0) {
      setError('Informe o código do lote, o código do polímero e um peso gerado maior que zero.')
      return
    }
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const { data: produto, error: produtoError } = await supabase
        .from('erp_produtos')
        .select('codigo,descricao')
        .eq('empresa_id', empresaId)
        .eq('codigo', polimeroCodigo.trim())
        .maybeSingle()
      if (produtoError) throw produtoError
      if (!produto) throw new Error('O código informado não existe em erp_produtos para esta empresa.')

      const { error: rpcError } = await supabase.rpc('erp_prod_registrar_lote_moagem', {
        p_codigo_lote_moido: codigoLoteMoido.trim(),
        p_polimero_codigo: produto.codigo,
        p_tipo_origem: tipoOrigem,
        p_lote_virgem_origem: loteVirgemOrigem.trim() || null,
        p_ordem_producao_origem: opOrigem.trim() || null,
        p_maquina_origem: maquinaOrigem.trim() || null,
        p_peso_gerado_kg: peso,
      })
      if (rpcError) throw rpcError
      setCodigoLoteMoido('')
      setPolimeroCodigo('')
      setLoteVirgemOrigem('')
      setOpOrigem('')
      setMaquinaOrigem('')
      setPesoGerado('')
      setNotice('Lote de moagem registrado.')
      await carregarDados()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Falha ao registrar lote de moagem.')
    } finally {
      setSaving(false)
    }
  }

  const registrarMistura = async () => {
    if (!empresaId || !canEdit) return
    if (!codigoMistura.trim() || !loteVirgem.trim() || pesoTotalNum <= 0 || !loteSelecionado) {
      setError('Informe o lote da mistura, o lote virgem, o peso total e selecione um lote moído disponível.')
      return
    }
    if (loteSelecionado.polimero_codigo !== polimeroMisturaCodigo.trim()) {
      setError('Mistura bloqueada: o polímero do lote reciclado deve ser exatamente o mesmo polímero selecionado para a formulação.')
      return
    }
    if (pesoRecicladoKg <= 0 || pesoRecicladoKg > Number(loteSelecionado.saldo_disponivel_kg)) {
      setError('O peso reciclado calculado deve ser maior que zero e não pode exceder o saldo disponível do lote.')
      return
    }

    setSaving(true)
    setError('')
    setNotice('')
    try {
      const { data: produtoBase, error: produtoBaseError } = await supabase
        .from('erp_produtos')
        .select('codigo')
        .eq('empresa_id', empresaId)
        .eq('codigo', polimeroMisturaCodigo.trim())
        .maybeSingle()
      if (produtoBaseError) throw produtoBaseError
      if (!produtoBase) throw new Error('O polímero informado não existe em erp_produtos para esta empresa.')

      const { data: saldoAtual, error: saldoError } = await supabase
        .from('erp_moagem_lotes')
        .select('id,saldo_disponivel_kg,status')
        .eq('empresa_id', empresaId)
        .eq('id', loteSelecionado.id)
        .maybeSingle()
      if (saldoError) throw saldoError
      if (!saldoAtual || saldoAtual.status !== 'DISPONIVEL' || Number(saldoAtual.saldo_disponivel_kg) < pesoRecicladoKg) {
        throw new Error('Saldo do lote reciclado alterado ou insuficiente. Atualize os dados antes de confirmar.')
      }

      const componentes = [
        {
          tipo_material: 'VIRGEM',
          lote_moido_id: null,
          codigo_lote: loteVirgem.trim(),
          percentual: percentualVirgemNum,
          peso_kg: pesoVirgemKg,
        },
        {
          tipo_material: 'RECICLADO',
          lote_moido_id: loteSelecionado.id,
          codigo_lote: loteSelecionado.codigo_lote_moido,
          percentual: percentualRecicladoNum,
          peso_kg: pesoRecicladoKg,
        },
      ]
      const { error: rpcError } = await supabase.rpc('erp_prod_criar_mistura_rastreavel', {
        p_codigo_lote_mistura: codigoMistura.trim(),
        p_lote_principal_virgem: loteVirgem.trim(),
        p_produto_destino_codigo: produtoDestino.trim() || null,
        p_peso_total_kg: pesoTotalNum,
        p_componentes: componentes,
      })
      if (rpcError) throw rpcError
      setCodigoMistura('')
      setLoteVirgem('')
      setProdutoDestino('')
      setLoteRecicladoId('')
      setNotice('Mistura registrada e vinculada à rastreabilidade.')
      await carregarDados()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Falha ao registrar mistura.')
    } finally {
      setSaving(false)
    }
  }

  if (authLoading) {
    return <main className="erp-horizontal-workspace pcp-modern-page pcp-hosted-by-synqra" aria-busy="true"><p role="status">Validando sessão e permissões…</p></main>
  }

  return (
    <main className="erp-horizontal-workspace pcp-modern-page pcp-hosted-by-synqra">
      <section className="pcp-modern-panel" aria-labelledby="moagem-title">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 id="moagem-title" className="text-lg font-bold text-[#123B50]">Controle de Lotes de Moagem &amp; Mistura</h1>
            <p className="text-sm text-slate-600">Rastreabilidade por empresa, saldo de material reciclado e balanço de massa · fluxo de resíduos de injeção separado da borracha prensada</p>
          </div>
          <button type="button" className="erp-btn-secondary min-h-10" onClick={() => void carregarDados()} disabled={loading}>Atualizar dados</button>
        </div>
      </section>

      {error && <div role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</div>}
      {notice && <div role="status" className="rounded-md border border-sky-200 bg-sky-50 p-3 text-sm text-[#123B50]">{notice}</div>}

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Indicadores reais de moagem e mistura">
        <article className="pcp-dash-card"><span>Saldo disponível de moagem</span><strong>{fmtKg(saldoTotalDisponivel)} kg</strong></article>
        <article className="pcp-dash-card"><span>Lotes disponíveis</span><strong>{lotesDisponiveis.length}</strong></article>
        <article className="pcp-dash-card"><span>Misturas rastreáveis</span><strong>{misturasCount}</strong></article>
        <article className="pcp-dash-card"><span>Registros de rastreabilidade</span><strong>{rastreabilidade.length}</strong></article>
      </section>

      <section className="pcp-modern-panel space-y-3" aria-labelledby="lote-moagem-title">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="lote-moagem-title" className="font-semibold text-[#123B50]">Registrar lote de moagem</h2>
          {!canEdit && <span className="text-xs text-slate-500">Acesso somente leitura · exige pcp.editar para gravar</span>}
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <label className="flex flex-col gap-1 text-sm">Código do lote moído *
            <input className="erp-input min-h-10" value={codigoLoteMoido} onChange={(event) => setCodigoLoteMoido(event.target.value)} maxLength={80} />
          </label>
          <label className="flex flex-col gap-1 text-sm">Código do polímero / produto *
            <input className="erp-input min-h-10" value={polimeroCodigo} onChange={(event) => setPolimeroCodigo(event.target.value)} maxLength={80} list="moagem-polimeros" />
            <datalist id="moagem-polimeros">{polymerOptions.map((codigo) => <option key={codigo} value={codigo} />)}</datalist>
          </label>
          <label className="flex flex-col gap-1 text-sm">Origem do material
            <select className="erp-input min-h-10" value={tipoOrigem} onChange={(event) => setTipoOrigem(event.target.value as LoteMoidoRow['tipo_origem'])}>
              <option value="GALHO_INJECAO">Galho de injeção</option>
              <option value="APARA">Apara / rebarba</option>
              <option value="PECA_REFUGO">Peça refugada</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm">Peso gerado (kg) *
            <input className="erp-input min-h-10" type="number" min="0.001" step="0.001" value={pesoGerado} onChange={(event) => setPesoGerado(event.target.value)} />
          </label>
          <label className="flex flex-col gap-1 text-sm">Lote virgem de origem
            <input className="erp-input min-h-10" value={loteVirgemOrigem} onChange={(event) => setLoteVirgemOrigem(event.target.value)} maxLength={100} />
          </label>
          <label className="flex flex-col gap-1 text-sm">OP de origem
            <input className="erp-input min-h-10" value={opOrigem} onChange={(event) => setOpOrigem(event.target.value)} maxLength={100} />
          </label>
          <label className="flex flex-col gap-1 text-sm">Máquina / moinho
            <input className="erp-input min-h-10" value={maquinaOrigem} onChange={(event) => setMaquinaOrigem(event.target.value)} maxLength={100} />
          </label>
        </div>
        <div className="flex justify-end">
          <button type="button" className="erp-btn-primary min-h-10" onClick={() => void registrarLoteMoido()} disabled={!canEdit || saving}>{saving ? 'Salvando…' : 'Registrar moagem'}</button>
        </div>
      </section>

      <section className="pcp-modern-panel space-y-3" aria-labelledby="mistura-title">
        <div>
          <h2 id="mistura-title" className="font-semibold text-[#123B50]">Formulação de mistura rastreável</h2>
          <p className="text-xs text-slate-600">A composição é calculada em peso; o polímero do lote reciclado precisa corresponder ao código selecionado.</p>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <label className="flex flex-col gap-1 text-sm">Código do lote de mistura *
            <input className="erp-input min-h-10" value={codigoMistura} onChange={(event) => setCodigoMistura(event.target.value)} maxLength={80} />
          </label>
          <label className="flex flex-col gap-1 text-sm">Lote principal virgem *
            <input className="erp-input min-h-10" value={loteVirgem} onChange={(event) => setLoteVirgem(event.target.value)} maxLength={100} />
          </label>
          <label className="flex flex-col gap-1 text-sm">Polímero / produto destino *
            <input className="erp-input min-h-10" value={polimeroMisturaCodigo} onChange={(event) => setPolimeroMisturaCodigo(event.target.value)} maxLength={80} />
          </label>
          <label className="flex flex-col gap-1 text-sm">Produto destino (opcional)
            <input className="erp-input min-h-10" value={produtoDestino} onChange={(event) => setProdutoDestino(event.target.value)} maxLength={80} />
          </label>
          <label className="flex flex-col gap-1 text-sm">Peso total da mistura (kg) *
            <input className="erp-input min-h-10" type="number" min="0.001" step="0.001" value={pesoTotal} onChange={(event) => setPesoTotal(event.target.value)} />
          </label>
          <label className="flex flex-col gap-1 text-sm">Lote reciclado / moído *
            <select className="erp-input min-h-10" value={loteRecicladoId} onChange={(event) => setLoteRecicladoId(event.target.value)}>
              <option value="">Selecione um lote disponível</option>
              {lotesDisponiveis.filter((lote) => !polimeroMisturaCodigo.trim() || lote.polimero_codigo === polimeroMisturaCodigo.trim()).map((lote) => <option key={lote.id} value={lote.id}>{lote.codigo_lote_moido} · {lote.polimero_codigo} · saldo {fmtKg(Number(lote.saldo_disponivel_kg))} kg</option>)}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm">% reciclado
            <input className="erp-input min-h-10" type="number" min="0" max="100" step="0.1" value={percentualReciclado} onChange={(event) => setPercentualReciclado(event.target.value)} />
          </label>
        </div>
        <div className="grid grid-cols-1 gap-2 rounded-md border border-[#D3E3EA] bg-[#F4FBFD] p-3 text-sm sm:grid-cols-3">
          <p>Material virgem: <strong>{percentualVirgemNum.toFixed(1)}% · {fmtKg(pesoVirgemKg)} kg</strong></p>
          <p>Material reciclado: <strong>{percentualRecicladoNum.toFixed(1)}% · {fmtKg(pesoRecicladoKg)} kg</strong></p>
          <p>Balanço de massa: <strong>{fmtKg(pesoVirgemKg + pesoRecicladoKg)} / {fmtKg(pesoTotalNum)} kg</strong></p>
        </div>
        {loteSelecionado && loteSelecionado.polimero_codigo !== polimeroMisturaCodigo.trim() && (
          <p role="alert" className="text-sm font-medium text-red-700">Bloqueado: o lote reciclado pertence ao polímero {loteSelecionado.polimero_codigo}, diferente de {polimeroMisturaCodigo || 'não informado'}.</p>
        )}
        {loteSelecionado && pesoRecicladoKg > Number(loteSelecionado.saldo_disponivel_kg) && (
          <p role="alert" className="text-sm font-medium text-red-700">Saldo insuficiente no lote selecionado.</p>
        )}
        <div className="flex justify-end">
          <button type="button" className="erp-btn-primary min-h-10" onClick={() => void registrarMistura()} disabled={!canEdit || saving || !loteSelecionado || pesoTotalNum <= 0 || percentualRecicladoNum <= 0 || Number(percentualReciclado) > 100 || pesoRecicladoKg > Number(loteSelecionado?.saldo_disponivel_kg ?? 0) || loteSelecionado?.polimero_codigo !== polimeroMisturaCodigo.trim()}>{saving ? 'Salvando…' : 'Confirmar mistura e rastreabilidade'}</button>
        </div>
      </section>

      <section className="pcp-modern-panel space-y-3" aria-labelledby="estoque-moido-title">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="estoque-moido-title" className="font-semibold text-[#123B50]">Lotes de moagem</h2>
          <span className="text-xs text-slate-500">{lotesFiltrados.length} registro(s)</span>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <label className="flex flex-col gap-1 text-sm">Buscar lote / polímero / OP
            <input className="erp-input min-h-10" value={busca} onChange={(event) => setBusca(event.target.value)} />
          </label>
          <label className="flex flex-col gap-1 text-sm">Polímero
            <select className="erp-input min-h-10" value={filtroPolimero} onChange={(event) => setFiltroPolimero(event.target.value)}>
              <option value="">Todos</option>
              {polymerOptions.map((codigo) => <option key={codigo} value={codigo}>{codigo}</option>)}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm">Status
            <select className="erp-input min-h-10" value={filtroStatus} onChange={(event) => setFiltroStatus(event.target.value)}>
              <option value="TODOS">Todos</option>
              <option value="DISPONIVEL">Disponível</option>
              <option value="CONSUMIDO">Consumido</option>
              <option value="BLOQUEADO">Bloqueado</option>
            </select>
          </label>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead><tr className="border-b border-[#D3E3EA] text-xs uppercase text-slate-600"><th className="p-2">Lote</th><th className="p-2">Polímero</th><th className="p-2">Origem</th><th className="p-2">OP / lote virgem</th><th className="p-2">Gerado (kg)</th><th className="p-2">Saldo (kg)</th><th className="p-2">Status</th><th className="p-2">Data</th></tr></thead>
            <tbody>
              {loading ? <tr><td className="p-3" colSpan={8}>Carregando registros reais…</td></tr> : lotesFiltrados.length === 0 ? <tr><td className="p-3" colSpan={8}>Nenhum lote encontrado para os filtros informados.</td></tr> : lotesFiltrados.map((lote) => (
                <tr key={lote.id} className="border-b border-slate-100">
                  <td className="p-2 font-medium">{lote.codigo_lote_moido}</td><td className="p-2">{lote.polimero_codigo} · {lote.polimero_descricao}</td><td className="p-2">{lote.tipo_origem}</td><td className="p-2">{lote.ordem_producao_origem ?? '—'} / {lote.lote_virgem_origem ?? '—'}</td><td className="p-2 tabular-nums">{fmtKg(Number(lote.peso_gerado_kg))}</td><td className="p-2 tabular-nums">{fmtKg(Number(lote.saldo_disponivel_kg))}</td><td className="p-2">{lote.status}</td><td className="p-2">{fmtDate(lote.data_moagem)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="pcp-modern-panel space-y-3" aria-labelledby="rastreabilidade-title">
        <h2 id="rastreabilidade-title" className="font-semibold text-[#123B50]">Rastreabilidade das misturas</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead><tr className="border-b border-[#D3E3EA] text-xs uppercase text-slate-600"><th className="p-2">Lote mistura</th><th className="p-2">Lote virgem</th><th className="p-2">Componente</th><th className="p-2">Percentual</th><th className="p-2">Peso (kg)</th><th className="p-2">OP / máquina origem</th><th className="p-2">Data</th></tr></thead>
            <tbody>
              {loading ? <tr><td className="p-3" colSpan={7}>Carregando rastreabilidade…</td></tr> : rastreabilidade.length === 0 ? <tr><td className="p-3" colSpan={7}>Nenhuma mistura registrada.</td></tr> : rastreabilidade.map((item) => (
                <tr key={item.mistura_id + item.tipo_material + item.codigo_lote_componente} className="border-b border-slate-100">
                  <td className="p-2 font-medium">{item.codigo_lote_mistura}</td><td className="p-2">{item.lote_principal_virgem}</td><td className="p-2">{item.tipo_material} · {item.codigo_lote_componente}</td><td className="p-2 tabular-nums">{Number(item.percentual).toFixed(1)}%</td><td className="p-2 tabular-nums">{fmtKg(Number(item.peso_componente_kg))}</td><td className="p-2">{item.ordem_producao_origem ?? '—'} / {item.maquina_origem ?? '—'}</td><td className="p-2">{fmtDate(item.data_mistura)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  )
}
