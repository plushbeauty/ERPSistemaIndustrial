import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabaseClient'

type PlanoContaRow = {
  id: string
  codigo_estruturado: string
  nome_conta: string
  natureza_tipo: 'RECEITA' | 'DESPESA' | 'ATIVO' | 'PASSIVO'
  tipo_saldo: 'ANALITICA' | 'SINTETICA'
  nivel_hierarquico: number
  conta_superior_id: string | null
  centro_custo_padrao_id: string | null
  regras_observacoes: string | null
  ativa: boolean
}

type SelectOption = {
  id: string
  label: string
}

export default function FinanceiroPlanoContas() {
  const [empresaId, setEmpresaId] = useState<string | null>(null)
  const [canEdit, setCanEdit] = useState<boolean>(false)
  const [loading, setLoading] = useState<boolean>(true)
  const [saving, setSaving] = useState<boolean>(false)
  const [error, setError] = useState<string>('')

  // Filtros superiores
  const [filtroBusca, setFiltroBusca] = useState<string>('')
  const [filtroGrupoSuperior, setFiltroGrupoSuperior] = useState<string>('')
  const [filtroStatus, setFiltroStatus] = useState<string>('TODOS')

  // Listas reais
  const [contas, setContas] = useState<PlanoContaRow[]>([])
  const [centrosCusto, setCentrosCusto] = useState<SelectOption[]>([])
  const [selectedConta, setSelectedConta] = useState<PlanoContaRow | null>(null)

  // Formulário Detalhes da Conta Selecionada / Cadastro
  const [codigoEstruturado, setCodigoEstruturado] = useState<string>('')
  const [ativa, setAtiva] = useState<boolean>(true)
  const [nomeConta, setNomeConta] = useState<string>('')
  const [naturezaTipo, setNaturezaTipo] = useState<'RECEITA' | 'DESPESA' | 'ATIVO' | 'PASSIVO'>('RECEITA')
  const [contaSuperiorId, setContaSuperiorId] = useState<string>('')
  const [tipoSaldo, setTipoSaldo] = useState<'ANALITICA' | 'SINTETICA'>('ANALITICA')
  const [nivelHierarquico, setNivelHierarquico] = useState<number>(1)
  const [centroCustoPadraoId, setCentroCustoPadraoId] = useState<string>('')
  const [regrasObservacoes, setRegrasObservacoes] = useState<string>('')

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

        if (permView !== true) throw new Error('Perfil sem permissão para acessar Plano de Contas.')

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
    const loadCentros = async () => {
      const { data } = await supabase
        .from('erp_centros_custo')
        .select('id, codigo, descricao')
        .eq('empresa_id', empresaId)
        .eq('ativo', true)
        .order('codigo')

      if (!alive) return
      setCentrosCusto(
        (data ?? []).map((c) => ({
          id: c.id,
          label: c.codigo ? `${c.codigo} - ${c.descricao}` : c.descricao,
        }))
      )
    }
    void loadCentros()
    return () => { alive = false }
  }, [empresaId])

  const carregarContas = async () => {
    if (!empresaId) return
    setLoading(true)
    setError('')
    try {
      let query = supabase
        .from('erp_plano_contas')
        .select('*')
        .eq('empresa_id', empresaId)
        .order('codigo_estruturado', { ascending: true })

      if (filtroStatus === 'ATIVAS') query = query.eq('ativa', true)
      if (filtroStatus === 'INATIVAS') query = query.eq('ativa', false)
      if (filtroGrupoSuperior) query = query.eq('conta_superior_id', filtroGrupoSuperior)
      if (filtroBusca.trim()) {
        const termo = filtroBusca.trim()
        query = query.or(`codigo_estruturado.ilike.%${termo}%,nome_conta.ilike.%${termo}%`)
      }

      const { data, error: queryErr } = await query
      if (queryErr) throw queryErr

      setContas((data as PlanoContaRow[]) ?? [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar Plano de Contas.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void carregarContas()
  }, [empresaId, filtroStatus, filtroGrupoSuperior])

  const selecionarConta = (conta: PlanoContaRow) => {
    setSelectedConta(conta)
    setCodigoEstruturado(conta.codigo_estruturado)
    setAtiva(Boolean(conta.ativa))
    setNomeConta(conta.nome_conta)
    setNaturezaTipo(conta.natureza_tipo)
    setContaSuperiorId(conta.conta_superior_id ?? '')
    setTipoSaldo(conta.tipo_saldo)
    setNivelHierarquico(Number(conta.nivel_hierarquico) || 1)
    setCentroCustoPadraoId(conta.centro_custo_padrao_id ?? '')
    setRegrasObservacoes(conta.regras_observacoes ?? '')
  }

  const novaConta = () => {
    setSelectedConta(null)
    setCodigoEstruturado('')
    setAtiva(true)
    setNomeConta('')
    setNaturezaTipo('RECEITA')
    setContaSuperiorId('')
    setTipoSaldo('ANALITICA')
    setNivelHierarquico(1)
    setCentroCustoPadraoId('')
    setRegrasObservacoes('')
  }

  const salvarConta = async () => {
    if (!empresaId || !canEdit) return
    if (!codigoEstruturado.trim() || !nomeConta.trim()) {
      setError('Preencha o Código Estruturado e o Nome da Conta.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const payload = {
        empresa_id: empresaId,
        codigo_estruturado: codigoEstruturado.trim(),
        nome_conta: nomeConta.trim(),
        natureza_tipo: naturezaTipo,
        tipo_saldo: tipoSaldo,
        nivel_hierarquico: nivelHierarquico,
        conta_superior_id: contaSuperiorId || null,
        centro_custo_padrao_id: centroCustoPadraoId || null,
        regras_observacoes: regrasObservacoes.trim() || null,
        ativa,
      }

      if (selectedConta?.id) {
        const { error: updErr } = await supabase
          .from('erp_plano_contas')
          .update(payload)
          .eq('id', selectedConta.id)
          .eq('empresa_id', empresaId)
        if (updErr) throw updErr
      } else {
        const { error: insErr } = await supabase
          .from('erp_plano_contas')
          .insert(payload)
        if (insErr) throw insErr
      }

      await carregarContas()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar conta contábil/gerencial.')
    } finally {
      setSaving(false)
    }
  }

  const exportarCsv = () => {
    if (contas.length === 0) return
    const header = ['Codigo_Estruturado', 'Nome_Conta', 'Natureza', 'Tipo_Saldo', 'Nivel', 'Ativa']
    const rows = contas.map((c) => [
      c.codigo_estruturado,
      `"${(c.nome_conta ?? '').replace(/"/g, '""')}"`,
      c.natureza_tipo,
      c.tipo_saldo,
      c.nivel_hierarquico,
      c.ativa ? 'SIM' : 'NAO',
    ])
    const csv = [header.join(';'), ...rows.map((r) => r.join(';'))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'plano-de-contas.csv'
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  const contasSinteticas = contas.filter((c) => c.tipo_saldo === 'SINTETICA')

  return (
    <div className="pcp-modern-page pcp-hosted-by-synqra" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {error && <div role="alert" style={{ padding: 12, border: '1px solid #F1B8B8', borderRadius: 6, background: '#FFF1F1', color: '#A52727', fontSize: 12 }}>{error}</div>}

      <section className="pcp-modern-panel" style={{ padding: 16, display: 'flex', flexWrap: 'wrap', alignItems: 'end', gap: 12 }}>
        <label style={{ display: 'grid', gap: 4 }}>Código / Nome Conta
          <input type="text" placeholder="Código / Nome Conta" value={filtroBusca} onChange={(e) => setFiltroBusca(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && void carregarContas()} style={{ minWidth: 220 }} />
        </label>
        <label style={{ display: 'grid', gap: 4 }}>Grupo Superior
          <select value={filtroGrupoSuperior} onChange={(e) => setFiltroGrupoSuperior(e.target.value)} style={{ minWidth: 220 }}>
            <option value="">Todos os Grupos</option>
            {contasSinteticas.map((g) => <option key={g.id} value={g.id}>{g.codigo_estruturado} - {g.nome_conta}</option>)}
          </select>
        </label>
        <label style={{ display: 'grid', gap: 4 }}>Status
          <select value={filtroStatus} onChange={(e) => setFiltroStatus(e.target.value)} style={{ minWidth: 140 }}>
            <option value="TODOS">Todos</option>
            <option value="ATIVAS">Ativas</option>
            <option value="INATIVAS">Inativas</option>
          </select>
        </label>
        <button type="button" className="erp-btn-secondary" onClick={() => void carregarContas()} disabled={loading}>Atualizar</button>
        <button type="button" className="erp-btn-secondary" onClick={exportarCsv} disabled={contas.length === 0}>Exportar CSV</button>
        <button type="button" className="erp-btn-primary" onClick={novaConta} disabled={!canEdit}>+ Nova Conta</button>
      </section>

      <section style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.1fr) minmax(320px, 0.9fr)', gap: 16, alignItems: 'start' }}>
        <div className="pcp-modern-panel" style={{ minWidth: 0, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Árvore Hierárquica do Plano de Contas</h2>
          <div style={{ overflowX: 'auto', border: '1px solid #d3e3ea', borderRadius: 6 }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 620 }}>
              <thead><tr>{['Código','Nome da Conta','Natureza','Tipo','Nível','Status','Ações'].map((label) => <th key={label} style={{ padding: 8, textAlign: 'left', background: '#f4fbfd', color: '#123b50', fontSize: 11 }}>{label}</th>)}</tr></thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={7} style={{ padding: 16, textAlign: 'center' }}>Carregando Plano de Contas...</td></tr>
                ) : contas.length === 0 ? (
                  <tr><td colSpan={7} style={{ padding: 16, textAlign: 'center' }}>Nenhuma conta encontrada.</td></tr>
                ) : contas.map((c) => (
                  <tr key={c.id} style={{ borderTop: '1px solid #e5eef2', background: selectedConta?.id === c.id ? '#eaf4f8' : '#fff' }}>
                    <td style={{ padding: 8, fontWeight: 700 }}>{c.codigo_estruturado}</td>
                    <td style={{ padding: 8, paddingLeft: 8 + Math.max(0, c.nivel_hierarquico - 1) * 14 }}>{c.nome_conta}</td>
                    <td style={{ padding: 8 }}>{c.natureza_tipo}</td>
                    <td style={{ padding: 8 }}>{c.tipo_saldo}</td>
                    <td style={{ padding: 8 }}>{c.nivel_hierarquico}</td>
                    <td style={{ padding: 8 }}>{c.ativa ? 'ATIVA' : 'INATIVA'}</td>
                    <td style={{ padding: 8 }}><button type="button" className="erp-btn-secondary" onClick={() => selecionarConta(c)}>Selecionar</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="pcp-modern-panel" style={{ minWidth: 0, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>{selectedConta ? 'Editar Conta Contábil / Gerencial' : 'Nova Conta Contábil / Gerencial'}</h2>
          <label style={{ display: 'grid', gap: 4 }}>Código Estruturado *
            <input id="pc-codigo" type="text" value={codigoEstruturado} onChange={(e) => setCodigoEstruturado(e.target.value)} disabled={!canEdit} />
          </label>
          <label style={{ display: 'grid', gap: 4 }}>Nome da Conta *
            <input id="pc-nome" type="text" value={nomeConta} onChange={(e) => setNomeConta(e.target.value)} disabled={!canEdit} />
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12 }}>
            <label style={{ display: 'grid', gap: 4 }}>Natureza
              <select id="pc-natureza" value={naturezaTipo} onChange={(e) => setNaturezaTipo(e.target.value as 'RECEITA' | 'DESPESA' | 'ATIVO' | 'PASSIVO')} disabled={!canEdit}>
                <option value="RECEITA">Receita</option><option value="DESPESA">Despesa</option><option value="ATIVO">Ativo</option><option value="PASSIVO">Passivo</option>
              </select>
            </label>
            <label style={{ display: 'grid', gap: 4 }}>Tipo de Saldo
              <select id="pc-tipo-saldo" value={tipoSaldo} onChange={(e) => setTipoSaldo(e.target.value as 'ANALITICA' | 'SINTETICA')} disabled={!canEdit}>
                <option value="SINTETICA">Sintética</option><option value="ANALITICA">Analítica</option>
              </select>
            </label>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12 }}>
            <label style={{ display: 'grid', gap: 4 }}>Nível Hierárquico
              <select id="pc-nivel" value={nivelHierarquico} onChange={(e) => setNivelHierarquico(Number(e.target.value))} disabled={!canEdit}>
                <option value={1}>Nível 1 (Grupo)</option><option value={2}>Nível 2 (Subgrupo)</option><option value={3}>Nível 3 (Conta Sintética)</option><option value={4}>Nível 4 (Conta Analítica)</option>
              </select>
            </label>
            <label style={{ display: 'grid', gap: 4 }}>Conta Superior
              <select id="pc-superior" value={contaSuperiorId} onChange={(e) => setContaSuperiorId(e.target.value)} disabled={!canEdit}>
                <option value="">Nenhuma</option>
                {contas.filter((c) => c.tipo_saldo === 'SINTETICA' && c.id !== selectedConta?.id).map((c) => <option key={c.id} value={c.id}>{c.codigo_estruturado} - {c.nome_conta}</option>)}
              </select>
            </label>
          </div>
          <label style={{ display: 'grid', gap: 4 }}>Centro de Custo Vinculado (Padrão)
            <select id="pc-centro-custo" value={centroCustoPadraoId} onChange={(e) => setCentroCustoPadraoId(e.target.value)} disabled={!canEdit}>
              <option value="">Nenhum</option>
              {centrosCusto.map((cc) => <option key={cc.id} value={cc.id}>{cc.label}</option>)}
            </select>
          </label>
          <label style={{ display: 'grid', gap: 4 }}>Regras / Observações
            <textarea id="pc-regras" rows={3} value={regrasObservacoes} onChange={(e) => setRegrasObservacoes(e.target.value)} disabled={!canEdit} />
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input type="checkbox" checked={ativa} onChange={(e) => setAtiva(e.target.checked)} disabled={!canEdit} />
            Conta ativa
          </label>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="erp-btn-secondary" onClick={novaConta} disabled={saving}>Limpar</button>
            <button type="button" className="erp-btn-primary" onClick={() => void salvarConta()} disabled={!canEdit || saving}>{saving ? 'Salvando...' : 'Salvar Conta'}</button>
          </div>
        </div>
      </section>
    </div>
  )
}
