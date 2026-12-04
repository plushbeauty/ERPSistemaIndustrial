/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-04
 * @REVISAO: REV-FINANCEIRO-CUSTO-PADRAO-JSX-20261204-03
 * @FINALIDADE: Apurar e manter custo padrão de produtos e componentes com dados reais do ERP.
 * @STATUS_APROVACAO: CORREÇÃO JSX E PADRÃO VISUAL APLICADOS EM 2026-12-04; VALIDAÇÃO CI PENDENTE.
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
    <main className="erp-page-v3 min-w-0 space-y-3" aria-busy={loading || saving}>
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#d5e1e8] bg-gradient-to-r from-[#eaf4f8] via-white to-[#eaf4f8] p-3 shadow-sm">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#2d8db8]">Financeiro • Engenharia de custos</p>
          <h1 className="text-xl font-extrabold text-[#102b45]">Custo Padrão</h1>
          <p className="text-xs text-[#476273]">Composição de materiais, ciclo de máquina, custo fabril e preço sugerido com dados do ERP.</p>
        </div>
        <span className={canEdit ? "rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[10px] font-bold text-emerald-800" : "rounded-full border border-slate-200 bg-white px-3 py-1 text-[10px] font-bold text-slate-600"}>
          {canEdit ? "Edição autorizada" : "Somente leitura"}
        </span>
      </header>

      {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">{error}</div>}

      <section className="overflow-hidden rounded-lg border border-[#cbdce4] bg-white shadow-sm">
        <div className="bg-gradient-to-r from-[#0d3449] to-[#14566e] px-3 py-2 text-xs font-bold text-white">Parâmetros de cálculo</div>
        <div className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-2 xl:grid-cols-5">
          <div><label htmlFor="cp-codigo-produto" className="mb-1 block text-[11px] font-semibold text-[#234657]">Código do produto</label><input id="cp-codigo-produto" className="h-8 w-full rounded-md border border-[#b8cdd5] px-2 text-xs" value={codigoProduto} onChange={(e) => setCodigoProduto(e.target.value)} onKeyDown={(e) => e.key === "Enter" && void carregarEstruturaProduto()} onBlur={() => void carregarEstruturaProduto()} /></div>
          <div><label htmlFor="cp-maquina-centro" className="mb-1 block text-[11px] font-semibold text-[#234657]">Máquina / Centro de custo</label><select id="cp-maquina-centro" className="h-8 w-full rounded-md border border-[#b8cdd5] bg-white px-2 text-xs" value={maquinaCentroId} onChange={(e) => setMaquinaCentroId(e.target.value)}><option value="">Selecione</option>{centrosMaquinas.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></div>
          <div><label htmlFor="cp-quantidade" className="mb-1 block text-[11px] font-semibold text-[#234657]">Quantidade do lote</label><input id="cp-quantidade" type="number" min="1" step="any" className="h-8 w-full rounded-md border border-[#b8cdd5] px-2 text-xs" value={quantidadeLote} onChange={(e) => setQuantidadeLote(e.target.value)} /></div>
          <div><label htmlFor="cp-ciclo" className="mb-1 block text-[11px] font-semibold text-[#234657]">Tempo de ciclo (seg.)</label><input id="cp-ciclo" type="number" min="0" step="any" className="h-8 w-full rounded-md border border-[#b8cdd5] px-2 text-xs" value={tempoCicloSeg} onChange={(e) => setTempoCicloSeg(e.target.value)} /></div>
          <div><label htmlFor="cp-margem" className="mb-1 block text-[11px] font-semibold text-[#234657]">Margem desejada (%)</label><input id="cp-margem" type="number" min="0" step="any" className="h-8 w-full rounded-md border border-[#b8cdd5] px-2 text-xs" value={margemDesejadaPct} onChange={(e) => setMargemDesejadaPct(e.target.value)} /></div>
        </div>
        <div className="flex flex-wrap justify-end gap-2 border-t border-[#d5e1e8] bg-[#f5f9fb] p-3">
          <button type="button" className="erp-btn-secondary h-8" onClick={() => void carregarEstruturaProduto()} disabled={loading || !codigoProduto.trim()}>Carregar produto</button>
          <button type="button" className="erp-btn-secondary h-8" onClick={emitirPlanilhaCsv} disabled={!produtoAtual}>Emitir planilha CSV</button>
          <button type="button" className="erp-btn-primary h-8" onClick={() => void salvarPreco(false)} disabled={!canEdit || !produtoAtual || saving}>Salvar preço</button>
        </div>
      </section>

      {produtoAtual && <section className="rounded-lg border border-[#d5e1e8] bg-white p-3 shadow-sm">
        <p className="text-[10px] font-bold uppercase tracking-wider text-[#2d8db8]">Produto selecionado</p>
        <p className="text-sm font-bold text-[#123b50]">{produtoAtual.codigo} — {produtoAtual.descricao}</p>
      </section>}

      <section className="grid min-w-0 grid-cols-1 gap-3 xl:grid-cols-[1.2fr_0.8fr]">
        <article className="min-w-0 overflow-hidden rounded-lg border border-[#cbdce4] bg-white shadow-sm">
          <div className="bg-gradient-to-r from-[#0d3449] to-[#14566e] px-3 py-2 text-xs font-bold text-white">Custo BOM teórico • Estrutura MRP real</div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] border-collapse text-xs">
              <thead className="bg-[#dcecf2] text-[#17445a]"><tr><th className="px-3 py-2 text-left">Código MP</th><th className="px-3 py-2 text-left">Descrição material</th><th className="px-3 py-2 text-right">Qtd./un.</th><th className="px-3 py-2 text-right">Custo unit.</th><th className="px-3 py-2 text-right">Subtotal</th></tr></thead>
              <tbody>
                {loading ? <tr><td colSpan={5} className="px-3 py-8 text-center text-[#5b7480]">Carregando estrutura MRP...</td></tr> : itensBom.length === 0 ? <tr><td colSpan={5} className="px-3 py-8 text-center text-[#5b7480]">Selecione um produto para carregar a estrutura MRP.</td></tr> : itensBom.map((item) => <tr key={item.id} className="border-b border-[#edf2f5] text-[#234657]"><td className="px-3 py-2">{item.material_codigo}</td><td className="px-3 py-2">{item.material_descricao}</td><td className="px-3 py-2 text-right">{item.quantidade_unidade} {item.unidade_medida}</td><td className="px-3 py-2 text-right">{formatBRL(item.custo_unitario)}</td><td className="px-3 py-2 text-right font-semibold">{formatBRL(item.subtotal)}</td></tr>)}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-[#d5e1e8] bg-[#f5f9fb] px-3 py-2 text-xs"><span className="font-semibold text-[#476273]">Custo matéria-prima BOM</span><strong className="text-[#123b50]">{formatBRL(custoMateriaPrimaBom)}</strong></div>
        </article>

        <article className="min-w-0 overflow-hidden rounded-lg border border-[#cbdce4] bg-white shadow-sm">
          <div className="bg-gradient-to-r from-[#0d3449] to-[#14566e] px-3 py-2 text-xs font-bold text-white">Engenharia do preço de venda</div>
          <div className="space-y-2 p-3 text-xs">
            <div className="flex items-center justify-between gap-3 rounded-md border border-[#d5e1e8] px-3 py-2"><span>Custo matéria-prima BOM</span><strong>{formatBRL(custoMateriaPrimaBom)}</strong></div>
            <div className="flex items-center justify-between gap-3 rounded-md border border-[#d5e1e8] px-3 py-2"><span>Custo fabricação cadastrado</span><strong>{formatBRL(custoFabricacaoCadastrado)}</strong></div>
            <div className="flex items-center justify-between gap-3 rounded-md border border-[#d5e1e8] px-3 py-2"><span>Custo hora / máquina aplicado</span><strong>{formatBRL(custoHoraMaquinaAplicado)}</strong></div>
            <div className="flex items-center justify-between gap-3 rounded-md border border-[#2d8db8] bg-[#eaf4f8] px-3 py-2"><span className="font-bold">Custo fábrica total</span><strong className="text-sm">{formatBRL(custoFabricaTotal)}</strong></div>
            <div className="flex items-center justify-between gap-3 rounded-md bg-[#123b50] px-3 py-3 text-white"><span className="font-bold">Preço sugerido</span><strong className="text-base">{formatBRL(precoSugerido)}</strong></div>
          </div>
          <div className="flex flex-wrap justify-end gap-2 border-t border-[#d5e1e8] bg-[#f5f9fb] p-3">
            <button type="button" className="erp-btn-secondary h-8" onClick={recalcularCustos} disabled={!produtoAtual}>Recalcular</button>
            <button type="button" className="erp-btn-primary h-8" onClick={() => void salvarPreco(true)} disabled={!canEdit || !produtoAtual || saving}>Aplicar tabela de preço</button>
          </div>
        </article>
      </section>
    </main>
  )
}

