/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-01
 * @REVISAO: REV-SGQ-AUDITORIA-PLANO-ACAO-20261201-02 — painel alinhado ao schema ativo; checklist real, IT vigente, RPNC e 5W2H
 * @STATUS_APROVACAO: REVISÃO AUTORIZADA PELO PROPRIETÁRIO; CI E VALIDAÇÃO FUNCIONAL PENDENTES
 *
 * O painel utiliza somente tabelas e colunas confirmadas no Supabase conectado:
 * erp_planos_auditoria, erp_auditorias, erp_rpnc, erp_qualidade_acoes,
 * erp_documentos_qualidade e erp_documentos_qualidade_leituras.
 * Não presume tabelas SGQ que ainda não foram aplicadas no banco.
 */
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { AlertCircle, CalendarDays, CheckCircle2, ClipboardCheck, FileText, Plus, Printer, RefreshCw, Search, ShieldCheck, X } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import '../styles/quality-rpnc-form.css'

type PlanoAuditoria = {
  id: string
  codigo: string
  titulo: string
  ano: number | null
  status: string
  created_at: string
}
type Setor = { id: string; nome: string }
type AuditoriaRegistro = {
  id: string
  plano_id: string | null
  setor_id: string | null
  auditor: string | null
  criterio: string | null
  data_auditoria: string | null
  resultado: string | null
  evidencia: string | null
  created_at: string
  setor: { nome: string } | null
}
type RPNC = {
  id: string
  numero_rpnc: string
  descricao_nao_conformidade: string
  status: string | null
  origem: string | null
  gravidade: string | null
  setor_envolvido_id: string | null
  causa_raiz: string | null
  investigacao: string | null
  eficacia: string | null
  data_eficacia: string | null
  procedimento_id: string | null
  sgq_origem: string | null
  sgq_severidade: string | null
  criado_em: string | null
}
type Acao5W2H = {
  id: string
  origem_tipo: string
  origem_id: string | null
  what: string
  why: string | null
  where_to: string | null
  when_date: string | null
  who_id: string | null
  how: string | null
  how_much: number | null
  status: string
  eficacia: string | null
  who: { nome: string } | null
}
type DocumentoIT = {
  id: string
  codigo: string
  titulo: string
  area: string | null
  setor: string | null
  tipo: string
  revisao: number
  status: string
  validade_ate: string | null
  proxima_revisao: string | null
}
type LeituraIT = {
  id: string
  documento_id: string
  revisao: number
  usuario_id: string
  distribuido_em: string
  lido_em: string | null
}

const RESULTADOS = [
  { value: 'planejada', label: 'Planejada' },
  { value: 'em_andamento', label: 'Em andamento' },
  { value: 'conforme', label: 'Conforme' },
  { value: 'nao_conforme', label: 'Não conforme' },
  { value: 'melhoria', label: 'Oportunidade de melhoria' },
]
const hoje = () => new Date().toISOString().slice(0, 10)
const dataBR = (value: string | null | undefined) => {
  if (!value) return '—'
  const parsed = new Date(value.length === 10 ? value + 'T12:00:00' : value)
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleDateString('pt-BR')
}
const erroTexto = (cause: unknown) => cause instanceof Error ? cause.message : 'Não foi possível concluir a operação. Consulte o Supabase.'

const initialAudit = () => ({
  plano_id: '',
  setor_id: '',
  auditor: '',
  criterio: '',
  data_auditoria: hoje(),
  resultado: 'planejada',
  evidencia: '',
})
const initialPlan = () => ({ codigo: '', titulo: '', ano: String(new Date().getFullYear()) })

export default function QualityAuditsList() {
  const [empresaId, setEmpresaId] = useState('')
  const [planos, setPlanos] = useState<PlanoAuditoria[]>([])
  const [auditorias, setAuditorias] = useState<AuditoriaRegistro[]>([])
  const [setores, setSetores] = useState<Setor[]>([])
  const [rpncs, setRpncs] = useState<RPNC[]>([])
  const [acoes, setAcoes] = useState<Acao5W2H[]>([])
  const [documentosIT, setDocumentosIT] = useState<DocumentoIT[]>([])
  const [leiturasIT, setLeiturasIT] = useState<LeituraIT[]>([])
  const [busca, setBusca] = useState('')
  const [filtroResultado, setFiltroResultado] = useState('Todos')
  const [formAudit, setFormAudit] = useState(initialAudit())
  const [formPlan, setFormPlan] = useState(initialPlan())
  const [showAuditForm, setShowAuditForm] = useState(false)
  const [showPlanForm, setShowPlanForm] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [optionalErrors, setOptionalErrors] = useState<string[]>([])

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    setOptionalErrors([])
    try {
      const auth = await supabase.auth.getUser()
      if (auth.error) throw auth.error
      if (!auth.data.user) throw new Error('Sessão expirada. Entre novamente para acessar o SGQ.')
      const tenant = await supabase.rpc('erp_current_empresa_id')
      if (tenant.error) throw tenant.error
      if (!tenant.data) throw new Error('Empresa da sessão não identificada.')
      const tenantId = String(tenant.data)

      const results = await Promise.all([
        supabase.from('erp_planos_auditoria').select('id,codigo,titulo,ano,status,created_at').eq('empresa_id', tenantId).order('ano', { ascending: false }).limit(500),
        supabase.from('erp_auditorias').select('id,plano_id,setor_id,auditor,criterio,data_auditoria,resultado,evidencia,created_at,setor:erp_setores(nome)').eq('empresa_id', tenantId).order('data_auditoria', { ascending: false }).limit(1000),
        supabase.from('erp_setores').select('id,nome').eq('empresa_id', tenantId).eq('ativo', true).order('nome'),
        supabase.from('erp_rpnc').select('id,numero_rpnc,descricao_nao_conformidade,status,origem,gravidade,setor_envolvido_id,causa_raiz,investigacao,eficacia,data_eficacia,procedimento_id,sgq_origem,sgq_severidade,criado_em').eq('empresa_id', tenantId).order('criado_em', { ascending: false }).limit(1000),
        supabase.from('erp_qualidade_acoes').select('id,origem_tipo,origem_id,what,why,where_to,when_date,who_id,how,how_much,status,eficacia,who:erp_usuarios(nome)').eq('empresa_id', tenantId).order('when_date', { ascending: true }).limit(2000),
        supabase.from('erp_documentos_qualidade').select('id,codigo,titulo,area,setor,tipo,revisao,status,validade_ate,proxima_revisao').eq('empresa_id', tenantId).order('codigo').limit(2000),
        supabase.from('erp_documentos_qualidade_leituras').select('id,documento_id,revisao,usuario_id,distribuido_em,lido_em').eq('empresa_id', tenantId).limit(10000),
      ])

      const coreErrors = [results[0].error, results[1].error, results[2].error]
      if (coreErrors.some(Boolean)) throw coreErrors.find(Boolean)
      setEmpresaId(tenantId)
      setPlanos((results[0].data ?? []) as PlanoAuditoria[])
      setAuditorias((results[1].data ?? []) as unknown as AuditoriaRegistro[])
      setSetores((results[2].data ?? []) as Setor[])
      setRpncs((results[3].data ?? []) as RPNC[])
      setAcoes((results[4].data ?? []) as unknown as Acao5W2H[])
      setDocumentosIT(((results[5].data ?? []) as DocumentoIT[]).filter((doc) => /instru[cç][aã]o de trabalho|(^|[^a-z])it([^a-z]|$)/i.test(String(doc.tipo ?? ''))))
      setLeiturasIT((results[6].data ?? []) as LeituraIT[])
      const labels = ['RPNCs', 'ações 5W2H', 'documentos de IT', 'leituras de IT']
      const optional = results.slice(3).map((result, index) => result.error ? labels[index] + ': ' + erroTexto(result.error) : '')
      setOptionalErrors(optional.filter(Boolean))
    } catch (cause) {
      setError(erroTexto(cause))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void load() }, [load])

  const planosPorId = useMemo(() => new Map(planos.map((plano) => [plano.id, plano])), [planos])
  const rpncsPorId = useMemo(() => new Map(rpncs.map((rpnc) => [rpnc.id, rpnc])), [rpncs])
  const auditoriasFiltradas = useMemo(() => auditorias.filter((audit) => {
    const term = busca.trim().toLowerCase()
    const text = [audit.criterio, audit.auditor, audit.evidencia, audit.setor?.nome, planosPorId.get(audit.plano_id ?? '')?.codigo].some((value) => String(value ?? '').toLowerCase().includes(term))
    return (!term || text) && (filtroResultado === 'Todos' || audit.resultado === filtroResultado)
  }), [auditorias, busca, filtroResultado, planosPorId])

  const anoAtual = String(new Date().getFullYear())
  const auditoriasAno = auditorias.filter((audit) => audit.data_auditoria?.slice(0, 4) === anoAtual).length
  const ncAbertas = rpncs.filter((rpnc) => !['encerrada', 'encerrado', 'concluida', 'concluído', 'cancelada'].includes(String(rpnc.status ?? '').toLowerCase())).length
  const acoesAtivas = acoes.filter((action) => !['concluida', 'concluída', 'verificada', 'aprovada', 'encerrada', 'cancelada'].includes(String(action.status).toLowerCase()))
  const acoesNoPrazo = acoesAtivas.filter((action) => Boolean(action.when_date && action.when_date >= hoje()))
  const percentualNoPrazo = acoesAtivas.length ? Math.round(acoesNoPrazo.length / acoesAtivas.length * 100) : null
  const eficaciaPendente = rpncs.filter((rpnc) => !String(rpnc.eficacia ?? '').trim() && !['encerrada', 'concluida', 'concluída'].includes(String(rpnc.status ?? '').toLowerCase())).length

  const situacaoIT = (doc: DocumentoIT) => {
    const receipts = leiturasIT.filter((row) => row.documento_id === doc.id && row.revisao === doc.revisao)
    const expired = Boolean((doc.validade_ate && doc.validade_ate < hoje()) || (doc.proxima_revisao && doc.proxima_revisao < hoje()))
    return {
      distribuicoes: receipts.filter((row) => Boolean(row.distribuido_em)).length,
      leituras: receipts.filter((row) => Boolean(row.lido_em)).length,
      vencida: expired,
      linkedRpncs: rpncs.filter((rpnc) => rpnc.procedimento_id === doc.id).length,
    }
  }

  const createPlan = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')
    try {
      if (!formPlan.codigo.trim() || !formPlan.titulo.trim()) throw new Error('Informe o código e o título do programa anual.')
      const year = Number(formPlan.ano)
      if (!Number.isInteger(year) || year < 2000 || year > 2100) throw new Error('Informe um ano válido para o programa.')
      const result = await supabase.from('erp_planos_auditoria').insert({
        empresa_id: empresaId,
        codigo: formPlan.codigo.trim(),
        titulo: formPlan.titulo.trim(),
        ano: year,
        status: 'planejado',
      }).select('id,codigo,titulo,ano,status,created_at').single()
      if (result.error) throw result.error
      setPlanos((current) => [result.data as PlanoAuditoria, ...current])
      setFormPlan(initialPlan())
      setShowPlanForm(false)
      setNotice('Programa anual ' + result.data.codigo + ' criado.')
    } catch (cause) {
      setError(erroTexto(cause))
    } finally {
      setSaving(false)
    }
  }

  const createAudit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')
    try {
      if (formAudit.criterio.trim().length < 3) throw new Error('Informe o requisito, processo ou item da instrução que será auditado.')
      if (!formAudit.auditor.trim()) throw new Error('Informe o auditor responsável.')
      const result = await supabase.from('erp_auditorias').insert({
        empresa_id: empresaId,
        plano_id: formAudit.plano_id || null,
        setor_id: formAudit.setor_id || null,
        auditor: formAudit.auditor.trim(),
        criterio: formAudit.criterio.trim(),
        data_auditoria: formAudit.data_auditoria,
        resultado: formAudit.resultado,
        evidencia: formAudit.evidencia.trim() || null,
      }).select('id,plano_id,setor_id,auditor,criterio,data_auditoria,resultado,evidencia,created_at,setor:erp_setores(nome)').single()
      if (result.error) throw result.error
      setAuditorias((current) => [result.data as unknown as AuditoriaRegistro, ...current])
      setFormAudit(initialAudit())
      setShowAuditForm(false)
      setNotice('Item de auditoria registrado com sucesso.')
    } catch (cause) {
      setError(erroTexto(cause))
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="sgq-audit-dashboard space-y-3 p-2 text-slate-800">
      <header className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
        <span className="grid h-9 w-9 place-items-center rounded-lg bg-[#123B50] text-white"><ShieldCheck size={17} /></span>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-extrabold uppercase tracking-[.14em] text-[#2D8DB8]">Qualidade · SGQ · ISO 9001 / ISO 19011</p>
          <h1 className="text-sm font-extrabold text-[#123B50]">Auditoria Interna, Plano de Ação e Não Conformidades Sistêmicas</h1>
          <p className="text-[11px] text-slate-500">Programa anual, checklist com evidência, instruções de trabalho, RPNC e ações corretivas 5W2H.</p>
        </div>
        <button type="button" className="erp-btn !min-h-9 !rounded-lg" onClick={() => void load()} disabled={loading || saving}><RefreshCw size={13} /> Puxar dados</button>
        <button type="button" className="erp-btn !min-h-9 !rounded-lg" onClick={() => window.print()} disabled={loading}><Printer size={13} /> Imprimir / PDF</button>
        <button type="button" className="erp-btn !min-h-9 !rounded-lg" onClick={() => setShowPlanForm((value) => !value)} disabled={saving}><CalendarDays size={13} /> Programa anual</button>
        <button type="button" className="erp-btn-primary !min-h-9 !rounded-lg" onClick={() => setShowAuditForm((value) => !value)} disabled={saving}><Plus size={13} /> Nova auditoria</button>
      </header>

      {error && <div role="alert" className="flex gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"><AlertCircle size={15} className="mt-0.5 shrink-0" /><span>{error}</span></div>}
      {notice && <div role="status" className="flex gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800"><CheckCircle2 size={15} className="mt-0.5 shrink-0" /><span>{notice}</span></div>}
      {optionalErrors.length > 0 && <div role="status" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-900"><strong>Integrações parciais:</strong><ul className="mt-1 list-disc pl-4">{optionalErrors.map((item) => <li key={item}>{item}</li>)}</ul></div>}

      <section className="grid grid-cols-1 gap-2 rounded-lg border border-slate-200 bg-white p-3 shadow-sm lg:grid-cols-[minmax(180px,1fr)_minmax(190px,1fr)_auto]">
        <label className="qrf-field">Processo / setor / requisito
          <div className="relative"><Search size={14} className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400" /><input className="erp-input !h-9 !rounded-lg pl-8" value={busca} onChange={(event) => setBusca(event.target.value)} placeholder="Pesquisar auditoria, setor ou critério" /></div>
        </label>
        <label className="qrf-field">Resultado da auditoria
          <select className="erp-input !h-9 !rounded-lg" value={filtroResultado} onChange={(event) => setFiltroResultado(event.target.value)}>
            <option value="Todos">Todos os resultados</option>
            {RESULTADOS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </label>
        <div className="flex items-end"><button type="button" className="erp-btn !min-h-9 !rounded-lg" onClick={() => { setBusca(''); setFiltroResultado('Todos') }}>Limpar filtros</button></div>
      </section>

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'AUDITORIAS REALIZADAS (ANO)', value: String(auditoriasAno).padStart(2, '0'), detail: anoAtual + ' · registros reais' },
          { label: 'NÃO CONFORMIDADES ABERTAS', value: String(ncAbertas).padStart(2, '0'), detail: 'RPNCs da empresa' },
          { label: 'PLANOS DE AÇÃO NO PRAZO', value: percentualNoPrazo === null ? '—' : percentualNoPrazo + '%', detail: acoesNoPrazo.length + '/' + acoesAtivas.length + ' ações ativas no prazo' },
          { label: 'VERIFICAÇÃO DE EFICÁCIA', value: String(eficaciaPendente).padStart(2, '0'), detail: 'RPNCs sem parecer de eficácia' },
        ].map((kpi) => <article key={kpi.label} className="min-h-[92px] rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
          <p className="text-[10px] font-extrabold tracking-wide text-slate-500">{kpi.label}</p>
          <p className="mt-1 text-2xl font-black tabular-nums text-[#123B50]">{loading ? '—' : kpi.value}</p>
          <p className="text-[10px] text-slate-500">{kpi.detail}</p>
        </article>)}
      </section>

      {showPlanForm && <form onSubmit={(event) => void createPlan(event)} className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
        <div className="mb-3 flex items-center justify-between"><h2 className="text-xs font-extrabold text-[#123B50]">Programa anual de auditorias</h2><button type="button" className="erp-btn !rounded-lg" onClick={() => setShowPlanForm(false)}><X size={13} /> Fechar</button></div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <label className="qrf-field">Código do programa<input required className="erp-input !rounded-lg" value={formPlan.codigo} onChange={(event) => setFormPlan({ ...formPlan, codigo: event.target.value })} placeholder="PA-2026-001" /></label>
          <label className="qrf-field md:col-span-1">Título<input required className="erp-input !rounded-lg" value={formPlan.titulo} onChange={(event) => setFormPlan({ ...formPlan, titulo: event.target.value })} placeholder="Programa anual de auditorias internas" /></label>
          <label className="qrf-field">Ano<input required type="number" min="2000" max="2100" className="erp-input !rounded-lg" value={formPlan.ano} onChange={(event) => setFormPlan({ ...formPlan, ano: event.target.value })} /></label>
        </div>
        <div className="mt-3 flex justify-end"><button type="submit" className="erp-btn-primary !rounded-lg" disabled={saving}>{saving ? 'Salvando…' : 'Salvar programa'}</button></div>
      </form>}

      {showAuditForm && <form onSubmit={(event) => void createAudit(event)} className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
        <div className="mb-3 flex items-center justify-between"><h2 className="text-xs font-extrabold text-[#123B50]">Nova constatação / item de checklist</h2><button type="button" className="erp-btn !rounded-lg" onClick={() => setShowAuditForm(false)}><X size={13} /> Fechar</button></div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          <label className="qrf-field">Programa anual<select className="erp-input !rounded-lg" value={formAudit.plano_id} onChange={(event) => setFormAudit({ ...formAudit, plano_id: event.target.value })}><option value="">Sem programa vinculado</option>{planos.map((plan) => <option key={plan.id} value={plan.id}>{plan.codigo} · {plan.titulo}</option>)}</select></label>
          <label className="qrf-field">Processo / setor<select className="erp-input !rounded-lg" value={formAudit.setor_id} onChange={(event) => setFormAudit({ ...formAudit, setor_id: event.target.value })}><option value="">Selecionar setor</option>{setores.map((sector) => <option key={sector.id} value={sector.id}>{sector.nome}</option>)}</select></label>
          <label className="qrf-field">Auditor líder<input required className="erp-input !rounded-lg" value={formAudit.auditor} onChange={(event) => setFormAudit({ ...formAudit, auditor: event.target.value })} placeholder="Nome do auditor" /></label>
          <label className="qrf-field">Data da auditoria<input required type="date" className="erp-input !rounded-lg" value={formAudit.data_auditoria} onChange={(event) => setFormAudit({ ...formAudit, data_auditoria: event.target.value })} /></label>
          <label className="qrf-field">Resultado<select className="erp-input !rounded-lg" value={formAudit.resultado} onChange={(event) => setFormAudit({ ...formAudit, resultado: event.target.value })}>{RESULTADOS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
          <label className="qrf-field md:col-span-2 xl:col-span-1">Requisito / critério<input required className="erp-input !rounded-lg" value={formAudit.criterio} onChange={(event) => setFormAudit({ ...formAudit, criterio: event.target.value })} placeholder="ISO 9001:2015 · 7.5 / IT-AC-001 item 5.1.3" /></label>
          <label className="qrf-field md:col-span-2 xl:col-span-3">Evidência objetiva<textarea className="erp-input !min-h-20 !rounded-lg" rows={3} value={formAudit.evidencia} onChange={(event) => setFormAudit({ ...formAudit, evidencia: event.target.value })} placeholder="Descrever o documento, amostra, registro e resultado observado." /></label>
        </div>
        <div className="mt-3 flex justify-end"><button type="submit" className="erp-btn-primary !rounded-lg" disabled={saving || formAudit.criterio.trim().length < 3}>{saving ? 'Salvando…' : 'Salvar item auditado'}</button></div>
      </form>}

      <section className="grid grid-cols-1 items-start gap-3 xl:grid-cols-[1.1fr_.9fr]">
        <article className="min-w-0 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
          <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-[#F4FBFD] px-3 py-2">
            <div><h2 className="text-xs font-extrabold text-[#123B50]">1. Checklist de Auditoria & Instruções de Trabalho</h2><p className="text-[10px] text-slate-500">Evidências registradas, revisão vigente, distribuição e leitura da IT</p></div>
            <span className="text-[10px] font-bold text-slate-500">{documentosIT.length} IT(s)</span>
          </header>
          <div className="max-h-[390px] overflow-auto">
            <table className="w-full min-w-[660px] text-left text-xs">
              <thead className="sticky top-0 bg-slate-50"><tr><th className="erp-th">Item</th><th className="erp-th">Documento / revisão</th><th className="erp-th">Área / setor</th><th className="erp-th">Distribuição / leitura</th><th className="erp-th">Situação</th></tr></thead>
              <tbody>
                {documentosIT.map((doc, index) => {
                  const state = situacaoIT(doc)
                  const vigente = ['vigente', 'aprovada', 'ativa'].includes(String(doc.status).toLowerCase()) && !state.vencida
                  return <tr key={doc.id} className="erp-tr">
                    <td className="erp-td tabular-nums">{String(index + 1).padStart(2, '0')}</td>
                    <td className="erp-td"><strong className="block">{doc.codigo} · Rev. {doc.revisao}</strong><span className="text-[10px] text-slate-500">{doc.titulo}</span></td>
                    <td className="erp-td">{doc.area || '—'} / {doc.setor || '—'}</td>
                    <td className="erp-td">{state.distribuicoes} dist. · {state.leituras} leit.</td>
                    <td className="erp-td"><span className={'inline-flex rounded-lg border px-2 py-1 text-[10px] font-bold ' + (state.vencida ? 'border-rose-200 bg-rose-50 text-rose-700' : vigente ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-amber-200 bg-amber-50 text-amber-800')}>{state.vencida ? 'Vencida' : doc.status}</span></td>
                  </tr>
                })}
                {!documentosIT.length && <tr><td colSpan={5} className="p-5 text-center text-xs text-slate-500">{loading ? 'Consultando documentos controlados…' : 'Nenhuma Instrução de Trabalho cadastrada para esta empresa.'}</td></tr>}
              </tbody>
            </table>
          </div>
          <footer className="border-t border-slate-100 px-3 py-2 text-[10px] text-slate-500">A leitura é contada somente na revisão atual do documento. RPNCs vinculadas ao procedimento são identificadas pelo vínculo documental real.</footer>
        </article>

        <article className="min-w-0 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
          <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-[#F4FBFD] px-3 py-2">
            <div><h2 className="text-xs font-extrabold text-[#123B50]">2. Análise de Causa & Plano de Ação (5W2H)</h2><p className="text-[10px] text-slate-500">O quê, por quê, onde, quando, quem, como e custo</p></div>
            <span className="text-[10px] font-bold text-slate-500">{acoes.length} ação(ões)</span>
          </header>
          <div className="max-h-[390px] space-y-2 overflow-auto p-3">
            {acoes.map((action) => {
              const rpnc = action.origem_tipo.toUpperCase() === 'RPNC' && action.origem_id ? rpncsPorId.get(action.origem_id) : undefined
              const late = Boolean(action.when_date && action.when_date < hoje() && !['concluida', 'concluída', 'encerrada', 'cancelada'].includes(action.status.toLowerCase()))
              return <article key={action.id} className="rounded-lg border border-slate-200 p-2.5 text-xs">
                <div className="flex flex-wrap items-center gap-2"><strong className="text-[#123B50]">{rpnc?.numero_rpnc ?? action.origem_tipo}</strong><span className={'ml-auto rounded-lg px-2 py-0.5 text-[10px] font-bold ' + (late ? 'bg-rose-100 text-rose-800' : 'bg-sky-100 text-sky-800')}>{late ? 'Atrasada' : action.status}</span></div>
                <p className="mt-1 font-semibold">O quê: {action.what}</p>
                <div className="mt-1 grid grid-cols-1 gap-1 text-[10px] text-slate-600 sm:grid-cols-2">
                  <span>Por quê: {action.why || '—'}</span><span>Onde: {action.where_to || '—'}</span>
                  <span>Quem: {action.who?.nome || 'Não atribuído'}</span><span>Quando: {dataBR(action.when_date)}</span>
                  <span>Como: {action.how || '—'}</span><span>Quanto: {action.how_much == null ? '—' : Number(action.how_much).toLocaleString('pt-BR')}</span>
                  <span>Eficácia: {action.eficacia || 'Pendente'}</span>
                </div>
              </article>
            })}
            {!acoes.length && <p className="p-5 text-center text-xs text-slate-500">{loading ? 'Consultando ações 5W2H…' : 'Nenhuma ação 5W2H cadastrada.'}</p>}
          </div>
          <footer className="border-t border-slate-100 px-3 py-2 text-[10px] text-slate-500">As ações são lidas da tabela erp_qualidade_acoes. O painel não cria ações fictícias nem altera o fluxo de aprovação.</footer>
        </article>
      </section>

      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2">
          <div><h2 className="text-xs font-extrabold text-[#123B50]">3. Programa Anual, Checklist e Equipe Auditora · ISO 19011</h2><p className="text-[10px] text-slate-500">{auditoriasFiltradas.length} item(ns) no filtro · {planos.length} programa(s)</p></div>
        </header>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead className="bg-slate-50"><tr><th className="erp-th">Data</th><th className="erp-th">Programa</th><th className="erp-th">Processo / setor</th><th className="erp-th">Requisito / critério</th><th className="erp-th">Auditor líder</th><th className="erp-th">Resultado</th><th className="erp-th">Evidência</th></tr></thead>
            <tbody>
              {auditoriasFiltradas.map((audit) => <tr key={audit.id} className="erp-tr">
                <td className="erp-td whitespace-nowrap">{dataBR(audit.data_auditoria)}</td>
                <td className="erp-td">{planosPorId.get(audit.plano_id ?? '')?.codigo || '—'}</td>
                <td className="erp-td">{audit.setor?.nome || setores.find((sector) => sector.id === audit.setor_id)?.nome || '—'}</td>
                <td className="erp-td"><span className="block max-w-xs">{audit.criterio || '—'}</span></td>
                <td className="erp-td">{audit.auditor || '—'}</td>
                <td className="erp-td"><span className="rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-bold">{RESULTADOS.find((item) => item.value === audit.resultado)?.label || audit.resultado || '—'}</span></td>
                <td className="erp-td"><span className="block max-w-xs">{audit.evidencia || 'Sem evidência registrada'}</span></td>
              </tr>)}
              {!auditoriasFiltradas.length && <tr><td colSpan={7} className="p-6 text-center text-xs text-slate-500">{loading ? 'Consultando auditorias…' : 'Nenhum item de auditoria encontrado. Use “Nova auditoria” para registrar o checklist.'}</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        <header className="border-b border-slate-200 bg-slate-50 px-3 py-2"><h2 className="text-xs font-extrabold text-[#123B50]">4. Não Conformidades Sistêmicas (RPNC)</h2></header>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead className="bg-slate-50"><tr><th className="erp-th">Protocolo</th><th className="erp-th">Origem / gravidade</th><th className="erp-th">Não conformidade</th><th className="erp-th">Procedimento vinculado</th><th className="erp-th">Status</th><th className="erp-th">Eficácia</th></tr></thead>
            <tbody>
              {rpncs.map((rpnc) => {
                const doc = documentosIT.find((item) => item.id === rpnc.procedimento_id)
                return <tr key={rpnc.id} className="erp-tr">
                  <td className="erp-td font-mono font-bold">{rpnc.numero_rpnc}</td>
                  <td className="erp-td">{rpnc.origem || rpnc.sgq_origem || '—'} · {rpnc.gravidade || rpnc.sgq_severidade || '—'}</td>
                  <td className="erp-td"><span className="block max-w-sm">{rpnc.descricao_nao_conformidade}</span></td>
                  <td className="erp-td">{doc ? doc.codigo + ' · Rev. ' + doc.revisao : '—'}</td>
                  <td className="erp-td">{rpnc.status || '—'}</td>
                  <td className="erp-td">{rpnc.eficacia || 'Pendente'}</td>
                </tr>
              })}
              {!rpncs.length && <tr><td colSpan={6} className="p-6 text-center text-xs text-slate-500">{loading ? 'Consultando RPNCs…' : 'Nenhuma RPNC cadastrada para esta empresa.'}</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <footer className="text-[10px] text-slate-500">Empresa da sessão: {empresaId ? empresaId.slice(0, 8) : '—'} · Fontes reais: erp_planos_auditoria, erp_auditorias, erp_documentos_qualidade, erp_documentos_qualidade_leituras, erp_rpnc e erp_qualidade_acoes. Vínculo direto entre auditoria e RPNC não é presumido pelo schema atual.</footer>
    </main>
  )
}
