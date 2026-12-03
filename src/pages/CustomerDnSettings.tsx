/**
 * @AUTOR: FernandoSchu
 * @DATA_REVISAO_APROVACAO: 2026-12-03
 * @REVISAO: REV-CONFIG-NOTAS-DEBITO-SCHEMA-REAL-20261203-01
 * @ESCOPO: configuração financeira por empresa, usando somente erp_financeiro_notas_debito_config.
 */
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { RefreshCw, Save, Settings } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import { fetchAllPages } from '../lib/supabasePagination'

type ConfigForm = {
  prefixo: string
  proximo_numero: number
  serie: string
  dias_vencimento: number
  natureza_padrao: string
  layout_pdf: string
  conta_padrao_id: string
  centro_custo_padrao_id: string
  regra_conciliacao: 'MANUAL' | 'AUTOMATICA_EXATA' | 'TOLERANCIA'
  tolerancia_divergencia: number
  limite_alcada: number
  multa_percentual: number
  juros_percentual: number
  email_auditoria: string
  observacoes_padrao: string
}
type ConfigRow = ConfigForm & { id: string; empresa_id: string }
type Account = { id: string; codigo: string; nome: string; banco: string }
type CostCenter = { id: string; codigo: string; nome: string }

const initial: ConfigForm = {
  prefixo: 'ND',
  proximo_numero: 1,
  serie: '1',
  dias_vencimento: 30,
  natureza_padrao: 'COBRANCA',
  layout_pdf: 'PADRAO',
  conta_padrao_id: '',
  centro_custo_padrao_id: '',
  regra_conciliacao: 'MANUAL',
  tolerancia_divergencia: 0,
  limite_alcada: 0,
  multa_percentual: 0,
  juros_percentual: 0,
  email_auditoria: '',
  observacoes_padrao: '',
}
const field = 'erp-input w-full'
const label = 'mb-1 block text-[10px] font-bold uppercase tracking-wide text-slate-600'
const card = 'rounded-lg border border-[#D3E3EA] bg-white p-4 shadow-sm'

export default function CustomerDnSettings() {
  const [empresaId, setEmpresaId] = useState('')
  const [form, setForm] = useState<ConfigForm>(initial)
  const [accounts, setAccounts] = useState<Account[]>([])
  const [centers, setCenters] = useState<CostCenter[]>([])
  const [canEdit, setCanEdit] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const setField = <K extends keyof ConfigForm,>(key: K, value: ConfigForm[K]) =>
    setForm(current => ({ ...current, [key]: value }))

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    setMessage('')
    setCanEdit(false)
    try {
      const tenant = await supabase.rpc('erp_current_empresa_id')
      if (tenant.error) throw tenant.error
      if (typeof tenant.data !== 'string' || !tenant.data) {
        throw new Error('Empresa ativa não identificada na sessão.')
      }
      const empresa = tenant.data
      const [readPermission, updatePermission] = await Promise.all([
        supabase.rpc('erp_has_permission', { p_code: 'finance.read' }),
        supabase.rpc('erp_has_permission', { p_code: 'finance.update' }),
      ])
      if (readPermission.error) throw readPermission.error
      if (updatePermission.error) throw updatePermission.error
      if (readPermission.data !== true) throw new Error('Seu perfil não possui permissão para consultar as configurações financeiras.')

      const [configResult, accountRows, centerRows] = await Promise.all([
        supabase.from('erp_financeiro_notas_debito_config')
          .select('id,empresa_id,prefixo,proximo_numero,serie,dias_vencimento,natureza_padrao,layout_pdf,conta_padrao_id,centro_custo_padrao_id,regra_conciliacao,tolerancia_divergencia,limite_alcada,multa_percentual,juros_percentual,email_auditoria,observacoes_padrao')
          .eq('empresa_id', empresa).maybeSingle(),
        fetchAllPages<Account>((from, to) => supabase.from('erp_contas_bancarias')
          .select('id,codigo,nome,banco', { count: 'exact' }).eq('empresa_id', empresa).eq('ativo', true)
          .order('nome').order('id').range(from, to)),
        fetchAllPages<CostCenter>((from, to) => supabase.from('erp_centros_custos')
          .select('id,codigo,nome', { count: 'exact' }).eq('empresa_id', empresa).eq('ativo', true)
          .order('nome').order('id').range(from, to)),
      ])
      if (configResult.error) throw configResult.error
      setEmpresaId(empresa)
      setAccounts(accountRows)
      setCenters(centerRows)
      if (configResult.data) {
        const row = configResult.data as ConfigRow
        setForm({
          prefixo: row.prefixo,
          proximo_numero: Number(row.proximo_numero),
          serie: row.serie,
          dias_vencimento: Number(row.dias_vencimento),
          natureza_padrao: row.natureza_padrao,
          layout_pdf: row.layout_pdf,
          conta_padrao_id: row.conta_padrao_id ?? '',
          centro_custo_padrao_id: row.centro_custo_padrao_id ?? '',
          regra_conciliacao: row.regra_conciliacao,
          tolerancia_divergencia: Number(row.tolerancia_divergencia),
          limite_alcada: Number(row.limite_alcada),
          multa_percentual: Number(row.multa_percentual),
          juros_percentual: Number(row.juros_percentual),
          email_auditoria: row.email_auditoria ?? '',
          observacoes_padrao: row.observacoes_padrao ?? '',
        })
      } else {
        setForm(initial)
      }
      setCanEdit(updatePermission.data === true)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível carregar as configurações.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void load() }, [load])

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!empresaId || !canEdit) return
    if (!form.prefixo.trim() || !form.serie.trim() || !Number.isInteger(form.proximo_numero) || form.proximo_numero < 1) {
      setError('Informe prefixo, série e próximo número válido.')
      return
    }
    if ([form.dias_vencimento, form.tolerancia_divergencia, form.limite_alcada, form.multa_percentual, form.juros_percentual].some(value => !Number.isFinite(value) || value < 0)) {
      setError('Os parâmetros numéricos não podem ser negativos ou inválidos.')
      return
    }
    setSaving(true)
    setError('')
    setMessage('')
    try {
      const result = await supabase.from('erp_financeiro_notas_debito_config').upsert({
        empresa_id: empresaId,
        prefixo: form.prefixo.trim(),
        proximo_numero: form.proximo_numero,
        serie: form.serie.trim(),
        dias_vencimento: form.dias_vencimento,
        natureza_padrao: form.natureza_padrao.trim(),
        layout_pdf: form.layout_pdf.trim(),
        conta_padrao_id: form.conta_padrao_id || null,
        centro_custo_padrao_id: form.centro_custo_padrao_id || null,
        regra_conciliacao: form.regra_conciliacao,
        tolerancia_divergencia: form.tolerancia_divergencia,
        limite_alcada: form.limite_alcada,
        multa_percentual: form.multa_percentual,
        juros_percentual: form.juros_percentual,
        email_auditoria: form.email_auditoria.trim() || null,
        observacoes_padrao: form.observacoes_padrao.trim() || null,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'empresa_id' }).select('id').single()
      if (result.error) throw result.error
      if (!result.data?.id) throw new Error('O banco não confirmou a gravação da configuração.')
      setMessage('Configurações financeiras salvas para a empresa ativa.')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Falha ao salvar as configurações.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="space-y-4 p-4 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D3E3EA] pb-3">
        <div className="flex items-center gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-[#EAF5FA] text-[#17658B]"><Settings size={18} /></span>
          <div>
            <h1 className="text-base font-extrabold text-[#123B50]">Configurações de Notas de Débito</h1>
            <p className="text-[11px] text-[#66808E]">Parâmetros financeiros reais vinculados à empresa ativa.</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button type="button" className="erp-btn min-h-10" onClick={() => void load()} disabled={loading || saving}><RefreshCw size={14} /> Atualizar</button>
          <button type="submit" form="customer-dn-settings" className="erp-btn-primary min-h-10" disabled={!canEdit || loading || saving}><Save size={14} /> {saving ? 'Salvando...' : 'Salvar alterações'}</button>
        </div>
      </header>

      {error && <div role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-700">{error}</div>}
      {message && <div role="status" className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">{message}</div>}
      {loading ? <div className={card}>Carregando parâmetros da empresa...</div> : (
        <form id="customer-dn-settings" onSubmit={save} className="grid gap-4 xl:grid-cols-2">
          <section className={card + ' space-y-3'}>
            <h2 className="text-xs font-extrabold uppercase tracking-wide text-[#123B50]">Identificação e emissão</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <label><span className={label}>Prefixo</span><input className={field} required maxLength={12} disabled={!canEdit} value={form.prefixo} onChange={e => setField('prefixo', e.target.value)} /></label>
              <label><span className={label}>Série</span><input className={field} required maxLength={12} disabled={!canEdit} value={form.serie} onChange={e => setField('serie', e.target.value)} /></label>
              <label><span className={label}>Próximo número</span><input className={field} required type="number" min="1" step="1" disabled={!canEdit} value={form.proximo_numero} onChange={e => setField('proximo_numero', Number(e.target.value))} /></label>
              <label><span className={label}>Dias padrão para vencimento</span><input className={field} type="number" min="0" step="1" disabled={!canEdit} value={form.dias_vencimento} onChange={e => setField('dias_vencimento', Number(e.target.value))} /></label>
              <label><span className={label}>Natureza padrão</span><input className={field} disabled={!canEdit} value={form.natureza_padrao} onChange={e => setField('natureza_padrao', e.target.value)} /></label>
              <label><span className={label}>Layout PDF</span><input className={field} disabled={!canEdit} value={form.layout_pdf} onChange={e => setField('layout_pdf', e.target.value)} /></label>
            </div>
          </section>

          <section className={card + ' space-y-3'}>
            <h2 className="text-xs font-extrabold uppercase tracking-wide text-[#123B50]">Contas, centros e conciliação</h2>
            <div className="grid gap-3">
              <label><span className={label}>Conta bancária padrão</span><select className={field} disabled={!canEdit} value={form.conta_padrao_id} onChange={e => setField('conta_padrao_id', e.target.value)}><option value="">Não definida</option>{accounts.map(account => <option key={account.id} value={account.id}>{account.codigo} · {account.nome} · {account.banco}</option>)}</select></label>
              <label><span className={label}>Centro de custo padrão</span><select className={field} disabled={!canEdit} value={form.centro_custo_padrao_id} onChange={e => setField('centro_custo_padrao_id', e.target.value)}><option value="">Não definido</option>{centers.map(center => <option key={center.id} value={center.id}>{center.codigo} · {center.nome}</option>)}</select></label>
              <label><span className={label}>Regra de conciliação</span><select className={field} disabled={!canEdit} value={form.regra_conciliacao} onChange={e => setField('regra_conciliacao', e.target.value as ConfigForm['regra_conciliacao'])}><option value="MANUAL">Manual</option><option value="AUTOMATICA_EXATA">Automática exata</option><option value="TOLERANCIA">Com tolerância</option></select></label>
              <label><span className={label}>Tolerância de divergência</span><input className={field} type="number" min="0" step="0.01" disabled={!canEdit} value={form.tolerancia_divergencia} onChange={e => setField('tolerancia_divergencia', Number(e.target.value))} /></label>
            </div>
          </section>

          <section className={card + ' space-y-3'}>
            <h2 className="text-xs font-extrabold uppercase tracking-wide text-[#123B50]">Alçadas e encargos</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <label><span className={label}>Limite de alçada</span><input className={field} type="number" min="0" step="0.01" disabled={!canEdit} value={form.limite_alcada} onChange={e => setField('limite_alcada', Number(e.target.value))} /></label>
              <label><span className={label}>Multa (%)</span><input className={field} type="number" min="0" step="0.01" disabled={!canEdit} value={form.multa_percentual} onChange={e => setField('multa_percentual', Number(e.target.value))} /></label>
              <label><span className={label}>Juros (%)</span><input className={field} type="number" min="0" step="0.01" disabled={!canEdit} value={form.juros_percentual} onChange={e => setField('juros_percentual', Number(e.target.value))} /></label>
            </div>
            <label className="block"><span className={label}>E-mail de auditoria</span><input className={field} type="email" disabled={!canEdit} value={form.email_auditoria} onChange={e => setField('email_auditoria', e.target.value)} /></label>
            <label className="block"><span className={label}>Observações padrão</span><textarea className={field + ' min-h-24 py-2'} disabled={!canEdit} value={form.observacoes_padrao} onChange={e => setField('observacoes_padrao', e.target.value)} /></label>
          </section>

          <section className={card + ' flex flex-col justify-between gap-3'}>
            <div>
              <h2 className="text-xs font-extrabold uppercase tracking-wide text-[#123B50]">Permissões e isolamento</h2>
              <p className="mt-2 text-xs leading-5 text-[#58717F]">Leitura e gravação são autorizadas por <code>erp_has_permission</code> e a persistência é limitada ao <code>empresa_id</code> retornado pela sessão. As contas e os centros são carregados somente da mesma empresa.</p>
              <p className="mt-2 text-[11px] text-[#66808E]">{canEdit ? 'Perfil autorizado a editar os parâmetros.' : 'Perfil somente leitura; solicite permissão finance.update para alterar.'}</p>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" className="erp-btn min-h-10" onClick={() => setForm(initial)} disabled={!canEdit || saving}>Restaurar padrão</button>
              <button type="submit" form="customer-dn-settings" className="erp-btn-primary min-h-10" disabled={!canEdit || saving}><Save size={14} /> Salvar</button>
            </div>
          </section>
        </form>
      )}
    </main>
  )
}
