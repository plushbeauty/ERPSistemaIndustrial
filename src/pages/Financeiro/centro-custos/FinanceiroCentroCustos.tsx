import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabaseClient'

type CentroCustoRow = {
  id: string
  codigo: string
  descricao: string
  tipo_departamento: string | null
  responsavel_gestor: string | null
  custo_hora_operacao: number
  orcamento_mensal_previsto: number
  criterio_rateio: string | null
  observacoes: string | null
  ativo: boolean
}

export default function FinanceiroCentroCustos() {
  const [empresaId, setEmpresaId] = useState<string | null>(null)
  const [canEdit, setCanEdit] = useState<boolean>(false)
  const [loading, setLoading] = useState<boolean>(true)
  const [saving, setSaving] = useState<boolean>(false)
  const [error, setError] = useState<string>('')

  // Filtros superiores
  const [filtroBusca, setFiltroBusca] = useState<string>('')
  const [filtroDepartamento, setFiltroDepartamento] = useState<string>('')
  const [filtroStatus, setFiltroStatus] = useState<string>('TODOS')

  // Dados reais
  const [centros, setCentros] = useState<CentroCustoRow[]>([])
  const [selectedCentro, setSelectedCentro] = useState<CentroCustoRow | null>(null)

  // Formulário Cadastro / Detalhes do Centro de Custo
  const [codigo, setCodigo] = useState<string>('')
  const [ativo, setAtivo] = useState<boolean>(true)
  const [descricao, setDescricao] = useState<string>('')
  const [tipoDepartamento, setTipoDepartamento] = useState<string>('')
  const [responsavelGestor, setResponsavelGestor] = useState<string>('')
  const [custoHoraOperacao, setCustoHoraOperacao] = useState<string>('')
  const [orcamentoMensalPrevisto, setOrcamentoMensalPrevisto] = useState<string>('')
  const [criterioRateio, setCriterioRateio] = useState<string>('')
  const [observacoes, setObservacoes] = useState<string>('')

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
          supabase.rpc('erp_has_permission', { p_modulo: 'financeiro', p_acao: 'visualizar' }),
          supabase.rpc('erp_has_permission', { p_modulo: 'financeiro', p_acao: 'editar' }),
        ])

        if (permView !== true) throw new Error('Perfil sem permissão para acessar Centro de Custos.')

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

  const carregarCentros = async () => {
    if (!empresaId) return
    setLoading(true)
    setError('')
    try {
      let query = supabase
        .from('erp_centros_custo')
        .select('*')
        .eq('empresa_id', empresaId)
        .order('codigo', { ascending: true })

      if (filtroStatus === 'ATIVOS') query = query.eq('ativo', true)
      if (filtroStatus === 'INATIVOS') query = query.eq('ativo', false)
      if (filtroDepartamento) query = query.eq('tipo_departamento', filtroDepartamento)
      if (filtroBusca.trim()) {
        const termo = filtroBusca.trim()
        query = query.or(`codigo.ilike.%${termo}%,descricao.ilike.%${termo}%`)
      }

      const { data, error: queryErr } = await query
      if (queryErr) throw queryErr

      setCentros((data as CentroCustoRow[]) ?? [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar Centros de Custo.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void carregarCentros()
  }, [empresaId, filtroStatus, filtroDepartamento])

  const selecionarCentro = (item: CentroCustoRow) => {
    setSelectedCentro(item)
    setCodigo(item.codigo)
    setAtivo(Boolean(item.ativo))
    setDescricao(item.descricao)
    setTipoDepartamento(item.tipo_departamento ?? '')
    setResponsavelGestor(item.responsavel_gestor ?? '')
    setCustoHoraOperacao(String(item.custo_hora_operacao ?? ''))
    setOrcamentoMensalPrevisto(String(item.orcamento_mensal_previsto ?? ''))
    setCriterioRateio(item.criterio_rateio ?? '')
    setObservacoes(item.observacoes ?? '')
  }

  const novoCentro = () => {
    setSelectedCentro(null)
    setCodigo('')
    setAtivo(true)
    setDescricao('')
    setTipoDepartamento('')
    setResponsavelGestor('')
    setCustoHoraOperacao('')
    setOrcamentoMensalPrevisto('')
    setCriterioRateio('')
    setObservacoes('')
  }

  const salvarCentro = async () => {
    if (!empresaId || !canEdit) return
    if (!codigo.trim() || !descricao.trim()) {
      setError('Preencha o Código e a Descrição do Centro de Custo.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const payload = {
        empresa_id: empresaId,
        codigo: codigo.trim(),
        descricao: descricao.trim(),
        tipo_departamento: tipoDepartamento || null,
        responsavel_gestor: responsavelGestor.trim() || null,
        custo_hora_operacao: Number(custoHoraOperacao) || 0,
        orcamento_mensal_previsto: Number(orcamentoMensalPrevisto) || 0,
        criterio_rateio: criterioRateio || null,
        observacoes: observacoes.trim() || null,
        ativo,
      }

      if (selectedCentro?.id) {
        const { error: updErr } = await supabase
          .from('erp_centros_custo')
          .update(payload)
          .eq('id', selectedCentro.id)
          .eq('empresa_id', empresaId)
        if (updErr) throw updErr
      } else {
        const { error: insErr } = await supabase
          .from('erp_centros_custo')
          .insert(payload)
        if (insErr) throw insErr
      }

      await carregarCentros()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar Centro de Custo.')
    } finally {
      setSaving(false)
    }
  }

  const exportarCsv = () => {
    if (centros.length === 0) return
    const header = ['Codigo', 'Descricao', 'Departamento_Setor', 'Custo_Hora_RS', 'Orcamento_Mensal_RS', 'Status']
    const rows = centros.map((c) => [
      c.codigo,
      `"${(c.descricao ?? '').replace(/"/g, '""')}"`,
      `"${(c.tipo_departamento ?? '').replace(/"/g, '""')}"`,
      Number(c.custo_hora_operacao || 0).toFixed(2),
      Number(c.orcamento_mensal_previsto || 0).toFixed(2),
      c.ativo ? 'ATIVO' : 'INATIVO',
    ])
    const csv = [header.join(';'), ...rows.map((r) => r.join(';'))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'centros-de-custo.csv'
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  const formatBRL = (val: number) =>
    (Number(val) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

  return (
    <div className="pcp-modern-page pcp-hosted-by-synqra" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {error && <div role="alert" style={{ padding: 12, border: '1px solid #F1B8B8', borderRadius: 6, background: '#FFF1F1', color: '#A52727', fontSize: 12 }}>{error}</div>}

      <section className="pcp-modern-panel" style={{ padding: 16, display: 'flex', flexWrap: 'wrap', alignItems: 'end', gap: 12 }}>
        <label style={{ display: 'grid', gap: 4 }}>Código / Nome Centro
          <input id="cc-filtro-busca" type="text" value={filtroBusca} onChange={(e) => setFiltroBusca(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && void carregarCentros()} style={{ minWidth: 220 }} />
        </label>
        <label style={{ display: 'grid', gap: 4 }}>Tipo / Departamento
          <select id="cc-filtro-depto" value={filtroDepartamento} onChange={(e) => setFiltroDepartamento(e.target.value)} style={{ minWidth: 200 }}>
            <option value="">Todos</option>
            <option value="PRODUCAO">Produção / Industrial</option>
            <option value="MANUTENCAO">Manutenção / Ferramentaria</option>
            <option value="QUALIDADE">Qualidade / Engenharia</option>
            <option value="LOGISTICA">Logística / Almoxarifado</option>
            <option value="ADMINISTRATIVO">Administrativo / Comercial</option>
          </select>
        </label>
        <label style={{ display: 'grid', gap: 4 }}>Status
          <select id="cc-filtro-status" value={filtroStatus} onChange={(e) => setFiltroStatus(e.target.value)} style={{ minWidth: 140 }}>
            <option value="TODOS">Todos</option><option value="ATIVOS">Ativos</option><option value="INATIVOS">Inativos</option>
          </select>
        </label>
        <button type="button" className="erp-btn-secondary" onClick={() => void carregarCentros()} disabled={loading}>Atualizar</button>
        <button type="button" className="erp-btn-secondary" onClick={exportarCsv} disabled={centros.length === 0}>Exportar CSV</button>
        <button type="button" className="erp-btn-primary" onClick={novoCentro} disabled={!canEdit}>+ Novo Centro</button>
      </section>

      <section style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.1fr) minmax(320px, 0.9fr)', gap: 16, alignItems: 'start' }}>
        <div className="pcp-modern-panel" style={{ minWidth: 0, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Estrutura e Listagem de Centros de Custo</h2>
          <div style={{ overflowX: 'auto', border: '1px solid #d3e3ea', borderRadius: 6 }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 620 }}>
              <thead><tr>{['Código','Descrição Centro de Custo','Departamento / Setor','Custo Hora (R$)','Status','Ações'].map((label) => <th key={label} style={{ padding: 8, textAlign: 'left', background: '#f4fbfd', color: '#123b50', fontSize: 11 }}>{label}</th>)}</tr></thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={6} style={{ padding: 16, textAlign: 'center' }}>Carregando centros de custo...</td></tr>
                ) : centros.length === 0 ? (
                  <tr><td colSpan={6} style={{ padding: 16, textAlign: 'center' }}>Nenhum centro de custo cadastrado.</td></tr>
                ) : centros.map((cc) => (
                  <tr key={cc.id} style={{ borderTop: '1px solid #e5eef2', background: selectedCentro?.id === cc.id ? '#eaf4f8' : '#fff' }}>
                    <td style={{ padding: 8, fontWeight: 700 }}>{cc.codigo}</td>
                    <td style={{ padding: 8 }}>{cc.descricao}</td>
                    <td style={{ padding: 8 }}>{cc.tipo_departamento ?? '—'}</td>
                    <td style={{ padding: 8 }}>{formatBRL(cc.custo_hora_operacao)}</td>
                    <td style={{ padding: 8 }}>{cc.ativo ? 'Ativo' : 'Inativo'}</td>
                    <td style={{ padding: 8 }}><button type="button" className="erp-btn-secondary" onClick={() => selecionarCentro(cc)}>Selecionar</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="pcp-modern-panel" style={{ minWidth: 0, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>{selectedCentro ? 'Editar Centro de Custo' : 'Cadastro de Centro de Custo'}</h2>
          <label style={{ display: 'grid', gap: 4 }}>Código Centro de Custo *
            <input id="cc-form-codigo" type="text" value={codigo} onChange={(e) => setCodigo(e.target.value)} disabled={!canEdit} />
          </label>
          <label style={{ display: 'grid', gap: 4 }}>Descrição do Centro de Custo *
            <input id="cc-form-desc" type="text" value={descricao} onChange={(e) => setDescricao(e.target.value)} disabled={!canEdit} />
          </label>
          <label style={{ display: 'grid', gap: 4 }}>Departamento / Setor Vinculado
            <select id="cc-form-depto" value={tipoDepartamento} onChange={(e) => setTipoDepartamento(e.target.value)} disabled={!canEdit}>
              <option value="">Selecione</option>
              <option value="PRODUCAO">Produção / Industrial</option>
              <option value="MANUTENCAO">Manutenção / Ferramentaria</option>
              <option value="QUALIDADE">Qualidade / Engenharia</option>
              <option value="LOGISTICA">Logística / Almoxarifado</option>
              <option value="ADMINISTRATIVO">Administrativo / Comercial</option>
            </select>
          </label>
          <label style={{ display: 'grid', gap: 4 }}>Responsável / Gestor
            <input id="cc-form-gestor" type="text" value={responsavelGestor} onChange={(e) => setResponsavelGestor(e.target.value)} disabled={!canEdit} />
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12 }}>
            <label style={{ display: 'grid', gap: 4 }}>Custo Hora Máquina / Operação (R$)
              <input id="cc-form-custo-hora" type="number" step="0.01" min="0" value={custoHoraOperacao} onChange={(e) => setCustoHoraOperacao(e.target.value)} disabled={!canEdit} />
            </label>
            <label style={{ display: 'grid', gap: 4 }}>Orçamento Mensal Previsto (R$)
              <input id="cc-form-orcamento" type="number" step="0.01" min="0" value={orcamentoMensalPrevisto} onChange={(e) => setOrcamentoMensalPrevisto(e.target.value)} disabled={!canEdit} />
            </label>
          </div>
          <label style={{ display: 'grid', gap: 4 }}>Rateio / Critério de Absorção
            <select id="cc-form-rateio" value={criterioRateio} onChange={(e) => setCriterioRateio(e.target.value)} disabled={!canEdit}>
              <option value="">Selecione</option>
              <option value="DIRETO">Direto (Sem Rateio)</option>
              <option value="HORAS_MAQUINA">Horas Máquina Trabalhadas</option>
              <option value="HORAS_MOD">Horas Mão de Obra Direta (MOD)</option>
              <option value="VOLUME">Volume / Peças Produzidas</option>
              <option value="FATURAMENTO">Proporcional ao Faturamento</option>
            </select>
          </label>
          <label style={{ display: 'grid', gap: 4 }}>Observações
            <textarea id="cc-form-obs" rows={3} value={observacoes} onChange={(e) => setObservacoes(e.target.value)} disabled={!canEdit} />
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input type="checkbox" checked={ativo} onChange={(e) => setAtivo(e.target.checked)} disabled={!canEdit} />
            Centro de custo ativo
          </label>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="erp-btn-secondary" onClick={novoCentro} disabled={saving}>Limpar</button>
            <button type="button" className="erp-btn-primary" onClick={() => void salvarCentro()} disabled={!canEdit || saving}>{saving ? 'Salvando...' : 'Salvar Centro'}</button>
          </div>
        </div>
      </section>
    </div>
  )
}
