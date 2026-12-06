/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-04
 * @REVISAO: REV-TABLET-DIRETORIA-20261204-01
 * @FINALIDADE: Expor o painel executivo real em interface touch para a Diretoria.
 * @STATUS_APROVACAO: INTEGRAÇÃO EM VALIDAÇÃO; acesso mínimo nivel_admin 8 e permissão reports.read.
 */
import { BarChart3 } from 'lucide-react'
import type { TabletModuleItem } from '../types'

export const diretoriaTabletModules: TabletModuleItem[] = [
  {
    label: 'Painel Executivo',
    description: 'Indicadores consolidados e visão gerencial para acompanhamento da Diretoria',
    route: '/pageprincipal/relatorios',
    icon: BarChart3,
    minNivel: 8,
  },
]
