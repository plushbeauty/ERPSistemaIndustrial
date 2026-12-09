import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabaseClient'

type BomItemRow = {
  id: string
  material_codigo: string
  material_descricao: string
  quantidade_unidade: number
  unidade_medida: string
  custo_unitario: number
  subtotal: number
}

type ProdutoCustoResumo = {
  id: string
  codigo: string
  descricao: string
  custo_fabricacao_cadastrado: number
  tempo_ciclo_padrao_seg: number
  margem_desejada_pct: number
  preco_venda_sugerido: number
}

type SelectOption = {
  id: string
  label: string
  custo_hora: number
}

export default function FinanceiroCustoPadrao() {
  const [empresaId, setEmpresaId] = useState<string | null>(null)
  const [canEdit, setCanEdit] = useState<boolean>(false)
  const [loading, setLoading] = useState<boolean>(true)
  const [saving, setSaving] = useState<boolean>(false)
  const [error, setError] = useState<string>('')

  // Filtros / Parâmetros superiores
  const [codigoProduto, setCodigoProduto] = useState<string>('')
  const [maquinaCentroId, setMaquinaCentroId] = useState<string>('')
  const [quantidadeLote, setQuantidadeLote] = useState<string>('1')
  const [tempoCicloSeg, setTempoCicloSeg] = useState<string>('0')
  const [margemDesejadaPct, setMargemDesejadaPct] = useState<string>('50')

  // Dados reais carregados
  const [centrosMaquinas, setCentrosMaquinas] = useState<SelectOption[]>([])
  const [produtoAtual, setProdutoAtual] = useState<ProdutoCustoResumo | null>(null)
  const [itensBom, setItensBom] = useState<BomItemRow[]>([])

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

        if (permView !== true) throw new Error('Perfil sem permissão para acessar Custo Padrão.')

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
        .select('id, codigo, descricao, custo_hora_operacao')
        .eq('empresa_id', empresaId)
        .eq('ativo', true)
        .order('codigo')

      if (!alive) return
      setCentrosMaquinas(
        (data ?? []).map((c) => ({
          id: c.id,
          label: c.codigo ? `${c.codigo} - ${c.descricao}` : c.descricao,
          custo_hora: Number(c.custo_hora_operacao) || 0,
        }))
      )
    }
    void loadCentros()
    return () => { alive = false }
  }, [empresaId])

  const carregarEstruturaProduto = async () => {
    if (!empresaId || !codigoProduto.trim()) {
      setProdutoAtual(null)
      setItensBom([])
      return
    }
    setLoading(true)
    setError('')
    try {
      const { data: prodData, error: prodErr } = await supabase
        .from('erp_produtos')
        .select('id, codigo, descricao, custo_fabricacao_cadastrado, tempo_ciclo_padrao_seg, margem_desejada_pct, preco_venda_sugerido')
        .eq('empresa_id', empresaId)
        .eq('codigo', codigoProduto.trim())
        .maybeSingle()

      if (prodErr) throw prodErr
      if (!prodData) {
        setProdutoAtual(null)
        setItensBom([])
        setError('Produto não encontrado para o código informado.')
        return
      }

      const resumo: ProdutoCustoResumo = {
        id: prodData.id,
        codigo: prodData.codigo,
        descricao: prodData.descricao,
        custo_fabricacao_cadastrado: Number(prodData.custo_fabricacao_cadastrado) || 0,
        tempo_ciclo_padrao_seg: Number(prodData.tempo_ciclo_padrao_seg) || 0,
        margem_desejada_pct: prodData.margem_desejada_pct != null ? Number(prodData.margem_desejada_pct) : 50,
        preco_venda_sugerido: Number(prodData.preco_venda_sugerido) || 0,
      }

      setProdutoAtual(resumo)
      if (resumo.tempo_ciclo_padrao_seg > 0) setTempoCicloSeg(String(resumo.tempo_ciclo_padrao_seg))
      setMargemDesejadaPct(String(resumo.margem_desejada_pct))

      const { data: bomData, error: bomErr } = await supabase
        .from('erp_produto_custo_bom')
        .select('id, material_codigo, material_descricao, quantidade_unidade, unidade_medida, custo_unitario')
        .eq('empresa_id', empresaId)
        .eq('produto_id', prodData.id)
        .order('material_codigo')

      if (bomErr) throw bomErr

      const lote = Math.max(Number(quantidadeLote) || 1, 0)
      setItensBom(
        (bomData ?? []).map((item) => {
          const qtdUnit = Number(item.quantidade_unidade) || 0
          const custoUnit = Number(item.custo_unitario) || 0
          return {
            id: item.id,
            material_codigo: item.material_codigo,
            material_descricao: item.material_descricao,
            quantidade_unidade: qtdUnit,
            unidade_medida: item.unidade_medida ?? 'UN',
            custo_unitario: custoUnit,
            subtotal: qtdUnit * lote * custoUnit,
          }
        })
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar estrutura MRP e custos.')
    } finally {
      setLoading(false)
    }
  }

  const recalcularCustos = () => {
    const lote = Math.max(Number(quantidadeLote) || 1, 0)
    setItensBom((prev) =>
      prev.map((item) => ({
        ...item,
        subtotal: item.quantidade_unidade * lote * item.custo_unitario,
      }))
    )
  }

  const salvarPreco = async (aplicarNaTabelaPreco: boolean) => {
    if (!empresaId || !canEdit || !produtoAtual) return
    setSaving(true)
    setError('')
    try {
      const updatePayload: Record<string, unknown> = {
        tempo_ciclo_padrao_seg: Number(tempoCicloSeg) || 0,
        margem_desejada_pct: Number(margemDesejadaPct) || 0,
        preco_venda_sugerido: precoSugerido,
      }

      if (aplicarNaTabelaPreco) {
        updatePayload.preco_venda = precoSugerido
      }

      const { error: updErr } = await supabase
        .from('erp_produtos')
        .update(updatePayload)
        .eq('id', produtoAtual.id)
        .eq('empresa_id', empresaId)

      if (updErr) throw updErr
      await carregarEstruturaProduto()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar formação de preço.')
    } finally {
      setSaving(false)
    }
  }

  const emitirPlanilhaCsv = () => {
    if (!produtoAtual) return
    const header = ['Codigo_MP', 'Descricao_Material', 'Qtd_Unit', 'Unidade', 'Custo_Unitario', 'Subtotal']
    const rows = itensBom.map((i) => [
      i.material_codigo,
      `"${(i.material_descricao ?? '').replace(/"/g, '""')}"`,
      i.quantidade_unidade,
      i.unidade_medida,
      i.custo_unitario.toFixed(4),
      i.subtotal.toFixed(2),
    ])
    const csv = [header.join(';'), ...rows.map((r) => r.join(';'))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `custo-padrao-${produtoAtual.codigo}.csv`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  // Cálculos da Engenharia do Preço de Venda
  const custoMateriaPrimaBom = itensBom.reduce((acc, i) => acc + i.subtotal, 0)
  const custoFabricacaoCadastrado = produtoAtual?.custo_fabricacao_cadastrado ?? 0

  const centroSelecionado = centrosMaquinas.find((c) => c.id === maquinaCentroId)
  const custoHora = centroSelecionado?.custo_hora ?? 0
  const loteNum = Math.max(Number(quantidadeLote) || 1, 0)
  const cicloSegNum = Math.max(Number(tempoCicloSeg) || 0, 0)
  const custoHoraMaquinaAplicado = ((cicloSegNum * loteNum) / 3600) * custoHora

  const custoFabricaTotal = custoMateriaPrimaBom + custoFabricacaoCadastrado + custoHoraMaquinaAplicado
  const margemPctNum = Math.max(Number(margemDesejadaPct) || 0, 0)
  const precoSugerido = custoFabricaTotal * (1 + margemPctNum / 100)

  const formatBRL = (val: number) =>
    (Number(val) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

  return (
    <div className="pcp-modern-page pcp-hosted-by-synqra" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {error && <div role="alert" style={{ padding: 12, border: '1px solid #F1B8B8', borderRadius: 6, background: '#FFF1F1', color: '#A52727', fontSize: 12 }}>{error}</div>}

      <section className="pcp-modern-panel" style={{ padding: 16, display: 'flex', flexWrap: 'wrap', alignItems: 'end', gap: 12 }}>
        <label style={{ display: 'grid', gap: 4 }}>Código Produto
          <input id="cp-codigo-produto" type="text" value={codigoProduto} onChange={(e) => setCodigoProduto(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && void carregarEstruturaProduto()} onBlur={() => void carregarEstruturaProduto()} style={{ minWidth: 180 }} />
        </label>
        <label style={{ display: 'grid', gap: 4 }}>Máquina / Centro de Custo
          <select id="cp-maquina-centro" value={maquinaCentroId} onChange={(e) => setMaquinaCentroId(e.target.value)} style={{ minWidth: 220 }}>
            <option value="">Selecione</option>
            {centrosMaquinas.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
        </label>
        <label style={{ display: 'grid', gap: 4 }}>Quantidade do Lote
          <input id="cp-quantidade" type="number" min="1" step="any" value={quantidadeLote} onChange={(e) => setQuantidadeLote(e.target.value)} style={{ width: 110 }} />
        </label>
        <label style={{ display: 'grid', gap: 4 }}>Tempo de Ciclo (seg)
          <input id="cp-ciclo" type="number" min="0" step="any" value={tempoCicloSeg} onChange={(e) => setTempoCicloSeg(e.target.value)} style={{ width: 140 }} />
        </label>
        <label style={{ display: 'grid', gap: 4 }}>Margem Desejada (%)
          <input id="cp-margem" type="number" min="0" step="any" value={margemDesejadaPct} onChange={(e) => setMargemDesejadaPct(e.target.value)} style={{ width: 130 }} />
        </label>
        <button type="button" className="erp-btn-secondary" onClick={emitirPlanilhaCsv} disabled={!produtoAtual}>Exportar CSV</button>
        <button type="button" className="erp-btn-primary" onClick={() => void salvarPreco(false)} disabled={!canEdit || !produtoAtual || saving}>{saving ? 'Salvando...' : 'Salvar Preço'}</button>
      </section>

      {produtoAtual && (
        <div className="pcp-modern-panel" style={{ padding: 12, background: '#f4fbfd', border: '1px solid #d3e3ea' }}>
          <strong style={{ color: '#123b50' }}>{produtoAtual.codigo} — {produtoAtual.descricao}</strong>
        </div>
      )}

      <section style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.1fr) minmax(320px, 0.9fr)', gap: 16, alignItems: 'start' }}>
        <div className="pcp-modern-panel" style={{ minWidth: 0, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Custo BOM Teórico (Estrutura MRP Real)</h2>
          <div style={{ overflowX: 'auto', border: '1px solid #d3e3ea', borderRadius: 6 }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 560 }}>
              <thead><tr>{['Código MP','Descrição Material','Qtd / Un','Custo Unit.','Subtotal'].map((label) => <th key={label} style={{ padding: 8, textAlign: 'left', background: '#f4fbfd', color: '#123b50', fontSize: 11 }}>{label}</th>)}</tr></thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={5} style={{ padding: 16, textAlign: 'center' }}>Carregando estrutura MRP...</td></tr>
                ) : itensBom.length === 0 ? (
                  <tr><td colSpan={5} style={{ padding: 16, textAlign: 'center' }}>Selecione um produto para carregar a estrutura MRP.</td></tr>
                ) : itensBom.map((item) => (
                  <tr key={item.id} style={{ borderTop: '1px solid #e5eef2' }}>
                    <td style={{ padding: 8 }}>{item.material_codigo}</td>
                    <td style={{ padding: 8 }}>{item.material_descricao}</td>
                    <td style={{ padding: 8 }}>{item.quantidade_unidade} {item.unidade_medida}</td>
                    <td style={{ padding: 8 }}>{formatBRL(item.custo_unitario)}</td>
                    <td style={{ padding: 8, fontWeight: 700 }}>{formatBRL(item.subtotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: '#5d7482' }}>Custo Matéria-Prima BOM (R$)</span>
            <strong style={{ width: 200, padding: '8px 12px', border: '1px solid #d3e3ea', borderRadius: 6, background: '#f4fbfd', textAlign: 'right', fontSize: 14 }}>{formatBRL(custoMateriaPrimaBom)}</strong>
          </div>
        </div>

        <div className="pcp-modern-panel" style={{ minWidth: 0, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Engenharia do Preço de Venda</h2>
          <div style={{ minHeight: 36, padding: '8px 12px', border: '1px solid #d3e3ea', borderRadius: 6, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 12, fontWeight: 600 }}>Custo Matéria-Prima BOM</span><strong style={{ fontSize: 14 }}>{formatBRL(custoMateriaPrimaBom)}</strong>
          </div>
          <div style={{ minHeight: 36, padding: '8px 12px', border: '1px solid #d3e3ea', borderRadius: 6, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 12, fontWeight: 600 }}>Custo Fabricação Cadastrado</span><strong style={{ fontSize: 14 }}>{formatBRL(custoFabricacaoCadastrado)}</strong>
          </div>
          <div style={{ minHeight: 36, padding: '8px 12px', border: '1px solid #d3e3ea', borderRadius: 6, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 12, fontWeight: 600 }}>Custo Hora / Máquina Aplicado</span><strong style={{ fontSize: 14 }}>{formatBRL(custoHoraMaquinaAplicado)}</strong>
          </div>
          <div style={{ minHeight: 44, padding: '8px 14px', border: '1px solid #2d8db8', borderRadius: 6, background: '#eaf4f8', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 13, fontWeight: 700 }}>CUSTO FÁBRICA TOTAL</span><strong style={{ fontSize: 16 }}>{formatBRL(custoFabricaTotal)}</strong>
          </div>
          <div style={{ minHeight: 48, padding: '8px 14px', border: '1px solid #123b50', borderRadius: 6, background: '#123b50', color: '#ffffff', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 13, fontWeight: 700 }}>PREÇO SUGERIDO (Margem Aplicada)</span><strong style={{ fontSize: 18 }}>{formatBRL(precoSugerido)}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="erp-btn-secondary" onClick={recalcularCustos} disabled={!produtoAtual}>Recalcular</button>
            <button type="button" className="erp-btn-primary" onClick={() => void salvarPreco(true)} disabled={!canEdit || !produtoAtual || saving}>{saving ? 'Aplicando...' : 'Aplicar Tabela de Preço'}</button>
          </div>
        </div>
      </section>
    </div>
  )
}
