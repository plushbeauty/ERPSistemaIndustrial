/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-11
 * @REVISAO: REV-SGQ-INSPECAO-PROCESSO-REVISAO-20261211-01 — conferência individual de escopo por empresa, permissão de edição, seleção de OP/máquina e gravação de medições reais.
 * @STATUS_APROVACAO: REVISÃO TÉCNICA AUTORIZADA PELO PROPRIETÁRIO EM 2026-12-11; fluxo operacional preservado.
 */
import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabaseClient'

type SelectOption = {
  id: string
  label: string
}

type CaracteristicaInspecaoRow = {
  id: string
  codigo_parametro: string
  cota_parametro: string
  nominal: number
  minimo: number
  maximo: number
  medido: number | null
  status_medicao: 'AGUARDANDO' | 'CONFORME' | 'NAO_CONFORME'
  validade_data: string | null
}

export default function QualidadeInspecaoProcesso() {
  const [empresaId, setEmpresaId] = useState<string | null>(null)
  const [canEdit, setCanEdit] = useState<boolean>(false)
  const [loading, setLoading] = useState<boolean>(true)
  const [saving, setSaving] = useState<boolean>(false)
  const [error, setError] = useState<string>('')

  // Filtros superiores
  const [ordemProducaoId, setOrdemProducaoId] = useState<string>('')
  const [maquinaId, setMaquinaId] = useState<string>('')
  const [tipoInspecao, setTipoInspecao] = useState<string>('PRIMEIRA_PECA')

  // Catálogos e dados reais
  const [ordens, setOrdens] = useState<SelectOption[]>([])
  const [maquinas, setMaquinas] = useState<SelectOption[]>([])
  const [caracteristicas, setCaracteristicas] = useState<CaracteristicaInspecaoRow[]>([])
  const [selectedParametro, setSelectedParametro] = useState<CaracteristicaInspecaoRow | null>(null)

  // Formulário Registro de Medição & Liberação
  const [formCodigoParametro, setFormCodigoParametro] = useState<string>('')
  const [formNomeDescricao, setFormNomeDescricao] = useState<string>('')
  const [formValorMedido, setFormValorMedido] = useState<string>('')
  const [formValidadeData, setFormValidadeData] = useState<string>('')
  const [aprovarLiberacaoMaquina, setAprovarLiberacaoMaquina] = useState<boolean>(false)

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

        if (permView !== true) throw new Error('Perfil sem permissão para acessar Qualidade > Inspeção.')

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
      const [{ data: opData }, { data: maqData }] = await Promise.all([
        supabase
          .from('erp_ordens_producao')
          .select('id, numero_op')
          .eq('empresa_id', empresaId)
          .in('status', ['LIBERADA', 'EM_PRODUCAO'])
          .order('created_at', { ascending: false }),
        supabase
          .from('erp_maquinas')
          .select('id, codigo, nome')
          .eq('empresa_id', empresaId)
          .eq('ativo', true)
          .order('nome'),
      ])

      if (!alive) return
      setOrdens((opData ?? []).map((o) => ({ id: o.id, label: o.numero_op })))
      setMaquinas((maqData ?? []).map((m) => ({ id: m.id, label: m.codigo ? `${m.codigo} - ${m.nome}` : m.nome })))
    }
    void loadCatalogos()
    return () => { alive = false }
  }, [empresaId])

  const carregarPlanoControle = async () => {
    if (!empresaId || !ordemProducaoId) {
      setCaracteristicas([])
      return
    }
    setLoading(true)
    setError('')
    try {
      let query = supabase
        .from('erp_qualidade_inspecoes_itens')
        .select('*')
        .eq('empresa_id', empresaId)
        .eq('ordem_producao_id', ordemProducaoId)
        .eq('tipo_inspecao', tipoInspecao)
        .order('codigo_parametro', { ascending: true })

      if (maquinaId) query = query.eq('maquina_id', maquinaId)

      const { data, error: queryErr } = await query
      if (queryErr) throw queryErr

      setCaracteristicas((data as CaracteristicaInspecaoRow[]) ?? [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar plano de controle.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void carregarPlanoControle()
  }, [empresaId, ordemProducaoId, maquinaId, tipoInspecao])

  const selecionarParametro = (item: CaracteristicaInspecaoRow) => {
    setSelectedParametro(item)
    setFormCodigoParametro(item.codigo_parametro)
    setFormNomeDescricao(item.cota_parametro)
    setFormValorMedido(item.medido != null ? String(item.medido) : '')
    setFormValidadeData(item.validade_data ?? '')
  }

  const iniciarNovaInspecao = async () => {
    if (!empresaId || !canEdit || !ordemProducaoId) {
      setError('Selecione uma Ordem de Produção (OP) antes de iniciar uma nova inspeção.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const { error: rpcErr } = await supabase.rpc('erp_qualidade_gerar_plano_op', {
        p_ordem_producao_id: ordemProducaoId,
        p_maquina_id: maquinaId || null,
        p_tipo_inspecao: tipoInspecao,
      })
      if (rpcErr) throw rpcErr
      await carregarPlanoControle()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao gerar plano de inspeção.')
    } finally {
      setSaving(false)
    }
  }

  const registrarMedicao = async () => {
    if (!empresaId || !canEdit || !selectedParametro || formValorMedido === '') return
    setSaving(true)
    setError('')
    try {
      const medidoNum = Number(formValorMedido)
      const dentroTolerancia = medidoNum >= Number(selectedParametro.minimo) && medidoNum <= Number(selectedParametro.maximo)
      const novoStatus = dentroTolerancia ? 'CONFORME' : 'NAO_CONFORME'

      const { error: updErr } = await supabase
        .from('erp_qualidade_inspecoes_itens')
        .update({
          medido: medidoNum,
          status_medicao: novoStatus,
          validade_data: formValidadeData || null,
        })
        .eq('id', selectedParametro.id)
        .eq('empresa_id', empresaId)

      if (updErr) throw updErr
      await carregarPlanoControle()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao registrar medição.')
    } finally {
      setSaving(false)
    }
  }

  const abrirRnc = async () => {
    if (!empresaId || !canEdit || !ordemProducaoId) return
    setSaving(true)
    setError('')
    try {
      const { error: rncErr } = await supabase.from('erp_qualidade_rnc').insert({
        empresa_id: empresaId,
        ordem_producao_id: ordemProducaoId,
        maquina_id: maquinaId || null,
        parametro_codigo: selectedParametro?.codigo_parametro ?? null,
        descricao_nao_conformidade: selectedParametro
          ? `Desvio detectado em ${selectedParametro.cota_parametro} (Medido: ${formValorMedido})`
          : 'Não conformidade registrada durante inspeção de processo',
        status: 'ABERTA',
      })
      if (rncErr) throw rncErr
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao abrir Registro de Não Conformidade (RNC).')
    } finally {
      setSaving(false)
    }
  }

  const finalizarInspecao = async () => {
    if (!empresaId || !canEdit || !ordemProducaoId) return
    if (formValorMedido !== '' && selectedParametro) {
      await registrarMedicao()
    }
    if (aprovarLiberacaoMaquina && maquinaId) {
      await supabase
        .from('erp_ordens_producao')
        .update({ status: 'EM_PRODUCAO' })
        .eq('id', ordemProducaoId)
        .eq('empresa_id', empresaId)
    }
    await carregarPlanoControle()
  }

  // Cálculo dos 4 KPIs reais
  const avaliadas = caracteristicas.filter((c) => c.status_medicao !== 'AGUARDANDO')
  const amostrasAvaliadas = avaliadas.length
  const conformes = avaliadas.filter((c) => c.status_medicao === 'CONFORME').length
  const naoConformes = avaliadas.filter((c) => c.status_medicao === 'NAO_CONFORME').length
  const indiceQualidade = amostrasAvaliadas > 0 ? (conformes / amostrasAvaliadas) * 100 : 0

  return (
    <div className="pcp-modern-page pcp-hosted-by-synqra" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {error && <div role="alert" style={{ padding: 12, border: '1px solid #F1B8B8', borderRadius: 6, background: '#FFF1F1', color: '#A52727', fontSize: 12 }}>{error}</div>}
      <section className="pcp-modern-panel" style={{ padding: 16, display: 'flex', flexWrap: 'wrap', alignItems: 'end', gap: 12 }}>
        <label style={{ display: 'grid', gap: 4 }}>Ordem de Produção (OP)
          <select value={ordemProducaoId} onChange={e => setOrdemProducaoId(e.target.value)} style={{ width: 180 }}>
            <option value="">Selecione a OP</option>
            {ordens.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}
          </select>
        </label>
        <label style={{ display: 'grid', gap: 4 }}>Máquina / Linha
          <select value={maquinaId} onChange={e => setMaquinaId(e.target.value)} style={{ width: 220 }}>
            <option value="">Todas</option>
            {maquinas.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}
          </select>
        </label>
        <label style={{ display: 'grid', gap: 4 }}>Tipo de inspeção
          <select value={tipoInspecao} onChange={e => setTipoInspecao(e.target.value)} style={{ width: 180 }}>
            <option value="PRIMEIRA_PECA">Primeira peça</option>
            <option value="RONDA_PROCESSO">Ronda de processo</option>
            <option value="LIBERACAO_FINAL">Liberação final</option>
          </select>
        </label>
        <button type="button" className="erp-btn-secondary" onClick={() => void iniciarNovaInspecao()} disabled={!canEdit || !ordemProducaoId || saving}>Nova inspeção</button>
        <button type="button" className="erp-btn-primary" onClick={() => window.print()} disabled={caracteristicas.length === 0}>Imprimir laudo</button>
      </section>
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 12 }}>
        <article className="pcp-dash-card" style={{ padding: 16, textAlign: 'center' }}><span>Amostras avaliadas</span><strong style={{ display: 'block', fontSize: 24 }}>{amostrasAvaliadas}</strong></article>
        <article className="pcp-dash-card" style={{ padding: 16, textAlign: 'center' }}><span>Conformes</span><strong style={{ display: 'block', fontSize: 24 }}>{conformes}</strong></article>
        <article className="pcp-dash-card" style={{ padding: 16, textAlign: 'center' }}><span>Não conformes</span><strong style={{ display: 'block', fontSize: 24 }}>{naoConformes}</strong></article>
        <article className="pcp-dash-card" style={{ padding: 16, textAlign: 'center' }}><span>Índice de qualidade</span><strong style={{ display: 'block', fontSize: 24 }}>{indiceQualidade.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%</strong></article>
      </section>
      <section style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.1fr) minmax(300px,.9fr)', gap: 16 }}>
        <div className="pcp-modern-panel" style={{ padding: 16, overflowX: 'auto' }}>
          <h2>Plano de Controle & Características Críticas</h2>
          {loading ? <p>Carregando plano de controle...</p> : caracteristicas.length === 0 ? <p>Nenhum item carregado.</p> : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr>{['Código','Cota / Parâmetro','Nominal','Mín.','Máx.','Medido','Status'].map(label => <th key={label} style={{ padding: 8, textAlign: 'left' }}>{label}</th>)}</tr></thead>
              <tbody>{caracteristicas.map(item => (
                <tr key={item.id} onClick={() => selecionarParametro(item)} style={{ cursor: 'pointer', background: selectedParametro?.id === item.id ? '#eaf4f8' : 'transparent' }}>
                  <td style={{ padding: 8 }}>{item.codigo_parametro}</td><td style={{ padding: 8 }}>{item.cota_parametro}</td><td style={{ padding: 8 }}>{item.nominal}</td><td style={{ padding: 8 }}>{item.minimo}</td><td style={{ padding: 8 }}>{item.maximo}</td><td style={{ padding: 8 }}>{item.medido ?? '—'}</td><td style={{ padding: 8 }}>{item.status_medicao}</td>
                </tr>
              ))}</tbody>
            </table>
          )}
        </div>
        <div className="pcp-modern-panel" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2>Registro de Medição & Liberação</h2>
          <label style={{ display: 'grid', gap: 4 }}>Código do parâmetro<input value={formCodigoParametro} readOnly /></label>
          <label style={{ display: 'grid', gap: 4 }}>Nome / Descrição<input value={formNomeDescricao} readOnly /></label>
          <label style={{ display: 'grid', gap: 4 }}>Valor medido<input type="number" step="any" value={formValorMedido} onChange={e => setFormValorMedido(e.target.value)} disabled={!selectedParametro || !canEdit} /></label>
          <label style={{ display: 'grid', gap: 4 }}>Validade / Próxima ronda<input type="date" value={formValidadeData} onChange={e => setFormValidadeData(e.target.value)} disabled={!selectedParametro || !canEdit} /></label>
          <label><input type="checkbox" checked={aprovarLiberacaoMaquina} onChange={e => setAprovarLiberacaoMaquina(e.target.checked)} disabled={!canEdit || !maquinaId} /> Aprovar liberação da máquina</label>
          <button type="button" className="erp-btn-secondary" onClick={() => void registrarMedicao()} disabled={!canEdit || !selectedParametro || saving}>Registrar medição</button>
          <button type="button" className="erp-btn-secondary" onClick={() => void abrirRnc()} disabled={!canEdit || !ordemProducaoId || saving}>Abrir RNC</button>
          <button type="button" className="erp-btn-primary" onClick={() => void finalizarInspecao()} disabled={!canEdit || !ordemProducaoId || saving}>Finalizar inspeção</button>
        </div>
      </section>
    </div>
  )
}
