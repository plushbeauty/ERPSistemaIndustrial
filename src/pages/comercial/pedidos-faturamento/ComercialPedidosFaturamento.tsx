/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-04
 * @REVISAO: REV-COMERCIAL-PEDIDOS-FATURAMENTO-20261204-01
 * @FINALIDADE: Acompanhar carteira de pedidos, evolução de faturamento e metas comerciais com dados da empresa autenticada.
 * @STATUS_APROVACAO: INTEGRAÇÃO ADITIVA AUTORIZADA PELO PROPRIETÁRIO EM 2026-12-03.
 */
import { ModulePermissionGate } from '../../../components/security/ModulePermissionGate'
import ModulePage from '../../DashboardComercial'

export default function ComercialPedidosFaturamento() {
  return <ModulePermissionGate permissionCode="sales.read"><ModulePage /></ModulePermissionGate>
}
