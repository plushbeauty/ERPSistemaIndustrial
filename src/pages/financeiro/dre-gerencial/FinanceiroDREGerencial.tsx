/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-03
 * @REVISAO: REV-FINANCEIRO-DRE-GERENCIAL-20261203-01
 * @FINALIDADE: Apresentar receitas, despesas e resultado realizado por competência e centro de custo.
 * @STATUS_APROVACAO: INTEGRAÇÃO ADITIVA AUTORIZADA PELO PROPRIETÁRIO EM 2026-12-03.
 */
import { ModulePermissionGate } from '../../../components/security/ModulePermissionGate'
import ModulePage from '../../Financeiro/Financeiro_DRE_Gerencial'

export default function FinanceiroDREGerencial() {
  return <ModulePermissionGate permissionCode="finance.read"><ModulePage /></ModulePermissionGate>
}
