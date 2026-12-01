/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO: 2026-12-01
 * @REVISAO: REV-SGQ-DIFF-20261201-01
 * @ESCOPO: comparação rastreável de duas revisões do GED.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, CircleHelp, FileDown, GitCompareArrows, RefreshCw, X } from 'lucide-react'
import { jsPDF } from 'jspdf'
import { supabase } from '../../lib/supabaseClient'
import { fetchAllPages } from '../../lib/supabasePagination'

type Revision = {
  id: string; empresa_id: string; codigo_documento: string; titulo_documento: string
  departamento: string; revisao: number; status: string; conteudo_texto: string
  motivo_alteracao: string | null; criado_em: string
}
type DiffKind = 'same' | 'added' | 'removed' | 'changed'
type DiffRow = { kind: DiffKind; oldLine: number | null; newLine: number | null; oldText: string; newText: string }

function buildDiff(oldText: string, newText: string): DiffRow[] {
  const a=oldText.replace(/\r\n/g,'\n').split('\n')
  const b=newText.replace(/\r\n/g,'\n').split('\n')
  if(a.length*b.length>350000) {
    const rows:DiffRow[]=[]
    a.forEach((line,i)=>rows.push({kind:'removed',oldLine:i+1,newLine:null,oldText:line,newText:''}))
    b.forEach((line,i)=>rows.push({kind:'added',oldLine:null,newLine:i+1,oldText:'',newText:line}))
    return rows
  }
  const dp=Array.from({length:a.length+1},()=>new Uint32Array(b.length+1))
  for(let i=a.length-1;i>=0;i--) for(let j=b.length-1;j>=0;j--) dp[i][j]=a[i]===b[j]?dp[i+1][j+1]+1:Math.max(dp[i+1][j],dp[i][j+1])
  const rows:DiffRow[]=[];let i=0,j=0
  while(i<a.length||j<b.length){
    if(i<a.length&&j<b.length&&a[i]===b[j]){rows.push({kind:'same',oldLine:i+1,newLine:j+1,oldText:a[i],newText:b[j]});i++;j++}
    else if(i<a.length&&(j>=b.length||dp[i+1][j]>=dp[i][j+1])){rows.push({kind:'removed',oldLine:i+1,newLine:null,oldText:a[i],newText:''});i++}
    else{rows.push({kind:'added',oldLine:null,newLine:j+1,oldText:'',newText:b[j]});j++}
  }
  for(let k=0;k<rows.length-1;k++) if(rows[k].kind==='removed'&&rows[k+1].kind==='added'){rows[k].kind='changed';rows[k+1].kind='changed';k++}
  return rows
}
const fmtDate=(v:string)=>new Date(v).toLocaleString('pt-BR')
const kindLabel:Record<DiffKind,string>={same:'Sem alteração',added:'Adicionado',removed:'Removido',changed:'Alterado'}

export default function ComparadorRevisoes() {
  const [empresaId,setEmpresaId]=useState('')
  const [revisions,setRevisions]=useState<Revision[]>([])
  const [loading,setLoading]=useState(true)
  const [saving,setSaving]=useState(false)
  const [error,setError]=useState('')
  const [notice,setNotice]=useState('')
  const [selectedCode,setSelectedCode]=useState('')
  const [oldId,setOldId]=useState('')
  const [newId,setNewId]=useState('')
  const [onlyChanges,setOnlyChanges]=useState(false)
  const [view,setView]=useState<'side'|'unified'>('side')
  const [reason,setReason]=useState('')
  const [activeChange,setActiveChange]=useState(0)
  const [helpOpen,setHelpOpen]=useState(false)

  const load=useCallback(async()=>{
    setLoading(true);setError('');setNotice('')
    try{
      const company=await supabase.rpc('erp_current_empresa_id')
      if(company.error||typeof company.data!=='string'||!company.data)throw company.error??new Error('Empresa da sessão não identificada.')
      setEmpresaId(company.data)
      const rows=await fetchAllPages<Revision>((from:number,to:number)=>supabase.from('erp_qualidade_documentos_revisoes').select('id,empresa_id,codigo_documento,titulo_documento,departamento,revisao,status,conteudo_texto,motivo_alteracao,criado_em',{count:'exact'}).eq('empresa_id',company.data).order('codigo_documento').order('revisao',{ascending:false}).range(from,to))
      setRevisions(rows)
      const codes=Array.from(new Set(rows.map(r=>r.codigo_documento)))
      setSelectedCode(current=>codes.includes(current)?current:codes[0]??'')
    }catch(e){setError(e instanceof Error?e.message:'Falha ao carregar revisões do GED.')}
    finally{setLoading(false)}
  },[])
  useEffect(()=>{void load()},[load])

  const codes=useMemo(()=>Array.from(new Set(revisions.map(r=>r.codigo_documento))).sort(),[revisions])
  const codeRevisions=useMemo(()=>revisions.filter(r=>r.codigo_documento===selectedCode).sort((a,b)=>b.revisao-a.revisao),[revisions,selectedCode])
  useEffect(()=>{
    if(codeRevisions.length>=2){setOldId(codeRevisions[1].id);setNewId(codeRevisions[0].id)}
    else if(codeRevisions.length===1){setOldId('');setNewId(codeRevisions[0].id)}
    else{setOldId('');setNewId('')}
    setActiveChange(0);setReason('')
  },[selectedCode,codeRevisions])
  const oldRevision=revisions.find(r=>r.id===oldId)??null
  const newRevision=revisions.find(r=>r.id===newId)??null
  const rows=useMemo(()=>oldRevision&&newRevision?buildDiff(oldRevision.conteudo_texto,newRevision.conteudo_texto):[],[oldRevision,newRevision])
  const visibleRows=useMemo(()=>onlyChanges?rows.filter(r=>r.kind!=='same'):rows,[rows,onlyChanges])
  const changedIndexes=useMemo(()=>visibleRows.map((r,i)=>r.kind!=='same'?i:-1).filter(i=>i>=0),[visibleRows])
  const counts=useMemo(()=>({added:rows.filter(r=>r.kind==='added').length,removed:rows.filter(r=>r.kind==='removed').length,changed:rows.filter(r=>r.kind==='changed').length}),[rows])

  const jump=(direction:number)=>{
    if(!changedIndexes.length)return
    const next=Math.max(0,Math.min(changedIndexes.length-1,activeChange+direction))
    setActiveChange(next)
    const rowIndex=changedIndexes[next]
    document.getElementById('qms-diff-row-'+rowIndex)?.scrollIntoView({behavior:'smooth',block:'center'})
  }

  async function exportEvidence(){
    if(!oldRevision||!newRevision)return
    if(reason.trim().length<5){setError('Informe a justificativa da comparação (mínimo de 5 caracteres).');return}
    setSaving(true);setError('');setNotice('')
    try{
      const auth=await supabase.auth.getUser()
      const user=auth.data.user?await supabase.from('erp_usuarios').select('id').eq('auth_user_id',auth.data.user.id).eq('empresa_id',empresaId).maybeSingle():{data:null}
      const audit=await supabase.from('erp_qms_comparacoes_revisao').insert({empresa_id:empresaId,revisao_anterior_id:oldRevision.id,revisao_nova_id:newRevision.id,justificativa:reason.trim(),criado_por:user.data?.id??null}).select('id').single()
      if(audit.error)throw audit.error
      const pdf=new jsPDF({unit:'pt',format:'a4'})
      const width=pdf.internal.pageSize.getWidth()
      let y=42
      pdf.setFont('helvetica','bold');pdf.setFontSize(16);pdf.text('SYSNQRA ERP INDUSTRIAL — EVIDÊNCIA DE COMPARAÇÃO',40,y);y+=28
      pdf.setFont('helvetica','normal');pdf.setFontSize(10)
      const meta=[
        'Documento: '+newRevision.codigo_documento+' — '+newRevision.titulo_documento,
        'Revisão anterior: '+oldRevision.revisao+' ('+oldRevision.status+')',
        'Revisão comparada: '+newRevision.revisao+' ('+newRevision.status+')',
        'Gerado em: '+new Date().toLocaleString('pt-BR'),
        'Justificativa: '+reason.trim(),
        'Resumo: '+counts.added+' adição(ões), '+counts.removed+' remoção(ões), '+counts.changed+' alteração(ões).'
      ]
      for(const line of meta){const wrapped=pdf.splitTextToSize(line,width-80);pdf.text(wrapped,40,y);y+=wrapped.length*13+5}
      y+=10
      for(const item of rows.filter(r=>r.kind!=='same')){
        const prefix=item.kind==='added'?'+ ':item.kind==='removed'?'- ':'~ '
        const text=prefix+(item.kind==='removed'?item.oldText:item.newText||item.oldText)
        const wrapped=pdf.splitTextToSize(text,width-80)
        if(y+wrapped.length*12>pdf.internal.pageSize.getHeight()-40){pdf.addPage();y=42}
        if(item.kind==='added')pdf.setTextColor(32,122,83)
        else if(item.kind==='removed')pdf.setTextColor(180,35,24)
        else pdf.setTextColor(145,95,0)
        pdf.text(wrapped,40,y);y+=wrapped.length*12+3
      }
      pdf.save('SYSNQRA-DIFF-'+newRevision.codigo_documento+'-R'+oldRevision.revisao+'-R'+newRevision.revisao+'.pdf')
      setNotice('Comparação registrada na trilha de auditoria e PDF gerado.')
    }catch(e){setError(e instanceof Error?e.message:'Falha ao registrar ou exportar a comparação.')}
    finally{setSaving(false)}
  }

  return <main className="qms-diff-page">
    <header className="qms-diff-header"><div><span>SGQ • GED • CONTROLE DE REVISÕES</span><h1>Comparador Diff entre revisões</h1><p>Compare o conteúdo real de duas revisões do mesmo documento e registre a justificativa.</p></div><div className="qms-diff-actions"><button className="qms-diff-btn qms-diff-btn--light" onClick={()=>setHelpOpen(true)} type="button"><CircleHelp size={14}/> Ajuda</button><button className="qms-diff-btn qms-diff-btn--light" onClick={()=>void load()} type="button" disabled={loading}><RefreshCw size={14}/> Atualizar</button><button className="qms-diff-btn qms-diff-btn--primary" onClick={()=>void exportEvidence()} type="button" disabled={saving||!oldRevision||!newRevision}><FileDown size={14}/> Exportar evidência PDF</button></div></header>
    <section className="qms-diff-filters">
      <label>Documento controlado<select value={selectedCode} onChange={e=>setSelectedCode(e.target.value)}><option value="">Selecione</option>{codes.map(code=><option key={code} value={code}>{code} — {revisions.find(r=>r.codigo_documento===code)?.titulo_documento}</option>)}</select></label>
      <label>Revisão anterior<select value={oldId} onChange={e=>setOldId(e.target.value)}><option value="">Selecione</option>{codeRevisions.map(r=><option key={r.id} value={r.id}>R{r.revisao} • {r.status}</option>)}</select></label>
      <label>Revisão comparada<select value={newId} onChange={e=>setNewId(e.target.value)}><option value="">Selecione</option>{codeRevisions.map(r=><option key={r.id} value={r.id}>R{r.revisao} • {r.status}</option>)}</select></label>
      <label className="qms-diff-toggle"><input type="checkbox" checked={onlyChanges} onChange={e=>setOnlyChanges(e.target.checked)}/> Somente alterações</label>
    </section>
    {error&&<div className="qms-diff-alert qms-diff-alert--error">{error}</div>}{notice&&<div className="qms-diff-alert qms-diff-alert--success">{notice}</div>}
    <section className="qms-diff-summary"><article><small>Adições</small><strong className="added-text">+{counts.added}</strong></article><article><small>Remoções</small><strong className="removed-text">−{counts.removed}</strong></article><article><small>Alterações</small><strong className="changed-text">~{counts.changed}</strong></article><article><small>Linhas comparadas</small><strong>{rows.length}</strong></article></section>
    <section className="qms-diff-toolbar"><div><strong>{newRevision?.codigo_documento??'—'} {newRevision?('• R'+newRevision.revisao):''}</strong><small>{newRevision?.titulo_documento??'Selecione as revisões para iniciar a comparação.'}</small></div><div className="qms-diff-view"><button type="button" className={view==='side'?'active':''} onClick={()=>setView('side')}>Lado a lado</button><button type="button" className={view==='unified'?'active':''} onClick={()=>setView('unified')}>Unificado</button></div><div className="qms-diff-nav"><button type="button" onClick={()=>jump(-1)} disabled={!changedIndexes.length}><ArrowUp size={14}/> Anterior</button><span>{changedIndexes.length?activeChange+1:0} / {changedIndexes.length}</span><button type="button" onClick={()=>jump(1)} disabled={!changedIndexes.length}>Próxima <ArrowDown size={14}/></button></div></section>
    <section className="qms-diff-content">
      {loading?<div className="qms-diff-empty">Carregando revisões do GED…</div>:!oldRevision||!newRevision?<div className="qms-diff-empty">Selecione duas revisões do mesmo documento. É necessário haver duas revisões registradas para comparar.</div>:view==='side'?<div className="qms-diff-columns"><div><h2>Anterior • R{oldRevision.revisao}</h2>{visibleRows.map((r,i)=><div id={'qms-diff-row-'+i} key={'o-'+i} className={'qms-diff-line qms-diff-line--'+r.kind}><span>{r.oldLine??''}</span><code>{r.oldText||' '}</code></div>)}</div><div><h2>Comparada • R{newRevision.revisao}</h2>{visibleRows.map((r,i)=><div key={'n-'+i} className={'qms-diff-line qms-diff-line--'+r.kind}><span>{r.newLine??''}</span><code>{r.newText||' '}</code></div>)}</div></div>:<div className="qms-diff-unified">{visibleRows.map((r,i)=><div id={'qms-diff-row-'+i} key={i} className={'qms-diff-line qms-diff-line--'+r.kind}><span>{r.kind==='added'?'+':r.kind==='removed'?'-':r.kind==='changed'?'~':' '}</span><code>{r.kind==='removed'?r.oldText:r.newText||r.oldText||' '}</code><small>{kindLabel[r.kind]}</small></div>)}</div>}
    </section>
    <section className="qms-diff-reason"><label>Justificativa da comparação<textarea value={reason} onChange={e=>setReason(e.target.value)} rows={3} placeholder="Registre o motivo da comparação e o contexto da análise…"/></label><small>Obrigatória para registrar a comparação e exportar a evidência.</small></section>
    {helpOpen&&<div className="qms-diff-modal-backdrop"><section className="qms-diff-modal"><header><div><h2>Ajuda • Comparador Diff</h2><p>Controle de alterações documentais do SGQ.</p></div><button type="button" onClick={()=>setHelpOpen(false)} aria-label="Fechar"><X size={16}/></button></header><p>Selecione duas revisões do mesmo código. O sistema compara o conteúdo textual persistido no GED, destaca adições em verde, remoções em vermelho e blocos alterados em amarelo.</p><p>Use “Somente alterações” para ocultar linhas iguais. Os controles Anterior/Próxima percorrem as diferenças. A justificativa fica registrada com os IDs das duas revisões antes da geração do PDF.</p><button className="qms-diff-btn qms-diff-btn--primary" type="button" onClick={()=>setHelpOpen(false)}>Fechar ajuda</button></section></div>}
    <style>{styles}</style>
  </main>
}

const styles=`
.qms-diff-page{padding:16px;background:#F4F8FA;min-height:100%;color:#173447;font:12px Inter,system-ui,sans-serif}
.qms-diff-header{display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;margin-bottom:14px}
.qms-diff-header span{font-size:9px;letter-spacing:.08em;font-weight:800;color:#0E7C86}
.qms-diff-header h1{margin:3px 0;font-size:20px;color:#0D1F2D}
.qms-diff-header p{margin:0;color:#647987;font-size:11px}
.qms-diff-actions,.qms-diff-nav,.qms-diff-view{display:flex;align-items:center;gap:8px}
.qms-diff-btn{height:36px;padding:0 12px;border:1px solid #D3E3EA;border-radius:7px;background:#fff;color:#173447;font-size:11px;font-weight:700;display:inline-flex;align-items:center;gap:6px;cursor:pointer}
.qms-diff-btn--primary{background:#0E7C86;border-color:#0E7C86;color:#fff}
.qms-diff-btn:disabled{opacity:.5;cursor:not-allowed}
.qms-diff-filters{display:grid;grid-template-columns:2fr 1fr 1fr auto;gap:10px;align-items:end;padding:12px;background:#fff;border:1px solid #D3E3EA;border-radius:9px;margin-bottom:12px}
.qms-diff-filters label,.qms-diff-reason label{display:grid;gap:5px;color:#647987;font-size:10px;font-weight:700}
.qms-diff-filters select,.qms-diff-reason textarea{height:36px;border:1px solid #CBD9E0;border-radius:7px;padding:0 9px;background:#fff;color:#173447;font:inherit;font-size:11px}
.qms-diff-toggle{display:flex!important;align-items:center;gap:7px;height:36px;white-space:nowrap}.qms-diff-toggle input{accent-color:#0E7C86}
.qms-diff-summary{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:12px}
.qms-diff-summary article{background:#fff;border:1px solid #D3E3EA;border-radius:9px;padding:10px 13px;display:flex;justify-content:space-between;align-items:center}
.qms-diff-summary small{font-size:10px;color:#647987}.qms-diff-summary strong{font-size:19px;color:#0D1F2D}
.added-text{color:#247A59!important}.removed-text{color:#B42318!important}.changed-text{color:#9A6500!important}
.qms-diff-toolbar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 13px;background:#fff;border:1px solid #D3E3EA;border-radius:9px 9px 0 0}
.qms-diff-toolbar>div:first-child{display:grid;gap:3px}.qms-diff-toolbar strong{font-size:11px;color:#0D1F2D}.qms-diff-toolbar small{font-size:9px;color:#647987}
.qms-diff-view{background:#EEF3F5;padding:3px;border-radius:7px}.qms-diff-view button,.qms-diff-nav button{border:0;background:transparent;padding:6px 9px;border-radius:5px;font-size:10px;color:#536B79;cursor:pointer;display:inline-flex;align-items:center;gap:4px}
.qms-diff-view button.active{background:#fff;color:#0E7C86;font-weight:800;box-shadow:0 1px 3px #0D1F2D18}
.qms-diff-nav span{font-size:10px;color:#647987;font-variant-numeric:tabular-nums}
.qms-diff-content{background:#fff;border:1px solid #D3E3EA;border-top:0;border-radius:0 0 9px 9px;max-height:520px;overflow:auto}
.qms-diff-columns{display:grid;grid-template-columns:1fr 1fr}.qms-diff-columns>div+div{border-left:1px solid #D3E3EA}
.qms-diff-columns h2{position:sticky;top:0;z-index:1;margin:0;padding:9px 12px;background:#EAF2F5;color:#173447;font-size:10px;border-bottom:1px solid #D3E3EA}
.qms-diff-line{display:grid;grid-template-columns:42px minmax(0,1fr);gap:8px;min-height:28px;padding:5px 9px;border-bottom:1px solid #F0F4F6;font-size:10px}
.qms-diff-line>span{color:#8A9AA4;text-align:right;font-variant-numeric:tabular-nums}.qms-diff-line code{white-space:pre-wrap;overflow-wrap:anywhere;font:10px/1.5 ui-monospace,SFMono-Regular,Consolas,monospace;color:#173447}
.qms-diff-line--added{background:#EAF7EF}.qms-diff-line--removed{background:#FCEBEC}.qms-diff-line--changed{background:#FFF6DF}
.qms-diff-unified .qms-diff-line{grid-template-columns:24px minmax(0,1fr) 100px}.qms-diff-unified small{font-size:9px;color:#647987}
.qms-diff-reason{margin-top:12px;background:#fff;border:1px solid #D3E3EA;border-radius:9px;padding:12px}
.qms-diff-reason textarea{height:auto;min-height:74px;padding:9px;resize:vertical}.qms-diff-reason>small{display:block;margin-top:6px;color:#647987;font-size:9px}
.qms-diff-alert{padding:9px 12px;border-radius:7px;margin-bottom:10px;font-size:11px}.qms-diff-alert--error{background:#FCEBEC;color:#B42318}.qms-diff-alert--success{background:#EAF7EF;color:#247A59}
.qms-diff-empty{padding:48px 18px;text-align:center;color:#647987;font-size:11px}
.qms-diff-modal-backdrop{position:fixed;inset:0;z-index:1100;background:#0D1F2D88;display:grid;place-items:center;padding:18px}
.qms-diff-modal{width:min(540px,100%);background:#fff;border-radius:12px;padding:18px;display:grid;gap:12px;box-shadow:0 18px 50px #0D1F2D33}
.qms-diff-modal header{display:flex;justify-content:space-between;align-items:flex-start}.qms-diff-modal h2{margin:0;color:#0D1F2D;font-size:16px}.qms-diff-modal header p{margin:4px 0 0;color:#647987;font-size:10px}.qms-diff-modal header button{border:0;background:transparent;color:#647987}.qms-diff-modal>p{margin:0;color:#415A69;font-size:11px;line-height:1.55;white-space:normal}
@media(max-width:900px){.qms-diff-filters{grid-template-columns:1fr 1fr}.qms-diff-toolbar{flex-wrap:wrap}.qms-diff-columns{grid-template-columns:1fr}.qms-diff-columns>div+div{border-left:0;border-top:1px solid #D3E3EA}}
@media(max-width:620px){.qms-diff-summary{grid-template-columns:1fr 1fr}.qms-diff-filters{grid-template-columns:1fr}.qms-diff-actions{width:100%;flex-wrap:wrap}.qms-diff-btn{flex:1;justify-content:center}}
`
