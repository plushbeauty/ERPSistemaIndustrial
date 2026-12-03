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

        const [permView,permEdit,productionRead,productionCreate,productionUpdate] = await Promise.all([
          supabase.rpc('erp_has_permission', { p_modulo: 'pcp', p_acao: 'visualizar' }),
          supabase.rpc('erp_has_permission', { p_modulo: 'pcp', p_acao: 'editar' }),
          supabase.rpc('erp_has_permission', { p_code: 'production.read' }),
          supabase.rpc('erp_has_permission', { p_code: 'production.create' }),
          supabase.rpc('erp_has_permission', { p_code: 'production.update' }),
        ])
        for (const result of [permView,permEdit,productionRead,productionCreate,productionUpdate]) if (result.error) throw result.error
        if (permView.data !== true || productionRead.data !== true) throw new Error('Perfil sem permissão para visualizar Troca de Molde / Setup.')
        if (alive) {
          setEmpresaId(userRow.empresa_id)
          setCanEdit(permEdit.data === true && productionCreate.data === true && productionUpdate.data === true)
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
          .in('status', ['PLANEJADA', 'LIBERADA', 'EM_PRODUCAO', 'pendente', 'planejada', 'liberada', 'em_producao'])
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
<div className="pcp-modern-page pcp-hosted-by-synqra pcp-setup-touch-controls" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
<style>{`@media (max-width: 1024px) { .pcp-setup-touch-controls button, .pcp-setup-touch-controls input, .pcp-setup-touch-controls select, .pcp-setup-touch-controls textarea { min-height: 40px !important; } }`}</style>
{error && (
<div role="alert" style={{ padding: 12, border: '1px solid #F1B8B8', borderRadius: 6, background: '#FFF1F1', color: '#A52727', fontSize: 12 }}>
{error}

)}
{/* Barra Superior de Seleção & Ação Iniciar Setup */}
<div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Máquina / Injetora / Prensa
<select id="setup-maquina" value={maquinaId} onChange={(e) => setMaquinaId(e.target.value)} style={{ width: 220 }}>
Selecione
{maquinas.map((m) => (
{m.label}
))}

<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Ordem de Produção (OP)
<select id="setup-op" value={ordemProducaoId} onChange={(e) => setOrdemProducaoId(e.target.value)} style={{ width: 180 }}>
Selecione
{ordens.map((o) => (
{o.label}
))}

<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Molde / Ferramenta Atual
<select id="setup-molde-atual" value={moldeAtualId} onChange={(e) => setMoldeAtualId(e.target.value)} style={{ width: 200 }}>
Nenhum / Livre
{moldes.map((m) => (
{m.label}
))}

<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Próximo Molde / Ferramenta
<select id="setup-molde-proximo" value={moldeProximoId} onChange={(e) => setMoldeProximoId(e.target.value)} style={{ width: 220 }}>
Selecione
{moldes.map((m) => (
{m.label}
))}


<button
type="button"
className="erp-btn-primary"
onClick={() => void iniciarSetup()}
disabled={!canEdit || saving || sessao?.status === 'EM_ANDAMENTO' || !maquinaId || !ordemProducaoId || !moldeProximoId}
style={{ width: 160 }}
>
{sessao?.status === 'PAUSADO' ? 'Retomar Setup' : 'Iniciar Setup'}
{/* Linha de 4 KPIs (Altura 92px) */}
<article className="pcp-dash-card" style={{ height: 92, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
<span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Tempo Setup Atual
<strong style={{ fontSize: 24, color: '#123b50', marginTop: 4 }}>{formatSecondsToHHMMSS(elapsedSeconds)}
<article className="pcp-dash-card" style={{ height: 92, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
<span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Meta Setup Padrão (SMED)
<strong style={{ fontSize: 24, color: '#123b50', marginTop: 4 }}>{formatSecondsToHHMMSS(metaSegundos)}
<article className="pcp-dash-card" style={{ height: 92, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
<span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Status do Setup
<strong style={{ fontSize: 20, color: '#123b50', marginTop: 4 }}>{statusLabel}
<article className="pcp-dash-card" style={{ height: 92, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
<span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Eficiência SMED
<strong style={{ fontSize: 24, color: '#123b50', marginTop: 4 }}>
{eficienciaSmed.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%

{/* Split Inferior: Checklist SMED (flex: 1.1) | Controle de Execução, Ferramental & Parâmetros (flex: 0.9) */}
{/* Coluna Esquerda */}
<div className="pcp-modern-panel" style={{ flex: 1.1, minWidth: 340, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
<h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Checklist de Troca de Molde & Setup (SMED)
<div style={{ flex: 1, overflowX: 'auto', border: '1px solid #d3e3ea', borderRadius: 6 }}>
{checklist.length === 0 ? (
) : (
checklist.map((item) => (
))
)}

Etapa	Atividade / Procedimento Setup	Tipo (Interno/Externo)	Tempo Padrão	Concluído
{loading ? 'Carregando checklist SMED...' : 'Selecione a máquina e o próximo molde para carregar o checklist'}
{item.etapa_seq}
	{item.atividade_procedimento}	{item.tipo_smed}	{formatSecondsToHHMMSS(item.tempo_padrao_segundos)}	

{/* Coluna Direita */}
<div className="pcp-modern-panel" style={{ flex: 0.9, minWidth: 320, padding: 16, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
<div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
<h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Controle de Execução, Ferramental & Parâmetros
<div style={{ display: 'grid', gridTemplateColumns: '1fr 140px', gap: 12 }}>
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Operador / Preparador (Crachá)
<input id="setup-operador" type="text" value={operadorCracha} onChange={(e) => setOperadorCracha(e.target.value)} />
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Cavidades Ativas
<input id="setup-cavidades" type="number" min="0" value={cavidadesAtivas} onChange={(e) => setCavidadesAtivas(e.target.value)} />

<div style={{ display: 'grid', gridTemplateColumns: '1fr 160px', gap: 12 }}>
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Motivo da Troca
<select id="setup-motivo" value={motivoTroca} onChange={(e) => setMotivoTroca(e.target.value)}>
Motivo da Troca
Programação de OP
Manutenção de Molde
Ajuste de Qualidade / Processo
Prioridade / Urgência

<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Ciclo Padrão Novo (seg)
<input id="setup-ciclo" type="number" step="any" min="0" value={cicloPadraoSeg} onChange={(e) => setCicloPadraoSeg(e.target.value)} />

<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Observações Técnicas / Ajuste de Parâmetros
<textarea
id="setup-obs"
rows={3}
value={observacoesTecnicas}
onChange={(e) => setObservacoesTecnicas(e.target.value)}
/>

<div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 12 }}>
<button
type="button"
className="erp-btn-secondary"
onClick={() => void pausarSetup()}
disabled={!canEdit || saving || sessao?.status !== 'EM_ANDAMENTO'}
style={{ width: 140 }}
>
Pausar Setup

<button
type="button"
className="erp-btn-primary"
onClick={() => void finalizarSetupLiberarOP()}
disabled={!canEdit || saving || !sessao}
style={{ width: 220 }}
>
Finalizar Setup e Liberar OP




)
}


    
