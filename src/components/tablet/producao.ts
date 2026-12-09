import { ClipboardCheck, Factory, Gauge, Monitor, Package, Wrench } from 'lucide-react'
import type { SectorTabletItem } from './types'
export const producao: readonly SectorTabletItem[] = [
  { label: 'Apontamento de Produção', description: 'Registro da produção realizada.', route: '/pageprincipal/operacao-industrial', icon: Factory },
  { label: 'Portal do Operador', description: 'Acesso às rotinas do operador.', route: '/pageprincipal/chao-de-fabrica/portal-operador', icon: Monitor },
  { label: 'Apontamento · Cartão de Ponto', description: 'Registro de atividade e ponto do operador.', route: '/pageprincipal/chao-de-fabrica/apontamento-operador', icon: ClipboardCheck },
  { label: 'Postos de Trabalho', description: 'Postos e recursos do chão de fábrica.', route: '/pageprincipal/chao-de-fabrica/postos', icon: Gauge },
  { label: 'Controle de Injetora', description: 'Controle do processo na máquina.', route: '/pageprincipal/pcp/controle-injetora', icon: Monitor },
  { label: 'Moldes / Ferramentaria', description: 'Cadastro e gestão de moldes.', route: '/pageprincipal/moldes-injecao', icon: Wrench },
  { label: 'Processos de Prensagem', description: 'Processos de fabricação prensados.', route: '/pageprincipal/processos/prensados', icon: Package },
  { label: 'Chão de Fábrica MES', description: 'Execução e apontamentos MES.', route: '/pageprincipal/producao/chao-fabrica-mes', icon: Monitor, status: 'updated' },
  { label: 'Moldes e Ferramentaria', description: 'Cadastro e gestão de moldes.', route: '/pageprincipal/producao/moldes', icon: Wrench, status: 'updated' },
  { label: 'Troca de Molde / Setup', description: 'Preparação e troca de molde.', route: '/pageprincipal/producao/troca-molde', icon: Wrench, status: 'updated' },
  { label: 'Terminal de Máquina', description: 'Operação no posto de trabalho.', route: '/pageprincipal/producao/terminal-maquina', icon: Monitor, status: 'updated' },
]
