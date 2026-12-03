/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-03
 * @REVISAO: REV-FINANCEIRO-BAIXA-TITULO-20261203-01
 * @FINALIDADE: Consultar a carteira de títulos e parcelas e acessar o fluxo de baixas autorizado.
 * @STATUS_APROVACAO: INTEGRAÇÃO ADITIVA AUTORIZADA PELO PROPRIETÁRIO EM 2026-12-03.
 */
import { ModulePermissionGate } from '../../../components/security/ModulePermissionGate'
import ModulePage from '../../Financeiro/Financeiro_Central_Titulos'

export default function FinanceiroBaixaTitulo() {
  return <ModulePermissionGate permissionCode="finance.read"><ModulePage /></ModulePermissionGate>
}
