import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabaseClient'

type SelectOption = {
  id: string
  label: string
  meta_setup_segundos?: number
  cavidades_ativas?: number
}

type ChecklistItemRow = {
  id: string
  etapa_seq: number
  atividade_procedimento: string
  tipo_smed: 'INTERNO' | 'EXTERNO'
  tempo_padrao_segundos: number
  concluido: boolean
}

type SetupSessaoRow = {
  id: string
  maquina_id: string
  ordem_producao_id: string
  molde_anterior_id: string | null
  molde_proximo_id: string
  operador_cracha: string | null
  motivo_troca: string | null
  cavidades_ativas: number | null
  ciclo_padrao_segundos: number | null
  validacao_primeira_peca: boolean
  observacoes_tecnicas: string | null
  meta_setup_segundos: number
  tempo_acumulado_segundos: number
  inicio_setup_em: string | null
  status: 'AGUARDANDO' | 'EM_ANDAMENTO' | 'PAUSADO' | 'CONCLUIDO'
}

function formatSecondsToHHMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds))
  const hours = String(Math.floor(safe / 3600)).padStart(2, '0')
  const minutes = String(Math.floor((safe % 3600) / 60)).padStart(2, '0')
  const seconds = String(safe % 60).padStart(2, '0')
  return `${hours}:${minutes}:${seconds}`
}

export default function TrocaMoldeSetup() {
  const [empresaId, setEmpresaId] = useState<string | null>(null)
  const [canEdit, setCanEdit] = useState<boolean>(false)
  const [loading, setLoading] = useState<boolean>(true)
  const [saving, setSaving] = useState<boolean>(false)
  const [error, setError] = useState<string>('')

  // Catálogos reais
  const [maquinas, setMaquinas] = useState<SelectOption[]>([])
  const [ordens, setOrdens] = useState<SelectOption[]>([])
  const [moldes, setMoldes] = useState<SelectOption[]>([])

  // Seletores superiores
  const [maquinaId, setMaquinaId] = useState<string>('')
  const [ordemProducaoId, setOrdemProducaoId] = useState<string>('')
  const [moldeAtualId, setMoldeAtualId] = useState<string>('')
  const [moldeProximoId, setMoldeProximoId] = useState<string>('')

  // Sessão ativa de Setup e Checklist SMED
  const [sessao, setSessao] = useState<SetupSessaoRow | null>(null)
  const [checklist, setChecklist] = useState<ChecklistItemRow[]>([])
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0)

  // Formulário Controle de Execução, Ferramental & Parâmetros
  const [operadorCracha, setOperadorCracha] = useState<string>('')
  const [motivoTroca, setMotivoTroca] = useState<string>('')
  const [cavidadesAtivas, setCavidadesAtivas] = useState<string>('')
  const [cicloPadraoSeg, setCicloPadraoSeg] = useState<string>('')
  const [validacaoQualidade, setValidacaoQualidade] = useState<boolean>(false)
  const [observacoesTecnicas, setObservacoesTecnicas] = useState<string>('')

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
          supabase.rpc('erp_has_permission', { p_modulo: 'production', p_acao: 'read' }),
          supabase.rpc('erp_has_permission', { p_modulo: 'pcp', p_acao: 'editar' }),
        ])

        if (permView !== true) throw new Error('Perfil sem permissão production.read para visualizar Troca de Molde / Setup.')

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
    const loadCatalogos = async () => {
      const [{ data: maqData }, { data: opData }, { data: moldeData }] = await Promise.all([
        supabase
          .from('erp_maquinas')
          .select('id, codigo, nome')
          .eq('empresa_id', empresaId)
          .eq('ativo', true)
          .order('nome'),
        supabase
          .from('erp_ordens_producao')
          .select('id, numero_op, maquina_id, molde_id, status')
          .eq('empresa_id', empresaId)
          .in('status', ['PLANEJADA', 'LIBERADA', 'EM_PRODUCAO'])
          .order('created_at', { ascending: false }),
        supabase
          .from('erp_moldes')
          .select('id, codigo, nome, cavidades_ativas, tempo_setup_padrao_segundos')
          .eq('empresa_id', empresaId)
          .eq('ativo', true)
          .order('nome'),
      ])

      if (!alive) return
      setMaquinas((maqData ?? []).map((m) => ({ id: m.id, label: m.codigo ? `${m.codigo} - ${m.nome}` : m.nome })))
      setOrdens((opData ?? []).map((o) => ({ id: o.id, label: o.numero_op })))
      setMoldes(
        (moldeData ?? []).map((m) => ({
          id: m.id,
          label: m.codigo ? `${m.codigo} - ${m.nome}` : m.nome,
          meta_setup_segundos: Number(m.tempo_setup_padrao_segundos) || 0,
          cavidades_ativas: Number(m.cavidades_ativas) || 0,
        }))
      )
    }
    void loadCatalogos()
    return () => { alive = false }
  }, [empresaId])

  // Atualiza cronômetro em tempo real quando status = EM_ANDAMENTO
  useEffect(() => {
    if (!sessao) {
      setElapsedSeconds(0)
      return
    }

    const computeElapsed = () => {
      const base = Number(sessao.tempo_acumulado_segundos) || 0
      if (sessao.status === 'EM_ANDAMENTO' && sessao.inicio_setup_em) {
        const diffSec = Math.max(0, Math.floor((Date.now() - new Date(sessao.inicio_setup_em).getTime()) / 1000))
        setElapsedSeconds(base + diffSec)
      } else {
        setElapsedSeconds(base)
      }
    }

    computeElapsed()
    if (sessao.status !== 'EM_ANDAMENTO') return

    const timer = window.setInterval(computeElapsed, 1000)
    return () => window.clearInterval(timer)
  }, [sessao])

  // Carrega checklist SMED e sessão ativa ao selecionar Máquina e Próximo Molde
  useEffect(() => {
    if (!empresaId || !maquinaId || !moldeProximoId) {
      setSessao(null)
      setChecklist([])
      return
    }

    let alive = true
    const loadSetupContext = async () => {
      setLoading(true)
      setError('')
      try {
        const [{ data: sessaoAtiva, error: sessErr }, { data: checklistRows, error: chkErr }] = await Promise.all([
          supabase
            .from('erp_trocas_molde_setup')
            .select('*')
            .eq('empresa_id', empresaId)
            .eq('maquina_id', maquinaId)
            .eq('molde_proximo_id', moldeProximoId)
            .in('status', ['EM_ANDAMENTO', 'PAUSADO'])
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle(),
          supabase
            .from('erp_smed_checklist_padrao')
            .select('id, etapa_seq, atividade_procedimento, tipo_smed, tempo_padrao_segundos')
            .eq('empresa_id', empresaId)
            .or(`molde_id.eq.${moldeProximoId},molde_id.is.null`)
            .eq('ativo', true)
            .order('etapa_seq', { ascending: true }),
        ])

        if (sessErr) throw sessErr
        if (chkErr) throw chkErr
        if (!alive) return

        const activeSession = (sessaoAtiva as SetupSessaoRow) ?? null
        setSessao(activeSession)

        if (activeSession) {
          setOrdemProducaoId(activeSession.ordem_producao_id ?? '')
          setMoldeAtualId(activeSession.molde_anterior_id ?? '')
          setOperadorCracha(activeSession.operador_cracha ?? '')
          setMotivoTroca(activeSession.motivo_troca ?? '')
          setCavidadesAtivas(activeSession.cavidades_ativas != null ? String(activeSession.cavidades_ativas) : '')
          setCicloPadraoSeg(activeSession.ciclo_padrao_segundos != null ? String(activeSession.ciclo_padrao_segundos) : '')
          setValidacaoQualidade(Boolean(activeSession.validacao_primeira_peca))
          setObservacoesTecnicas(activeSession.observacoes_tecnicas ?? '')

          const { data: execItems } = await supabase
            .from('erp_trocas_molde_checklist_exec')
            .select('id, etapa_seq, atividade_procedimento, tipo_smed, tempo_padrao_segundos, concluido')
            .eq('empresa_id', empresaId)
            .eq('setup_id', activeSession.id)
            .order('etapa_seq', { ascending: true })

          if (alive) {
            setChecklist((execItems as ChecklistItemRow[]) ?? [])
          }
        } else {
          const moldeInfo = moldes.find((m) => m.id === moldeProximoId)
          if (moldeInfo?.cavidades_ativas) {
            setCavidadesAtivas(String(moldeInfo.cavidades_ativas))
          }
          setChecklist(
            (checklistRows ?? []).map((c) => ({
              id: c.id,
              etapa_seq: c.etapa_seq,
              atividade_procedimento: c.atividade_procedimento,
              tipo_smed: c.tipo_smed,
              tempo_padrao_segundos: Number(c.tempo_padrao_segundos) || 0,
              concluido: false,
            }))
          )
        }
      } catch (err) {
        if (alive) setError(err instanceof Error ? err.message : 'Erro ao carregar dados do Setup.')
      } finally {
        if (alive) setLoading(false)
      }
    }

    void loadSetupContext()
    return () => { alive = false }
  }, [empresaId, maquinaId, moldeProximoId])

  const iniciarSetup = async () => {if (!empresaId || !canEdit || !maquinaId || !ordemProducaoId || !moldeProximoId) {
setError('Selecione Máquina, Ordem de Produção e Próximo Molde antes de iniciar o Setup.')
return
}
setSaving(true)
setError('')
try {
if (sessao && sessao.status === 'PAUSADO') {
const { data, error: updErr } = await supabase
.from('erp_trocas_molde_setup')
.update({
status: 'EM_ANDAMENTO',
inicio_setup_em: new Date().toISOString(),
})
.eq('id', sessao.id)
.eq('empresa_id', empresaId)
.select('*')
.single()
if (updErr) throw updErr
setSessao(data as SetupSessaoRow)
return
}
const moldeInfo = moldes.find((m) => m.id === moldeProximoId)
const metaSegundos = moldeInfo?.meta_setup_segundos ?? 0
const { data: novaSessao, error: insErr } = await supabase
.from('erp_trocas_molde_setup')
.insert({
empresa_id: empresaId,
maquina_id: maquinaId,
ordem_producao_id: ordemProducaoId,
molde_anterior_id: moldeAtualId || null,
molde_proximo_id: moldeProximoId,
operador_cracha: operadorCracha.trim() || null,
motivo_troca: motivoTroca || null,
cavidades_ativas: cavidadesAtivas !== '' ? Number(cavidadesAtivas) : null,
ciclo_padrao_segundos: cicloPadraoSeg !== '' ? Number(cicloPadraoSeg) : null,
validacao_primeira_peca: validacaoQualidade,
observacoes_tecnicas: observacoesTecnicas.trim() || null,
meta_setup_segundos: metaSegundos,
tempo_acumulado_segundos: 0,
inicio_setup_em: new Date().toISOString(),
status: 'EM_ANDAMENTO',
})
.select('*')
.single()
if (insErr) throw insErr
if (checklist.length > 0) {
const itensExec = checklist.map((item) => ({
empresa_id: empresaId,
setup_id: novaSessao.id,
etapa_seq: item.etapa_seq,
atividade_procedimento: item.atividade_procedimento,
tipo_smed: item.tipo_smed,
tempo_padrao_segundos: item.tempo_padrao_segundos,
concluido: item.concluido,
}))
const { data: insertedChecklist } = await supabase
.from('erp_trocas_molde_checklist_exec')
.insert(itensExec)
.select('id, etapa_seq, atividade_procedimento, tipo_smed, tempo_padrao_segundos, concluido')
if (insertedChecklist) {
setChecklist(insertedChecklist as ChecklistItemRow[])
}
}
setSessao(novaSessao as SetupSessaoRow)
} catch (err) {
setError(err instanceof Error ? err.message : 'Erro ao iniciar Setup.')
} finally {
setSaving(false)
}
}
const pausarSetup = async () => {
if (!empresaId || !canEdit || !sessao || sessao.status !== 'EM_ANDAMENTO') return
setSaving(true)
setError('')
try {
const { data, error: pauseErr } = await supabase
.from('erp_trocas_molde_setup')
.update({
status: 'PAUSADO',
tempo_acumulado_segundos: elapsedSeconds,
inicio_setup_em: null,
})
.eq('id', sessao.id)
.eq('empresa_id', empresaId)
.select('*')
.single()
if (pauseErr) throw pauseErr
setSessao(data as SetupSessaoRow)
} catch (err) {
setError(err instanceof Error ? err.message : 'Erro ao pausar Setup.')
} finally {
setSaving(false)
}
}
const finalizarSetupLiberarOP = async () => {
if (!empresaId || !canEdit || !sessao) return
if (!validacaoQualidade) {
setError('É obrigatório confirmar a Validação Primeira Peça (Qualidade) antes de finalizar o Setup.')
return
}
setSaving(true)
setError('')
try {
const { error: rpcErr } = await supabase.rpc('erp_pcp_finalizar_setup_liberar_op', {
p_setup_id: sessao.id,
p_tempo_total_segundos: elapsedSeconds,
p_operador_cracha: operadorCracha.trim() || null,
p_motivo_troca: motivoTroca || null,
p_cavidades_ativas: cavidadesAtivas !== '' ? Number(cavidadesAtivas) : null,
p_ciclo_padrao_segundos: cicloPadraoSeg !== '' ? Number(cicloPadraoSeg) : null,
p_validacao_primeira_peca: validacaoQualidade,
p_observacoes_tecnicas: observacoesTecnicas.trim() || null,
})
if (rpcErr) throw rpcErr
setSessao(null)
setChecklist([])
setElapsedSeconds(0)
} catch (err) {
setError(err instanceof Error ? err.message : 'Erro ao finalizar Setup e liberar OP.')
} finally {
setSaving(false)
}
}
const toggleChecklistItem = async (item: ChecklistItemRow) => {
const novoValor = !item.concluido
setChecklist((prev) => prev.map((c) => (c.id === item.id ? { ...c, concluido: novoValor } : c)))
if (sessao && empresaId) {
await supabase
.from('erp_trocas_molde_checklist_exec')
.update({ concluido: novoValor })
.eq('id', item.id)
.eq('empresa_id', empresaId)
}
}
const metaSegundos = sessao?.meta_setup_segundos ?? (moldes.find((m) => m.id === moldeProximoId)?.meta_setup_segundos ?? 0)
const eficienciaSmed = elapsedSeconds > 0 && metaSegundos > 0
? Math.min(100, (metaSegundos / elapsedSeconds) * 100)
: 0
const statusLabel = sessao
? sessao.status === 'EM_ANDAMENTO'
? 'Em Andamento'
: sessao.status === 'PAUSADO'
? 'Pausado'
: sessao.status
: 'Aguardando'
  return (
    <section className="pcp-modern-page pcp-hosted-by-synqra flex flex-col gap-4">
      {error && <div role="alert" className="rounded border border-[#D3E3EA] bg-[#F4FBFD] p-3 text-sm text-[#123B50]">{error}</div>}

      <div className="grid grid-cols-1 gap-3 rounded border border-[#D3E3EA] bg-white p-4 md:grid-cols-2 xl:grid-cols-4">
        <label className="flex flex-col gap-1 text-xs font-semibold text-[#123B50]">Máquina / Injetora / Prensa
          <select className="min-h-[44px] rounded border border-[#D3E3EA] px-3 text-sm" value={maquinaId} onChange={e => setMaquinaId(e.target.value)}>
            <option value="">Selecione</option>
            {maquinas.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs font-semibold text-[#123B50]">Ordem de Produção (OP)
          <select className="min-h-[44px] rounded border border-[#D3E3EA] px-3 text-sm" value={ordemProducaoId} onChange={e => setOrdemProducaoId(e.target.value)}>
            <option value="">Selecione</option>
            {ordens.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs font-semibold text-[#123B50]">Molde atual
          <select className="min-h-[44px] rounded border border-[#D3E3EA] px-3 text-sm" value={moldeAtualId} onChange={e => setMoldeAtualId(e.target.value)}>
            <option value="">Sem molde anterior</option>
            {moldes.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs font-semibold text-[#123B50]">Próximo molde
          <select className="min-h-[44px] rounded border border-[#D3E3EA] px-3 text-sm" value={moldeProximoId} onChange={e => setMoldeProximoId(e.target.value)}>
            <option value="">Selecione</option>
            {moldes.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
      </div>

      {loading ? (
        <div className="flex min-h-[150px] items-center justify-center rounded border border-[#D3E3EA] bg-white text-sm text-[#123B50]" role="status">Carregando setup e checklist...</div>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.1fr_1fr]">
          <section className="flex min-w-0 flex-col gap-3 rounded border border-[#D3E3EA] bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#123B50]">Execução de Troca de Molde / Setup (SMED)</h2>
              <span className="rounded border border-[#D3E3EA] bg-[#F4FBFD] px-3 py-1 text-xs font-bold text-[#123B50]">{statusLabel}</span>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded border border-[#D3E3EA] bg-[#F4FBFD] p-3"><span className="text-xs text-[#2D8DB8]">Cronômetro</span><strong className="block text-2xl tabular-nums text-[#123B50]">{formatSecondsToHHMMSS(elapsedSeconds)}</strong></div>
              <div className="rounded border border-[#D3E3EA] bg-[#F4FBFD] p-3"><span className="text-xs text-[#2D8DB8]">Meta de Setup</span><strong className="block text-2xl text-[#123B50]">{formatSecondsToHHMMSS(metaSegundos)}</strong></div>
              <div className="rounded border border-[#D3E3EA] bg-[#F4FBFD] p-3"><span className="text-xs text-[#2D8DB8]">Eficiência SMED</span><strong className="block text-2xl text-[#123B50]">{eficienciaSmed.toFixed(1)}%</strong></div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-xs font-semibold text-[#123B50]">Operador / Crachá
                <input className="min-h-[44px] rounded border border-[#D3E3EA] px-3 text-sm" value={operadorCracha} onChange={e => setOperadorCracha(e.target.value)} maxLength={32} disabled={!canEdit} />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold text-[#123B50]">Motivo da troca
                <input className="min-h-[44px] rounded border border-[#D3E3EA] px-3 text-sm" value={motivoTroca} onChange={e => setMotivoTroca(e.target.value)} maxLength={240} disabled={!canEdit} />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold text-[#123B50]">Cavidades ativas
                <input className="min-h-[44px] rounded border border-[#D3E3EA] px-3 text-sm" type="number" min="1" step="1" value={cavidadesAtivas} onChange={e => setCavidadesAtivas(e.target.value)} disabled={!canEdit} />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold text-[#123B50]">Ciclo padrão (segundos)
                <input className="min-h-[44px] rounded border border-[#D3E3EA] px-3 text-sm" type="number" min="0" step="0.01" value={cicloPadraoSeg} onChange={e => setCicloPadraoSeg(e.target.value)} disabled={!canEdit} />
              </label>
            </div>
            <label className="flex items-start gap-3 rounded border border-[#D3E3EA] p-3 text-sm text-[#123B50]">
              <input type="checkbox" className="mt-1 h-5 w-5" checked={validacaoQualidade} onChange={e => setValidacaoQualidade(e.target.checked)} disabled={!canEdit} />
              <span><strong>Validação da primeira peça</strong><span className="block text-xs text-[#2D8DB8]">Obrigatória para finalizar o setup e liberar a OP.</span></span>
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-[#123B50]">Observações técnicas
              <textarea className="min-h-[80px] rounded border border-[#D3E3EA] p-3 text-sm" rows={3} value={observacoesTecnicas} onChange={e => setObservacoesTecnicas(e.target.value)} disabled={!canEdit} />
            </label>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="min-h-[48px] rounded bg-[#123B50] px-4 text-sm font-bold text-white disabled:opacity-50" onClick={() => void iniciarSetup()} disabled={!canEdit || saving || !maquinaId || !ordemProducaoId || !moldeProximoId}>{sessao?.status === 'PAUSADO' ? 'Retomar Setup' : 'Iniciar Setup'}</button>
              <button type="button" className="min-h-[48px] rounded border border-[#D3E3EA] px-4 text-sm font-bold text-[#123B50] disabled:opacity-50" onClick={() => void pausarSetup()} disabled={!canEdit || saving || sessao?.status !== 'EM_ANDAMENTO'}>Pausar</button>
              <button type="button" className="min-h-[48px] rounded bg-[#2D8DB8] px-4 text-sm font-bold text-white disabled:opacity-50" onClick={() => void finalizarSetupLiberarOP()} disabled={!canEdit || saving || !sessao || !validacaoQualidade}>Finalizar Setup e Liberar OP</button>
            </div>
            {!canEdit && <p className="text-xs text-[#123B50]" role="status">Perfil somente leitura. A execução exige a permissão pcp.editar.</p>}
          </section>

          <section className="flex min-w-0 flex-col gap-3 rounded border border-[#D3E3EA] bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#123B50]">Checklist SMED</h2>
              <span className="text-xs text-[#2D8DB8]">{checklist.filter(item => item.concluido).length} / {checklist.length} concluídos</span>
            </div>
            {checklist.length === 0 ? (
              <div className="rounded border border-dashed border-[#D3E3EA] bg-[#F4FBFD] p-5 text-center text-sm text-[#123B50]">Nenhum item de checklist cadastrado para o molde selecionado.</div>
            ) : (
              <div className="flex flex-col gap-2">
                {checklist.map(item => (
                  <label key={item.id} className="flex min-h-[56px] items-center gap-3 rounded border border-[#D3E3EA] p-3 text-sm text-[#123B50]">
                    <input type="checkbox" className="h-5 w-5" checked={item.concluido} onChange={() => void toggleChecklistItem(item)} disabled={!canEdit || saving} />
                    <span className="min-w-0 flex-1"><strong className="mr-2">{item.etapa_seq}.</strong>{item.atividade_procedimento}<span className="ml-2 text-[11px] text-[#2D8DB8]">{item.tipo_smed} · {item.tempo_padrao_segundos}s</span></span>
                  </label>
                ))}
              </div>
            )}
            {sessao && <p className="rounded border border-[#D3E3EA] bg-[#F4FBFD] p-3 text-xs text-[#123B50]">Sessão ativa: {sessao.id}. O checklist e os tempos estão vinculados à empresa e ao setup gravado.</p>}
          </section>
        </div>
      )}
    </section>
  )
}
