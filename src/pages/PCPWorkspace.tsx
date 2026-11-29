/*
@REVISAO: REV-PCP-WORKSPACE-20261129-02
@DATA_REVISAO: 2026-11-29
@ALTERACOES: integra a Central PCP real, corrige a aba de capacidade e aplica a camada visual OKLCH de 32 px.
@STATUS_APROVACAO: PENDENTE_VALIDACAO
*/
/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-11-27
 * @REVISAO: REV-PCP-MANUFATURA-ABAS-20261127-01 — central única com abas horizontais, filtros reais por processo e apontamento CPP com retrabalho
 * @STATUS_APROVACAO: INTEGRAÇÃO AUTORIZADA PELO PROPRIETÁRIO; reutiliza telas existentes e contratos reais do Supabase
 */
import { useEffect, useState, type KeyboardEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Activity, Boxes, ClipboardList, Factory, FileText, Gauge, Package, ScanLine } from 'lucide-react'
import QualityPlanGate from '../components/quality/QualityPlanGate'
import { isPcpWorkspaceTab, resolvePcpWorkspacePanel, type PcpWorkspaceTab } from '../lib/pcpWorkspaceModel'
import CentralPCPCockpit from './CentralPCPCockpit'
import PCPCapacidade from './PCPCapacidade'
import PCPFichasProcesso from './PCPFichasProcesso'
import PCPExecucaoIndustrial from './PCPExecucaoIndustrial'
import EngenhariaBOM from '../features/pcp/EngenhariaBOM'
import ApuracaoTurno from '../features/pcp/ApuracaoTurno'
import '../styles/synqra-industrial-cockpit-oklch.css'

const tabs = [
  { id: 'central', label: 'Central PCP', Icon: ClipboardList },
  { id: 'capacidade', label: 'Capacidade & Roteiro', Icon: Gauge },
  { id: 'fichas', label: 'Fichas de Processo', Icon: FileText },
  { id: 'prensados', label: 'PCP Prensados', Icon: Factory },
  { id: 'injetados', label: 'PCP Injetados', Icon: Factory },
  { id: 'acabamento', label: 'Acabamento & Montagem', Icon: Package },
  { id: 'apontamento', label: 'Apontamento / CPP', Icon: Activity },
  { id: 'estrutura', label: 'Estrutura / BOM', Icon: Boxes },
  { id: 'turno', label: 'Apuração de Turno', Icon: ScanLine },
] as const

export default function PCPWorkspace() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [tab, setTab] = useState<PcpWorkspaceTab>(() => isPcpWorkspaceTab(searchParams.get('aba')) ? searchParams.get('aba') as PcpWorkspaceTab : 'central')
  const panel = resolvePcpWorkspacePanel(tab)

  useEffect(() => {
    setTab(isPcpWorkspaceTab(searchParams.get('aba')) ? searchParams.get('aba') as PcpWorkspaceTab : 'central')
  }, [searchParams])

  const selectTab = (next: PcpWorkspaceTab) => {
    setTab(next)
    const params = new URLSearchParams(searchParams)
    params.set('aba', next)
    setSearchParams(params, { replace: false })
  }

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return
    event.preventDefault()
    const nextIndex = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : event.key === 'ArrowRight' ? (index + 1) % tabs.length : (index - 1 + tabs.length) % tabs.length
    const nextTab = tabs[nextIndex].id
    selectTab(nextTab)
    document.getElementById(`pcp-tab-${nextTab}`)?.focus()
  }

  return (
    <div className="synqra-module-shell pcp-cockpit-oklch min-w-0">
      <nav role="tablist" aria-label="Rotinas do PCP" className="ic-tabs no-print">
        {tabs.map(({ id, label, Icon }, index) => (
          <button
            key={id}
            id={`pcp-tab-${id}`}
            type="button"
            role="tab"
            aria-selected={tab === id}
            aria-controls="pcp-workspace-panel"
            tabIndex={tab === id ? 0 : -1}
            onClick={() => selectTab(id)}
            onKeyDown={event => handleTabKeyDown(event, index)}
            className={`ic-btn ic-tab${tab === id ? ' ic-btn--primary' : ''}`}
          >
            <Icon size={14} />{label}
          </button>
        ))}
      </nav>
      <div id="pcp-workspace-panel" role="tabpanel" aria-labelledby={`pcp-tab-${tab}`} tabIndex={0} data-panel={panel} className="min-w-0">
        {tab === 'central' && <CentralPCPCockpit />}
        {tab === 'capacidade' && <QualityPlanGate><PCPCapacidade /></QualityPlanGate>}
        {tab === 'fichas' && <QualityPlanGate><PCPFichasProcesso /></QualityPlanGate>}
        {tab === 'prensados' && <QualityPlanGate><PCPExecucaoIndustrial processFilter="PRENSADO" /></QualityPlanGate>}
        {tab === 'injetados' && <QualityPlanGate><PCPExecucaoIndustrial processFilter="INJETADO" /></QualityPlanGate>}
        {tab === 'acabamento' && <QualityPlanGate><PCPExecucaoIndustrial processFilter="ACABAMENTO" /></QualityPlanGate>}
        {tab === 'apontamento' && <QualityPlanGate><PCPExecucaoIndustrial initialTab="apontamentos" /></QualityPlanGate>}
        {tab === 'estrutura' && <EngenhariaBOM />}
        {tab === 'turno' && <ApuracaoTurno />}
      </div>
    </div>
  )
}

