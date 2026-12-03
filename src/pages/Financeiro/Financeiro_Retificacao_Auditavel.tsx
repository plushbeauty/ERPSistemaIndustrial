/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-11-30
 * @REVISAO: REV-FIN-RETIFICACAO-AUDITAVEL-20261130-01 — retificação segura de títulos manuais com histórico imutável e redistribuição do saldo aberto.
 */
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { RefreshCw, Save, Search } from 'lucide-react'
import { supabase } from '../../lib/supabaseClient'
import { fetchAllPages } from '../../lib/supabasePagination'

type Title = { id: string; tipo: 'PAGAR' | 'RECEBER'; descricao: string; documento: string | null; categoria: string | null; centro_custo: string | null; data_emissao: string; valor_total: number; status: string; origem_tipo: string }
type Parcela = { titulo_id: string; vencimento: string; saldo: number; status: string }
type Audit = { id: string; titulo_id: string; parcela_id: string | null; tipo_retificacao: string; justificativa: string; anexo_path: string | null; dados_antes: Record<string, unknown>; dados_depois: Record<string, unknown>; criado_em: string; usuario_id: string }
const money = (value: number) => value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const dateBr = (value: string) => value ? new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString('pt-BR') : '—'
const dueInSnapshot = (snapshot: Record<string, unknown>) => {
  const parcelas = Array.isArray(snapshot.parcelas) ? snapshot.parcelas as Array<{ vencimento?: string; saldo?: number; status?: string }> : []
  return parcelas.find(parcela => Number(parcela.saldo) > 0 && parcela.status !== 'CANCELADO')?.vencimento ?? parcelas[0]?.vencimento ?? ''
}

export default function FinanceiroRetificacao() {
  const [titles, setTitles] = useState<Title[]>([])
  const [dueDates, setDueDates] = useState<Record<string, string>>({})
  const [audits, setAudits] = useState<Audit[]>([])
  const [selectedId, setSelectedId] = useState('')
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [canEdit, setCanEdit] = useState(false)
  const [retificationRpcReady, setRetificationRpcReady] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [attachment, setAttachment] = useState<File | null>(null)
  const [form, setForm] = useState({ value: '', date: '', category: '', center: '', reason: 'Correção cadastral', justification: '' })
  const selected = titles.find(title => title.id === selectedId) ?? null
  const load = useCallback(async () => {
    setLoading(true); setError('')
    try {
      const [tenant, canView, canLaunch, rpcProbe] = await Promise.all([
        supabase.rpc('erp_current_empresa_id'),
        supabase.rpc('erp_has_permission', { p_modulo: 'financeiro', p_acao: 'ver' }),
        supabase.rpc('erp_has_permission', { p_modulo: 'financeiro', p_acao: 'lancar' }),
        // Probe sem efeito: título nulo faz a RPC existente rejeitar antes de qualquer gravação.
        supabase.rpc('erp_financeiro_retificar_titulo', { p_titulo_id: null, p_novo_valor: 1, p_nova_data: '2000-01-01', p_nova_categoria: null, p_novo_centro_custo: null, p_motivo: 'VERIFICACAO', p_justificativa: 'Verificação de disponibilidade da RPC.', p_anexo_path: null }),
      ])
      for (const result of [tenant, canView, canLaunch]) if (result.error) throw result.error
      if (!tenant.data) throw new Error('Empresa da sessão não identificada.')
      if (canView.data !== true) throw new Error('Perfil sem permissão para visualizar a auditoria financeira.')
      const rpcReady = rpcProbe.error?.code === '22023'
      setRetificationRpcReady(rpcReady)
      setCanEdit(canLaunch.data === true && rpcReady)
      const id = String(tenant.data)
      const [titleRows, auditRows, parcelaRows] = await Promise.all([
        fetchAllPages<Title>((from, to) => supabase.from('erp_financeiro_titulos').select('id,tipo,descricao,documento,categoria,centro_custo,data_emissao,valor_total,status,origem_tipo', { count: 'exact' }).eq('empresa_id', id).eq('origem_tipo', 'MANUAL').in('status', ['ABERTO', 'PARCIAL']).order('criado_em', { ascending: false }).range(from, to)),
        fetchAllPages<Audit>((from, to) => supabase.from('erp_financeiro_retificacoes').select('id,titulo_id,parcela_id,tipo_retificacao,justificativa,anexo_path,dados_antes,dados_depois,criado_em,usuario_id', { count: 'exact' }).eq('empresa_id', id).order('criado_em', { ascending: false }).range(from, to)),
        fetchAllPages<Parcela>((from, to) => supabase.from('erp_financeiro_parcelas').select('titulo_id,vencimento,saldo,status', { count: 'exact' }).eq('empresa_id', id).gt('saldo', 0).neq('status', 'CANCELADO').order('vencimento').range(from, to)),
      ])
      const dates: Record<string, string> = {}
      for (const parcela of parcelaRows) dates[parcela.titulo_id] ??= parcela.vencimento
      setTitles(titleRows); setAudits(auditRows); setDueDates(dates)
    } catch (cause) {
      const detail = cause instanceof Error ? cause.message : 'Falha ao carregar os registros financeiros.'
      setError(detail.includes('erp_financeiro_retificacoes') ? `${detail} Aplique a migração 20261202200000_financeiro_retificacao_auditavel_rpc.sql.` : detail)
    } finally { setLoading(false) }
  }, [])
  useEffect(() => { void load() }, [load])
  const filtered = useMemo(() => titles.filter(title => `${title.descricao} ${title.documento ?? ''} ${title.categoria ?? ''}`.toLocaleLowerCase('pt-BR').includes(query.toLocaleLowerCase('pt-BR'))), [titles, query])

  const choose = (title: Title) => { setSelectedId(title.id); setMessage(''); setError(''); setForm({ value: String(title.valor_total), date: dueDates[title.id] ?? title.data_emissao, category: title.categoria ?? '', center: title.centro_custo ?? '', reason: 'Correção cadastral', justification: '' }) }
  const submit = async (event: FormEvent) => {
    event.preventDefault(); if (!selected || !canEdit || !retificationRpcReady) return
    setBusy(true); setError(''); setMessage('')
    let anexoPath: string | null = null
    try {
      const tenant = await supabase.rpc('erp_current_empresa_id')
      if (tenant.error || !tenant.data) throw tenant.error ?? new Error('Empresa da sessão não identificada.')
      if (attachment) {
        if (attachment.size > 25 * 1024 * 1024) throw new Error('O comprovante excede o limite de 25 MB.')
        const safeName = attachment.name.normalize('NFKD').replace(/[^a-zA-Z0-9._-]/g, '_').slice(-120)
        anexoPath = `${tenant.data}/${selected.id}/${crypto.randomUUID()}-${safeName}`
        const upload = await supabase.storage.from('documentos-erp').upload(anexoPath, attachment, { contentType: attachment.type, upsert: false })
        if (upload.error) throw upload.error
      }
      const result = await supabase.rpc('erp_financeiro_retificar_titulo', { p_titulo_id: selected.id, p_novo_valor: Number(form.value.replace(',', '.')), p_nova_data: form.date, p_nova_categoria: form.category, p_novo_centro_custo: form.center, p_motivo: form.reason, p_justificativa: form.justification, p_anexo_path: anexoPath })
      if (result.error) throw result.error
      setMessage('Retificação gravada; valores anteriores, novos e comprovante foram preservados na trilha de auditoria.'); setSelectedId(''); setAttachment(null); await load()
    } catch (cause) {
      if (anexoPath) await supabase.storage.from('documentos-erp').remove([anexoPath])
      const detail = cause instanceof Error ? cause.message : 'Não foi possível concluir a retificação.'
      setError(detail.includes('erp_financeiro_retificar_titulo') ? `${detail} Aplique a migração 20261202200000_financeiro_retificacao_auditavel_rpc.sql.` : detail)
    }
    setBusy(false)
  }

  return <main className="erp-page-v3">
    <header className="erp-page-header-v3"><div><span className="erp-eyebrow">FINANCEIRO • AUDITORIA</span><h1>Retificação Financeira</h1><p>Corrija títulos manuais em aberto sem apagar o histórico financeiro original.</p></div><button className="erp-btn-secondary" onClick={() => void load()} disabled={loading}><RefreshCw size={15}/> Atualizar</button></header>
    {(error || message) && <div role={error ? 'alert' : 'status'} className={error ? 'erp-alert-error' : 'rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800'}>{error || message}</div>}
    <section className="mb-4 grid gap-4 xl:grid-cols-[1fr_1.08fr]">
      <div className="erp-card-v3 min-w-0"><div className="border-b border-slate-200 p-3"><label className="relative block"><span className="sr-only">Buscar título</span><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input className="w-full pl-9" value={query} onChange={e => setQuery(e.target.value)} placeholder="ID / documento / descrição"/></label></div><div className="erp-table-head-v3"><div><h2>Lançamentos elegíveis</h2><p>Títulos manuais ainda em aberto ou parcialmente baixados.</p></div><span className="erp-count">{filtered.length}</span></div><div className="max-h-[470px] overflow-auto"><table className="erp-table-v3 min-w-[560px]"><thead className="sticky top-0"><tr><th>Data</th><th>Descrição / documento</th><th>Tipo</th><th>Valor</th><th>Status</th></tr></thead><tbody>{filtered.map(title => <tr key={title.id} onClick={() => choose(title)} className={`cursor-pointer ${selectedId === title.id ? 'bg-sky-50' : ''}`}><td>{dateBr(title.data_emissao)}</td><td><strong>{title.descricao}</strong><small className="block text-slate-500">{title.documento || title.id.slice(0, 8)}</small></td><td>{title.tipo === 'PAGAR' ? 'A pagar' : 'A receber'}</td><td className="font-semibold">{money(Number(title.valor_total))}</td><td>{title.status}</td></tr>)}{!loading && filtered.length === 0 && <tr><td colSpan={5} className="py-10 text-center text-slate-500">Nenhum título elegível para retificação.</td></tr>}</tbody></table></div></div>
      <section className="erp-card-v3 p-4"><div className="mb-4"><h2 className="font-bold">Formulário de retificação e auditoria</h2><p className="mt-1 text-xs text-slate-500">Selecione um lançamento; títulos integrados a pedido devem ser corrigidos na origem.</p>{!canEdit && <p className="mt-2 text-xs font-semibold text-amber-700">{!retificationRpcReady ? 'Retificação em modo somente leitura: a RPC transacional ainda não está aplicada. Aplique a migration 20261202200000_financeiro_retificacao_auditavel_rpc.sql.' : 'Perfil somente leitura: solicite a permissão Financeiro · Lançar para retificar.'}</p>}</div>{selected ? <><div className="mb-4 grid gap-2 rounded-md bg-slate-50 p-3 text-sm sm:grid-cols-2"><span><b>Documento:</b> {selected.documento || '—'}</span><span><b>Tipo:</b> {selected.tipo === 'PAGAR' ? 'A pagar' : 'A receber'}</span><span><b>Valor original:</b> {money(Number(selected.valor_total))}</span><span><b>Emissão original:</b> {dateBr(selected.data_emissao)}</span><span><b>Categoria original:</b> {selected.categoria || '—'}</span><span><b>Centro de custo original:</b> {selected.centro_custo || '—'}</span><span className="sm:col-span-2"><b>Descrição:</b> {selected.descricao}</span></div><form onSubmit={e => void submit(e)} className="grid gap-3 sm:grid-cols-2"><fieldset disabled={!canEdit} className="contents"><label>Valor original (R$)<input disabled value={money(Number(selected.valor_total))}/></label><label>Nova data / vencimento<input required type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })}/></label><label>Novo valor (R$)<input required min="0.01" step="0.01" type="number" value={form.value} onChange={e => setForm({ ...form, value: e.target.value })}/></label><label>Nova categoria<input value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}/></label><label>Novo centro de custo<input value={form.center} onChange={e => setForm({ ...form, center: e.target.value })}/></label><label>Motivo<select value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })}><option>Correção cadastral</option><option>Reprogramação financeira</option><option>Correção de valor</option><option>Correção de classificação</option><option>Outro</option></select></label><label className="sm:col-span-2">Anexo comprovante<input type="file" accept="application/pdf,image/png,image/jpeg,image/webp,text/plain,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel" onChange={e => setAttachment(e.target.files?.[0] ?? null)}/><small className="text-slate-500">{attachment ? attachment.name : 'PDF, imagem ou TXT; máximo 25 MB.'}</small></label><label className="sm:col-span-2">Justificativa obrigatória<textarea required minLength={12} maxLength={2000} rows={4} value={form.justification} onChange={e => setForm({ ...form, justification: e.target.value })} placeholder="Explique o motivo da alteração e a referência documental."/></label><div className="flex justify-end gap-2 border-t border-slate-200 pt-3 sm:col-span-2"><button type="button" className="erp-btn-secondary" onClick={() => setSelectedId('')}>Cancelar</button><button type="submit" className="erp-btn-primary" disabled={busy || !canEdit || !retificationRpcReady}><Save size={15}/>{busy ? 'Gravando…' : 'Confirmar retificação'}</button></div></fieldset></form></> : <div className="grid min-h-[320px] place-items-center rounded-md border border-dashed border-slate-300 text-sm text-slate-500">Selecione um lançamento para retificar.</div>}</section>
    </section>
    <section className="erp-card-v3"><div className="erp-table-head-v3"><div><h2>Histórico de retificações</h2><p>Registro somente de leitura com usuário, data, justificativa e retratos antes/depois.</p></div><span className="erp-count">{audits.length} registros</span></div><div className="erp-table-scroll"><table className="erp-table-v3 min-w-[760px]"><thead><tr><th>Data/hora</th><th>Título</th><th>Usuário</th><th>Campo / alteração</th><th>Vencimento original</th><th>Vencimento novo</th><th>Valor anterior</th><th>Valor novo</th><th>Motivo</th><th>Anexo</th></tr></thead><tbody>{audits.map(audit => { const before = audit.dados_antes as Record<string, unknown>; const after = audit.dados_depois as Record<string, unknown>; const beforeTitle = (before.titulo as Record<string, unknown> | undefined) ?? before; const afterTitle = (after.titulo as Record<string, unknown> | undefined) ?? after; return <tr key={audit.id}><td>{new Date(audit.criado_em).toLocaleString('pt-BR')}</td><td>{audit.titulo_id.slice(0, 8)}</td><td>{audit.usuario_id.slice(0, 8)}</td><td>Valor · vencimento · classificação</td><td>{dateBr(dueInSnapshot(before))}</td><td>{dateBr(dueInSnapshot(after))}</td><td>{money(Number(beforeTitle.valor_total ?? 0))}</td><td>{money(Number(afterTitle.valor_total ?? 0))}</td><td title={audit.justificativa}>{audit.tipo_retificacao}</td><td>{audit.anexo_path ? audit.anexo_path.split("/").pop() : "—"}</td></tr> })}{audits.length === 0 && <tr><td colSpan={10} className="py-8 text-center text-slate-500">Nenhuma retificação registrada.</td></tr>}</tbody></table></div></section>
  </main>
}
