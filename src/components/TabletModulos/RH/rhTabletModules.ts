import { CalendarDays, ClipboardCheck, FileText, GraduationCap, ShieldCheck, Users } from 'lucide-react'
import type { TabletModuleItem } from '../types'

export const rhTabletModules: readonly TabletModuleItem[] = [
  { label: 'Gestão de Pessoas', description: 'Central de funcionários e rotinas de RH.', route: '/pageprincipal/rh', icon: Users },
  { label: 'Funcionários', description: 'Cadastro e consulta de colaboradores.', route: '/pageprincipal/rh/funcionarios', icon: Users },
  { label: 'Turnos e Escalas', description: 'Jornadas, escalas e turnos de trabalho.', route: '/pageprincipal/rh/turnos-escalas', icon: CalendarDays },
  { label: 'Ponto e Presença', description: 'Registros e acompanhamento de presença.', route: '/pageprincipal/rh/ponto-presenca', icon: ClipboardCheck },
  { label: 'Treinamentos', description: 'Capacitação e treinamentos de equipe.', route: '/pageprincipal/rh/treinamentos', icon: GraduationCap },
  { label: 'Avaliações', description: 'Avaliações e desenvolvimento de pessoas.', route: '/pageprincipal/rh/avaliacoes', icon: FileText },
  { label: 'Ausências', description: 'Férias, afastamentos e ausências.', route: '/pageprincipal/rh/ausencias', icon: CalendarDays },
  { label: 'EPIs', description: 'Controle de entrega e rastreabilidade de EPIs.', route: '/pageprincipal/rh/epis', icon: ShieldCheck },
]
