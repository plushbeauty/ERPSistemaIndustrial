/**
 * @AUTOR: FernandoSch
 * @AUTORIDADE: Proprietário do SYSNQRA ERP INDUSTRIAL
 * @REVISAO_BASE: REV-REGISTRO-MESTRE-ENGENHARIA-20261204-01
 * @DATA_REVISAO: 2026-12-09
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
  condicao_pagamento: string | null
  modalidade_frete: string | null
  transportadora: string | null
  valor_frete: number
  observacoes: string | null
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
  const [pvCondicaoPagamento, setPvCondicaoPagamento] = useState<string>('')
  const [pvModalidadeFrete, setPvModalidadeFrete] = useState<string>('CIF')
  const [pvTransportadora, setPvTransportadora] = useState<string>('')
  const [pvValorFrete, setPvValorFrete] = useState<string>('0')
  const [pvObservacoes, setPvObservacoes] = useState<string>('')
  const [pvViaEntrada, setPvViaEntrada] = useState<string>('DIRETO')
  const [pvCfop, setPvCfop] = useState<string>('')
  const [pvFormaPagamento, setPvFormaPagamento] = useState<string>('')
  const [pvDesconto, setPvDesconto] = useState<string>('0')
  const [abaNovoPedido, setAbaNovoPedido] = useState<'geral' | 'entrega' | 'fiscal'>('geral')
  const [transportadoras, setTransportadoras] = useState<Array<{ id: string; codigo: string; razao_social: string }>>([])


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
    return () => { alive = false }
  }, [])

  useEffect(() => {
    if (!empresaId) return
    let alive = true
    void supabase.from('erp_transportadoras').select('id,codigo,razao_social')
      .eq('empresa_id', empresaId).eq('ativo', true).order('razao_social')
      .then(({ data, error: queryError }) => {
        if (queryError) { setError(queryError.message); return }
        if (alive) setTransportadoras((data ?? []) as Array<{ id: string; codigo: string; razao_social: string }>)
      })
    return () => { alive = false }
  }, [empresaId])

  const statusSteps = ['ABERTO', 'EM_PRODUCAO', 'PRONTO_FATURAR', 'FATURADO', 'CANCELADO'] as const
  const activeStep = selectedPedido ? statusSteps.indexOf(selectedPedido.status) : -1

  const carregarPedidos = async () => {
    if (!empresaId) return
    setLoading(true)
    setError('')
    try {
      const { data: pedidoRows, error: queryErr } = await supabase
        .from('erp_pedidos_venda')
        .select('*')
        .eq('empresa_id', empresaId)
        .order('created_at', { ascending: false })
      if (queryErr) throw queryErr

      const rows = (pedidoRows ?? []) as unknown as Record<string, unknown>[]
      const ids = rows.map(row => String(row.id || '')).filter(Boolean)
      const clienteIds = [...new Set(rows.map(row => String(row.cliente_id || '')).filter(Boolean))]
      const [{ data: itemRows, error: itemErr }, { data: clienteRows, error: clienteErr }] = await Promise.all([
        ids.length
          ? supabase.from('erp_pedidos_venda_itens').select('*').eq('empresa_id', empresaId).in('pedido_id', ids)
          : Promise.resolve({ data: [], error: null }),
        clienteIds.length
          ? supabase.from('erp_clientes').select('*').eq('empresa_id', empresaId).in('id', clienteIds)
          : Promise.resolve({ data: [], error: null }),
      ])
      if (itemErr) throw itemErr
      if (clienteErr) throw clienteErr

      const items = (itemRows ?? []) as unknown as Record<string, unknown>[]
      const clientes = (clienteRows ?? []) as unknown as Record<string, unknown>[]
      const produtoIds = [...new Set(items.map(row => String(row.produto_id || '')).filter(Boolean))]
      const { data: produtoRows, error: produtoErr } = produtoIds.length
        ? await supabase.from('erp_produtos').select('*').eq('empresa_id', empresaId).in('id', produtoIds)
        : { data: [], error: null }
      if (produtoErr) throw produtoErr
      const produtos = (produtoRows ?? []) as unknown as Record<string, unknown>[]
      const textValue = (row: Record<string, unknown> | undefined, keys: string[]) => {
        for (const key of keys) if (row?.[key] != null && String(row[key]).trim()) return String(row[key])
        return ''
      }
      const mapped: PedidoVendaRow[] = rows.map(row => {
        const item = items.find(entry => entry.pedido_id === row.id)
        const cliente = clientes.find(entry => entry.id === row.cliente_id)
        const produto = produtos.find(entry => entry.id === item?.produto_id)
        const rawStatus = String(row.status ?? '').toUpperCase()
        const status: PedidoVendaRow['status'] = rawStatus.includes('FATUR')
          ? 'FATURADO'
          : rawStatus.includes('PRODU') || rawStatus.includes('PCP')
            ? 'EM_PRODUCAO'
            : rawStatus.includes('PRONTO')
              ? 'PRONTO_FATURAR'
              : rawStatus.includes('CANCEL')
                ? 'CANCELADO'
                : 'ABERTO'
        return {
          id: String(row.id),
          numero_pv: textValue(row, ['numero', 'pedido_cliente']) || String(row.id).slice(0, 8),
          cliente_nome: textValue(cliente, ['nome_fantasia', 'razao_social', 'nome', 'display_name']) || 'Cliente',
          produto_codigo: textValue(produto, ['codigo', 'codigo_interno', 'sku', 'referencia']),
          produto_descricao: textValue(item, ['descricao']) || textValue(produto, ['nome', 'descricao', 'descricao_completa']),
          quantidade_pedida: Number(item?.quantidade ?? 0),
          valor_unitario: Number(item?.valor_unitario ?? 0),
          valor_total: Number(row.total ?? 0),
          data_entrega_prevista: textValue(row, ['data_entrega_prometida', 'data_entrega']) || null,
          ordem_producao_gerada: textValue(row, ['ordem_producao_id', 'numero_op']) || null,
          nota_fiscal_emitida: textValue(row, ['nota_fiscal_numero', 'numero_nfe']) || null,
          status,
          condicao_pagamento: textValue(row, ['condicao_pagamento']) || null,
          modalidade_frete: textValue(row, ['modalidade_frete']) || null,
          transportadora: textValue(row, ['transportadora']) || null,
          valor_frete: Number(row.valor_frete ?? 0),
          observacoes: textValue(row, ['observacoes']) || null,
        }
      })
      const termo = filtroBusca.trim().toLocaleLowerCase('pt-BR')
      setPedidos(mapped.filter(pv =>
        (filtroStatus === 'TODOS' || pv.status === filtroStatus) &&
        (!termo || [pv.numero_pv, pv.cliente_nome, pv.produto_codigo, pv.produto_descricao]
          .some(value => value.toLocaleLowerCase('pt-BR').includes(termo)))
      ))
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
  }

  const salvarNovoPedidoVenda = async () => {
    if (!empresaId || !canEdit) return
    if (!pvCliente.trim() || !pvProdutoCodigo.trim() || Number(pvQuantidade) <= 0) {
      setError('Informe cliente, produto cadastrado e quantidade maior que zero.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const [{ data: clientes, error: clienteErr }, { data: produtos, error: produtoErr }] = await Promise.all([
        supabase.from('erp_clientes').select('*').eq('empresa_id', empresaId),
        supabase.from('erp_produtos').select('*').eq('empresa_id', empresaId),
      ])
      if (clienteErr) throw clienteErr
      if (produtoErr) throw produtoErr
      const normalized = (value: unknown) => String(value ?? '').trim().toLocaleLowerCase('pt-BR')
      const clientRows = (clientes ?? []) as unknown as Record<string, unknown>[]
      const productRows = (produtos ?? []) as unknown as Record<string, unknown>[]
      const cliente = clientRows.find(row =>
        ['nome_fantasia', 'razao_social', 'nome', 'display_name'].some(key => normalized(row[key]) === normalized(pvCliente))
      )
      const produto = productRows.find(row =>
        ['codigo', 'codigo_interno', 'sku', 'referencia'].some(key => normalized(row[key]) === normalized(pvProdutoCodigo))
      )
      if (!cliente?.id) throw new Error('Cliente não encontrado na empresa ativa.')
      if (!produto?.id) throw new Error('Produto não encontrado na empresa ativa.')

      const { error: rpcErr } = await supabase.rpc('erp_finalizar_pedido_venda', {
        p_cliente_id: String(cliente.id),
        p_desconto: Number(pvDesconto) || 0,
        p_itens: [{
          produto_id: String(produto.id),
          quantidade: Number(pvQuantidade),
          valor_unitario: Number(pvValorUnitario) || Number(produto.preco_venda) || 0,
        }],
        p_data_entrada: new Date().toISOString().slice(0, 10),
        p_data_entrega: pvDataEntrega || null,
        p_pedido_cliente: pvNumero.trim() || null,
        p_observacoes: pvObservacoes.trim() || null,
        p_condicao_pagamento: pvCondicaoPagamento.trim() || null,
        p_vendedor_nome: null,
        p_modalidade_frete: pvModalidadeFrete || null,
        p_transportadora_id: pvTransportadora || null,
        p_via_entrada: pvViaEntrada || null,
        p_cfop: pvCfop.trim() || null,
        p_forma_pagamento: pvFormaPagamento.trim() || null,
        p_valor_frete: Number(pvValorFrete) || 0,
        p_valor_outras_despesas: 0,
      })
      if (rpcErr) throw rpcErr
      setNovoPvAberto(false)
      setPvNumero('')
      setPvCliente('')
      setPvProdutoCodigo('')
      setPvQuantidade('')
      setPvValorUnitario('')
      setPvDataEntrega('')
      setPvCondicaoPagamento('')
      setPvModalidadeFrete('CIF')
      setPvTransportadora('')
      setPvViaEntrada('DIRETO')
      setPvCfop('')
      setPvFormaPagamento('')
      setPvDesconto('0')
      setAbaNovoPedido('geral')
      setPvValorFrete('0')
      setPvObservacoes('')
      await carregarPedidos()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao cadastrar pedido de venda.')
    } finally {
      setSaving(false)
    }
  }

  const abrirPcpDoPedido = () => {
    if (!selectedPedido) return
    window.location.assign('/pageprincipal/pcp/ordens-producao?pedidoId=' + encodeURIComponent(selectedPedido.id))
  }

  const abrirFiscalDoPedido = () => {
    if (!selectedPedido) return
    window.location.assign('/pageprincipal/fiscal/emissao?pedidoId=' + encodeURIComponent(selectedPedido.id))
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
      <style>{`@media print{@page{size:A4 portrait;margin:12mm 14mm}.no-print{display:none!important}.print-only{display:block!important;width:100%!important;max-width:182mm!important;margin:0 auto!important;box-sizing:border-box!important}body{background:#fff!important}.print-table{width:100%;table-layout:fixed;word-wrap:break-word;overflow-wrap:anywhere;border-collapse:collapse}.print-table th{background:#123B50!important;color:#fff!important}.print-table th,.print-table td{border:1px solid #94a3b8;padding:6px;text-align:left}} @media screen{.print-only{display:none}}`}</style>
      <header className="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-slate-200 bg-white p-3"><div><p className="text-[9px] font-bold uppercase tracking-wider text-slate-500">Comercial · Vendas</p><h1 className="text-base font-bold">Pedidos e Faturamento</h1><p className="text-xs text-slate-600">Pedidos, programação de produção e faturamento integrado.</p></div><button type="button" onClick={()=>window.print()} className="no-print h-[30px] rounded-[2px] bg-[#123B50] px-3 text-xs font-bold text-white">Imprimir pedido A4</button></header>
      {error&&<div role="alert" className="rounded-[2px] border border-red-200 bg-red-50 p-2 text-xs text-red-800">{error}</div>}
      <section className="no-print grid grid-cols-2 gap-2 md:grid-cols-4">{[['Pedidos em carteira',String(pedidosAbertos)],['Valor em carteira',formatBRL(carteiraVendasValor)],['Faturados',String(faturadosCount)],['Total faturado',formatBRL(faturadoTotalValor)]].map(([label,value])=><article key={label} className="rounded-[2px] border border-slate-200 bg-white p-2"><p className="text-[9px] font-bold uppercase text-slate-500">{label}</p><strong className="text-sm">{value}</strong></article>)}</section>
      <section className="no-print rounded-[2px] border border-slate-200 bg-white p-2"><ol className="grid grid-cols-2 gap-1 text-[10px] font-bold sm:grid-cols-5">{['Aberto','Em produção','Pronto para faturar','Faturado','Cancelado'].map((label,index)=><li key={label} className={`rounded-[2px] border px-2 py-1 ${index===activeStep?'border-[#123B50] bg-[#123B50] text-white':(index<activeStep?'border-emerald-300 bg-emerald-50 text-emerald-800':'border-slate-200 bg-slate-50 text-slate-600')}`}>{index+1}. {label}</li>)}</ol></section>
      <section className="no-print flex flex-wrap items-end gap-2 rounded-[2px] border border-slate-200 bg-white p-2"><label className="grid gap-1 text-[9px] font-bold uppercase">Pedido / cliente / produto<input className="h-[30px] w-64 rounded-[2px] border border-slate-300 px-2 text-xs normal-case" value={filtroBusca} onChange={e=>setFiltroBusca(e.target.value)} onKeyDown={e=>e.key==='Enter'&&void carregarPedidos()}/></label><label className="grid gap-1 text-[9px] font-bold uppercase">Status<select className="h-[30px] rounded-[2px] border border-slate-300 px-2 text-xs normal-case" value={filtroStatus} onChange={e=>setFiltroStatus(e.target.value)}><option value="TODOS">Todos</option><option value="ABERTO">Aberto</option><option value="EM_PRODUCAO">Em Produção</option><option value="PRONTO_FATURAR">Pronto para faturar</option><option value="FATURADO">Faturado</option><option value="CANCELADO">Cancelado</option></select></label><button className="h-[30px] rounded-[2px] bg-[#123B50] px-3 text-xs font-bold text-white" onClick={()=>void carregarPedidos()}>Atualizar</button><button className="h-[30px] rounded-[2px] border border-[#123B50] px-3 text-xs font-bold" onClick={()=>setNovoPvAberto(v=>!v)} disabled={!canEdit}>Novo pedido</button></section>
      {novoPvAberto&&<section className="no-print overflow-hidden rounded-[2px] border border-slate-200 bg-white">
  <div className="border-b border-slate-200 px-3 py-2"><h2 className="text-sm font-bold text-[#123B50]">Novo Pedido de Venda</h2><p className="text-[10px] text-slate-500">Campos vinculados à estrutura real de vendas do ERP.</p></div>
  <div role="tablist" aria-label="Seções do pedido" className="flex flex-wrap gap-1 border-b border-slate-200 p-2">
    {([{id:'geral',label:'Geral / Itens'},{id:'entrega',label:'Logística & Entrega'},{id:'fiscal',label:'Fiscal & Financeiro'}] as const).map(tab=><button key={tab.id} type="button" role="tab" aria-selected={abaNovoPedido===tab.id} onClick={()=>setAbaNovoPedido(tab.id)} className={`h-[30px] rounded-[2px] border px-3 text-[10px] font-bold uppercase ${abaNovoPedido===tab.id?'border-[#123B50] bg-[#123B50] text-white':'border-slate-300 bg-white text-[#123B50]'}`}>{tab.label}</button>)}
  </div>
  <div className="grid gap-2 p-3 md:grid-cols-3">
    {abaNovoPedido==='geral'&&<>
      <label className="grid gap-1 text-[9px] font-bold uppercase">Pedido do cliente<input className="h-[30px] rounded-[2px] border border-slate-300 px-2 text-xs normal-case" value={pvNumero} onChange={e=>setPvNumero(e.target.value)}/></label>
      <label className="grid gap-1 text-[9px] font-bold uppercase">Cliente<input className="h-[30px] rounded-[2px] border border-slate-300 px-2 text-xs normal-case" value={pvCliente} onChange={e=>setPvCliente(e.target.value)}/></label>
      <label className="grid gap-1 text-[9px] font-bold uppercase">Produto / código<input className="h-[30px] rounded-[2px] border border-slate-300 px-2 text-xs normal-case" value={pvProdutoCodigo} onChange={e=>setPvProdutoCodigo(e.target.value)}/></label>
      <label className="grid gap-1 text-[9px] font-bold uppercase">Quantidade<input className="h-[30px] rounded-[2px] border border-slate-300 px-2 text-xs" type="number" min="0" step="0.001" value={pvQuantidade} onChange={e=>setPvQuantidade(e.target.value)}/></label>
      <label className="grid gap-1 text-[9px] font-bold uppercase">Preço unitário (R$)<input className="h-[30px] rounded-[2px] border border-slate-300 px-2 text-xs" type="number" min="0" step="0.01" value={pvValorUnitario} onChange={e=>setPvValorUnitario(e.target.value)}/></label>
      <label className="grid gap-1 text-[9px] font-bold uppercase">Desconto do pedido (R$)<input className="h-[30px] rounded-[2px] border border-slate-300 px-2 text-xs" type="number" min="0" step="0.01" value={pvDesconto} onChange={e=>setPvDesconto(e.target.value)}/></label>
      <label className="grid gap-1 text-[9px] font-bold uppercase md:col-span-3">Observações internas<input className="h-[30px] rounded-[2px] border border-slate-300 px-2 text-xs normal-case" value={pvObservacoes} onChange={e=>setPvObservacoes(e.target.value)}/></label>
    </>}
    {abaNovoPedido==='entrega'&&<>
      <label className="grid gap-1 text-[9px] font-bold uppercase">Entrega prevista<input className="h-[30px] rounded-[2px] border border-slate-300 px-2 text-xs" type="date" value={pvDataEntrega} onChange={e=>setPvDataEntrega(e.target.value)}/></label>
      <label className="grid gap-1 text-[9px] font-bold uppercase">Modalidade de frete<select className="h-[30px] rounded-[2px] border border-slate-300 px-2 text-xs" value={pvModalidadeFrete} onChange={e=>setPvModalidadeFrete(e.target.value)}><option value="CIF">CIF</option><option value="FOB">FOB</option><option value="SEM_FRETE">Sem frete</option></select></label>
      <label className="grid gap-1 text-[9px] font-bold uppercase">Transportadora<select className="h-[30px] rounded-[2px] border border-slate-300 px-2 text-xs normal-case" value={pvTransportadora} onChange={e=>setPvTransportadora(e.target.value)}><option value="">Sem transportadora vinculada</option>{transportadoras.map(t=><option key={t.id} value={t.id}>{t.codigo} · {t.razao_social}</option>)}</select></label>
      <label className="grid gap-1 text-[9px] font-bold uppercase">Valor do frete (R$)<input className="h-[30px] rounded-[2px] border border-slate-300 px-2 text-xs" type="number" min="0" step="0.01" value={pvValorFrete} onChange={e=>setPvValorFrete(e.target.value)}/></label>
    </>}
    {abaNovoPedido==='fiscal'&&<>
      <label className="grid gap-1 text-[9px] font-bold uppercase">Via de entrada<select className="h-[30px] rounded-[2px] border border-slate-300 px-2 text-xs" value={pvViaEntrada} onChange={e=>setPvViaEntrada(e.target.value)}><option value="DIRETO">Direto</option><option value="ORCAMENTO">Orçamento</option><option value="EDI">EDI</option><option value="PORTAL">Portal</option></select></label>
      <label className="grid gap-1 text-[9px] font-bold uppercase">CFOP<input className="h-[30px] rounded-[2px] border border-slate-300 px-2 text-xs" value={pvCfop} onChange={e=>setPvCfop(e.target.value)} maxLength={10}/></label>
      <label className="grid gap-1 text-[9px] font-bold uppercase">Forma de pagamento<input className="h-[30px] rounded-[2px] border border-slate-300 px-2 text-xs normal-case" value={pvFormaPagamento} onChange={e=>setPvFormaPagamento(e.target.value)}/></label>
      <label className="grid gap-1 text-[9px] font-bold uppercase">Condição de pagamento<input className="h-[30px] rounded-[2px] border border-slate-300 px-2 text-xs normal-case" value={pvCondicaoPagamento} onChange={e=>setPvCondicaoPagamento(e.target.value)}/></label>
    </>}
    <button className="h-[30px] rounded-[2px] bg-[#123B50] px-3 text-xs font-bold text-white md:col-span-3" disabled={saving||!canEdit} onClick={()=>void salvarNovoPedidoVenda()}>{saving?'Salvando…':'Salvar pedido'}</button>
  </div>
</section>}
      <div className="grid gap-3 xl:grid-cols-[1.5fr_1fr]"><section className="overflow-hidden rounded-[2px] border border-slate-200 bg-white"><h2 className="border-b px-3 py-2 text-sm font-bold">Carteira de Pedidos de Venda {loading?'· carregando':''}</h2><div className="overflow-x-auto"><table className="w-full min-w-[780px] border-collapse text-xs"><thead className="bg-[#123B50] text-left text-white"><tr className="h-[30px]"><th className="px-2">Nº PV</th><th className="px-2">Cliente</th><th className="px-2">Produto</th><th className="px-2">Qtd.</th><th className="px-2">Entrega</th><th className="px-2">Total</th><th className="px-2">OP / NF-e</th><th className="px-2">Status</th></tr></thead><tbody>{pedidos.map(pv=><tr key={pv.id} onClick={()=>selecionarPedido(pv)} className={`h-[30px] cursor-pointer border-b ${selectedPedido?.id===pv.id?'bg-sky-50':'hover:bg-slate-50'}`}><td className="px-2 font-bold">{pv.numero_pv}</td><td className="px-2">{pv.cliente_nome}</td><td className="px-2">{pv.produto_codigo} · {pv.produto_descricao}</td><td className="px-2">{pv.quantidade_pedida}</td><td className="px-2">{pv.data_entrega_prevista??'—'}</td><td className="px-2">{formatBRL(pv.valor_total)}</td><td className="px-2">{pv.nota_fiscal_emitida?('NF '+pv.nota_fiscal_emitida):(pv.ordem_producao_gerada??'—')}</td><td className="px-2">{pv.status}</td></tr>)}</tbody></table>{!pedidos.length&&<p className="p-4 text-center text-xs">{loading?'Carregando pedidos…':'Nenhum pedido encontrado.'}</p>}</div></section>
      <section className="no-print rounded-[2px] border border-slate-200 bg-white p-3">
        <h2 className="mb-2 text-sm font-bold">Fluxos de PCP e Fiscal</h2>
        <p className="mb-2 text-xs">{selectedPedido ? 'PV ' + selectedPedido.numero_pv + ' · ' + selectedPedido.cliente_nome + ' · ' + formatBRL(selectedPedido.valor_total) : 'Selecione um pedido na tabela.'}</p>
        {selectedPedido && (
          <div className="space-y-2 text-xs">
            <p><strong>Condição:</strong> {selectedPedido.condicao_pagamento || '—'}</p>
            <p><strong>Frete:</strong> {selectedPedido.modalidade_frete || '—'} · {selectedPedido.transportadora || '—'} · {formatBRL(selectedPedido.valor_frete)}</p>
            <p><strong>Observações:</strong> {selectedPedido.observacoes || '—'}</p>
          </div>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className="h-[30px] rounded-[2px] border border-[#123B50] px-2 text-xs font-bold" onClick={abrirPcpDoPedido} disabled={!selectedPedido}>Abrir pedido no PCP</button>
          <button type="button" className="h-[30px] rounded-[2px] bg-[#123B50] px-2 text-xs font-bold text-white" onClick={abrirFiscalDoPedido} disabled={!selectedPedido}>Abrir emissão fiscal</button>
        </div>
      </section>
      </div>
      <section className="print-only"><header><strong>SYSNQRA ERP INDUSTRIAL</strong><h1>Pedido de Venda {selectedPedido?.numero_pv??''}</h1><p>Emitido em {new Date().toLocaleString('pt-BR')} · Status {selectedPedido?.status??'—'}</p></header>{selectedPedido&&<><p>Cliente: {selectedPedido.cliente_nome}</p><table className="print-table"><thead><tr><th>Produto</th><th>Quantidade</th><th>Entrega prevista</th><th>Preço unitário</th><th>Total</th></tr></thead><tbody><tr><td>{selectedPedido.produto_codigo} · {selectedPedido.produto_descricao}</td><td>{selectedPedido.quantidade_pedida}</td><td>{selectedPedido.data_entrega_prevista??'—'}</td><td>{formatBRL(selectedPedido.valor_unitario)}</td><td>{formatBRL(selectedPedido.valor_total)}</td></tr></tbody></table><p style={{textAlign:'right',fontWeight:700}}>Total: {formatBRL(selectedPedido.valor_total)}</p><footer style={{display:'flex',justifyContent:'space-around',marginTop:48}}><span>______________________<br/>Comercial</span><span>______________________<br/>Aprovação</span></footer></>}</section>
    </main>
  )
}

