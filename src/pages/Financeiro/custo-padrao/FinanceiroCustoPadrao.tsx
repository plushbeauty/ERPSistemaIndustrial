import { useCallback, useEffect, useMemo, useState, type CSSProperties } from 'react'
import { Calculator, FileSpreadsheet, Save, RefreshCw, Factory, PackageCheck } from 'lucide-react'
import { fetchAllPages } from '../../../lib/supabasePagination'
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

function FinanceiroCustoPadraoBOM() {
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


/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-11-10
 * @REVISAO: REV-FIN-CUSTO-PADRAO-ENGENHARIA-20261110-01 — custo absorvido com MRP real, ciclo de máquina, preço sugerido e histórico persistido.
 * @STATUS_APROVACAO: IMPLEMENTAÇÃO AUTORIZADA PELO PROPRIETÁRIO EM 2026-11-10; manifesto e gates oficiais preservados.
 */

type MRPProduct = { id:string; codigo:string; nome:string; descricao:string|null; custo_ultimo:number; custo_fabricacao:number; preco_venda:number; margem_percentual:number }
type MRPMachine = { id:string; codigo:string; nome:string; custo_hora:number }
type MRPNeed = { id:string; componente_id:string; quantidade_bruta:number; necessidade_liquida:number }
type MRPSaved = { id:string; created_at:string; quantidade_base:number; custo_total:number; preco_venda:number; margem_percentual:number; produto_codigo:string; produto_nome:string }
const mrpBrl=(v:number)=>Number(v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
const mrpQtyFmt=(v:number)=>Number(v||0).toLocaleString('pt-BR',{maximumFractionDigits:4})
const mrpControl='h-10 w-full rounded-md border border-[#CBD9E0] bg-white px-3 text-sm text-[#183B4D] outline-none transition focus:border-[#2D8DB8] focus:ring-2 focus:ring-[#2D8DB8]/15'
const mrpLabel='mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-[#526C79]'
const mrpBtn='inline-flex h-10 items-center justify-center gap-2 rounded-md border border-[#CBD9E0] bg-white px-4 text-xs font-semibold text-[#23495B] transition hover:bg-[#F1F7F9] disabled:cursor-not-allowed disabled:opacity-50'
const mrpPrimary='inline-flex h-10 items-center justify-center gap-2 rounded-md bg-[#176B91] px-4 text-xs font-semibold text-white transition hover:bg-[#125A7B] disabled:cursor-not-allowed disabled:opacity-50'
function FinanceiroCustoPadraoMRP(){
 const [empresa,setEmpresa]=useState(''),[products,setProducts]=useState<MRPProduct[]>([]),[machines,setMachines]=useState<MRPMachine[]>([])
 const [productId,setProductId]=useState(''),[machineId,setMachineId]=useState(''),[qty,setQty]=useState('1'),[cycle,setCycle]=useState(''),[margin,setMargin]=useState('50')
 const [needs,setNeeds]=useState<MRPNeed[]>([]),[runId,setRunId]=useState(''),[saved,setSaved]=useState<MRPSaved[]>([])
 const [loading,setLoading]=useState(true),[calculating,setCalculating]=useState(false),[saving,setSaving]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('')
 const load=useCallback(async()=>{
  setLoading(true);setError('')
  try{
   const tenant=await supabase.rpc('erp_current_empresa_id');if(tenant.error||!tenant.data)throw tenant.error??new Error('Empresa da sessão não identificada.')
   const company=String(tenant.data);setEmpresa(company)
   const [p,m,h]=await Promise.all([
    fetchAllPages<MRPProduct>((from,to)=>supabase.from('erp_produtos').select('id,codigo,nome,descricao,custo_ultimo,custo_fabricacao,preco_venda,margem_percentual',{count:'exact'}).eq('empresa_id',company).eq('ativo',true).order('codigo').order('id').range(from,to)),
    supabase.from('erp_maquinas').select('id,codigo,nome,custo_hora').eq('empresa_id',company).eq('ativo',true).order('codigo'),
    supabase.from('erp_financeiro_custo_padrao').select('id,created_at,quantidade_base,custo_total,preco_venda,margem_percentual,produto_codigo,produto_nome').eq('empresa_id',company).order('created_at',{ascending:false}).limit(12)
   ])
   if(m.error)throw m.error;if(h.error)throw h.error
   setProducts(p);setMachines((m.data??[]) as MRPMachine[]);setSaved((h.data??[]) as MRPSaved[])
  }catch(e){setError(e instanceof Error?e.message:'Falha ao carregar cadastros financeiros e industriais.')}
  finally{setLoading(false)}
 },[])
 useEffect(()=>{void load()},[load])
 const product=products.find(p=>p.id===productId),machine=machines.find(m=>m.id===machineId)
 const materialProjection=useMemo(()=>needs.reduce((sum,n)=>sum+Number(n.quantidade_bruta||0)*Number(products.find(p=>p.id===n.componente_id)?.custo_ultimo||0),0),[needs,products])
 const projectionQty=Math.max(0.000001,Number(qty)||1)
 const materialUnit=materialProjection/projectionQty
 const machineUnit=machine&&Number(cycle)>0?Number(machine.custo_hora||0)*Number(cycle)/3600:0
 const fabricationUnit=Number(product?.custo_fabricacao||0)
 const factoryUnit=materialUnit+fabricationUnit+machineUnit
 const marginValue=Math.min(99.9,Math.max(0,Number(margin)||0))
 const suggested=factoryUnit/(1-marginValue/100)
 const bomActive=Boolean(runId&&needs.length)
 const calculate=useCallback(async(id:string,amount:string)=>{
  if(!id){setNeeds([]);setRunId('');return}
  setCalculating(true);setError('');setNotice('')
  try{
   const r=await supabase.rpc('erp_mrp_explodir',{p_produto_id:id,p_quantidade:Math.max(0.000001,Number(amount)||1),p_demanda_ref:'CUSTO_PADRAO'})
   if(r.error)throw r.error
   const list=await fetchAllPages<MRPNeed>((from,to)=>supabase.from('erp_mrp_necessidades').select('id,componente_id,quantidade_bruta,necessidade_liquida',{count:'exact'}).eq('run_id',String(r.data)).order('nivel').order('id').range(from,to))
   setRunId(String(r.data));setNeeds(list)
   if(!list.length)setNotice('O MRP não retornou componentes para esta projeção. Confira se existe BOM vigente e liberada para o produto.')
  }catch(e){setNeeds([]);setRunId('');setError(e instanceof Error?e.message:'Não foi possível explodir a estrutura MRP real.')}
  finally{setCalculating(false)}
 },[])
 useEffect(()=>{if(productId)void calculate(productId,qty);else{setNeeds([]);setRunId('')}},[productId,qty,calculate])
 const save=async()=>{
  if(!product){setError('Selecione o produto alvo.');return}
  if(!machine){setError('Selecione a máquina ou centro de custo cadastrado.');return}
  if(!Number.isFinite(suggested)||suggested<=0){setError('O preço sugerido não é válido. Confira os custos reais e a margem.');return}
  if(needs.length===0){setError('Não é possível salvar sem uma BOM/MRP real carregada.');return}
  if(needs.some(n=>!products.some(p=>p.id===n.componente_id))){setError('Há componente da BOM sem cadastro/custo carregado. O preço não será salvo com custo incompleto.');return}
  setSaving(true);setError('');setNotice('')
  try{
   const user=await supabase.auth.getUser();if(user.error)throw user.error
   const payload={empresa_id:empresa,produto_id:product.id,produto_codigo:product.codigo,produto_nome:product.nome,mrp_run_id:runId,maquina_id:machine?.id??null,maquina_codigo:machine?.codigo??null,quantidade_base:projectionQty,ciclo_segundos:Number(cycle)||0,margem_percentual:marginValue,custo_materiais:materialUnit,custo_fabricacao:fabricationUnit,custo_maquina:machineUnit,custo_total:factoryUnit,preco_venda:suggested,componentes:needs.map(n=>({componente_id:n.componente_id,quantidade:Number(n.quantidade_bruta||0),custo_unitario:Number(products.find(p=>p.id===n.componente_id)?.custo_ultimo||0),subtotal:Number(n.quantidade_bruta||0)*Number(products.find(p=>p.id===n.componente_id)?.custo_ultimo||0)})),criado_por:user.data.user?.id??null}
   const inserted=await supabase.from('erp_financeiro_custo_padrao').insert(payload).select('id').single()
   if(inserted.error)throw inserted.error
   const update=await supabase.from('erp_produtos').update({preco_venda:suggested,margem_percentual:marginValue}).eq('id',product.id).eq('empresa_id',empresa).select('id')
   if(update.error)throw new Error('Simulação salva no histórico, mas o cadastro do produto não foi atualizado: '+update.error.message)
   if(!update.data?.length)throw new Error('Simulação salva no histórico, mas a política de acesso não autorizou atualizar o cadastro do produto.')
   setNotice('Preço padrão salvo no histórico e atualizado no cadastro do produto.')
   await load()
  }catch(e){setError(e instanceof Error?e.message:'Falha ao salvar custo padrão.')}
  finally{setSaving(false)}
 }
 const exportSheet=()=>{
  const lines=[['Componente / Insumo','Qtd. MRP','Custo Unitário','Total'],...needs.map(n=>{const p=products.find(x=>x.id===n.componente_id);return [p?p.codigo+' - '+p.nome:n.componente_id,String(n.quantidade_bruta),String(p?.custo_ultimo??0),String(Number(n.quantidade_bruta||0)*Number(p?.custo_ultimo||0))]}),[],['Produto',product?.codigo??''],['Máquina',machine?machine.codigo+' - '+machine.nome:''],['Quantidade projetada',String(projectionQty)],['Custo matéria-prima unitário',String(materialUnit)],['Custo fabricação cadastrado',String(fabricationUnit)],['Custo máquina unitário',String(machineUnit)],['Custo fábrica total unitário',String(factoryUnit)],['Margem (%)',String(marginValue)],['Preço sugerido',String(suggested)]]
  const csv='\ufeff'+lines.map(row=>row.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(';')).join('\r\n')
  const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8;'}));const a=document.createElement('a');a.href=url;a.download='engenharia-custo-padrao.csv';a.click();URL.revokeObjectURL(url)
 }
 return <main className="min-h-full space-y-4 bg-[#F4FBFD] p-4 text-[#183B4D] sm:p-5" data-synqra-density="40px">
  <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D3E3EA] pb-3">
   <div><p className="mb-1 text-[10px] font-bold uppercase tracking-[.13em] text-[#2D8DB8]">FINANCEIRO › ENGENHARIA DE CUSTO PADRÃO</p><h1 className="text-xl font-bold tracking-tight">Formação de Preço por Custo Absorvido</h1><p className="mt-1 text-xs text-[#607987]">Materiais calculados pela estrutura MRP real e custo/hora da máquina selecionada.</p></div>
   <div className="flex gap-2"><button className={mrpBtn} type="button" onClick={exportSheet} disabled={!product}><FileSpreadsheet size={15}/>Emitir Planilha</button><button className={mrpPrimary} type="button" onClick={()=>void save()} disabled={!product||!bomActive||saving}><Save size={15}/>{saving?'Salvando...':'Salvar Preço'}</button></div>
  </header>
  {error&&<div role="alert" className="rounded-md border border-[#D65B61]/40 bg-[#FFF4F3] px-3 py-2 text-xs text-[#A53D45]">{error}</div>}
  {notice&&<div role="status" className="rounded-md border border-[#3A9D78]/30 bg-[#EFF9F4] px-3 py-2 text-xs text-[#267653]">{notice}</div>}
  <section className="rounded-lg border border-[#D3E3EA] bg-white p-4 shadow-sm sm:p-5">
   <div className="mb-3 flex items-center gap-2"><Calculator size={16} className="text-[#2D8DB8]"/><h2 className="text-xs font-bold uppercase tracking-wide">Parâmetros de simulação e absorção</h2></div>
   <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(220px,1.8fr)_minmax(220px,1.8fr)_110px_140px_120px]">
    <mrpLabel><span className={mrpLabel}>Produto alvo *</span><select className={mrpControl} value={productId} onChange={e=>setProductId(e.target.value)} disabled={loading}><option value="">Digite ou selecione o código</option>{products.map(p=><option key={p.id} value={p.id}>{p.codigo} · {p.nome}</option>)}</select><span className="mt-1 block truncate text-[10px] text-[#6B818C]">{product?.descricao||product?.nome||'Descrição do produto carregada do cadastro.'}</span></mrpLabel>
    <mrpLabel><span className={mrpLabel}>Máquina / centro de custo *</span><select className={mrpControl} value={machineId} onChange={e=>setMachineId(e.target.value)}><option value="">Selecione a máquina</option>{machines.map(m=><option key={m.id} value={m.id}>{m.codigo} · {m.nome}</option>)}</select><span className="mt-1 block text-[10px] text-[#6B818C]">{machine?'Custo/hora cadastrado: '+mrpBrl(Number(machine.custo_hora||0)):'Taxa hora carregada do cadastro da máquina.'}</span></mrpLabel>
    <mrpLabel><span className={mrpLabel}>Qtd. projeção *</span><input className={mrpControl} type="number" min="0.0001" step="any" value={qty} onChange={e=>setQty(e.target.value)}/></mrpLabel>
    <mrpLabel><span className={mrpLabel}>Tempo ciclo/un (seg)</span><input className={mrpControl} type="number" min="0" step="0.01" value={cycle} onChange={e=>setCycle(e.target.value)} placeholder="0,00"/></mrpLabel>
    <mrpLabel><span className={mrpLabel}>Margem desejada % *</span><input className={mrpControl} type="number" min="0" max="99.9" step="0.1" value={margin} onChange={e=>setMargin(e.target.value)}/></mrpLabel>
   </div>
  </section>
  <section className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.85fr)_minmax(320px,1fr)]">
   <article className="min-w-0 rounded-lg border border-[#D3E3EA] bg-white p-4 shadow-sm sm:p-5">
    <div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2"><PackageCheck size={16} className="text-[#2D8DB8]"/><h2 className="text-sm font-bold">Custo BOM teórico</h2></div><span className={'rounded-full px-2.5 py-1 text-[10px] font-semibold '+(bomActive?'bg-[#EAF7F0] text-[#287B58]':'bg-[#F0F4F6] text-[#637985]')}>{calculating?'MRP calculando...':bomActive?'Ficha técnica / BOM ativa':'Aguardando BOM ativa'}</span></div>
    <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[560px] text-xs"><thead><tr className="h-9 border-b border-[#D3E3EA] bg-[#F4F8FA] text-left text-[10px] uppercase tracking-wide text-[#526C79]"><th className="px-3">Componente / Insumo</th><th className="px-3 text-right">Qtd. MRP</th><th className="px-3 text-right">Custo Unit. (R$)</th><th className="px-3 text-right">Total (R$)</th></tr></thead><tbody>
     {calculating?<tr><td colSpan={4} className="h-20 text-center text-[#607987]">Explodindo estrutura MRP real...</td></tr>:needs.length?needs.map(n=>{const p=products.find(x=>x.id===n.componente_id);const unit=Number(p?.custo_ultimo||0);return <tr key={n.id} className="h-11 border-b border-[#E8EFF2]"><td className="px-3 font-medium">{p?p.codigo+' · '+p.nome:'Componente '+n.componente_id.slice(0,8)}</td><td className="px-3 text-right tabular-nums">{mrpQtyFmt(n.quantidade_bruta)}</td><td className="px-3 text-right tabular-nums">{mrpBrl(unit)}</td><td className="px-3 text-right font-semibold tabular-nums">{mrpBrl(Number(n.quantidade_bruta||0)*unit)}</td></tr>}):<tr><td colSpan={4} className="h-24 px-3 text-center text-xs text-[#718792]">Selecione um produto com ficha técnica/BOM ativa.</td></tr>}
    </tbody></table></div>
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#D3E3EA] pt-3 text-xs"><span className="text-[#607987]">Total matéria-prima da projeção: <strong className="text-[#183B4D]">{mrpBrl(materialProjection)}</strong></span><span className="font-semibold text-[#183B4D]">Custo unitário: {mrpBrl(materialUnit)}</span></div>
   </article>
   <article className="rounded-lg border border-[#D3E3EA] bg-white p-4 shadow-sm sm:p-5">
    <div className="mb-4 flex items-center gap-2"><Factory size={16} className="text-[#2D8DB8]"/><h2 className="text-sm font-bold">Engenharia do preço de venda</h2></div>
    <div className="space-y-0 text-xs">
     <div className="flex min-h-10 items-center justify-between gap-3 border-b border-[#E8EFF2] py-2"><span>(+) Custo matéria-prima BOM</span><strong className="tabular-nums">{mrpBrl(materialUnit)}</strong></div>
     <div className="flex min-h-10 items-center justify-between gap-3 border-b border-[#E8EFF2] py-2"><span>(+) Custo fabricação cadastrado</span><strong className="tabular-nums">{mrpBrl(fabricationUnit)}</strong></div>
     <div className="flex min-h-10 items-center justify-between gap-3 border-b border-[#E8EFF2] py-2"><span>(+) Custo hora/máquina aplicado</span><strong className="tabular-nums">{mrpBrl(machineUnit)}</strong></div>
     <div className="flex min-h-11 items-center justify-between gap-3 rounded-md bg-[#F0F6F8] px-3 py-2"><strong>(=) CUSTO FÁBRICA TOTAL / UN</strong><strong className="text-sm tabular-nums">{mrpBrl(factoryUnit)}</strong></div>
     <div className="flex min-h-10 items-center justify-between gap-3 py-2"><span>Margem de contribuição aplicada</span><strong>{marginValue.toFixed(2).replace('.',',')}%</strong></div>
    </div>
    <div className="mt-3 rounded-md border border-[#C7E2EA] bg-[#EFF8FB] p-3"><span className="block text-[10px] font-bold uppercase tracking-wide text-[#416D80]">(=) Preço sugerido por unidade</span><strong className="mt-1 block text-2xl font-bold tracking-tight text-[#176B91]">{mrpBrl(suggested)}</strong></div>
    <p className="mt-3 text-[10px] leading-relaxed text-[#637985]">Sem ciclo informado, o custo de máquina permanece R$ 0,00. São usados somente valores reais cadastrados; sem custo de componente, o valor aparece como zero e deve ser conferido antes de salvar.</p>
   </article>
  </section>
  <section className="rounded-lg border border-[#D3E3EA] bg-white p-4 shadow-sm">
   <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-xs font-bold uppercase tracking-wide">Últimos preços padrão gravados</h2><p className="mt-1 text-[10px] text-[#718792]">Histórico real de simulações e preços aprovados desta empresa.</p></div><button type="button" className={mrpBtn} onClick={()=>void load()} disabled={loading}><RefreshCw size={13}/>Atualizar</button></div>
   <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[600px] text-xs"><thead><tr className="h-9 border-b border-[#D3E3EA] text-left text-[10px] uppercase text-[#607987]"><th className="px-2">Data</th><th className="px-2">Produto</th><th className="px-2 text-right">Qtd.</th><th className="px-2 text-right">Custo total/un</th><th className="px-2 text-right">Margem</th><th className="px-2 text-right">Preço gravado</th></tr></thead><tbody>{saved.map(row=><tr key={row.id} className="h-10 border-b border-[#E8EFF2]"><td className="px-2">{new Date(row.created_at).toLocaleString('pt-BR')}</td><td className="px-2">{row.produto_codigo} · {row.produto_nome}</td><td className="px-2 text-right">{mrpQtyFmt(row.quantidade_base)}</td><td className="px-2 text-right">{mrpBrl(row.custo_total)}</td><td className="px-2 text-right">{Number(row.margem_percentual).toFixed(2).replace('.',',')}%</td><td className="px-2 text-right font-semibold">{mrpBrl(row.preco_venda)}</td></tr>)}{!saved.length&&<tr><td colSpan={6} className="h-14 text-center text-[#718792]">Nenhum preço padrão gravado.</td></tr>}</tbody></table></div>
  </section>
 </main>
}


/** Consolidação dos dois fluxos anteriores: BOM cadastrada e explosão MRP com histórico. */
export default function FinanceiroCustoPadrao() {
  const [modo, setModo] = useState<'bom' | 'mrp'>('bom')
  const tab = (active: boolean): CSSProperties => ({
    minHeight: 36, padding: '0 14px', border: '1px solid #D3E3EA',
    background: active ? '#123B50' : '#FFFFFF', color: active ? '#FFFFFF' : '#123B50',
    fontSize: 12, fontWeight: 700, cursor: 'pointer',
  })
  return (
    <div className="min-h-full space-y-3 bg-[#F4FBFD] p-3 text-[#123B50] sm:p-4">
      <nav aria-label="Modo de formação do custo padrão" className="flex flex-wrap gap-2">
        <button type="button" style={tab(modo === 'bom')} aria-pressed={modo === 'bom'} onClick={() => setModo('bom')}>BOM cadastrada</button>
        <button type="button" style={tab(modo === 'mrp')} aria-pressed={modo === 'mrp'} onClick={() => setModo('mrp')}>Explosão MRP e histórico</button>
      </nav>
      {modo === 'bom' ? <FinanceiroCustoPadraoBOM /> : <FinanceiroCustoPadraoMRP />}
    </div>
  )
}
