/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-09
 * @REVISAO: REV-SGQ-EDITOR-IT-20261209-02 — editor IT controlado com revisão e fluxo complementar de anexos GED
 * @STATUS_APROVACAO: NOVA ROTA AUTORIZADA PELO PROPRIETARIO; dados, revisões e impressões usam os serviços oficiais
 */
import { useState } from 'react'
import QualidadeEditorIT from './QualidadeEditorIT'
import GEDDocumentos from './GEDDocumentos'

export default function EditorDocumentoSGQ() {
  const [aba, setAba] = useState<'it' | 'ged'>('it')
  return <main className="space-y-2">
    <nav className="flex gap-1 border-b border-slate-300" aria-label="Editor SGQ">
      <button type="button" onClick={() => setAba('it')} className={`h-[30px] rounded-[2px] px-3 text-xs font-bold ${aba==='it'?'bg-[#123B50] text-white':'bg-slate-100 text-slate-700'}`}>Instrução de Trabalho</button>
      <button type="button" onClick={() => setAba('ged')} className={`h-[30px] rounded-[2px] px-3 text-xs font-bold ${aba==='ged'?'bg-[#123B50] text-white':'bg-slate-100 text-slate-700'}`}>Revisões e anexos controlados</button>
    </nav>
    {aba === 'it' ? <QualidadeEditorIT /> : <GEDDocumentos />}
  </main>
}
