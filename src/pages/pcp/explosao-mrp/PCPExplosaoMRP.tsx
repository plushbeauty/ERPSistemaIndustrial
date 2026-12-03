/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-03
 * @REVISAO: REV-PCP-EXPLOSAO-MRP-20261203-01
 * @FINALIDADE: Calcular e consultar necessidades de materiais com base na estrutura, demanda e disponibilidade real.
 * @STATUS_APROVACAO: INTEGRAÇÃO ADITIVA AUTORIZADA PELO PROPRIETÁRIO EM 2026-12-03.
 */
import { ModulePermissionGate } from '../../../components/security/ModulePermissionGate'
import ModulePage from '../../MRPIndustrial'

export default function PCPExplosaoMRP() {
  return <ModulePermissionGate permissionCode="production.read"><ModulePage /></ModulePermissionGate>
}
