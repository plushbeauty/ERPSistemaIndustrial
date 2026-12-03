import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabaseClient'

type PedidoCompraRow = {
  id: string
  numero_pc: string
  fornecedor_nome: string
  material_codigo: string
  material_descricao: string
  quantidade_pedida: number
  quantidade_recebida: number
  valor_unitario: number
  valor_total: number
  data_previsao_entrega: string | null
  status: 'ABERTO' | 'PARCIAL' | 'RECEBIDO' | 'CANCELADO'
}

type SelectOption = {
  id: string
  label: string
}

export default function ComprasPedidosRecebimento() {
  const [empresaId, setEmpresaId] = useState<string | null>(null)
  const [canEdit, setCanEdit] = useState<boolean>(false)
  const [loading, setLoading] = useState<boolean>(true)
  const [saving, setSaving] = useState<boolean>(false)
  const [error, setError] = useState<string>('')

  // Filtros superiores
  const [filtroBusca, setFiltroBusca] = useState<string>('')
  const [filtroStatus, setFiltroStatus] = useState<string>('TODOS')

  // Dados reais
  const [pedidos, setPedidos] = useState<PedidoCompraRow[]>([])
  const [almoxarifados, setAlmoxarifados] = useState<SelectOption[]>([])
  const [selectedPedido, setSelectedPedido] = useState<PedidoCompraRow | null>(null)

  // Modal/Painel Novo Pedido de Compra
  const [novoPcAberto, setNovoPcAberto] = useState<boolean>(false)
  const [pcNumero, setPcNumero] = useState<string>('')
  const [pcFornecedor, setPcFornecedor] = useState<string>('')
  const [pcMaterialCodigo, setPcMaterialCodigo] = useState<string>('')
  const [pcQuantidade, setPcQuantidade] = useState<string>('')
  const [pcValorUnitario, setPcValorUnitario] = useState<string>('')
  const [pcPrevisaoEntrega, setPcPrevisaoEntrega] = useState<string>('')

  // Formulário Direita: Recebimento Físico & Fiscal (Entrada Estoque + Lote Virgem + Contas a Pagar)
  const [recNotaFiscal, setRecNotaFiscal] = useState<string>('')
  const [recLoteVirgem, setRecLoteVirgem] = useState<string>('')
  const [recValidade, setRecValidade] = useState<string>('')
  const [recAlmoxarifadoId, setRecAlmoxarifadoId] = useState<string>('')
  const [recEndereco, setRecEndereco] = useState<string>('MP-01')
  const [recQuantidade, setRecQuantidade] = useState<string>('')
  const [recVencimentoTitulo, setRecVencimentoTitulo] = useState<string>('')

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

        if (permView !== true) throw new Error('Perfil sem permissão para acessar Compras & Recebimento.')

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
    const loadAlmox = async () => {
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
    void loadAlmox()
    return () => { alive = false }
  }, [empresaId])

  const carregarPedidos = async () => {
    if (!empresaId) return
    setLoading(true)
    setError('')
    try {
      let query = supabase
        .from('erp_compras_pedidos')
        .select('*')
        .eq('empresa_id', empresaId)
        .order('created_at', { ascending: false })

      if (filtroStatus !== 'TODOS') query = query.eq('status', filtroStatus)
      if (filtroBusca.trim()) {
        const termo = filtroBusca.trim()
        query = query.or(
          `numero_pc.ilike.%${termo}%,fornecedor_nome.ilike.%${termo}%,material_codigo.ilike.%${termo}%,material_descricao.ilike.%${termo}%`
        )
      }

      const { data, error: queryErr } = await query
      if (queryErr) throw queryErr
      setPedidos((data as PedidoCompraRow[]) ?? [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar pedidos de compra.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void carregarPedidos()
  }, [empresaId, filtroStatus])

  const selecionarPedido = (pc: PedidoCompraRow) => {
    setSelectedPedido(pc)
    const saldoPendente = Math.max((Number(pc.quantidade_pedida) || 0) - (Number(pc.quantidade_recebida) || 0), 0)
    setRecQuantidade(String(saldoPendente))
    setRecNotaFiscal('')
    setRecLoteVirgem('')
    setRecValidade('')
    setRecVencimentoTitulo('')
  }

  const importarSugestoesMrp = async () => {
    if (!empresaId || !canEdit) return
    setSaving(true)
    setError('')
    try {
      const { error: rpcErr } = await supabase.rpc('erp_comp_importar_sugestoes_mrp')
      if (rpcErr) throw rpcErr
      await carregarPedidos()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao importar requisições aprovadas do MRP.')
    } finally {
      setSaving(false)
    }
  }

  const salvarNovoPedido = async () => {
    if (!empresaId || !canEdit) return
    if (!pcNumero.trim() || !pcFornecedor.trim() || !pcMaterialCodigo.trim() || Number(pcQuantidade) <= 0) {
      setError('Preencha Nº Pedido, Fornecedor, Código Material e Quantidade maior que zero.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const { error: rpcErr } = await supabase.rpc('erp_comp_criar_pedido', {
        p_numero_pc: pcNumero.trim(),
        p_fornecedor_nome: pcFornecedor.trim(),
        p_material_codigo: pcMaterialCodigo.trim(),
        p_quantidade: Number(pcQuantidade),
        p_valor_unitario: Number(pcValorUnitario) || 0,
        p_previsao_entrega: pcPrevisaoEntrega || null,
      })

      if (rpcErr) throw rpcErr
      setNovoPcAberto(false)
      setPcNumero('')
      setPcFornecedor('')
      setPcMaterialCodigo('')
      setPcQuantidade('')
      setPcValorUnitario('')
      setPcPrevisaoEntrega('')
      await carregarPedidos()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar pedido de compra.')
    } finally {
      setSaving(false)
    }
  }

  const confirmarRecebimentoEntrada = async () => {
    if (!empresaId || !canEdit || !selectedPedido) return
    const qtd = Number(recQuantidade) || 0
    if (!recNotaFiscal.trim() || !recLoteVirgem.trim() || qtd <= 0 || !recVencimentoTitulo) {
      setError('Preencha Nota Fiscal, Lote Principal (Virgem), Quantidade Recebida e Vencimento do Título.')
      return
    }

    setSaving(true)
    setError('')
    try {
      const { error: rpcErr } = await supabase.rpc('erp_comp_receber_pedido_integrado', {
        p_pedido_id: selectedPedido.id,
        p_nota_fiscal: recNotaFiscal.trim(),
        p_lote_virgem: recLoteVirgem.trim(),
        p_validade_lote: recValidade || null,
        p_almoxarifado_id: recAlmoxarifadoId || null,
        p_endereco_local: recEndereco.trim() || 'MP-01',
        p_quantidade_recebida: qtd,
        p_vencimento_titulo: recVencimentoTitulo,
      })

      if (rpcErr) throw rpcErr
      setSelectedPedido(null)
      setRecNotaFiscal('')
      setRecLoteVirgem('')
      setRecQuantidade('')
      await carregarPedidos()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao confirmar recebimento de matéria-prima.')
    } finally {
      setSaving(false)
    }
  }

  const formatBRL = (val: number) =>
    (Number(val) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

  const pedidosAbertos = pedidos.filter((p) => p.status === 'ABERTO' || p.status === 'PARCIAL').length
  const valorCarteiraAberta = pedidos
    .filter((p) => p.status === 'ABERTO' || p.status === 'PARCIAL')
    .reduce((acc, p) => acc + (Number(p.valor_total) || 0), 0)
  const pedidosRecebidos = pedidos.filter((p) => p.status === 'RECEBIDO').length
  const atrasadosCount = pedidos.filter(
    (p) => (p.status === 'ABERTO' || p.status === 'PARCIAL') && p.data_previsao_entrega && p.data_previsao_entrega < new Date().toISOString().slice(0, 10)
  ).length

  return (
    <div className="pcp-modern-page pcp-hosted-by-synqra" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {error && (
        <div role="alert" style={{ padding: 12, border: '1px solid #F1B8B8', borderRadius: 6, background: '#FFF1F1', color: '#A52727', fontSize: 12 }}>
          {error}
        </div>
      )}

      {/* Barra Superior */}
      <section className="pcp-modern-panel" style={{ padding: '12px 16px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Use o código com cuidado.
Nº Pedido / Fornecedor / Material
<input
id="comp-busca"
type="text"
value={filtroBusca}
onChange={(e) => setFiltroBusca(e.target.value)}
onKeyDown={(e) => e.key === 'Enter' && void carregarPedidos()}
style={{ width: 250 }}
/>
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Status Pedido
<select id="comp-status" value={filtroStatus} onChange={(e) => setFiltroStatus(e.target.value)} style={{ width: 160 }}>
Todos
Aberto
Parcial
Recebido


<div style={{ display: 'flex', gap: 12 }}>
<button type="button" className="erp-btn-secondary" onClick={() => void importarSugestoesMrp()} disabled={!canEdit || saving} style={{ width: 190 }}>
Importar Requisições MRP

<button type="button" className="erp-btn-primary" onClick={() => setNovoPcAberto((v) => !v)} disabled={!canEdit} style={{ width: 170 }}>
+ Novo Pedido Compra

{/* Painel Inline Novo Pedido de Compra */}
{novoPcAberto && (
<h3 style={{ margin: 0, fontSize: 13, fontWeight: 700 }}>Novo Pedido de Compra de Matéria-Prima / Insumo
<div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12 }}>
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Nº Pedido *
<input id="pc-num" type="text" value={pcNumero} onChange={(e) => setPcNumero(e.target.value)} />

<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Fornecedor *
<input id="pc-forn" type="text" value={pcFornecedor} onChange={(e) => setPcFornecedor(e.target.value)} />

<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Código Material *
<input id="pc-mat" type="text" value={pcMaterialCodigo} onChange={(e) => setPcMaterialCodigo(e.target.value)} />

<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Quantidade *
<input id="pc-qtd" type="number" step="any" min="0" value={pcQuantidade} onChange={(e) => setPcQuantidade(e.target.value)} />

<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Valor Unitário (R$)
<input id="pc-vunit" type="number" step="0.01" min="0" value={pcValorUnitario} onChange={(e) => setPcValorUnitario(e.target.value)} />

<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Previsão Entrega
<input id="pc-prev" type="date" value={pcPrevisaoEntrega} onChange={(e) => setPcPrevisaoEntrega(e.target.value)} />


<div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
<button type="button" className="erp-btn-secondary" onClick={() => setNovoPcAberto(false)}>Cancelar
<button type="button" className="erp-btn-primary" onClick={() => void salvarNovoPedido()} disabled={saving}>Salvar Pedido

)}
{/* 4 KPIs */}
<article className="pcp-dash-card" style={{ height: 92, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
<span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Pedidos em Aberto
<strong style={{ fontSize: 24, color: '#123b50', marginTop: 4 }}>{pedidosAbertos}

<article className="pcp-dash-card" style={{ height: 92, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
<span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Carteira a Receber (R$)
<strong style={{ fontSize: 22, color: '#123b50', marginTop: 4 }}>{formatBRL(valorCarteiraAberta)}

<article className="pcp-dash-card" style={{ height: 92, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
<span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Pedidos Recebidos
<strong style={{ fontSize: 24, color: '#123b50', marginTop: 4 }}>{pedidosRecebidos}

<article className="pcp-dash-card" style={{ height: 92, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
<span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Entregas em Atraso
<strong style={{ fontSize: 24, color: '#123b50', marginTop: 4 }}>{atrasadosCount}
{/* Split Principal */}
{/* Coluna Esquerda: Pedidos de Compra */}
<div className="pcp-modern-panel" style={{ flex: 1.15, minWidth: 340, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
<h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Carteira de Pedidos de Compra
<div style={{ flex: 1, overflowX: 'auto', border: '1px solid #d3e3ea', borderRadius: 6 }}>
{pedidos.length === 0 ? (
) : (
pedidos.map((pc) => {
const isSelected = selectedPedido?.id === pc.id
return (
)})
)}

Nº PC	Fornecedor	Material	Ped. / Rec.	Total (R$)	Status
{loading ? 'Carregando pedidos de compra...' : 'Nenhum pedido de compra cadastrado'}
{pc.numero_pc}
	{pc.fornecedor_nome}	{pc.material_codigo} - {pc.material_descricao}	{pc.quantidade_pedida} / {pc.quantidade_recebida}	{formatBRL(pc.valor_total)}	{pc.status}

{/* Coluna Direita: Recebimento Físico & Fiscal com Lote Virgem */}
<div className="pcp-modern-panel" style={{ flex: 0.85, minWidth: 320, padding: 16, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
<div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
<h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Recebimento NF-e & Entrada Lote Virgem
<div style={{ padding: '8px 12px', border: '1px solid #d3e3ea', borderRadius: 6, background: '#f4fbfd', fontSize: 12, fontWeight: 700 }}>
{selectedPedido
? PC ${selectedPedido.numero_pc} • ${selectedPedido.material_codigo} (${selectedPedido.fornecedor_nome})
: 'Selecione um pedido na lista ao lado para dar entrada'}
<div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Número Nota Fiscal (NF-e) *
<input id="rec-nf" type="text" value={recNotaFiscal} onChange={(e) => setRecNotaFiscal(e.target.value)} disabled={!selectedPedido} />
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Lote Principal (Virgem) *
<input id="rec-lote-virgem" type="text" value={recLoteVirgem} onChange={(e) => setRecLoteVirgem(e.target.value)} disabled={!selectedPedido} />

<div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Quantidade Recebida *
<input id="rec-qtd" type="number" step="any" min="0" value={recQuantidade} onChange={(e) => setRecQuantidade(e.target.value)} disabled={!selectedPedido} />
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Validade Lote (Opcional)
<input id="rec-validade" type="date" value={recValidade} onChange={(e) => setRecValidade(e.target.value)} disabled={!selectedPedido} />

<div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Almoxarifado Destino
<select id="rec-almox" value={recAlmoxarifadoId} onChange={(e) => setRecAlmoxarifadoId(e.target.value)} disabled={!selectedPedido}>
Padrão
{almoxarifados.map((a) => (
{a.label}
))}

<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Endereço Estoque
<input id="rec-end" type="text" value={recEndereco} onChange={(e) => setRecEndereco(e.target.value)} disabled={!selectedPedido} />

<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Vencimento Título Contas a Pagar *
<input id="rec-venc" type="date" value={recVencimentoTitulo} onChange={(e) => setRecVencimentoTitulo(e.target.value)} disabled={!selectedPedido} />

<button
type="button"
className="erp-btn-primary"
onClick={() => void confirmarRecebimentoEntrada()}
disabled={!canEdit || !selectedPedido || saving}
style={{ width: '100%' }}
>
Confirmar Entrada Estoque + Gerar Título a Pagar



)
}
