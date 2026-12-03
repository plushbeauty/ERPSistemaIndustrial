/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-03
 * @REVISAO: REV-DIRETORIA-PAINEL-EXECUTIVO-20261203-01
 * @FINALIDADE: Consolidar indicadores reais de produção, ordens, qualidade, OEE, faturamento e pendências para acompanhamento gerencial.
 * @STATUS_APROVACAO: INTEGRAÇÃO ADITIVA AUTORIZADA PELO PROPRIETÁRIO EM 2026-12-03.
 */
import { ModulePermissionGate } from '../../../components/security/ModulePermissionGate'
import ModulePage from '../../DiretoriaDashboard'

export default function DiretoriaPainelExecutivo() {
  return <ModulePermissionGate permissionCode="reports.read"><ModulePage /></ModulePermissionGate>
}
