/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-05
 * @REVISAO: REV-TERMINAL-MAQUINA-RECUPERACAO-20261205-01
 * @FINALIDADE: Restaurar implementação React válida do terminal de máquina, com consulta real ao Supabase e controles de permissão.
 * @STATUS_APROVACAO: PENDENTE_VALIDACAO
 * @ORIGEM_RECUPERACAO: versão íntegra recuperada da branch fix/mes-pcp-routes-build-20261202; validação de build e integração ainda pendentes.
 */
import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabaseClient'

type MaquinaOption = {
  id: string
  label: string
}

type OpAtivaRow = {
  id: string
  numero_op: string
  produto_codigo?: string
  produto_descricao?: string
  quantidade_planejada: number
  quantidade_produzida: number
  quantidade_refugo: number
  ciclo_padrao_segundos: number
  ciclo_real_segundos: number
  oee_percentual: number
  status: string
}

type ModoAcaoTouch = 'BOAS' | 'REFUGO' | 'PARADA' | null

export default function TerminalMaquina() {
  const [empresaId, setEmpresaId] = useState<string | null>(null)
  const [canEdit, setCanEdit] = useState<boolean>(false)
  const [loading, setLoading] = useState<boolean>(true)
  const [saving, setSaving] = useState<boolean>(false)
  const [error, setError] = useState<string>('')

  // Seleção de Máquina e OP Ativa
  const [maquinas, setMaquinas] = useState<MaquinaOption[]>([])
  const [maquinaId, setMaquinaId] = useState<string>('')
  const [opAtual, setOpAtual] = useState<OpAtivaRow | null>(null)

  // Controle de Operador e Ações Touch
  const [operadorCracha, setOperadorCracha] = useState<string>('')
  const [modoAcao, setModoAcao] = useState<ModoAcaoTouch>(null)
  const [qtdProduzidaInput, setQtdProduzidaInput] = useState<string>('')
  const [motivoObservacao, setMotivoObservacao] = useState<string>('')

  useEffect(() => {
    let alive = true
    const init = async () => {
      try {
        const { data: authData, error: authErr } = await supabase.auth.getUser()
        if (authErr) throw authErr
        if (!authData.user) throw new Error('Sessão não autenticada.')

        const { data: userRow, error: userErr } = await supabase
          .from('erp_usuarios')
          .select('empresa_id')
          .eq('auth_user_id', authData.user.id)
          .eq('ativo', true)
          .is('deleted_at', null)
          .maybeSingle()

        if (userErr) throw userErr
        if (!userRow?.empresa_id) throw new Error('Nenhuma empresa ativa vinculada ao usuário.')

        const [{ data: permView }, { data: permEdit }] = await Promise.all([
          supabase.rpc('erp_has_permission', { p_modulo: 'production', p_acao: 'read' }),
          supabase.rpc('erp_has_permission', { p_modulo: 'pcp', p_acao: 'editar' }),
        ])

        if (permView !== true) throw new Error('Perfil sem permissão production.read para acessar o Terminal de Máquina.')

        if (alive) {
          setEmpresaId(userRow.empresa_id)
          setCanEdit(permEdit === true)
        }
      } catch (err) {
        if (alive) setError(err instanceof Error ? err.message : 'Erro ao validar permissões.')
      } finally {
        if (alive) setLoading(false)
      }
    }
    void init()
    return () => { alive = false }
  }, [])

  useEffect(() => {
    if (!empresaId) return
    let alive = true
    const loadMaquinas = async () => {
      const { data, error: maqErr } = await supabase
        .from('erp_maquinas')
        .select('id, codigo, nome')
        .eq('empresa_id', empresaId)
        .eq('ativo', true)
        .order('nome')

      if (!alive) return
      if (maqErr) {
        setError(maqErr.message)
        return
      }
      setMaquinas((data ?? []).map((m) => ({ id: m.id, label: m.codigo ? `${m.codigo} - ${m.nome}` : m.nome })))
    }
    void loadMaquinas()
    return () => { alive = false }
  }, [empresaId])

  const carregarOpDaMaquina = async () => {
    if (!empresaId || !maquinaId) {
      setOpAtual(null)
      return
    }
    setLoading(true)
    setError('')
    try {
      const { data, error: opErr } = await supabase
        .from('vw_pcp_terminal_maquina_op')
        .select('*')
        .eq('empresa_id', empresaId)
        .eq('maquina_id', maquinaId)
        .in('status', ['EM_PRODUCAO', 'LIBERADA'])
        .order('status', { ascending: true })
        .limit(1)
        .maybeSingle()

      if (opErr) throw opErr
      setOpAtual((data as OpAtivaRow) ?? null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar OP ativa da máquina.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void carregarOpDaMaquina()
  }, [empresaId, maquinaId])

  const cancelarAcao = () => {
    setModoAcao(null)
    setQtdProduzidaInput('')
    setMotivoObservacao('')
  }

  const finalizarApontamento = async () => {
    if (!empresaId || !canEdit || !maquinaId || !modoAcao) return
    const quantidade = Number(qtdProduzidaInput) || 0
    if (modoAcao === 'PARADA' && !motivoObservacao.trim()) {
      setError('Informe o motivo da parada antes de registrar.')
      return
    }
    if (modoAcao !== 'PARADA' && (!opAtual || quantidade <= 0)) {
      setError('Selecione uma OP ativa e informe uma quantidade maior que zero.')
      return
    }

    setSaving(true)
    setError('')
    try {
      const { error: rpcErr } = await supabase.rpc('erp_pcp_registrar_apontamento_terminal', {
        p_maquina_id: maquinaId,
        p_ordem_producao_id: opAtual?.id ?? null,
        p_tipo_evento: modoAcao,
        p_quantidade: modoAcao === 'PARADA' ? 0 : quantidade,
        p_operador_cracha: operadorCracha.trim() || null,
        p_motivo: motivoObservacao.trim() || null,
      })
      if (rpcErr) throw rpcErr
      cancelarAcao()
      await carregarOpDaMaquina()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao registrar apontamento no terminal.')
    } finally {
      setSaving(false)
    }
  }

  const labelAcaoSelecionada =
    modoAcao === 'BOAS' ? 'Registrar Peças Boas'
      : modoAcao === 'REFUGO' ? 'Registrar Refugo'
        : modoAcao === 'PARADA' ? 'Registrar Parada de Máquina'
          : 'Selecione uma ação para iniciar'

  return (
    <section className="pcp-modern-page pcp-hosted-by-synqra flex flex-col gap-4">
      {error && <div role="alert" className="rounded border border-[#D3E3EA] bg-[#F4FBFD] p-3 text-sm text-[#123B50]">{error}</div>}

      <div className="grid grid-cols-1 gap-3 rounded border border-[#D3E3EA] bg-white p-4 lg:grid-cols-[minmax(240px,1fr)_minmax(220px,1fr)_auto]">
        <label className="flex flex-col gap-1 text-xs font-semibold text-[#123B50]">Máquina / Injetora / Prensa
          <select className="min-h-[48px] rounded border border-[#D3E3EA] px-3 text-sm" value={maquinaId} onChange={e => setMaquinaId(e.target.value)}>
            <option value="">Selecione a máquina</option>
            {maquinas.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs font-semibold text-[#123B50]">Operador / Crachá
          <input className="min-h-[48px] rounded border border-[#D3E3EA] px-3 text-sm" value={operadorCracha} onChange={e => setOperadorCracha(e.target.value)} maxLength={32} />
        </label>
        <div className="flex items-end">
          <button type="button" className="min-h-[48px] rounded border border-[#D3E3EA] px-4 text-sm font-bold text-[#123B50] disabled:opacity-50" onClick={() => void carregarOpDaMaquina()} disabled={!maquinaId || loading}>Atualizar OP</button>
        </div>
      </div>

      {loading ? (
        <div className="flex min-h-[160px] items-center justify-center rounded border border-[#D3E3EA] bg-white text-sm text-[#123B50]" role="status">Carregando máquina e OP ativa...</div>
      ) : opAtual ? (
        <article className="grid grid-cols-1 gap-3 rounded border border-[#D3E3EA] bg-white p-4 sm:grid-cols-2 xl:grid-cols-4">
          <div><span className="text-xs text-[#2D8DB8]">Ordem de Produção</span><strong className="block text-xl text-[#123B50]">{opAtual.numero_op}</strong></div>
          <div><span className="text-xs text-[#2D8DB8]">Produto</span><strong className="block text-sm text-[#123B50]">{opAtual.produto_codigo ?? '—'} · {opAtual.produto_descricao ?? '—'}</strong></div>
          <div><span className="text-xs text-[#2D8DB8]">Produzido / Planejado</span><strong className="block text-lg text-[#123B50]">{Number(opAtual.quantidade_produzida || 0).toLocaleString('pt-BR')} / {Number(opAtual.quantidade_planejada || 0).toLocaleString('pt-BR')}</strong></div>
          <div><span className="text-xs text-[#2D8DB8]">Refugo · Ciclo · OEE</span><strong className="block text-sm text-[#123B50]">{Number(opAtual.quantidade_refugo || 0).toLocaleString('pt-BR')} · {Number(opAtual.ciclo_real_segundos || 0)}s · {Number(opAtual.oee_percentual || 0).toFixed(1)}%</strong></div>
        </article>
      ) : (
        <div className="rounded border border-dashed border-[#D3E3EA] bg-[#F4FBFD] p-6 text-center text-sm text-[#123B50]">{maquinaId ? 'Não há OP liberada ou em produção vinculada a esta máquina.' : 'Selecione uma máquina para consultar a OP ativa.'}</div>
      )}

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <button type="button" className={'min-h-[92px] rounded border p-4 text-left ' + (modoAcao === 'BOAS' ? 'border-[#2D8DB8] bg-[#F4FBFD]' : 'border-[#D3E3EA] bg-white')} onClick={() => { setModoAcao('BOAS'); setQtdProduzidaInput(''); setMotivoObservacao(''); }} disabled={!canEdit || !opAtual}>
          <strong className="block text-base text-[#123B50]">Registrar Peças Boas</strong><span className="text-xs text-[#2D8DB8]">Apontamento de produção na OP ativa</span>
        </button>
        <button type="button" className={'min-h-[92px] rounded border p-4 text-left ' + (modoAcao === 'REFUGO' ? 'border-[#2D8DB8] bg-[#F4FBFD]' : 'border-[#D3E3EA] bg-white')} onClick={() => { setModoAcao('REFUGO'); setQtdProduzidaInput(''); setMotivoObservacao(''); }} disabled={!canEdit || !opAtual}>
          <strong className="block text-base text-[#123B50]">Registrar Refugo</strong><span className="text-xs text-[#2D8DB8]">Perdas vinculadas à OP ativa</span>
        </button>
        <button type="button" className={'min-h-[92px] rounded border p-4 text-left ' + (modoAcao === 'PARADA' ? 'border-[#2D8DB8] bg-[#F4FBFD]' : 'border-[#D3E3EA] bg-white')} onClick={() => { setModoAcao('PARADA'); setQtdProduzidaInput(''); setMotivoObservacao(''); }} disabled={!canEdit || !maquinaId}>
          <strong className="block text-base text-[#123B50]">Registrar Parada</strong><span className="text-xs text-[#2D8DB8]">Evento transacional em erp_paradas_maquina</span>
        </button>
      </div>

      {modoAcao && (
        <section className="flex flex-col gap-3 rounded border border-[#D3E3EA] bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[#123B50]">{labelAcaoSelecionada}</h2>
            <span className="text-xs text-[#2D8DB8]">{maquinas.find(item => item.id === maquinaId)?.label ?? 'Máquina selecionada'}</span>
          </div>
          {modoAcao !== 'PARADA' && (
            <label className="flex max-w-xs flex-col gap-1 text-xs font-semibold text-[#123B50]">Quantidade
              <input className="min-h-[48px] rounded border border-[#D3E3EA] px-3 text-lg" type="number" min="1" step="1" value={qtdProduzidaInput} onChange={e => setQtdProduzidaInput(e.target.value)} />
            </label>
          )}
          <label className="flex flex-col gap-1 text-xs font-semibold text-[#123B50]">Motivo / Observação
            <textarea className="min-h-[76px] rounded border border-[#D3E3EA] p-3 text-sm" rows={2} value={motivoObservacao} onChange={e => setMotivoObservacao(e.target.value)} maxLength={500} />
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="min-h-[48px] rounded bg-[#123B50] px-5 text-sm font-bold text-white disabled:opacity-50" onClick={() => void finalizarApontamento()} disabled={!canEdit || saving}>{saving ? 'Registrando...' : 'Confirmar Apontamento'}</button>
            <button type="button" className="min-h-[48px] rounded border border-[#D3E3EA] px-5 text-sm font-bold text-[#123B50]" onClick={cancelarAcao} disabled={saving}>Cancelar</button>
          </div>
        </section>
      )}
      {!canEdit && <p className="text-xs text-[#123B50]" role="status">Perfil somente leitura. A gravação exige a permissão pcp.editar.</p>}
    </section>
  )
}
