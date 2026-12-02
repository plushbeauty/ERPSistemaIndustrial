/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-02
 * @REVISAO: REV-PLANO-CONTAS-HIERARQUICO-20261202-01 — hierarquia por empresa, natureza, saldo e trilha de atualização.
 */
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { BookOpen, Download, Plus, RefreshCw, Save, Search } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import { fetchAllPages } from '../lib/supabasePagination'

type Natureza = 'RECEITA' | 'DESPESA' | 'ATIVO' | 'PASSIVO' | 'PATRIMONIO' | 'SEM_CLASSIFICACAO'
type TipoSaldo = 'ANALITICA' | 'SINTETICA'
type Conta = { id: string; empresa_id: string; codigo: string; nome: string; nivel: number; parent_id: string | null; natureza: Natureza; tipo_saldo: TipoSaldo; ativo: boolean; observacoes: string | null; criado_em: string; atualizado_em: string }
type FormConta = { codigo: string; nome: string; parent_id: string; natureza: Natureza; tipo_saldo: TipoSaldo; ativo: boolean; observacoes: string }
const vazio: FormConta = { codigo: '', nome: '', parent_id: '', natureza: 'SEM_CLASSIFICACAO', tipo_saldo: 'SINTETICA', ativo: true, observacoes: '' }
const naturezaLabel: Record<Natureza, string> = { RECEITA: 'Receita', DESPESA: 'Despesa', ATIVO: 'Ativo', PASSIVO: 'Passivo', PATRIMONIO: 'Patrimônio líquido', SEM_CLASSIFICACAO: 'Sem classificação' }
const input = 'h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs text-slate-800 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100'
const label = 'mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500'
const button = 'inline-flex h-9 items-center justify-center gap-2 rounded-md px-3 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-50'
const csvCell = (value: unknown) => { const raw = String(value ?? ''); const safe = /^[=+\\-@\\t\\r]/.test(raw) ? "'" + raw : raw; return '"' + safe.replaceAll('"', '""') + '"' }

export default function FinanceiroPlanoContas() {
  const [rows, setRows] = useState<Conta[]>([])
  const [company, setCompany] = useState('')
  const [selected, setSelected] = useState<string | null>(null)
  const [form, setForm] = useState<FormConta>(vazio)
  const [query, setQuery] = useState('')
  const [natureza, setNatureza] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try {
      const current = await supabase.rpc('erp_current_empresa_id')
      if (current.error) throw current.error
      if (typeof current.data !== 'string' || !current.data) throw new Error('Empresa da sessão não identificada.')
      setCompany(current.data)
      const result = await fetchAllPages<Conta>((from, to) => supabase.from('erp_fiscal_grupos_contabeis')
        .select('id,empresa_id,codigo,nome,nivel,parent_id,natureza,tipo_saldo,ativo,observacoes,criado_em,atualizado_em', { count: 'exact' })
        .eq('empresa_id', current.data).order('codigo').order('id').range(from, to))
      setRows(result)
    } catch (cause) {
      const detail = cause instanceof Error ? cause.message : 'Falha ao carregar o plano de contas.'
      setError(detail.includes('column') || detail.includes('schema cache') ? 'A estrutura hierárquica ainda não está disponível no banco. Verifique a migration do Plano de Contas.' : detail)
    } finally { setLoading(false) }
  }, [])
  useEffect(() => { void load() }, [load])

  const visible = useMemo(() => {
    const matches = rows.filter(row => (!query || `${row.codigo} ${row.nome}`.toLocaleLowerCase('pt-BR').includes(query.toLocaleLowerCase('pt-BR'))) && (!natureza || row.natureza === natureza))
    const ids = new Set(matches.map(row => row.id))
    for (const row of matches) {
      let parentId = row.parent_id
      const seen = new Set<string>()
      while (parentId && !seen.has(parentId)) {
        seen.add(parentId)
        const parent = rows.find(item => item.id === parentId)
        if (!parent) break
        ids.add(parent.id); parentId = parent.parent_id
      }
    }
    return rows.filter(row => ids.has(row.id))
  }, [rows, query, natureza])

  const ordered = useMemo(() => {
    const byParent = new Map<string, Conta[]>()
    for (const row of visible) {
      const key = row.parent_id ?? ''
      byParent.set(key, [...(byParent.get(key) ?? []), row])
    }
    for (const children of byParent.values()) children.sort((a, b) => a.codigo.localeCompare(b.codigo, 'pt-BR', { numeric: true }))
    const output: Array<{ row: Conta; depth: number }> = []
    const visited = new Set<string>()
    const visit = (parent: string, depth: number) => {
      for (const row of byParent.get(parent) ?? []) {
        if (visited.has(row.id)) continue
        visited.add(row.id); output.push({ row, depth }); visit(row.id, depth + 1)
      }
    }
    visit('', 0)
    for (const row of visible) if (!visited.has(row.id)) { output.push({ row, depth: Math.max(0, Math.min(11, row.nivel - 1)) }); visited.add(row.id); visit(row.id, Math.max(0, row.nivel)) }
    return output
  }, [visible])

  const descendants = useMemo(() => {
    const map = new Map<string, Set<string>>()
    for (const row of rows) {
      let parentId = row.parent_id
      const seen = new Set<string>()
      while (parentId && !seen.has(parentId)) {
        seen.add(parentId)
        if (!map.has(parentId)) map.set(parentId, new Set())
        map.get(parentId)!.add(row.id)
        parentId = rows.find(item => item.id === parentId)?.parent_id ?? null
      }
    }
    return map
  }, [rows])

  const edit = (row: Conta) => {
    setSelected(row.id); setMessage(''); setError('')
    setForm({ codigo: row.codigo, nome: row.nome, parent_id: row.parent_id ?? '', natureza: row.natureza, tipo_saldo: row.tipo_saldo, ativo: row.ativo, observacoes: row.observacoes ?? '' })
  }
  const reset = () => { setSelected(null); setForm(vazio); setError(''); setMessage('') }
  const update = <K extends keyof FormConta,>(key: K, value: FormConta[K]) => setForm(current => ({ ...current, [key]: value }))

  const save = async (event: FormEvent) => {
    event.preventDefault(); setError(''); setMessage('')
    const current = await supabase.rpc('erp_current_empresa_id')
    if (current.error || !current.data) { setError(current.error?.message ?? 'Empresa da sessão não identificada.'); return }
    const empresa = String(current.data)
    const parent = form.parent_id ? rows.find(row => row.id === form.parent_id && row.empresa_id === empresa) : null
    if (form.parent_id && !parent) { setError('O grupo superior não pertence à empresa ativa ou não está disponível.'); return }
    if (parent && parent.tipo_saldo !== 'SINTETICA') { setError('Somente contas sintéticas podem ser grupos superiores.'); return }
    if (selected && (form.parent_id === selected || descendants.get(selected)?.has(form.parent_id))) { setError('A hierarquia não pode criar autorreferência ou ciclo.'); return }
    const nivel = parent ? parent.nivel + 1 : 1
    if (nivel > 12) { setError('O plano de contas permite no máximo 12 níveis.'); return }
    if (!form.codigo.trim() || !form.nome.trim()) { setError('Código e nome são obrigatórios.'); return }
    setBusy(true)
    try {
      const payload = { empresa_id: empresa, codigo: form.codigo.trim(), nome: form.nome.trim(), nivel, parent_id: form.parent_id || null, natureza: form.natureza, tipo_saldo: form.tipo_saldo, ativo: form.ativo, observacoes: form.observacoes.trim() || null, atualizado_em: new Date().toISOString() }
      const result = selected
        ? await supabase.from('erp_fiscal_grupos_contabeis').update(payload).eq('empresa_id', empresa).eq('id', selected).select('id').maybeSingle()
        : await supabase.from('erp_fiscal_grupos_contabeis').insert(payload).select('id').single()
      if (result.error) throw result.error
      if (!result.data?.id) throw new Error('Nenhuma conta foi confirmada pelo banco. Confira a permissão financeira e o RLS.')
      setMessage('Conta salva e confirmada no banco.'); reset(); await load()
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível salvar a conta.') }
    finally { setBusy(false) }
  }

  const exportCsv = () => {
    const values = [['Nível', 'Código', 'Conta', 'Grupo superior', 'Natureza', 'Tipo de saldo', 'Status'], ...ordered.map(({ row }) => [row.nivel, row.codigo, row.nome, rows.find(parent => parent.id === row.parent_id)?.codigo ?? '', naturezaLabel[row.natureza], row.tipo_saldo, row.ativo ? 'Ativa' : 'Inativa'])]
    const csv = '\ufeff' + values.map(row => row.map(csvCell).join(';')).join('\r\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a'); link.href = url; link.download = 'plano-de-contas.csv'; link.click(); URL.revokeObjectURL(url)
  }

  return <main className="erp-page-v3">
    <header className="erp-page-header-v3"><div><span className="erp-eyebrow">FINANCEIRO • CONTROLADORIA</span><h1>Plano de Contas</h1><p>Estrutura hierárquica, natureza e classificação contábil da empresa ativa.</p></div><button type="button" className="erp-btn-secondary" onClick={() => void load()} disabled={loading}><RefreshCw size={15}/> Atualizar</button></header>
    {(error || message) && <div role={error ? 'alert' : 'status'} className={error ? 'erp-alert-error' : 'rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800'}>{error || message}</div>}
    <section className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
      <div className="erp-card-v3 min-w-0">
        <div className="grid gap-2 border-b border-slate-200 p-3 sm:grid-cols-[minmax(200px,1fr)_180px]">
          <label className="relative"><span className="sr-only">Código ou nome da conta</span><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input className={input + ' pl-9'} value={query} onChange={e => setQuery(e.target.value)} placeholder="Código / nome da conta"/></label>
          <select className={input} aria-label="Natureza" value={natureza} onChange={e => setNatureza(e.target.value)}><option value="">Todas as naturezas</option>{Object.entries(naturezaLabel).map(([value, text]) => <option key={value} value={value}>{text}</option>)}</select>
        </div>
        <div className="erp-table-head-v3"><div><h2>Árvore hierárquica do plano</h2><p>{visible.length} contas na visualização · {rows.length} cadastradas</p></div><div className="flex items-center gap-2"><button type="button" className="erp-btn-secondary" onClick={exportCsv}><Download size={14}/> Exportar CSV</button><BookOpen size={18}/></div></div>
        <div className="erp-table-scroll"><table className="erp-table-v3 min-w-[640px]"><thead><tr><th>Nível / código</th><th>Nome da conta</th><th>Natureza</th><th>Tipo</th><th>Status</th></tr></thead><tbody>
          {ordered.map(({ row, depth }) => <tr key={row.id} onClick={() => edit(row)} className={`cursor-pointer ${selected === row.id ? 'bg-sky-50' : ''}`}><td className="font-mono font-semibold">{row.nivel} · {row.codigo}</td><td><span style={{ paddingInlineStart: `${Math.min(depth, 8) * 16}px` }} className={row.tipo_saldo === 'SINTETICA' ? 'font-bold' : ''}>{row.nome}</span></td><td>{naturezaLabel[row.natureza]}</td><td>{row.tipo_saldo === 'ANALITICA' ? 'Analítica' : 'Sintética'}</td><td><span className={row.ativo ? 'erp-badge-ok' : 'erp-badge-warn'}>{row.ativo ? 'Ativa' : 'Inativa'}</span></td></tr>)}
          {!loading && ordered.length === 0 && <tr><td colSpan={5} className="py-10 text-center text-slate-500">Nenhuma conta cadastrada. Use o formulário para iniciar o plano.</td></tr>}
        </tbody></table>{loading && <p className="p-4 text-xs text-slate-500">Carregando plano de contas…</p>}</div>
      </div>
      <section className="erp-card-v3 p-4">
        <div className="mb-4 flex items-start justify-between"><div><h2 className="font-bold">{selected ? 'Editar conta' : 'Nova conta'}</h2><p className="mt-1 text-xs text-slate-500">Isolamento por empresa e hierarquia validada no banco.</p></div><button type="button" className="erp-btn-secondary" onClick={reset}><Plus size={14}/> Nova</button></div>
        <form onSubmit={e => void save(e)} className="grid gap-3 sm:grid-cols-2">
          <label className={label}>Código estruturado *<input className={input} required maxLength={40} value={form.codigo} onChange={e => update('codigo', e.target.value)} placeholder="Ex.: 1.01.01"/></label>
          <label className={label}>Nível calculado<input className={input + ' bg-slate-50'} readOnly value={form.parent_id ? String((rows.find(row => row.id === form.parent_id)?.nivel ?? 0) + 1) : '1'}/></label>
          <label className={label + ' sm:col-span-2'}>Nome da conta *<input className={input} required maxLength={160} value={form.nome} onChange={e => update('nome', e.target.value)}/></label>
          <label className={label + ' sm:col-span-2'}>Grupo superior<select className={input} value={form.parent_id} onChange={e => update('parent_id', e.target.value)}><option value="">Sem grupo superior</option>{rows.filter(row => row.id !== selected && row.tipo_saldo === 'SINTETICA' && !descendants.get(selected ?? '')?.has(row.id)).map(row => <option key={row.id} value={row.id}>{row.codigo} · {row.nome}</option>)}</select></label>
          <label className={label}>Natureza<select className={input} value={form.natureza} onChange={e => update('natureza', e.target.value as Natureza)}>{Object.entries(naturezaLabel).map(([value, text]) => <option key={value} value={value}>{text}</option>)}</select></label>
          <label className={label}>Tipo de saldo<select className={input} value={form.tipo_saldo} onChange={e => update('tipo_saldo', e.target.value as TipoSaldo)}><option value="SINTETICA">Sintética</option><option value="ANALITICA">Analítica</option></select></label>
          <label className={label + ' sm:col-span-2'}>Regras / observações<textarea className={input + ' min-h-[76px] py-2'} rows={3} maxLength={1000} value={form.observacoes} onChange={e => update('observacoes', e.target.value)}/></label>
          <label className="flex items-center gap-2 text-xs sm:col-span-2"><input type="checkbox" checked={form.ativo} onChange={e => update('ativo', e.target.checked)}/> Conta ativa (inativação lógica; sem exclusão)</label>
          <div className="flex justify-end gap-2 border-t border-slate-200 pt-3 sm:col-span-2"><button type="button" className="erp-btn-secondary" onClick={reset}>Cancelar</button><button type="submit" disabled={busy || loading} className="erp-btn-primary"><Save size={15}/>{busy ? 'Salvando…' : 'Salvar conta'}</button></div>
        </form>
      </section>
    </section>
  </main>
}
