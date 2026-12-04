/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-04
 * @REVISAO: REV-FINANCEIRO-DRE-GERENCIAL-VISUAL-20261204-01
 * @FINALIDADE: Padronizar a apresentação do DRE Gerencial no padrão visual global SYSNQRA,
 * preservando competência, centro de custo, rateio, RPC real, permissões e exportação CSV.
 * @STATUS_APROVACAO: ALTERAÇÃO VISUAL AUTORIZADA PELO PROPRIETÁRIO EM 2026-12-04.
 */
import { useEffect, useState } from 'react'
import { BarChart3, Download, RefreshCw, FileSpreadsheet, CalendarDays, Building2, Layers3 } from 'lucide-react'
import { supabase } from '../../../lib/supabaseClient'

type ContaDRERow = {
  id: string
  codigo_dre: string
  descricao_conta: string
  nivel: number
  tipo_linha: 'RECEITA' | 'CUSTO' | 'DESPESA' | 'TOTALIZADOR'
  valor_realizado: number
  percentual_av: number
  variacao_orcado_pct: number
}

type SelectOption = {
  id: string
  label: string
}

const inputClass = 'h-8 w-full rounded-md border border-[#b8cdd5] bg-white px-2 text-xs text-[#123b50] shadow-sm outline-none transition focus:border-[#2d8db8] focus:ring-2 focus:ring-[#2d8db8]/20 disabled:cursor-not-allowed disabled:bg-slate-100'
const labelClass = 'mb-1 block text-[11px] font-semibold text-[#234657]'

export default function FinanceiroDREGerencial() {
  const [empresaId, setEmpresaId] = useState<string | null>(null)
  const [canEdit, setCanEdit] = useState<boolean>(false)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string>('')
  const [periodoCompetencia, setPeriodoCompetencia] = useState<string>('')
  const [centroCustoId, setCentroCustoId] = useState<string>('')
  const [estruturaRateio, setEstruturaRateio] = useState<string>('NENHUMA')
  const [centrosCusto, setCentrosCusto] = useState<SelectOption[]>([])
  const [linhasDre, setLinhasDre] = useState<ContaDRERow[]>([])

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

        const [{ data: permView, error: permViewErr }, { data: permEdit, error: permEditErr }] = await Promise.all([
          supabase.rpc('erp_has_permission', { p_modulo: 'financeiro', p_acao: 'visualizar' }),
          supabase.rpc('erp_has_permission', { p_modulo: 'financeiro', p_acao: 'editar' }),
        ])

        if (permViewErr) throw permViewErr
        if (permEditErr) throw permEditErr
        if (permView !== true) throw new Error('Perfil sem permissão para visualizar o DRE Gerencial.')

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
      try {
        const { data, error: centrosErr } = await supabase
          .from('erp_centros_custo')
          .select('id, codigo, descricao')
          .eq('empresa_id', empresaId)
          .eq('ativo', true)
          .order('codigo')

        if (centrosErr) throw centrosErr
        if (!alive) return
        setCentrosCusto(
          (data ?? []).map((c) => ({
            id: c.id,
            label: c.codigo ? c.codigo + ' - ' + c.descricao : c.descricao,
          }))
        )
      } catch (err) {
        if (alive) setError(err instanceof Error ? err.message : 'Não foi possível carregar os centros de custo.')
      }
    }
    void loadCentros()
    return () => { alive = false }
  }, [empresaId])

  const gerarDREGerencial = async () => {
    if (!empresaId || !periodoCompetencia) {
      setLinhasDre([])
      setError('Selecione a competência para gerar o demonstrativo.')
      return
    }
    setLoading(true)
    setError('')
    try {
      const { data, error: rpcErr } = await supabase.rpc('erp_fin_gerar_dre_gerencial', {
        p_competencia: periodoCompetencia,
        p_centro_custo_id: centroCustoId || null,
        p_estrutura_rateio: estruturaRateio,
      })

      if (rpcErr) throw rpcErr
      setLinhasDre((data as ContaDRERow[]) ?? [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao gerar DRE Gerencial.')
      setLinhasDre([])
    } finally {
      setLoading(false)
    }
  }

  const exportarCsv = () => {
    if (linhasDre.length === 0) return
    const header = ['Codigo_DRE', 'Descricao_Conta', 'Valor_Realizado', 'Percentual_AV', 'Variacao_Pct']
    const rows = linhasDre.map((l) => [
      l.codigo_dre,
      '"' + (l.descricao_conta ?? '').replace(/"/g, '""') + '"',
      Number(l.valor_realizado || 0).toFixed(2),
      Number(l.percentual_av || 0).toFixed(2),
      Number(l.variacao_orcado_pct || 0).toFixed(2),
    ])
    const csv = '\ufeff' + [header.join(';'), ...rows.map((r) => r.join(';'))].join('\r\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'dre-gerencial-' + (periodoCompetencia || 'periodo') + '.csv'
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  const formatBRL = (val: number) =>
    (Number(val) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

  const receitaLiquida = linhasDre.find((l) => l.codigo_dre === '3.01')?.valor_realizado ?? 0
  const resultadoOperacional = linhasDre.find((l) => l.codigo_dre === '5.01')?.valor_realizado ?? 0
  const resultadoLiquidoGeral = linhasDre.find((l) => l.codigo_dre === '7.01')?.valor_realizado ?? 0
  const margemOperacionalPct = receitaLiquida !== 0 ? (resultadoOperacional / Math.abs(receitaLiquida)) * 100 : 0
  const margemLiquidaPct = receitaLiquida !== 0 ? (resultadoLiquidoGeral / Math.abs(receitaLiquida)) * 100 : 0

  const indicadores = [
    { label: 'Receita líquida', value: formatBRL(receitaLiquida), detail: 'Conta DRE 3.01', tone: 'text-[#123b50]' },
    { label: 'Resultado operacional', value: formatBRL(resultadoOperacional), detail: 'Conta DRE 5.01', tone: resultadoOperacional >= 0 ? 'text-emerald-700' : 'text-rose-700' },
    { label: 'Resultado líquido geral', value: formatBRL(resultadoLiquidoGeral), detail: 'Conta DRE 7.01', tone: resultadoLiquidoGeral >= 0 ? 'text-emerald-700' : 'text-rose-700' },
    { label: 'Margem líquida', value: margemLiquidaPct.toFixed(1) + '%', detail: 'Sobre a receita líquida', tone: margemLiquidaPct >= 0 ? 'text-emerald-700' : 'text-rose-700' },
  ]

  return (
    <main className="erp-page-v3 min-w-0 space-y-3" aria-busy={loading}>
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#d5e1e8] bg-gradient-to-r from-[#eaf4f8] via-white to-[#eaf4f8] p-3 shadow-sm">
        <div className="flex min-w-0 items-center gap-3">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-[#123b50] text-white shadow-sm">
            <BarChart3 size={25} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#2d8db8]">Financeiro • Controladoria</span>
            <h1 className="text-xl font-extrabold leading-tight text-[#102b45] sm:text-2xl">DRE Gerencial</h1>
            <p className="text-xs text-[#476273]">Receitas, custos, despesas e resultado realizado por competência e centro de custo.</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className={'rounded-full border px-2.5 py-1 text-[10px] font-bold ' + (canEdit ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-slate-200 bg-white text-slate-600')}>
            {canEdit ? 'Edição autorizada' : 'Somente leitura'}
          </span>
          <button type="button" className="erp-btn-secondary inline-flex h-8 items-center gap-2" onClick={() => void gerarDREGerencial()} disabled={loading || !periodoCompetencia}>
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Atualizar
          </button>
          <button type="button" className="erp-btn-primary inline-flex h-8 items-center gap-2" onClick={exportarCsv} disabled={linhasDre.length === 0 || loading}>
            <Download size={14} /> Exportar CSV
          </button>
        </div>
      </header>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
          <span aria-hidden="true">!</span><span>{error}</span>
        </div>
      )}

      <section className="overflow-hidden rounded-xl border border-[#cbdce4] bg-white shadow-sm">
        <div className="flex items-center gap-2 bg-gradient-to-r from-[#0d3449] to-[#14566e] px-3 py-2 text-xs font-bold text-white">
          <CalendarDays size={15} aria-hidden="true" /> Parâmetros do demonstrativo
        </div>
        <div className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-2 xl:grid-cols-[190px_minmax(220px,1fr)_190px_auto] xl:items-end">
          <div className="min-w-0">
            <label htmlFor="dre-competencia" className={labelClass}>Período / competência</label>
            <input id="dre-competencia" className={inputClass} type="month" value={periodoCompetencia} onChange={(e) => setPeriodoCompetencia(e.target.value)} disabled={loading && !empresaId} />
          </div>
          <div className="min-w-0">
            <label htmlFor="dre-centro-custo" className={labelClass}>Centro de custo</label>
            <select id="dre-centro-custo" className={inputClass} value={centroCustoId} onChange={(e) => setCentroCustoId(e.target.value)} disabled={!empresaId || loading}>
              <option value="">Todos os centros</option>
              {centrosCusto.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </div>
          <div className="min-w-0">
            <label htmlFor="dre-rateio" className={labelClass}>Estrutura de rateio</label>
            <select id="dre-rateio" className={inputClass} value={estruturaRateio} onChange={(e) => setEstruturaRateio(e.target.value)} disabled={!empresaId || loading}>
              <option value="NENHUMA">Nenhuma</option>
              <option value="DIRETO">Rateio direto</option>
              <option value="ABSORCAO">Rateio por absorção</option>
            </select>
          </div>
          <button type="button" className="erp-btn-primary inline-flex h-8 items-center justify-center gap-2 whitespace-nowrap" onClick={() => void gerarDREGerencial()} disabled={loading || !empresaId || !periodoCompetencia}>
            <BarChart3 size={14} /> {loading ? 'Processando...' : 'Gerar DRE gerencial'}
          </button>
        </div>
      </section>

      <section aria-label="Indicadores do demonstrativo" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {indicadores.map((item) => (
          <article key={item.label} className="min-w-0 rounded-xl border border-[#d5e1e8] bg-white p-3 shadow-sm">
            <p className="text-[11px] font-semibold text-[#5b7480]">{item.label}</p>
            <strong className={'mt-1 block break-words text-lg font-extrabold tabular-nums ' + item.tone}>{item.value}</strong>
            <span className="text-[10px] text-[#718894]">{linhasDre.length > 0 ? item.detail : 'Aguardando geração do demonstrativo'}</span>
          </article>
        ))}
      </section>

      <section className="overflow-hidden rounded-xl border border-[#cbdce4] bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-[#0d3449] to-[#14566e] px-3 py-2 text-white">
          <div className="flex items-center gap-2">
            <Layers3 size={15} aria-hidden="true" />
            <h2 className="text-xs font-bold">Detalhamento gerencial do resultado</h2>
          </div>
          <span className="text-[10px] text-white/80">{linhasDre.length} linha(s) • Competência {periodoCompetencia || 'não selecionada'}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-xs">
            <thead className="bg-[#dcecf2] text-[#17445a]">
              <tr>
                <th scope="col" className="border-b border-[#b9d4df] px-3 py-2 text-left font-bold">Código DRE</th>
                <th scope="col" className="border-b border-[#b9d4df] px-3 py-2 text-left font-bold">Descrição da conta DRE</th>
                <th scope="col" className="border-b border-[#b9d4df] px-3 py-2 text-right font-bold">Realizado (R$)</th>
                <th scope="col" className="border-b border-[#b9d4df] px-3 py-2 text-right font-bold">% AV</th>
                <th scope="col" className="border-b border-[#b9d4df] px-3 py-2 text-right font-bold">Variação / Real</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="px-3 py-10 text-center text-xs text-[#5b7480]">Carregando estrutura e permissões do DRE...</td></tr>
              ) : linhasDre.length === 0 ? (
                <tr><td colSpan={5} className="px-3 py-10 text-center text-xs text-[#5b7480]">Selecione a competência e gere o demonstrativo para consultar os dados reais.</td></tr>
              ) : (
                linhasDre.map((linha) => {
                  const isTotal = linha.tipo_linha === 'TOTALIZADOR'
                  return (
                    <tr key={linha.id} className={isTotal ? 'bg-[#eaf4f8] font-bold text-[#123b50]' : 'border-b border-[#edf2f5] text-[#234657] hover:bg-[#f4fafc]'}>
                      <td className="whitespace-nowrap px-3 py-2 tabular-nums">{linha.codigo_dre}</td>
                      <td className="px-3 py-2" style={{ paddingLeft: 12 + Math.max(0, linha.nivel - 1) * 16 }}>{linha.descricao_conta}</td>
                      <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums">{formatBRL(linha.valor_realizado)}</td>
                      <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums">{Number(linha.percentual_av || 0).toFixed(1)}%</td>
                      <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums">{Number(linha.variacao_orcado_pct || 0).toFixed(1)}%</td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#d5e1e8] bg-[#f5f9fb] px-3 py-2 text-[10px] text-[#5b7480]">
          <span>Valores calculados pela rotina financeira do ERP para a empresa autenticada.</span>
          <span className="font-semibold">{canEdit ? 'Perfil com permissão de edição' : 'Consulta protegida por permissão financeira'}</span>
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-[#cbdce4] bg-white shadow-sm">
        <div className="flex items-center gap-2 bg-gradient-to-r from-[#0d3449] to-[#14566e] px-3 py-2 text-xs font-bold text-white">
          <Building2 size={15} aria-hidden="true" /> Resumo e análise de rentabilidade
        </div>
        <div className="grid grid-cols-1 gap-3 p-3 lg:grid-cols-2">
          <article className="rounded-lg border border-[#d5e1e8] bg-[#f8fbfc] p-3">
            <div className="text-[11px] font-semibold text-[#5b7480]">Margem operacional</div>
            <strong className="mt-1 block text-xl font-extrabold tabular-nums text-[#123b50]">{margemOperacionalPct.toFixed(1)}%</strong>
            <p className="mt-1 text-[10px] text-[#718894]">Resultado operacional sobre a receita líquida.</p>
          </article>
          <article className="rounded-lg border border-[#d5e1e8] bg-[#f8fbfc] p-3">
            <div className="text-[11px] font-semibold text-[#5b7480]">Margem líquida</div>
            <strong className="mt-1 block text-xl font-extrabold tabular-nums text-[#123b50]">{margemLiquidaPct.toFixed(1)}%</strong>
            <p className="mt-1 text-[10px] text-[#718894]">Resultado líquido geral sobre a receita líquida.</p>
          </article>
        </div>
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#d5e1e8] bg-white px-3 py-2 text-[10px] text-[#5b7480]">
        <span>DRE Gerencial • competência e centro de custo</span>
        <span>{linhasDre.length > 0 ? 'Demonstrativo gerado com dados retornados pelo Supabase' : 'Nenhum resultado carregado nesta consulta'}</span>
      </footer>
    </main>
  )
}
