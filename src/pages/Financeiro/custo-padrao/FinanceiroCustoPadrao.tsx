/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-04
 * @REVISAO: REV-FINANCEIRO-CUSTO-PADRAO-20261204-01
 * @FINALIDADE: Apurar e manter custo padrão de produtos e componentes com dados reais do ERP.
 * @STATUS_APROVACAO: ROTA E IDENTIFICAÇÃO DOCUMENTAL AUTORIZADAS PELO PROPRIETÁRIO EM 2026-12-04; PADRONIZAÇÃO VISUAL E HOMOLOGAÇÃO FUNCIONAL PENDENTES.
 */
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
      {error && (
        <div role="alert" style={{ padding: 12, border: '1px solid #F1B8B8', borderRadius: 6, background: '#FFF1F1', color: '#A52727', fontSize: 12 }}>
          {error}
        </div>
      )}

      {/* Barra Superior de Parâmetros e Ações */}
      <section className="pcp-modern-panel" style={{ padding: '12px 16px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Use o código com cuidado.
Código Produto (Exato)
<input
id="cp-codigo-produto"
type="text"
value={codigoProduto}
onChange={(e) => setCodigoProduto(e.target.value)}
onKeyDown={(e) => e.key === 'Enter' && void carregarEstruturaProduto()}
onBlur={() => void carregarEstruturaProduto()}
style={{ width: 180 }}
/>
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Máquina / Centro de Custo (Exato)
<select id="cp-maquina-centro" value={maquinaCentroId} onChange={(e) => setMaquinaCentroId(e.target.value)} style={{ width: 220 }}>
Selecione
{centrosMaquinas.map((c) => (
{c.label}
))}

<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Quantidade
<input id="cp-quantidade" type="number" min="1" step="any" value={quantidadeLote} onChange={(e) => setQuantidadeLote(e.target.value)} style={{ width: 110 }} />
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Tempo de Ciclo (seg)
<input id="cp-ciclo" type="number" min="0" step="any" value={tempoCicloSeg} onChange={(e) => setTempoCicloSeg(e.target.value)} style={{ width: 140 }} />
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Margem Desejada (%)
<input id="cp-margem" type="number" min="0" step="any" value={margemDesejadaPct} onChange={(e) => setMargemDesejadaPct(e.target.value)} style={{ width: 130 }} />

<div style={{ display: 'flex', gap: 12 }}>
<button type="button" className="erp-btn-secondary" onClick={emitirPlanilhaCsv} disabled={!produtoAtual} style={{ width: 150 }}>
Emitir Planilha

<button type="button" className="erp-btn-primary" onClick={() => void salvarPreco(false)} disabled={!canEdit || !produtoAtual || saving} style={{ width: 140 }}>
Salvar Preço

{/* Split Principal (Flex 1 vs Flex 1, Gap 16px) */}
{/* Coluna Esquerda: CUSTO BOM TEÓRICO (Estrutura MRP Real) */}
<div className="pcp-modern-panel" style={{ flex: 1, minWidth: 340, padding: 16, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
<div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
<h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>CUSTO BOM TEÓRICO (Estrutura MRP Real)
<div style={{ flex: 1, overflowX: 'auto', border: '1px solid #d3e3ea', borderRadius: 6 }}>
{itensBom.length === 0 ? (
) : (
itensBom.map((item) => (
))
)}

Código MP	Descrição Material	Qtd/Un	Custo Unit.	Subtotal
{loading ? 'Carregando estrutura MRP...' : 'Selecione um produto para carregar a estrutura MRP'}
{item.material_codigo}
	{item.material_descricao}	{item.quantidade_unidade} {item.unidade_medida}	{formatBRL(item.custo_unitario)}	{formatBRL(item.subtotal)}

<div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 12 }}>
<span style={{ fontSize: 12, fontWeight: 700, color: '#5d7482' }}>Custo Matéria-Prima BOM (R$)
<div style={{ width: 200, height: 36, padding: '0 12px', border: '1px solid #d3e3ea', borderRadius: 6, background: '#f4fbfd', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', fontWeight: 700, fontSize: 14 }}>
{formatBRL(custoMateriaPrimaBom)}


{/* Coluna Direita: ENGENHARIA DO PREÇO DE VENDA */}
<div className="pcp-modern-panel" style={{ flex: 1, minWidth: 340, padding: 16, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
<div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
<h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>ENGENHARIA DO PREÇO DE VENDA
<div style={{ height: 36, padding: '0 12px', border: '1px solid #d3e3ea', borderRadius: 6, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
<span style={{ fontSize: 12, fontWeight: 600 }}>Custo Matéria-Prima BOM
<strong style={{ fontSize: 14 }}>{formatBRL(custoMateriaPrimaBom)}
<div style={{ height: 36, padding: '0 12px', border: '1px solid #d3e3ea', borderRadius: 6, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
<span style={{ fontSize: 12, fontWeight: 600 }}>Custo Fabricação Cadastrado
<strong style={{ fontSize: 14 }}>{formatBRL(custoFabricacaoCadastrado)}
<div style={{ height: 36, padding: '0 12px', border: '1px solid #d3e3ea', borderRadius: 6, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
<span style={{ fontSize: 12, fontWeight: 600 }}>Custo Hora/Máquina Aplicado
<strong style={{ fontSize: 14 }}>{formatBRL(custoHoraMaquinaAplicado)}
<div style={{ height: 44, padding: '0 14px', border: '1px solid #2d8db8', borderRadius: 6, background: '#eaf4f8', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
<span style={{ fontSize: 13, fontWeight: 700 }}>CUSTO FÁBRICA TOTAL
<strong style={{ fontSize: 16 }}>{formatBRL(custoFabricaTotal)}
<div style={{ height: 48, padding: '0 14px', border: '1px solid #123b50', borderRadius: 6, background: '#123b50', color: '#ffffff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
<span style={{ fontSize: 13, fontWeight: 700 }}>PREÇO SUGERIDO (Margem Aplicada)
<strong style={{ fontSize: 18 }}>{formatBRL(precoSugerido)}

<div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
<button type="button" className="erp-btn-secondary" onClick={recalcularCustos} disabled={!produtoAtual} style={{ width: 130 }}>
Recalcular

<button type="button" className="erp-btn-primary" onClick={() => void salvarPreco(true)} disabled={!canEdit || !produtoAtual || saving} style={{ width: 200 }}>
Aplicar Tabela de Preço




)
}

