import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabaseClient'

type SelectOption = {
  id: string
  label: string
}

type MaquinaMonitorRow = {
  maquina_id: string
  maquina_codigo: string
  maquina_nome: string
  setor_id: string | null
  status_operacional: 'PRODUZINDO' | 'PARADA' | 'SETUP' | 'MANUTENCAO'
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

export default function ChaoFabricaMES() {
  const [empresaId, setEmpresaId] = useState<string | null>(null)
  const [canEdit, setCanEdit] = useState<boolean>(false)
  const [loading, setLoading] = useState<boolean>(true)
  const [saving, setSaving] = useState<boolean>(false)
  const [error, setError] = useState<string>('')

  // Filtros superiores
  const [filtroSetor, setFiltroSetor] = useState<string>('')
  const [filtroMaquina, setFiltroMaquina] = useState<string>('')
  const [filtroOp, setFiltroOp] = useState<string>('')
  const [filtroTurno, setFiltroTurno] = useState<string>('')
  const [filtroStatusLegenda, setFiltroStatusLegenda] = useState<string>('')

  // Catálogos e dados reais
  const [setores, setSetores] = useState<SelectOption[]>([])
  const [maquinasCatalogo, setMaquinasCatalogo] = useState<SelectOption[]>([])
  const [ordensCatalogo, setOrdensCatalogo] = useState<SelectOption[]>([])
  const [turnosCatalogo, setTurnosCatalogo] = useState<SelectOption[]>([])
  const [monitorMaquinas, setMonitorMaquinas] = useState<MaquinaMonitorRow[]>([])

  // Seleção e Formulário Apontamento Rápido & Registro de Paradas / Refugos
  const [maquinaSelecionada, setMaquinaSelecionada] = useState<MaquinaMonitorRow | null>(null)
  const [formOpSelecionada, setFormOpSelecionada] = useState<string>('')
  const [formOperadorCracha, setFormOperadorCracha] = useState<string>('')
  const [formQtdBoas, setFormQtdBoas] = useState<string>('')
  const [formQtdRefugo, setFormQtdRefugo] = useState<string>('')
  const [formMotivo, setFormMotivo] = useState<string>('')
  const [formObservacoes, setFormObservacoes] = useState<string>('')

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

        if (permView !== true) throw new Error('Perfil sem permissão para acessar Chão de Fábrica (MES).')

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
    const loadCatalogos = async () => {
      const [{ data: maqData }, { data: opData }] = await Promise.all([
        supabase
          .from('erp_maquinas')
          .select('id, codigo, nome, setor_nome')
          .eq('empresa_id', empresaId)
          .eq('ativo', true)
          .order('nome'),
        supabase
          .from('erp_ordens_producao')
          .select('id, numero_op')
          .eq('empresa_id', empresaId)
          .in('status', ['LIBERADA', 'EM_PRODUCAO'])
          .order('created_at', { ascending: false }),
      ])

      if (!alive) return
      const listaMaquinas = maqData ?? []
      setMaquinasCatalogo(
        listaMaquinas.map((m) => ({
          id: m.id,
          label: m.codigo ? `${m.codigo} - ${m.nome}` : m.nome,
        }))
      )

      const setoresUnicos = Array.from(
        new Set(listaMaquinas.map((m) => m.setor_nome).filter(Boolean))
      ) as string[]
      setSetores(setoresUnicos.map((s) => ({ id: s, label: s })))

      setOrdensCatalogo(
        (opData ?? []).map((o) => ({
          id: o.id,
          label: o.numero_op,
        }))
      )

      setTurnosCatalogo([
        { id: '1', label: '1º Turno' },
        { id: '2', label: '2º Turno' },
        { id: '3', label: '3º Turno' },
      ])
    }
    void loadCatalogos()
    return () => { alive = false }
  }, [empresaId])

  const carregarMonitoramento = async () => {
    if (!empresaId) return
    setLoading(true)
    setError('')
    try {
      let query = supabase
        .from('vw_pcp_chao_fabrica_mes')
        .select('*')
        .eq('empresa_id', empresaId)
        .order('maquina_codigo', { ascending: true })

      if (filtroSetor) query = query.eq('setor_nome', filtroSetor)
      if (filtroMaquina) query = query.eq('maquina_id', filtroMaquina)
      if (filtroOp) query = query.eq('ordem_producao_id', filtroOp)
      if (filtroStatusLegenda) query = query.eq('status_operacional', filtroStatusLegenda)

      const { data, error: queryErr } = await query
      if (queryErr) throw queryErr

      setMonitorMaquinas((data as MaquinaMonitorRow[]) ?? [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao carregar monitoramento de máquinas.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void carregarMonitoramento()
  }, [empresaId, filtroSetor, filtroMaquina, filtroOp, filtroTurno, filtroStatusLegenda])

  const selecionarCardMaquina = (item: MaquinaMonitorRow) => {
    setMaquinaSelecionada(item)
    setFormOpSelecionada(item.ordem_producao_id ?? '')
    setFormOperadorCracha(item.operador_cracha ?? '')
    setFormQtdBoas('')
    setFormQtdRefugo('')
    setFormMotivo('')
    setFormObservacoes('')
  }

  const registrarParada = async () => {
    if (!empresaId || !canEdit || !maquinaSelecionada) {
      setError('Selecione uma máquina no grid antes de registrar uma parada.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const motivoCompleto = [formMotivo, formObservacoes.trim()].filter(Boolean).join(' - ') || null
      const { error: rpcErr } = await supabase.rpc('erp_pcp_registrar_apontamento_terminal', {
        p_maquina_id: maquinaSelecionada.maquina_id,
        p_ordem_producao_id: formOpSelecionada || maquinaSelecionada.ordem_producao_id || null,
        p_tipo_evento: 'PARADA',
        p_quantidade: 0,
        p_operador_cracha: formOperadorCracha.trim() || null,
        p_motivo: motivoCompleto,
      })

      if (rpcErr) throw rpcErr
      setFormMotivo('')
      setFormObservacoes('')
      await carregarMonitoramento()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao registrar parada.')
    } finally {
      setSaving(false)
    }
  }

  const confirmarApontamento = async () => {
    if (!empresaId || !canEdit || !maquinaSelecionada) {
      setError('Selecione uma máquina no grid antes de confirmar o apontamento.')
      return
    }
    const opAlvoId = formOpSelecionada || maquinaSelecionada.ordem_producao_id
    const boas = Number(formQtdBoas) || 0
    const refugo = Number(formQtdRefugo) || 0

    if (!opAlvoId || (boas <= 0 && refugo <= 0)) {
      setError('Selecione uma OP e informe quantidade de peças boas ou refugo maior que zero.')
      return
    }

    setSaving(true)
    setError('')
    try {
      const obsCompleta = [formMotivo, formObservacoes.trim()].filter(Boolean).join(' - ') || null

      if (boas > 0) {
        const { error: boasErr } = await supabase.rpc('erp_pcp_registrar_apontamento_terminal', {
          p_maquina_id: maquinaSelecionada.maquina_id,
          p_ordem_producao_id: opAlvoId,
          p_tipo_evento: 'BOAS',
          p_quantidade: boas,
          p_operador_cracha: formOperadorCracha.trim() || null,
          p_motivo: obsCompleta,
        })
        if (boasErr) throw boasErr
      }

      if (refugo > 0) {
        const { error: refErr } = await supabase.rpc('erp_pcp_registrar_apontamento_terminal', {
          p_maquina_id: maquinaSelecionada.maquina_id,
          p_ordem_producao_id: opAlvoId,
          p_tipo_evento: 'REFUGO',
          p_quantidade: refugo,
          p_operador_cracha: formOperadorCracha.trim() || null,
          p_motivo: obsCompleta,
        })
        if (refErr) throw refErr
      }

      setFormQtdBoas('')
      setFormQtdRefugo('')
      setFormMotivo('')
      setFormObservacoes('')
      await carregarMonitoramento()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao confirmar apontamento de produção.')
    } finally {
      setSaving(false)
    }
  }

  // Cálculo dos KPIs a partir dos dados reais
  const totalProduzido = monitorMaquinas.reduce((acc, m) => acc + (Number(m.quantidade_produzida) || 0), 0)
  const totalMeta = monitorMaquinas.reduce((acc, m) => acc + (Number(m.quantidade_planejada) || 0), 0)
  const totalRefugo = monitorMaquinas.reduce((acc, m) => acc + (Number(m.quantidade_refugo) || 0), 0)
  const totalPecas = totalProduzido + totalRefugo
  const pctRefugo = totalPecas > 0 ? (totalRefugo / totalPecas) * 100 : 0
  const maquinasAtivasCount = monitorMaquinas.filter((m) => m.status_operacional === 'PRODUZINDO').length
  const maquinasComOee = monitorMaquinas.filter((m) => Number(m.oee_percentual) > 0)
  const oeeGeral = maquinasComOee.length > 0
    ? maquinasComOee.reduce((acc, m) => acc + Number(m.oee_percentual), 0) / maquinasComOee.length
    : 0

  return (
    <div className="pcp-modern-page pcp-hosted-by-synqra" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {error && (
        <div role="alert" style={{ padding: 12, border: '1px solid #F1B8B8', borderRadius: 6, background: '#FFF1F1', color: '#A52727', fontSize: 12 }}>
          {error}
        </div>
      )}

      <section className="pcp-modern-panel" style={{ padding: 16, display: 'flex', flexWrap: 'wrap', alignItems: 'end', gap: 12 }}>
        <label style={{ display: 'grid', gap: 4 }}>
          Setor / Linha
          <select id="mes-filtro-setor" value={filtroSetor} onChange={(e) => setFiltroSetor(e.target.value)} style={{ minWidth: 180 }}>
            <option value="">Todos os Setores</option>
            {setores.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </label>
        <label style={{ display: 'grid', gap: 4 }}>
          Máquina / Injetora / Prensa
          <select id="mes-filtro-maquina" value={filtroMaquina} onChange={(e) => setFiltroMaquina(e.target.value)} style={{ minWidth: 220 }}>
            <option value="">Todas as Máquinas</option>
            {maquinasCatalogo.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
          </select>
        </label>
        <label style={{ display: 'grid', gap: 4 }}>
          Ordem de Produção (OP)
          <select id="mes-filtro-op" value={filtroOp} onChange={(e) => setFiltroOp(e.target.value)} style={{ minWidth: 180 }}>
            <option value="">Todas as OPs</option>
            {ordensCatalogo.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
          </select>
        </label>
        <label style={{ display: 'grid', gap: 4 }}>
          Turno
          <select id="mes-filtro-turno" value={filtroTurno} onChange={(e) => setFiltroTurno(e.target.value)} style={{ minWidth: 130 }}>
            <option value="">Todos</option>
            {turnosCatalogo.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
          </select>
        </label>
        <button type="button" className="erp-btn-secondary" onClick={() => void carregarMonitoramento()} disabled={loading}>
          Atualizar monitoramento
        </button>
        <button type="button" className="erp-btn-secondary" onClick={() => void registrarParada()} disabled={!canEdit || !maquinaSelecionada || saving}>
          Apontar parada
        </button>
        <button type="button" className="erp-btn-primary" onClick={() => document.getElementById('mes-form-boas')?.focus()} disabled={!canEdit || !maquinaSelecionada}>
          + Apontamento de produção
        </button>
      </section>

      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
        <article className="pcp-dash-card" style={{ minHeight: 92, padding: 14, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
          <span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>OEE Geral</span>
          <strong style={{ fontSize: 24, color: '#123b50', marginTop: 4 }}>{oeeGeral.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%</strong>
        </article>
        <article className="pcp-dash-card" style={{ minHeight: 92, padding: 14, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
          <span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Produção Real vs. Meta</span>
          <strong style={{ fontSize: 22, color: '#123b50', marginTop: 4 }}>{totalProduzido} / {totalMeta} pç</strong>
        </article>
        <article className="pcp-dash-card" style={{ minHeight: 92, padding: 14, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
          <span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Refugo / Perdas</span>
          <strong style={{ fontSize: 22, color: '#123b50', marginTop: 4 }}>{totalRefugo} pç ({pctRefugo.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%)</strong>
        </article>
        <article className="pcp-dash-card" style={{ minHeight: 92, padding: 14, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
          <span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Máquinas Produzindo</span>
          <strong style={{ fontSize: 24, color: '#123b50', marginTop: 4 }}>{maquinasAtivasCount} / {monitorMaquinas.length}</strong>
        </article>
      </section>

      <section style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.2fr) minmax(320px, 0.8fr)', gap: 16, alignItems: 'start' }}>
        <div className="pcp-modern-panel" style={{ minWidth: 0, padding: 16, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Monitoramento de Máquinas em Tempo Real</h2>
            {loading ? (
              <div style={{ minHeight: 160, display: 'grid', placeItems: 'center', color: '#5d7482' }}>Carregando monitoramento de máquinas...</div>
            ) : monitorMaquinas.length === 0 ? (
              <div style={{ minHeight: 160, border: '1px dashed #d3e3ea', borderRadius: 8, display: 'grid', placeItems: 'center', color: '#5d7482', padding: 16 }}>
                Nenhuma máquina encontrada para os filtros selecionados.
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 12 }}>
                {monitorMaquinas.map((maq) => {
                  const isSelected = maquinaSelecionada?.maquina_id === maq.maquina_id
                  return (
                    <button
                      key={maq.maquina_id}
                      type="button"
                      onClick={() => selecionarCardMaquina(maq)}
                      aria-pressed={isSelected}
                      style={{
                        minHeight: 112,
                        padding: 12,
                        border: isSelected ? '2px solid #2d8db8' : '1px solid #d3e3ea',
                        borderRadius: 8,
                        background: isSelected ? '#eaf4f8' : '#ffffff',
                        color: '#123b50',
                        textAlign: 'left',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: 8,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, width: '100%' }}>
                        <strong style={{ fontSize: 13 }}>{maq.maquina_codigo ? `${maq.maquina_codigo} - ${maq.maquina_nome}` : maq.maquina_nome}</strong>
                        <span style={{ fontSize: 10, fontWeight: 700, padding: '3px 6px', borderRadius: 4, background: '#f4fbfd', border: '1px solid #d3e3ea', whiteSpace: 'nowrap' }}>{maq.status_operacional}</span>
                      </div>
                      <div style={{ fontSize: 12, color: '#5d7482' }}>
                        OP: <strong style={{ color: '#123b50' }}>{maq.numero_op ?? '—'}</strong>
                        <span> • Ciclo: </span><strong style={{ color: '#123b50' }}>{Number(maq.ciclo_real_segundos || 0).toFixed(1)}s</strong>
                      </div>
                      <div style={{ fontSize: 11, color: '#5d7482' }}>
                        Operador: <strong style={{ color: '#123b50' }}>{maq.operador_cracha ?? '—'}</strong>
                      </div>
                      <div style={{ fontSize: 11, color: '#5d7482' }}>
                        Produção: {Number(maq.quantidade_produzida || 0)} / {Number(maq.quantidade_planejada || 0)} pç
                        {' • '}Refugo: {Number(maq.quantidade_refugo || 0)} pç
                      </div>
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          <div style={{ paddingTop: 12, borderTop: '1px solid #e5eef2', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>
            {[
              { key: '', label: 'Todos' },
              { key: 'PRODUZINDO', label: 'Produzindo' },
              { key: 'PARADA', label: 'Parada' },
              { key: 'SETUP', label: 'Setup / Troca de Molde' },
              { key: 'MANUTENCAO', label: 'Manutenção' },
            ].map((st) => (
              <button
                key={st.label}
                type="button"
                className={filtroStatusLegenda === st.key ? 'erp-btn-primary' : 'erp-btn-secondary'}
                onClick={() => setFiltroStatusLegenda(st.key)}
                style={{ minHeight: 32, padding: '0 10px', fontSize: 11 }}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>

        <div className="pcp-modern-panel" style={{ minWidth: 0, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Apontamento Rápido & Registro de Paradas / Refugos</h2>
          <label style={{ display: 'grid', gap: 4 }}>
            OP Selecionada
            <select id="mes-form-op" value={formOpSelecionada} onChange={(e) => setFormOpSelecionada(e.target.value)} disabled={!canEdit}>
              <option value="">Selecione a OP</option>
              {ordensCatalogo.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
            </select>
          </label>
          <label style={{ display: 'grid', gap: 4 }}>
            Operador / Crachá
            <input id="mes-form-operador" type="text" value={formOperadorCracha} onChange={(e) => setFormOperadorCracha(e.target.value)} disabled={!canEdit} />
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12 }}>
            <label style={{ display: 'grid', gap: 4 }}>
              Qtd. Boas (Peças)
              <input id="mes-form-boas" type="number" min="0" step="any" value={formQtdBoas} onChange={(e) => setFormQtdBoas(e.target.value)} disabled={!canEdit} />
            </label>
            <label style={{ display: 'grid', gap: 4 }}>
              Qtd. Refugo (Peças)
              <input id="mes-form-refugo" type="number" min="0" step="any" value={formQtdRefugo} onChange={(e) => setFormQtdRefugo(e.target.value)} disabled={!canEdit} />
            </label>
          </div>
          <label style={{ display: 'grid', gap: 4 }}>
            Motivo Refugo / Parada
            <select id="mes-form-motivo" value={formMotivo} onChange={(e) => setFormMotivo(e.target.value)} disabled={!canEdit}>
              <option value="">Selecione o motivo</option>
              <option value="FALHA_INJECAO_REBARBA">Falha de Injeção / Rebarba</option>
              <option value="FALTA_MATERIA_PRIMA">Falta de Matéria-Prima</option>
              <option value="AJUSTE_PROCESSO_TEMPERATURA">Ajuste de Processo / Temperatura</option>
              <option value="MANUTENCAO_CORRETIVA">Manutenção Corretiva</option>
              <option value="TROCA_MOLDE_SETUP">Troca de Molde / Setup</option>
            </select>
          </label>
          <label style={{ display: 'grid', gap: 4 }}>
            Observações do Turno
            <textarea id="mes-form-obs" rows={3} value={formObservacoes} onChange={(e) => setFormObservacoes(e.target.value)} disabled={!canEdit} />
          </label>
          {!maquinaSelecionada && <p style={{ margin: 0, color: '#7b5b19', fontSize: 12 }}>Selecione uma máquina no monitoramento para registrar apontamentos.</p>}
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="erp-btn-secondary" onClick={() => void registrarParada()} disabled={!canEdit || !maquinaSelecionada || saving}>
              Registrar Parada
            </button>
            <button type="button" className="erp-btn-primary" onClick={() => void confirmarApontamento()} disabled={!canEdit || !maquinaSelecionada || saving}>
              {saving ? 'Salvando...' : 'Confirmar Apontamento'}
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}
