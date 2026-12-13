/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-09
 * @REVISAO: REV-SGQ-EDITOR-IT-20261209-03 — editor ISO com seções estruturadas, revisão vigente e fluxograma em anexo controlado
 * @STATUS_APROVACAO: ALTERAÇÃO AUTORIZADA PELO PROPRIETÁRIO; usa RPC, colunas e Storage já existentes nas migrations SGQ
 */
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import { FileEdit, FileText, FolderSync, History, ImageUp, Paperclip, Printer, Save, ShieldCheck, Upload } from 'lucide-react'
import { supabase } from '../../lib/supabaseClient'
import { writeCompanyDocument, windowsSafeName } from '../../lib/companyDocumentFolder'
import { abrirRelatorio } from '../../lib/report/abrirRelatorio'
import type { Bloco } from '../../lib/report/documento'

const escaparHtml = (valor: string) => valor.replace(/[&<>]/g, (caractere) => caractere === '&' ? '&amp;' : caractere === '<' ? '&lt;' : '&gt;')

type CabecalhoDocumento = {
  codigo: string
  titulo: string
  departamento: string
  revisao: number
  data: string
  texto: string
  logoDataUrl: string
}

/** Gera uma cópia HTML compatível com Word (.doc), sem substituir o relatório A4 controlado. */
function documentoWord({ codigo, titulo, departamento, revisao, data, texto, logoDataUrl }: CabecalhoDocumento): string {
  const linhas = escaparHtml(texto).replace(/\r\n/g, '\n').split('\n').map(linha => `<p style="margin:0 0 6pt">${linha || '&nbsp;'}</p>`).join('')
  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">`
    + `<head><meta charset="utf-8" /><title>${escaparHtml(codigo)} ${escaparHtml(titulo)}</title>`
    + `<style>@page{size:A4 portrait;margin:12mm 14mm 12mm 14mm}body{font-family:Calibri,Arial,sans-serif;font-size:11pt;color:#111}table{border-collapse:collapse;width:100%;table-layout:fixed;word-wrap:break-word;overflow-wrap:anywhere}`
    + `td,th{border:1.5pt solid #111;padding:5pt;font-size:9pt;text-transform:uppercase}th{background:#eee;text-align:left}`
    + `.rotulo{font-size:7.5pt;letter-spacing:.5pt;color:#444}.rev{font-size:9pt;font-weight:bold}.logo{width:26%;text-align:center}`
    + `p{margin:0 0 6pt;line-height:1.35}.aviso{border:1.5pt dashed #666;background:#f2f2f2;padding:6pt;text-align:center;font-size:8pt;font-weight:bold}</style></head>`
    + `<body><table><tr>`
    + `<td class="logo">${logoDataUrl ? `<img src="${logoDataUrl}" alt="Logotipo" style="max-height:44pt;max-width:95%" />` : 'LOGOTIPO'}</td>`
    + `<td colspan="2"><span class="rotulo">TÍTULO</span><br /><strong style="font-size:12pt">${escaparHtml(titulo) || 'SEM TÍTULO'}</strong></td>`
    + `<td style="width:22%"><span class="rotulo">CÓDIGO</span><br /><strong>${escaparHtml(codigo) || '—'}</strong><br />`
    + `<span class="rev">REV. ${revisao || 0} · ${escaparHtml(data) || 'NÃO HOMOLOGADA'}</span></td></tr>`
    + `<tr><th colspan="4">DEPARTAMENTO: ${escaparHtml(departamento)} · CÓPIA LOCAL GERADA PELO SYSNQRA ERP &amp; SGQ INDUSTRIAL</th></tr></table>`
    + `<p class="aviso">CÓPIA LOCAL PARA USO SEM INTERNET — AO VOLTAR A REDE, A REVISÃO VIGENTE É A DO BANCO DE DADOS</p>`
    + `<div>${linhas}</div></body></html>`
}

type SecoesIT = { objetivo: string; alcance: string; fluxograma: string; diretrizes: string; registros: string }
type RevisaoIT = { id: string; revisao: number; status: string; criado_em: string; responsavel: string | null; motivo_alteracao: string | null; data_vigencia: string | null }
type AbaIT = 'cabecalho' | 'conteudo' | 'anexos' | 'aprovacao' | 'revisoes'
const vazias: SecoesIT = { objetivo: '', alcance: '', fluxograma: '', diretrizes: '', registros: '' }
const secaoLabels: Array<[keyof SecoesIT, string]> = [
  ['objetivo', 'I. Objetivo'],
  ['alcance', 'II. Alcance'],
  ['fluxograma', 'III. Fluxograma do Processo'],
  ['diretrizes', 'IV. Diretrizes Operacionais (Passo a Passo)'],
  ['registros', 'V. Registros da Qualidade'],
]
const marcador = (label: string) => '[[SYSNQRA:' + label.toUpperCase() + ']]'
function lerSecoes(texto: string): SecoesIT {
  if (!texto.includes('[[SYSNQRA:')) return { ...vazias, objetivo: texto }
  const out = { ...vazias }
  for (let i = 0; i < secaoLabels.length; i += 1) {
    const [key, label] = secaoLabels[i]
    const start = texto.indexOf(marcador(label))
    if (start < 0) continue
    const contentStart = start + marcador(label).length
    const next = secaoLabels.slice(i + 1).map(([, nextLabel]) => texto.indexOf(marcador(nextLabel), contentStart)).find(index => index >= 0)
    out[key] = texto.slice(contentStart, next ?? texto.length).trim()
  }
  return out
}
function serializarSecoes(secoes: SecoesIT): string {
  return secaoLabels.map(([key, label]) => marcador(label) + '\n' + secoes[key].trim()).join('\n\n')
}
const input = 'h-[30px] w-full rounded-[2px] border border-slate-300 bg-white px-2 text-xs outline-none focus:border-[#2D8DB8]'
const label = 'grid min-w-0 gap-1 text-[9px] font-bold uppercase tracking-wide text-slate-600'
const btn = 'inline-flex h-[30px] items-center justify-center gap-1.5 rounded-[2px] border border-slate-300 bg-white px-2.5 text-[11px] font-bold text-[#123B50] hover:border-[#2D8DB8] disabled:opacity-50'
const primary = 'inline-flex h-[30px] items-center justify-center gap-1.5 rounded-[2px] bg-[#123B50] px-3 text-[11px] font-bold text-white hover:bg-[#1D5F7A] disabled:opacity-50'
const panel = 'rounded-[2px] border border-slate-200 bg-white p-3'
const tabs: Array<[AbaIT, string, typeof FileText]> = [
  ['cabecalho', 'Dados & Cabeçalho IT', FileText],
  ['conteudo', 'Corpo do Procedimento', FileEdit],
  ['anexos', 'Fluxograma & Anexos', Paperclip],
  ['aprovacao', 'Assinaturas & Aprovação', ShieldCheck],
  ['revisoes', 'Histórico', History],
]

export default function QualidadeEditorIT() {
  const [empresa, setEmpresa] = useState('')
  const [codigo, setCodigo] = useState('')
  const [titulo, setTitulo] = useState('')
  const [departamento, setDepartamento] = useState('QUALIDADE')
  const [revisao, setRevisao] = useState(0)
  const [data, setData] = useState('')
  const [status, setStatus] = useState('NOVO')
  const [secoes, setSecoes] = useState<SecoesIT>(vazias)
  const [logo, setLogo] = useState('')
  const [logoUrl, setLogoUrl] = useState('')
  const [anexo, setAnexo] = useState('')
  const [nomeAnexo, setNomeAnexo] = useState('')
  const [anexoUrl, setAnexoUrl] = useState('')
  const [historico, setHistorico] = useState<RevisaoIT[]>([])
  const [aba, setAba] = useState<AbaIT>('cabecalho')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [copiaLocal, setCopiaLocal] = useState('')
  const [erroLocal, setErroLocal] = useState('')
  const [gerando, setGerando] = useState(false)
  const texto = serializarSecoes(secoes)

  const carregarHistorico = async (empresaId: string, codigoDocumento: string) => {
    const result = await supabase.from('erp_qualidade_documentos_revisoes')
      .select('id,revisao,status,criado_em,responsavel,motivo_alteracao,data_vigencia')
      .eq('empresa_id', empresaId).eq('codigo_documento', codigoDocumento)
      .order('revisao', { ascending: false }).limit(100)
    if (result.error) throw result.error
    setHistorico((result.data ?? []) as RevisaoIT[])
  }

  useEffect(() => {
    let mounted = true
    void (async () => {
      try {
        const session = await supabase.auth.getSession()
        if (!session.data.session) throw new Error('Sessão não autenticada.')
        const user = await supabase.from('erp_usuarios').select('empresa_id')
          .eq('auth_user_id', session.data.session.user.id).eq('ativo', true).is('deleted_at', null).maybeSingle()
        if (user.error || !user.data?.empresa_id) throw user.error ?? new Error('Empresa não identificada.')
        const empresaId = user.data.empresa_id
        const current = await supabase.from('erp_qualidade_documentos_editor').select('*')
          .eq('empresa_id', empresaId).order('atualizado_em', { ascending: false }).limit(1).maybeSingle()
        if (current.error) throw current.error
        if (!mounted) return
        setEmpresa(empresaId)
        if (current.data) {
          setCodigo(current.data.codigo_documento)
          setTitulo(current.data.titulo_documento)
          setDepartamento(current.data.setor_responsavel || 'QUALIDADE')
          setRevisao(current.data.revisao)
          setData(current.data.data_homologacao ?? '')
          setStatus(current.data.status ?? 'EM_REVISAO')
          setSecoes(lerSecoes(current.data.conteudo_texto ?? ''))
          setLogo(current.data.logo_path ?? '')
          if (current.data.logo_path) {
            const signed = await supabase.storage.from('erp-qualidade-anexos').createSignedUrl(current.data.logo_path, 3600)
            if (!signed.error && mounted) setLogoUrl(signed.data.signedUrl)
          }
          await carregarHistorico(empresaId, current.data.codigo_documento)
          const latest = await supabase.from('erp_qualidade_documentos_revisoes').select('url_anexo,nome_arquivo')
            .eq('empresa_id', empresaId).eq('codigo_documento', current.data.codigo_documento)
            .eq('revisao', current.data.revisao).maybeSingle()
          if (!latest.error && latest.data?.url_anexo && mounted) {
            setAnexo(latest.data.url_anexo)
            setNomeAnexo(latest.data.nome_arquivo ?? '')
            const file = await supabase.storage.from('erp-qualidade-anexos').createSignedUrl(latest.data.url_anexo, 3600)
            if (!file.error && mounted) setAnexoUrl(file.data.signedUrl)
          }
        } else setEmpresa(empresaId)
      } catch (cause) {
        if (mounted) setErr(cause instanceof Error ? cause.message : 'Não foi possível carregar a instrução.')
      }
    })()
    return () => { mounted = false }
  }, [])

  const updateSecao = (key: keyof SecoesIT, value: string) => setSecoes(old => ({ ...old, [key]: value }))
  const upload = async (event: ChangeEvent<HTMLInputElement>, kind: 'logo' | 'fluxograma') => {
    const file = event.target.files?.[0]
    if (!file || !empresa) return
    if (kind === 'fluxograma' && file.size > 20 * 1024 * 1024) {
      setErr('O fluxograma deve ter no máximo 20 MB.')
      return
    }
    setBusy(true)
    setErr('')
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]+/g, '_')
      const path = empresa + (kind === 'logo' ? '/logos/' : '/documentos/') + crypto.randomUUID() + '_' + safeName
      const result = await supabase.storage.from('erp-qualidade-anexos').upload(path, file, { upsert: false, contentType: file.type })
      if (result.error) throw result.error
      const signed = await supabase.storage.from('erp-qualidade-anexos').createSignedUrl(path, 3600)
      if (signed.error) throw signed.error
      if (kind === 'logo') {
        setLogo(path)
        setLogoUrl(signed.data.signedUrl)
      } else {
        setAnexo(path)
        setNomeAnexo(file.name)
        setAnexoUrl(signed.data.signedUrl)
        setMsg('Fluxograma carregado no Storage da empresa. Salve a revisão para vinculá-lo ao documento.')
      }
    } catch (cause) {
      setErr(cause instanceof Error ? cause.message : 'Falha ao enviar arquivo.')
    } finally {
      setBusy(false)
      event.target.value = ''
    }
  }

  const logotipoEmBase64 = async (): Promise<string> => {
    if (!logoUrl) return ''
    try {
      const response = await fetch(logoUrl)
      if (!response.ok) return ''
      const blob = await response.blob()
      return await new Promise(resolve => {
        const reader = new FileReader()
        reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '')
        reader.readAsDataURL(blob)
      })
    } catch { return '' }
  }

  const gravarCopia = async (novaRevisao?: number) => {
    setGerando(true)
    setErroLocal('')
    setCopiaLocal('')
    try {
      const rev = novaRevisao ?? revisao
      const name = windowsSafeName(codigo + ' - ' + titulo + ' REV ' + String(rev).padStart(3, '0') + '.doc')
      const path = await writeCompanyDocument(['Procedimentos'], name, documentoWord({
        codigo, titulo, departamento, revisao: rev, data, texto, logoDataUrl: await logotipoEmBase64(),
      }))
      setCopiaLocal(path)
      return true
    } catch (cause) {
      setErroLocal(cause instanceof Error ? cause.message : 'Não foi possível gravar a cópia local.')
      return false
    } finally { setGerando(false) }
  }

  const save = async (event: FormEvent) => {
    event.preventDefault()
    if (!codigo.trim() || !titulo.trim()) { setErr('Código e título são obrigatórios.'); return }
    if (!texto.replace(/\[\[SYSNQRA:[^\]]+\]\]/g, '').trim()) { setErr('Preencha ao menos uma das seções I a V.'); return }
    setBusy(true)
    setErr('')
    setMsg('')
    try {
      const result = await supabase.rpc('erp_salvar_revisao_documento', {
        p_codigo: codigo.trim(),
        p_titulo: titulo.trim(),
        p_departamento: departamento,
        p_conteudo: texto,
        p_motivo: null,
        p_logo_path: logo || null,
        p_url_anexo: anexo || null,
        p_nome_arquivo: nomeAnexo || null,
      })
      if (result.error) throw result.error
      const saved = result.data as { revisao: number; status: string; criado_em?: string }
      setRevisao(saved.revisao)
      setStatus(saved.status)
      setData(saved.criado_em ? saved.criado_em.slice(0, 10) : new Date().toISOString().slice(0, 10))
      await carregarHistorico(empresa, codigo.trim())
      setMsg('Revisão ' + saved.revisao + ' salva em análise. A revisão vigente permanece ativa até aprovação.')
      await gravarCopia(saved.revisao)
    } catch (cause) {
      setErr(cause instanceof Error ? cause.message : 'Falha ao salvar revisão.')
    } finally { setBusy(false) }
  }

  const emitirRelatorioIT = async () => {
    setErr('')
    try {
      if (!codigo.trim() || !titulo.trim()) throw new Error('Informe código e título antes de imprimir.')
      const blocos: Bloco[] = [
        { tipo: 'campos', titulo: 'Cabeçalho controlado do documento', colunas: 2, itens: [
          { rotulo: 'Código IT', valor: codigo }, { rotulo: 'Título', valor: titulo },
          { rotulo: 'Departamento', valor: departamento }, { rotulo: 'Status', valor: status },
          { rotulo: 'Revisão', valor: revisao ? String(revisao) : 'Nova revisão' },
          { rotulo: 'Data da revisão', valor: data || new Date().toLocaleDateString('pt-BR') },
          { rotulo: 'Vigência', valor: status === 'VIGENTE' ? data : 'Definida após aprovação' },
          { rotulo: 'Fluxograma / anexo', valor: nomeAnexo || 'Sem anexo' },
        ] },
        ...secaoLabels.map(([key, title]) => ({ tipo: 'texto' as const, titulo: title, texto: secoes[key] || 'Não preenchido' })),
        { tipo: 'assinaturas', titulo: 'Elaboração, revisão e aprovação', assinantes: [
          { papel: 'Elaborado por' }, { papel: 'Revisado por' }, { papel: 'Aprovado por' },
        ] },
      ]
      await abrirRelatorio({
        modulo: 'Qualidade', tipo: 'Instrução de Trabalho ISO 9001', titulo, codigo,
        subtitulo: departamento + ' · Revisão ' + String(revisao || 0),
        blocos, observacoes: 'Documento controlado. A revisão vigente, aprovação e data de vigência são as registradas no SYSNQRA.',
      })
    } catch (cause) {
      setErr(cause instanceof Error ? cause.message : 'Falha ao emitir relatório A4.')
    }
  }

  return (
    <main className="min-h-full bg-[#F4F8FA] p-3 text-slate-900 print:bg-white print:p-0">
      <form onSubmit={save} className="mx-auto max-w-[1500px] space-y-2">
        <header className="no-print flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-slate-200 bg-white p-2">
          <div className="flex items-center gap-2">
            <FileEdit className="text-[#1386A8]" size={28} />
            <div><p className="text-[9px] font-bold uppercase tracking-wide text-slate-500">Qualidade · Controle Documental ISO 9001</p><h1 className="text-lg font-extrabold">Editor de Instrução de Trabalho</h1><p className="text-xs text-slate-600">Cabeçalho controlado, procedimento editável, revisão e evidências.</p></div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex h-[30px] items-center gap-1 rounded-[2px] border border-emerald-200 bg-emerald-50 px-2 text-[10px] font-bold text-emerald-800"><ShieldCheck size={13} />{status}</span>
            <label className={btn + ' cursor-pointer'}><ImageUp size={13} /> Logotipo<input hidden type="file" accept="image/png,image/jpeg,image/svg+xml" onChange={e => void upload(e, 'logo')} /></label>
            <button type="button" onClick={() => void gravarCopia()} disabled={busy || gerando} className={btn}><FolderSync size={13} /> Cópia local</button>
            <button type="button" onClick={() => void emitirRelatorioIT()} className={btn}><Printer size={13} /> Imprimir A4</button>
            <button disabled={busy} className={primary}><Save size={13} />{busy ? 'Salvando…' : 'Salvar revisão'}</button>
          </div>
        </header>
        {(err || msg || erroLocal || copiaLocal) && <div className={'no-print rounded-[2px] border p-2 text-xs font-semibold ' + (err || erroLocal ? 'border-rose-200 bg-rose-50 text-rose-800' : 'border-emerald-200 bg-emerald-50 text-emerald-800')}>{err || msg || erroLocal || ('Cópia local gravada em ' + copiaLocal)}</div>}

        <section className={panel}>
          <div className="grid gap-2 lg:grid-cols-[1fr_1.5fr_1fr_1fr]">
            <label className={label}>Código IT *<input className={input} required value={codigo} onChange={e => setCodigo(e.target.value)} placeholder="IT-IJ-001" /></label>
            <label className={label}>Título do Documento *<input className={input} required value={titulo} onChange={e => setTitulo(e.target.value)} placeholder="Separação e expedição de pedidos" /></label>
            <label className={label}>Departamento *<input className={input} required value={departamento} onChange={e => setDepartamento(e.target.value)} /></label>
            <label className={label}>Unidade<input className={input} value="Plastibor · Matriz" readOnly /></label>
          </div>
          <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-[2px] bg-slate-50 p-2 text-xs"><span className="block text-[9px] font-bold uppercase text-slate-500">Revisão atual / próxima</span><strong>{revisao ? String(revisao).padStart(2, '0') : 'Nova'} → será incrementada ao salvar</strong></div>
            <div className="rounded-[2px] bg-slate-50 p-2 text-xs"><span className="block text-[9px] font-bold uppercase text-slate-500">Data da revisão</span><strong>{data || 'Atribuída ao salvar'}</strong></div>
            <div className="rounded-[2px] bg-slate-50 p-2 text-xs"><span className="block text-[9px] font-bold uppercase text-slate-500">Vigência</span><strong>{status === 'VIGENTE' ? data : 'Após aprovação da revisão'}</strong></div>
            <div className="rounded-[2px] bg-slate-50 p-2 text-xs"><span className="block text-[9px] font-bold uppercase text-slate-500">Status</span><strong>{status}</strong></div>
          </div>
        </section>

        <nav className="no-print flex flex-wrap gap-1 rounded-[2px] border border-slate-200 bg-slate-100 p-1" role="tablist" aria-label="Seções do editor IT">
          {tabs.map(([value, title, Icon]) => <button key={value} type="button" role="tab" aria-selected={aba === value} onClick={() => setAba(value)} className={'inline-flex h-[34px] items-center gap-1.5 rounded-[2px] px-3 text-xs font-bold ' + (aba === value ? 'bg-[#087F9D] text-white' : 'bg-white text-[#123B50] hover:bg-sky-50')}><Icon size={14} />{title}</button>)}
        </nav>

        {aba === 'cabecalho' && <section className={panel + ' grid gap-2 sm:grid-cols-2 xl:grid-cols-4'}>
          <label className={label}>Revisão Atual (automática)<input className={input} readOnly value={revisao ? String(revisao).padStart(2, '0') : '00 → 01 ao salvar'} /></label>
          <label className={label}>Data da Revisão<input className={input} readOnly value={data || 'Gerada pelo servidor ao salvar'} /></label>
          <label className={label}>Vigência<input className={input} readOnly value={status === 'VIGENTE' ? data : 'Aguardando aprovação'}/></label>
          <label className={label}>Próxima Revisão<input className={input} readOnly value="Definida conforme aprovação do SGQ" /></label>
          <label className={label + ' sm:col-span-2'}>Elaborado por<input className={input} readOnly value="Usuário autenticado · Qualidade" /></label>
          <label className={label + ' sm:col-span-2'}>Revisado / Aprovado por<input className={input} readOnly value="Registrado no fluxo de aprovação do SGQ" /></label>
        </section>}

        {aba === 'conteudo' && <section className={panel + ' space-y-2'}>
          <h2 className="border-l-4 border-[#2D8DB8] pl-2 text-sm font-bold">Conteúdo Editável do Procedimento (Seções I a V)</h2>
          {secaoLabels.filter(([key]) => key !== 'fluxograma').map(([key, title]) => <label key={key} className={label}>{title}<textarea value={secoes[key]} onChange={e => updateSecao(key, e.target.value)} className="min-h-[74px] w-full rounded-[2px] border border-slate-300 p-2 text-xs font-normal normal-case outline-none focus:border-[#2D8DB8]" placeholder="Descreva o conteúdo desta seção." /></label>)}
          <p className="text-[10px] text-slate-500">A seção III recebe o fluxograma e o arquivo controlado na aba “Fluxograma & Anexos”. O conteúdo textual é armazenado na coluna existente de conteúdo da revisão.</p>
        </section>}

        {aba === 'anexos' && <section className={panel + ' space-y-2'}>
          <h2 className="border-l-4 border-[#2D8DB8] pl-2 text-sm font-bold">III. Fluxograma do Processo & Anexos</h2>
          <label className={label}>Descrição / passos do fluxograma<textarea value={secoes.fluxograma} onChange={e => updateSecao('fluxograma', e.target.value)} className="min-h-[70px] w-full rounded-[2px] border border-slate-300 p-2 text-xs font-normal normal-case outline-none focus:border-[#2D8DB8]" placeholder="Descreva as etapas e os pontos de decisão do processo." /></label>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-slate-200 bg-slate-50 p-2">
            <div className="flex min-w-0 items-center gap-2 text-xs"><Paperclip size={14} className="shrink-0 text-[#087F9D]" /><span className="truncate">{nomeAnexo || 'Nenhum fluxograma anexado'}</span>{anexo && <span className="font-bold text-emerald-700">Vinculado à revisão</span>}</div>
            <div className="flex gap-1"><label className={btn + ' cursor-pointer'}><Upload size={13} /> Anexar fluxograma<input hidden type="file" accept=".pdf,image/*" onChange={e => void upload(e, 'fluxograma')} /></label>{anexoUrl && <a className={btn} href={anexoUrl} target="_blank" rel="noreferrer">Abrir anexo</a>}</div>
          </div>
          <p className="text-[10px] text-slate-500">O caminho é salvo em \`erp_qualidade_documentos_revisoes.url_anexo\`; o objeto fica no bucket privado e na pasta da empresa.</p>
        </section>}

        {aba === 'aprovacao' && <section className={panel + ' space-y-2'}><h2 className="border-l-4 border-[#2D8DB8] pl-2 text-sm font-bold">Assinaturas & Aprovação</h2><div className="grid gap-2 md:grid-cols-3"><div className="rounded-[2px] border border-slate-200 p-3 text-xs"><span className="block text-[9px] font-bold uppercase text-slate-500">Elaborado por</span><strong>{historico[0]?.responsavel || 'Registrado pelo fluxo de revisão ao salvar'}</strong></div><div className="rounded-[2px] border border-slate-200 p-3 text-xs"><span className="block text-[9px] font-bold uppercase text-slate-500">Revisão</span><strong>{status === 'VIGENTE' ? 'Revisão vigente ' + revisao : 'Em análise · aguardando revisão'}</strong></div><div className="rounded-[2px] border border-slate-200 p-3 text-xs"><span className="block text-[9px] font-bold uppercase text-slate-500">Aprovação</span><strong>{status === 'VIGENTE' ? 'Liberada no fluxo SGQ' : 'Pendente no fluxo de aprovação SGQ'}</strong></div></div><p className="text-xs text-slate-600">A aprovação e a vigência são controladas pela trilha oficial do GED. Salvar cria revisão em análise e preserva a vigente anterior até a aprovação.</p><button type="button" className={btn} onClick={() => setAba('revisoes')}><History size={13}/>Ver histórico de revisão</button></section>}

        {aba === 'revisoes' && <section className={panel}>
          <h2 className="mb-2 border-l-4 border-[#2D8DB8] pl-2 text-sm font-bold">Controle de Revisão (Histórico Automático)</h2>
          <div className="overflow-x-auto"><table className="w-full border-collapse text-xs"><thead className="bg-[#123B50] text-white"><tr className="h-[30px]"><th className="p-2 text-left">Revisão</th><th className="p-2 text-left">Data</th><th className="p-2 text-left">Responsável</th><th className="p-2 text-left">Descrição da Alteração</th><th className="p-2 text-left">Status</th><th className="p-2 text-left">Vigência</th></tr></thead><tbody>{historico.map(item => <tr className="h-[30px] border-b border-slate-200" key={item.id}><td className="p-2 font-bold">{String(item.revisao).padStart(2, '0')}</td><td className="p-2">{item.criado_em ? new Date(item.criado_em).toLocaleDateString('pt-BR') : '—'}</td><td className="p-2">{item.responsavel || '—'}</td><td className="p-2">{item.motivo_alteracao || 'Revisão registrada'}</td><td className="p-2">{item.status}</td><td className="p-2">{item.data_vigencia || 'Após aprovação'}</td></tr>)}{!historico.length && <tr><td className="p-3 text-center text-slate-500" colSpan={6}>Nenhuma revisão carregada para o documento.</td></tr>}</tbody></table></div>
        </section>}
      </form>
      <section className="print-only hidden bg-white p-8 text-slate-900">
        <table className="w-full border-collapse border-2 border-slate-900 text-xs"><tbody>
          <tr><th className="bg-slate-100 p-3">SYSNQRA ERP INDUSTRIAL · PLASTIBOR</th><th className="p-3">Documento controlado ISO 9001</th></tr>
          <tr><td className="border p-2">Código IT: {codigo}</td><td className="border p-2">Revisão: {revisao || 'Nova'}</td></tr>
          <tr><td className="border p-2">Título: {titulo}</td><td className="border p-2">Departamento: {departamento}</td></tr>
          <tr><td className="border p-2">Data de revisão: {data || 'Emitida no salvamento'}</td><td className="border p-2">Status / vigência: {status} / {status === 'VIGENTE' ? data : 'Após aprovação'}</td></tr>
        </tbody></table>
        {secaoLabels.map(([key, title]) => <section key={key} className="mt-4 break-inside-avoid"><h2 className="border-b-2 border-[#123B50] pb-1 text-sm font-bold">{title}</h2><p className="whitespace-pre-wrap text-sm">{secoes[key] || 'Não preenchido'}</p></section>)}
        {anexoUrl && <p className="mt-4 text-xs">Fluxograma/anexo: {nomeAnexo}</p>}
        <table className="mt-12 w-full text-center text-xs"><tbody><tr><td className="border-t border-black p-4">Elaborado por</td><td className="border-t border-black p-4">Revisado por</td><td className="border-t border-black p-4">Aprovado por</td></tr></tbody></table>
      </section>
      <style>{'@media print{body{background:#fff!important}.no-print,nav,aside,button,input{display:none!important}.print-only{display:block!important}.print-only section{break-inside:avoid}.print-only table{break-inside:avoid}main{padding:0!important}}'}</style>
    </main>
  )
}