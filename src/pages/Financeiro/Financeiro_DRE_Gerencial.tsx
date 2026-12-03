/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-11-30
 * @REVISAO: REV-DRE-GERENCIAL-REALIZADO-20261130-01 — demonstrativo por competência com títulos baixados reais, filtro por centro e exportação.
 */
import { useMemo, useState } from 'react'
import { Download, RefreshCw } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { supabase } from '../../lib/supabaseClient'
import { fetchAllPages } from '../../lib/supabasePagination'

type Tipo = 'PAGAR' | 'RECEBER'
type Movimento = { id: string; titulo_id: string; valor: number; ocorrido_em: string; titulo: { tipo: Tipo; categoria: string | null; centro_custo: string | null; descricao: string } }
type Linha = { categoria: string; tipo: Tipo; total: number; codigo: string }
const money = (value: number) => value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const firstDay = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01` }
const lastDay = (month: string) => { const [y, m] = month.split('-').map(Number); return new Date(y, m, 0).toISOString().slice(0, 10) }

export default function FinanceiroDREGerencial() {
  const [period, setPeriod] = useState(firstDay())
  const [center, setCenter] = useState('')
  const [moves, setMoves] = useState<Movimento[]>([])
  const [loaded, setLoaded] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const load = async () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(period)) { setError('Informe o início da competência.'); return }
    setBusy(true); setError(''); setLoaded(false)
    try {
      const [tenant, financeRead, financeiroView] = await Promise.all([
        supabase.rpc('erp_current_empresa_id'),
        supabase.rpc('erp_has_permission', { p_code: 'finance.read' }),
        supabase.rpc('erp_has_permission', { p_modulo: 'financeiro', p_acao: 'ver' }),
      ])
      for (const result of [tenant, financeRead, financeiroView]) if (result.error) throw result.error
      if (!tenant.data) throw new Error('Empresa da sessão não identificada.')
      if (financeRead.data !== true && financeiroView.data !== true) throw new Error('Perfil sem permissão para consultar o DRE financeiro.')
      const end = lastDay(period.slice(0, 7))
      const rows = await fetchAllPages<Movimento>((from, to) => supabase.from('erp_financeiro_baixas').select('id,titulo_id,valor,ocorrido_em,titulo:erp_financeiro_titulos!inner(tipo,categoria,centro_custo,descricao)', { count: 'exact' }).eq('empresa_id', String(tenant.data)).gte('ocorrido_em', `${period}T00:00:00`).lte('ocorrido_em', `${end}T23:59:59.999`).order('ocorrido_em').range(from, to) as never)
      setMoves(rows); setLoaded(true)
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível gerar o demonstrativo.') }
    finally { setBusy(false) }
  }

  const centers = useMemo(() => Array.from(new Set(moves.map(row => row.titulo.centro_custo).filter((value): value is string => Boolean(value)))).sort(), [moves])
  const filtered = useMemo(() => moves.filter(row => !center || row.titulo.centro_custo === center), [moves, center])
  const lines = useMemo<Linha[]>(() => {
    const map = new Map<string, Linha>()
    for (const row of filtered) { const categoria = row.titulo.categoria?.trim() || 'Sem categoria'; const key = `${row.titulo.tipo}:${categoria}`; const old = map.get(key); map.set(key, { categoria, tipo: row.titulo.tipo, total: (old?.total ?? 0) + Number(row.valor), codigo: '—' }) }
    return [...map.values()].sort((a, b) => a.tipo.localeCompare(b.tipo) || a.categoria.localeCompare(b.categoria))
  }, [filtered])
  const revenue = lines.filter(line => line.tipo === 'RECEBER').reduce((sum, line) => sum + line.total, 0)
  const expense = lines.filter(line => line.tipo === 'PAGAR').reduce((sum, line) => sum + line.total, 0)
  const result = revenue - expense
  const margin = revenue > 0 ? result / revenue * 100 : 0
  const chart = [{ periodo: period.slice(0, 7), receita: revenue, despesas: expense, resultado: result }]

  const exportCsv = () => {
    const data = [['Código DRE', 'Descrição gerencial', 'Natureza', 'Realizado (R$)', '% da receita'], ...lines.map(line => [line.codigo, line.categoria, line.tipo === 'RECEBER' ? 'Receita' : 'Despesa', line.total.toFixed(2), revenue ? `${(line.total / revenue * 100).toFixed(2)}%` : '0%'])]
    const csv = '\ufeff' + data.map(row => row.map(value => `"${String(value).replaceAll('"', '""')}"`).join(';')).join('\r\n')
    const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); link.download = `dre-gerencial-${period.slice(0, 7)}.csv`; link.click(); URL.revokeObjectURL(link.href)
  }

  return <main className="erp-page-v3">
    <header className="erp-page-header-v3"><div><span className="erp-eyebrow">FINANCEIRO • CONTROLADORIA</span><h1>DRE Gerencial</h1><p>Resultado realizado a partir das baixas financeiras efetivamente registradas.</p></div><div className="flex flex-wrap gap-2"><button className="erp-btn-secondary" onClick={() => void load()} disabled={busy}><RefreshCw size={15}/> Atualizar</button><button className="erp-btn-secondary" onClick={exportCsv} disabled={!loaded}><Download size={15}/> Exportar CSV</button></div></header>
    <section className="erp-card-v3 mb-4"><div className="grid gap-3 p-3 sm:grid-cols-[180px_minmax(200px,1fr)_auto]"><label className="grid gap-1 text-xs font-semibold">Período / competência<input type="date" value={period} onChange={e => setPeriod(e.target.value)}/></label><label className="grid gap-1 text-xs font-semibold">Centro de custo<select value={center} onChange={e => setCenter(e.target.value)}><option value="">Todos os centros</option>{centers.map(value => <option key={value}>{value}</option>)}</select></label><button className="erp-btn-primary self-end" onClick={() => void load()} disabled={busy}>{busy ? 'Gerando…' : 'Gerar DRE gerencial'}</button></div></section>
    {error && <div role="alert" className="erp-alert-error mb-4">{error}</div>}
    <section className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[['Receita realizada', revenue, 'text-emerald-700'], ['Despesas realizadas', expense, 'text-rose-700'], ['Resultado líquido', result, result >= 0 ? 'text-[#123B50]' : 'text-rose-700'], ['Margem líquida', margin, margin >= 0 ? 'text-[#123B50]' : 'text-rose-700']].map(([label, value, tone]) => <article key={String(label)} className="rounded-lg border border-slate-200 bg-white p-4"><p className="text-xs font-semibold text-slate-500">{label}</p><strong className={`mt-2 block text-xl ${tone}`}>{label === 'Margem líquida' ? `${Number(value).toFixed(1)}%` : money(Number(value))}</strong><small className="text-[10px] text-slate-500">{loaded ? `${filtered.length} baixa(s) no período` : 'Gere o relatório para consultar os dados reais'}</small></article>)}</section>
    <section className="mb-4 rounded-lg border border-slate-200 bg-white p-4"><h2 className="mb-3 text-sm font-bold">Comparativo do resultado realizado</h2>{loaded && filtered.length ? <div className="h-[260px] w-full"><ResponsiveContainer width="100%" height="100%"><BarChart data={chart} margin={{ top: 8, right: 12, bottom: 4, left: 8 }}><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="periodo"/><YAxis/><Tooltip formatter={value => money(Number(value))}/><Legend/><Bar dataKey="receita" name="Receita" fill="#2d8db8" radius={[4, 4, 0, 0]}/><Bar dataKey="despesas" name="Despesas" fill="#123b50" radius={[4, 4, 0, 0]}/><Bar dataKey="resultado" name="Resultado" fill="#4c9b6a" radius={[4, 4, 0, 0]}/></BarChart></ResponsiveContainer></div> : <div className="grid h-[220px] place-items-center rounded-md border border-dashed border-slate-300 text-sm text-slate-500">{loaded ? 'Nenhuma baixa encontrada no período.' : 'Selecione o período e gere o demonstrativo.'}</div>}</section>
    <section className="erp-card-v3"><div className="erp-table-head-v3"><div><h2>Detalhamento gerencial do resultado</h2><p>Valores realizados, agrupados pela categoria gravada no título.</p></div></div><div className="erp-table-scroll"><table className="erp-table-v3 min-w-[680px]"><thead><tr><th>Código DRE</th><th>Descrição gerencial</th><th>Natureza</th><th>Realizado (R$)</th><th>% da receita</th></tr></thead><tbody>{loaded && lines.map((line, index) => <tr key={`${line.tipo}-${line.categoria}-${index}`}><td>{line.codigo}</td><td>{line.categoria}</td><td>{line.tipo === 'RECEBER' ? 'Receita realizada' : 'Despesa realizada'}</td><td className="font-semibold">{money(line.total)}</td><td>{revenue ? `${(line.total / revenue * 100).toFixed(1)}%` : '0,0%'}</td></tr>)}{loaded && lines.length > 0 && <tr className="bg-slate-50 font-bold"><td colSpan={3}>RESULTADO LÍQUIDO</td><td>{money(result)}</td><td>{revenue ? `${margin.toFixed(1)}%` : '0,0%'}</td></tr>}{(!loaded || lines.length === 0) && <tr><td colSpan={5} className="py-10 text-center text-slate-500">{loaded ? 'Nenhuma baixa encontrada no período selecionado.' : 'Selecione um período para carregar os dados do DRE.'}</td></tr>}</tbody></table></div><p className="border-t border-slate-100 p-3 text-[10px] text-slate-500">Este demonstrativo é gerencial e baseado em baixas financeiras; códigos de conta contábil dependem do vínculo das categorias ao plano de contas.</p></section>
  </main>
}
