/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-09
 * @REVISAO: REV-SGQ-LISTA-MESTRA-20261209-01 — rota dedicada do índice controlado e árvore GED
 * @STATUS_APROVACAO: NOVA ROTA AUTORIZADA PELO PROPRIETARIO; consultas, permissões e ações mantidas no controle oficial
 */
import DocumentosQualidadeControle from '../DocumentosQualidadeControle'

/** Reutiliza o controle oficial, com árvore setorial, revisões e filtros reais. */
export default function ControleDocumentosListaMestra() {
  return <DocumentosQualidadeControle />
}
