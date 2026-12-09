/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-09
 * @REVISAO: REV-COMERCIAL-PEDIDOS-FATURAMENTO-20261209-01 — pedido, PCP, faturamento integrado e impressão A4
 * @STATUS_APROVACAO: ROTA COMERCIAL AUTORIZADA; gravação por RPC e escopo empresarial preservados
 */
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
          supabase.rpc('erp_has_permission', { p_modulo: 'vendas', p_acao: 'visualizar' }),
          supabase.rpc('erp_has_permission', { p_modulo: 'vendas', p_acao: 'editar' }),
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
    const statusSteps = ['ABERTO','EM_PRODUCAO','PRONTO_FATURAR','FATURADO','CANCELADO'] as const
  const activeStep = selectedPedido ? statusSteps.indexOf(selectedPedido.status) : -1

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
    <main className="space-y-3 text-[#123B50]">
      <style>{`@media print{.no-print{display:none!important}.print-only{display:block!important}body{background:#fff!important}.print-table{width:100%;border-collapse:collapse}.print-table th{background:#123B50!important;color:#fff!important}.print-table th,.print-table td{border:1px solid #94a3b8;padding:6px;text-align:left}} @media screen{.print-only{display:none}}`}</style>
      <header className="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-slate-200 bg-white p-3"><div><p className="text-[9px] font-bold uppercase tracking-wider text-slate-500">Comercial · Vendas</p><h1 className="text-base font-bold">Pedidos e Faturamento</h1><p className="text-xs text-slate-600">Pedidos, programação de produção e faturamento integrado.</p></div><button type="button" onClick={()=>window.print()} className="no-print h-[30px] rounded-[2px] bg-[#123B50] px-3 text-xs font-bold text-white">Imprimir pedido A4</button></header>
      {error&&<div role="alert" className="rounded-[2px] border border-red-200 bg-red-50 p-2 text-xs text-red-800">{error}</div>}
      <section className="no-print grid grid-cols-2 gap-2 md:grid-cols-4">{[['Pedidos em carteira',String(pedidosAbertos)],['Valor em carteira',formatBRL(carteiraVendasValor)],['Faturados',String(faturadosCount)],['Total faturado',formatBRL(faturadoTotalValor)]].map(([label,value])=><article key={label} className="rounded-[2px] border border-slate-200 bg-white p-2"><p className="text-[9px] font-bold uppercase text-slate-500">{label}</p><strong className="text-sm">{value}</strong></article>)}</section>
      <section className="no-print rounded-[2px] border border-slate-200 bg-white p-2"><ol className="grid grid-cols-2 gap-1 text-[10px] font-bold sm:grid-cols-5">{['Aberto','Em produção','Pronto para faturar','Faturado','Cancelado'].map((label,index)=><li key={label} className={`rounded-[2px] border px-2 py-1 ${index===activeStep?'border-[#123B50] bg-[#123B50] text-white':(index<activeStep?'border-emerald-300 bg-emerald-50 text-emerald-800':'border-slate-200 bg-slate-50 text-slate-600')}`}>{index+1}. {label}</li>)}</ol></section>
      <section className="no-print flex flex-wrap items-end gap-2 rounded-[2px] border border-slate-200 bg-white p-2"><label className="grid gap-1 text-[9px] font-bold uppercase">Pedido / cliente / produto<input className="h-[30px] w-64 rounded-[2px] border border-slate-300 px-2 text-xs normal-case" value={filtroBusca} onChange={e=>setFiltroBusca(e.target.value)} onKeyDown={e=>e.key==='Enter'&&void carregarPedidos()}/></label><label className="grid gap-1 text-[9px] font-bold uppercase">Status<select className="h-[30px] rounded-[2px] border border-slate-300 px-2 text-xs normal-case" value={filtroStatus} onChange={e=>setFiltroStatus(e.target.value)}><option value="TODOS">Todos</option><option value="ABERTO">Aberto</option><option value="EM_PRODUCAO">Em Produção</option><option value="PRONTO_FATURAR">Pronto para faturar</option><option value="FATURADO">Faturado</option><option value="CANCELADO">Cancelado</option></select></label><button className="h-[30px] rounded-[2px] bg-[#123B50] px-3 text-xs font-bold text-white" onClick={()=>void carregarPedidos()}>Atualizar</button><button className="h-[30px] rounded-[2px] border border-[#123B50] px-3 text-xs font-bold" onClick={()=>setNovoPvAberto(v=>!v)} disabled={!canEdit}>Novo pedido</button></section>
      {novoPvAberto&&<section className="no-print grid gap-2 rounded-[2px] border border-slate-200 bg-white p-3 md:grid-cols-3"><h2 className="md:col-span-3 text-sm font-bold">Novo Pedido de Venda</h2>{[['Nº pedido',pvNumero,setPvNumero],['Cliente',pvCliente,setPvCliente],['Produto',pvProdutoCodigo,setPvProdutoCodigo]].map(([label,value,setter])=><label key={String(label)} className="grid gap-1 text-[9px] font-bold uppercase">{String(label)}<input className="h-[30px] rounded-[2px] border px-2 text-xs" value={String(value)} onChange={e=>(setter as (v:string)=>void)(e.target.value)}/></label>)}<label className="grid gap-1 text-[9px] font-bold uppercase">Quantidade<input className="h-[30px] rounded-[2px] border px-2 text-xs" type="number" min="0" value={pvQuantidade} onChange={e=>setPvQuantidade(e.target.value)}/></label><label className="grid gap-1 text-[9px] font-bold uppercase">Preço unitário<input className="h-[30px] rounded-[2px] border px-2 text-xs" type="number" min="0" step="0.01" value={pvValorUnitario} onChange={e=>setPvValorUnitario(e.target.value)}/></label><label className="grid gap-1 text-[9px] font-bold uppercase">Entrega prevista<input className="h-[30px] rounded-[2px] border px-2 text-xs" type="date" value={pvDataEntrega} onChange={e=>setPvDataEntrega(e.target.value)}/></label><button className="h-[30px] rounded-[2px] bg-[#123B50] px-3 text-xs font-bold text-white md:col-span-3" disabled={saving||!canEdit} onClick={()=>void salvarNovoPedidoVenda()}>Salvar pedido</button></section>}
      <div className="grid gap-3 xl:grid-cols-[1.5fr_1fr]"><section className="overflow-hidden rounded-[2px] border border-slate-200 bg-white"><h2 className="border-b px-3 py-2 text-sm font-bold">Carteira de Pedidos de Venda {loading?'· carregando':''}</h2><div className="overflow-x-auto"><table className="w-full min-w-[780px] border-collapse text-xs"><thead className="bg-[#123B50] text-left text-white"><tr className="h-[30px]"><th className="px-2">Nº PV</th><th className="px-2">Cliente</th><th className="px-2">Produto</th><th className="px-2">Qtd.</th><th className="px-2">Entrega</th><th className="px-2">Total</th><th className="px-2">OP / NF-e</th><th className="px-2">Status</th></tr></thead><tbody>{pedidos.map(pv=><tr key={pv.id} onClick={()=>selecionarPedido(pv)} className={`h-[30px] cursor-pointer border-b ${selectedPedido?.id===pv.id?'bg-sky-50':'hover:bg-slate-50'}`}><td className="px-2 font-bold">{pv.numero_pv}</td><td className="px-2">{pv.cliente_nome}</td><td className="px-2">{pv.produto_codigo} · {pv.produto_descricao}</td><td className="px-2">{pv.quantidade_pedida}</td><td className="px-2">{pv.data_entrega_prevista??'—'}</td><td className="px-2">{formatBRL(pv.valor_total)}</td><td className="px-2">{pv.nota_fiscal_emitida?('NF '+pv.nota_fiscal_emitida):(pv.ordem_producao_gerada??'—')}</td><td className="px-2">{pv.status}</td></tr>)}</tbody></table>{!pedidos.length&&<p className="p-4 text-center text-xs">{loading?'Carregando pedidos…':'Nenhum pedido encontrado.'}</p>}</div></section>
      <section className="no-print rounded-[2px] border border-slate-200 bg-white p-3"><h2 className="mb-2 text-sm font-bold">PCP e Faturamento integrado</h2><p className="mb-2 text-xs">{selectedPedido?('PV '+selectedPedido.numero_pv+' · '+selectedPedido.cliente_nome+' · '+formatBRL(selectedPedido.valor_total):'Selecione um pedido na tabela.')}</p><label className="mb-2 grid gap-1 text-[9px] font-bold uppercase">NF-e<input className="h-[30px] rounded-[2px] border px-2 text-xs" value={fatNumeroNf} onChange={e=>setFatNumeroNf(e.target.value)} disabled={!selectedPedido||selectedPedido.status==='FATURADO'}/></label><label className="mb-2 grid gap-1 text-[9px] font-bold uppercase">Lote expedição<input className="h-[30px] rounded-[2px] border px-2 text-xs" value={fatLoteExpedicao} onChange={e=>setFatLoteExpedicao(e.target.value)} disabled={!selectedPedido||selectedPedido.status==='FATURADO'}/></label><label className="mb-2 grid gap-1 text-[9px] font-bold uppercase">Vencimento receber<input className="h-[30px] rounded-[2px] border px-2 text-xs" type="date" value={fatVencimentoReceber} onChange={e=>setFatVencimentoReceber(e.target.value)} disabled={!selectedPedido||selectedPedido.status==='FATURADO'}/></label><label className="mb-2 grid gap-1 text-[9px] font-bold uppercase">Observações<input className="h-[30px] rounded-[2px] border px-2 text-xs" value={fatObservacoes} onChange={e=>setFatObservacoes(e.target.value)} disabled={!selectedPedido||selectedPedido.status==='FATURADO'}/></label><div className="flex flex-wrap gap-2"><button className="h-[30px] rounded-[2px] border border-[#123B50] px-2 text-xs font-bold" onClick={()=>void gerarOpDoPedido()} disabled={!canEdit||!selectedPedido||Boolean(selectedPedido.ordem_producao_gerada)||selectedPedido.status==='FATURADO'||saving}>Gerar OP</button><button className="h-[30px] rounded-[2px] bg-[#123B50] px-2 text-xs font-bold text-white" onClick={()=>void faturarPedidoIntegrado()} disabled={!canEdit||!selectedPedido||selectedPedido.status==='FATURADO'||saving}>Faturar integrado</button></div></section></div>
      <section className="print-only"><header><strong>SYSNQRA ERP INDUSTRIAL · PLASTIBOR</strong><h1>Pedido de Venda {selectedPedido?.numero_pv??''}</h1><p>Emitido em {new Date().toLocaleString('pt-BR')} · Status {selectedPedido?.status??'—'}</p></header>{selectedPedido&&<><p>Cliente: {selectedPedido.cliente_nome}</p><table className="print-table"><thead><tr><th>Produto</th><th>Quantidade</th><th>Entrega prevista</th><th>Preço unitário</th><th>Total</th></tr></thead><tbody><tr><td>{selectedPedido.produto_codigo} · {selectedPedido.produto_descricao}</td><td>{selectedPedido.quantidade_pedida}</td><td>{selectedPedido.data_entrega_prevista??'—'}</td><td>{formatBRL(selectedPedido.valor_unitario)}</td><td>{formatBRL(selectedPedido.valor_total)}</td></tr></tbody></table><p style={{textAlign:'right',fontWeight:700}}>Total: {formatBRL(selectedPedido.valor_total)}</p><footer style={{display:'flex',justifyContent:'space-around',marginTop:48}}><span>______________________<br/>Comercial</span><span>______________________<br/>Aprovação</span></footer></>}</section>
    </main>
  )
}
}
