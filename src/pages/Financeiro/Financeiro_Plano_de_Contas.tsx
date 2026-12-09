/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-11-30
 * @REVISAO: REV-PLANO-CONTAS-HIERARQUICO-20261130-01 — cadastro editável por empresa, hierarquia e natureza contábil.
 */
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { BookOpen, Download, Plus, RefreshCw, Save, Search } from 'lucide-react'
import { supabase } from '../../lib/supabaseClient'

type Natureza = 'RECEITA' | 'DESPESA' | 'ATIVO' | 'PASSIVO' | 'PATRIMONIO' | 'SEM_CLASSIFICACAO'
type TipoSaldo = 'ANALITICA' | 'SINTETICA'
type Conta = { id: string; codigo: string; nome: string; nivel: number; parent_id: string | null; natureza: Natureza; tipo_saldo: TipoSaldo; ativo: boolean; observacoes: string | null }
type FormConta = { codigo: string; nome: string; parent_id: string; nivel: string; natureza: Natureza; tipo_saldo: TipoSaldo; ativo: boolean; observacoes: string }
const vazio: FormConta = { codigo: '', nome: '', parent_id: '', nivel: '1', natureza: 'SEM_CLASSIFICACAO', tipo_saldo: 'SINTETICA', ativo: true, observacoes: '' }
const naturezaLabel: Record<Natureza, string> = { RECEITA: 'Receita', DESPESA: 'Despesa', ATIVO: 'Ativo', PASSIVO: 'Passivo', PATRIMONIO: 'Patrimônio líquido', SEM_CLASSIFICACAO: 'Sem classificação' }

export default function FinanceiroPlanoContas() {
  const [rows, setRows] = useState<Conta[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [form, setForm] = useState<FormConta>(vazio)
  const [query, setQuery] = useState('')
  const [natureza, setNatureza] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [canEdit, setCanEdit] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true); setError('')
    const [company, financeRead, financeCreate, financeUpdate] = await Promise.all([
      supabase.rpc('erp_current_empresa_id'),
      supabase.rpc('erp_has_permission', { p_code: 'finance.read' }),
      supabase.rpc('erp_has_permission', { p_code: 'finance.create' }),
      supabase.rpc('erp_has_permission', { p_code: 'finance.update' }),
    ])
    for (const result of [company, financeRead, financeCreate, financeUpdate]) if (result.error) { setError(result.error.message); setLoading(false); return }
    if (!company.data) { setError('Empresa da sessão não identificada.'); setLoading(false); return }
    if (financeRead.data !== true && financeCreate.data !== true && financeUpdate.data !== true) { setError('Perfil sem permissão para consultar o plano de contas.'); setLoading(false); return }
    setCanEdit(financeCreate.data === true || financeUpdate.data === true)
    const result = await supabase.from('erp_fiscal_grupos_contabeis').select('id,codigo,nome,nivel,parent_id,natureza,tipo_saldo,ativo,observacoes').eq('empresa_id', String(company.data)).order('codigo')
    if (result.error) setError(result.error.message.includes('column') ? 'A estrutura do plano de contas precisa ser atualizada no banco. Aplique a migração 20261130170000_controladoria_plano_contas_estrutura.sql.' : result.error.message)
    else setRows((result.data ?? []) as Conta[])
    setLoading(false)
  }, [])
  useEffect(() => { void load() }, [load])

  const visible = useMemo(() => rows.filter(row => (!query || `${row.codigo} ${row.nome}`.toLocaleLowerCase('pt-BR').includes(query.toLocaleLowerCase('pt-BR'))) && (!natureza || row.natureza === natureza)), [rows, query, natureza])
  const ordered = useMemo(() => {
    const byParent = new Map<string, Conta[]>()
    for (const row of visible) { const key = row.parent_id ?? ''; byParent.set(key, [...(byParent.get(key) ?? []), row]) }
    const output: Array<{ row: Conta; depth: number }> = []
    const visit = (parent: string, depth: number, seen: Set<string>) => {
      for (const row of byParent.get(parent) ?? []) { if (seen.has(row.id)) continue; output.push({ row, depth }); const next = new Set(seen); next.add(row.id); visit(row.id, depth + 1, next) }
    }
    visit('', 0, new Set())
    for (const row of visible) if (!output.some(item => item.row.id === row.id)) output.push({ row, depth: Math.max(0, row.nivel - 1) })
    return output
  }, [visible])

  const edit = (row: Conta) => { setSelected(row.id); setMessage(''); setError(''); setForm({ codigo: row.codigo, nome: row.nome, parent_id: row.parent_id ?? '', nivel: String(row.nivel), natureza: row.natureza, tipo_saldo: row.tipo_saldo, ativo: row.ativo, observacoes: row.observacoes ?? '' }) }
  const save = async (event: FormEvent) => {
    event.preventDefault(); setError(''); setMessage('')
    if (!canEdit) { setError('Perfil sem permissão para alterar o plano de contas.'); return }
    const company = await supabase.rpc('erp_current_empresa_id')
    if (company.error || !company.data) { setError(company.error?.message ?? 'Empresa da sessão não identificada.'); return }
    if (selected === form.parent_id) { setError('Uma conta não pode ser o próprio grupo superior.'); return }
    setBusy(true)
    const payload = { empresa_id: String(company.data), codigo: form.codigo.trim(), nome: form.nome.trim(), nivel: Number(form.nivel), parent_id: form.parent_id || null, natureza: form.natureza, tipo_saldo: form.tipo_saldo, ativo: form.ativo, observacoes: form.observacoes.trim() || null, atualizado_em: new Date().toISOString() }
    const result = selected ? await supabase.from('erp_fiscal_grupos_contabeis').update(payload).eq('empresa_id', String(company.data)).eq('id', selected) : await supabase.from('erp_fiscal_grupos_contabeis').insert(payload)
    if (result.error) setError(result.error.message)
    else { setMessage('Conta salva.'); setSelected(null); setForm(vazio); await load() }
    setBusy(false)
  }
  const reset = () => { setSelected(null); setForm(vazio); setError(''); setMessage('') }
  const exportCsv = () => {
    const values = [['Nível', 'Código', 'Conta', 'Grupo superior', 'Natureza', 'Tipo de saldo', 'Status'], ...ordered.map(({ row }) => [row.nivel, row.codigo, row.nome, rows.find(parent => parent.id === row.parent_id)?.codigo ?? '', naturezaLabel[row.natureza], row.tipo_saldo, row.ativo ? 'Ativa' : 'Inativa'])]
    const csv = '\ufeff' + values.map(row => row.map(value => `"${String(value).replaceAll('"', '""')}"`).join(';')).join('\r\n')
    const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); link.download = 'plano-de-contas.csv'; link.click(); URL.revokeObjectURL(link.href)
  }

  return <main className="erp-page-v3">
    <header className="erp-page-header-v3"><div><span className="erp-eyebrow">FINANCEIRO • CONTROLADORIA</span><h1>Plano de Contas</h1><p>Estrutura hierárquica, natureza e classificação das contas da empresa.</p></div><button className="erp-btn-secondary" onClick={() => void load()} disabled={loading}><RefreshCw size={15}/> Atualizar</button></header>
    {(error || message) && <div role={error ? 'alert' : 'status'} className={error ? 'erp-alert-error' : 'rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800'}>{error || message}</div>}
    <section className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
      <div className="erp-card-v3 min-w-0"><div className="grid gap-2 border-b border-slate-200 p-3 sm:grid-cols-[minmax(200px,1fr)_180px]"><label className="relative"><span className="sr-only">Código ou nome da conta</span><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input className="w-full pl-9" value={query} onChange={e => setQuery(e.target.value)} placeholder="Código / nome da conta"/></label><select aria-label="Natureza" value={natureza} onChange={e => setNatureza(e.target.value)}><option value="">Todas as naturezas</option>{Object.entries(naturezaLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div><div className="erp-table-head-v3"><div><h2>Árvore hierárquica do plano</h2><p>{visible.length} contas na visualização</p></div><div className="flex items-center gap-2"><button className="erp-btn-secondary" type="button" onClick={exportCsv}><Download size={14}/> Exportar CSV</button><BookOpen size={18}/></div></div><div className="erp-table-scroll"><table className="erp-table-v3 min-w-[640px]"><thead><tr><th>Nível / código</th><th>Nome da conta</th><th>Natureza</th><th>Tipo</th><th>Status</th></tr></thead><tbody>{ordered.map(({ row, depth }) => <tr key={row.id} onClick={() => edit(row)} className="cursor-pointer"><td className="font-mono font-semibold">{row.nivel} · {row.codigo}</td><td><span style={{ paddingInlineStart: `${Math.min(depth, 8) * 16}px` }} className={row.tipo_saldo === 'SINTETICA' ? 'font-bold' : ''}>{row.nome}</span></td><td>{naturezaLabel[row.natureza]}</td><td>{row.tipo_saldo === 'ANALITICA' ? 'Analítica' : 'Sintética'}</td><td><span className={row.ativo ? 'erp-badge-ok' : 'erp-badge-warn'}>{row.ativo ? 'Ativa' : 'Inativa'}</span></td></tr>)}{!loading && ordered.length === 0 && <tr><td colSpan={5} className="py-10 text-center text-slate-500">Nenhuma conta cadastrada. Use o formulário ao lado para iniciar a estrutura.</td></tr>}</tbody></table></div></div>
      <section className="erp-card-v3 p-4"><div className="mb-4 flex items-start justify-between"><div><h2 className="font-bold">{selected ? 'Editar conta' : 'Nova conta'}</h2><p className="mt-1 text-xs text-slate-500">As contas permanecem isoladas por empresa.</p></div><button className="erp-btn-secondary" type="button" onClick={reset} disabled={!canEdit}>Nova</button></div><form onSubmit={e => void save(e)} className="grid gap-3 sm:grid-cols-2"><fieldset disabled={!canEdit} className="contents"><label>Código estruturado *<input required maxLength={40} value={form.codigo} onChange={e => setForm({ ...form, codigo: e.target.value })} placeholder="Ex.: 1.01.01"/></label><label>Nível hierárquico *<input required type="number" min="1" max="12" value={form.nivel} onChange={e => setForm({ ...form, nivel: e.target.value })}/></label><label className="sm:col-span-2">Nome da conta *<input required maxLength={160} value={form.nome} onChange={e => setForm({ ...form, nome: e.target.value })}/></label><label className="sm:col-span-2">Grupo superior<select value={form.parent_id} onChange={e => setForm({ ...form, parent_id: e.target.value })}><option value="">Sem grupo superior</option>{rows.filter(row => row.id !== selected && row.tipo_saldo === 'SINTETICA').map(row => <option key={row.id} value={row.id}>{row.codigo} · {row.nome}</option>)}</select></label><label>Natureza<select value={form.natureza} onChange={e => setForm({ ...form, natureza: e.target.value as Natureza })}>{Object.entries(naturezaLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><label>Tipo de saldo<select value={form.tipo_saldo} onChange={e => setForm({ ...form, tipo_saldo: e.target.value as TipoSaldo })}><option value="SINTETICA">Sintética</option><option value="ANALITICA">Analítica</option></select></label><label className="sm:col-span-2">Regras / observações<textarea rows={3} maxLength={1000} value={form.observacoes} onChange={e => setForm({ ...form, observacoes: e.target.value })}/></label><label className="flex items-center gap-2 sm:col-span-2"><input type="checkbox" checked={form.ativo} onChange={e => setForm({ ...form, ativo: e.target.checked })}/> Conta ativa</label><div className="flex justify-end gap-2 border-t border-slate-200 pt-3 sm:col-span-2"><button type="button" className="erp-btn-secondary" onClick={reset}>Cancelar</button><button type="submit" disabled={busy || !canEdit} className="erp-btn-primary"><Save size={15}/>{busy ? 'Salvando…' : 'Salvar conta'}</button></div></fieldset></form></section>
    </section>
  </main>
}
