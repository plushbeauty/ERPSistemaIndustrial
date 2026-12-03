/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-03
 * @REVISAO: REV-ENGENHARIA-ROTEIRO-BOM-20261203-01
 * @FINALIDADE: Manter estrutura BOM, componentes, perdas, versões e dados técnicos de fabricação.
 * @STATUS_APROVACAO: INTEGRAÇÃO ADITIVA AUTORIZADA PELO PROPRIETÁRIO EM 2026-12-03.
 */
import { ModulePermissionGate } from '../../../components/security/ModulePermissionGate'
import ModulePage from '../../EngenhariaBOM'

export default function EngenhariaRoteiroBOM() {
  return <ModulePermissionGate permissionCode="products.read"><ModulePage /></ModulePermissionGate>
}
