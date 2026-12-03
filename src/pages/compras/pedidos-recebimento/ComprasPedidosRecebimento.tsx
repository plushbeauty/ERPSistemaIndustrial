/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-03
 * @REVISAO: REV-COMPRAS-PEDIDOS-RECEBIMENTO-20261203-01
 * @FINALIDADE: Centralizar requisições, cotações, pedidos de compra e conferência de recebimentos no fluxo real de Compras.
 * @STATUS_APROVACAO: INTEGRAÇÃO ADITIVA AUTORIZADA PELO PROPRIETÁRIO EM 2026-12-03.
 */
import { ModulePermissionGate } from '../../../components/security/ModulePermissionGate'
import ModulePage from '../../ComprasWorkspace'

export default function ComprasPedidosRecebimento() {
  return <ModulePermissionGate permissionCode="purchases.read"><ModulePage /></ModulePermissionGate>
}
