/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-09
 * @DATA_REVISAO: 2026-12-13
 * @REVISAO: REV-SGQ-EDITOR-IT-20261213-01 — adaptador de rota no módulo canônico
 * @REVISAO: REV-SGQ-EDITOR-IT-20261209-03 — entrada do editor ISO com links para Lista Mestra e GED completo
 * @STATUS_APROVACAO: ROTA AUTORIZADA; editor vinculado aos fluxos reais de revisão e anexos
 */
import { Link } from 'react-router-dom'
import { FolderOpen, ListChecks } from 'lucide-react'
import QualidadeEditorIT from './QualidadeEditorIT'

export default function EditorDocumentoSGQ() {
  return (
    <div className="space-y-2">
      <div className="no-print flex flex-wrap justify-end gap-1 px-3 pt-2">
        <Link className="inline-flex h-[34px] items-center gap-1.5 rounded-[2px] border border-slate-300 bg-white px-3 text-xs font-bold text-[#123B50]" to="/pageprincipal/qualidade/lista-mestra"><ListChecks size={14}/>Voltar à Lista Mestra</Link>
        <Link className="inline-flex h-[30px] items-center gap-1.5 rounded-[2px] bg-[#2D8DB8] px-3 text-xs font-bold text-white" to="/pageprincipal/qualidade/ged"><FolderOpen size={14}/>Abrir GED completo</Link>
      </div>
      <QualidadeEditorIT />
    </div>
  )
}