import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabaseClient'

type ContaDRERow = {
  id: string
  codigo_dre: string
  descricao_conta: string
  nivel: number
  tipo_linha: 'RECEITA' | 'CUSTO' | 'DESPESA' | 'TOTALIZADOR'
  valor_realizado: number
  percentual_av: number
  variacao_orcado_pct: number
}

type SelectOption = {
  id: string
  label: string
}

export default function FinanceiroDREGerencial() {
  const [empresaId, setEmpresaId] = useState<string | null>(null)
  const [canEdit, setCanEdit] = useState<boolean>(false)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string>('')

  // Filtros superiores
  const [periodoCompetencia, setPeriodoCompetencia] = useState<string>('')
  const [centroCustoId, setCentroCustoId] = useState<string>('')
  const [estruturaRateio, setEstruturaRateio] = useState<string>('NENHUMA')

  // Catálogos e linhas reais
  const [centrosCusto, setCentrosCusto] = useState<SelectOption[]>([])
  const [linhasDre, setLinhasDre] = useState<ContaDRERow[]>([])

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

        if (permView !== true) throw new Error('Perfil sem permissão para visualizar o DRE Gerencial.')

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

  const gerarDREGerencial = async () => {
    if (!empresaId || !periodoCompetencia) {
      setLinhasDre([])
      return
    }
    setLoading(true)
    setError('')
    try {
      const { data, error: rpcErr } = await supabase.rpc('erp_fin_gerar_dre_gerencial', {
        p_competencia: periodoCompetencia,
        p_centro_custo_id: centroCustoId || null,
        p_estrutura_rateio: estruturaRateio,
      })

      if (rpcErr) throw rpcErr
      setLinhasDre((data as ContaDRERow[]) ?? [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao gerar DRE Gerencial.')
    } finally {
      setLoading(false)
    }
  }

  const exportarCsv = () => {
    if (linhasDre.length === 0) return
    const header = ['Codigo_DRE', 'Descricao_Conta', 'Valor_Realizado', 'Percentual_AV', 'Variacao_Pct']
    const rows = linhasDre.map((l) => [
      l.codigo_dre,
      `"${(l.descricao_conta ?? '').replace(/"/g, '""')}"`,
      Number(l.valor_realizado || 0).toFixed(2),
      Number(l.percentual_av || 0).toFixed(2),
      Number(l.variacao_orcado_pct || 0).toFixed(2),
    ])
    const csv = [header.join(';'), ...rows.map((r) => r.join(';'))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `dre-gerencial-${periodoCompetencia || 'periodo'}.csv`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  const formatBRL = (val: number) =>
    (Number(val) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

  const receitaLiquida = linhasDre.find((l) => l.codigo_dre === '3.01')?.valor_realizado ?? 0
  const resultadoOperacional = linhasDre.find((l) => l.codigo_dre === '5.01')?.valor_realizado ?? 0
  const resultadoLiquidoGeral = linhasDre.find((l) => l.codigo_dre === '7.01')?.valor_realizado ?? 0

  const margemOperacionalPct = receitaLiquida !== 0 ? (resultadoOperacional / Math.abs(receitaLiquida)) * 100 : 0
  const margemLiquidaPct = receitaLiquida !== 0 ? (resultadoLiquidoGeral / Math.abs(receitaLiquida)) * 100 : 0

  return (
    <div className="pcp-modern-page pcp-hosted-by-synqra" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {error && (
        <div role="alert" style={{ padding: 12, border: '1px solid #F1B8B8', borderRadius: 6, background: '#FFF1F1', color: '#A52727', fontSize: 12 }}>
          {error}
        </div>
      )}

      {/* Barra Superior de Filtros */}
      <section className="pcp-modern-panel" style={{ padding: '12px 16px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label htmlFor="dre-competencia">Período / Competência</label>
            <input
              id="dre-competencia"
              type="month"
              value={periodoCompetencia}
              onChange={(e) => setPeriodoCompetencia(e.target.value)}
              style={{ width: 180 }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label htmlFor="dre-centro-custo">Centro de Custo</label>
            <select id="dre-centro-custo" value={centroCustoId} onChange={(e) => setCentroCustoId(e.target.value)} style={{ width: 220 }}>
              <option value="">Todos</option>
              {centrosCusto.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label htmlFor="dre-rateio">Estrutura de Rateio (Nenhuma)</label>
            <select id="dre-rateio" value={estruturaRateio} onChange={(e) => setEstruturaRateio(e.target.value)} style={{ width: 200 }}>
              <option value="NENHUMA">Nenhuma</option>
              <option value="DIRETO">Rateio Direto</option>
              <option value="ABSORCAO">Rateio por Absorção</option>
            </select>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 12 }}>
          <button
            type="button"
            className="erp-btn-primary"
            onClick={() => void gerarDREGerencial()}
            disabled={loading || !periodoCompetencia}
            style={{ width: 190 }}
          >
            Gerar DRE Gerencial
          </button>
          <button
            type="button"
            className="erp-btn-secondary"
            onClick={exportarCsv}
            disabled={linhasDre.length === 0}
            style={{ width: 160 }}
          >
            Exportar PDF/Excel
          </button>
        </div>
      </section>

      {/* Tabela Detalhamento Gerencial do Resultado */}
      <section className="pcp-modern-panel" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Detalhamento Gerencial do Resultado</h2>
        <div style={{ overflowX: 'auto', border: '1px solid #d3e3ea', borderRadius: 6 }}>
          <table className="pcp-mini-table" style={{ width: '100%' }}>
            <thead>
              <tr>
                <th style={{ width: 90 }}>Código DRE</th>
                <th>Descrição da Conta DRE (Estrutura Multinível)</th>
                <th style={{ width: 140, textAlign: 'right' }}>Custo/Receita R$</th>
                <th style={{ width: 90, textAlign: 'right' }}>%</th>
                <th style={{ width: 110, textAlign: 'right' }}>Variação/Real</th>
              </tr>
            </thead>
            <tbody>
              {linhasDre.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: 56, color: '#5d7482', fontWeight: 600 }}>
                    {loading ? 'Processando estrutura DRE...' : 'Selecione um período para carregar os dados do DRE'}
                  </td>
                </tr>
              ) : (
                linhasDre.map((linha) => {
                  const isTotal = linha.tipo_linha === 'TOTALIZADOR'
                  return (
    <div className="pcp-modern-page pcp-hosted-by-synqra" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {error && <div role="alert" style={{ padding: 12, border: '1px solid #F1B8B8', borderRadius: 6, background: '#FFF1F1', color: '#A52727', fontSize: 12 }}>{error}</div>}

      <section className="pcp-modern-panel" style={{ padding: 16, display: 'flex', flexWrap: 'wrap', alignItems: 'end', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          <label style={{ display: 'grid', gap: 4 }}>Período / Competência
            <input id="dre-competencia" type="month" value={periodoCompetencia} onChange={(e) => setPeriodoCompetencia(e.target.value)} style={{ minWidth: 170 }} />
          </label>
          <label style={{ display: 'grid', gap: 4 }}>Centro de Custo
            <select id="dre-centro-custo" value={centroCustoId} onChange={(e) => setCentroCustoId(e.target.value)} style={{ minWidth: 200 }}>
              <option value="">Todos</option>
              {centrosCusto.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </label>
          <label style={{ display: 'grid', gap: 4 }}>Estrutura de Rateio
            <select id="dre-rateio" value={estruturaRateio} onChange={(e) => setEstruturaRateio(e.target.value)} style={{ minWidth: 180 }}>
              <option value="NENHUMA">Nenhuma</option>
              <option value="DIRETO">Rateio Direto</option>
              <option value="ABSORCAO">Rateio por Absorção</option>
            </select>
          </label>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 11, color: '#5d7482' }}>{canEdit ? 'Perfil com edição' : 'Perfil somente consulta'}</span>
          <button type="button" className="erp-btn-primary" onClick={() => void gerarDREGerencial()} disabled={loading || !periodoCompetencia} style={{ minWidth: 170 }}>
            {loading ? 'Processando...' : 'Gerar DRE Gerencial'}
          </button>
          <button type="button" className="erp-btn-secondary" onClick={exportarCsv} disabled={linhasDre.length === 0}>Exportar CSV</button>
        </div>
      </section>

      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
        <article className="pcp-dash-card" style={{ minHeight: 92, padding: 14, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Receita Líquida</span>
          <strong style={{ fontSize: 20, color: '#123b50' }}>{formatBRL(receitaLiquida)}</strong>
        </article>
        <article className="pcp-dash-card" style={{ minHeight: 92, padding: 14, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Resultado Operacional</span>
          <strong style={{ fontSize: 20, color: '#123b50' }}>{formatBRL(resultadoOperacional)}</strong>
        </article>
        <article className="pcp-dash-card" style={{ minHeight: 92, padding: 14, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Resultado Líquido</span>
          <strong style={{ fontSize: 20, color: '#123b50' }}>{formatBRL(resultadoLiquidoGeral)}</strong>
        </article>
        <article className="pcp-dash-card" style={{ minHeight: 92, padding: 14, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Margem Operacional / Líquida</span>
          <strong style={{ fontSize: 18, color: '#123b50' }}>{margemOperacionalPct.toFixed(1)}% / {margemLiquidaPct.toFixed(1)}%</strong>
        </article>
      </section>

      <section style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.2fr) minmax(300px, 0.8fr)', gap: 16, alignItems: 'start' }}>
        <div className="pcp-modern-panel" style={{ minWidth: 0, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Detalhamento Gerencial do Resultado</h2>
          <div style={{ overflowX: 'auto', border: '1px solid #d3e3ea', borderRadius: 6 }}>
            <table className="pcp-mini-table" style={{ width: '100%' }}>
              <thead><tr>
                <th style={{ width: 90 }}>Código DRE</th>
                <th>Descrição da Conta DRE (Estrutura Multinível)</th>
                <th style={{ width: 140, textAlign: 'right' }}>Custo / Receita R$</th>
                <th style={{ width: 90, textAlign: 'right' }}>% AV</th>
                <th style={{ width: 110, textAlign: 'right' }}>Variação %</th>
              </tr></thead>
              <tbody>
                {linhasDre.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: 48, color: '#5d7482', fontWeight: 600 }}>
                      {loading ? 'Processando estrutura DRE...' : 'Selecione um período para carregar os dados do DRE.'}
                    </td>
                  </tr>
                ) : linhasDre.map((linha) => (
                  <tr key={linha.id} style={{ backgroundColor: linha.tipo_linha === 'TOTALIZADOR' ? '#eaf4f8' : undefined, fontWeight: linha.tipo_linha === 'TOTALIZADOR' ? 700 : 400 }}>
                    <td style={{ padding: 8 }}>{linha.codigo_dre}</td>
                    <td style={{ padding: 8, paddingLeft: 10 + Math.max(0, linha.nivel - 1) * 16 }}>{linha.descricao_conta}</td>
                    <td style={{ padding: 8, textAlign: 'right' }}>{formatBRL(linha.valor_realizado)}</td>
                    <td style={{ padding: 8, textAlign: 'right' }}>{Number(linha.percentual_av || 0).toFixed(1)}%</td>
                    <td style={{ padding: 8, textAlign: 'right' }}>{Number(linha.variacao_orcado_pct || 0).toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="pcp-modern-panel" style={{ minWidth: 0, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Resumo e Análise de Rentabilidade</h2>
          <div style={{ flex: 1, minHeight: 110, border: '1px solid #d3e3ea', borderRadius: 8, padding: 12, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: '#123b50' }}>Comparativo Mensal de Resultado (Margem %)</span>
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#5d7482', fontSize: 12, textAlign: 'center' }}>
              {linhasDre.length === 0 ? 'Aguardando dados para exibir o comparativo.' : 'Competência ' + periodoCompetencia + ' carregada (' + linhasDre.length + ' contas).'}
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div style={{ padding: '8px 12px', border: '1px solid #d3e3ea', borderRadius: 6, background: '#f4fbfd', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: '#5d7482' }}>Margem Operacional %</span>
              <strong style={{ fontSize: 14, color: '#123b50' }}>{margemOperacionalPct.toFixed(1)}%</strong>
            </div>
            <div style={{ padding: '8px 12px', border: '1px solid #d3e3ea', borderRadius: 6, background: '#f4fbfd', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: '#5d7482' }}>Margem Líquida %</span>
              <strong style={{ fontSize: 14, color: '#123b50' }}>{margemLiquidaPct.toFixed(1)}%</strong>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
