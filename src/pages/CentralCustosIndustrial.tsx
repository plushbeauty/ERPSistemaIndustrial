/**
 * @AUTOR: FernandoSchu
 * @DATA_REVISAO_APROVACAO: 2026-12-02
 * @REVISAO: REV-CENTRAL-CUSTOS-INDUSTRIAL-20261202-01
 * @STATUS_APROVACAO: REVISÃO FUNCIONAL E VISUAL AUTORIZADA PELO PROPRIETÁRIO
 * @CONTRATOS: erp_centros_custos, erp_custos_fixos, erp_custos_produtos
 * @GOVERNANCA: preserva schema, FKs, RLS e RPCs existentes; inativação lógica.
 */
import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle, Building2, Calculator, CheckCircle2, Factory, Filter,
  History, Pencil, Plus, RefreshCw, Save, X,
} from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import { fetchAllPages } from '../lib/supabasePagination'

type Center = {
  id: string
  codigo: string
  nome: string
  tipo: string
  parent_id: string | null
  ativo: boolean
  observacoes: string | null
}
type Fixed = {
  id: string
  centro_custo_id: string
  categoria: string
  descricao: string
  valor_mensal: number
  unidade_rateio: string
  percentual_rateio: number
  inicio_vigencia: string
  fim_vigencia: string | null
  ativo: boolean
  observacoes: string | null
  competencia: string | null
  recorrente: boolean
  base_rateio_tipo: string
  volume_base_mensal: number | null
}
type Product = {
  id: string
  codigo: string
  nome: string
  preco_venda: number | null
  custo_ultimo: number | null
  custo_medio: number | null
  ativo: boolean
  unidade_venda: string | null
}
type BomItem = { id: string; sku_insumo: string; qtd: number; unidade: string; custo_unitario: number }
type CostHistory = {
  id: string
  produto_id: string
  tipo_calculo: string
  materiais: number
  mao_obra: number
  maquinas: number
  energia: number
  custos_indiretos: number
  terceirizacao: number
  embalagem: number
  perdas_refugo: number
  custo_total: number
  quantidade_base: number
  preco_venda: number
  markup_percentual: number
  margem_valor: number
  margem_percentual: number
  created_at: string
  status_apuracao: string
}
type Tab = 'visao' | 'centros' | 'fixos' | 'produto'
type StatusFilter = 'todos' | 'ativos' | 'inativos'

const todayLocal = () => {
  const now = new Date()
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 10)
}
const monthLocal = () => todayLocal().slice(0, 7)
const money = (value: number | null | undefined) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(value || 0))
const numberValue = (value: string) => value.trim() === '' ? NaN : Number(value)
const unitKey = (value: string | null | undefined) => {
  const key = String(value || '').normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]/g, '')
  if (['UNIDADE', 'UND', 'UNID', 'UN', 'PC', 'PCS', 'PECA', 'PECAS'].includes(key)) return 'UN'
  if (['HORA', 'HORAS', 'HR', 'H'].includes(key)) return 'H'
  if (['QUILOGRAMA', 'QUILOGRAMAS', 'KGS'].includes(key)) return 'KG'
  return key
}
const dateInForce = (item: Fixed, date: string) =>
  item.ativo && item.inicio_vigencia <= date && (!item.fim_vigencia || item.fim_vigencia >= date)

const emptyCenter = {
  codigo: '', nome: '', tipo: 'OPERACIONAL', parent_id: '', observacoes: '',
}
const emptyFixed = {
  centro_custo_id: '', categoria: 'ENERGIA', descricao: '', valor_mensal: '0',
  unidade_rateio: 'UNIDADE', percentual_rateio: '100', inicio_vigencia: todayLocal(),
  fim_vigencia: '', competencia: monthLocal(), recorrente: true,
  base_rateio_tipo: 'VOLUME', volume_base_mensal: '', observacoes: '',
}
const emptyCalc = {
  produto: '', qtd: '1', mao: '0', maquina: '0', energia: '0', indireto: '0',
  terceirizacao: '0', embalagem: '0', perda: '0', markup: '20',
}

export default function CentralCustosIndustrial() {
  const [empresa, setEmpresa] = useState('')
  const [centers, setCenters] = useState<Center[]>([])
  const [fixed, setFixed] = useState<Fixed[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [history, setHistory] = useState<CostHistory[]>([])
  const [tab, setTab] = useState<Tab>('visao')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [centerForm, setCenterForm] = useState(emptyCenter)
  const [fixedForm, setFixedForm] = useState(emptyFixed)
  const [editingCenter, setEditingCenter] = useState<string | null>(null)
  const [editingFixed, setEditingFixed] = useState<string | null>(null)
  const [fixedFilter, setFixedFilter] = useState<StatusFilter>('todos')
  const [calc, setCalc] = useState(emptyCalc)
  const [technicalCost, setTechnicalCost] = useState(0)
  const [technicalCostCrossCheck, setTechnicalCostCrossCheck] = useState(0)
  const [technicalOperations, setTechnicalOperations] = useState(0)
  const [technicalLoading, setTechnicalLoading] = useState(false)
  const [technicalError, setTechnicalError] = useState('')
  const [bomItems, setBomItems] = useState<BomItem[]>([])
  const [bomLoading, setBomLoading] = useState(false)
  const [bomError, setBomError] = useState('')

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const context = await supabase.rpc('erp_current_empresa_id')
      if (context.error || !context.data) throw context.error ?? new Error('Empresa da sessão não identificada.')
      const empresaId = String(context.data)
      setEmpresa(empresaId)
      const [centerRows, fixedRows, productRows, costRows] = await Promise.all([
        fetchAllPages<Center>((from, to) =>
          supabase.from('erp_centros_custos')
            .select('id,empresa_id,codigo,nome,tipo,parent_id,ativo,observacoes,created_at,updated_at', { count: 'exact' })
            .eq('empresa_id', empresaId).order('codigo').order('id').range(from, to)),
        fetchAllPages<Fixed>((from, to) =>
          supabase.from('erp_custos_fixos')
            .select('id,empresa_id,centro_custo_id,categoria,descricao,valor_mensal,unidade_rateio,percentual_rateio,inicio_vigencia,fim_vigencia,ativo,observacoes,competencia,recorrente,base_rateio_tipo,volume_base_mensal,created_at,updated_at', { count: 'exact' })
            .eq('empresa_id', empresaId).order('descricao').order('id').range(from, to)),
        fetchAllPages<Product>((from, to) =>
          supabase.from('erp_produtos')
            .select('id,codigo,nome,preco_venda,custo_ultimo,custo_medio,ativo,unidade_venda', { count: 'exact' })
            .eq('empresa_id', empresaId).eq('ativo', true).order('codigo').order('id').range(from, to)),
        fetchAllPages<CostHistory>((from, to) =>
          supabase.from('erp_custos_produtos')
            .select('id,produto_id,tipo_calculo,materiais,mao_obra,maquinas,energia,custos_indiretos,terceirizacao,embalagem,perdas_refugo,custo_total,quantidade_base,preco_venda,markup_percentual,margem_valor,margem_percentual,created_at,status_apuracao', { count: 'exact' })
            .eq('empresa_id', empresaId)
            .order('created_at', { ascending: false })
            .order('id', { ascending: false })
            .range(from, to)),
      ])
      setCenters(centerRows)
      setFixed(fixedRows)
      setProducts(productRows)
      setHistory(costRows)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Falha ao carregar a Central de Custos.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void load() }, [])

  const selected = products.find(product => product.id === calc.produto)
  const bomMaterialUnit = useMemo(() => bomItems.reduce((sum, item) => sum + Number(item.qtd) * Number(item.custo_unitario), 0), [bomItems])
  const bomItemsMissingCost = useMemo(() => bomItems.filter(item => !Number.isFinite(Number(item.custo_unitario)) || Number(item.custo_unitario) <= 0 || Number(item.qtd) <= 0), [bomItems])
  const materialSource = bomItems.length > 0 ? 'BOM real — erp_pcp_bom_itens' : 'Custo cadastrado do produto — sem itens BOM'
  const activeFixed = useMemo(() => fixed.filter(item => dateInForce(item, todayLocal())), [fixed])
  const incompatibleRateio = useMemo(
    () => selected ? activeFixed.filter(item => unitKey(item.unidade_rateio) !== unitKey(selected.unidade_venda)) : [],
    [selected, activeFixed],
  )
  const invalidRateio = useMemo(
    () => activeFixed.filter(item => item.volume_base_mensal == null || !Number.isFinite(Number(item.volume_base_mensal)) || Number(item.volume_base_mensal) <= 0),
    [activeFixed],
  )
  const calculation = useMemo(() => {
    const quantity = numberValue(calc.qtd)
    const markup = numberValue(calc.markup)
    const materialUnit = bomItems.length > 0 ? bomMaterialUnit : Number(selected?.custo_ultimo || selected?.custo_medio || 0)
    const materials = materialUnit * quantity
    const labor = numberValue(calc.mao)
    const machinesManual = numberValue(calc.maquina)
    const machines = machinesManual + technicalCost
    const energy = numberValue(calc.energia)
    const indirect = numberValue(calc.indireto)
    const outsourcing = numberValue(calc.terceirizacao)
    const packaging = numberValue(calc.embalagem)
    const losses = numberValue(calc.perda)
    const values = [quantity, markup, materialUnit, labor, machinesManual, energy, indirect, outsourcing, packaging, losses]
    const inputsValid = values.every(Number.isFinite) && quantity > 0 && markup >= 0 &&
      materialUnit > 0 && bomItemsMissingCost.length === 0 && labor >= 0 && machinesManual >= 0 && energy >= 0 &&
      indirect >= 0 && outsourcing >= 0 && packaging >= 0 && losses >= 0
    const fixedAllocated = invalidRateio.length === 0
      ? activeFixed.reduce((sum, item) => {
          const monthlyAllocated = Number(item.valor_mensal) * Number(item.percentual_rateio) / 100
          return sum + (monthlyAllocated / Number(item.volume_base_mensal)) * quantity
        }, 0)
      : 0
    const manufacturing = materials + labor + machines + energy + indirect + outsourcing + packaging + losses
    const total = manufacturing + fixedAllocated
    const unitCost = inputsValid && invalidRateio.length === 0 && incompatibleRateio.length === 0 && bomItemsMissingCost.length === 0 ? total / quantity : null
    const suggestedUnitPrice = unitCost == null ? null : unitCost * (1 + markup / 100)
    const suggestedBatchRevenue = suggestedUnitPrice == null ? null : suggestedUnitPrice * quantity
    const suggestedMarginValue = suggestedBatchRevenue == null ? null : suggestedBatchRevenue - total
    const suggestedMarginPercent = suggestedBatchRevenue && suggestedMarginValue != null
      ? suggestedMarginValue / suggestedBatchRevenue * 100 : 0
    const practicedUnitPrice = Number(selected?.preco_venda || 0)
    const practicedMarginPercent = practicedUnitPrice > 0 && unitCost != null
      ? (practicedUnitPrice - unitCost) / practicedUnitPrice * 100 : null
    return {
      quantity, markup, materials, labor, machines, energy, indirect, outsourcing,
      packaging, losses, fixedAllocated, manufacturing, total, unitCost,
      suggestedUnitPrice, suggestedBatchRevenue, suggestedMarginValue,
      suggestedMarginPercent, practicedUnitPrice, practicedMarginPercent,
      inputsValid,
    }
  }, [calc, selected, technicalCost, activeFixed, invalidRateio, incompatibleRateio, bomItems, bomMaterialUnit, bomItemsMissingCost])

  useEffect(() => {
    let current = true
    async function loadTechnicalCost() {
      if (!calc.produto) {
        setTechnicalCost(0)
        setTechnicalCostCrossCheck(0)
        setTechnicalOperations(0)
        setTechnicalError('')
        setTechnicalLoading(false)
        return
      }
      setTechnicalLoading(true)
      setTechnicalError('')
      const [technical, industrial] = await Promise.all([
        supabase.rpc('erp_calcular_custo_tecnico', { p_produto_id: calc.produto }),
        supabase.rpc('erp_obter_custo_industrial_produto', { p_produto_id: calc.produto }),
      ])
      if (!current) return
      if (technical.error || industrial.error) {
        setTechnicalError(technical.error?.message || industrial.error?.message || 'Não foi possível consultar o custo técnico.')
        setTechnicalCost(0)
        setTechnicalCostCrossCheck(0)
        setTechnicalOperations(0)
      } else {
        const row = Array.isArray(technical.data) ? technical.data[0] : null
        setTechnicalCost(Number(row?.custo_tecnico ?? 0))
        setTechnicalOperations(Number(row?.operacoes ?? 0))
        setTechnicalCostCrossCheck(Number(industrial.data ?? 0))
      }
      setTechnicalLoading(false)
    }
    void loadTechnicalCost()
    return () => { current = false }
  }, [calc.produto])

  useEffect(() => {
    let current = true
    async function loadBomCost() {
      if (!calc.produto || !empresa) {
        setBomItems([])
        setBomError('')
        setBomLoading(false)
        return
      }
      setBomLoading(true)
      setBomItems([])
      setBomError('')
      const result = await supabase.from('erp_pcp_bom_itens')
        .select('id,sku_insumo,qtd,unidade,custo_unitario')
        .eq('empresa_id', empresa)
        .eq('produto_pai_id', calc.produto)
        .order('created_at', { ascending: true })
        .order('id', { ascending: true })
      if (!current) return
      if (result.error) {
        setBomItems([])
        setBomError(result.error.message)
      } else {
        setBomItems((result.data ?? []) as BomItem[])
      }
      setBomLoading(false)
    }
    void loadBomCost()
    return () => { current = false }
  }, [calc.produto, empresa])

  const fixedMonthlyTotal = activeFixed.reduce(
    (sum, item) => sum + Number(item.valor_mensal) * Number(item.percentual_rateio) / 100, 0,
  )
  const visibleFixed = fixed.filter(item =>
    fixedFilter === 'todos' || (fixedFilter === 'ativos' ? item.ativo : !item.ativo),
  )
  const selectedHistory = history.filter(row => row.produto_id === calc.produto).slice(0, 8)

  const showError = (text: string) => { setError(text); setMessage('') }
  const showMessage = (text: string) => { setMessage(text); setError('') }

  function hasCenterCycle(centerId: string, parentId: string | null) {
    let current = parentId
    const visited = new Set<string>([centerId])
    while (current) {
      if (visited.has(current)) return true
      visited.add(current)
      current = centers.find(item => item.id === current)?.parent_id ?? null
    }
    return false
  }

  async function saveCenter() {
    if (!empresa || !centerForm.codigo.trim() || !centerForm.nome.trim()) {
      showError('Informe código e nome do centro de custo.')
      return
    }
    const parentId = centerForm.parent_id || null
    if (editingCenter && hasCenterCycle(editingCenter, parentId)) {
      showError('A hierarquia escolhida cria um ciclo. Selecione outro centro superior.')
      return
    }
    setSaving(true)
    try {
      const payload = {
        empresa_id: empresa,
        codigo: centerForm.codigo.trim(),
        nome: centerForm.nome.trim(),
        tipo: centerForm.tipo,
        parent_id: parentId,
        observacoes: centerForm.observacoes.trim() || null,
      }
      const result = editingCenter
        ? await supabase.from('erp_centros_custos').update(payload).eq('empresa_id', empresa).eq('id', editingCenter).select('id').maybeSingle()
        : await supabase.from('erp_centros_custos').insert(payload).select('id').maybeSingle()
      if (result.error) throw result.error
      if (!result.data?.id) throw new Error('Nenhum centro foi confirmado pelo banco.')
      setCenterForm(emptyCenter)
      setEditingCenter(null)
      showMessage(editingCenter ? 'Centro de custo atualizado.' : 'Centro de custo criado.')
      await load()
    } catch (cause) {
      showError(cause instanceof Error ? cause.message : 'Falha ao salvar centro de custo.')
    } finally { setSaving(false) }
  }

  async function toggleCenter(item: Center) {
    if (!empresa) return
    setSaving(true)
    try {
      const result = await supabase.from('erp_centros_custos')
        .update({ ativo: !item.ativo }).eq('empresa_id', empresa).eq('id', item.id).select('id').maybeSingle()
      if (result.error) throw result.error
      if (!result.data?.id) throw new Error('Nenhuma alteração de status foi confirmada.')
      showMessage(item.ativo ? 'Centro inativado sem excluir o histórico.' : 'Centro reativado.')
      await load()
    } catch (cause) {
      showError(cause instanceof Error ? cause.message : 'Falha ao alterar status do centro.')
    } finally { setSaving(false) }
  }

  async function saveFixed() {
    if (!empresa || !fixedForm.centro_custo_id || !fixedForm.descricao.trim()) {
      showError('Informe centro de custo e descrição.')
      return
    }
    const monthly = numberValue(fixedForm.valor_mensal)
    const percentage = numberValue(fixedForm.percentual_rateio)
    const volume = numberValue(fixedForm.volume_base_mensal)
    if (!Number.isFinite(monthly) || monthly < 0) {
      showError('Valor mensal deve ser maior ou igual a zero.')
      return
    }
    if (!Number.isFinite(percentage) || percentage < 0 || percentage > 100) {
      showError('Percentual de rateio deve estar entre 0 e 100%.')
      return
    }
    if (!Number.isFinite(volume) || volume <= 0) {
      showError('Volume base mensal deve ser maior que zero. O custo fixo não será gravado.')
      return
    }
    if (!fixedForm.inicio_vigencia || (fixedForm.fim_vigencia && fixedForm.fim_vigencia < fixedForm.inicio_vigencia)) {
      showError('Informe uma vigência válida: o fim não pode anteceder o início.')
      return
    }
    const center = centers.find(item => item.id === fixedForm.centro_custo_id)
    if (!center || !center.ativo) {
      showError('O custo fixo deve estar vinculado a um centro de custo ativo.')
      return
    }
    setSaving(true)
    try {
      const payload = {
        empresa_id: empresa,
        centro_custo_id: fixedForm.centro_custo_id,
        categoria: fixedForm.categoria,
        descricao: fixedForm.descricao.trim(),
        valor_mensal: monthly,
        unidade_rateio: fixedForm.unidade_rateio,
        percentual_rateio: percentage,
        inicio_vigencia: fixedForm.inicio_vigencia,
        fim_vigencia: fixedForm.fim_vigencia || null,
        competencia: fixedForm.competencia || null,
        recorrente: fixedForm.recorrente,
        base_rateio_tipo: fixedForm.base_rateio_tipo,
        volume_base_mensal: volume,
        observacoes: fixedForm.observacoes.trim() || null,
      }
      const result = editingFixed
        ? await supabase.from('erp_custos_fixos').update(payload).eq('empresa_id', empresa).eq('id', editingFixed).select('id').maybeSingle()
        : await supabase.from('erp_custos_fixos').insert(payload).select('id').maybeSingle()
      if (result.error) throw result.error
      if (!result.data?.id) throw new Error('Nenhum custo fixo foi confirmado pelo banco.')
      setFixedForm({ ...emptyFixed, inicio_vigencia: todayLocal(), competencia: monthLocal() })
      setEditingFixed(null)
      showMessage(editingFixed ? 'Custo fixo atualizado.' : 'Custo fixo criado.')
      await load()
    } catch (cause) {
      showError(cause instanceof Error ? cause.message : 'Falha ao salvar custo fixo.')
    } finally { setSaving(false) }
  }

  async function toggleFixed(item: Fixed) {
    if (!empresa) return
    setSaving(true)
    try {
      const result = await supabase.from('erp_custos_fixos')
        .update({ ativo: !item.ativo }).eq('empresa_id', empresa).eq('id', item.id).select('id').maybeSingle()
      if (result.error) throw result.error
      if (!result.data?.id) throw new Error('Nenhuma alteração de status foi confirmada.')
      showMessage(item.ativo ? 'Custo fixo inativado; histórico preservado.' : 'Custo fixo reativado.')
      await load()
    } catch (cause) {
      showError(cause instanceof Error ? cause.message : 'Falha ao alterar custo fixo.')
    } finally { setSaving(false) }
  }

  async function saveCost() {
    if (!empresa || !selected) {
      showError('Selecione um produto para calcular.')
      return
    }
    if (bomLoading) {
      showError('Aguarde a consulta dos componentes da BOM antes de gravar.')
      return
    }
    if (bomItemsMissingCost.length > 0) {
      showError('Gravação bloqueada: existem componentes da BOM sem custo unitário válido. Corrija os custos dos insumos na Engenharia/BOM.')
      return
    }
    if (bomItems.length === 0 && Number(selected.custo_ultimo || selected.custo_medio || 0) <= 0) {
      showError('Produto sem BOM e sem custo_ultimo/custo_medio válido. Cadastre o custo real dos materiais antes de gravar.')
      return
    }
    if (!calculation.inputsValid) {
      showError('Revise quantidade, markup e custos. Quantidade deve ser maior que zero e os valores não podem ser negativos.')
      return
    }
    if (technicalError) {
      showError('O custo técnico não foi consultado. Corrija a consulta antes de gravar a apuração.')
      return
    }
    if (bomError) {
      showError('A consulta da BOM falhou. Corrija a consulta antes de gravar a apuração.')
      return
    }
    if (invalidRateio.length) {
      showError('Gravação bloqueada: existe custo fixo ativo vigente com volume_base_mensal inválido. Corrija a base de rateio.')
      return
    }
    if (incompatibleRateio.length) {
      showError('Gravação bloqueada: a unidade de rateio dos custos fixos vigentes precisa corresponder à unidade de venda do produto. Não há conversão automática entre unidades diferentes.')
      return
    }
    if (calculation.unitCost == null || calculation.suggestedUnitPrice == null || !Number.isFinite(calculation.total)) {
      showError('Não foi possível calcular um custo total válido.')
      return
    }
    setSaving(true)
    try {
      const practicedMargin = calculation.practicedUnitPrice > 0
        ? (calculation.practicedUnitPrice - calculation.unitCost) / calculation.practicedUnitPrice * 100
        : 0
      const summary = [
        'Apuração planejada pela Central de Custos Industrial.',
        'Materiais: ' + money(calculation.materials) + ' — origem: ' + materialSource + '.',
        'Custo técnico de operações consultado via RPC: ' + money(technicalCost) + ' (' + technicalOperations + ' operações).',
        'Custo de fabricação com absorção fixa: ' + money(calculation.total) + '.',
        'Custos fixos rateados: ' + money(calculation.fixedAllocated) + '.',
        'Custo total do lote: ' + money(calculation.total) + '.',
        'Preço sugerido unitário: ' + money(calculation.suggestedUnitPrice) + '.',
        'Preço praticado unitário na apuração: ' + money(calculation.practicedUnitPrice) + '.',
      ].join('\n')
      const payload = {
        empresa_id: empresa,
        produto_id: selected.id,
        tipo_calculo: 'PLANEJADO',
        materiais: calculation.materials,
        mao_obra: calculation.labor,
        maquinas: calculation.machines,
        energia: calculation.energy,
        custos_indiretos: calculation.indirect,
        terceirizacao: calculation.outsourcing,
        embalagem: calculation.packaging,
        perdas_refugo: calculation.losses,
        custo_fabricacao: calculation.total,
        custo_total: calculation.total,
        quantidade_base: calculation.quantity,
        preco_venda: calculation.suggestedUnitPrice,
        markup_percentual: calculation.markup,
        margem_valor: calculation.suggestedMarginValue ?? 0,
        margem_percentual: calculation.suggestedMarginPercent,
        receita_estimada: calculation.suggestedBatchRevenue ?? 0,
        status_apuracao: 'ABERTO',
        revisao_apuracao: 1,
        credito_moagem: 0,
        custos_fixos_rateados: calculation.fixedAllocated,
        base_rateio_aplicada: calculation.quantity,
        preco_praticado_epoca: calculation.practicedUnitPrice > 0 ? calculation.practicedUnitPrice : null,
        margem_praticada_percentual: calculation.practicedUnitPrice > 0 ? practicedMargin : null,
        observacoes: summary,
      }
      const result = await supabase.from('erp_custos_produtos').insert(payload).select('id').maybeSingle()
      if (result.error) throw result.error
      if (!result.data?.id) throw new Error('O banco não confirmou a gravação da apuração.')
      showMessage(
        'Apuração gravada com sucesso. Custo do lote: ' + money(calculation.total) +
        ' | Custo unitário: ' + money(calculation.unitCost) +
        ' | Preço sugerido unitário: ' + money(calculation.suggestedUnitPrice) +
        ' | Preço praticado: ' + money(calculation.practicedUnitPrice) +
        ' | Margem sugerida: ' + calculation.suggestedMarginPercent.toFixed(2) +
        '% | Margem praticada: ' + (calculation.practicedMarginPercent ?? 0).toFixed(2) + '%.',
      )
      await load()
    } catch (cause) {
      showError(cause instanceof Error ? cause.message : 'Falha ao gravar a apuração de custos.')
    } finally { setSaving(false) }
  }

  function editCenter(item: Center) {
    setEditingCenter(item.id)
    setCenterForm({
      codigo: item.codigo, nome: item.nome, tipo: item.tipo,
      parent_id: item.parent_id || '', observacoes: item.observacoes || '',
    })
    setTab('centros')
  }
  function editFixed(item: Fixed) {
    setEditingFixed(item.id)
    setFixedForm({
      centro_custo_id: item.centro_custo_id, categoria: item.categoria,
      descricao: item.descricao, valor_mensal: String(item.valor_mensal),
      unidade_rateio: item.unidade_rateio, percentual_rateio: String(item.percentual_rateio),
      inicio_vigencia: item.inicio_vigencia, fim_vigencia: item.fim_vigencia || '',
      competencia: item.competencia || '', recorrente: item.recorrente,
      base_rateio_tipo: item.base_rateio_tipo, volume_base_mensal: String(item.volume_base_mensal ?? ''),
      observacoes: item.observacoes || '',
    })
    setTab('fixos')
  }

  const inputClass = 'h-9 min-w-0 w-full rounded border border-[#C7D9E2] bg-white px-2 text-xs text-[#123B50] outline-none focus:border-[#2D8DB8] focus:ring-1 focus:ring-[#2D8DB8]'
  const labelClass = 'mb-1 block text-[10px] font-bold uppercase tracking-wide text-[#123B50]'
  const cardClass = 'rounded-md border border-[#D3E3EA] bg-white p-3 shadow-sm'
  const primaryButton = 'inline-flex h-9 items-center justify-center gap-1.5 rounded px-3 text-xs font-semibold text-white bg-[#2D8DB8] hover:bg-[#24799E] disabled:cursor-not-allowed disabled:opacity-50'
  const secondaryButton = 'inline-flex h-9 items-center justify-center gap-1.5 rounded border border-[#C7D9E2] bg-white px-3 text-xs font-semibold text-[#123B50] hover:bg-[#F4FBFD] disabled:opacity-50'
  const tabButton = (active: boolean) =>
    'h-9 rounded px-3 text-xs font-semibold ' + (active ? 'bg-[#123B50] text-white' : 'bg-white text-[#123B50] border border-[#D3E3EA] hover:bg-[#EAF5F8]')

  return (
    <main className="min-h-full w-full bg-[#F4FBFD] p-3 text-[#123B50] md:p-4">
      <header className="flex min-h-10 flex-wrap items-center justify-between gap-2 rounded-t-md bg-[#123B50] px-3 py-2 text-white">
        <div className="min-w-0">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#BFE5EF]">Financeiro • Controladoria industrial</div>
          <h1 className="text-sm font-bold leading-tight">Central de Custos Industrial</h1>
        </div>
        <button type="button" className={secondaryButton + ' border-white/30 bg-white/10 text-white hover:bg-white/20'} onClick={() => void load()} disabled={loading || saving}>
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Atualizar
        </button>
      </header>

      {(message || error) && (
        <div className={'mt-2 flex items-start gap-2 rounded border p-2 text-xs ' + (error ? 'border-[#D65B61] bg-[#FFF1F1] text-[#9F3038]' : 'border-[#3A9D78] bg-[#ECF8F1] text-[#246B50]')}>
          {error ? <AlertTriangle size={15} className="mt-0.5 shrink-0" /> : <CheckCircle2 size={15} className="mt-0.5 shrink-0" />}
          <span>{error || message}</span>
        </div>
      )}

      <nav className="my-3 flex flex-wrap gap-2" aria-label="Abas da Central de Custos">
        <button type="button" className={tabButton(tab === 'visao')} onClick={() => setTab('visao')}>Visão geral</button>
        <button type="button" className={tabButton(tab === 'centros')} onClick={() => setTab('centros')}>Centros de custo</button>
        <button type="button" className={tabButton(tab === 'fixos')} onClick={() => setTab('fixos')}>Custos fixos</button>
        <button type="button" className={tabButton(tab === 'produto')} onClick={() => setTab('produto')}>Custo do produto</button>
      </nav>

      {tab === 'visao' && (
        <section className="space-y-3">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
            <article className={cardClass}><div className="text-[10px] font-bold uppercase">Custos fixos vigentes rateados</div><strong className="mt-1 block text-lg tabular-nums">{money(fixedMonthlyTotal)}</strong></article>
            <article className={cardClass}><div className="text-[10px] font-bold uppercase">Centros ativos</div><strong className="mt-1 block text-lg tabular-nums">{centers.filter(item => item.ativo).length}</strong></article>
            <article className={cardClass}><div className="text-[10px] font-bold uppercase">Custos fixos ativos</div><strong className="mt-1 block text-lg tabular-nums">{activeFixed.length}</strong></article>
            <article className={cardClass}><div className="text-[10px] font-bold uppercase">Produtos disponíveis</div><strong className="mt-1 block text-lg tabular-nums">{products.length}</strong></article>
          </div>
          {invalidRateio.length > 0 && (
            <div className="flex gap-2 rounded border border-[#D65B61] bg-[#FFF1F1] p-3 text-xs text-[#9F3038]">
              <AlertTriangle size={16} className="shrink-0" />
              <div><strong>Rateio bloqueado.</strong> {invalidRateio.length} custo(s) fixo(s) vigente(s) possuem volume base mensal inválido. Corrija a base antes de gravar apurações.</div>
            </div>
          )}
          <div className="grid gap-3 lg:grid-cols-2">
            <article className={cardClass}>
              <div className="mb-2 flex items-center gap-2"><Building2 size={17} /><h2 className="text-xs font-bold">Estrutura de responsabilidade</h2></div>
              <p className="text-xs leading-5 text-[#456575]">Cadastre centros hierárquicos por área e mantenha o histórico por inativação lógica. Os registros são isolados pela empresa da sessão.</p>
            </article>
            <article className={cardClass}>
              <div className="mb-2 flex items-center gap-2"><Factory size={17} /><h2 className="text-xs font-bold">Formação do custo industrial</h2></div>
              <p className="text-xs leading-5 text-[#456575]">O custo do lote agrega materiais, mão de obra, operações técnicas, energia, indiretos, terceirização, embalagem, perdas e absorção proporcional dos custos fixos vigentes, exigindo unidade de rateio compatível com a unidade de venda do produto.</p>
            </article>
          </div>
        </section>
      )}

      {tab === 'centros' && (
        <section className={cardClass}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold">Cadastro e hierarquia de centros de custo</h2>
            {editingCenter && <button type="button" className={secondaryButton} onClick={() => { setEditingCenter(null); setCenterForm(emptyCenter) }}><X size={14} /> Cancelar edição</button>}
          </div>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-5">
            <label><span className={labelClass}>Código *</span><input className={inputClass} maxLength={40} value={centerForm.codigo} onChange={event => setCenterForm({ ...centerForm, codigo: event.target.value })} /></label>
            <label><span className={labelClass}>Nome *</span><input className={inputClass} maxLength={120} value={centerForm.nome} onChange={event => setCenterForm({ ...centerForm, nome: event.target.value })} /></label>
            <label><span className={labelClass}>Tipo</span><select className={inputClass} value={centerForm.tipo} onChange={event => setCenterForm({ ...centerForm, tipo: event.target.value })}><option>OPERACIONAL</option><option>ADMINISTRATIVO</option><option>VENDAS</option><option>PRODUCAO</option><option>QUALIDADE</option><option>LOGISTICA</option><option>MANUTENCAO</option></select></label>
            <label><span className={labelClass}>Centro superior</span><select className={inputClass} value={centerForm.parent_id} onChange={event => setCenterForm({ ...centerForm, parent_id: event.target.value })}><option value="">Sem centro superior</option>{centers.filter(item => item.ativo && item.id !== editingCenter).map(item => <option key={item.id} value={item.id}>{item.codigo} • {item.nome}</option>)}</select></label>
            <div className="flex items-end"><button type="button" className={primaryButton + ' w-full'} onClick={() => void saveCenter()} disabled={saving}><Save size={14} /> {editingCenter ? 'Salvar alterações' : 'Adicionar centro'}</button></div>
          </div>
          <label className="mt-2 block"><span className={labelClass}>Observações</span><textarea className="min-h-16 w-full rounded border border-[#C7D9E2] bg-white p-2 text-xs outline-none focus:border-[#2D8DB8]" value={centerForm.observacoes} maxLength={2000} onChange={event => setCenterForm({ ...centerForm, observacoes: event.target.value })} /></label>
          <div className="mt-4 overflow-x-auto rounded border border-[#D3E3EA]">
            <table className="w-full min-w-[680px] border-collapse text-left text-xs">
              <thead className="bg-[#123B50] text-white"><tr>{['Código','Centro','Superior','Tipo','Status','Ações'].map(label => <th key={label} className="px-2 py-2 font-semibold">{label}</th>)}</tr></thead>
              <tbody>{centers.map(item => <tr key={item.id} className="border-b border-[#E2EDF1] odd:bg-white even:bg-[#F4FBFD]">
                <td className="px-2 py-2 font-semibold">{item.codigo}</td><td className="px-2 py-2">{item.nome}</td>
                <td className="px-2 py-2">{centers.find(parent => parent.id === item.parent_id)?.nome || '—'}</td>
                <td className="px-2 py-2">{item.tipo}</td>
                <td className="px-2 py-2"><span className={item.ativo ? 'font-semibold text-[#287A58]' : 'font-semibold text-[#9A6A22]'}>{item.ativo ? 'Ativo' : 'Inativo'}</span></td>
                <td className="px-2 py-2"><div className="flex gap-1"><button type="button" className={secondaryButton + ' h-7 px-2'} onClick={() => editCenter(item)} disabled={saving}><Pencil size={12} /> Editar</button><button type="button" className={secondaryButton + ' h-7 px-2'} onClick={() => void toggleCenter(item)} disabled={saving}>{item.ativo ? 'Inativar' : 'Reativar'}</button></div></td>
              </tr>)}</tbody>
            </table>
            {centers.length === 0 && <p className="p-4 text-center text-xs text-[#587482]">Nenhum centro de custo cadastrado para esta empresa.</p>}
          </div>
        </section>
      )}

      {tab === 'fixos' && (
        <section className={cardClass}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold">Custos fixos e vigência</h2>
            {editingFixed && <button type="button" className={secondaryButton} onClick={() => { setEditingFixed(null); setFixedForm({ ...emptyFixed, inicio_vigencia: todayLocal(), competencia: monthLocal() }) }}><X size={14} /> Cancelar edição</button>}
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
            <label><span className={labelClass}>Centro de custo *</span><select className={inputClass} value={fixedForm.centro_custo_id} onChange={event => setFixedForm({ ...fixedForm, centro_custo_id: event.target.value })}><option value="">Selecione</option>{centers.filter(item => item.ativo).map(item => <option key={item.id} value={item.id}>{item.codigo} • {item.nome}</option>)}</select></label>
            <label><span className={labelClass}>Categoria *</span><select className={inputClass} value={fixedForm.categoria} onChange={event => setFixedForm({ ...fixedForm, categoria: event.target.value })}>{['AGUA','ENERGIA','TELEFONE','INTERNET','ALUGUEL','FOLHA','MANUTENCAO','SEGUROS','OUTROS'].map(value => <option key={value}>{value}</option>)}</select></label>
            <label><span className={labelClass}>Descrição *</span><input className={inputClass} maxLength={160} value={fixedForm.descricao} onChange={event => setFixedForm({ ...fixedForm, descricao: event.target.value })} /></label>
            <label><span className={labelClass}>Valor mensal (R$) *</span><input className={inputClass} type="number" min="0" step="0.01" value={fixedForm.valor_mensal} onChange={event => setFixedForm({ ...fixedForm, valor_mensal: event.target.value })} /></label>
            <label><span className={labelClass}>Percentual de rateio *</span><input className={inputClass} type="number" min="0" max="100" step="0.01" value={fixedForm.percentual_rateio} onChange={event => setFixedForm({ ...fixedForm, percentual_rateio: event.target.value })} /></label>
            <label><span className={labelClass}>Volume base mensal *</span><input className={inputClass} type="number" min="0.000001" step="0.000001" value={fixedForm.volume_base_mensal} onChange={event => setFixedForm({ ...fixedForm, volume_base_mensal: event.target.value })} placeholder="Ex.: unidades/mês" /></label>
            <label><span className={labelClass}>Tipo de base</span><select className={inputClass} value={fixedForm.base_rateio_tipo} onChange={event => setFixedForm({ ...fixedForm, base_rateio_tipo: event.target.value })}>{['VOLUME','PRODUCAO','UNIDADE','KG','HORAS','LOTE'].map(value => <option key={value}>{value}</option>)}</select></label>
            <label><span className={labelClass}>Unidade de rateio</span><select className={inputClass} value={fixedForm.unidade_rateio} onChange={event => setFixedForm({ ...fixedForm, unidade_rateio: event.target.value })}>{['UNIDADE','KG','HORA','LOTE','M3','KWH'].map(value => <option key={value}>{value}</option>)}</select></label>
            <label><span className={labelClass}>Competência</span><input className={inputClass} type="month" value={fixedForm.competencia} onChange={event => setFixedForm({ ...fixedForm, competencia: event.target.value })} /></label>
            <label><span className={labelClass}>Início da vigência *</span><input className={inputClass} type="date" value={fixedForm.inicio_vigencia} onChange={event => setFixedForm({ ...fixedForm, inicio_vigencia: event.target.value })} /></label>
            <label><span className={labelClass}>Fim da vigência</span><input className={inputClass} type="date" value={fixedForm.fim_vigencia} onChange={event => setFixedForm({ ...fixedForm, fim_vigencia: event.target.value })} /></label>
            <label className="flex items-center gap-2 pt-5 text-xs font-semibold"><input type="checkbox" checked={fixedForm.recorrente} onChange={event => setFixedForm({ ...fixedForm, recorrente: event.target.checked })} /> Recorrente</label>
            <div className="flex items-end"><button type="button" className={primaryButton + ' w-full'} onClick={() => void saveFixed()} disabled={saving}><Save size={14} /> {editingFixed ? 'Salvar alterações' : 'Adicionar custo fixo'}</button></div>
          </div>
          <label className="mt-2 block"><span className={labelClass}>Observações</span><textarea className="min-h-16 w-full rounded border border-[#C7D9E2] bg-white p-2 text-xs outline-none focus:border-[#2D8DB8]" value={fixedForm.observacoes} maxLength={2000} onChange={event => setFixedForm({ ...fixedForm, observacoes: event.target.value })} /></label>
          <div className="my-3 flex flex-wrap items-center gap-2">
            <Filter size={14} />
            <span className="text-[10px] font-bold uppercase">Exibir</span>
            <select className={inputClass + ' w-36'} value={fixedFilter} onChange={event => setFixedFilter(event.target.value as StatusFilter)}><option value="todos">Todos</option><option value="ativos">Ativos</option><option value="inativos">Inativos</option></select>
            <span className="text-xs text-[#587482]">{visibleFixed.length} registro(s)</span>
          </div>
          <div className="overflow-x-auto rounded border border-[#D3E3EA]">
            <table className="w-full min-w-[1050px] border-collapse text-left text-xs">
              <thead className="bg-[#123B50] text-white"><tr>{['Categoria / descrição','Centro','Mensal','Rateio','Volume base','Vigência','Competência','Status','Ações'].map(label => <th key={label} className="px-2 py-2 font-semibold">{label}</th>)}</tr></thead>
              <tbody>{visibleFixed.map(item => <tr key={item.id} className="border-b border-[#E2EDF1] odd:bg-white even:bg-[#F4FBFD]">
                <td className="px-2 py-2"><strong>{item.categoria}</strong><div className="text-[#587482]">{item.descricao}</div></td>
                <td className="px-2 py-2">{centers.find(center => center.id === item.centro_custo_id)?.nome || '—'}</td>
                <td className="px-2 py-2 tabular-nums">{money(item.valor_mensal)}</td><td className="px-2 py-2">{Number(item.percentual_rateio)}%</td>
                <td className="px-2 py-2">{item.volume_base_mensal ?? 'Inválido'} {item.unidade_rateio}</td>
                <td className="px-2 py-2">{item.inicio_vigencia} → {item.fim_vigencia || 'sem fim'}</td><td className="px-2 py-2">{item.competencia || '—'}</td>
                <td className="px-2 py-2">{item.ativo ? 'Ativo' : 'Inativo'}</td>
                <td className="px-2 py-2"><div className="flex gap-1"><button type="button" className={secondaryButton + ' h-7 px-2'} onClick={() => editFixed(item)} disabled={saving}><Pencil size={12} /> Editar</button><button type="button" className={secondaryButton + ' h-7 px-2'} onClick={() => void toggleFixed(item)} disabled={saving}>{item.ativo ? 'Inativar' : 'Reativar'}</button></div></td>
              </tr>)}</tbody>
            </table>
            {visibleFixed.length === 0 && <p className="p-4 text-center text-xs text-[#587482]">Nenhum custo fixo encontrado para o filtro.</p>}
          </div>
        </section>
      )}

      {tab === 'produto' && (
        <section className="space-y-3">
          <article className={cardClass}>
            <h2 className="mb-3 flex items-center gap-2 text-sm font-bold"><Calculator size={16} /> Formação de custo e preço</h2>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
              <label className="sm:col-span-2"><span className={labelClass}>Produto *</span><select className={inputClass} value={calc.produto} onChange={event => setCalc({ ...calc, produto: event.target.value })}><option value="">Selecione um produto</option>{products.map(product => <option key={product.id} value={product.id}>{product.codigo} • {product.nome}</option>)}</select></label>
              <label><span className={labelClass}>Quantidade base do lote *</span><input className={inputClass} type="number" min="0.000001" step="0.000001" value={calc.qtd} onChange={event => setCalc({ ...calc, qtd: event.target.value })} /></label>
              <label><span className={labelClass}>Markup sobre custo (%)</span><input className={inputClass} type="number" min="0" step="0.01" value={calc.markup} onChange={event => setCalc({ ...calc, markup: event.target.value })} /></label>
              <label><span className={labelClass}>Mão de obra do lote (R$)</span><input className={inputClass} type="number" min="0" step="0.01" value={calc.mao} onChange={event => setCalc({ ...calc, mao: event.target.value })} /></label>
              <label><span className={labelClass}>Máquinas adicionais (R$)</span><input className={inputClass} type="number" min="0" step="0.01" value={calc.maquina} onChange={event => setCalc({ ...calc, maquina: event.target.value })} /></label>
              <label><span className={labelClass}>Energia do lote (R$)</span><input className={inputClass} type="number" min="0" step="0.01" value={calc.energia} onChange={event => setCalc({ ...calc, energia: event.target.value })} /></label>
              <label><span className={labelClass}>Indiretos adicionais (R$)</span><input className={inputClass} type="number" min="0" step="0.01" value={calc.indireto} onChange={event => setCalc({ ...calc, indireto: event.target.value })} /></label>
              <label><span className={labelClass}>Terceirização do lote (R$)</span><input className={inputClass} type="number" min="0" step="0.01" value={calc.terceirizacao} onChange={event => setCalc({ ...calc, terceirizacao: event.target.value })} /></label>
              <label><span className={labelClass}>Embalagem do lote (R$)</span><input className={inputClass} type="number" min="0" step="0.01" value={calc.embalagem} onChange={event => setCalc({ ...calc, embalagem: event.target.value })} /></label>
              <label><span className={labelClass}>Perdas / refugo do lote (R$)</span><input className={inputClass} type="number" min="0" step="0.01" value={calc.perda} onChange={event => setCalc({ ...calc, perda: event.target.value })} /></label>
            </div>
          </article>

          {selected && (
            <article className={cardClass}>
              <div className="mb-2 flex items-center justify-between gap-2"><h3 className="text-xs font-bold">Engenharia — materiais da BOM</h3><span className="text-[10px] text-[#587482]">{bomLoading ? 'Consultando BOM…' : bomItems.length + ' componente(s)'}</span></div>
              {bomError ? <p className="rounded bg-[#FFF1F1] p-2 text-xs text-[#9F3038]">{bomError}</p> : (
                <>
                  <div className="mb-2 flex items-center justify-between rounded bg-[#F4FBFD] p-2 text-xs"><span className="font-semibold">{materialSource}</span><strong>{money(bomItems.length > 0 ? bomMaterialUnit : Number(selected.custo_ultimo || selected.custo_medio || 0))} / unidade</strong></div>
                  {bomItems.length > 0 ? (
                    <div className="overflow-x-auto rounded border border-[#D3E3EA]">
                      <table className="w-full min-w-[540px] border-collapse text-left text-xs">
                        <thead className="bg-[#123B50] text-white"><tr>{['Insumo','Quantidade','Unidade','Custo unitário','Custo componente'].map(label => <th key={label} className="px-2 py-2">{label}</th>)}</tr></thead>
                        <tbody>{bomItems.map(item => <tr key={item.id} className="border-b border-[#E2EDF1] odd:bg-white even:bg-[#F4FBFD]"><td className="px-2 py-2">{item.sku_insumo}</td><td className="px-2 py-2">{Number(item.qtd).toLocaleString('pt-BR')}</td><td className="px-2 py-2">{item.unidade}</td><td className="px-2 py-2">{money(item.custo_unitario)}</td><td className="px-2 py-2">{money(Number(item.qtd) * Number(item.custo_unitario))}</td></tr>)}</tbody>
                      </table>
                    </div>
                  ) : <p className="text-[10px] text-[#9A6A22]">BOM sem componentes cadastrados. A tela usa custo_ultimo ou custo_medio do cadastro do produto; se ambos forem zero, a gravação fica bloqueada.</p>}
                </>
              )}
            </article>
          )}

          {selected && bomItemsMissingCost.length > 0 && (
            <div className="flex gap-2 rounded border border-[#D65B61] bg-[#FFF1F1] p-3 text-xs text-[#9F3038]">
              <AlertTriangle size={16} className="shrink-0" />
              <div><strong>BOM com custo incompleto.</strong> {bomItemsMissingCost.length} componente(s) sem custo unitário válido; a gravação da apuração está bloqueada.</div>
            </div>
          )}
          {selected && (
            <article className={cardClass}>
              <div className="mb-2 flex items-center justify-between gap-2"><h3 className="text-xs font-bold">Engenharia — custo técnico das operações</h3><span className="text-[10px] text-[#587482]">{technicalLoading ? 'Consultando RPCs…' : technicalOperations + ' operação(ões)'}</span></div>
              {technicalError ? <p className="rounded bg-[#FFF1F1] p-2 text-xs text-[#9F3038]">{technicalError}</p> : <div className="grid gap-2 sm:grid-cols-2">
                <div className="rounded bg-[#F4FBFD] p-2"><span className={labelClass}>Custo técnico via erp_calcular_custo_tecnico</span><strong className="text-sm">{money(technicalCost)}</strong></div>
                <div className="rounded bg-[#F4FBFD] p-2"><span className={labelClass}>Conferência via erp_obter_custo_industrial_produto</span><strong className="text-sm">{money(technicalCostCrossCheck)}</strong></div>
              </div>}
              {!technicalLoading && !technicalError && Math.abs(technicalCost - technicalCostCrossCheck) > 0.02 && <p className="mt-2 text-xs font-semibold text-[#9A6A22]">Atenção: as RPCs retornaram valores diferentes. Confira a ficha de processo antes de aprovar o custo.</p>}
              <p className="mt-2 text-[10px] text-[#587482]">O retorno atual das RPCs representa operações da ficha de processo e custo-hora de máquinas; não representa o custo de materiais da BOM. O valor é incorporado uma única vez em Máquinas.</p>
            </article>
          )}

          {invalidRateio.length > 0 && (
            <div className="flex gap-2 rounded border border-[#D65B61] bg-[#FFF1F1] p-3 text-xs text-[#9F3038]">
              <AlertTriangle size={16} className="shrink-0" />
              <div><strong>Não é possível concluir a absorção dos custos fixos.</strong> Corrija volume_base_mensal maior que zero nos registros ativos vigentes: {invalidRateio.map(item => item.descricao).join(', ')}.</div>
            </div>
          )}

          <div className="grid gap-3 xl:grid-cols-2">
            <article className={cardClass}>
              <h3 className="mb-2 text-xs font-bold">Composição do lote</h3>
              <dl className="space-y-1 text-xs">
                <div className="flex justify-between gap-2"><dt>Materiais (BOM ou custo cadastrado × quantidade)</dt><dd className="font-semibold tabular-nums">{money(calculation.materials)}</dd></div>
                <div className="flex justify-between gap-2"><dt>Mão de obra</dt><dd className="font-semibold tabular-nums">{money(calculation.labor)}</dd></div>
                <div className="flex justify-between gap-2"><dt>Máquinas + custo técnico de operações</dt><dd className="font-semibold tabular-nums">{money(calculation.machines)}</dd></div>
                <div className="flex justify-between gap-2"><dt>Energia</dt><dd className="font-semibold tabular-nums">{money(calculation.energy)}</dd></div>
                <div className="flex justify-between gap-2"><dt>Indiretos adicionais</dt><dd className="font-semibold tabular-nums">{money(calculation.indirect)}</dd></div>
                <div className="flex justify-between gap-2"><dt>Terceirização</dt><dd className="font-semibold tabular-nums">{money(calculation.outsourcing)}</dd></div>
                <div className="flex justify-between gap-2"><dt>Embalagem</dt><dd className="font-semibold tabular-nums">{money(calculation.packaging)}</dd></div>
                <div className="flex justify-between gap-2"><dt>Perdas / refugo</dt><dd className="font-semibold tabular-nums">{money(calculation.losses)}</dd></div>
                <div className="flex justify-between gap-2 border-t border-[#D3E3EA] pt-1"><dt>Fabricação antes dos fixos</dt><dd className="font-bold tabular-nums">{money(calculation.manufacturing)}</dd></div>
                <div className="flex justify-between gap-2"><dt>Fixos absorvidos proporcionalmente</dt><dd className="font-semibold tabular-nums">{invalidRateio.length ? 'Bloqueado' : money(calculation.fixedAllocated)}</dd></div>
                <div className="flex justify-between gap-2 border-t border-[#123B50] pt-1 text-sm"><dt className="font-bold">Custo total do lote</dt><dd className="font-bold tabular-nums">{invalidRateio.length ? '—' : money(calculation.total)}</dd></div>
              </dl>
            </article>
            <article className={cardClass}>
              <h3 className="mb-2 text-xs font-bold">Confronto unitário — apurado × sugerido × praticado</h3>
              <div className="grid gap-2 sm:grid-cols-3">
                <div className="rounded border border-[#D3E3EA] bg-[#F4FBFD] p-2"><span className={labelClass}>Custo unitário apurado</span><strong className="block text-base tabular-nums">{calculation.unitCost == null ? '—' : money(calculation.unitCost)}</strong></div>
                <div className="rounded border border-[#B7D9E5] bg-[#EFF8FB] p-2"><span className={labelClass}>Preço sugerido unitário</span><strong className="block text-base tabular-nums">{calculation.suggestedUnitPrice == null ? '—' : money(calculation.suggestedUnitPrice)}</strong></div>
                <div className="rounded border border-[#D3E3EA] bg-white p-2"><span className={labelClass}>Preço praticado</span><strong className="block text-base tabular-nums">{money(calculation.practicedUnitPrice)}</strong></div>
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <div className="rounded bg-[#F4FBFD] p-2"><span className={labelClass}>Margem sugerida sobre venda</span><strong className="text-sm">{calculation.suggestedMarginPercent.toFixed(2)}%</strong><p className="text-[10px] text-[#587482]">Markup {calculation.markup.toFixed(2)}% sobre custo</p></div>
                <div className="rounded bg-[#F4FBFD] p-2"><span className={labelClass}>Margem real praticada sobre venda</span><strong className="text-sm">{calculation.practicedMarginPercent == null ? 'Sem preço praticado' : calculation.practicedMarginPercent.toFixed(2) + '%'}</strong></div>
              </div>
              <p className="mt-2 text-[10px] text-[#587482]">Preço sugerido unitário = custo unitário × (1 + markup%). Receita estimada do lote = preço sugerido unitário × quantidade.</p>
              <button type="button" className={primaryButton + ' mt-3 w-full'} onClick={() => void saveCost()} disabled={saving || !selected || technicalLoading || bomLoading || Boolean(technicalError) || Boolean(bomError) || invalidRateio.length > 0 || incompatibleRateio.length > 0 || bomItemsMissingCost.length > 0 || !calculation.inputsValid}>
                <Calculator size={14} /> {saving ? 'Gravando…' : 'Gravar apuração planejada'}
              </button>
            </article>
          </div>

          <article className={cardClass}>
            <h3 className="mb-2 flex items-center gap-2 text-xs font-bold"><History size={15} /> Histórico de apurações do produto</h3>
            <div className="overflow-x-auto rounded border border-[#D3E3EA]">
              <table className="w-full min-w-[820px] border-collapse text-left text-xs">
                <thead className="bg-[#123B50] text-white"><tr>{['Data','Tipo','Quantidade','Custo total','Preço unitário','Markup','Status'].map(label => <th key={label} className="px-2 py-2">{label}</th>)}</tr></thead>
                <tbody>{selectedHistory.map(row => <tr key={row.id} className="border-b border-[#E2EDF1] odd:bg-white even:bg-[#F4FBFD]">
                  <td className="px-2 py-2">{new Date(row.created_at).toLocaleString('pt-BR')}</td><td className="px-2 py-2">{row.tipo_calculo}</td><td className="px-2 py-2">{Number(row.quantidade_base).toLocaleString('pt-BR')}</td><td className="px-2 py-2">{money(row.custo_total)}</td><td className="px-2 py-2">{money(row.preco_venda)}</td><td className="px-2 py-2">{Number(row.markup_percentual).toFixed(2)}%</td><td className="px-2 py-2">{row.status_apuracao}</td>
                </tr>)}</tbody>
              </table>
              {calc.produto && selectedHistory.length === 0 && <p className="p-3 text-center text-xs text-[#587482]">Ainda não há apurações para este produto.</p>}
            </div>
          </article>
        </section>
      )}
    </main>
  )
}
