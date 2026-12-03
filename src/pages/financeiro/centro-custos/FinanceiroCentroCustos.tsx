/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-03
 * @REVISAO: REV-FINANCEIRO-CENTRO-CUSTOS-20261203-01
 * @FINALIDADE: Consultar centros de custos, rateios e custos industriais pela implementação financeira existente.
 * @STATUS_APROVACAO: INTEGRAÇÃO ADITIVA AUTORIZADA PELO PROPRIETÁRIO EM 2026-12-03.
 */
import { ModulePermissionGate } from '../../../components/security/ModulePermissionGate'
import ModulePage from '../../Financeiro/Financeiro_Centro_de_Custos'

export default function FinanceiroCentroCustos() {
  return <ModulePermissionGate permissionCode="finance.read"><ModulePage /></ModulePermissionGate>
}
