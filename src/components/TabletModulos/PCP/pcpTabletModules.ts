/** @AUTOR: FernandoSchu · REV-TABLET-MODULOS-20261202-02 — catálogo de atalhos PCP centralizado. */
import { BarChart3, Boxes, CalendarDays, Calculator, ClipboardCheck, ClipboardList, Factory, Gauge, ListOrdered, PauseCircle, Recycle, ShieldCheck, Wrench } from 'lucide-react'
import type { TabletModuleItem } from '../types'

export const pcpTabletModules: readonly TabletModuleItem[] = [
  { label: 'Central PCP', description: 'Ordens, processos, estrutura e apontamentos.', route: '/pageprincipal/pcp', icon: Gauge },
  { label: 'Ordens de Produção (OP)', description: 'Listagem, cronograma, materiais BOM e explosão MRP.', route: '/pageprincipal/pcp/ordens-producao', icon: ClipboardList },
  { label: 'Cadastro de Moldes / Ferramentaria', description: 'Cadastro técnico, cavidades, vida útil e manutenção preventiva.', route: '/pageprincipal/pcp/moldes-ferramentaria', icon: Wrench },
  { label: 'Troca de Molde / Setup', description: 'Execução de setup com cronômetro e checklist SMED.', route: '/pageprincipal/pcp/troca-molde-setup', icon: Wrench },
  { label: 'Controle de Moagem & Mistura', description: 'Lotes moídos, composição e rastreabilidade de mistura.', route: '/pageprincipal/pcp/controle-moagem-mistura', icon: Recycle },
  { label: 'Fichas de processo', description: 'Consulte e mantenha fichas de produção.', route: '/pageprincipal/pcp/fichas-processo', icon: ClipboardList },
  { label: 'Roteiro de operações', description: 'Operações e roteiros de fabricação.', route: '/pageprincipal/pcp/roteiros', icon: Boxes },
  { label: 'Carga e capacidade', description: 'Acompanhe capacidade e carga produtiva.', route: '/pageprincipal/pcp/capacidade', icon: BarChart3 },
  { label: 'Programação Finita · Gantt', description: 'Sequenciamento visual das ordens e capacidade por período.', route: '/pageprincipal/pcp/programacao-gantt', icon: CalendarDays },
  { label: 'Agenda de Máquinas', description: 'Agenda e ocupação das máquinas por ordem de produção.', route: '/pageprincipal/pcp/agenda-maquinas', icon: CalendarDays },
  { label: 'Sequenciamento', description: 'Sequência operacional e priorização das ordens.', route: '/pageprincipal/pcp/sequenciamento', icon: ListOrdered },
  { label: 'Planejamento Industrial', description: 'Planejamento de materiais, recursos e capacidade.', route: '/pageprincipal/pcp/planejamento', icon: ClipboardList },
  { label: 'MRP II', description: 'Explosão de necessidades e planejamento de materiais.', route: '/pageprincipal/pcp/mrp-ii', icon: Calculator },
  { label: 'Apontamentos de Produção', description: 'Consulta e acompanhamento dos apontamentos das OPs.', route: '/pageprincipal/pcp/apontamentos', icon: ClipboardCheck },
  { label: 'Paradas e Setup', description: 'Acompanhamento de paradas, motivos e setups.', route: '/pageprincipal/pcp/paradas', icon: PauseCircle },
  { label: 'Execução Industrial', description: 'Execução e acompanhamento das ordens na fábrica.', route: '/pageprincipal/pcp/execucao-industrial', icon: Factory },
  { label: 'Dashboard OEE', description: 'Indicadores de eficiência e desempenho da produção.', route: '/pageprincipal/pcp/dashboard-oee', icon: Gauge },
  { label: 'Auditoria PCP', description: 'Histórico e conferência das operações do PCP.', route: '/pageprincipal/pcp/auditoria', icon: ShieldCheck },
]
