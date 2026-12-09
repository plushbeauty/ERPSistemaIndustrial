/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-09
 * @REVISAO: REV-SGQ-LISTA-MESTRA-20261209-02 — lista mestra com árvore setorial real, abas GED e impressão
 * @STATUS_APROVACAO: NOVA ROTA AUTORIZADA PELO PROPRIETÁRIO; documentos e contagens consultados por empresa
 */
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { FileCheck2, FileText, Folder, History, Printer, RefreshCw, Search, ShieldCheck } from 'lucide-react'
import DocumentosQualidadeControle from '../DocumentosQualidadeControle'
import { supabase } from '../../lib/supabaseClient'

type Aba = 'lista' | 'arvore' | 'anexos' | 'revisao' | 'indices'
type Doc = { id: string; codigo: string; titulo: string; tipo: string | null; area: string | null; setor: string | null; revisao: number | null; status: string | null; data_emissao: string | null; validade_ate: string | null }
const abas: Array<[Aba, string, typeof FileText]> = [
  ['lista', 'Lista Mestra Geral', FileText],
  ['arvore', 'Árvore de Pastas por Setor', Folder],
  ['anexos', 'Documentos Anexos', FileCheck2],
  ['revisao', 'Controle de Revisão', History],
  ['indices', 'Índices e Impressão', Printer],
]
const btn = 'inline-flex h-[30px] items-center justify-center gap-1.5 rounded-[2px] border border-slate-300 bg-white px-2.5 text-[11px] font-bold text-[#123B50]'
const tabBtn = 'inline-flex min-h-[34px] items-center gap-1.5 rounded-[2px] px-3 text-xs font-bold'
const cell = 'border-b border-r border-slate-200 px-2 py-1.5 text-xs'

export default function ControleDocumentosListaMestra() {
  const [aba, setAba] = useState<Aba>('lista')
  const [empresa, setEmpresa] = useState('')
  const [docs, setDocs] = useState<Doc[]>([])
  const [anexosPorDoc, setAnexosPorDoc] = useState<Record<string, number>>({})
  const [setor, setSetor] = useState('')
  const [busca, setBusca] = useState('')
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(false)

  const carregar = async () => {
    setCarregando(true)
    setErro('')
    try {
      const session = await supabase.auth.getSession()
      if (!session.data.session) throw new Error('Sessão não autenticada.')
      const usuario = await supabase.from('erp_usuarios').select('empresa_id')
        .eq('auth_user_id', session.data.session.user.id).eq('ativo', true).is('deleted_at', null).maybeSingle()
      if (usuario.error || !usuario.data?.empresa_id) throw usuario.error ?? new Error('Empresa ativa não identificada.')
      setEmpresa(usuario.data.empresa_id)
      const [result, anexosResult] = await Promise.all([
        supabase.from('erp_documentos_qualidade').select('id,codigo,titulo,tipo,area,setor,revisao,status,data_emissao,validade_ate').eq('empresa_id', usuario.data.empresa_id).order('codigo').limit(2000),
        supabase.from('erp_documentos_qualidade_anexos').select('documento_id,status').eq('empresa_id', usuario.data.empresa_id),
      ])
      if (result.error) throw result.error
      if (anexosResult.error) throw anexosResult.error
      setDocs((result.data ?? []) as Doc[])
      const counts: Record<string, number> = {}
      for (const item of anexosResult.data ?? []) if (item.status === 'vigente') counts[item.documento_id] = (counts[item.documento_id] ?? 0) + 1
      setAnexosPorDoc(counts)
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
  const lista = useMemo(() => docs.filter(doc => {
    const nomeSetor = doc.setor || doc.area || 'Sem setor cadastrado'
    const termo = busca.toLocaleLowerCase('pt-BR')
    return (!setor || nomeSetor === setor) &&
      (!termo || [doc.codigo, doc.titulo, doc.tipo, doc.area, doc.setor].some(value => String(value ?? '').toLocaleLowerCase('pt-BR').includes(termo)))
  }), [docs, busca, setor])
  const irAbaInterna = aba === 'anexos' ? 'anexos' : aba === 'revisao' ? 'revisoes' : aba === 'indices' ? 'impressao' : 'cadastro'

  return (
    <main className="min-h-full space-y-2 bg-[#F4F8FA] p-3 text-slate-900">
      <header className="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-slate-200 bg-white p-2">
        <div className="flex items-center gap-2"><FileText className="text-[#1386A8]" size={26}/><div><p className="text-[9px] font-bold uppercase tracking-wide text-slate-500">Qualidade · GED · ISO 9001</p><h1 className="text-lg font-extrabold">Controle de Documentos e Lista Mestra SGQ</h1><p className="text-xs text-slate-600">Pastas, revisões e documentos controlados por setor.</p></div></div>
        <div className="flex flex-wrap items-center gap-2"><span className="inline-flex h-[30px] items-center gap-1 rounded-[2px] bg-emerald-50 px-2 text-[10px] font-bold text-emerald-800"><ShieldCheck size={13}/> ISO 9001 · {docs.length} documento(s)</span><Link to="/pageprincipal/qualidade/lista-mestre-a4" className={btn}>Lista Mestra A4 homologada</Link><button type="button" onClick={() => void carregar()} className={btn}><RefreshCw size={13}/>Atualizar</button></div>
      </header>

      <nav className="flex flex-wrap gap-1 rounded-[2px] border border-slate-200 bg-slate-100 p-1" role="tablist" aria-label="Abas da Lista Mestra SGQ">
        {abas.map(([value, title, Icon]) => <button key={value} type="button" role="tab" aria-selected={aba === value} onClick={() => setAba(value)} className={tabBtn + ' ' + (aba === value ? 'bg-[#087F9D] text-white' : 'bg-white text-[#123B50]')}><Icon size={14}/>{title}</button>)}
      </nav>

      {erro && <div role="alert" className="rounded-[2px] border border-rose-200 bg-rose-50 p-2 text-xs font-semibold text-rose-800">{erro}</div>}

      {aba === 'arvore' ? <div className="grid gap-2 xl:grid-cols-[280px_minmax(0,1fr)]">
        <aside className="rounded-[2px] border border-slate-200 bg-white">
          <h2 className="border-b border-slate-200 bg-slate-100 px-3 py-2 text-sm font-bold">Pastas e Estrutura por Setor / Módulo</h2>
          <button type="button" onClick={() => setSetor('')} className={'flex h-[30px] w-full items-center justify-between px-3 text-left text-xs font-bold ' + (!setor ? 'bg-sky-50 text-[#123B50]' : '')}><span className="flex items-center gap-2"><Folder size={14}/> Estrutura de Pastas (GED)</span><span>{docs.length}</span></button>
          <div className="divide-y divide-slate-100">{grupos.map(([name, items]) => <button key={name} type="button" onClick={() => setSetor(setor === name ? '' : name)} className={'flex h-[30px] w-full items-center justify-between px-3 pl-7 text-left text-xs ' + (setor === name ? 'bg-sky-50 font-bold text-[#123B50]' : 'hover:bg-slate-50')}><span className="flex items-center gap-2"><Folder size={13}/>{name}</span><span>{items.length}</span></button>)}</div>
        </aside>
        <section className="overflow-hidden rounded-[2px] border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-slate-100 p-2"><h2 className="text-sm font-bold">Lista Mestra de Documentos Controlados</h2><label className="relative"><Search className="absolute left-2 top-2 text-slate-500" size={13}/><input className="h-[30px] w-64 rounded-[2px] border border-slate-300 pl-7 pr-2 text-xs" value={busca} onChange={e => setBusca(e.target.value)} placeholder="Código ou título"/></label></div>
          <div className="overflow-x-auto"><table className="w-full min-w-[850px] border-collapse"><thead className="bg-[#123B50] text-left text-white"><tr className="h-[30px]">{['Código','Título do Documento','Setor / Módulo','Rev.','Data Rev.','Validade','Anexos','Status'].map(x => <th key={x} className="px-2 text-xs">{x}</th>)}</tr></thead><tbody>{lista.map(doc => <tr key={doc.id} className="h-[30px] hover:bg-sky-50"><td className={cell + ' font-bold'}>{doc.codigo}</td><td className={cell}>{doc.titulo}</td><td className={cell}>{doc.setor || doc.area || '—'}</td><td className={cell}>{doc.revisao ?? '—'}</td><td className={cell}>{doc.data_emissao?.slice(0,10) || '—'}</td><td className={cell}>{doc.validade_ate?.slice(0,10) || '—'}</td><td className={cell}>{anexosPorDoc[doc.id] ?? 0}</td><td className={cell}>{doc.status || '—'}</td></tr>)}{!lista.length && <tr><td colSpan={8} className="p-4 text-center text-xs text-slate-500">{carregando ? 'Carregando documentos…' : 'Nenhum documento corresponde ao filtro.'}</td></tr>}</tbody></table></div>
          <div className="flex items-center justify-between border-t bg-slate-50 px-3 py-2 text-xs text-slate-600"><span>{lista.length} documento(s) · empresa ativa</span><button type="button" className={btn} onClick={() => window.print()}><Printer size={13}/>Imprimir índice de pastas</button></div>
        </section>
      </div> : <section className="min-w-0">
        <DocumentosQualidadeControle initialTab={irAbaInterna} />
      </section>}
      <footer className="no-print flex items-center justify-between rounded-[2px] border border-slate-200 bg-white p-2 text-[10px] text-slate-500"><span>SYSNQRA ERP INDUSTRIAL · Plastibor · empresa {empresa || 'não identificada'}</span><span>ISO 9001 · Lista Mestra e revisões controladas</span></footer>
      <style>{'@media print{body{background:#fff!important}nav,aside,button,.no-print{display:none!important}main{background:#fff!important;padding:0!important}.print-table{background:#123B50!important;color:#fff!important;-webkit-print-color-adjust:exact;print-color-adjust:exact}}'}</style>
    </main>
  )
}