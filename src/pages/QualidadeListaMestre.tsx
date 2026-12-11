/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-11
 * @REVISAO: REV-QUALIDADE-LISTA-MESTRA-VISUAL-20261211-01 — cabeçalho e cabeçalho da tabela alinhados à paleta institucional clara; filtros, paginação e relatório A4 preservados
 * @REVISAO: REV-IMPRESSAO-A4-20261108-01 — os botoes Imprimir Lista Mestre e Imprimir Indice de Pasta passam a emitir relatorio A4 proprio (abrirRelatorio) com os documentos filtrados vindos do banco, em vez de capturar a tela
 * @STATUS_APROVACAO: ORDEM GERAL DE IMPRESSAO DE 2026-11-05, ITEM 5 — "Quero uma estrutura propria de relatorio, e nao uma captura da tela". AGUARDANDO APROVACAO VISUAL DO PROPRIETARIO.
 */
import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, Printer, FileText } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import { fetchAllPages } from '../lib/supabasePagination'
import { abrirRelatorio } from '../lib/report/abrirRelatorio'
import type { Bloco } from '../lib/report/documento'

type Doc = {
  id: string
  codigo: string
  titulo: string
  area: string | null
  setor: string | null
  tipo: string
  revisao: number
  status: string
  data_emissao: string | null
  validade_ate: string | null
}

const ACTIVE_STATUSES = ['vigente', 'liberada', 'aprovada']
const OBSOLETE_STATUSES = ['obsoleta', 'substituida']
const PAGE_SIZE = 25

export default function QualidadeListaMestre() {
  const [docs, setDocs] = useState<Doc[]>([])
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('ATIVOS')
  const [departamento, setDepartamento] = useState('TODOS')
  const [incluirFormularios, setIncluirFormularios] = useState(false)
  const [error, setError] = useState('')
  const [page, setPage] = useState(1)

  async function load() {
    const empresa = await supabase.rpc('erp_current_empresa_id')
    if (empresa.error || !empresa.data) {
      setError('Empresa não identificada.')
      return
    }

    try {
      const result = await fetchAllPages<Doc>((from, to) => supabase
        .from('erp_documentos_qualidade')
        .select('id,codigo,titulo,area,setor,tipo,revisao,status,data_emissao,validade_ate', { count: 'exact' })
        .eq('empresa_id', empresa.data)
        .order('codigo')
        .range(from, to))
      setDocs(result)
      setError('')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Falha ao consultar a lista mestre de documentos.')
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const departamentos = useMemo<string[]>(() => {
    const values = docs.flatMap((doc) => [doc.area, doc.setor])
    const unique = new Set<string>()

    values.forEach((value) => {
      if (value?.trim()) unique.add(value.trim())
    })

    return Array.from(unique).sort((a, b) => a.localeCompare(b, 'pt-BR'))
  }, [docs])

  const rows = useMemo<Doc[]>(() => {
    const normalizedQuery = q.trim().toLowerCase()

    return docs.filter((doc) => {
      const active =
        status === 'ATIVOS'
          ? ACTIVE_STATUSES.includes(doc.status)
          : status === 'OBSOLETOS'
            ? OBSOLETE_STATUSES.includes(doc.status)
            : true

      const departmentMatches =
        departamento === 'TODOS' ||
        doc.area === departamento ||
        doc.setor === departamento

      const isForm = /formul[aá]rio|^for[-_]/i.test([doc.tipo, doc.codigo].filter(Boolean).join(' '))
      const formMatches = incluirFormularios || !isForm

      const searchable = [
        doc.codigo,
        doc.titulo,
        doc.area,
        doc.setor,
        doc.tipo,
      ]
        .filter((value): value is string => Boolean(value))
        .join(' ')
        .toLowerCase()

      return (
        active &&
        departmentMatches &&
        formMatches &&
        (!normalizedQuery || searchable.includes(normalizedQuery))
      )
    })
  }, [docs, q, status, departamento, incluirFormularios])
  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const visibleRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  useEffect(() => {
    setPage(1)
  }, [q, status, departamento, incluirFormularios])

  useEffect(() => {
    setPage((current) => Math.min(current, pageCount))
  }, [pageCount])

  async function emitir(indice: boolean) {
    setError('')
    if (!rows.length) {
      setError('Nenhum documento no filtro atual; ajuste os filtros antes de imprimir.')
      return
    }
    try {
      const ordenados = [...rows].sort((a, b) => indice
        ? (a.area || a.setor || '').localeCompare(b.area || b.setor || '', 'pt-BR') || a.codigo.localeCompare(b.codigo, 'pt-BR')
        : a.codigo.localeCompare(b.codigo, 'pt-BR'))
      const blocos: Bloco[] = [
        {
          tipo: 'campos',
          titulo: 'Escopo do relatório',
          colunas: 2,
          itens: [
            { rotulo: 'Situação', valor: status === 'ATIVOS' ? 'Documentos ativos' : status === 'OBSOLETOS' ? 'Documentos obsoletos' : 'Todos os documentos' },
            { rotulo: 'Departamento / setor', valor: departamento },
            { rotulo: 'Formulários incluídos', valor: incluirFormularios ? 'Sim' : 'Não' },
            { rotulo: 'Documentos no relatório', valor: String(ordenados.length) },
          ],
        },
        {
          tipo: 'tabela',
          titulo: indice ? 'Índice por pasta' : 'Documentos controlados',
          colunas: [
            { titulo: 'Código', larguraMm: 24 },
            { titulo: 'Título', larguraMm: 58 },
            { titulo: 'Tipo', larguraMm: 18 },
            { titulo: 'Área / setor', larguraMm: 28 },
            { titulo: 'Rev.', larguraMm: 10, alinhar: 'centro' },
            { titulo: 'Situação', larguraMm: 18 },
            { titulo: 'Emissão', larguraMm: 15 },
            { titulo: 'Validade', larguraMm: 15 },
          ],
          linhas: ordenados.map((doc) => [
            doc.codigo,
            doc.titulo,
            doc.tipo,
            doc.area || doc.setor || '—',
            `Rev. ${doc.revisao}`,
            doc.status.toUpperCase(),
            doc.data_emissao || '—',
            doc.validade_ate || '—',
          ]),
          nota: 'Emitido a partir do cadastro do SGQ; a revisão vigente é sempre a registrada no banco de dados.',
        },
      ]
      await abrirRelatorio({
        modulo: 'Qualidade',
        tipo: indice ? 'Índice de Pasta' : 'Lista Mestre',
        titulo: 'Lista Mestre de Documentos do SGQ',
        codigo: indice ? 'LM-INDICE' : 'LM-LISTA',
        subtitulo: 'Controle de documentos · ISO 9001',
        blocos,
        observacoes: 'Documento gerado pelo SYSNQRA ERP INDUSTRIAL a partir dos registros do SGQ.',
      })
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível emitir o relatório.')
    }
  }

  return (
    <main data-quality-workspace className="min-h-screen bg-[#F4FBFD] text-[#123B50]">
      <header className="border-b border-[#D3E3EA] bg-white px-4 py-3 text-[#123B50]">
        <div className="mx-auto flex max-w-[1800px] items-center justify-between gap-3">
          <div>
            <p className="text-sm font-extrabold uppercase tracking-widest text-[#176487]">
              QUALIDADE &gt; SGQ &gt; LISTA MESTRE
            </p>
            <h1 className="text-[16px] font-bold">Lista Mestre de Documentos</h1>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => void emitir(false)}
              className="inline-flex h-[30px] items-center rounded-[2px] bg-[#2D8DB8] px-3 text-[11px] font-bold text-white"
            >
              <Printer className="mr-2 inline" size={18} />
              IMPRIMIR LISTA MESTRE
            </button>
            <button
              type="button"
              onClick={() => void emitir(true)}
              className="inline-flex h-[30px] items-center rounded-[2px] border border-[#D3E3EA] bg-[#F4FBFD] px-3 text-[11px] font-bold text-[#123B50] hover:border-[#2D8DB8] hover:bg-[#EAF6FA]"
            >
              <Printer className="mr-2 inline" size={18} />
              IMPRIMIR ÍNDICE DE PASTA
            </button>
          </div>
        </div>
      </header>

      <div data-quality-workspace className="mx-auto grid max-w-[1800px] grid-cols-1 gap-5 p-4 grid-cols-1">

        <section className="rounded-md border border-slate-200 bg-white p-5 shadow-sm">
          {error && (
            <div role="alert" className="mb-4 rounded-md border border-rose-300 bg-rose-50 p-4 font-semibold text-rose-900">
              {error}
            </div>
          )}

          <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 md:flex-row">
            <label className="flex-1 text-[10px] font-bold uppercase tracking-wide text-slate-700">
              PESQUISAR
              <input
                className="mt-[2px] h-[30px] w-full rounded-[2px] border border-slate-300 bg-white px-2 text-[11px] text-slate-900 outline-none focus:border-[#2D8DB8]"
                value={q}
                onChange={(event) => setQ(event.target.value)}
                placeholder="Código, título, setor ou departamento"
              />
            </label>

            <label className="w-full text-[10px] font-bold uppercase tracking-wide text-slate-700 md:w-64">
              DEPARTAMENTO
              <select
                value={departamento}
                onChange={(event) => setDepartamento(event.target.value)}
                className="mt-[2px] h-[30px] w-full rounded-[2px] border border-slate-300 bg-white px-2 text-[11px] text-slate-900 outline-none focus:border-[#2D8DB8]"
              >
                <option value="TODOS">Todos os departamentos</option>
                {departamentos.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>

            <label className="w-full text-sm font-extrabold text-slate-800 md:w-64">
              VISÃO
              <select
                className="mt-[2px] h-[30px] w-full rounded-[2px] border border-slate-300 bg-white px-2 text-[11px] text-slate-900 outline-none focus:border-[#2D8DB8]"
                value={status}
                onChange={(event) => setStatus(event.target.value)}
              >
                <option value="ATIVOS">ATIVOS</option>
                <option value="TODOS">TODOS</option>
                <option value="OBSOLETOS">OBSOLETOS</option>
              </select>
            </label>

            <label className="flex items-center gap-2 self-end rounded-[2px] border border-slate-300 bg-slate-50 px-3 py-2 text-[11px] font-semibold text-slate-800">
              <input
                type="checkbox"
                checked={incluirFormularios}
                onChange={(event) => setIncluirFormularios(event.target.checked)}
                className="h-4 w-4"
              />
              Incluir formulários/anexos
            </label>
          </div>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse text-base">
              <thead className="bg-[#EAF6FA] text-[#123B50]">
                <tr>
                  <th className="p-3 text-left">Código</th>
                  <th className="p-3 text-left">Título</th>
                  <th className="p-3 text-left">Área</th>
                  <th className="p-3 text-left">Tipo</th>
                  <th className="p-3 text-left">Revisão</th>
                  <th className="p-3 text-left">Status</th>
                  <th className="p-3 text-left">Validade</th>
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((doc) => (
                  <tr key={doc.id} className="border-b border-slate-200 hover:bg-slate-50">
                    <td className="p-3 font-extrabold">{doc.codigo}</td>
                    <td className="p-3">{doc.titulo}</td>
                    <td className="p-3">{doc.area || doc.setor || '—'}</td>
                    <td className="p-3">{doc.tipo}</td>
                    <td className="p-3">Rev. {doc.revisao}</td>
                    <td className="p-3 font-bold">{doc.status}</td>
                    <td className="p-3">{doc.validade_ate || '—'}</td>
                  </tr>
                ))}
                {!visibleRows.length && (
                  <tr>
                    <td colSpan={7} className="p-8 text-center font-semibold text-slate-600">
                      <FileText className="mx-auto mb-2" size={30} />
                      Nenhum documento encontrado.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <nav aria-label="Paginação da lista mestre" className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-3 py-2">
            <span className="text-xs text-slate-600">Página {page} de {pageCount} · {rows.length} documento(s)</span>
            <div className="flex gap-2">
              <button type="button" aria-label="Página anterior" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))} className="inline-flex min-h-9 items-center gap-1 border border-slate-300 bg-white px-3 text-xs font-bold disabled:opacity-50"><ArrowLeft size={14}/>Anterior</button>
              <button type="button" aria-label="Próxima página" disabled={page >= pageCount} onClick={() => setPage((current) => Math.min(pageCount, current + 1))} className="inline-flex min-h-9 items-center gap-1 border border-slate-300 bg-white px-3 text-xs font-bold disabled:opacity-50">Próxima<ArrowRight size={14}/></button>
            </div>
          </nav>
        </section>
      </div>
    </main>
  )
}
