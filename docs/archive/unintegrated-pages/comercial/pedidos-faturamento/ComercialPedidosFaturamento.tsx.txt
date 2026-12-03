import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabaseClient'

type PedidoVendaRow = {
  id: string
  numero_pv: string
  cliente_nome: string
  produto_codigo: string
  produto_descricao: string
  quantidade_pedida: number
  valor_unitario: number
  valor_total: number
  data_entrega_prevista: string | null
  ordem_producao_gerada: string | null
  nota_fiscal_emitida: string | null
  status: 'ABERTO' | 'EM_PRODUCAO' | 'PRONTO_FATURAR' | 'FATURADO' | 'CANCELADO'
}

export default function ComercialPedidosFaturamento() {
  const [empresaId, setEmpresaId] = useState<string | null>(null)
  const [canEdit, setCanEdit] = useState<boolean>(false)
  const [loading, setLoading] = useState<boolean>(true)
  const [saving, setSaving] = useState<boolean>(false)
  const [error, setError] = useState<string>('')

  // Filtros superiores
  const [filtroBusca, setFiltroBusca] = useState<string>('')
  const [filtroStatus, setFiltroStatus] = useState<string>('TODOS')

  // Dados reais
  const [pedidos, setPedidos] = useState<PedidoVendaRow[]>([])
  const [selectedPedido, setSelectedPedido] = useState<PedidoVendaRow | null>(null)

  // Modal/Painel inline Novo Pedido de Venda
  const [novoPvAberto, setNovoPvAberto] = useState<boolean>(false)
  const [pvNumero, setPvNumero] = useState<string>('')
  const [pvCliente, setPvCliente] = useState<string>('')
  const [pvProdutoCodigo, setPvProdutoCodigo] = useState<string>('')
  const [pvQuantidade, setPvQuantidade] = useState<string>('')
  const [pvValorUnitario, setPvValorUnitario] = useState<string>('')
  const [pvDataEntrega, setPvDataEntrega] = useState<string>('')

  // Formulário Direita: Integração PCP (Gerar OP) & Faturamento (NF-e + Estoque + Contas a Receber)
  const [fatNumeroNf, setFatNumeroNf] = useState<string>('')
  const [fatLoteExpedicao, setFatLoteExpedicao] = useState<string>('GERAL')
  const [fatVencimentoReceber, setFatVencimentoReceber] = useState<string>('')
  const [fatObservacoes, setFatObservacoes] = useState<string>('')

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

        if (permView !== true) throw new Error('Perfil sem permissão para acessar Comercial & Faturamento.')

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

  const carregarPedidos = async () => {
    if (!empresaId) return
    setLoading(true)
    setError('')
    try {
      let query = supabase
        .from('erp_comercial_pedidos')
        .select('*')
        .eq('empresa_id', empresaId)
        .order('created_at', { ascending: false })

      if (filtroStatus !== 'TODOS') query = query.eq('status', filtroStatus)
      if (filtroBusca.trim()) {
        const termo = filtroBusca.trim()
        query = query.or(
          `numero_pv.ilike.%${termo}%,cliente_nome.ilike.%${termo}%,produto_codigo.ilike.%${termo}%,produto_descricao.ilike.%${termo}%`
        )
      }

      const { data, error: queryErr } = await query
      if (queryErr) throw queryErr
      setPedidos((data as PedidoVendaRow[]) ?? [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar pedidos de venda.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void carregarPedidos()
  }, [empresaId, filtroStatus])

  const selecionarPedido = (pv: PedidoVendaRow) => {
    setSelectedPedido(pv)
    setFatNumeroNf(pv.nota_fiscal_emitida ?? '')
    setFatLoteExpedicao('GERAL')
    setFatVencimentoReceber(pv.data_entrega_prevista ?? '')
    setFatObservacoes('')
  }

  const salvarNovoPedidoVenda = async () => {
    if (!empresaId || !canEdit) return
    if (!pvNumero.trim() || !pvCliente.trim() || !pvProdutoCodigo.trim() || Number(pvQuantidade) <= 0) {
      setError('Preencha Nº Pedido, Cliente, Código Produto e Quantidade maior que zero.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const { error: rpcErr } = await supabase.rpc('erp_com_criar_pedido_venda', {
        p_numero_pv: pvNumero.trim(),
        p_cliente_nome: pvCliente.trim(),
        p_produto_codigo: pvProdutoCodigo.trim(),
        p_quantidade: Number(pvQuantidade),
        p_valor_unitario: Number(pvValorUnitario) || 0,
        p_data_entrega: pvDataEntrega || null,
      })

      if (rpcErr) throw rpcErr
      setNovoPvAberto(false)
      setPvNumero('')
      setPvCliente('')
      setPvProdutoCodigo('')
      setPvQuantidade('')
      setPvValorUnitario('')
      setPvDataEntrega('')
      await carregarPedidos()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao cadastrar pedido de venda.')
    } finally {
      setSaving(false)
    }
  }

  const gerarOpDoPedido = async () => {
    if (!empresaId || !canEdit || !selectedPedido) return
    setSaving(true)
    setError('')
    try {
      const { error: rpcErr } = await supabase.rpc('erp_com_gerar_op_pedido', {
        p_pedido_venda_id: selectedPedido.id,
      })
      if (rpcErr) throw rpcErr
      await carregarPedidos()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao gerar Ordem de Produção a partir do pedido.')
    } finally {
      setSaving(false)
    }
  }

  const faturarPedidoIntegrado = async () => {
    if (!empresaId || !canEdit || !selectedPedido) return
    if (!fatNumeroNf.trim() || !fatVencimentoReceber) {
      setError('Informe o Número da NF-e e a Data de Vencimento para Contas a Receber.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const { error: rpcErr } = await supabase.rpc('erp_com_faturar_pedido_integrado', {
        p_pedido_venda_id: selectedPedido.id,
        p_numero_nf: fatNumeroNf.trim(),
        p_lote_expedicao: fatLoteExpedicao.trim() || 'GERAL',
        p_vencimento_receber: fatVencimentoReceber,
        p_observacoes: fatObservacoes.trim() || null,
      })
      if (rpcErr) throw rpcErr
      setSelectedPedido(null)
      setFatNumeroNf('')
      await carregarPedidos()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao faturar pedido de venda.')
    } finally {
      setSaving(false)
    }
  }

  const formatBRL = (val: number) =>
    (Number(val) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

  const pedidosAbertos = pedidos.filter((p) => p.status !== 'FATURADO' && p.status !== 'CANCELADO').length
  const carteiraVendasValor = pedidos
    .filter((p) => p.status !== 'FATURADO' && p.status !== 'CANCELADO')
    .reduce((acc, p) => acc + (Number(p.valor_total) || 0), 0)
  const faturadosCount = pedidos.filter((p) => p.status === 'FATURADO').length
  const faturadoTotalValor = pedidos
    .filter((p) => p.status === 'FATURADO')
    .reduce((acc, p) => acc + (Number(p.valor_total) || 0), 0)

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
            <label htmlFor="com-busca">Nº Pedido / Cliente / Produto</label>
            <input
              id="com-busca"
              type="text"
              value={filtroBusca}
              onChange={(e) => setFiltroBusca(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && void carregarPedidos()}
              style={{ width: 250 }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label htmlFor="com-status">Status Pedido</label>
            <select id="com-status" value={filtroStatus} onChange={(e) => setFiltroStatus(e.target.value)} style={{ width: 170 }}>
              <option value="TODOS">Todos</option>
              <option value="ABERTO">Aberto</option>
              <option value="EM_PRODUCAO">Em Produção (OP)</option>
              <option value="PRONTO_FATURAR">Pronto p/ Faturar</option>
              <option value="FATURADO">Faturado</option>
            </select>
          </div>
        </div>

        <button type="button" className="erp-btn-primary" onClick={() => setNovoPvAberto((v) => !v)} disabled={!canEdit} style={{ width: 180 }}>
          + Novo Pedido de Venda
        </button>
      </section>

Use o código com cuidado.
{/* Painel Inline Novo Pedido de Venda */}
{novoPvAberto && (
<h3 style={{ margin: 0, fontSize: 13, fontWeight: 700 }}>Novo Pedido de Venda
<div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12 }}>
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Nº Pedido *
<input id="pv-num" type="text" value={pvNumero} onChange={(e) => setPvNumero(e.target.value)} />

<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Cliente *
<input id="pv-cli" type="text" value={pvCliente} onChange={(e) => setPvCliente(e.target.value)} />

<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Código Produto *
<input id="pv-prod" type="text" value={pvProdutoCodigo} onChange={(e) => setPvProdutoCodigo(e.target.value)} />

<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Quantidade *
<input id="pv-qtd" type="number" step="any" min="0" value={pvQuantidade} onChange={(e) => setPvQuantidade(e.target.value)} />

<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Preço Unitário (R$)
<input id="pv-vunit" type="number" step="0.01" min="0" value={pvValorUnitario} onChange={(e) => setPvValorUnitario(e.target.value)} />

<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Prazo Entrega
<input id="pv-ent" type="date" value={pvDataEntrega} onChange={(e) => setPvDataEntrega(e.target.value)} />


<div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
<button type="button" className="erp-btn-secondary" onClick={() => setNovoPvAberto(false)}>Cancelar
<button type="button" className="erp-btn-primary" onClick={() => void salvarNovoPedidoVenda()} disabled={saving}>Salvar Pedido

)}
{/* 4 KPIs */}
<article className="pcp-dash-card" style={{ height: 92, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
<span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Pedidos em Carteira
<strong style={{ fontSize: 24, color: '#123b50', marginTop: 4 }}>{pedidosAbertos}

<article className="pcp-dash-card" style={{ height: 92, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
<span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Valor em Carteira (R$)
<strong style={{ fontSize: 22, color: '#123b50', marginTop: 4 }}>{formatBRL(carteiraVendasValor)}

<article className="pcp-dash-card" style={{ height: 92, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
<span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Pedidos Faturados
<strong style={{ fontSize: 24, color: '#123b50', marginTop: 4 }}>{faturadosCount}

<article className="pcp-dash-card" style={{ height: 92, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
<span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Total Faturado (R$)
<strong style={{ fontSize: 22, color: '#123b50', marginTop: 4 }}>{formatBRL(faturadoTotalValor)}
{/* Split Principal */}
{/* Coluna Esquerda: Carteira de Pedidos de Venda */}
<div className="pcp-modern-panel" style={{ flex: 1.15, minWidth: 340, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
<h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Carteira de Pedidos de Venda
<div style={{ flex: 1, overflowX: 'auto', border: '1px solid #d3e3ea', borderRadius: 6 }}>
{pedidos.length === 0 ? (
) : (
pedidos.map((pv) => {
const isSelected = selectedPedido?.id === pv.id
return (
)})
)}

Nº PV	Cliente	Produto	Qtd.	Total (R$)	OP / NF-e	Status
{loading ? 'Carregando pedidos de venda...' : 'Nenhum pedido de venda cadastrado'}
{pv.numero_pv}
	{pv.cliente_nome}	{pv.produto_codigo} - {pv.produto_descricao}	{pv.quantidade_pedida}	{formatBRL(pv.valor_total)}	{pv.nota_fiscal_emitida ? NF ${pv.nota_fiscal_emitida} : pv.ordem_producao_gerada ?? '-'}	{pv.status}

{/* Coluna Direita: Programação PCP & Faturamento NF-e */}
<div className="pcp-modern-panel" style={{ flex: 0.85, minWidth: 320, padding: 16, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
<div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
<h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Integração PCP & Faturamento (NF-e)
<div style={{ padding: '8px 12px', border: '1px solid #d3e3ea', borderRadius: 6, background: '#f4fbfd', fontSize: 12, fontWeight: 700 }}>
{selectedPedido
? PV ${selectedPedido.numero_pv} • ${selectedPedido.cliente_nome} (${formatBRL(selectedPedido.valor_total)})
: 'Selecione um pedido de venda na lista ao lado'}
<div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Número NF-e Saída *
<input id="fat-nf" type="text" value={fatNumeroNf} onChange={(e) => setFatNumeroNf(e.target.value)} disabled={!selectedPedido || selectedPedido.status === 'FATURADO'} />
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Lote Expedição (Estoque)
<input id="fat-lote" type="text" value={fatLoteExpedicao} onChange={(e) => setFatLoteExpedicao(e.target.value)} disabled={!selectedPedido || selectedPedido.status === 'FATURADO'} />

<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Vencimento Título Contas a Receber *
<input id="fat-venc" type="date" value={fatVencimentoReceber} onChange={(e) => setFatVencimentoReceber(e.target.value)} disabled={!selectedPedido || selectedPedido.status === 'FATURADO'} />
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Observações Faturamento / Expedição
<textarea id="fat-obs" rows={3} value={fatObservacoes} onChange={(e) => setFatObservacoes(e.target.value)} disabled={!selectedPedido || selectedPedido.status === 'FATURADO'} />

<div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
<button
type="button"
className="erp-btn-secondary"
onClick={() => void gerarOpDoPedido()}
disabled={!canEdit || !selectedPedido || Boolean(selectedPedido.ordem_producao_gerada) || selectedPedido.status === 'FATURADO' || saving}
style={{ width: '100%' }}
>
{selectedPedido?.ordem_producao_gerada
? OP Já Gerada: ${selectedPedido.ordem_producao_gerada}
: 'Gerar Ordem de Produção (PCP)'}
<button
type="button"
className="erp-btn-primary"
onClick={() => void faturarPedidoIntegrado()}
disabled={!canEdit || !selectedPedido || selectedPedido.status === 'FATURADO' || saving}
style={{ width: '100%' }}
>
Emitir NF-e + Baixar Estoque + Gerar Receber




)
}
