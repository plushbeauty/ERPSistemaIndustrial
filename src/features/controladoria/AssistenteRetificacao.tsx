/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-04
 * @REVISAO: REV-ESTORNO-DOCUMENTAL-TRANSACIONAL-20261204-03 — títulos e notas de débito, RPC de oito parâmetros, lançamento inverso e log auditável.
 * @STATUS_APROVACAO: IMPLEMENTAÇÃO AUTORIZADA PELO PROPRIETÁRIO; estorno transacional somente para títulos e notas de débito; baixas, NF-e e upload de comprovantes permanecem fora do escopo.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowLeft, Search, RotateCcw, ShieldAlert, FileText, RefreshCw, LockKeyhole } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'

type DocType = 'TITULO' | 'NOTA_DEBITO'
type FoundDocument = {
  id: string
  type: DocType
  typeLabel: string
  number: string
  entity: string
  amount: number
  date: string
  account: string
  costCenter: string
  status: string
  sourceTable: 'erp_financeiro_titulos' | 'erp_notas_debito_financeiras'
}
type AuditRow = {
  id: string
  documento_alvo: string
  data_estorno: string
  justificativa: string
  documento_estornado_id: string | null
  criado_em: string
  tipo_documento: string | null
  acao_titulo: string | null
  valor_estornado: number
  usuario_id: string | null
  comprovante_path: string | null
  status: string
}

const control = 'h-10 w-full rounded-md border border-[#CBD9E0] bg-white px-3 text-[12px] text-[#183B4D] outline-none focus:border-[#2D8DB8] focus:ring-2 focus:ring-[#2D8DB8]/15 disabled:bg-[#F3F6F8] disabled:text-[#617784]'
const label = 'mb-1.5 block text-[10px] font-bold uppercase tracking-wide text-[#526C79]'
const card = 'rounded-lg border border-[#D3E3EA] bg-white p-4 shadow-sm sm:p-5'
const brl = (value: number) => Number(value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const dateBR = (value: string) => value ? new Date(value + (value.length === 10 ? 'T12:00:00' : '')).toLocaleDateString('pt-BR') : '—'

export default function AssistenteRetificacao() {
  const navigate = useNavigate()
  const [access, setAccess] = useState<boolean | null>(null)
  const [companyId, setCompanyId] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [docType, setDocType] = useState<DocType>('TITULO')
  const [docNumber, setDocNumber] = useState('')
  const [competencia, setCompetencia] = useState('')
  const [found, setFound] = useState<FoundDocument | null>(null)
  const [searching, setSearching] = useState(false)
  const [reason, setReason] = useState('')
  const [reversalDate, setReversalDate] = useState(new Date().toISOString().slice(0, 10))
  const [linkedAction, setLinkedAction] = useState('REABRIR')
  const [justification, setJustification] = useState('')
  const [periodOpen, setPeriodOpen] = useState(false)
  const [inverseAware, setInverseAware] = useState(false)
  const [saving, setSaving] = useState(false)
  const [audit, setAudit] = useState<AuditRow[]>([])
  const [refreshing, setRefreshing] = useState(false)

  const loadAudit = useCallback(async () => {
    if (!companyId) return
    setRefreshing(true)
    const result = await supabase.from('erp_fiscal_estornos')
      .select('id,empresa_id,documento_alvo,data_estorno,justificativa,documento_estornado_id,criado_em,tipo_documento,acao_titulo,valor_estornado,usuario_id,comprovante_path,status')
      .eq('empresa_id', companyId)
      .order('criado_em', { ascending: false }).limit(200)
    if (result.error) setError('Não foi possível carregar o histórico de auditoria: ' + result.error.message)
    else setAudit((result.data || []) as AuditRow[])
    setRefreshing(false)
  }, [companyId])

  useEffect(() => {
    let active = true
    const checkAccess = async () => {
      const auth = await supabase.auth.getUser()
      if (auth.error) throw auth.error
      if (!auth.data.user) { navigate('/login', { replace: true }); return }
      const [companyResult, permissionResult] = await Promise.all([
        supabase.rpc('erp_current_empresa_id'),
        supabase.rpc('erp_has_permission', { p_code: 'finance.update' })
      ])
      if (companyResult.error) throw companyResult.error
      if (permissionResult.error) throw permissionResult.error
      const activeCompany = String(companyResult.data ?? '')
      if (!activeCompany) {
        if (active) {
          setCompanyId('')
          setAccess(false)
          setError('Selecione uma empresa ativa antes de acessar o estorno documental.')
        }
        return
      }
      if (active) {
        setCompanyId(activeCompany)
        setAccess(permissionResult.data === true)
        if (permissionResult.data !== true) setError('Seu perfil não possui a permissão finance.update.')
      }
    }
    void checkAccess().catch(reason => {
      if (active) { setAccess(false); setError(reason instanceof Error ? reason.message : 'Falha ao validar acesso.') }
    })
    return () => { active = false }
  }, [navigate])

  useEffect(() => { if (access === true) void loadAudit() }, [access, loadAudit])

  const searchDocument = async () => {
    setError(''); setMessage(''); setFound(null)
    if (!companyId) { setError('Selecione uma empresa ativa.'); return }
    if (!docNumber.trim()) { setError('Informe o número ou identificador exato do documento.'); return }
    setSearching(true)
    try {
      let row: FoundDocument | null = null
      if (docType === 'TITULO') {
        const q = await supabase.from('erp_financeiro_titulos')
          .select('id,empresa_id,tipo,parceiro_tipo,parceiro_id,descricao,documento,categoria,centro_custo,data_emissao,valor_total,status,conta_bancaria_id')
          .eq('empresa_id', companyId).eq('documento', docNumber.trim())
          .order('criado_em', { ascending: false }).limit(1).maybeSingle()
        if (q.error) throw q.error
        if (q.data) row = {
          id: q.data.id, type: 'TITULO', typeLabel: 'Título financeiro', number: q.data.documento || q.data.id,
          entity: [q.data.parceiro_tipo, q.data.parceiro_id].filter(Boolean).join(' · ') || 'Não informado',
          amount: Number(q.data.valor_total || 0), date: q.data.data_emissao || '',
          account: q.data.conta_bancaria_id || 'Não vinculada', costCenter: q.data.centro_custo || 'Não informado',
          status: q.data.status || '—', sourceTable: 'erp_financeiro_titulos'
        }
      } else {
        const fields = 'id,empresa_id,numero_nota,documento_ref,entidade_nome,valor_total,data_emissao,conta_bancaria_id,centro_custo_id,status'
        let q = await supabase.from('erp_notas_debito_financeiras').select(fields)
          .eq('empresa_id', companyId).eq('numero_nota', docNumber.trim()).order('created_at', { ascending: false }).limit(1).maybeSingle()
        if (q.error) throw q.error
        if (!q.data) {
          q = await supabase.from('erp_notas_debito_financeiras').select(fields)
            .eq('empresa_id', companyId).eq('documento_ref', docNumber.trim()).order('created_at', { ascending: false }).limit(1).maybeSingle()
          if (q.error) throw q.error
        }
        if (q.data) row = {
          id: q.data.id, type: 'NOTA_DEBITO', typeLabel: 'Nota de débito',
          number: q.data.numero_nota || q.data.documento_ref || q.data.id,
          entity: q.data.entidade_nome || 'Não informado', amount: Number(q.data.valor_total || 0),
          date: q.data.data_emissao || '', account: q.data.conta_bancaria_id || 'Não vinculada',
          costCenter: q.data.centro_custo_id || 'Não informado', status: q.data.status || '—',
          sourceTable: 'erp_notas_debito_financeiras'
        }
      }
      if (!row) throw new Error('Nenhum título financeiro ou nota de débito correspondente foi encontrado para esta empresa.')
      if (competencia && row.date && row.date.slice(0, 7) !== competencia) throw new Error('O documento foi localizado, mas não pertence à competência informada.')
      setFound(row)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Falha ao localizar o documento.')
    } finally { setSearching(false) }
  }

  const clear = () => {
    setDocNumber(''); setCompetencia(''); setFound(null); setReason(''); setJustification('')
    setPeriodOpen(false); setInverseAware(false); setMessage(''); setError('')
  }

  const canSubmit = access === true && !!found && !!reason && !!reversalDate && justification.trim().length >= 25 &&
    periodOpen && inverseAware && !saving

  const submit = async () => {
    if (!canSubmit || !found) return
    setError(''); setMessage('')
    setSaving(true)
    try {
      const result = await supabase.rpc('erp_fiscal_estornar_documento', {
        p_documento: found.number,
        p_documento_id: found.id,
        p_source_table: found.sourceTable,
        p_tipo_documento: found.type,
        p_data: reversalDate,
        p_acao_titulo: linkedAction,
        p_justificativa: '[' + found.typeLabel + ' | ' + reason + ' | ' + linkedAction + '] ' + justification.trim(),
        p_comprovante_path: null
      })
      if (result.error) throw result.error
      setMessage('Estorno transacional executado. ID de auditoria: ' + String(result.data) + '. Lançamentos inversos e atualização do documento foram registrados.')
      setJustification(''); setPeriodOpen(false); setInverseAware(false)
      await loadAudit()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível executar o estorno transacional.')
    } finally { setSaving(false) }
  }

  const helpText = useMemo(() => 'A rotina transacional aceita somente títulos financeiros e notas de débito. Ela valida empresa, permissão, período aberto, documento original, duplicidade e lançamentos contábeis; gera lançamentos inversos e atualiza o status sem apagar o histórico. Baixas bancárias, NF-e e upload de comprovantes ainda não estão integrados.', [])

  return <main className="min-h-full bg-[#F4FBFD] p-3 text-[#183B4D] sm:p-4">
    <div className="mx-auto max-w-[1500px] space-y-3">
      <header className="space-y-2">
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => navigate(-1)} className="inline-flex h-[38px] w-[115px] items-center justify-center gap-2 rounded-full border border-[#E2E8F0] bg-white text-[13px] font-semibold text-[#334155] shadow-sm transition hover:bg-slate-50"><ArrowLeft size={15}/>Voltar</button>
          <p className="text-[10px] font-bold uppercase tracking-[.13em] text-[#2D8DB8]">ERP INDUSTRIAL • CONTROLADORIA › ESTORNO DOCUMENTAL</p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div><h1 className="text-lg font-bold text-[#123B50]">Assistente de Retificação e Compliance Financeiro</h1>
            <p className="mt-1 text-xs text-[#607987]">Estorno transacional de títulos e notas de débito, com lançamento inverso, rastreabilidade e trava de período fechado.</p></div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-2 text-[10px] font-bold text-amber-800"><LockKeyhole size={13}/>Acesso restrito a usuários com finance.update e empresa ativa</span>
        </div>
      </header>

      {access === null && <div role="status" className={card}>Verificando permissões de acesso…</div>}
      {access === false && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">Acesso restrito a usuários com finance.update e empresa ativa. {error}</div>}
      {access === true && <>
        <section className={card}>
          <div className="mb-4 flex items-center gap-2"><Search size={16} className="text-[#2D8DB8]"/><h2 className="text-sm font-bold">1. Localizar documento para estorno</h2></div>
          <div className="grid grid-cols-1 items-end gap-3 lg:grid-cols-[240px_minmax(240px,1fr)_160px_175px]">
            <label><span className={label}>Tipo de documento *</span><select className={control} value={docType} onChange={e=>{setDocType(e.target.value as DocType);setFound(null)}}><option value="TITULO">Título Financeiro</option><option value="NOTA_DEBITO">Nota de Débito</option></select></label>
            <label><span className={label}>Nº Documento / Título / Nota de Débito *</span><input className={control} value={docNumber} onChange={e=>setDocNumber(e.target.value)} placeholder="Digite o número exato..." maxLength={120}/></label>
            <label><span className={label}>Competência / Emissão</span><input className={control} type="month" value={competencia} onChange={e=>setCompetencia(e.target.value)}/></label>
            <button type="button" onClick={()=>void searchDocument()} disabled={searching} className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-[#176B91] px-3 text-xs font-bold text-white disabled:opacity-50"><Search size={14}/>{searching?'Buscando…':'Buscar documento'}</button>
          </div>
        </section>

        <section className={card}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-sm font-bold">2. Conferência do documento localizado</h2><p className="mt-1 text-[11px] text-[#718792]">Dados do registro original — somente leitura</p></div><span className="rounded-full bg-[#EEF3F6] px-3 py-1 text-[10px] font-bold text-[#526C79]">Status: {found?.status || 'Aguardando busca'}</span></div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <label><span className={label}>Nº Documento / ID</span><input className={control} disabled value={found?.number || ''} placeholder="—"/></label>
            <label><span className={label}>Entidade (Cliente / Fornecedor)</span><input className={control} disabled value={found?.entity || ''} placeholder="—"/></label>
            <label><span className={label}>Valor original (R$)</span><input className={control} disabled value={found ? brl(found.amount) : ''} placeholder="—"/></label>
            <label><span className={label}>Data de lançamento</span><input className={control} disabled value={found ? dateBR(found.date) : ''} placeholder="—"/></label>
            <label><span className={label}>Conta / Diário contábil</span><input className={control} disabled value={found?.account || ''} placeholder="—"/></label>
            <label><span className={label}>Centro de custo</span><input className={control} disabled value={found?.costCenter || ''} placeholder="—"/></label>
          </div>
          {found && <p className="mt-3 rounded-md border border-sky-100 bg-sky-50 px-3 py-2 text-[10px] text-sky-800">Origem confirmada: {found.sourceTable} · ID: {found.id} · Tipo: {found.typeLabel}</p>}
        </section>

        <section className={card}>
          <div className="mb-4 flex items-center gap-2"><ShieldAlert size={16} className="text-[#D18A28]"/><h2 className="text-sm font-bold">3. Parâmetros de compliance e justificativa</h2></div>
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(280px,1.2fr)_160px_minmax(260px,1fr)]">
            <label><span className={label}>Motivo padronizado (Compliance) *</span><select className={control} value={reason} onChange={e=>setReason(e.target.value)}><option value="">Selecione o motivo…</option><option>Lançamento em duplicidade</option><option>Erro de valor / alíquota</option><option>Devolução total</option><option>Cancelamento operacional</option><option>Documento emitido incorretamente</option><option>Outros</option></select></label>
            <label><span className={label}>Data contábil do estorno *</span><input className={control} type="date" max={new Date().toISOString().slice(0, 10)} value={reversalDate} onChange={e=>setReversalDate(e.target.value)}/></label>
            <label><span className={label}>Ação nos títulos vinculados *</span><select className={control} value={linkedAction} onChange={e=>setLinkedAction(e.target.value)}><option value="REABRIR">Reabrir título em aberto</option><option value="CANCELAR">Cancelar título definitivamente</option><option value="MANTER">Manter título vinculado</option></select></label>
          </div>
          <div className="mt-4">
            <label><span className={label}>Justificativa da Controladoria * (mínimo 25 caracteres)</span><textarea className="min-h-[85px] w-full rounded-md border border-[#CBD9E0] bg-white px-3 py-2 text-xs text-[#183B4D] outline-none focus:border-[#2D8DB8]" value={justification} onChange={e=>setJustification(e.target.value)} placeholder="Descreva detalhadamente o motivo do estorno documental para fins de auditoria..." maxLength={2000}/></label>
            <p className="mt-1 text-right text-[10px] text-[#718792]">{justification.trim().length}/25 caracteres mínimos</p>
          </div>
          <div className="mt-3 rounded-md border border-slate-200 bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-600">
            Upload de comprovantes ainda não integrado ao Storage. Esta operação não envia arquivos; o campo de comprovante permanece nulo. A justificativa textual será registrada na trilha de auditoria.
          </div>
          <div className="mt-4 rounded-md border border-amber-200 bg-amber-50 p-3">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-amber-900">Travas de segurança e confirmação</p>
            <label className="flex items-start gap-2 text-xs text-amber-950"><input type="checkbox" checked={periodOpen} onChange={e=>setPeriodOpen(e.target.checked)} className="mt-0.5"/>Confirmo que o período contábil desta competência encontra-se ABERTO para estorno.</label>
            <label className="mt-2 flex items-start gap-2 text-xs text-amber-950"><input type="checkbox" checked={inverseAware} onChange={e=>setInverseAware(e.target.checked)} className="mt-0.5"/>Estou ciente de que a operação deve gerar lançamento inverso de auditoria e não apagar o histórico.</label>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E3EBEF] pt-4">
            <button type="button" onClick={clear} className="inline-flex h-[42px] items-center justify-center gap-2 rounded-md border border-[#CBD9E0] bg-white px-5 text-xs font-bold text-[#526C79]"><RotateCcw size={14}/>Limpar tela</button>
            <button type="button" onClick={()=>void submit()} disabled={!canSubmit} className="inline-flex h-[42px] items-center justify-center gap-2 rounded-md bg-[#DC2626] px-5 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-40"><ShieldAlert size={14}/>{saving?'Registrando…':'Executar estorno transacional'}</button>
          </div>
          <p className="mt-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-900"><strong>Escopo validado:</strong> títulos financeiros e notas de débito com lançamentos contábeis originais. A rotina cria os lançamentos inversos e atualiza o título/nota conforme a ação escolhida. Baixas bancárias e NF-e são recusadas pelo banco; períodos fechados e documentos sem razão contábil original também bloqueiam a operação. O histórico nunca é apagado.</p>
        </section>

        <section className={card}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2"><FileText size={16} className="text-[#2D8DB8]"/><h2 className="text-sm font-bold">4. Log de estornos e retificações executadas</h2></div><div className="flex items-center gap-2"><span className="rounded-full bg-[#EEF3F6] px-3 py-1 text-[10px] font-bold text-[#526C79]">{audit.length} registro(s)</span><button type="button" onClick={()=>void loadAudit()} disabled={refreshing} className="inline-flex h-8 items-center gap-1 rounded-md border border-[#CBD9E0] px-3 text-[10px] font-semibold"><RefreshCw size={12} className={refreshing?'animate-spin':''}/>Atualizar</button></div></div>
          <div className="overflow-x-auto"><table className="w-full min-w-[1050px] border-collapse text-[11px]"><thead><tr className="h-10 bg-[#EAF2F6] text-left text-[10px] uppercase tracking-wide text-[#526C79]"><th className="px-3">Data / Hora</th><th className="px-3">Documento original</th><th className="px-3">Tipo / ação</th><th className="px-3 text-right">Valor estornado</th><th className="px-3">Usuário (ID)</th><th className="px-3">Motivo / justificativa</th><th className="px-3">Comprovante</th><th className="px-3">Status</th></tr></thead><tbody>{audit.map(item=><tr key={item.id} className="h-12 border-b border-[#E6EDF1]"><td className="whitespace-nowrap px-3">{new Date(item.criado_em).toLocaleString('pt-BR')}</td><td className="px-3 font-semibold">{item.documento_alvo}</td><td className="px-3">{item.tipo_documento || '—'} · {item.acao_titulo || '—'}</td><td className="px-3 text-right">{brl(Number(item.valor_estornado || 0))}</td><td className="px-3">{item.usuario_id ? item.usuario_id.slice(0,8) : '—'}</td><td className="max-w-[360px] px-3">{item.justificativa}</td><td className="px-3">{item.comprovante_path ? 'Anexado' : 'Não anexado'}</td><td className="px-3">{item.status || '—'}</td></tr>)}{!audit.length&&<tr><td colSpan={8} className="h-16 text-center text-[#718792]">Nenhum estorno documental registrado para a empresa atual.</td></tr>}</tbody></table></div>
        </section>
        <p className="text-[10px] text-[#718792]">{helpText}</p>
      </>}
      {error && access === true && <div role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</div>}
      {message && access === true && <div role="status" className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">{message}</div>}
    </div>
  </main>
}
