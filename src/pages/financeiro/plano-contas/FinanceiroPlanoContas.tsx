/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-03
 * @REVISAO: REV-FINANCEIRO-PLANO-CONTAS-20261203-01
 * @FINALIDADE: Administrar hierarquia, códigos e classificação do plano de contas por empresa.
 * @STATUS_APROVACAO: INTEGRAÇÃO ADITIVA AUTORIZADA PELO PROPRIETÁRIO EM 2026-12-03.
 */
import { ModulePermissionGate } from '../../../components/security/ModulePermissionGate'
import ModulePage from '../../Financeiro/Financeiro_Plano_de_Contas'

export default function FinanceiroPlanoContas() {
  return <ModulePermissionGate permissionCode="finance.read"><ModulePage /></ModulePermissionGate>
}
