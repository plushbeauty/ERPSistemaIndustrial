import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabaseClient'

type SaldoEstoqueRow = {
  id: string
  produto_codigo: string
  descricao_item: string
  lote: string
  validade_data: string | null
  endereco_local: string
  saldo_disponivel: number
  estoque_minimo: number
  custo_unitario_medio: number
}

type SelectOption = {
  id: string
  label: string
}

export default function EstoqueMovimentacaoSaldo() {
  const [empresaId, setEmpresaId] = useState<string | null>(null)
  const [canEdit, setCanEdit] = useState<boolean>(false)
  const [loading, setLoading] = useState<boolean>(true)
  const [saving, setSaving] = useState<boolean>(false)
  const [error, setError] = useState<string>('')

  // Filtros superiores
  const [filtroBusca, setFiltroBusca] = useState<string>('')
  const [filtroAlmoxarifado, setFiltroAlmoxarifado] = useState<string>('')
  const [filtroTipoMovimento, setFiltroTipoMovimento] = useState<string>('TODOS')

  // Catálogos e saldos reais
  const [almoxarifados, setAlmoxarifados] = useState<SelectOption[]>([])
  const [saldos, setSaldos] = useState<SaldoEstoqueRow[]>([])
  const [movimentosHojeCount, setMovimentosHojeCount] = useState<number>(0)

  // Formulário Lançamento Rápido (Entrada / Saída / Transferência)
  const [tipoLancamento, setTipoLancamento] = useState<'ENTRADA' | 'SAIDA' | 'TRANSFERENCIA'>('ENTRADA')
  const [formProdutoCodigo, setFormProdutoCodigo] = useState<string>('')
  const [formMotivoMovimento, setFormMotivoMovimento] = useState<string>('COMPRA_RECEBIMENTO')
  const [formQuantidade, setFormQuantidade] = useState<string>('')
  const [formLote, setFormLote] = useState<string>('')
  const [formEndereco, setFormEndereco] = useState<string>('')
  const [formObservacao, setFormObservacao] = useState<string>('')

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

        if (permView !== true) throw new Error('Perfil sem permissão para acessar Estoque / Almoxarifado.')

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
    const loadAlmoxarifados = async () => {
      const { data } = await supabase
        .from('erp_almoxarifados')
        .select('id, codigo, nome')
        .eq('empresa_id', empresaId)
        .eq('ativo', true)
        .order('nome')

      if (!alive) return
      setAlmoxarifados(
        (data ?? []).map((a) => ({
          id: a.id,
          label: a.codigo ? `${a.codigo} - ${a.nome}` : a.nome,
        }))
      )
    }
    void loadAlmoxarifados()
    return () => { alive = false }
  }, [empresaId])

  const carregarSaldos = async () => {
    if (!empresaId) return
    setLoading(true)
    setError('')
    try {
      let query = supabase
        .from('erp_estoque_saldos_lote')
        .select('*')
        .eq('empresa_id', empresaId)
        .order('produto_codigo', { ascending: true })

      if (filtroAlmoxarifado) query = query.eq('almoxarifado_id', filtroAlmoxarifado)
      if (filtroBusca.trim()) {
        const termo = filtroBusca.trim()
        query = query.or(`produto_codigo.ilike.%${termo}%,descricao_item.ilike.%${termo}%,lote.ilike.%${termo}%`)
      }

      const hojeInicio = `${new Date().toISOString().slice(0, 10)}T00:00:00.000Z`

      const [{ data: saldosData, error: saldosErr }, { count: movCount }] = await Promise.all([
        query,
        supabase
          .from('erp_estoque_movimentos')
          .select('id', { count: 'exact', head: true })
          .eq('empresa_id', empresaId)
          .gte('created_at', hojeInicio),
      ])

      if (saldosErr) throw saldosErr
      setSaldos((saldosData as SaldoEstoqueRow[]) ?? [])
      setMovimentosHojeCount(movCount ?? 0)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar saldos de almoxarifado.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void carregarSaldos()
  }, [empresaId, filtroAlmoxarifado])

  const limparFormulario = () => {
    setFormProdutoCodigo('')
    setFormQuantidade('')
    setFormLote('')
    setFormEndereco('')
    setFormObservacao('')
  }

  const confirmarMovimento = async () => {
    if (!empresaId || !canEdit) return
    if (!formProdutoCodigo.trim() || Number(formQuantidade) <= 0) {
      setError('Informe o Produto / Item e uma quantidade maior que zero.')
      return
    }

    setSaving(true)
    setError('')
    try {
      const { error: rpcErr } = await supabase.rpc('erp_est_registrar_movimento_rapido', {
        p_tipo_operacao: tipoLancamento,
        p_produto_codigo: formProdutoCodigo.trim(),
        p_almoxarifado_id: filtroAlmoxarifado || null,
        p_lote: formLote.trim() || 'GERAL',
        p_endereco_local: formEndereco.trim() || 'PADRAO',
        p_quantidade: Number(formQuantidade),
        p_motivo_movimento: formMotivoMovimento,
        p_observacao: formObservacao.trim() || null,
      })

      if (rpcErr) throw rpcErr
      limparFormulario()
      await carregarSaldos()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao registrar movimentação de estoque.')
    } finally {
      setSaving(false)
    }
  }

  const exportarInventarioCsv = () => {
    if (saldos.length === 0) return
    const header = ['Codigo', 'Descricao_Item', 'Lote', 'Validade', 'Endereco', 'Saldo_Disponivel', 'Custo_Unit_Medio']
    const rows = saldos.map((s) => [
      s.produto_codigo,
      `"${(s.descricao_item ?? '').replace(/"/g, '""')}"`,
      s.lote,
      s.validade_data ?? '',
      s.endereco_local,
      s.saldo_disponivel,
      Number(s.custo_unitario_medio || 0).toFixed(4),
    ])
    const csv = [header.join(';'), ...rows.map((r) => r.join(';'))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'inventario-almoxarifado.csv'
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  const formatBRL = (val: number) =>
    (Number(val) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

  // Cálculo dos 4 KPIs reais
  const skusEmEstoque = new Set(saldos.filter((s) => Number(s.saldo_disponivel) > 0).map((s) => s.produto_codigo)).size
  const valorTotalEstoque = saldos.reduce(
    (acc, s) => acc + (Number(s.saldo_disponivel) || 0) * (Number(s.custo_unitario_medio) || 0),
    0
  )
  const itensAbaixoMinimo = saldos.filter((s) => Number(s.saldo_disponivel) < Number(s.estoque_minimo)).length

  return (
    <div className="pcp-modern-page pcp-hosted-by-synqra" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {error && (
        <div role="alert" style={{ padding: 12, border: '1px solid #F1B8B8', borderRadius: 6, background: '#FFF1F1', color: '#A52727', fontSize: 12 }}>
          {error}
        </div>
      )}

      {/* Barra Superior de Filtros e Ações */}
      <section className="pcp-modern-panel" style={{ padding: '12px 16px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label htmlFor="est-filtro-busca">Produto / Código / Lote</label>
            <input
              id="est-filtro-busca"
              type="text"
              value={filtroBusca}
              onChange={(e) => setFiltroBusca(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && void carregarSaldos()}
              style={{ width: 180 }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label htmlFor="est-filtro-almox">Almoxarifado / Endereço</label>
            <select id="est-filtro-almox" value={filtroAlmoxarifado} onChange={(e) => setFiltroAlmoxarifado(e.target.value)} style={{ width: 220 }}>
              <option value="">Todos os Almoxarifados</option>
              {almoxarifados.map((a) => (
                <option key={a.id} value={a.id}>{a.label}</option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label htmlFor="est-filtro-tipo">Tipo Movimento</label>
            <select id="est-filtro-tipo" value={filtroTipoMovimento} onChange={(e) => setFiltroTipoMovimento(e.target.value)} style={{ width: 180 }}>
              <option value="TODOS">Todos</option>
Use o código com cuidado.
Entrada
Saída
Transferência


<div style={{ display: 'flex', gap: 12 }}>
<button type="button" className="erp-btn-secondary" onClick={exportarInventarioCsv} disabled={saldos.length === 0} style={{ width: 150 }}>
Inventário Rápido

<button type="button" className="erp-btn-primary" onClick={() => document.getElementById('est-form-produto')?.focus()} disabled={!canEdit} style={{ width: 180 }}>
+ Nova Movimentação

{/* Linha de 4 Cards KPI (Altura 92px) */}
<article className="pcp-dash-card" style={{ height: 92, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
<span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>SKUs em Estoque
<strong style={{ fontSize: 24, color: '#123b50', marginTop: 4 }}>{skusEmEstoque}
<article className="pcp-dash-card" style={{ height: 92, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
<span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Valor Total Estoque
<strong style={{ fontSize: 22, color: '#123b50', marginTop: 4 }}>{formatBRL(valorTotalEstoque)}
<article className="pcp-dash-card" style={{ height: 92, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
<span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Itens Abaixo Mínimo
<strong style={{ fontSize: 24, color: '#123b50', marginTop: 4 }}>{itensAbaixoMinimo}
<article className="pcp-dash-card" style={{ height: 92, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
<span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Movimentos Hoje
<strong style={{ fontSize: 24, color: '#123b50', marginTop: 4 }}>{movimentosHojeCount}
{/* Split Inferior: Consulta de Saldos por Lote / Endereço (Flex 1.1) | Lançamento Rápido (Flex 0.9) */}
{/* Coluna Esquerda */}
<div className="pcp-modern-panel" style={{ flex: 1.1, minWidth: 340, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
<h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Consulta de Saldos por Lote / Endereço
<div style={{ flex: 1, overflowX: 'auto', border: '1px solid #d3e3ea', borderRadius: 6 }}>
{saldos.length === 0 ? (
) : (
saldos.map((s) => (
))
)}

Código	Descrição Item	Lote / Validade	Endereço	Saldo Disp.
{loading ? 'Carregando saldos de estoque...' : 'Nenhum item carregado'}
{s.produto_codigo}
	{s.descricao_item}	{s.lote}{s.validade_data ?  (${s.validade_data}) : ''}	{s.endereco_local}	{s.saldo_disponivel}

{/* Coluna Direita */}
<div className="pcp-modern-panel" style={{ flex: 0.9, minWidth: 320, padding: 16, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
<div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
<h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Lançamento Rápido (Entrada / Saída / Transferência)
{/* Seletor 3 abas: Entrada | Saída | Transferência */}
<div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
{(['ENTRADA', 'SAIDA', 'TRANSFERENCIA'] as const).map((tipo) => (
<button
key={tipo}
type="button"
className={tipoLancamento === tipo ? 'erp-btn-primary' : 'erp-btn-secondary'}
onClick={() => setTipoLancamento(tipo)}
>
{tipo === 'ENTRADA' ? 'Entrada' : tipo === 'SAIDA' ? 'Saída' : 'Transferência'}

))}
<div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Produto / Item
<input id="est-form-produto" type="text" value={formProdutoCodigo} onChange={(e) => setFormProdutoCodigo(e.target.value)} />
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Tipo Movimento
<select id="est-form-motivo" value={formMotivoMovimento} onChange={(e) => setFormMotivoMovimento(e.target.value)}>
Recebimento / Compra
Requisição para OP
Transferência Endereço
Ajuste de Inventário


<div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Quantidade
<input id="est-form-qtd" type="number" step="any" min="0" value={formQuantidade} onChange={(e) => setFormQuantidade(e.target.value)} />
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Lote
<input id="est-form-lote" type="text" value={formLote} onChange={(e) => setFormLote(e.target.value)} />
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Endereço
<input id="est-form-endereco" type="text" value={formEndereco} onChange={(e) => setFormEndereco(e.target.value)} />

<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Observação / Documento
<textarea id="est-form-obs" rows={3} value={formObservacao} onChange={(e) => setFormObservacao(e.target.value)} />

<div style={{ display: 'flex', justifyContent: 'center', gap: 12 }}>
<button type="button" className="erp-btn-secondary" onClick={limparFormulario} disabled={saving} style={{ width: 120 }}>
Limpar

<button type="button" className="erp-btn-primary" onClick={() => void confirmarMovimento()} disabled={!canEdit || saving} style={{ width: 180 }}>
Confirmar Movimento




)
}
