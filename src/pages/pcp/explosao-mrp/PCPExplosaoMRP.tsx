import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabaseClient'

type NecessidadeMrpRow = {
  id: string
  material_codigo: string
  material_descricao: string
  estoque_atual: number
  necessidade_bruta: number
  saldo_projetado: number
  acao_sugerida: 'COMPRAR' | 'PRODUZIR' | 'OK'
  material_aco: string | null
  peso_kg: number | null
  lote_economico: number
  observacoes_pcp: string | null
  aprovado: boolean
}

type SelectOption = {
  id: string
  label: string
}

export default function PCPExplosaoMRP() {
  const [empresaId, setEmpresaId] = useState<string | null>(null)
  const [canEdit, setCanEdit] = useState<boolean>(false)
  const [loading, setLoading] = useState<boolean>(true)
  const [saving, setSaving] = useState<boolean>(false)
  const [error, setError] = useState<string>('')

  // Filtros superiores
  const [horizontePlanejamento, setHorizontePlanejamento] = useState<string>('')
  const [ordemPedidoBaseId, setOrdemPedidoBaseId] = useState<string>('')
  const [armazemConsiderado, setArmazemConsiderado] = useState<string>('')

  // Catálogos e dados reais
  const [ordensBase, setOrdensBase] = useState<SelectOption[]>([])
  const [armazens, setArmazens] = useState<SelectOption[]>([])
  const [itensMrp, setItensMrp] = useState<NecessidadeMrpRow[]>([])
  const [selectedItem, setSelectedItem] = useState<NecessidadeMrpRow | null>(null)

  // Formulário Detalhes do Item & Lote Econômico
  const [formCodigoProduto, setFormCodigoProduto] = useState<string>('')
  const [formMaterialAco, setFormMaterialAco] = useState<string>('')
  const [formPesoTotalKg, setFormPesoTotalKg] = useState<string>('')
  const [formObservacoesPcp, setFormObservacoesPcp] = useState<string>('')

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

        if (permView !== true) throw new Error('Perfil sem permissão para acessar Explosão de MRP.')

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
      const [{ data: opData }, { data: almoxData }] = await Promise.all([
        supabase
          .from('erp_ordens_producao')
          .select('id, numero_op')
          .eq('empresa_id', empresaId)
          .in('status', ['PLANEJADA', 'LIBERADA'])
          .order('created_at', { ascending: false }),
        supabase
          .from('erp_almoxarifados')
          .select('id, codigo, nome')
          .eq('empresa_id', empresaId)
          .eq('ativo', true)
          .order('nome'),
      ])

      if (!alive) return
      setOrdensBase((opData ?? []).map((o) => ({ id: o.id, label: o.numero_op })))
      setArmazens(
        (almoxData ?? []).map((a) => ({
          id: a.id,
          label: a.codigo ? `${a.codigo} - ${a.nome}` : a.nome,
        }))
      )
    }
    void loadCatalogos()
    return () => { alive = false }
  }, [empresaId])

  const carregarNecessidades = async () => {
    if (!empresaId) return
    setLoading(true)
    setError('')
    try {
      let query = supabase
        .from('erp_pcp_mrp_necessidades')
        .select('*')
        .eq('empresa_id', empresaId)
        .order('material_codigo', { ascending: true })

      if (ordemPedidoBaseId) query = query.eq('ordem_producao_id', ordemPedidoBaseId)
      if (armazemConsiderado) query = query.eq('almoxarifado_id', armazemConsiderado)

      const { data, error: queryErr } = await query
      if (queryErr) throw queryErr

      setItensMrp((data as NecessidadeMrpRow[]) ?? [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar necessidades do MRP.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void carregarNecessidades()
  }, [empresaId, ordemPedidoBaseId, armazemConsiderado])

  const selecionarItem = (item: NecessidadeMrpRow) => {
    setSelectedItem(item)
    setFormCodigoProduto(item.material_codigo ?? '')
    setFormMaterialAco(item.material_aco ?? '')
    setFormPesoTotalKg(item.peso_kg != null ? String(item.peso_kg) : '')
    setFormObservacoesPcp(item.observacoes_pcp ?? '')
  }

  const calcularMrp = async () => {
    if (!empresaId || !canEdit) return
    setSaving(true)
    setError('')
    try {
      const { error: rpcErr } = await supabase.rpc('erp_pcp_calcular_explosao_mrp', {
        p_horizonte_data: horizontePlanejamento || null,
        p_ordem_producao_id: ordemPedidoBaseId || null,
        p_almoxarifado_id: armazemConsiderado || null,
      })
      if (rpcErr) throw rpcErr
      await carregarNecessidades()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao executar cálculo de explosão MRP.')
    } finally {
      setSaving(false)
    }
  }

  const gerarRequisicoesCompra = async () => {
    if (!empresaId || !canEdit || itensMrp.length === 0) return
    setSaving(true)
    setError('')
    try {
      const { error: rpcErr } = await supabase.rpc('erp_pcp_gerar_requisicoes_mrp', {
        p_ordem_producao_id: ordemPedidoBaseId || null,
      })
      if (rpcErr) throw rpcErr
      await carregarNecessidades()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao gerar requisições de compra.')
    } finally {
      setSaving(false)
    }
  }

  const ajustarLoteItem = async () => {
    if (!empresaId || !canEdit || !selectedItem) return
    setSaving(true)
    setError('')
    try {
      const { error: updErr } = await supabase
        .from('erp_pcp_mrp_necessidades')
        .update({
          material_aco: formMaterialAco.trim() || null,
          peso_kg: formPesoTotalKg !== '' ? Number(formPesoTotalKg) : null,
          observacoes_pcp: formObservacoesPcp.trim() || null,
        })
        .eq('id', selectedItem.id)
        .eq('empresa_id', empresaId)

      if (updErr) throw updErr
      await carregarNecessidades()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar parâmetros do lote econômico.')
    } finally {
      setSaving(false)
    }
  }

  const aprovarSugestaoItem = async () => {
    if (!empresaId || !canEdit || !selectedItem) return
    setSaving(true)
    setError('')
    try {
      const { error: updErr } = await supabase
        .from('erp_pcp_mrp_necessidades')
        .update({
          aprovado: true,
          observacoes_pcp: formObservacoesPcp.trim() || null,
        })
        .eq('id', selectedItem.id)
        .eq('empresa_id', empresaId)

      if (updErr) throw updErr
      await carregarNecessidades()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao aprovar sugestão MRP.')
    } finally {
      setSaving(false)
    }
  }

  // Cálculo dos 4 KPIs reais
  const itensAnalisados = itensMrp.length
  const comFaltaRuptura = itensMrp.filter((i) => Number(i.saldo_projetado) < 0).length
  const sugestoesCompra = itensMrp.filter((i) => i.acao_sugerida === 'COMPRAR').length
  const ordensSugeridasPct = itensAnalisados > 0 ? (sugestoesCompra / itensAnalisados) * 100 : 0

  return (
    <div className="pcp-modern-page pcp-hosted-by-synqra" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {error && <div role="alert" style={{ padding: 12, border: '1px solid #F1B8B8', borderRadius: 6, background: '#FFF1F1', color: '#A52727', fontSize: 12 }}>{error}</div>}

      <section className="pcp-modern-panel" style={{ padding: 16, display: 'flex', flexWrap: 'wrap', alignItems: 'end', gap: 12 }}>
        <label style={{ display: 'grid', gap: 4 }}>
          Horizonte de Planejamento
          <input id="mrp-horizonte" type="date" value={horizontePlanejamento} onChange={(e) => setHorizontePlanejamento(e.target.value)} style={{ minWidth: 180 }} />
        </label>
        <label style={{ display: 'grid', gap: 4 }}>
          Ordem / Pedido Base
          <select id="mrp-ordem-base" value={ordemPedidoBaseId} onChange={(e) => setOrdemPedidoBaseId(e.target.value)} style={{ minWidth: 200 }}>
            <option value="">Todas as OPs Planejadas</option>
            {ordensBase.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
          </select>
        </label>
        <label style={{ display: 'grid', gap: 4 }}>
          Armazém Considerado
          <select id="mrp-armazem" value={armazemConsiderado} onChange={(e) => setArmazemConsiderado(e.target.value)} style={{ minWidth: 180 }}>
            <option value="">Todos os Armazéns</option>
            {armazens.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
          </select>
        </label>
        <button type="button" className="erp-btn-secondary" onClick={() => void carregarNecessidades()} disabled={loading}>Atualizar necessidades</button>
        <button type="button" className="erp-btn-secondary" onClick={() => void calcularMrp()} disabled={!canEdit || saving}>Calcular MRP</button>
        <button type="button" className="erp-btn-primary" onClick={() => void gerarRequisicoesCompra()} disabled={!canEdit || saving || sugestoesCompra === 0}>Gerar Requisições de Compra</button>
      </section>

      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
        <article className="pcp-dash-card" style={{ minHeight: 92, padding: 14, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
          <span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Itens Analisados</span>
          <strong style={{ fontSize: 24, color: '#123b50', marginTop: 4 }}>{itensAnalisados}</strong>
        </article>
        <article className="pcp-dash-card" style={{ minHeight: 92, padding: 14, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
          <span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Com Falta / Ruptura</span>
          <strong style={{ fontSize: 24, color: '#123b50', marginTop: 4 }}>{comFaltaRuptura}</strong>
        </article>
        <article className="pcp-dash-card" style={{ minHeight: 92, padding: 14, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
          <span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Sugestões de Compra</span>
          <strong style={{ fontSize: 24, color: '#123b50', marginTop: 4 }}>{sugestoesCompra}</strong>
        </article>
        <article className="pcp-dash-card" style={{ minHeight: 92, padding: 14, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
          <span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Ordens Sugeridas</span>
          <strong style={{ fontSize: 24, color: '#123b50', marginTop: 4 }}>{ordensSugeridasPct.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%</strong>
        </article>
      </section>

      <section style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.2fr) minmax(300px, 0.8fr)', gap: 16, alignItems: 'start' }}>
        <div className="pcp-modern-panel" style={{ minWidth: 0, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Lista de Necessidades Líquidas (MRP)</h2>
          <div style={{ flex: 1, overflowX: 'auto', border: '1px solid #d3e3ea', borderRadius: 6 }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 620 }}>
              <thead>
                <tr>{['Código MP','Descrição Material','Estoque Atual','Necessidade','Saldo Projetado','Ação Sugerida'].map((label) => <th key={label} style={{ padding: 8, textAlign: 'left', background: '#f4fbfd', color: '#123b50', fontSize: 11 }}>{label}</th>)}</tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={6} style={{ padding: 16, textAlign: 'center' }}>Carregando necessidades líquidas...</td></tr>
                ) : itensMrp.length === 0 ? (
                  <tr><td colSpan={6} style={{ padding: 16, textAlign: 'center' }}>Nenhum item carregado para os filtros informados.</td></tr>
                ) : itensMrp.map((item) => {
                  const isSelected = selectedItem?.id === item.id
                  return (
                    <tr key={item.id} onClick={() => selecionarItem(item)} style={{ cursor: 'pointer', borderTop: '1px solid #e5eef2', background: isSelected ? '#eaf4f8' : '#fff' }}>
                      <td style={{ padding: 8 }}>{item.material_codigo}</td>
                      <td style={{ padding: 8 }}>{item.material_descricao}</td>
                      <td style={{ padding: 8 }}>{item.estoque_atual}</td>
                      <td style={{ padding: 8 }}>{item.necessidade_bruta}</td>
                      <td style={{ padding: 8, fontWeight: 700, color: Number(item.saldo_projetado) < 0 ? '#a52727' : '#123b50' }}>{item.saldo_projetado}</td>
                      <td style={{ padding: 8 }}>{item.aprovado ? 'APROVADO' : item.acao_sugerida}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="pcp-modern-panel" style={{ minWidth: 0, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Detalhes do Item & Lote Econômico</h2>
          <label style={{ display: 'grid', gap: 4 }}>
            Código Produto / Insumo
            <input id="mrp-det-codigo" type="text" value={formCodigoProduto} readOnly />
          </label>
          <label style={{ display: 'grid', gap: 4 }}>
            Material / Aço
            <input id="mrp-det-material" type="text" value={formMaterialAco} onChange={(e) => setFormMaterialAco(e.target.value)} disabled={!canEdit || !selectedItem} />
          </label>
          <label style={{ display: 'grid', gap: 4 }}>
            Peso Total (kg)
            <input id="mrp-det-peso" type="number" step="any" min="0" value={formPesoTotalKg} onChange={(e) => setFormPesoTotalKg(e.target.value)} disabled={!canEdit || !selectedItem} />
          </label>
          <label style={{ display: 'grid', gap: 4 }}>
            Observações PCP
            <textarea id="mrp-det-obs" rows={3} value={formObservacoesPcp} onChange={(e) => setFormObservacoesPcp(e.target.value)} disabled={!canEdit || !selectedItem} />
          </label>
          {!selectedItem && <p style={{ margin: 0, color: '#5d7482', fontSize: 12 }}>Selecione um material na lista para consultar ou atualizar seus parâmetros.</p>}
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="erp-btn-secondary" onClick={() => void ajustarLoteItem()} disabled={!canEdit || !selectedItem || saving}>Ajustar Lote</button>
            <button type="button" className="erp-btn-primary" onClick={() => void aprovarSugestaoItem()} disabled={!canEdit || !selectedItem || saving || selectedItem.aprovado}>
              {saving ? 'Salvando...' : 'Aprovar Sugestão'}
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}
