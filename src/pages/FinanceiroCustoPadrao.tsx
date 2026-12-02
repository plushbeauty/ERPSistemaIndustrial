/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-02
 * @REVISAO: REV-FIN-CUSTO-PADRAO-MRP-REAL-20261202-01 — custo unitário por explosão MRP real, absorção de máquina, margem sobre venda e histórico.
 * @STATUS_APROVACAO: REVISÃO FUNCIONAL AUTORIZADA; rota independente preservada; sem alteração de schema ou RLS.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Calculator, FileSpreadsheet, Save, RefreshCw, Factory, PackageCheck, AlertTriangle } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import { fetchAllPages } from '../lib/supabasePagination'

type Product = {
  id: string
  codigo: string
  nome: string
  descricao: string | null
  custo_ultimo: number | null
  custo_fabricacao: number | null
  preco_venda: number | null
  margem_percentual: number | null
}
type Machine = { id: string; codigo: string; nome: string; custo_hora: number | null }
type Need = {
  id: string
  componente_id: string
  nivel: number
  quantidade_bruta: number
  necessidade_liquida: number
}
type Saved = {
  id: string
  created_at: string
  quantidade_base: number
  custo_total: number
  preco_venda: number
  margem_percentual: number
  produto_codigo: string
  produto_nome: string
}
const brl = (value: number) => Number(value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const qtyFmt = (value: number) => Number(value || 0).toLocaleString('pt-BR', { maximumFractionDigits: 4 })
const control = 'h-9 w-full rounded-md border border-[#CBD9E0] bg-white px-3 text-xs text-[#183B4D] outline-none transition focus:border-[#2D8DB8] focus:ring-2 focus:ring-[#2D8DB8]/15 disabled:cursor-not-allowed disabled:bg-[#F2F6F8]'
const label = 'mb-1 block text-[10px] font-bold uppercase tracking-wide text-[#526C79]'
const btn = 'inline-flex h-9 items-center justify-center gap-2 rounded-md border border-[#CBD9E0] bg-white px-3 text-xs font-semibold text-[#23495B] transition hover:bg-[#F1F7F9] disabled:cursor-not-allowed disabled:opacity-50'
const primary = 'inline-flex h-9 items-center justify-center gap-2 rounded-md bg-[#2D8DB8] px-4 text-xs font-bold text-white transition hover:bg-[#24799F] disabled:cursor-not-allowed disabled:opacity-50'

export default function FinanceiroCustoPadrao() {
  const [empresa, setEmpresa] = useState('')
  const [products, setProducts] = useState<Product[]>([])
  const [componentProducts, setComponentProducts] = useState<Product[]>([])
  const [machines, setMachines] = useState<Machine[]>([])
  const [expandedBomIds, setExpandedBomIds] = useState<string[]>([])
  const [productId, setProductId] = useState('')
  const [machineId, setMachineId] = useState('')
  const [qty, setQty] = useState('1')
  const [cycle, setCycle] = useState('')
  const [margin, setMargin] = useState('50')
  const [needs, setNeeds] = useState<Need[]>([])
  const [runId, setRunId] = useState('')
  const [saved, setSaved] = useState<Saved[]>([])
  const [loading, setLoading] = useState(true)
  const [calculating, setCalculating] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const requestSequence = useRef(0)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const tenant = await supabase.rpc('erp_current_empresa_id')
      if (tenant.error || !tenant.data) throw tenant.error ?? new Error('Empresa da sessão não identificada.')
      const company = String(tenant.data)
      setEmpresa(company)

      const [productRows, machineRows, historyRows] = await Promise.all([
        fetchAllPages<Product>((from, to) =>
          supabase.from('erp_produtos')
            .select('id,codigo,nome,descricao,custo_ultimo,custo_fabricacao,preco_venda,margem_percentual', { count: 'exact' })
            .eq('empresa_id', company).eq('ativo', true)
            .order('codigo', { ascending: true }).order('id', { ascending: true }).range(from, to)
        ),
        fetchAllPages<Machine>((from, to) =>
          supabase.from('erp_maquinas')
            .select('id,codigo,nome,custo_hora', { count: 'exact' })
            .eq('empresa_id', company).eq('ativo', true)
            .order('codigo', { ascending: true }).order('id', { ascending: true }).range(from, to)
        ),
        fetchAllPages<Saved>((from, to) =>
          supabase.from('erp_financeiro_custo_padrao')
            .select('id,created_at,quantidade_base,custo_total,preco_venda,margem_percentual,produto_codigo,produto_nome', { count: 'exact' })
            .eq('empresa_id', company)
            .order('created_at', { ascending: false }).order('id', { ascending: false }).range(from, to)
        )
      ])
      setProducts(productRows)
      setMachines(machineRows)
      setSaved(historyRows.slice(0, 12))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Falha ao carregar cadastros financeiros e industriais.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void load() }, [load])

  const product = products.find(item => item.id === productId)
  const machine = machines.find(item => item.id === machineId)
  const componentById = useMemo(() => new Map<string, Product>(componentProducts.map(item => [item.id, item] as const)), [componentProducts])
  const expandedSet = useMemo(() => new Set(expandedBomIds), [expandedBomIds])
  const leafNeeds = useMemo(() => needs.filter(item => !expandedSet.has(item.componente_id)), [needs, expandedSet])

  // erp_mrp_explodir grava quantidade_bruta já multiplicada por p_quantidade.
  // A conversão para custo unitário divide pela quantidade projetada uma única vez.
  // Subconjuntos com BOM ativa são exibidos, mas não somados como matéria-prima:
  // seus componentes de nível inferior já aparecem na explosão recursiva.
  const materialProjection = useMemo(() => leafNeeds.reduce((sum, need) => {
    const unitCost = Number(componentById.get(need.componente_id)?.custo_ultimo ?? 0)
    return sum + Number(need.quantidade_bruta || 0) * unitCost
  }, 0), [leafNeeds, componentById])

  const projectionQty = Number(qty)
  const validQuantity = Number.isFinite(projectionQty) && projectionQty > 0
  const materialUnit = validQuantity ? materialProjection / projectionQty : 0
  const cycleSeconds = Number(cycle)
  const validCycle = Number.isFinite(cycleSeconds) && cycleSeconds > 0
  const machineUnit = machine && validCycle ? Number(machine.custo_hora || 0) * cycleSeconds / 3600 : 0
  const validMachineRate = Boolean(machine && Number.isFinite(Number(machine.custo_hora)) && Number(machine.custo_hora) > 0)
  const fabricationUnit = Number(product?.custo_fabricacao || 0)
  const factoryUnit = materialUnit + fabricationUnit + machineUnit
  const marginValue = Number(margin)
  const validMargin = Number.isFinite(marginValue) && marginValue >= 0 && marginValue < 100
  // A margem informada é margem sobre o preço de venda, não markup sobre custo.
  const suggested = validMargin ? factoryUnit / (1 - marginValue / 100) : 0
  const missingCostNeeds = useMemo(() => leafNeeds.filter(need => {
    const component = componentById.get(need.componente_id)
    return !component || !Number.isFinite(Number(component.custo_ultimo)) || Number(component.custo_ultimo) <= 0
      || !Number.isFinite(Number(need.quantidade_bruta)) || Number(need.quantidade_bruta) <= 0
  }), [leafNeeds, componentById])
  const bomActive = Boolean(runId && needs.length && !calculating)
  const canSave = Boolean(product && machine && validMachineRate && bomActive && validQuantity && validCycle && validMargin
    && factoryUnit > 0 && missingCostNeeds.length === 0 && !saving && !loading)

  const calculate = useCallback(async (id: string, amount: string) => {
    const sequence = ++requestSequence.current
    const requestedQty = Number(amount)
    setNeeds([])
    setComponentProducts([])
    setExpandedBomIds([])
    setRunId('')
    setError('')
    setNotice('')

    if (!id) {
      setCalculating(false)
      return
    }
    if (!Number.isFinite(requestedQty) || requestedQty <= 0) {
      setCalculating(false)
      setError('Informe uma quantidade de projeção maior que zero.')
      return
    }
    if (!empresa) {
      setCalculating(false)
      return
    }

    setCalculating(true)
    try {
      const run = await supabase.rpc('erp_mrp_explodir', {
        p_produto_id: id,
        p_quantidade: requestedQty,
        p_demanda_ref: 'CUSTO_PADRAO'
      })
      if (run.error) throw run.error
      const currentRunId = String(run.data)
      if (!currentRunId || currentRunId === 'null') throw new Error('O MRP não retornou o identificador da explosão.')

      const rows = await fetchAllPages<Need>((from, to) =>
        supabase.from('erp_mrp_necessidades')
          .select('id,componente_id,nivel,quantidade_bruta,necessidade_liquida', { count: 'exact' })
          .eq('empresa_id', empresa).eq('run_id', currentRunId)
          .order('nivel', { ascending: true }).order('id', { ascending: true }).range(from, to)
      )
      if (sequence !== requestSequence.current) return

      if (!rows.length) {
        setRunId(currentRunId)
        setNotice('O MRP não retornou componentes. Verifique se há ficha técnica ativa e liberada para o produto selecionado.')
        return
      }

      const componentIds = [...new Set(rows.map(row => row.componente_id).filter(Boolean))]
      const [componentRows, activeFichas] = await Promise.all([
        fetchAllPages<Product>((from, to) =>
          supabase.from('erp_produtos')
            .select('id,codigo,nome,descricao,custo_ultimo,custo_fabricacao,preco_venda,margem_percentual', { count: 'exact' })
            .eq('empresa_id', empresa).in('id', componentIds)
            .order('codigo', { ascending: true }).order('id', { ascending: true }).range(from, to)
        ),
        fetchAllPages<{ id: string; produto_id: string }>((from, to) =>
          supabase.from('erp_fichas_tecnicas')
            .select('id,produto_id', { count: 'exact' })
            .eq('empresa_id', empresa).eq('ativa', true).in('produto_id', componentIds)
            .order('produto_id', { ascending: true }).order('id', { ascending: true }).range(from, to)
        )
      ])
      const activeFichaIds = activeFichas.map(row => row.id)
      const activeFichaItems = activeFichaIds.length ? await fetchAllPages<{ ficha_id: string }>((from, to) =>
        supabase.from('erp_ficha_itens')
          .select('ficha_id', { count: 'exact' })
          .eq('empresa_id', empresa).in('ficha_id', activeFichaIds)
          .order('ficha_id', { ascending: true }).range(from, to)
      ) : []
      if (sequence !== requestSequence.current) return
      const populatedFichaIds = new Set(activeFichaItems.map(row => row.ficha_id))
      setRunId(currentRunId)
      setNeeds(rows)
      setComponentProducts(componentRows)
      setExpandedBomIds([...new Set(activeFichas.filter(row => populatedFichaIds.has(row.id)).map(row => row.produto_id))])
      if (!componentRows.length) setError('A explosão MRP retornou componentes, mas nenhum cadastro de produto foi localizado na empresa atual.')
    } catch (cause) {
      if (sequence !== requestSequence.current) return
      setNeeds([])
      setComponentProducts([])
      setRunId('')
      setError(cause instanceof Error ? cause.message : 'Não foi possível consultar a explosão MRP real.')
    } finally {
      if (sequence === requestSequence.current) setCalculating(false)
    }
  }, [empresa])

  useEffect(() => {
    void calculate(productId, qty)
    return () => { requestSequence.current += 1 }
  }, [productId, qty, calculate])

  const save = async () => {
    if (!product) { setError('Selecione o produto alvo.'); return }
    if (!machine) { setError('Selecione a máquina ou centro de custo cadastrado.'); return }
    if (!validMachineRate) { setError('A máquina selecionada não possui custo_hora positivo cadastrado. Corrija o cadastro antes de gravar.'); return }
    if (!validQuantity) { setError('A quantidade projetada deve ser maior que zero.'); return }
    if (!validCycle) { setError('Informe o tempo de ciclo em segundos. O custo de máquina não pode ser presumido como zero.'); return }
    if (!validMargin) { setError('A margem deve estar entre 0% e menos de 100%.'); return }
    if (!bomActive || !needs.length) { setError('Aguarde uma explosão MRP real com componentes antes de salvar.'); return }
    if (missingCostNeeds.length) { setError('Gravação bloqueada: ' + missingCostNeeds.length + ' componente(s) de último nível sem custo_ultimo válido. Corrija o cadastro de custos dos insumos.'); return }
    if (!Number.isFinite(suggested) || suggested <= 0 || factoryUnit <= 0) { setError('O custo total ou preço sugerido não é válido.'); return }

    setSaving(true)
    setError('')
    setNotice('')
    try {
      const auth = await supabase.auth.getUser()
      if (auth.error) throw auth.error
      if (!auth.data.user) throw new Error('Sessão autenticada não encontrada.')

      const componentSnapshot = leafNeeds.map(need => {
        const component = componentById.get(need.componente_id)
        return {
          componente_id: need.componente_id,
          codigo: component?.codigo ?? '',
          nome: component?.nome ?? '',
          nivel: need.nivel,
          quantidade: Number(need.quantidade_bruta),
          custo_unitario: Number(component?.custo_ultimo ?? 0),
          subtotal: Number(need.quantidade_bruta) * Number(component?.custo_ultimo ?? 0)
        }
      })
      const payload = {
        empresa_id: empresa,
        produto_id: product.id,
        produto_codigo: product.codigo,
        produto_nome: product.nome,
        mrp_run_id: runId,
        maquina_id: machine.id,
        maquina_codigo: machine.codigo,
        quantidade_base: projectionQty,
        ciclo_segundos: cycleSeconds,
        margem_percentual: marginValue,
        custo_materiais: materialUnit,
        custo_fabricacao: fabricationUnit,
        custo_maquina: machineUnit,
        custo_total: factoryUnit,
        preco_venda: suggested,
        componentes: componentSnapshot,
        criado_por: auth.data.user.id
      }
      const inserted = await supabase.from('erp_financeiro_custo_padrao').insert(payload).select('id').single()
      if (inserted.error) throw inserted.error

      const update = await supabase.from('erp_produtos')
        .update({ preco_venda: suggested, margem_percentual: marginValue })
        .eq('id', product.id).eq('empresa_id', empresa).select('id')
      if (update.error) {
        setNotice('Histórico gravado (' + inserted.data.id + '), mas o preço do cadastro não foi alterado. Verifique a permissão financeiro.custo_padrao.editar. Detalhe: ' + update.error.message)
        await load()
        return
      }
      if (!update.data?.length) {
        setNotice('Histórico gravado (' + inserted.data.id + '), mas nenhuma linha do cadastro foi atualizada. Confira RLS e vínculo da empresa.')
        await load()
        return
      }

      setNotice('Preço padrão gravado e cadastro do produto atualizado. Custo unitário: ' + brl(factoryUnit) + ' · Preço sugerido: ' + brl(suggested) + ' · Margem sobre venda: ' + marginValue.toFixed(2).replace('.', ',') + '%.')
      await load()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Falha ao salvar custo padrão.')
    } finally {
      setSaving(false)
    }
  }

  const exportSheet = () => {
    if (!product) return
    const lines: Array<Array<string | number>> = [
      ['Componente / Insumo', 'Nível', 'Qtd. MRP', 'Custo Unitário', 'Subtotal', 'Tratamento'],
      ...needs.map(need => {
        const component = componentById.get(need.componente_id)
        const expanded = expandedSet.has(need.componente_id)
        const unit = Number(component?.custo_ultimo ?? 0)
        return [
          component ? component.codigo + ' - ' + component.nome : need.componente_id,
          need.nivel,
          need.quantidade_bruta,
          unit,
          expanded ? 0 : Number(need.quantidade_bruta) * unit,
          expanded ? 'Subconjunto explodido; não somado novamente' : 'Componente de último nível'
        ]
      }),
      [],
      ['Produto', product.codigo + ' - ' + product.nome],
      ['Máquina', machine ? machine.codigo + ' - ' + machine.nome : ''],
      ['Quantidade projetada', projectionQty],
      ['Custo matéria-prima unitário', materialUnit],
      ['Custo fabricação cadastrado', fabricationUnit],
      ['Custo máquina unitário', machineUnit],
      ['Custo fábrica total unitário', factoryUnit],
      ['Margem sobre venda (%)', validMargin ? marginValue : 'INVÁLIDA'],
      ['Preço sugerido unitário', suggested]
    ]
    const safeCell = (value: string | number) => {
      const raw = String(value ?? '')
      const safe = /^[=+@-]/.test(raw) && !/^-?\d+(\.\d+)?$/.test(raw) ? "'" + raw : raw
      return '"' + safe.replace(/"/g, '""') + '"'
    }
    const csv = '\ufeff' + lines.map(row => row.map(safeCell).join(';')).join('\r\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'engenharia-custo-padrao-' + product.codigo.replace(/[^a-zA-Z0-9_-]/g, '_') + '.csv'
    anchor.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <main className="min-h-full space-y-4 bg-[#F4FBFD] p-3 text-[#183B4D] sm:p-4" data-synqra-density="36px">
      <header className="flex min-h-10 flex-wrap items-center justify-between gap-3 rounded-md bg-[#123B50] px-3 py-2 text-white shadow-sm">
        <div className="min-w-0">
          <p className="text-[9px] font-bold uppercase tracking-[.13em] text-[#B9DDE8]">Financeiro › Engenharia de Custo Padrão</p>
          <h1 className="text-sm font-bold tracking-tight">Formação de Preço por Custo Absorvido & MRP</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button className={btn} type="button" onClick={exportSheet} disabled={!product || !needs.length}><FileSpreadsheet size={14} />Emitir planilha</button>
          <button className={primary} type="button" onClick={() => void save()} disabled={!canSave}><Save size={14} />{saving ? 'Salvando…' : 'Salvar preço'}</button>
        </div>
      </header>

      {error && <div role="alert" className="flex items-start gap-2 rounded-md border border-[#D65B61]/40 bg-[#FFF4F3] px-3 py-2 text-xs text-[#A53D45]"><AlertTriangle size={15} className="mt-0.5 shrink-0" />{error}</div>}
      {notice && <div role="status" className="rounded-md border border-[#3A9D78]/30 bg-[#EFF9F4] px-3 py-2 text-xs text-[#267653]">{notice}</div>}

      <section className="rounded-lg border border-[#D3E3EA] bg-white p-3 shadow-sm sm:p-4">
        <div className="mb-3 flex items-center gap-2"><Calculator size={15} className="text-[#2D8DB8]" /><h2 className="text-[11px] font-bold uppercase tracking-wide">Parâmetros de simulação e absorção</h2></div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(220px,1.8fr)_minmax(220px,1.8fr)_110px_140px_120px_40px]">
          <label><span className={label}>Produto alvo *</span><select className={control} value={productId} onChange={event => setProductId(event.target.value)} disabled={loading}><option value="">Digite ou selecione o código</option>{products.map(item => <option key={item.id} value={item.id}>{item.codigo} · {item.nome}</option>)}</select><span className="mt-1 block truncate text-[10px] text-[#6B818C]">{product?.descricao || product?.nome || 'Descrição carregada do cadastro.'}</span></label>
          <label><span className={label}>Máquina / centro de custo *</span><select className={control} value={machineId} onChange={event => setMachineId(event.target.value)} disabled={loading}><option value="">Selecione a máquina</option>{machines.map(item => <option key={item.id} value={item.id}>{item.codigo} · {item.nome}</option>)}</select><span className="mt-1 block text-[10px] text-[#6B818C]">{machine ? 'Custo/hora cadastrado: ' + brl(Number(machine.custo_hora || 0)) : 'Taxa hora carregada do cadastro.'}</span></label>
          <label><span className={label}>Qtd. projeção *</span><input className={control} type="number" min="0.0001" step="any" value={qty} onChange={event => setQty(event.target.value)} /></label>
          <label><span className={label}>Tempo ciclo/un (seg) *</span><input className={control} type="number" min="0.0001" step="0.01" value={cycle} onChange={event => setCycle(event.target.value)} placeholder="0,00" /></label>
          <label><span className={label}>Margem desejada % *</span><input className={control} type="number" min="0" max="99.9" step="0.1" value={margin} onChange={event => setMargin(event.target.value)} /></label>
          <button type="button" className={btn + ' self-end px-0'} onClick={() => void calculate(productId, qty)} disabled={!productId || calculating || loading} aria-label="Recalcular MRP"><RefreshCw size={14} /></button>
        </div>
      </section>

      <section className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.85fr)_minmax(320px,1fr)]">
        <article className="min-w-0 rounded-lg border border-[#D3E3EA] bg-white p-3 shadow-sm sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2"><PackageCheck size={15} className="text-[#2D8DB8]" /><h2 className="text-xs font-bold">1. Custo BOM teórico — explosão MRP real</h2></div>
            <span className={'rounded-full px-2.5 py-1 text-[10px] font-semibold ' + (bomActive ? 'bg-[#EAF7F0] text-[#287B58]' : 'bg-[#F0F4F6] text-[#637985]')}>{calculating ? 'MRP calculando…' : bomActive ? 'Ficha técnica / BOM ativa' : 'Aguardando BOM ativa'}</span>
          </div>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[560px] text-xs">
              <thead><tr className="h-8 border-b border-[#D3E3EA] bg-[#F4F8FA] text-left text-[10px] uppercase tracking-wide text-[#526C79]"><th className="px-3">Componente / insumo</th><th className="px-3">Nível</th><th className="px-3 text-right">Qtd. MRP</th><th className="px-3 text-right">Custo unit.</th><th className="px-3 text-right">Total</th></tr></thead>
              <tbody>
                {calculating ? <tr><td colSpan={5} className="h-20 text-center text-[#607987]">Explodindo estrutura MRP real…</td></tr>
                  : needs.length ? needs.map(need => {
                    const component = componentById.get(need.componente_id)
                    const expanded = expandedSet.has(need.componente_id)
                    const unit = Number(component?.custo_ultimo ?? 0)
                    return <tr key={need.id} className="h-9 border-b border-[#E8EFF2]">
                      <td className="px-3 font-medium">{component ? component.codigo + ' · ' + component.nome : 'Componente ' + need.componente_id.slice(0, 8)}</td>
                      <td className="px-3">{need.nivel}</td>
                      <td className="px-3 text-right tabular-nums">{qtyFmt(Number(need.quantidade_bruta))}</td>
                      <td className="px-3 text-right tabular-nums">{brl(unit)}</td>
                      <td className="px-3 text-right font-semibold tabular-nums">{expanded ? '—' : brl(Number(need.quantidade_bruta || 0) * unit)}</td>
                    </tr>
                  }) : <tr><td colSpan={5} className="h-24 px-3 text-center text-xs text-[#718792]">Selecione um produto com ficha técnica/BOM ativa.</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#D3E3EA] pt-3 text-xs"><span className="text-[#607987]">Total de materiais da projeção: <strong className="text-[#183B4D]">{brl(materialProjection)}</strong></span><span className="font-semibold text-[#183B4D]">Custo unitário: {brl(materialUnit)}</span></div>
          {missingCostNeeds.length > 0 && <p className="mt-2 rounded bg-[#FFF4F3] px-3 py-2 text-[11px] text-[#A53D45]">Gravação bloqueada: {missingCostNeeds.length} componente(s) de último nível sem custo unitário positivo.</p>}
          {expandedBomIds.length > 0 && <p className="mt-2 text-[10px] text-[#718792]">Subconjuntos com BOM ativa são exibidos para rastreabilidade, mas não são somados novamente; seus componentes inferiores compõem o custo material.</p>}
        </article>

        <article className="rounded-lg border border-[#D3E3EA] bg-white p-3 shadow-sm sm:p-4">
          <div className="mb-3 flex items-center gap-2"><Factory size={15} className="text-[#2D8DB8]" /><h2 className="text-xs font-bold">2. Engenharia do preço de venda</h2></div>
          <div className="space-y-0 text-xs">
            <div className="flex min-h-9 items-center justify-between gap-3 border-b border-[#E8EFF2] py-2"><span>(+) Custo matéria-prima BOM / un</span><strong className="tabular-nums">{brl(materialUnit)}</strong></div>
            <div className="flex min-h-9 items-center justify-between gap-3 border-b border-[#E8EFF2] py-2"><span>(+) Custo fabricação cadastrado / un</span><strong className="tabular-nums">{brl(fabricationUnit)}</strong></div>
            <div className="flex min-h-9 items-center justify-between gap-3 border-b border-[#E8EFF2] py-2"><span>(+) Custo hora/máquina / un</span><strong className="tabular-nums">{brl(machineUnit)}</strong></div>
            <div className="flex min-h-10 items-center justify-between gap-3 rounded-md bg-[#F0F6F8] px-3 py-2"><strong>(=) CUSTO FÁBRICA TOTAL / UN</strong><strong className="text-sm tabular-nums">{brl(factoryUnit)}</strong></div>
            <div className="flex min-h-9 items-center justify-between gap-3 py-2"><span>Margem sobre preço de venda</span><strong>{validMargin ? marginValue.toFixed(2).replace('.', ',') : 'Inválida'}%</strong></div>
          </div>
          <div className="mt-3 rounded-md border border-[#C7E2EA] bg-[#EFF8FB] p-3"><span className="block text-[10px] font-bold uppercase tracking-wide text-[#416D80]">(=) Preço sugerido por unidade</span><strong className="mt-1 block text-2xl font-bold tracking-tight text-[#176B91]">{brl(suggested)}</strong></div>
          <p className="mt-3 text-[10px] leading-relaxed text-[#637985]">Fórmula: custo unitário ÷ (1 − margem/100). O ciclo é obrigatório para não excluir silenciosamente o custo da máquina. A margem calculada é sobre a receita de venda, não markup.</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <div className="rounded border border-[#D3E3EA] p-2"><span className="block text-[9px] font-bold uppercase text-[#637985]">Preço praticado</span><strong className="text-sm">{brl(Number(product?.preco_venda || 0))}</strong></div>
            <div className="rounded border border-[#D3E3EA] p-2"><span className="block text-[9px] font-bold uppercase text-[#637985]">Margem atual cadastrada</span><strong className="text-sm">{Number(product?.margem_percentual || 0).toFixed(2).replace('.', ',')}%</strong></div>
          </div>
        </article>
      </section>

      <section className="rounded-lg border border-[#D3E3EA] bg-white p-3 shadow-sm sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-[11px] font-bold uppercase tracking-wide">3. Últimos preços padrão gravados</h2><p className="mt-1 text-[10px] text-[#718792]">Histórico persistido da empresa atual.</p></div><button type="button" className={btn} onClick={() => void load()} disabled={loading}><RefreshCw size={13} />Atualizar</button></div>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[600px] text-xs">
            <thead><tr className="h-8 border-b border-[#D3E3EA] text-left text-[10px] uppercase text-[#607987]"><th className="px-2">Data</th><th className="px-2">Produto</th><th className="px-2 text-right">Qtd.</th><th className="px-2 text-right">Custo unit.</th><th className="px-2 text-right">Margem</th><th className="px-2 text-right">Preço gravado</th></tr></thead>
            <tbody>{saved.map(row => <tr key={row.id} className="h-9 border-b border-[#E8EFF2]"><td className="px-2">{new Date(row.created_at).toLocaleString('pt-BR')}</td><td className="px-2">{row.produto_codigo} · {row.produto_nome}</td><td className="px-2 text-right">{qtyFmt(Number(row.quantidade_base))}</td><td className="px-2 text-right">{brl(Number(row.custo_total))}</td><td className="px-2 text-right">{Number(row.margem_percentual).toFixed(2).replace('.', ',')}%</td><td className="px-2 text-right font-semibold">{brl(Number(row.preco_venda))}</td></tr>)}
              {!saved.length && <tr><td colSpan={6} className="h-14 text-center text-[#718792]">Nenhum preço padrão gravado.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  )
}
