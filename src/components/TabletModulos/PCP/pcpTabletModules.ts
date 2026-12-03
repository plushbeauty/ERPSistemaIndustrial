/** @AUTOR: FernandoSchu · REV-TABLET-MODULOS-20261202-02 — catálogo de atalhos PCP centralizado. */
import { BarChart3, Boxes, CalendarDays, ClipboardCheck, ClipboardList, Factory, Gauge, Monitor, Recycle, Wrench } from 'lucide-react'
import type { TabletModuleItem } from '../types'

export const pcpTabletModules: readonly TabletModuleItem[] = [
  { label: 'Explosão MRP', description: 'Exploda a demanda em necessidades reais de materiais.', route: '/pageprincipal/pcp/explosao-mrp', icon: Boxes, accent: 'orange' },
  { label: 'Controle de Reciclados', description: 'Consulte rastreabilidade, entradas, saídas, créditos e custos reais.', route: '/pageprincipal/pcp/controle-reciclados', icon: Recycle, accent: 'orange' },
  { label: 'Central PCP', description: 'Ordens, processos, estrutura e apontamentos.', route: '/pageprincipal/pcp', icon: Gauge },
  { label: 'Ordens de Produção (OP)', description: 'Listagem, cronograma, materiais BOM e explosão MRP.', route: '/pageprincipal/pcp/ordens-producao', icon: ClipboardList, accent: 'orange' },
  { label: 'Cadastro de Moldes / Ferramentaria', description: 'Cadastro técnico, cavidades, vida útil e manutenção preventiva.', route: '/pageprincipal/producao/moldes', icon: Wrench, accent: 'orange' },
  { label: 'Troca de Molde / Setup', description: 'Execução de setup com cronômetro e checklist SMED.', route: '/pageprincipal/producao/troca-molde', icon: Wrench, accent: 'orange' },
  { label: 'Terminal de Máquina Touch', description: 'Apontamentos e execução por equipamento no chão de fábrica.', route: '/pageprincipal/producao/terminal-maquina', icon: Monitor, accent: 'orange' },
  { label: 'Chão de Fábrica MES', description: 'Monitoramento operacional e apontamentos da produção.', route: '/pageprincipal/producao/chao-fabrica-mes', icon: Factory, accent: 'orange' },
  { label: 'Controle de Moagem & Mistura', description: 'Lotes moídos, composição e rastreabilidade de mistura.', route: '/pageprincipal/producao/controle-moagem-mistura', icon: Recycle, accent: 'orange' },
  { label: 'Fichas de processo', description: 'Consulte e mantenha fichas de produção.', route: '/pageprincipal/pcp/fichas-processo', icon: ClipboardList },
  { label: 'Roteiro de operações', description: 'Operações e roteiros de fabricação.', route: '/pageprincipal/pcp/roteiros', icon: Boxes },
  { label: 'Carga e capacidade', description: 'Acompanhe capacidade e carga produtiva.', route: '/pageprincipal/pcp/capacidade', icon: BarChart3, accent: 'orange' },
  { label: 'Agenda de Máquinas', description: 'Programação real das ordens por máquina e período.', route: '/pageprincipal/pcp/agenda-maquinas', icon: CalendarDays, accent: 'orange' },
  { label: 'Sequenciamento', description: 'Sequência real de produção por máquina.', route: '/pageprincipal/pcp/sequenciamento', icon: ClipboardList, accent: 'orange' },
  { label: 'Programação Finita Gantt', description: 'Visualize carga, setup e OPs no cronograma.', route: '/pageprincipal/pcp/programacao-gantt', icon: CalendarDays, accent: 'orange' },
  { label: 'Postos de trabalho', description: 'Consulte os postos cadastrados.', route: '/pageprincipal/chao-de-fabrica/postos', icon: Factory },
  { label: 'Portal do operador', description: 'Acesso operacional do chão de fábrica.', route: '/pageprincipal/chao-de-fabrica/portal-operador', icon: ClipboardCheck },
]
