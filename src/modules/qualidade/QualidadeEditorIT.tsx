/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-11
 * @DATA_REVISAO: 2026-12-13
 * @REVISAO: REV-SGQ-EDITOR-IT-20261213-01 — referência Lovable integrada com empresa dinâmica, histórico integral e criação segura de documento novo — layout da referência visual, seleção pela Lista Mestra e ações consolidadas
 * @STATUS_APROVACAO: SUBSTITUIÇÃO VISUAL AUTORIZADA; RPC, colunas, Storage e fluxo de aprovação preservados
 */
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft, Bold, Check, CheckCircle2, Copy, FileEdit, FileText, FileUp,
  FolderSync, History, Image, ImageUp, Italic, List, ListOrdered, Paperclip,
  PenLine, Printer, Table2, Underline, Upload, Workflow,
} from 'lucide-react'
import { supabase } from '../../lib/supabaseClient'
import { fetchAllPages } from '../../lib/supabasePagination'
import { writeCompanyDocument, windowsSafeName } from '../../lib/companyDocumentFolder'
import { abrirRelatorio } from '../../lib/report/abrirRelatorio'
import type { Bloco } from '../../lib/report/documento'

const escaparHtml = (valor: string) => valor.replace(/[&<>]/g, caractere => caractere === '&' ? '&amp;' : caractere === '<' ? '&lt;' : '&gt;')
const formatarTextoHtml = (valor: string) => escaparHtml(valor)
  .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  .replace(/__([^_]+)__/g, '<u>$1</u>')
  .replace(/\*([^*]+)\*/g, '<em>$1</em>')

const dataBr = (valor: string) => {
  if (!valor) return '—'
  const [ano, mes, dia] = valor.slice(0, 10).split('-')
  return ano && mes && dia ? `${dia}/${mes}/${ano}` : valor
}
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
  const linhas = texto.replace(/\r\n/g, '\n').split('\n').map(linha => `<p style="margin:0 0 6pt">${formatarTextoHtml(linha) || '&nbsp;'}</p>`).join('')
  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">`
    + `<head><meta charset="utf-8" /><title>${escaparHtml(codigo)} ${escaparHtml(titulo)}</title>`
    + `<style>@page{size:A4;margin:2cm}body{font-family:Calibri,Arial,sans-serif;font-size:11pt;color:#111}table{border-collapse:collapse;width:100%}`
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
type AbaIT = 'cabecalho' | 'conteudo' | 'anexos' | 'revisao' | 'aprovacao'
const vazias: SecoesIT = { objetivo: '', alcance: '', fluxograma: '', diretrizes: '', registros: '' }
const secaoLabels: Array<[keyof SecoesIT, string]> = [
  ['objetivo', 'I. Objetivo'],
  ['alcance', 'II. Alcance'],
  ['fluxograma', 'III. Fluxograma do Processo & Anexos'],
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

const input = 'h-[34px] w-full rounded-[2px] border border-slate-300 bg-white px-2 text-xs text-slate-800 outline-none read-only:bg-slate-100 read-only:text-slate-600 focus:border-[#2D8DB8]'
const label = 'grid min-w-0 gap-1 text-[9px] font-bold text-slate-700'
const btn = 'inline-flex h-[34px] items-center justify-center gap-1.5 rounded-[2px] border border-slate-300 bg-white px-2.5 text-[11px] font-bold text-[#123B50] hover:border-[#2D8DB8] hover:bg-sky-50 disabled:opacity-50'
const primary = 'inline-flex h-[34px] items-center justify-center gap-1.5 rounded-[2px] bg-[#2D8DB8] px-3 text-[11px] font-bold text-white hover:bg-[#0B6C86] disabled:opacity-50'
const panel = 'rounded-[2px] border border-slate-300 bg-white'
const tabs: Array<[AbaIT, string, typeof FileText]> = [
  ['cabecalho', 'Dados & Cabeçalho IT', FileText],
  ['conteudo', 'Corpo do Procedimento', FileEdit],
  ['anexos', 'Fluxograma & Anexos', Workflow],
  ['revisao', 'Histórico de Revisões', History],
  ['aprovacao', 'Assinaturas & Aprovação', PenLine],
]

export default function QualidadeEditorIT() {
  const [searchParams] = useSearchParams()
  const codigoRota = searchParams.get('codigo')?.trim() ?? ''
  const [empresa, setEmpresa] = useState('')
  const [empresaNome, setEmpresaNome] = useState('Empresa ativa')
  const [codigo, setCodigo] = useState('')
  const [titulo, setTitulo] = useState('')
  const [motivoAlteracao, setMotivoAlteracao] = useState('')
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
  const [secaoAtiva, setSecaoAtiva] = useState<keyof SecoesIT>('objetivo')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [copiaLocal, setCopiaLocal] = useState('')
  const [erroLocal, setErroLocal] = useState('')
  const [gerando, setGerando] = useState(false)
  const [duplicando, setDuplicando] = useState(false)
  const texto = serializarSecoes(secoes)
  const statusLabel = status.replaceAll('_', ' ').replace(/\b\w/g, letra => letra.toUpperCase())

  const carregarHistorico = async (empresaId: string, codigoDocumento: string) => {
    const rows = await fetchAllPages<RevisaoIT>((from, to) => supabase.from('erp_qualidade_documentos_revisoes')
      .select('id,revisao,status,criado_em,responsavel,motivo_alteracao,data_vigencia', { count: 'exact' })
      .eq('empresa_id', empresaId).eq('codigo_documento', codigoDocumento)
      .order('revisao', { ascending: false }).range(from, to))
    setHistorico(rows)
  }

  useEffect(() => {
    let mounted = true
    void (async () => {
      try {
        const tenant = await supabase.rpc('erp_current_empresa_id')
        if (tenant.error) throw tenant.error
        if (typeof tenant.data !== 'string' || !tenant.data) throw new Error('Empresa ativa não identificada.')
        const empresaId = tenant.data
        const company = await supabase.from('erp_empresas').select('nome_fantasia,razao_social').eq('id', empresaId).maybeSingle()
        if (!mounted) return
        setEmpresa(empresaId)
        if (!company.error && company.data) setEmpresaNome(company.data.nome_fantasia || company.data.razao_social || 'Empresa ativa')
        const current = codigoRota
          ? await supabase.from('erp_qualidade_documentos_editor').select('*')
            .eq('empresa_id', empresaId).eq('codigo_documento', codigoRota).maybeSingle()
          : null
        if (current?.error) throw current.error
        if (!mounted) return
        if (current?.data) {
          setCodigo(current.data.codigo_documento)
          setTitulo(current.data.titulo_documento)
          setMotivoAlteracao(current.data.motivo_alteracao ?? '')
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
        } else if (codigoRota) {
          setCodigo(codigoRota)
          setErr('O documento selecionado ainda não possui conteúdo no editor IT. Preencha os campos e salve a primeira revisão.')
        }
      } catch (cause) {
        if (mounted) setErr(cause instanceof Error ? cause.message : 'Não foi possível carregar a instrução.')
      }
    })()
    return () => { mounted = false }
  }, [codigoRota])

  const updateSecao = (key: keyof SecoesIT, value: string) => setSecoes(old => ({ ...old, [key]: value }))

  const formatarSecao = (antes: string, depois = antes) => {
    const campo = document.getElementById(`secao-${secaoAtiva}`) as HTMLTextAreaElement | null
    if (!campo) return
    const inicio = campo.selectionStart
    const fim = campo.selectionEnd
    const atual = secoes[secaoAtiva]
    const selecionado = atual.slice(inicio, fim) || 'Texto'
    const proximo = atual.slice(0, inicio) + antes + selecionado + depois + atual.slice(fim)
    updateSecao(secaoAtiva, proximo)
    requestAnimationFrame(() => {
      campo.focus()
      campo.setSelectionRange(inicio + antes.length, inicio + antes.length + selecionado.length)
    })
  }

  const upload = async (event: ChangeEvent<HTMLInputElement>, kind: 'logo' | 'fluxograma') => {
    const file = event.target.files?.[0]
    if (!file || !empresa) return
    const maxSize = kind === 'logo' ? 5 * 1024 * 1024 : 20 * 1024 * 1024
    if (file.size > maxSize) {
      setErr(kind === 'logo' ? 'O logotipo deve ter no máximo 5 MB.' : 'O fluxograma deve ter no máximo 20 MB.')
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
        setMsg('Logotipo carregado. Salve a revisão para vinculá-lo ao documento.')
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
    if (!empresa) { setErr('Empresa ativa não identificada.'); return }
    if (!codigo.trim() || !titulo.trim()) { setErr('Código e título são obrigatórios.'); return }
    if (duplicando) {
      const exists = await supabase.from('erp_qualidade_documentos_editor').select('id')
        .eq('empresa_id', empresa).eq('codigo_documento', codigo.trim().toUpperCase()).maybeSingle()
      if (exists.error) { setErr(exists.error.message); return }
      if (exists.data) { setErr('Este código já existe nesta empresa. Informe outro código antes de salvar a cópia.'); return }
    }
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
        p_motivo: motivoAlteracao.trim() || null,
        p_logo_path: logo || null,
        p_url_anexo: anexo || null,
        p_nome_arquivo: nomeAnexo || null,
      })
      if (result.error) throw result.error
      const saved = result.data as { revisao: number; status: string; criado_em?: string }
      setRevisao(saved.revisao)
      setDuplicando(false)
      setStatus(saved.status)
      setData(saved.criado_em ? saved.criado_em.slice(0, 10) : new Date().toISOString().slice(0, 10))
      await carregarHistorico(empresa, codigo.trim())
      setMsg(`Documento salvo com sucesso! Código: ${codigo.trim()} · Revisão ${String(saved.revisao).padStart(2, '0')} em análise.`)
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
          { rotulo: 'Departamento', valor: departamento }, { rotulo: 'Status', valor: statusLabel },
          { rotulo: 'Revisão', valor: revisao ? String(revisao).padStart(2, '0') : 'Nova revisão' },
          { rotulo: 'Data da revisão', valor: dataBr(data) },
          { rotulo: 'Vigência', valor: status === 'VIGENTE' ? dataBr(data) : 'Após aprovação do SGQ' },
          { rotulo: 'Próxima revisão', valor: 'Definida na homologação' },
          { rotulo: 'Fluxograma / anexo', valor: nomeAnexo || 'Sem anexo' },
        ] },
        ...secaoLabels.map(([key, title]) => ({ tipo: 'texto' as const, titulo: title, texto: secoes[key] || 'Não preenchido' })),
        { tipo: 'assinaturas', titulo: 'Elaboração, revisão e aprovação', assinantes: [
          { papel: 'Elaborado por' }, { papel: 'Revisado por' }, { papel: 'Aprovado por' },
        ] },
      ]
      await abrirRelatorio({
        modulo: 'Qualidade', tipo: 'Instrução de Trabalho ISO 9001', titulo, codigo,
        subtitulo: departamento + ' · Revisão ' + String(revisao || 0).padStart(2, '0'),
        blocos, observacoes: 'Documento controlado. A revisão vigente, aprovação e data de vigência são as registradas no SYSNQRA.',
      })
    } catch (cause) {
      setErr(cause instanceof Error ? cause.message : 'Falha ao emitir relatório A4.')
    }
  }

  const duplicarDocumento = () => {
    if (!codigo.trim()) { setErr('Informe um código antes de duplicar.'); return }
    setDuplicando(true)
    setCodigo(codigo.trim() + '-COPIA-' + Date.now().toString().slice(-6))
    setRevisao(0)
    setData('')
    setStatus('NOVO')
    setHistorico([])
    setAnexo('')
    setAnexoUrl('')
    setNomeAnexo('')
    setMsg('Cópia preparada. Revise o código e salve para criar a primeira revisão do novo documento.')
  }

  const editorConteudo = <section className={panel + ' overflow-hidden'}>
    <h2 className="border-b border-slate-200 px-3 py-2 text-sm font-bold"><span className="mr-2 border-l-4 border-[#2D8DB8] pl-2">Conteúdo Editável do Procedimento (Seções I a V)</span></h2>
    <div className="no-print flex flex-wrap items-center gap-1 border-b border-slate-200 bg-slate-50 px-3 py-1.5" aria-label="Ferramentas de formatação">
      <button type="button" title="Negrito" aria-label="Negrito" onClick={() => formatarSecao('**')} className="grid h-[34px] w-[34px] place-items-center rounded-[2px] hover:bg-slate-200"><Bold size={15}/></button>
      <button type="button" title="Itálico" aria-label="Itálico" onClick={() => formatarSecao('*')} className="grid h-[34px] w-[34px] place-items-center rounded-[2px] hover:bg-slate-200"><Italic size={15}/></button>
      <button type="button" title="Sublinhado" aria-label="Sublinhado" onClick={() => formatarSecao('__')} className="grid h-[34px] w-[34px] place-items-center rounded-[2px] hover:bg-slate-200"><Underline size={15}/></button>
      <span className="mx-1 h-5 border-l border-slate-300"/>
      <button type="button" title="Lista com marcadores" aria-label="Lista com marcadores" onClick={() => formatarSecao('• ', '')} className="grid h-[34px] w-[34px] place-items-center rounded-[2px] hover:bg-slate-200"><List size={15}/></button>
      <button type="button" title="Lista numerada" aria-label="Lista numerada" onClick={() => formatarSecao('1. ', '')} className="grid h-[34px] w-[34px] place-items-center rounded-[2px] hover:bg-slate-200"><ListOrdered size={15}/></button>
      <button type="button" title="Inserir tabela" aria-label="Inserir tabela" onClick={() => formatarSecao('| Coluna 1 | Coluna 2 |\n| --- | --- |\n| Valor | Valor |', '')} className="grid h-[34px] w-[34px] place-items-center rounded-[2px] hover:bg-slate-200"><Table2 size={15}/></button>
      <span className="mx-1 h-5 border-l border-slate-300"/>
      <button type="button" title="Anexar imagem" aria-label="Anexar imagem" onClick={() => setAba('anexos')} className="grid h-[34px] w-[34px] place-items-center rounded-[2px] hover:bg-slate-200"><Image size={15}/></button>
      <button type="button" title="Anexar fluxograma" aria-label="Anexar fluxograma" onClick={() => setAba('anexos')} className="grid h-[34px] w-[34px] place-items-center rounded-[2px] hover:bg-slate-200"><Workflow size={15}/></button>
      <button type="button" title="Anexar arquivo" aria-label="Anexar arquivo" onClick={() => setAba('anexos')} className="grid h-[34px] w-[34px] place-items-center rounded-[2px] hover:bg-slate-200"><FileUp size={15}/></button>
      <span className="ml-auto text-[9px] text-slate-500">Selecione o texto na seção ativa para formatar</span>
    </div>
    <div className="space-y-3 px-3 py-3">
      {secaoLabels.map(([key, title]) => <div key={key}>
        <label htmlFor={`secao-${key}`} className="mb-1 block text-[11px] font-bold uppercase text-slate-800">{title}</label>
        <textarea id={`secao-${key}`} value={secoes[key]} onFocus={() => setSecaoAtiva(key)} onClick={() => setSecaoAtiva(key)} onChange={event => updateSecao(key, event.target.value)} className="min-h-[74px] w-full resize-y rounded-[2px] border border-transparent bg-white p-1 text-xs leading-5 text-slate-800 outline-none hover:border-slate-200 focus:border-[#2D8DB8]" placeholder="Descreva o conteúdo desta seção."/>
        {key === 'fluxograma' && <div className="mt-1 flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-slate-300 bg-slate-50 px-3 py-2">
          <div className="flex min-w-0 items-center gap-2 text-xs"><Workflow size={22} className="shrink-0 text-[#2D8DB8]"/><span className="truncate font-semibold">{nomeAnexo || 'Nenhum fluxograma anexado'}</span>{anexo && <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700"><CheckCircle2 size={13}/>Válido</span>}</div>
          <div className="flex gap-1"><label className={btn + ' cursor-pointer'}><FileUp size={13}/>Anexar Fluxograma / Arquivo<input hidden type="file" accept=".pdf,image/*" onChange={event => void upload(event, 'fluxograma')}/></label>{anexoUrl && <a className={btn} href={anexoUrl} target="_blank" rel="noreferrer">Abrir anexo</a>}</div>
        </div>}
      </div>)}
    </div>
  </section>

  const tabelaRevisoes = <section className={panel + ' overflow-hidden'}>
    <h2 className="border-b border-slate-200 px-3 py-2 text-sm font-bold"><span className="mr-2 border-l-4 border-[#2D8DB8] pl-2">Controle de Revisão (Histórico Automático)</span></h2>
    <div className="overflow-x-auto"><table className="sgq-revision-table w-full min-w-[760px] border-collapse text-xs">
      <thead className="bg-[#123B50] text-white"><tr className="h-[34px]">{['Revisão','Data','Descrição da Alteração','Responsável','Aprovador','Status','Vigência'].map(tituloColuna => <th key={tituloColuna} className="px-2 text-left text-[10px]">{tituloColuna}</th>)}</tr></thead>
      <tbody>{historico.map(item => <tr className="h-[32px] border-b border-slate-200" key={item.id}><td className="px-2 font-bold">{String(item.revisao).padStart(2, '0')}</td><td className="px-2">{dataBr(item.criado_em)}</td><td className="px-2">{item.motivo_alteracao || 'Emissão / revisão controlada do documento'}</td><td className="px-2">{item.responsavel || '—'}</td><td className="px-2">{item.status === 'VIGENTE' ? 'Fluxo SGQ homologado' : 'Pendente'}</td><td className="px-2">{item.status}</td><td className="px-2">{dataBr(item.data_vigencia || '')}</td></tr>)}{!historico.length && <tr><td className="p-4 text-center text-slate-500" colSpan={7}>Nenhuma revisão carregada para o documento.</td></tr>}</tbody>
    </table></div>
  </section>

  return (
    <main className="sgq-quality-screen min-h-full bg-[#F4FBFD] px-3 pb-20 pt-2 text-slate-900 print:bg-white print:p-0">
      <form id="editor-it-form" onSubmit={save} className="mx-auto max-w-[1500px] space-y-2">
        <header className="no-print flex flex-wrap items-center justify-between gap-2 px-1 py-1">
          <div className="flex items-center gap-3">
            <FileEdit className="rounded-[3px] border border-slate-300 bg-white p-1.5 text-[#123B50]" size={40}/>
            <div><h1 className="text-xl font-extrabold tracking-tight text-[#102E3E]">Editor de Instrução de Trabalho (IT) e Documentos SGQ</h1><p className="text-xs text-slate-600">Qualidade · Controle Documental ISO 9001</p></div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-[28px] items-center gap-1 rounded-full bg-emerald-50 px-3 text-[10px] font-bold text-emerald-700">Revisão {String(revisao).padStart(2, '0')} · {statusLabel}</span>
            {msg && <span role="status" className="inline-flex min-h-[36px] items-center gap-2 rounded-[3px] border border-emerald-200 bg-emerald-50 px-3 text-[10px] font-semibold text-emerald-800"><CheckCircle2 size={18}/>{msg}</span>}
          </div>
        </header>

        {(err || erroLocal || copiaLocal) && <div className={'no-print rounded-[2px] border p-2 text-xs font-semibold ' + (err || erroLocal ? 'border-rose-200 bg-rose-50 text-rose-800' : 'border-emerald-200 bg-emerald-50 text-emerald-800')}>{err || erroLocal || ('Cópia local gravada em ' + copiaLocal)}</div>}

        <nav className="no-print flex flex-wrap rounded-[2px] border border-slate-300 bg-slate-100 p-0.5" role="tablist" aria-label="Seções do editor IT">
          {tabs.map(([value, title, Icon]) => <button key={value} type="button" role="tab" aria-selected={aba === value} onClick={() => setAba(value)} className={'inline-flex min-h-[34px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-[2px] px-3 text-xs font-bold ' + (aba === value ? 'bg-[#2D8DB8] text-white' : 'bg-white text-[#123B50] hover:bg-sky-50')}><Icon size={14}/>{title}</button>)}
        </nav>

        {aba === 'cabecalho' && <section className={panel}>
          <h2 className="border-b border-slate-200 px-3 py-2 text-sm font-bold"><span className="mr-2 border-l-4 border-[#2D8DB8] pl-2">Cabeçalho Controlado do Documento (Atualizado no Salvamento)</span></h2>
          <div className="space-y-2 p-3">
            <div className="grid gap-2 lg:grid-cols-[160px_minmax(260px,1.6fr)_170px_130px_190px]">
              <label className={label}>Código IT *<input className={input} required maxLength={50} value={codigo} onChange={event => setCodigo(event.target.value)} placeholder="IT-IJ-001"/></label>
              <label className={label}>Título do Documento *<input className={input} required maxLength={255} value={titulo} onChange={event => setTitulo(event.target.value)} placeholder="Separação e expedição de pedidos"/></label>
              <label className={label}>Departamento *<select className={input} required value={departamento} onChange={event => setDepartamento(event.target.value)}>{['QUALIDADE','INJETADOS','EXPEDIÇÃO','ENGENHARIA','PRODUÇÃO','PCP','COMERCIAL','MANUTENÇÃO'].map(item => <option key={item} value={item}>{item}</option>)}</select></label>
              <div className={label}>Status<span className="inline-flex h-[34px] items-center justify-center gap-2 rounded-full bg-emerald-100 px-2 text-[10px] font-bold text-emerald-700"><span className="h-2 w-2 rounded-full bg-emerald-600"/>{statusLabel}</span></div>
              <label className={label}>Unidade<input className={input} value={empresaNome} readOnly/></label>
            </div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
              <label className={label}>Revisão Atual (Auto)<input className={input} readOnly value={revisao ? `${String(revisao).padStart(2, '0')} → ${String(revisao + 1).padStart(2, '0')} ao salvar` : '00 → 01 ao salvar'}/></label>
              <label className={label}>Data da Revisão (Auto)<input className={input} readOnly value={data ? dataBr(data) : 'Gerada ao salvar'}/></label>
              <label className={label}>Vigência *<input className={input} readOnly value="Após aprovação do SGQ"/></label>
              <label className={label}>Próxima Revisão / Validade (Auto)<input className={input} readOnly value="Definida na homologação"/></label>
              <label className={label}>Frequência de Treinamento<input className={input} readOnly value="Definida pelo procedimento vigente" title="Consultar o procedimento vigente"/></label>
            </div>
            <label className={label}>Motivo da alteração<textarea maxLength={1000} value={motivoAlteracao} onChange={event => setMotivoAlteracao(event.target.value)} className="min-h-[68px] w-full rounded-[2px] border border-slate-300 bg-white p-2 text-xs font-normal normal-case outline-none focus:border-[#2D8DB8]" placeholder="Descreva o motivo desta emissão ou revisão."/></label>
            <div className="grid gap-2 md:grid-cols-3">
              <label className={label}>Elaborado por<input className={input} readOnly value={historico[0]?.responsavel || 'Usuário autenticado · Qualidade'}/></label>
              <label className={label}>Revisado por<input className={input} readOnly value="Definido no fluxo de aprovação SGQ"/></label>
              <label className={label}>Aprovado por<input className={input} readOnly value={status === 'VIGENTE' ? 'Homologado no fluxo SGQ' : 'Pendente de aprovação'}/></label>
            </div>
          </div>
        </section>}

        {(aba === 'cabecalho' || aba === 'conteudo') && editorConteudo}

        {aba === 'anexos' && <section className={panel + ' space-y-3 p-3'}>
          <h2 className="border-l-4 border-[#2D8DB8] pl-2 text-sm font-bold">Fluxograma, logotipo e evidências controladas</h2>
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-[2px] border border-slate-200 p-3"><h3 className="text-xs font-bold">Logotipo do documento</h3><div className="mt-2 flex items-center gap-3">{logoUrl ? <img src={logoUrl} alt="Logotipo do documento" className="h-14 max-w-36 object-contain"/> : <span className="grid h-14 w-24 place-items-center bg-slate-100 text-[10px] text-slate-500">Sem logotipo</span>}<label className={btn + ' cursor-pointer'}><ImageUp size={13}/>Enviar logotipo<input hidden type="file" accept="image/png,image/jpeg,image/svg+xml" onChange={event => void upload(event, 'logo')}/></label></div></div>
            <div className="rounded-[2px] border border-slate-200 p-3"><h3 className="text-xs font-bold">Fluxograma / evidência</h3><p className="mt-2 truncate text-xs">{nomeAnexo || 'Nenhum arquivo anexado'}</p><div className="mt-2 flex gap-2"><label className={btn + ' cursor-pointer'}><Upload size={13}/>Anexar arquivo<input hidden type="file" accept=".pdf,image/*" onChange={event => void upload(event, 'fluxograma')}/></label>{anexoUrl && <a className={btn} href={anexoUrl} target="_blank" rel="noreferrer">Abrir anexo</a>}</div></div>
          </div>
          <p className="text-[10px] text-slate-500">Arquivos de até 20 MB. O objeto fica no bucket privado, na pasta da empresa, e é vinculado à revisão ao salvar.</p>
          <button type="button" className={btn} onClick={() => void gravarCopia()} disabled={busy || gerando}><FolderSync size={13}/>{gerando ? 'Gerando cópia…' : 'Gerar cópia local em Word'}</button>
        </section>}

        {aba === 'aprovacao' && <section className={panel + ' space-y-3 p-3'}>
          <h2 className="border-l-4 border-[#2D8DB8] pl-2 text-sm font-bold">Assinaturas & Aprovação</h2>
          <div className="grid gap-2 md:grid-cols-3">
            <div className="rounded-[2px] border border-slate-200 p-3 text-xs"><span className="block text-[9px] font-bold uppercase text-slate-500">Elaborado por</span><strong>{historico[0]?.responsavel || 'Registrado pelo fluxo de revisão ao salvar'}</strong></div>
            <div className="rounded-[2px] border border-slate-200 p-3 text-xs"><span className="block text-[9px] font-bold uppercase text-slate-500">Revisão</span><strong>{status === 'VIGENTE' ? 'Revisão vigente ' + revisao : 'Em análise · aguardando revisão'}</strong></div>
            <div className="rounded-[2px] border border-slate-200 p-3 text-xs"><span className="block text-[9px] font-bold uppercase text-slate-500">Aprovação</span><strong>{status === 'VIGENTE' ? 'Liberada no fluxo SGQ' : 'Pendente no fluxo de aprovação SGQ'}</strong></div>
          </div>
          <p className="text-xs text-slate-600">A aprovação e a vigência são controladas pela trilha oficial do GED. Salvar cria uma revisão em análise e preserva a vigente anterior até a aprovação.</p>
          {!anexo && <p role="alert" className="rounded-[2px] border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">A ativação da revisão exige o arquivo original vinculado ao GED. Anexe o documento na aba “Anexos” antes de solicitar a aprovação.</p>}
          <button type="button" className={btn} onClick={() => setAba('revisao')}><History size={13}/>Ver histórico de revisão</button>
        </section>}

        {(aba === 'cabecalho' || aba === 'revisao') && tabelaRevisoes}
      </form>

      <footer className="no-print fixed inset-x-0 bottom-0 z-20 border-t border-slate-300 bg-white/95 px-4 py-2 shadow-[0_-2px_8px_rgba(15,23,42,0.05)] backdrop-blur">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-2">
          <Link to="/pageprincipal/qualidade/lista-mestre" className={btn + ' rounded-full bg-slate-100 px-4'}><ArrowLeft size={14}/>Voltar à Lista Mestra</Link>
          <div className="flex flex-wrap gap-1.5">
            <button type="button" className={btn} onClick={() => void emitirRelatorioIT()}><Printer size={14}/>Imprimir IT (A4 Padrão ISO)</button>
            <label className={btn + ' cursor-pointer'}><Paperclip size={14}/>Anexar Evidência<input hidden type="file" accept=".pdf,image/*" onChange={event => void upload(event, 'fluxograma')}/></label>
            <button type="button" className={btn} onClick={duplicarDocumento}><Copy size={14}/>Duplicar</button>
            <button type="button" className={btn} onClick={() => void gravarCopia()} disabled={busy || gerando}><FolderSync size={14}/>Cópia local</button>
            <button type="submit" form="editor-it-form" className={primary} disabled={busy}><Check size={14}/>{busy ? 'Salvando…' : 'Salvar e Gerar Nova Revisão'}</button>
          </div>
        </div>
      </footer>

      <section className="print-only hidden bg-white p-8 text-slate-900">
        <table className="w-full border-collapse border-2 border-slate-900 text-xs"><tbody>
          <tr><th className="bg-slate-100 p-3">SYSNQRA ERP INDUSTRIAL · {empresaNome}</th><th className="p-3">Documento controlado ISO 9001</th></tr>
          <tr><td className="border p-2">Código IT: {codigo}</td><td className="border p-2">Revisão: {revisao || 'Nova'}</td></tr>
          <tr><td className="border p-2">Título: {titulo}</td><td className="border p-2">Departamento: {departamento}</td></tr>
          <tr><td className="border p-2">Data de revisão: {dataBr(data)}</td><td className="border p-2">Status / vigência: {statusLabel} / {status === 'VIGENTE' ? dataBr(data) : 'Após aprovação do SGQ'}</td></tr>
        </tbody></table>
        {secaoLabels.map(([key, title]) => <section key={key} className="mt-4 break-inside-avoid"><h2 className="border-b-2 border-[#123B50] pb-1 text-sm font-bold">{title}</h2><p className="whitespace-pre-wrap text-sm">{secoes[key] || 'Não preenchido'}</p></section>)}
        {anexoUrl && <p className="mt-4 text-xs">Fluxograma/anexo: {nomeAnexo}</p>}
        <table className="mt-12 w-full text-center text-xs"><tbody><tr><td className="border-t border-black p-4">Elaborado por</td><td className="border-t border-black p-4">Revisado por</td><td className="border-t border-black p-4">Aprovado por</td></tr></tbody></table>
      </section>
      <style>{`.sgq-quality-screen button{min-height:34px}.sgq-quality-screen input,.sgq-quality-screen select,.sgq-quality-screen textarea{font-size:12px}.sgq-quality-screen input,.sgq-quality-screen select{min-height:34px}.sgq-revision-table thead th{background:#123B50!important;color:#fff!important;font-size:10px!important}.sgq-revision-table td{font-size:11px!important}@media print{.no-print,nav,aside,button,input{display:none!important}.print-only{display:block!important}.print-only section{break-inside:avoid}.print-only table{break-inside:avoid}main{padding:0!important}}`}</style>
    </main>
  )
}