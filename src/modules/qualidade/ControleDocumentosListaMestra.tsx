/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-11
 * @DATA_REVISAO: 2026-12-13
 * @REVISAO: REV-SGQ-LISTA-MESTRA-20261213-01 — referência Lovable integrada com tenant RPC, paginação completa, filtros e ações preservadas — layout da referência visual com árvore GED, filtros, ações e impressão
 * @STATUS_APROVACAO: SUBSTITUIÇÃO VISUAL AUTORIZADA; consultas e dados reais por empresa preservados
 */
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft, ChevronDown, ChevronRight, ClipboardList, Eye,
  FileCheck2, FilePlus2, FileText, Folder, FolderOpen, History, List,
  Paperclip, Pencil, Printer, RefreshCw, Search, ShieldCheck, X,
} from 'lucide-react'
import DocumentosQualidadeControle from '../../pages/DocumentosQualidadeControle'
import { supabase } from '../../lib/supabaseClient'
import { fetchAllPages } from '../../lib/supabasePagination'
import { abrirRelatorio } from '../../lib/report/abrirRelatorio'

type Aba = 'lista' | 'arvore' | 'anexos' | 'revisao' | 'indices'
type Doc = {
  id: string
  codigo: string
  titulo: string
  tipo: string | null
  area: string | null
  setor: string | null
  revisao: number | null
  status: string | null
  data_emissao: string | null
  validade_ate: string | null
}

const abas: Array<[Aba, string, typeof FileText]> = [
  ['lista', 'Lista Mestra Geral', List],
  ['arvore', 'Árvore de Pastas por Setor', Folder],
  ['anexos', 'Documentos Anexos', Paperclip],
  ['revisao', 'Controle de Revisão', History],
  ['indices', 'Índices e Impressão', Printer],
]

const btn = 'inline-flex h-[34px] items-center justify-center gap-1.5 rounded-[2px] border border-slate-300 bg-white px-2.5 text-[11px] font-bold text-[#123B50] hover:border-[#2D8DB8] hover:bg-sky-50 disabled:opacity-50'
const primary = 'inline-flex h-[34px] items-center justify-center gap-1.5 rounded-[2px] bg-[#2D8DB8] px-3 text-[11px] font-bold text-white hover:bg-[#0B6C86] disabled:opacity-50'
const input = 'h-[34px] w-full rounded-[2px] border border-slate-300 bg-white px-2 text-xs text-slate-800 outline-none focus:border-[#2D8DB8]'
const cell = 'border-b border-slate-200 px-2 py-1.5 text-xs'

const dataBr = (valor: string | null) => {
  if (!valor) return '—'
  const [ano, mes, dia] = valor.slice(0, 10).split('-')
  return ano && mes && dia ? `${dia}/${mes}/${ano}` : valor
}
const nomeStatus = (status: string | null) => String(status || 'rascunho').replaceAll('_', ' ').replace(/\b\w/g, letra => letra.toUpperCase())
const classeStatus = (status: string | null) => {
  const valor = String(status || '').toLowerCase()
  if (['vigente', 'aprovada', 'liberada'].includes(valor)) return 'border-emerald-200 bg-emerald-50 text-emerald-700'
  if (['em_revisao', 'em_analise', 'solicitada_alteracao'].includes(valor)) return 'border-amber-200 bg-amber-50 text-amber-700'
  if (['obsoleta', 'bloqueada', 'rejeitada'].includes(valor)) return 'border-rose-200 bg-rose-50 text-rose-700'
  return 'border-slate-200 bg-slate-50 text-slate-600'
}

export default function ControleDocumentosListaMestra() {
  const navigate = useNavigate()
  const [aba, setAba] = useState<Aba>('lista')
  const [docs, setDocs] = useState<Doc[]>([])
  const [anexosPorDoc, setAnexosPorDoc] = useState<Record<string, number>>({})
  const [setor, setSetor] = useState('')
  const [busca, setBusca] = useState('')
  const [status, setStatus] = useState('')
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(false)
  const [pagina, setPagina] = useState(1)
  const [empresaNome, setEmpresaNome] = useState('Empresa ativa')
  const [pastasAbertas, setPastasAbertas] = useState<Record<string, boolean>>({})
  const [documentoVisualizado, setDocumentoVisualizado] = useState<Doc | null>(null)

  const carregar = async () => {
    setCarregando(true)
    setErro('')
    try {
      const tenant = await supabase.rpc('erp_current_empresa_id')
      if (tenant.error) throw tenant.error
      if (typeof tenant.data !== 'string' || !tenant.data) throw new Error('Empresa ativa não identificada.')
      const empresaId = tenant.data
      const [documentos, anexos] = await Promise.all([
        fetchAllPages<Doc>((from, to) => supabase.from('erp_documentos_qualidade')
          .select('id,codigo,titulo,tipo,area,setor,revisao,status,data_emissao,validade_ate', { count: 'exact' })
          .eq('empresa_id', empresaId).order('codigo').range(from, to)),
        fetchAllPages<{ documento_id: string; status: string | null }>((from, to) => supabase.from('erp_documentos_qualidade_anexos')
          .select('documento_id,status', { count: 'exact' })
          .eq('empresa_id', empresaId).range(from, to)),
      ])
      setDocs(documentos)
      const counts: Record<string, number> = {}
      for (const item of anexos) {
        if (String(item.status ?? '').toLowerCase() === 'vigente') counts[item.documento_id] = (counts[item.documento_id] ?? 0) + 1
      }
      setAnexosPorDoc(counts)
      const empresa = await supabase.from('erp_empresas').select('nome_fantasia,razao_social').eq('id', empresaId).maybeSingle()
      if (!empresa.error && empresa.data) setEmpresaNome(empresa.data.nome_fantasia || empresa.data.razao_social || 'Empresa ativa')
      if (documentos[0]) {
        const primeiroSetor = documentos[0].setor || documentos[0].area || 'Sem setor cadastrado'
        setPastasAbertas(atual => ({ ...atual, [primeiroSetor]: true }))
      }
    } catch (cause) {
      setErro(cause instanceof Error ? cause.message : 'Falha ao carregar a Lista Mestra.')
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => { void carregar() }, [])

  const grupos = useMemo(() => {
    const map = new Map<string, Doc[]>()
    for (const doc of docs) {
      const key = doc.setor || doc.area || 'Sem setor cadastrado'
      map.set(key, [...(map.get(key) ?? []), doc])
    }
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0], 'pt-BR'))
  }, [docs])

  const setores = useMemo(() => grupos.map(([nome]) => nome), [grupos])
  const lista = useMemo(() => docs.filter(doc => {
    const nomeSetor = doc.setor || doc.area || 'Sem setor cadastrado'
    const termo = busca.trim().toLocaleLowerCase('pt-BR')
    return (!setor || nomeSetor === setor)
      && (!status || String(doc.status || '').toLowerCase() === status)
      && (!termo || [doc.codigo, doc.titulo, doc.tipo, doc.area, doc.setor]
        .some(value => String(value ?? '').toLocaleLowerCase('pt-BR').includes(termo)))
  }), [docs, busca, setor, status])
  const pageSize = 25
  const pageCount = Math.max(1, Math.ceil(lista.length / pageSize))
  const paginaVisivel = Math.min(pagina, pageCount)
  const documentosVisiveis = lista.slice((paginaVisivel - 1) * pageSize, paginaVisivel * pageSize)
  const irAbaInterna = aba === 'anexos' ? 'anexos' : aba === 'revisao' ? 'revisoes' : aba === 'indices' ? 'impressao' : 'cadastro'

  const selecionarSetor = (nome: string) => {
    setSetor(atual => atual === nome ? '' : nome)
    setPagina(1)
    setPastasAbertas(atual => ({ ...atual, [nome]: !atual[nome] }))
    setAba('arvore')
  }

  const imprimirDocumento = async (doc: Doc) => {
    try {
      await abrirRelatorio({
        modulo: 'Qualidade',
        tipo: 'Documento Controlado ISO 9001',
        titulo: doc.titulo,
        codigo: doc.codigo,
        subtitulo: `${doc.setor || doc.area || 'Qualidade'} · Revisão ${String(doc.revisao ?? 0).padStart(2, '0')}`,
        blocos: [{ tipo: 'campos', titulo: 'Registro da Lista Mestra', colunas: 2, itens: [
          { rotulo: 'Código', valor: doc.codigo },
          { rotulo: 'Título', valor: doc.titulo },
          { rotulo: 'Setor / módulo', valor: doc.setor || doc.area || '—' },
          { rotulo: 'Tipo', valor: doc.tipo || '—' },
          { rotulo: 'Revisão', valor: String(doc.revisao ?? 0).padStart(2, '0') },
          { rotulo: 'Data da revisão', valor: dataBr(doc.data_emissao) },
          { rotulo: 'Validade', valor: dataBr(doc.validade_ate) },
          { rotulo: 'Status', valor: nomeStatus(doc.status) },
          { rotulo: 'Anexos vigentes', valor: String(anexosPorDoc[doc.id] ?? 0) },
        ] }],
        observacoes: 'Documento controlado. A revisão vigente e seus anexos são os registrados no SYSNQRA ERP Industrial.',
      })
    } catch (cause) {
      setErro(cause instanceof Error ? cause.message : 'Não foi possível imprimir o documento.')
    }
  }

  const imprimirListaMestra = async () => {
    try {
      await abrirRelatorio({
        modulo: 'Qualidade',
        tipo: 'Lista Mestra ISO 9001',
        titulo: 'Lista Mestra de Documentos Controlados',
        codigo: 'SGQ-LISTA-MESTRA',
        subtitulo: `${lista.length} documento(s) · ${setor || 'Todos os setores'} · ${status ? nomeStatus(status) : 'Todos os status'}`,
        blocos: [{ tipo: 'tabela', titulo: 'Documentos controlados', colunas: [
          { titulo: 'Código', larguraMm: 25 }, { titulo: 'Título', larguraMm: 54 },
          { titulo: 'Setor / Módulo', larguraMm: 35 }, { titulo: 'Rev.', larguraMm: 12, alinhar: 'centro' },
          { titulo: 'Data Rev.', larguraMm: 23, alinhar: 'centro' }, { titulo: 'Validade', larguraMm: 23, alinhar: 'centro' },
          { titulo: 'Status', larguraMm: 22 },
        ], linhas: lista.map(doc => [
          doc.codigo, doc.titulo, doc.setor || doc.area || '—', String(doc.revisao ?? 0).padStart(2, '0'),
          dataBr(doc.data_emissao), dataBr(doc.validade_ate), nomeStatus(doc.status),
        ]) }],
        observacoes: 'Relação emitida pela Lista Mestra do SGQ. A revisão vigente é a registrada no SYSNQRA ERP Industrial.',
      })
    } catch (cause) {
      setErro(cause instanceof Error ? cause.message : 'Não foi possível exportar a Lista Mestra.')
    }
  }

  const imprimirIndicePastas = async () => {
    try {
      await abrirRelatorio({
        modulo: 'Qualidade',
        tipo: 'Índice de Pastas GED',
        titulo: 'Pastas e Estrutura por Setor / Módulo',
        codigo: 'SGQ-INDICE-PASTAS',
        subtitulo: `${grupos.length} pastas · ${docs.length} documentos controlados`,
        blocos: [{ tipo: 'tabela', titulo: 'Estrutura de Pastas (GED)', colunas: [
          { titulo: 'Pasta / Setor', larguraMm: 65 }, { titulo: 'Tipos documentais', larguraMm: 95 },
          { titulo: 'Documentos', larguraMm: 25, alinhar: 'centro' },
        ], linhas: grupos.map(([nome, itens], index) => [
          `${String(index + 1).padStart(2, '0')} - ${nome.toUpperCase()}`,
          [...new Set(itens.map(item => item.tipo || 'Documentos'))].sort().join(', '), String(itens.length),
        ]) }],
        observacoes: 'Índice gerado a partir dos documentos e setores cadastrados na empresa ativa.',
      })
    } catch (cause) {
      setErro(cause instanceof Error ? cause.message : 'Não foi possível imprimir o índice de pastas.')
    }
  }

  return (
    <main className="sgq-quality-screen min-h-full bg-[#F4FBFD] px-3 pb-20 pt-2 text-slate-900">
      <div className="mx-auto max-w-[1500px] space-y-2">
        <div className="no-print flex items-center gap-2 px-1 text-[10px] text-slate-500">
          <span>Qualidade</span><ChevronRight size={11}/><span>Controle de Documentos</span>
        </div>

        <header className="no-print flex flex-wrap items-center justify-between gap-2 px-1 py-1">
          <div className="flex items-center gap-3">
            <ClipboardList className="rounded-[3px] border border-slate-300 bg-white p-1.5 text-[#123B50]" size={40}/>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-[#102E3E]">Controle de Documentos e Lista Mestra SGQ</h1>
              <p className="text-xs text-slate-600">Qualidade · GED, Pastas, Revisões e Lista Mestra ISO 9001</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-[28px] items-center gap-1.5 rounded-full bg-sky-50 px-3 text-[10px] font-bold text-[#123B50]"><ShieldCheck size={14}/>Controle documental ISO 9001</span><span className="inline-flex h-[28px] items-center rounded-full border border-slate-300 bg-white px-3 text-[10px] font-semibold text-slate-600">{empresaNome}</span>
            <span className="inline-flex h-[28px] items-center rounded-full border border-slate-300 bg-white px-3 text-[10px] font-semibold text-slate-600">Total: {docs.length} Documentos Controlados</span>
            <button type="button" title="Atualizar documentos" aria-label="Atualizar documentos" onClick={() => void carregar()} className={btn + ' w-[30px] px-0'}><RefreshCw size={14} className={carregando ? 'animate-spin' : ''}/></button>
          </div>
        </header>

        <nav className="no-print flex flex-wrap rounded-[2px] border border-slate-300 bg-slate-100 p-0.5" role="tablist" aria-label="Abas da Lista Mestra SGQ">
          {abas.map(([value, title, Icon]) => <button key={value} type="button" role="tab" aria-selected={aba === value} onClick={() => setAba(value)} className={'inline-flex min-h-[34px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-[2px] px-3 text-xs font-bold transition-colors ' + (aba === value ? 'bg-[#2D8DB8] text-white' : 'bg-white text-[#123B50] hover:bg-sky-50')}><Icon size={14}/>{title}</button>)}
        </nav>

        {erro && <div role="alert" className="no-print flex items-center justify-between rounded-[2px] border border-rose-200 bg-rose-50 p-2 text-xs font-semibold text-rose-800"><span>{erro}</span><button type="button" aria-label="Fechar aviso" onClick={() => setErro('')}><X size={14}/></button></div>}

        {(aba === 'lista' || aba === 'arvore') ? <>
          <section className="no-print grid gap-2 rounded-[2px] border border-slate-300 bg-white p-2 lg:grid-cols-[190px_minmax(240px,1fr)_160px_auto] lg:items-end">
            <label className="grid gap-1 text-[10px] font-bold text-slate-700">Filtrar por Setor / Módulo
              <select className={input} value={setor} onChange={event => { setSetor(event.target.value); setPagina(1) }}>
                <option value="">Todos os Setores</option>
                {setores.map(nome => <option key={nome} value={nome}>{nome}</option>)}
              </select>
            </label>
            <label className="grid gap-1 text-[10px] font-bold text-slate-700">Buscar documento por código ou título...
              <span className="relative"><Search className="absolute left-2 top-2 text-slate-500" size={13}/><input className={input + ' pl-7'} value={busca} onChange={event => { setBusca(event.target.value); setPagina(1) }} placeholder="Buscar documento por código ou título..."/></span>
            </label>
            <label className="grid gap-1 text-[10px] font-bold text-slate-700">Status
              <select className={input} value={status} onChange={event => { setStatus(event.target.value); setPagina(1) }}>
                <option value="">Todos os status</option>
                <option value="vigente">Vigente</option>
                <option value="em_revisao">Em Revisão</option>
                <option value="em_analise">Em Análise</option>
                <option value="rascunho">Rascunho</option>
                <option value="obsoleta">Obsoleta</option>
              </select>
            </label>
            <div className="flex flex-wrap gap-1.5">
              <Link to="/pageprincipal/qualidade/editor-it" className={primary}><FilePlus2 size={14}/>Novo Documento</Link>
              <button type="button" className={btn} onClick={() => void imprimirIndicePastas()}><Printer size={14}/>Imprimir Índice de Pastas</button>
              <button type="button" className={btn} onClick={() => void imprimirListaMestra()}><Printer size={14}/>Imprimir Lista Mestra</button>
            </div>
          </section>

          <div className="grid items-start gap-2 xl:grid-cols-[280px_minmax(0,1fr)]">
            <aside className="no-print overflow-hidden rounded-[2px] border border-slate-300 bg-white">
              <h2 className="border-b border-slate-300 bg-slate-50 px-3 py-2 text-sm font-bold">Pastas e Estrutura por Setor / Módulo</h2>
              <button type="button" onClick={() => { setSetor(''); setAba('arvore') }} className="flex h-[34px] w-full items-center justify-between bg-[#123B50] px-3 text-left text-[11px] font-bold text-white">
                <span className="flex items-center gap-2"><FolderOpen size={14}/>Estrutura de Pastas (GED)</span><span>{grupos.length} Pastas</span>
              </button>
              <div className="divide-y divide-slate-100">
                {grupos.map(([nome, itens], index) => {
                  const aberta = pastasAbertas[nome] ?? index === 0
                  const tipos = [...new Set(itens.map(item => item.tipo || 'Documentos'))].sort()
                  return <div key={nome}>
                    <button type="button" onClick={() => selecionarSetor(nome)} className={'flex min-h-[34px] w-full items-center justify-between px-2 py-1 text-left text-[11px] ' + (setor === nome ? 'bg-sky-50 font-bold text-[#2D8DB8]' : 'hover:bg-slate-50')}>
                      <span className="flex min-w-0 items-center gap-1.5">{aberta ? <ChevronDown size={13}/> : <ChevronRight size={13}/>}<Folder size={14} className="shrink-0 text-[#123B50]"/><span className="truncate">{String(index + 1).padStart(2, '0')} - {nome.toUpperCase()}</span></span><span className="ml-1">{itens.length}</span>
                    </button>
                    {aberta && <div className="border-t border-slate-100 bg-slate-50/60 py-1">
                      {tipos.map(tipo => <button type="button" key={tipo} onClick={() => { setSetor(nome); setBusca(tipo); setPagina(1); setAba('lista') }} className="flex w-full items-center justify-between py-1 pl-10 pr-3 text-left text-[10px] text-slate-600 hover:text-[#2D8DB8]"><span>▪ {tipo}</span><span>{itens.filter(item => (item.tipo || 'Documentos') === tipo).length}</span></button>)}
                    </div>}
                  </div>
                })}
                {!grupos.length && <p className="p-4 text-center text-xs text-slate-500">{carregando ? 'Carregando pastas…' : 'Nenhuma pasta encontrada.'}</p>}
              </div>
            </aside>

            <section className="overflow-hidden rounded-[2px] border border-slate-300 bg-white">
              <div className="flex items-center justify-between border-b border-slate-300 bg-slate-50 px-3 py-2">
                <h2 className="text-sm font-bold">Lista Mestra de Documentos Controlados</h2>
                <span className="text-[10px] text-slate-500">{lista.length} registro(s)</span>
              </div>
              <div className="overflow-x-auto">
                <table className="sgq-master-table w-full min-w-[940px] border-collapse">
                  <thead className="bg-[#123B50] text-left text-white"><tr className="h-[32px]">{['Código','Título do Documento','Setor / Módulo','Rev.','Data Rev.','Validade','Anexos','Status','Ações'].map(titulo => <th key={titulo} className="px-2 text-[10px] font-bold">{titulo}</th>)}</tr></thead>
                  <tbody>{documentosVisiveis.map(doc => <tr key={doc.id} className="min-h-[42px] hover:bg-sky-50">
                    <td className={cell + ' whitespace-nowrap font-bold text-[#123B50]'}>{doc.codigo}</td>
                    <td className={cell + ' min-w-[180px] max-w-[250px] font-medium'}>{doc.titulo}</td>
                    <td className={cell}>{doc.setor || doc.area || '—'}</td>
                    <td className={cell + ' text-center'}>{String(doc.revisao ?? 0).padStart(2, '0')}</td>
                    <td className={cell + ' whitespace-nowrap'}>{dataBr(doc.data_emissao)}</td>
                    <td className={cell + ' whitespace-nowrap'}>{dataBr(doc.validade_ate)}</td>
                    <td className={cell + ' whitespace-nowrap text-center'}><span className="inline-flex items-center gap-1"><Paperclip size={12}/>{anexosPorDoc[doc.id] ?? 0}</span></td>
                    <td className={cell}><span className={'inline-flex whitespace-nowrap rounded-full border px-2 py-0.5 text-[9px] font-bold ' + classeStatus(doc.status)}>{nomeStatus(doc.status)}</span></td>
                    <td className={cell + ' no-print whitespace-nowrap'}><div className="flex gap-1">
                      <button type="button" title="Visualizar documento" aria-label={`Visualizar ${doc.codigo}`} onClick={() => setDocumentoVisualizado(doc)} className="grid h-[34px] w-[34px] place-items-center rounded-[2px] text-[#123B50] hover:bg-sky-100"><Eye size={14}/></button>
                      <button type="button" title="Imprimir documento" aria-label={`Imprimir ${doc.codigo}`} onClick={() => void imprimirDocumento(doc)} className="grid h-[34px] w-[34px] place-items-center rounded-[2px] text-[#123B50] hover:bg-sky-100"><Printer size={14}/></button>
                      <Link title="Editar documento" aria-label={`Editar ${doc.codigo}`} to={`/pageprincipal/qualidade/editor-it?codigo=${encodeURIComponent(doc.codigo)}`} className="grid h-[34px] w-[34px] place-items-center rounded-[2px] text-[#123B50] hover:bg-sky-100"><Pencil size={14}/></Link>
                    </div></td>
                  </tr>)}{!documentosVisiveis.length && <tr><td colSpan={9} className="p-8 text-center text-xs text-slate-500">{carregando ? 'Carregando documentos…' : 'Nenhum documento corresponde ao filtro.'}</td></tr>}</tbody>
                </table>
              </div>
              <footer className="no-print flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-3 py-2 text-[10px] text-slate-600">
                <span>{lista.length ? 'Exibindo ' + ((paginaVisivel - 1) * pageSize + 1) + '–' + Math.min(paginaVisivel * pageSize, lista.length) + ' de ' + lista.length + ' documentos' : '0 documentos'}</span>
                <div className="flex items-center gap-2">
                  <button type="button" disabled={paginaVisivel <= 1 || carregando} onClick={() => setPagina(Math.max(1, paginaVisivel - 1))} className={btn + ' disabled:opacity-40'}>Anterior</button>
                  <span>Página {paginaVisivel} de {pageCount}</span>
                  <button type="button" disabled={paginaVisivel >= pageCount || carregando} onClick={() => setPagina(Math.min(pageCount, paginaVisivel + 1))} className={btn + ' disabled:opacity-40'}>Próxima</button>
                </div>
              </footer>
            </section>
          </div>
        </> : <section className="min-w-0"><DocumentosQualidadeControle initialTab={irAbaInterna}/></section>}
      </div>

      <footer className="no-print fixed inset-x-0 bottom-0 z-20 border-t border-slate-300 bg-white/95 px-4 py-2 shadow-[0_-2px_8px_rgba(15,23,42,0.05)] backdrop-blur">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-2">
          <button type="button" onClick={() => navigate(-1)} className={btn + ' rounded-full bg-slate-100 px-4'}><ArrowLeft size={14}/>Voltar</button>
          <div className="flex flex-wrap gap-1.5">
            <button type="button" className={btn} onClick={() => void imprimirListaMestra()}><FileText size={14}/>Exportar Lista Mestra (PDF/A4)</button>
            <button type="button" className={btn} onClick={() => void imprimirIndicePastas()}><Printer size={14}/>Imprimir Índice da Pasta</button>
            <button type="button" className={primary} onClick={() => { setAba('lista'); setSetor(''); setBusca(''); setStatus(''); setPagina(1) }}><List size={14}/>Limpar filtros</button>
          </div>
        </div>
      </footer>

      {documentoVisualizado && <div className="no-print fixed inset-0 z-50 grid place-items-center bg-slate-900/40 p-4" role="dialog" aria-modal="true" aria-labelledby="titulo-documento-visualizado" onClick={() => setDocumentoVisualizado(null)}>
        <section className="w-full max-w-lg rounded-[3px] border border-slate-300 bg-white shadow-xl" onClick={event => event.stopPropagation()}>
          <header className="flex items-center justify-between border-b border-slate-200 bg-[#123B50] px-4 py-3 text-white"><div className="flex items-center gap-2"><FileCheck2 size={18}/><h2 id="titulo-documento-visualizado" className="text-sm font-bold">Documento controlado</h2></div><button type="button" aria-label="Fechar visualização" onClick={() => setDocumentoVisualizado(null)}><X size={17}/></button></header>
          <div className="space-y-3 p-4"><div><p className="text-xs font-bold text-[#2D8DB8]">{documentoVisualizado.codigo}</p><h3 className="text-lg font-bold">{documentoVisualizado.titulo}</h3></div><dl className="grid grid-cols-2 gap-3 text-xs">{[['Setor',documentoVisualizado.setor || documentoVisualizado.area || '—'],['Tipo',documentoVisualizado.tipo || '—'],['Revisão',String(documentoVisualizado.revisao ?? 0).padStart(2,'0')],['Status',nomeStatus(documentoVisualizado.status)],['Data da revisão',dataBr(documentoVisualizado.data_emissao)],['Validade',dataBr(documentoVisualizado.validade_ate)],['Anexos',String(anexosPorDoc[documentoVisualizado.id] ?? 0)]].map(([rotulo,valor]) => <div key={rotulo}><dt className="font-bold text-slate-500">{rotulo}</dt><dd className="mt-0.5 text-slate-800">{valor}</dd></div>)}</dl></div>
          <footer className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 p-3"><button type="button" className={btn} onClick={() => void imprimirDocumento(documentoVisualizado)}><Printer size={14}/>Imprimir</button><Link className={primary} to={`/pageprincipal/qualidade/editor-it?codigo=${encodeURIComponent(documentoVisualizado.codigo)}`}><Pencil size={14}/>Editar documento</Link></footer>
        </section>
      </div>}

      <style>{`.sgq-quality-screen button{min-height:34px}.sgq-quality-screen input,.sgq-quality-screen select{min-height:34px;font-size:12px}.sgq-master-table thead th{background:#123B50!important;color:#fff!important;font-size:10px!important}.sgq-master-table td{font-size:12px!important}@media print{.sgq-quality-screen{padding:0!important;background:#fff!important}.sgq-quality-screen aside{display:block!important}.sgq-master-table{min-width:0!important}.sgq-master-table thead th{background:#123B50!important;color:#fff!important;-webkit-print-color-adjust:exact;print-color-adjust:exact}.sgq-master-table td{font-size:9px!important}.sgq-master-table th{font-size:8px!important}}`}</style>
    </main>
  )
}