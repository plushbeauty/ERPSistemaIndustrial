/** @AUTOR: FernandoSchu · REV-TABLET-MODULOS-20261202-03 — catálogo do Chão de Fábrica com páginas MES e Terminal ligadas ao banco real. */
import { ClipboardList, Factory, Monitor, Recycle, UserCheck } from 'lucide-react'
import type { TabletModuleItem } from '../types'

export const chaoDeFabricaTabletModules: readonly TabletModuleItem[] = [
  { label: 'Controle de Reciclados', description: 'Consulte rastreabilidade de aproveitamento e transformação de materiais.', route: '/pageprincipal/pcp/controle-reciclados', icon: Recycle },
  { label: 'MES · Chão de Fábrica', description: 'Monitoramento de máquinas, OPs, produção, refugo e OEE.', route: '/pageprincipal/chao-de-fabrica/mes', icon: Factory },
  { label: 'Terminal da Máquina', description: 'Operação touch por máquina, apontamentos e paradas.', route: '/pageprincipal/chao-de-fabrica/terminal-maquina', icon: Monitor },
  { label: 'Portal do Operador', description: 'Acesso operacional com identificação por crachá.', route: '/pageprincipal/chao-de-fabrica/portal-operador', icon: UserCheck },
  { label: 'Apontamento · Cartão de Ponto', description: 'Registro de apontamentos do operador.', route: '/pageprincipal/chao-de-fabrica/apontamento-operador', icon: ClipboardList },
  { label: 'Postos de Trabalho', description: 'Cadastro e consulta dos postos de trabalho.', route: '/pageprincipal/chao-de-fabrica/postos', icon: ClipboardList },
]
