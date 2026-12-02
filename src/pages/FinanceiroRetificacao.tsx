/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-02
 * @REVISAO: REV-FIN-RETIFICACAO-AUDITAVEL-20261202-01 — RPC transacional existente, snapshots imutáveis e anexo por empresa.
 */
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { FileText, RefreshCw, Save, Search, ShieldCheck } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import { fetchAllPages } from '../lib/supabasePagination'

type Kind = 'PAGAR' | 'RECEBER'
type RetificationType = 'CORRECAO_VALOR' | 'ALTERACAO_VENCIMENTO' | 'RECLASSIFICACAO' | 'TROCA_CONTA'
type Title = { id: string; tipo: Kind; descricao: string; documento: string | null; categoria: string | null; centro_custo: string | null; data_emissao: string; valor_total: number; status: string; origem_tipo: string }
type Parcel = { id: string; titulo_id: string; numero: number; vencimento: string; valor: number; saldo: number; juros: number; multa: number; desconto: number; status: string }
type Audit = { id: string; titulo_id: string; parcela_id: string | null; tipo_retificacao: string; dados_antes: Record<string, unknown>; dados_depois: Record<string, unknown>; justificativa: string; anexo_path: string | null; usuario_id: string; criado_em: string }
const money = (value: number) => Number(value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const dateBr = (value: unknown) => typeof value === 'string' && value ? new Date(value.slice(0, 10) + 'T00:00:00').toLocaleDateString('pt-BR') : '—'
const typeLabel: Record<RetificationType, string> = { CORRECAO_VALOR: 'Correção de valor', ALTERACAO_VENCIMENTO: 'Alteração de vencimento', RECLASSIFICACAO: 'Reclassificação', TROCA_CONTA: 'Troca de conta bancária' }
const input = 'h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs text-slate-800 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100'
const label = 'mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500'

export default function FinanceiroRetificacao() {
  const [company, setCompany] = useState('')
  const [titles, setTitles] = useState<Title[]>([])
  const [parcels, setParcels] = useState<Parcel[]>([])
  const [audits, setAudits] = useState<Audit[]>([])
  const [selectedId, setSelectedId] = useState('')
  const [parcelId, setParcelId] = useState('')
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [attachment, setAttachment] = useState<File | null>(null)
  const [form, setForm] = useState({ value: '', date: '', category: '', center: '', type: 'CORRECAO_VALOR' as RetificationType, interest: '0', fine: '0', discount: '0', justification: '' })
  const selected = titles.find(title => title.id === selectedId) ?? null
  const selectedParcels = useMemo(() => parcels.filter(parcel => parcel.titulo_id === selectedId && parcel.saldo > 0 && parcel.status !== 'CANCELADO'), [parcels, selectedId])
  const selectedParcel = selectedParcels.find(parcel => parcel.id === parcelId) ?? selectedParcels[0] ?? null

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try {
      const tenant = await supabase.rpc('erp_current_empresa_id')
      if (tenant.error) throw tenant.error
      if (typeof tenant.data !== 'string' || !tenant.data) throw new Error('Empresa ativa não identificada.')
      const id = tenant.data; setCompany(id)
      const [titleRows, parcelRows, auditRows] = await Promise.all([
        fetchAllPages<Title>((from, to) => supabase.from('erp_financeiro_titulos').select('id,tipo,descricao,documento,categoria,centro_custo,data_emissao,valor_total,status,origem_tipo', { count: 'exact' }).eq('empresa_id', id).eq('origem_tipo', 'MANUAL').in('status', ['ABERTO', 'PARCIAL']).order('criado_em', { ascending: false }).order('id', { ascending: false }).range(from, to)),
        fetchAllPages<Parcel>((from, to) => supabase.from('erp_financeiro_parcelas').select('id,titulo_id,numero,vencimento,valor,saldo,juros,multa,desconto,status', { count: 'exact' }).eq('empresa_id', id).gt('saldo', 0).neq('status', 'CANCELADO').order('vencimento').order('id').range(from, to)),
        fetchAllPages<Audit>((from, to) => supabase.from('erp_financeiro_retificacoes').select('id,titulo_id,parcela_id,tipo_retificacao,dados_antes,dados_depois,justificativa,anexo_path,usuario_id,criado_em', { count: 'exact' }).eq('empresa_id', id).order('criado_em', { ascending: false }).order('id', { ascending: false }).range(from, to)),
      ])
      setTitles(titleRows); setParcels(parcelRows); setAudits(auditRows)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Falha ao carregar os registros financeiros.')
    } finally { setLoading(false) }
  }, [])
  useEffect(() => { void load() }, [load])

  const filtered = useMemo(() => titles.filter(title => `${title.descricao} ${title.documento ?? ''} ${title.categoria ?? ''}`.toLocaleLowerCase('pt-BR').includes(query.toLocaleLowerCase('pt-BR'))), [titles, query])
  const choose = (title: Title) => {
    const part = parcels.find(parcel => parcel.titulo_id === title.id && parcel.saldo > 0 && parcel.status !== 'CANCELADO')
    setSelectedId(title.id); setParcelId(part?.id ?? ''); setMessage(''); setError(''); setAttachment(null)
    setForm({ value: part ? String(part.valor) : '', date: part?.vencimento ?? '', category: title.categoria ?? '', center: title.centro_custo ?? '', type: 'CORRECAO_VALOR', interest: String(part?.juros ?? 0), fine: String(part?.multa ?? 0), discount: String(part?.desconto ?? 0), justification: '' })
  }
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!selected || !selectedParcel || !company) return
    setBusy(true); setError(''); setMessage('')
    let attachmentPath: string | null = null
    try {
      const value = Number(form.value)
      const interest = Number(form.interest), fine = Number(form.fine), discount = Number(form.discount)
      if (!Number.isFinite(value) || value <= 0 || !form.date || [interest, fine, discount].some(number => !Number.isFinite(number) || number < 0)) throw new Error('Informe valor, vencimento e encargos válidos.')
      if (form.justification.trim().length < 20) throw new Error('A justificativa deve conter no mínimo 20 caracteres.')
      if (attachment) {
        if (attachment.size > 25 * 1024 * 1024) throw new Error('O comprovante excede o limite de 25 MB.')
        const allowed = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'text/plain', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.ms-excel']
        if (!allowed.includes(attachment.type)) throw new Error('Formato de comprovante não permitido.')
        const safeName = attachment.name.normalize('NFKD').replace(/[^a-zA-Z0-9._-]/g, '_').slice(-120)
        attachmentPath = `${company}/${selected.id}/${crypto.randomUUID()}-${safeName}`
        const upload = await supabase.storage.from('documentos-erp').upload(attachmentPath, attachment, { contentType: attachment.type, upsert: false })
        if (upload.error) throw upload.error
      }
      const result = await supabase.rpc('erp_financeiro_retificar_parcela', {
        p_empresa_id: company, p_titulo_id: selected.id, p_parcela_id: selectedParcel.id,
        p_tipo_retificacao: form.type, p_novo_valor: Number(value.toFixed(2)), p_novo_vencimento: form.date,
        p_nova_conta_id: null, p_nova_categoria: form.category.trim() || null, p_novo_centro_custo: form.center.trim() || null,
        p_juros: Number(interest.toFixed(2)), p_multa: Number(fine.toFixed(2)), p_desconto: Number(discount.toFixed(2)),
        p_justificativa: form.justification.trim(), p_anexo_path: attachmentPath,
      })
      if (result.error) throw result.error
      if (!result.data) throw new Error('O banco não retornou o identificador da retificação.')
      setMessage('Retificação concluída pelo RPC transacional. Snapshot anterior/novo e usuário foram registrados na auditoria.')
      setSelectedId(''); setParcelId(''); setAttachment(null); await load()
    } catch (cause) {
      if (attachmentPath) {
        const cleanup = await supabase.storage.from('documentos-erp').remove([attachmentPath])
        if (cleanup.error) setError(`Falha na retificação: ${cause instanceof Error ? cause.message : 'erro desconhecido'}. O anexo temporário não pôde ser removido: ${cleanup.error.message}`)
        else setError(cause instanceof Error ? cause.message : 'Não foi possível concluir a retificação.')
      } else setError(cause instanceof Error ? cause.message : 'Não foi possível concluir a retificação.')
    } finally { setBusy(false) }
  }

  return <main className="erp-page-v3">
    <header className="erp-page-header-v3"><div><span className="erp-eyebrow">FINANCEIRO • AUDITORIA</span><h1>Retificação Financeira</h1><p>Corrija parcelas de títulos manuais em aberto sem apagar o histórico original.</p></div><button type="button" className="erp-btn-secondary" onClick={() => void load()} disabled={loading}><RefreshCw size={15}/> Atualizar</button></header>
    {(error || message) && <div role={error ? 'alert' : 'status'} className={error ? 'erp-alert-error' : 'rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800'}>{error || message}</div>}
    <section className="mb-4 grid gap-4 xl:grid-cols-[1fr_1.08fr]">
      <div className="erp-card-v3 min-w-0">
        <div className="border-b border-slate-200 p-3"><label className="relative block"><span className="sr-only">Buscar título</span><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input className={input + ' pl-9'} value={query} onChange={e => setQuery(e.target.value)} placeholder="Documento / descrição / categoria"/></label></div>
        <div className="erp-table-head-v3"><div><h2>Lançamentos elegíveis</h2><p>Somente títulos manuais em aberto ou parcialmente baixados.</p></div><span className="erp-count">{filtered.length}</span></div>
        <div className="max-h-[470px] overflow-auto"><table className="erp-table-v3 min-w-[620px]"><thead className="sticky top-0"><tr><th>Emissão</th><th>Descrição / documento</th><th>Tipo</th><th>Valor</th><th>Status</th></tr></thead><tbody>
          {filtered.map(title => <tr key={title.id} onClick={() => choose(title)} className={`cursor-pointer ${selectedId === title.id ? 'bg-sky-50' : ''}`}><td>{new Date(title.data_emissao + 'T00:00:00').toLocaleDateString('pt-BR')}</td><td><strong>{title.descricao}</strong><small className="block text-slate-500">{title.documento || title.id.slice(0, 8)}</small></td><td>{title.tipo === 'PAGAR' ? 'A pagar' : 'A receber'}</td><td className="font-semibold">{money(Number(title.valor_total))}</td><td>{title.status}</td></tr>)}
          {!loading && filtered.length === 0 && <tr><td colSpan={5} className="py-10 text-center text-slate-500">Nenhum título manual elegível para retificação.</td></tr>}
        </tbody></table></div>
      </div>
      <section className="erp-card-v3 p-4">
        <div className="mb-4"><h2 className="font-bold">Formulário de retificação e auditoria</h2><p className="mt-1 text-xs text-slate-500">O banco valida a empresa, o período fechado, o saldo pago e as permissões do operador.</p></div>
        {selected ? <form onSubmit={e => void submit(e)} className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-md bg-slate-50 p-3 text-xs sm:col-span-2"><b>{selected.descricao}</b><p className="mt-1 text-slate-500">{selected.documento || selected.id} · {selected.tipo} · {selected.status}</p><p className="mt-1">Valor total do título: {money(Number(selected.valor_total))}</p></div>
          <label className={label + ' sm:col-span-2'}>Parcela a retificar<select required className={input} value={selectedParcel?.id ?? ''} onChange={e => { const part = selectedParcels.find(item => item.id === e.target.value); setParcelId(e.target.value); if (part) setForm(current => ({ ...current, value: String(part.valor), date: part.vencimento, interest: String(part.juros), fine: String(part.multa), discount: String(part.desconto) })) }}><option value="">Selecione uma parcela</option>{selectedParcels.map(part => <option key={part.id} value={part.id}>Parcela {part.numero} · venc. {dateBr(part.vencimento)} · saldo {money(Number(part.saldo))}</option>)}</select></label>
          <label className={label}>Valor base novo (R$)<input className={input} required min="0.01" step="0.01" type="number" value={form.value} onChange={e => setForm(current => ({ ...current, value: e.target.value }))}/></label>
          <label className={label}>Novo vencimento<input className={input} required type="date" value={form.date} onChange={e => setForm(current => ({ ...current, date: e.target.value }))}/></label>
          <label className={label}>Juros (R$)<input className={input} min="0" step="0.01" type="number" value={form.interest} onChange={e => setForm(current => ({ ...current, interest: e.target.value }))}/></label>
          <label className={label}>Multa (R$)<input className={input} min="0" step="0.01" type="number" value={form.fine} onChange={e => setForm(current => ({ ...current, fine: e.target.value }))}/></label>
          <label className={label}>Desconto (R$)<input className={input} min="0" step="0.01" type="number" value={form.discount} onChange={e => setForm(current => ({ ...current, discount: e.target.value }))}/></label>
          <label className={label}>Tipo de retificação<select className={input} value={form.type} onChange={e => setForm(current => ({ ...current, type: e.target.value as RetificationType }))}>{Object.entries(typeLabel).map(([value, text]) => <option key={value} value={value}>{text}</option>)}</select></label>
          <label className={label}>Nova categoria<input className={input} maxLength={120} value={form.category} onChange={e => setForm(current => ({ ...current, category: e.target.value }))}/></label>
          <label className={label}>Novo centro de custo<input className={input} maxLength={120} value={form.center} onChange={e => setForm(current => ({ ...current, center: e.target.value }))}/></label>
          <label className={label + ' sm:col-span-2'}>Comprovante (opcional)<input className={input + ' py-1'} type="file" accept="application/pdf,image/png,image/jpeg,image/webp,text/plain,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel" onChange={e => setAttachment(e.target.files?.[0] ?? null)}/><small className="mt-1 block text-slate-500">{attachment ? attachment.name : 'PDF, imagem, TXT ou planilha; máximo 25 MB.'}</small></label>
          <label className={label + ' sm:col-span-2'}>Justificativa obrigatória (mínimo 20 caracteres)<textarea className={input + ' min-h-[92px] py-2'} required minLength={20} maxLength={2000} rows={4} value={form.justification} onChange={e => setForm(current => ({ ...current, justification: e.target.value }))} placeholder="Explique a alteração e a referência documental."/></label>
          <div className="flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 p-2 text-[11px] text-amber-900 sm:col-span-2"><ShieldCheck size={15}/> Períodos fechados, parcelas liquidadas e alterações fora da empresa são bloqueados no banco.</div>
          <div className="flex justify-end gap-2 border-t border-slate-200 pt-3 sm:col-span-2"><button type="button" className="erp-btn-secondary" onClick={() => { setSelectedId(''); setParcelId(''); setAttachment(null) }}>Cancelar</button><button type="submit" className="erp-btn-primary" disabled={busy || !selectedParcel}><Save size={15}/>{busy ? 'Gravando…' : 'Confirmar retificação'}</button></div>
        </form> : <div className="grid min-h-[320px] place-items-center rounded-md border border-dashed border-slate-300 text-sm text-slate-500">Selecione um lançamento para retificar.</div>}
      </section>
    </section>
    <section className="erp-card-v3"><div className="erp-table-head-v3"><div><h2>Histórico de retificações</h2><p>Registro de leitura: usuário, data, justificativa e snapshots antes/depois.</p></div><span className="erp-count">{audits.length} registros</span></div>
      <div className="erp-table-scroll"><table className="erp-table-v3 min-w-[900px]"><thead><tr><th>Data/hora</th><th>Título</th><th>Parcela</th><th>Tipo</th><th>Venc. anterior</th><th>Venc. novo</th><th>Valor anterior</th><th>Valor novo</th><th>Usuário</th><th>Comprovante</th></tr></thead><tbody>
        {audits.map(audit => <tr key={audit.id}><td>{new Date(audit.criado_em).toLocaleString('pt-BR')}</td><td>{audit.titulo_id.slice(0, 8)}</td><td>{audit.parcela_id?.slice(0, 8) ?? '—'}</td><td title={audit.justificativa}>{typeLabel[audit.tipo_retificacao as RetificationType] ?? audit.tipo_retificacao}</td><td>{dateBr(audit.dados_antes.vencimento)}</td><td>{dateBr(audit.dados_depois.vencimento)}</td><td>{money(Number(audit.dados_antes.valor ?? 0))}</td><td>{money(Number(audit.dados_depois.valor ?? 0))}</td><td>{audit.usuario_id.slice(0, 8)}</td><td>{audit.anexo_path ? audit.anexo_path.split('/').pop() : '—'}</td></tr>)}
        {audits.length === 0 && <tr><td colSpan={10} className="py-8 text-center text-slate-500">Nenhuma retificação registrada.</td></tr>}
      </tbody></table></div>
    </section>
  </main>
}
