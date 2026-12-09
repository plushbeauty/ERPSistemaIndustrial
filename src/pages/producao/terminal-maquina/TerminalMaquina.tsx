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

type ModoAcaoTouch = 'BOAS' | 'REFUGO' | 'PARADA' | 'TROCA_OPERADOR' | 'LOGIN_CRACHA' | null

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
          supabase.rpc('erp_has_permission', { p_modulo: 'pcp', p_acao: 'visualizar' }),
          supabase.rpc('erp_has_permission', { p_modulo: 'pcp', p_acao: 'editar' }),
        ])

        if (permView !== true) throw new Error('Perfil sem permissão para acessar o Terminal de Máquina.')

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

    if ((modoAcao === 'TROCA_OPERADOR' || modoAcao === 'LOGIN_CRACHA') && !motivoObservacao.trim()) {
      setError('Informe o código/crachá do operador no campo abaixo.')
      return
    }

    if ((modoAcao === 'BOAS' || modoAcao === 'REFUGO') && (!opAtual || Number(qtdProduzidaInput) <= 0)) {
      setError('Selecione uma OP ativa e informe uma quantidade maior que zero.')
      return
    }

    setSaving(true)
    setError('')
    try {
      if (modoAcao === 'TROCA_OPERADOR' || modoAcao === 'LOGIN_CRACHA') {
        setOperadorCracha(motivoObservacao.trim())
        cancelarAcao()
        return
      }

      const { error: rpcErr } = await supabase.rpc('erp_pcp_registrar_apontamento_terminal', {
        p_maquina_id: maquinaId,
        p_ordem_producao_id: opAtual?.id ?? null,
        p_tipo_evento: modoAcao,
        p_quantidade: Number(qtdProduzidaInput) || 0,
        p_operador_cracha: operadorCracha || null,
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
    modoAcao === 'BOAS'
      ? 'Ação ativa: Registrar Peças Boas'
      : modoAcao === 'REFUGO'
        ? 'Ação ativa: Registrar Refugo'
        : modoAcao === 'PARADA'
          ? 'Ação ativa: Registrar Parada de Máquina'
          : modoAcao === 'TROCA_OPERADOR'
            ? 'Ação ativa: Troca de Operador (digite o crachá no campo Motivo)'
            : modoAcao === 'LOGIN_CRACHA'
              ? 'Ação ativa: Login Crachá (digite o crachá no campo Motivo)'
              : 'Selecione uma ação para iniciar'

  return (
    <div className="pcp-modern-page pcp-hosted-by-synqra" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {error && <div role="alert" style={{ padding: 12, border: '1px solid #F1B8B8', borderRadius: 6, background: '#FFF1F1', color: '#A52727', fontSize: 12 }}>{error}</div>}
      <section className="pcp-modern-panel" style={{ padding: 16, display: 'flex', flexWrap: 'wrap', alignItems: 'end', gap: 12 }}>
        <label style={{ display: 'grid', gap: 4 }}>Máquina / ID / Setor
          <select value={maquinaId} onChange={e => setMaquinaId(e.target.value)} style={{ minWidth: 220 }}>
            <option value="">Selecione a máquina</option>
            {maquinas.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}
          </select>
        </label>
        <div style={{ padding: '8px 12px', border: '1px solid #d3e3ea', borderRadius: 5, background: '#f4fbfd', color: '#123b50', fontWeight: 700 }}>
          {opAtual ? `OP: ${opAtual.numero_op}${opAtual.produto_codigo ? ` - ${opAtual.produto_codigo}` : ''}` : 'OP - Produto: [Nenhuma OP ativa]'}
        </div>
        {operadorCracha && <div style={{ padding: '8px 12px', border: '1px solid #2d8db8', borderRadius: 5, background: '#eaf4f8', color: '#123b50', fontWeight: 700 }}>Operador: {operadorCracha}</div>}
        <button type="button" className="erp-btn-secondary" onClick={() => void carregarOpDaMaquina()} disabled={!maquinaId || loading}>Atualizar OP</button>
        <button type="button" className="erp-btn-primary" onClick={() => setModoAcao('BOAS')} disabled={!canEdit || !opAtual}>Apontamento manual</button>
      </section>
      <section style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(320px,1fr)', gap: 16 }}>
        <div className="pcp-modern-panel" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2>Monitoramento de Produção e OP Atual</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 12 }}>
            <article className="pcp-dash-card" style={{ padding: 14, textAlign: 'center' }}><span>Meta de produção</span><strong style={{ display: 'block', fontSize: 20 }}>{opAtual ? `${opAtual.quantidade_produzida} / ${opAtual.quantidade_planejada} pç` : '0 / 0 pç'}</strong></article>
            <article className="pcp-dash-card" style={{ padding: 14, textAlign: 'center' }}><span>Produção realizada</span><strong style={{ display: 'block', fontSize: 20 }}>{opAtual ? `${opAtual.quantidade_produzida} pç` : '0 pç'}</strong></article>
            <article className="pcp-dash-card" style={{ padding: 14, textAlign: 'center' }}><span>Tempo de ciclo / ritmo</span><strong style={{ display: 'block', fontSize: 20 }}>{opAtual ? `${Number(opAtual.ciclo_real_segundos || 0).toFixed(1)}s / ${Number(opAtual.ciclo_padrao_segundos || 0).toFixed(1)}s` : '0,0s / 0,0s'}</strong></article>
            <article className="pcp-dash-card" style={{ padding: 14, textAlign: 'center' }}><span>OEE da OP</span><strong style={{ display: 'block', fontSize: 20 }}>{opAtual ? `${Number(opAtual.oee_percentual || 0).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%` : '0,0%'}</strong></article>
          </div>
          <p style={{ padding: 12, background: '#f4fbfd', borderRadius: 6 }}>
            {loading ? 'Carregando dados da máquina...' : !maquinaId ? 'Aguardando seleção de máquina' : !opAtual ? 'Nenhuma OP liberada ou em produção para esta máquina' : `${opAtual.produto_descricao ?? opAtual.numero_op} • Refugo: ${opAtual.quantidade_refugo} pç • Status: ${opAtual.status}`}
          </p>
          <p style={{ padding: 10, border: '1px dashed #2d8db8', borderRadius: 6 }}>{labelAcaoSelecionada}</p>
        </div>
        <div className="pcp-modern-panel" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2>Ações & Apontamento Rápido (Touch)</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 8 }}>
            {([['BOAS','Registrar boas'],['REFUGO','Registrar refugo'],['PARADA','Registrar parada'],['TROCA_OPERADOR','Troca operador'],['LOGIN_CRACHA','Login crachá']] as const).map(([value, label]) => (
              <button key={value} type="button" className={modoAcao === value ? 'erp-btn-primary' : 'erp-btn-secondary'} onClick={() => setModoAcao(value)} disabled={!canEdit || (value !== 'PARADA' && !opAtual)} style={{ minHeight: 64 }}>{label}</button>
            ))}
          </div>
          <label style={{ display: 'grid', gap: 6 }}>Quantidade produzida
            <input type="number" inputMode="numeric" min="0" step="any" value={qtdProduzidaInput} onChange={e => setQtdProduzidaInput(e.target.value)} disabled={modoAcao !== 'BOAS' && modoAcao !== 'REFUGO'} />
          </label>
          <label style={{ display: 'grid', gap: 6 }}>Motivo / Crachá do operador
            <input type="text" value={motivoObservacao} onChange={e => setMotivoObservacao(e.target.value)} />
          </label>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="erp-btn-secondary" onClick={cancelarAcao} disabled={!modoAcao || saving}>Cancelar</button>
            <button type="button" className="erp-btn-primary" onClick={() => void finalizarApontamento()} disabled={!modoAcao || !canEdit || saving}>Finalizar apontamento</button>
          </div>
        </div>
      </section>
    </div>
  )
}
