import { useEffect, useState } from 'react'
import { supabase } from '../../../../lib/supabaseClient'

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
          supabase.rpc('erp_has_permission', { p_modulo: 'pcp', p_acao: 'visualizar' }),
          supabase.rpc('erp_has_permission', { p_modulo: 'pcp', p_acao: 'editar' }),
        ])

        if (permView !== true) throw new Error('Perfil sem permissão para visualizar Troca de Molde / Setup.')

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
  <div className="pcp-modern-page pcp-hosted-by-synqra" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
    {error && <div role="alert" style={{ padding: 12, border: '1px solid #F1B8B8', borderRadius: 6, background: '#FFF1F1', color: '#A52727', fontSize: 12 }}>{error}</div>}
    <section className="pcp-modern-panel" style={{ padding: 16, display: 'flex', flexWrap: 'wrap', alignItems: 'end', gap: 12 }}>
      <label style={{ display: 'grid', gap: 4 }}>Máquina / Injetora / Prensa
        <select id="setup-maquina" value={maquinaId} onChange={e => setMaquinaId(e.target.value)} style={{ width: 220 }}>
          <option value="">Selecione</option>{maquinas.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}
        </select>
      </label>
      <label style={{ display: 'grid', gap: 4 }}>Ordem de Produção (OP)
        <select id="setup-op" value={ordemProducaoId} onChange={e => setOrdemProducaoId(e.target.value)} style={{ width: 180 }}>
          <option value="">Selecione</option>{ordens.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}
        </select>
      </label>
      <label style={{ display: 'grid', gap: 4 }}>Molde atual
        <select id="setup-molde-atual" value={moldeAtualId} onChange={e => setMoldeAtualId(e.target.value)} style={{ width: 200 }}>
          <option value="">Nenhum / Livre</option>{moldes.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}
        </select>
      </label>
      <label style={{ display: 'grid', gap: 4 }}>Próximo molde
        <select id="setup-molde-proximo" value={moldeProximoId} onChange={e => setMoldeProximoId(e.target.value)} style={{ width: 220 }}>
          <option value="">Selecione</option>{moldes.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}
        </select>
      </label>
      <button type="button" className="erp-btn-primary" onClick={() => void iniciarSetup()} disabled={!canEdit || saving || sessao?.status === 'EM_ANDAMENTO' || !maquinaId || !ordemProducaoId || !moldeProximoId}>
        {sessao?.status === 'PAUSADO' ? 'Retomar Setup' : 'Iniciar Setup'}
      </button>
    </section>
    <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 12 }}>
      <article className="pcp-dash-card" style={{ padding: 14, textAlign: 'center' }}><span>Tempo de setup</span><strong style={{ display: 'block', fontSize: 22 }}>{formatSecondsToHHMMSS(elapsedSeconds)}</strong></article>
      <article className="pcp-dash-card" style={{ padding: 14, textAlign: 'center' }}><span>Meta padrão SMED</span><strong style={{ display: 'block', fontSize: 22 }}>{formatSecondsToHHMMSS(metaSegundos)}</strong></article>
      <article className="pcp-dash-card" style={{ padding: 14, textAlign: 'center' }}><span>Status do setup</span><strong style={{ display: 'block', fontSize: 20 }}>{statusLabel}</strong></article>
      <article className="pcp-dash-card" style={{ padding: 14, textAlign: 'center' }}><span>Eficiência SMED</span><strong style={{ display: 'block', fontSize: 22 }}>{eficienciaSmed.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%</strong></article>
    </section>
    <section style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.1fr) minmax(320px,.9fr)', gap: 16 }}>
      <div className="pcp-modern-panel" style={{ padding: 16, overflowX: 'auto' }}>
        <h2>Checklist de Troca de Molde & Setup (SMED)</h2>
        {loading ? <p>Carregando checklist SMED...</p> : checklist.length === 0 ? <p>Selecione a máquina e o próximo molde para carregar o checklist.</p> : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr>{['Etapa','Atividade / Procedimento','Tipo','Tempo padrão','Concluído'].map(label => <th key={label} style={{ padding: 8, textAlign: 'left' }}>{label}</th>)}</tr></thead>
            <tbody>{checklist.map(item => (
              <tr key={item.id}>
                <td style={{ padding: 8 }}>{item.etapa_seq}</td><td style={{ padding: 8 }}>{item.atividade_procedimento}</td><td style={{ padding: 8 }}>{item.tipo_smed}</td><td style={{ padding: 8 }}>{formatSecondsToHHMMSS(item.tempo_padrao_segundos)}</td>
                <td style={{ padding: 8 }}><input type="checkbox" checked={item.concluido} onChange={() => void toggleChecklistItem(item)} disabled={!canEdit || saving} /></td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </div>
      <div className="pcp-modern-panel" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2>Controle de Execução, Ferramental & Parâmetros</h2>
        <label style={{ display: 'grid', gap: 4 }}>Operador / Preparador (Crachá)<input id="setup-operador" value={operadorCracha} onChange={e => setOperadorCracha(e.target.value)} disabled={!canEdit} /></label>
        <label style={{ display: 'grid', gap: 4 }}>Cavidades ativas<input id="setup-cavidades" type="number" min="0" value={cavidadesAtivas} onChange={e => setCavidadesAtivas(e.target.value)} disabled={!canEdit} /></label>
        <label style={{ display: 'grid', gap: 4 }}>Motivo da troca
          <select id="setup-motivo" value={motivoTroca} onChange={e => setMotivoTroca(e.target.value)} disabled={!canEdit}>
            <option value="">Selecione o motivo</option><option value="PROGRAMACAO_OP">Programação de OP</option><option value="MANUTENCAO_MOLDE">Manutenção de molde</option><option value="AJUSTE_QUALIDADE_PROCESSO">Ajuste de qualidade / processo</option><option value="PRIORIDADE_URGENCIA">Prioridade / urgência</option>
          </select>
        </label>
        <label style={{ display: 'grid', gap: 4 }}>Ciclo padrão novo (segundos)<input id="setup-ciclo" type="number" step="any" min="0" value={cicloPadraoSeg} onChange={e => setCicloPadraoSeg(e.target.value)} disabled={!canEdit} /></label>
        <label style={{ display: 'grid', gap: 4 }}>Observações técnicas / Ajuste de parâmetros<textarea id="setup-obs" rows={3} value={observacoesTecnicas} onChange={e => setObservacoesTecnicas(e.target.value)} disabled={!canEdit} /></label>
        <label><input type="checkbox" checked={validacaoQualidade} onChange={e => setValidacaoQualidade(e.target.checked)} disabled={!canEdit} /> Validação da primeira peça pela Qualidade</label>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 12 }}>
          <button type="button" className="erp-btn-secondary" onClick={() => void pausarSetup()} disabled={!canEdit || saving || sessao?.status !== 'EM_ANDAMENTO'}>Pausar setup</button>
          <button type="button" className="erp-btn-primary" onClick={() => void finalizarSetupLiberarOP()} disabled={!canEdit || saving || !sessao}>Finalizar setup e liberar OP</button>
        </div>
      </div>
    </section>
  </div>
)
}
