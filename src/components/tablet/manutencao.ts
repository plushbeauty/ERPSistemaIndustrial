import { CalendarDays, ClipboardList, Gauge, Wrench } from 'lucide-react'
import type { SectorTabletItem } from './types'
export const manutencao: readonly SectorTabletItem[] = [
  { label: 'Central de Manutenção', description: 'Visão geral dos ativos e rotinas de manutenção.', route: '/pageprincipal/manutencao', icon: Wrench },
  { label: 'Ordens de Manutenção', description: 'Ordens corretivas e acompanhamento de serviços.', route: '/pageprincipal/manutencao/ordens', icon: ClipboardList },
  { label: 'Cronograma', description: 'Programação das atividades de manutenção.', route: '/pageprincipal/manutencao/cronograma', icon: CalendarDays },
  { label: 'Indicadores', description: 'Disponibilidade e indicadores dos equipamentos.', route: '/pageprincipal/manutencao/indicadores', icon: Gauge },
  { label: 'Moldes', description: 'Gestão de moldes e ferramentaria.', route: '/pageprincipal/moldes-injecao', icon: Wrench },
  { label: 'OEE', description: 'Eficiência global dos equipamentos.', route: '/pageprincipal/pcp/dashboard-oee', icon: Gauge },
]
