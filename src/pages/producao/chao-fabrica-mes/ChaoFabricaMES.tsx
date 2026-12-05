/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-05
 * @REVISAO: REV-CHAO-FABRICA-MES-RECUPERACAO-20261205-01
 * @FINALIDADE: Restaurar implementação React válida do painel MES com dados operacionais reais e isolamento por empresa.
 * @STATUS_APROVACAO: PENDENTE_VALIDACAO
 * @ORIGEM_RECUPERACAO: versão íntegra recuperada da branch fix/mes-pcp-routes-build-20261202; validação de build e integração ainda pendentes.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Activity, AlertCircle, Factory, PauseCircle, RefreshCw, Settings, Wrench } from 'lucide-react'
import { supabase } from '../../../lib/supabaseClient'

type SelectOption = { id: string; label: string }
type StatusMaquina = 'PRODUZINDO' | 'PARADA' | 'SETUP' | 'MANUTENCAO'
type MaquinaMonitorRow = {
  maquina_id: string
  empresa_id: string
  maquina_codigo: string
  maquina_nome: string
  setor_nome: string | null
  status_operacional: StatusMaquina
  ordem_producao_id: string | null
  numero_op: string | null
  ciclo_real_segundos: number
  ciclo_padrao_segundos: number
  quantidade_planejada: number
  quantidade_produzida: number
  quantidade_refugo: number
  operador_cracha: string | null
  oee_percentual: number
}

const numberBR = (value: number) => Number(value || 0).toLocaleString('pt-BR', { maximumFractionDigits: 1 })
const statusLabel: Record<StatusMaquina, string> = {
  PRODUZINDO: 'Produzindo',
  PARADA: 'Parada',
  SETUP: 'Setup / Troca de Molde',
  MANUTENCAO: 'Manutenção',
}

export default function ChaoFabricaMES() {
  const [empresaId, setEmpresaId] = useState<string | null>(null)
  const [canEdit, setCanEdit] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const [filtroSetor, setFiltroSetor] = useState('')
  const [filtroMaquina, setFiltroMaquina] = useState('')
  const [filtroOp, setFiltroOp] = useState('')
  const [filtroTurno, setFiltroTurno] = useState('')
  const [filtroStatus, setFiltroStatus] = useState<StatusMaquina | ''>('')

  const [setores, setSetores] = useState<SelectOption[]>([])
  const [maquinasCatalogo, setMaquinasCatalogo] = useState<SelectOption[]>([])
  const [ordensCatalogo, setOrdensCatalogo] = useState<SelectOption[]>([])
  const [turnosCatalogo, setTurnosCatalogo] = useState<SelectOption[]>([])
  const [maquinas, setMaquinas] = useState<MaquinaMonitorRow[]>([])
  const [maquinaSelecionada, setMaquinaSelecionada] = useState<MaquinaMonitorRow | null>(null)

  const [formOp, setFormOp] = useState('')
  const [operadorCracha, setOperadorCracha] = useState('')
  const [quantidadeBoa, setQuantidadeBoa] = useState('')
  const [quantidadeRefugo, setQuantidadeRefugo] = useState('')
  const [motivo, setMotivo] = useState('')
  const [observacoes, setObservacoes] = useState('')
  const quantidadeBoaRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let alive = true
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

        const [permissaoLeitura, permissaoEdicao] = await Promise.all([
          supabase.rpc('erp_has_permission', { p_modulo: 'production', p_acao: 'read' }),
          supabase.rpc('erp_has_permission', { p_modulo: 'pcp', p_acao: 'editar' }),
        ])
        if (permissaoLeitura.error) throw permissaoLeitura.error
        if (permissaoEdicao.error) throw permissaoEdicao.error
        if (permissaoLeitura.data !== true) throw new Error('Perfil sem permissão production.read para visualizar o Chão de Fábrica (MES).')

        if (alive) {
          setEmpresaId(usuario.empresa_id)
          setCanEdit(permissaoEdicao.data === true)
        }
      } catch (cause) {
        if (alive) setError(cause instanceof Error ? cause.message : 'Não foi possível validar a sessão e as permissões.')
      } finally {
        if (alive) setLoading(false)
      }
    }
    void validarSessao()
    return () => { alive = false }
  }, [])

  useEffect(() => {
    if (!empresaId) return
    let alive = true
    const carregarCatalogos = async () => {
      try {
        const [maquinasResult, ordensResult, turnosResult] = await Promise.all([
          supabase.from('erp_maquinas')
            .select('id,codigo,nome,setor_nome')
            .eq('empresa_id', empresaId)
            .eq('ativo', true)
            .order('nome'),
          supabase.from('erp_ordens_producao')
            .select('id,numero_op')
            .eq('empresa_id', empresaId)
            .in('status', ['LIBERADA', 'EM_PRODUCAO'])
            .order('created_at', { ascending: false }),
          supabase.from('erp_pcp_programacoes')
            .select('turnos')
            .eq('empresa_id', empresaId)
            .not('turnos', 'is', null),
        ])
        if (maquinasResult.error) throw maquinasResult.error
        if (ordensResult.error) throw ordensResult.error
        if (turnosResult.error) throw turnosResult.error
        if (!alive) return

        const listaMaquinas = maquinasResult.data ?? []
        setMaquinasCatalogo(listaMaquinas.map(item => ({
          id: item.id,
          label: item.codigo ? item.codigo + ' - ' + item.nome : item.nome,
        })))
        const setoresUnicos = Array.from(new Set(listaMaquinas.map(item => item.setor_nome).filter((value): value is string => Boolean(value))))
        setSetores(setoresUnicos.map(value => ({ id: value, label: value })))
        setOrdensCatalogo((ordensResult.data ?? []).map(item => ({ id: item.id, label: item.numero_op })))

        const regimes = Array.from(new Set((turnosResult.data ?? [])
          .map(item => Number(item.turnos))
          .filter(value => Number.isInteger(value) && value > 0)))
          .sort((a, b) => a - b)
        setTurnosCatalogo(regimes.map(value => ({
          id: String(value),
          label: value + (value === 1 ? ' turno' : ' turnos'),
        })))
      } catch (cause) {
        if (alive) setError(cause instanceof Error ? cause.message : 'Falha ao carregar os catálogos reais de produção.')
      }
    }
    void carregarCatalogos()
    return () => { alive = false }
  }, [empresaId])

  const carregarMonitoramento = useCallback(async () => {
    if (!empresaId) return
    setLoading(true)
    setError('')
    try {
      let opIdsDoTurno: string[] | null = null
      if (filtroTurno) {
        const { data: programacoes, error: turnoError } = await supabase
          .from('erp_pcp_programacoes')
          .select('ordem_producao_id')
          .eq('empresa_id', empresaId)
          .eq('turnos', Number(filtroTurno))
          .not('ordem_producao_id', 'is', null)
        if (turnoError) throw turnoError
        opIdsDoTurno = Array.from(new Set((programacoes ?? [])
          .map(item => item.ordem_producao_id)
          .filter((id): id is string => Boolean(id))))
        if (opIdsDoTurno.length === 0) {
          setMaquinas([])
          return
        }
      }

      let query = supabase.from('vw_pcp_chao_fabrica_mes')
        .select('*')
        .eq('empresa_id', empresaId)
        .order('maquina_codigo', { ascending: true })
      if (filtroSetor) query = query.eq('setor_nome', filtroSetor)
      if (filtroMaquina) query = query.eq('maquina_id', filtroMaquina)
      if (filtroOp) query = query.eq('ordem_producao_id', filtroOp)
      if (filtroStatus) query = query.eq('status_operacional', filtroStatus)
      if (opIdsDoTurno) query = query.in('ordem_producao_id', opIdsDoTurno)

      const { data, error: queryError } = await query
      if (queryError) throw queryError
      setMaquinas((data as MaquinaMonitorRow[]) ?? [])
      if (maquinaSelecionada && !(data ?? []).some(row => row.maquina_id === maquinaSelecionada.maquina_id)) {
        setMaquinaSelecionada(null)
        setFormOp('')
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Falha ao carregar o monitoramento de máquinas.')
    } finally {
      setLoading(false)
    }
  }, [empresaId, filtroSetor, filtroMaquina, filtroOp, filtroTurno, filtroStatus, maquinaSelecionada])

  useEffect(() => {
    if (empresaId) void carregarMonitoramento()
  }, [empresaId, carregarMonitoramento])

  const selecionarMaquina = (item: MaquinaMonitorRow) => {
    setMaquinaSelecionada(item)
    setFormOp(item.ordem_producao_id ?? '')
    setOperadorCracha(item.operador_cracha ?? '')
    setQuantidadeBoa('')
    setQuantidadeRefugo('')
    setMotivo('')
    setObservacoes('')
    setError('')
    setNotice('')
  }

  const registrarParada = async () => {
    if (!empresaId || !canEdit || !maquinaSelecionada) {
      setError('Selecione uma máquina e tenha permissão de edição para registrar a parada.')
      return
    }
    if (!motivo.trim()) {
      setError('Informe o motivo da parada antes de registrar.')
      return
    }
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const { error: rpcError } = await supabase.rpc('erp_pcp_registrar_apontamento_terminal', {
        p_maquina_id: maquinaSelecionada.maquina_id,
        p_ordem_producao_id: formOp || maquinaSelecionada.ordem_producao_id || null,
        p_tipo_evento: 'PARADA',
        p_quantidade: 0,
        p_operador_cracha: operadorCracha.trim() || null,
        p_motivo: [motivo.trim(), observacoes.trim()].filter(Boolean).join(' — '),
      })
      if (rpcError) throw rpcError
      setNotice('Parada registrada no banco de dados.')
      setMotivo('')
      setObservacoes('')
      await carregarMonitoramento()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível registrar a parada.')
    } finally {
      setSaving(false)
    }
  }

  const confirmarApontamento = async () => {
    if (!empresaId || !canEdit || !maquinaSelecionada) {
      setError('Selecione uma máquina e tenha permissão de edição para confirmar o apontamento.')
      return
    }
    const ordemId = formOp || maquinaSelecionada.ordem_producao_id
    const boas = Number(quantidadeBoa) || 0
    const refugo = Number(quantidadeRefugo) || 0
    if (!ordemId || (boas <= 0 && refugo <= 0)) {
      setError('Selecione uma OP e informe quantidade de peças boas ou refugo maior que zero.')
      return
    }
    setSaving(true)
    setError('')
    setNotice('')
    let houveGravacao = false
    try {
      const detalhe = [motivo.trim(), observacoes.trim()].filter(Boolean).join(' — ') || null
      if (boas > 0) {
        const { error: boasError } = await supabase.rpc('erp_pcp_registrar_apontamento_terminal', {
          p_maquina_id: maquinaSelecionada.maquina_id,
          p_ordem_producao_id: ordemId,
          p_tipo_evento: 'BOAS',
          p_quantidade: boas,
          p_operador_cracha: operadorCracha.trim() || null,
          p_motivo: detalhe,
        })
        if (boasError) throw boasError
        houveGravacao = true
      }
      if (refugo > 0) {
        const { error: refugoError } = await supabase.rpc('erp_pcp_registrar_apontamento_terminal', {
          p_maquina_id: maquinaSelecionada.maquina_id,
          p_ordem_producao_id: ordemId,
          p_tipo_evento: 'REFUGO',
          p_quantidade: refugo,
          p_operador_cracha: operadorCracha.trim() || null,
          p_motivo: detalhe,
        })
        if (refugoError) throw refugoError
        houveGravacao = true
      }
      setNotice('Apontamento confirmado e persistido no Supabase.')
      setQuantidadeBoa('')
      setQuantidadeRefugo('')
      setMotivo('')
      setObservacoes('')
      await carregarMonitoramento()
    } catch (cause) {
      const detalheErro = cause instanceof Error ? cause.message : 'Falha ao confirmar o apontamento.'
      setError(houveGravacao ? 'Apontamento parcial: uma das operações foi gravada. Confira a OP antes de repetir. ' + detalheErro : detalheErro)
      if (houveGravacao) await carregarMonitoramento()
    } finally {
      setSaving(false)
    }
  }

  const totais = useMemo(() => {
    const produzido = maquinas.reduce((total, item) => total + Number(item.quantidade_produzida || 0), 0)
    const meta = maquinas.reduce((total, item) => total + Number(item.quantidade_planejada || 0), 0)
    const refugo = maquinas.reduce((total, item) => total + Number(item.quantidade_refugo || 0), 0)
    const pecas = produzido + refugo
    const oee = maquinas.length
      ? maquinas.reduce((total, item) => total + Number(item.oee_percentual || 0), 0) / maquinas.length
      : 0
    return {
      produzido,
      meta,
      refugo,
      refugoPercentual: pecas > 0 ? (refugo / pecas) * 100 : 0,
      oee,
      maquinasProduzindo: maquinas.filter(item => item.status_operacional === 'PRODUZINDO').length,
    }
  }, [maquinas])

  const kpis = [
    { label: 'OEE Geral', value: numberBR(totais.oee) + '%', detail: 'Indicador calculado pela view operacional' },
    { label: 'Produção Real vs Meta', value: numberBR(totais.produzido) + ' / ' + numberBR(totais.meta), detail: 'Peças produzidas / planejadas' },
    { label: 'Refugo / Perdas', value: numberBR(totais.refugo) + ' (' + numberBR(totais.refugoPercentual) + '%)', detail: 'Peças refugadas sobre o total apontado' },
    { label: 'Máquinas Ativas', value: totais.maquinasProduzindo + ' / ' + maquinas.length, detail: 'Produzindo / máquinas monitoradas' },
  ]

  const estiloStatus: Record<StatusMaquina, string> = {
    PRODUZINDO: 'border-[#2D8DB8] bg-[#F4FBFD] text-[#123B50]',
    PARADA: 'border-[#D3E3EA] bg-white text-[#123B50]',
    SETUP: 'border-[#2D8DB8] bg-white text-[#2D8DB8]',
    MANUTENCAO: 'border-[#123B50] bg-[#D3E3EA] text-[#123B50]',
  }

  return (
    <section className="pcp-modern-page pcp-hosted-by-synqra flex flex-col gap-4">
      {error && <div role="alert" className="flex items-start gap-2 rounded border border-[#D3E3EA] bg-[#F4FBFD] p-3 text-sm text-[#123B50]"><AlertCircle size={18} />{error}</div>}
      {notice && <div role="status" className="rounded border border-[#D3E3EA] bg-[#F4FBFD] p-3 text-sm text-[#123B50]">{notice}</div>}

      <div className="grid grid-cols-1 gap-3 rounded border border-[#D3E3EA] bg-white p-3 md:grid-cols-2 xl:grid-cols-5">
        <label className="flex min-w-0 flex-col gap-1 text-xs font-semibold text-[#123B50]">
          Setor / Linha
          <select className="min-h-[44px] rounded border border-[#D3E3EA] bg-white px-3 text-sm" value={filtroSetor} onChange={event => setFiltroSetor(event.target.value)}>
            <option value="">Todos os setores</option>
            {setores.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
        <label className="flex min-w-0 flex-col gap-1 text-xs font-semibold text-[#123B50]">
          Máquina / Injetora / Prensa
          <select className="min-h-[44px] rounded border border-[#D3E3EA] bg-white px-3 text-sm" value={filtroMaquina} onChange={event => setFiltroMaquina(event.target.value)}>
            <option value="">Todas as máquinas</option>
            {maquinasCatalogo.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
        <label className="flex min-w-0 flex-col gap-1 text-xs font-semibold text-[#123B50]">
          Ordem de Produção (OP)
          <select className="min-h-[44px] rounded border border-[#D3E3EA] bg-white px-3 text-sm" value={filtroOp} onChange={event => setFiltroOp(event.target.value)}>
            <option value="">Todas as OPs</option>
            {ordensCatalogo.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
        <label className="flex min-w-0 flex-col gap-1 text-xs font-semibold text-[#123B50]">
          Regime de Turnos
          <select className="min-h-[44px] rounded border border-[#D3E3EA] bg-white px-3 text-sm" value={filtroTurno} onChange={event => setFiltroTurno(event.target.value)}>
            <option value="">Todos</option>
            {turnosCatalogo.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
        <div className="flex flex-wrap items-end gap-2">
          <button type="button" className="min-h-[44px] rounded bg-[#123B50] px-3 text-sm font-bold text-white disabled:opacity-50" onClick={() => void registrarParada()} disabled={!canEdit || !maquinaSelecionada || saving}>Apontar Parada</button>
          <button type="button" className="min-h-[44px] rounded bg-[#2D8DB8] px-3 text-sm font-bold text-white disabled:opacity-50" onClick={() => quantidadeBoaRef.current?.focus()} disabled={!canEdit || !maquinaSelecionada}>+ Apontamento Produção</button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map(item => (
          <article key={item.label} className="flex min-h-[92px] flex-col justify-center rounded border border-[#D3E3EA] bg-white px-4 py-3">
            <span className="text-xs font-semibold text-[#123B50]">{item.label}</span>
            <strong className="mt-1 text-2xl font-black text-[#123B50]">{item.value}</strong>
            <span className="mt-1 text-[11px] text-[#2D8DB8]">{item.detail}</span>
          </article>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.2fr_1fr]">
        <section className="min-w-0 rounded border border-[#D3E3EA] bg-white p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[#123B50]"><Factory size={18} /><h2 className="text-sm font-bold">Monitoramento de Máquinas em Tempo Real</h2></div>
            <button type="button" className="inline-flex min-h-[40px] items-center gap-2 rounded border border-[#D3E3EA] px-3 text-xs font-bold text-[#123B50]" onClick={() => void carregarMonitoramento()} disabled={loading}><RefreshCw size={14} /> Atualizar</button>
          </div>
          <div className="mb-3 flex flex-wrap gap-2" aria-label="Filtrar máquinas por status">
            <button type="button" className={'min-h-[40px] rounded border px-3 text-xs font-bold ' + (!filtroStatus ? 'border-[#123B50] bg-[#123B50] text-white' : 'border-[#D3E3EA] text-[#123B50]')} onClick={() => setFiltroStatus('')}>Todas</button>
            {(['PRODUZINDO', 'PARADA', 'SETUP', 'MANUTENCAO'] as StatusMaquina[]).map(status => (
              <button key={status} type="button" aria-pressed={filtroStatus === status} className={'min-h-[40px] rounded border px-3 text-xs font-bold ' + (filtroStatus === status ? 'border-[#2D8DB8] bg-[#F4FBFD] text-[#123B50]' : 'border-[#D3E3EA] text-[#123B50]')} onClick={() => setFiltroStatus(filtroStatus === status ? '' : status)}>{statusLabel[status]}</button>
            ))}
          </div>
          {loading ? (
            <div className="flex min-h-[180px] items-center justify-center gap-2 text-sm text-[#123B50]" role="status"><RefreshCw size={16} className="animate-spin" /> Carregando dados reais...</div>
          ) : maquinas.length === 0 ? (
            <div className="flex min-h-[180px] items-center justify-center rounded border border-dashed border-[#D3E3EA] bg-[#F4FBFD] p-4 text-center text-sm text-[#123B50]">Nenhuma máquina encontrada para os filtros selecionados.</div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {maquinas.map(item => {
                const selected = maquinaSelecionada?.maquina_id === item.maquina_id
                return (
                  <button key={item.maquina_id} type="button" aria-pressed={selected} onClick={() => selecionarMaquina(item)} className={'flex min-h-[104px] flex-col gap-2 rounded border p-3 text-left ' + (selected ? 'border-[#2D8DB8] bg-[#F4FBFD]' : 'border-[#D3E3EA] bg-white hover:bg-[#F4FBFD]')}>
                    <span className="flex w-full items-center justify-between gap-2">
                      <strong className="truncate text-sm text-[#123B50]">{item.maquina_codigo} · {item.maquina_nome}</strong>
                      <span className={'shrink-0 rounded border px-2 py-1 text-[10px] font-bold ' + estiloStatus[item.status_operacional]}>{statusLabel[item.status_operacional]}</span>
                    </span>
                    <span className="text-xs text-[#123B50]">OP: {item.numero_op ?? '—'} · Ciclo: {numberBR(item.ciclo_real_segundos)}s</span>
                    <span className="text-xs text-[#123B50]">Operador: {item.operador_cracha ?? '—'} · OEE: {numberBR(item.oee_percentual)}%</span>
                  </button>
                )
              })}
            </div>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-[#D3E3EA] pt-3 text-[11px] text-[#123B50]">
            <span className="font-bold">Legenda:</span>
            <span className="inline-flex items-center gap-1"><Activity size={13} /> Produzindo</span>
            <span className="inline-flex items-center gap-1"><PauseCircle size={13} /> Parada</span>
            <span className="inline-flex items-center gap-1"><Wrench size={13} /> Setup / Troca de Molde</span>
            <span className="inline-flex items-center gap-1"><Settings size={13} /> Manutenção</span>
          </div>
        </section>

        <section className="min-w-0 rounded border border-[#D3E3EA] bg-white p-4">
          <div className="mb-3 flex items-center gap-2 text-[#123B50]"><Activity size={18} /><h2 className="text-sm font-bold">Apontamento Rápido & Registro de Paradas / Refugos</h2></div>
          {!maquinaSelecionada ? (
            <div className="flex min-h-[180px] items-center justify-center rounded border border-dashed border-[#D3E3EA] bg-[#F4FBFD] p-4 text-center text-sm text-[#123B50]">Selecione uma máquina no painel de monitoramento para habilitar os apontamentos.</div>
          ) : (
            <div className="flex flex-col gap-3">
              <div className="rounded border border-[#D3E3EA] bg-[#F4FBFD] p-3 text-xs text-[#123B50]"><strong>{maquinaSelecionada.maquina_codigo} · {maquinaSelecionada.maquina_nome}</strong><div>OP atual: {maquinaSelecionada.numero_op ?? 'Sem OP ativa'}</div></div>
              <label className="flex flex-col gap-1 text-xs font-semibold text-[#123B50]">Ordem de Produção
                <select className="min-h-[44px] rounded border border-[#D3E3EA] bg-white px-3 text-sm" value={formOp} onChange={event => setFormOp(event.target.value)}>
                  <option value="">Selecione a OP</option>
                  {ordensCatalogo.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
                </select>
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold text-[#123B50]">Operador / Crachá
                <input className="min-h-[44px] rounded border border-[#D3E3EA] px-3 text-sm" value={operadorCracha} onChange={event => setOperadorCracha(event.target.value)} maxLength={32} />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1 text-xs font-semibold text-[#123B50]">Peças boas
                  <input ref={quantidadeBoaRef} className="min-h-[44px] rounded border border-[#D3E3EA] px-3 text-sm" type="number" min="0" step="1" value={quantidadeBoa} onChange={event => setQuantidadeBoa(event.target.value)} />
                </label>
                <label className="flex flex-col gap-1 text-xs font-semibold text-[#123B50]">Refugo
                  <input className="min-h-[44px] rounded border border-[#D3E3EA] px-3 text-sm" type="number" min="0" step="1" value={quantidadeRefugo} onChange={event => setQuantidadeRefugo(event.target.value)} />
                </label>
              </div>
              <label className="flex flex-col gap-1 text-xs font-semibold text-[#123B50]">Motivo / Tipo de parada ou refugo
                <input className="min-h-[44px] rounded border border-[#D3E3EA] px-3 text-sm" value={motivo} onChange={event => setMotivo(event.target.value)} maxLength={240} />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold text-[#123B50]">Observações
                <textarea className="min-h-[76px] rounded border border-[#D3E3EA] p-3 text-sm" value={observacoes} onChange={event => setObservacoes(event.target.value)} rows={2} />
              </label>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button type="button" className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded border border-[#123B50] bg-white px-3 text-sm font-bold text-[#123B50] disabled:opacity-50" onClick={() => void registrarParada()} disabled={!canEdit || saving}><PauseCircle size={16} /> Registrar Parada</button>
                <button type="button" className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded bg-[#123B50] px-3 text-sm font-bold text-white disabled:opacity-50" onClick={() => void confirmarApontamento()} disabled={!canEdit || saving}><Activity size={16} /> Confirmar Apontamento</button>
              </div>
              {!canEdit && <p className="text-xs text-[#123B50]" role="status">Perfil somente leitura: solicite a permissão pcp.editar para registrar eventos.</p>}
            </div>
          )}
        </section>
      </div>
    </section>
  )
}
