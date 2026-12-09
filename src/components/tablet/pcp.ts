import { Activity, BarChart3, Boxes, Calendar, CalendarDays, ClipboardList, Factory, Gauge, ListOrdered, Monitor, PauseCircle, Route, ShieldCheck } from 'lucide-react'
import type { SectorTabletItem } from './types'
export const pcp: readonly SectorTabletItem[] = [
  { label: 'Central PCP', description: 'Planejamento e controle da produção.', route: '/pageprincipal/pcp', icon: Gauge },
  { label: 'Fichas de Processo', description: 'Injetados, prensados, acabamento e montagem.', route: '/pageprincipal/pcp/fichas-processo', icon: ClipboardList },
  { label: 'Roteiro de Operações', description: 'Operações e sequência de fabricação.', route: '/pageprincipal/pcp/roteiros', icon: Route },
  { label: 'Carga e Capacidade', description: 'Capacidade produtiva e carga de máquinas.', route: '/pageprincipal/pcp/capacidade', icon: BarChart3 },
  { label: 'Ordens de Produção', description: 'Ordens e execução da produção.', route: '/pageprincipal/pcp/ordens', icon: Factory },
  { label: 'Programação Gantt', description: 'Programação por máquina e horário.', route: '/pageprincipal/pcp/programacao-gantt', icon: CalendarDays },
  { label: 'Agenda de Máquinas', description: 'Agenda e disponibilidade das máquinas.', route: '/pageprincipal/pcp/agenda-maquinas', icon: Calendar },
  { label: 'Sequenciamento', description: 'Fila e sequência de produção.', route: '/pageprincipal/pcp/sequenciamento', icon: ListOrdered },
  { label: 'Planejamento', description: 'Planejamento agregado da produção.', route: '/pageprincipal/pcp/planejamento', icon: Activity },
  { label: 'MRP II', description: 'Necessidades de materiais.', route: '/pageprincipal/pcp/mrp-ii', icon: Boxes },
  { label: 'Apontamentos', description: 'Apontamentos da produção.', route: '/pageprincipal/pcp/apontamentos', icon: Monitor },
  { label: 'Paradas / Setup', description: 'Paradas e tempos de preparação.', route: '/pageprincipal/pcp/paradas', icon: PauseCircle },
  { label: 'Auditoria PCP', description: 'Conformidade e auditoria do PCP.', route: '/pageprincipal/pcp/auditoria', icon: ShieldCheck },
  { label: 'Dashboard OEE', description: 'Eficiência global dos equipamentos.', route: '/pageprincipal/pcp/dashboard-oee', icon: Gauge },
  { label: 'Controle de Moagem e Mistura', description: 'Controle operacional de moagem e mistura.', route: '/pageprincipal/pcp/controle-moagem-mistura', icon: Factory, status: 'updated' },
  { label: 'Explosão MRP', description: 'Explosão das necessidades de materiais.', route: '/pageprincipal/pcp/explosao-mrp', icon: Boxes, status: 'updated' },
]
