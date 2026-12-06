/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-04
 * @REVISAO: REV-TABLET-MANUTENCAO-20261204-01
 * @FINALIDADE: Disponibilizar no tablet somente as telas reais e registradas do módulo Manutenção.
 * @STATUS_APROVACAO: INTEGRAÇÃO EM VALIDAÇÃO; rotas protegidas por manutencao.ver e RLS.
 */
import { BarChart3, CalendarDays, ClipboardList, Wrench } from 'lucide-react'
import type { TabletModuleItem } from '../types'

export const manutencaoTabletModules: readonly TabletModuleItem[] = [
  { label: 'Central de Manutenção', description: 'Visão central das rotinas e pendências de manutenção.', route: '/pageprincipal/manutencao', icon: Wrench },
  { label: 'Ordens de Serviço', description: 'Abertura, acompanhamento e encerramento de ordens de manutenção.', route: '/pageprincipal/manutencao/ordens', icon: ClipboardList },
  { label: 'Cronograma Preventivo', description: 'Planejamento e acompanhamento das manutenções preventivas.', route: '/pageprincipal/manutencao/cronograma', icon: CalendarDays },
  { label: 'Indicadores', description: 'Indicadores operacionais e acompanhamento de manutenção.', route: '/pageprincipal/manutencao/indicadores', icon: BarChart3 },
]
