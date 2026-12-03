/** @AUTOR: FernandoSchu · REV-TABLET-MODULOS-20261202-02 — catálogo de atalhos PCP centralizado. */
import { BarChart3, Boxes, ClipboardCheck, ClipboardList, Factory, Gauge, Recycle, Wrench } from 'lucide-react'
import type { TabletModuleItem } from '../types'

export const pcpTabletModules: readonly TabletModuleItem[] = [
  { label: 'Explosão MRP', description: 'Exploda a demanda em necessidades reais de materiais.', route: '/pageprincipal/pcp/explosao-mrp', icon: Boxes },
  { label: 'Controle de Reciclados', description: 'Consulte rastreabilidade, entradas, saídas, créditos e custos reais.', route: '/pageprincipal/pcp/controle-reciclados', icon: Recycle },
  { label: 'Central PCP', description: 'Ordens, processos, estrutura e apontamentos.', route: '/pageprincipal/pcp', icon: Gauge },
  { label: 'Ordens de Produção (OP)', description: 'Listagem, cronograma, materiais BOM e explosão MRP.', route: '/pageprincipal/pcp/ordens-producao', icon: ClipboardList },
  { label: 'Cadastro de Moldes / Ferramentaria', description: 'Cadastro técnico, cavidades, vida útil e manutenção preventiva.', route: '/pageprincipal/pcp/moldes-ferramentaria', icon: Wrench },
  { label: 'Troca de Molde / Setup', description: 'Execução de setup com cronômetro e checklist SMED.', route: '/pageprincipal/pcp/troca-molde-setup', icon: Wrench },
  { label: 'Controle de Moagem & Mistura', description: 'Lotes moídos, composição e rastreabilidade de mistura.', route: '/pageprincipal/pcp/controle-moagem-mistura', icon: Recycle },
  { label: 'Fichas de processo', description: 'Consulte e mantenha fichas de produção.', route: '/pageprincipal/pcp/fichas-processo', icon: ClipboardList },
  { label: 'Roteiro de operações', description: 'Operações e roteiros de fabricação.', route: '/pageprincipal/pcp/roteiros', icon: Boxes },
  { label: 'Carga e capacidade', description: 'Acompanhe capacidade e carga produtiva.', route: '/pageprincipal/pcp/capacidade', icon: BarChart3 },
  { label: 'Postos de trabalho', description: 'Consulte os postos cadastrados.', route: '/pageprincipal/chao-de-fabrica/postos', icon: Factory },
  { label: 'Portal do operador', description: 'Acesso operacional do chão de fábrica.', route: '/pageprincipal/chao-de-fabrica/portal-operador', icon: ClipboardCheck },
]
