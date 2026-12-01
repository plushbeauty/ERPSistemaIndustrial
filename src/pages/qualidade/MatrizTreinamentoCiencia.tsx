/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO: 2026-12-01
 * @REVISAO: REV-SGQ-MATRIZ-CIENCIA-20261201-01
 * @ESCOPO: matriz individual por colaborador e revisão, convocação, treinamento e terminal de crachá.
 */
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { CircleHelp, Download, GraduationCap, Printer, RefreshCw, ShieldCheck, UserCheck, X } from 'lucide-react'
import { supabase } from '../../lib/supabaseClient'
import { fetchAllPages } from '../../lib/supabasePagination'

type Revision={id:string;codigo_documento:string;titulo_documento:string;revisao:number;status:string;departamento:string}
type Sector={id:string;codigo:string;nome:string}
type MatrixRow={ciencia_id:string;revisao_id:string;codigo_documento:string;titulo_documento:string;revisao:number;funcionario_id:string;funcionario_nome:string;matricula:string|null;setor_id:string;setor_nome:string;status:string;prazo_leitura:string|null;lida_em:string|null;treinamento_ok:boolean}
type Employee={id:string;nome:string;matricula:string|null}
type AttendanceDraft={employeeId:string;nome:string;matricula:string|null;presente:boolean}
const dateToday=()=>new Date().toISOString().slice(0,10)
const dateLabel=(v:string|null)=>v?new Date(v.length===10?v+'T12:00:00':v).toLocaleString('pt-BR'):'—'
const statusNames:Record<string,string>={LIDA:'Ciência registrada',PENDENTE:'Pendente',ATRASADA:'Fora do prazo',CANCELADA:'Cancelada'}
const statusClass=(v:string)=>v==='LIDA'?'ok':v==='ATRASADA'?'late':v==='CANCELADA'?'off':'pending'

export default function MatrizTreinamentoCiencia(){
 const [empresaId,setEmpresaId]=useState('')
 const [revisions,setRevisions]=useState<Revision[]>([])
 const [sectors,setSectors]=useState<Sector[]>([])
 const [rows,setRows]=useState<MatrixRow[]>([])
 const [revisionFilter,setRevisionFilter]=useState('')
 const [sectorFilter,setSectorFilter]=useState('')
 const [statusFilter,setStatusFilter]=useState('')
 const [loading,setLoading]=useState(true)
 const [saving,setSaving]=useState(false)
 const [error,setError]=useState('')
 const [notice,setNotice]=useState('')
 const [helpOpen,setHelpOpen]=useState(false)
 const [dispatchOpen,setDispatchOpen]=useState(false)
 const [dispatchRevision,setDispatchRevision]=useState('')
 const [dispatchSectors,setDispatchSectors]=useState<string[]>([])
 const [deadline,setDeadline]=useState('')
 const [trainingOpen,setTrainingOpen]=useState(false)
 const [trainingRevision,setTrainingRevision]=useState('')
 const [trainingSector,setTrainingSector]=useState('')
 const [trainingTitle,setTrainingTitle]=useState('')
 const [trainingDate,setTrainingDate]=useState('')
 const [trainingPlace,setTrainingPlace]=useState('')
 const [participants,setParticipants]=useState<AttendanceDraft[]>([])
 const [trainingId,setTrainingId]=useState('')
 const [terminalRow,setTerminalRow]=useState<MatrixRow|null>(null)
 const [badge,setBadge]=useState('')
 const [pin,setPin]=useState('')
 const [pinEmployee,setPinEmployee]=useState<MatrixRow|null>(null)
 const [newPin,setNewPin]=useState('')

 const loadBase=useCallback(async()=>{
  setLoading(true);setError('')
  try{
   const company=await supabase.rpc('erp_current_empresa_id')
   if(company.error||typeof company.data!=='string'||!company.data)throw company.error??new Error('Empresa da sessão não identificada.')
   setEmpresaId(company.data)
   const [revRows,sectorResult]=await Promise.all([
    fetchAllPages<Revision>((from:number,to:number)=>supabase.from('erp_qualidade_documentos_revisoes').select('id,codigo_documento,titulo_documento,revisao,status,departamento',{count:'exact'}).eq('empresa_id',company.data).in('status',['VIGENTE','ATIVA']).order('codigo_documento').order('revisao',{ascending:false}).range(from,to)),
    supabase.rpc('erp_qms_listar_setores')
   ])
   if(sectorResult.error)throw sectorResult.error
   setRevisions(revRows);setSectors((sectorResult.data??[]) as Sector[])
   setRevisionFilter(current=>revRows.some(r=>r.id===current)?current:revRows[0]?.id??'')
   setDispatchRevision(current=>revRows.some(r=>r.id===current)?current:revRows[0]?.id??'')
   setTrainingRevision(current=>revRows.some(r=>r.id===current)?current:revRows[0]?.id??'')
  }catch(e){setError(e instanceof Error?e.message:'Falha ao carregar documentos e setores.')}
  finally{setLoading(false)}
 },[])
 const loadMatrix=useCallback(async()=>{
  if(!empresaId)return
  try{
   const result=await supabase.rpc('erp_qms_listar_matriz_ciencia',{p_revisao_id:revisionFilter||null,p_setor_id:sectorFilter||null})
   if(result.error)throw result.error
   setRows((result.data??[]) as MatrixRow[])
  }catch(e){setError(e instanceof Error?e.message:'Falha ao carregar a matriz individual.')}
 },[empresaId,revisionFilter,sectorFilter])
 useEffect(()=>{void loadBase()},[loadBase])
 useEffect(()=>{void loadMatrix()},[loadMatrix])

 const filtered=useMemo(()=>rows.filter(r=>!statusFilter||r.status===statusFilter),[rows,statusFilter])
 const requiredDocs=new Set(rows.map(r=>r.revisao_id)).size
 const trained=new Set(rows.filter(r=>r.treinamento_ok).map(r=>r.funcionario_id)).size
 const pending=rows.filter(r=>r.status==='PENDENTE').length
 const overdue=rows.filter(r=>r.status==='ATRASADA').length
 const selectedRevision=revisions.find(r=>r.id===revisionFilter)
 const dispatchableRevisions=revisions.filter(r=>r.status==='VIGENTE'||r.status==='ATIVA')

 async function dispatchBatch(event:FormEvent){
  event.preventDefault()
  if(!dispatchRevision||dispatchSectors.length===0||!deadline){setError('Selecione a revisão, os setores e o prazo de leitura.');return}
  setSaving(true);setError('');setNotice('')
  try{
   const result=await supabase.rpc('erp_qms_distribuir_ciencia',{p_revisao_id:dispatchRevision,p_setores:dispatchSectors,p_prazo:deadline})
   if(result.error)throw result.error
   setNotice('Ciência distribuída para '+String(result.data??0)+' colaborador(es).')
   setDispatchOpen(false);setDispatchSectors([]);await loadMatrix()
  }catch(e){setError(e instanceof Error?e.message:'Falha ao distribuir a ciência.')}
  finally{setSaving(false)}
 }

 async function loadParticipants(setorId:string){
  setTrainingSector(setorId)
  setParticipants([])
  if(!setorId)return
  const result=await supabase.rpc('erp_qms_listar_funcionarios_setor',{p_setor_id:setorId})
  if(result.error){setError(result.error.message);return}
  setParticipants(((result.data??[]) as Employee[]).map(p=>({employeeId:p.id,nome:p.nome,matricula:p.matricula,presente:false})))
 }

 async function createTraining(event:FormEvent){
  event.preventDefault()
  if(!trainingRevision||!trainingSector||!trainingTitle.trim()||!trainingDate){setError('Preencha revisão, setor, título e data do treinamento.');return}
  setSaving(true);setError('')
  try{
   const auth=await supabase.auth.getUser()
   const user=auth.data.user?await supabase.from('erp_usuarios').select('id').eq('auth_user_id',auth.data.user.id).eq('empresa_id',empresaId).maybeSingle():{data:null}
   const created=await supabase.from('erp_qms_treinamentos').insert({
    empresa_id:empresaId,revisao_id:trainingRevision,setor_id:trainingSector,titulo:trainingTitle.trim(),
    data_treinamento:new Date(trainingDate).toISOString(),local:trainingPlace.trim()||null,
    instrutor_id:user.data?.id??null,created_by:user.data?.id??null,status:'AGENDADO'
   }).select('id').single()
   if(created.error)throw created.error
   const trainingParticipants=await supabase.rpc('erp_qms_listar_funcionarios_setor',{p_setor_id:trainingSector})
   if(trainingParticipants.error)throw trainingParticipants.error
   const draft=((trainingParticipants.data??[]) as Employee[]).map(p=>({employeeId:p.id,nome:p.nome,matricula:p.matricula,presente:false}))
   setParticipants(draft);setTrainingId(created.data.id)
   if(draft.length){
    const initial=draft.map(p=>({empresa_id:empresaId,treinamento_id:created.data.id,funcionario_id:p.employeeId,presente:false}))
    const insert=await supabase.from('erp_qms_treinamento_presencas').upsert(initial,{onConflict:'empresa_id,treinamento_id,funcionario_id'})
    if(insert.error)throw insert.error
   }
   setNotice('Treinamento criado. Marque a presença dos colaboradores e finalize a lista.')
  }catch(e){setError(e instanceof Error?e.message:'Falha ao criar o treinamento.')}
  finally{setSaving(false)}
 }

 async function saveAttendance(){
  if(!trainingId)return
  setSaving(true);setError('')
  try{
   const auth=await supabase.auth.getUser()
   const user=auth.data.user?await supabase.from('erp_usuarios').select('id').eq('auth_user_id',auth.data.user.id).eq('empresa_id',empresaId).maybeSingle():{data:null}
   const payload=participants.map(p=>({empresa_id:empresaId,treinamento_id:trainingId,funcionario_id:p.employeeId,presente:p.presente,confirmada_em:p.presente?new Date().toISOString():null,confirmada_por:p.presente?(user.data?.id??null):null}))
   const saved=await supabase.from('erp_qms_treinamento_presencas').upsert(payload,{onConflict:'empresa_id,treinamento_id,funcionario_id'})
   if(saved.error)throw saved.error
   const finished=await supabase.rpc('erp_qms_finalizar_treinamento',{p_treinamento_id:trainingId})
   if(finished.error)throw finished.error
   setNotice('Presenças gravadas. '+String(finished.data??0)+' ciência(s) confirmada(s) pelo treinamento.')
   setTrainingId('');setTrainingOpen(false);await loadMatrix()
  }catch(e){setError(e instanceof Error?e.message:'Falha ao salvar a lista de presença.')}
  finally{setSaving(false)}
 }

 async function confirmTerminal(event:FormEvent){
  event.preventDefault();if(!terminalRow)return
  setSaving(true);setError('')
  try{
   const result=await supabase.rpc('erp_qms_confirmar_ciencia_cracha',{p_ciencia_id:terminalRow.ciencia_id,p_cracha:badge.trim(),p_pin:pin})
   if(result.error)throw result.error
   if(!result.data?.ok)throw new Error(result.data?.mensagem||'Não foi possível confirmar a ciência.')
   setNotice('Ciência confirmada no terminal em '+new Date(result.data.confirmada_em).toLocaleString('pt-BR'))
   setTerminalRow(null);setBadge('');setPin('');await loadMatrix()
  }catch(e){setError(e instanceof Error?e.message:'Falha na confirmação por crachá.')}
  finally{setSaving(false)}
 }

 async function provisionPin(event:FormEvent){
  event.preventDefault();if(!pinEmployee)return
  setSaving(true);setError('')
  try{
   const result=await supabase.rpc('erp_qms_definir_pin_cracha',{p_funcionario_id:pinEmployee.funcionario_id,p_pin:newPin})
   if(result.error)throw result.error
   setNotice('PIN de ciência provisionado com hash seguro; nenhum PIN foi armazenado em texto puro.')
   setPinEmployee(null);setNewPin('')
  }catch(e){setError(e instanceof Error?e.message:'Falha ao provisionar PIN.')}
  finally{setSaving(false)}
 }

 function exportCsv(){
  const header=['Colaborador','Matrícula','Setor','Documento','Revisão','Ciência','Treinamento','Prazo','Lida em']
  const lines=filtered.map(r=>[r.funcionario_nome,r.matricula??'',r.setor_nome,r.codigo_documento,r.revisao,statusNames[r.status]??r.status,r.treinamento_ok?'Treinado':'Não registrado',r.prazo_leitura??'',r.lida_em??''])
  const csv=[header,...lines].map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(';')).join('\r\n')
  const blob=new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'})
  const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='SYSNQRA-matriz-ciencia.csv';a.click();URL.revokeObjectURL(url)
 }

 return <main className="qms-matrix-page">
  <header className="qms-matrix-header"><div><span>SGQ • ISO 9001:2015 • 7.2 / 7.3</span><h1>Matriz de Treinamento e Ciência</h1><p>Leitura obrigatória e treinamento individual vinculados à revisão exata do documento.</p></div><div className="qms-matrix-actions"><button type="button" className="qms-matrix-btn qms-matrix-btn--light" onClick={()=>setHelpOpen(true)}><CircleHelp size={14}/> Ajuda</button><button type="button" className="qms-matrix-btn qms-matrix-btn--light" onClick={exportCsv}><Download size={14}/> Exportar</button><button type="button" className="qms-matrix-btn qms-matrix-btn--light" onClick={()=>void loadMatrix()}><RefreshCw size={14}/> Atualizar</button><button type="button" className="qms-matrix-btn qms-matrix-btn--primary" onClick={()=>setDispatchOpen(true)}><UserCheck size={14}/> Convocar lote</button></div></header>
  <section className="qms-matrix-filters"><label>Documento / revisão<select value={revisionFilter} onChange={e=>setRevisionFilter(e.target.value)}><option value="">Todos os documentos</option>{revisions.map(r=><option key={r.id} value={r.id}>{r.codigo_documento} • R{r.revisao} — {r.titulo_documento}</option>)}</select></label><label>Setor<select value={sectorFilter} onChange={e=>setSectorFilter(e.target.value)}><option value="">Todos os setores</option>{sectors.map(s=><option key={s.id} value={s.id}>{s.nome}</option>)}</select></label><label>Situação<select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}><option value="">Todas</option><option value="LIDA">Ciência registrada</option><option value="PENDENTE">Pendente</option><option value="ATRASADA">Fora do prazo</option></select></label></section>
  <section className="qms-matrix-kpis"><article><span>DOCUMENTOS OBRIGATÓRIOS</span><strong>{requiredDocs}</strong><small>Revisões com distribuição individual</small></article><article><span>COLABORADORES TREINADOS</span><strong>{trained}</strong><small>Presença concluída por revisão</small></article><article><span>CIÊNCIAS PENDENTES</span><strong>{pending}</strong><small>Aguardando leitura/confirmacão</small></article><article><span>FORA DO PRAZO</span><strong>{overdue}</strong><small>Prazo de leitura ultrapassado</small></article></section>
  {error&&<div className="qms-matrix-alert qms-matrix-alert--error">{error}</div>}{notice&&<div className="qms-matrix-alert qms-matrix-alert--success">{notice}</div>}
  <section className="qms-matrix-table-panel"><div className="qms-matrix-panel-head"><div><h2>Matriz individual por colaborador</h2><p>{selectedRevision?selectedRevision.codigo_documento+' • R'+selectedRevision.revisao:'Visão consolidada de todas as revisões distribuídas'}</p></div><span>{filtered.length} registro(s)</span></div>
   {loading?<div className="qms-matrix-empty">Carregando colaboradores e revisões…</div>:<div className="qms-matrix-table-wrap"><table><thead><tr><th>Colaborador / setor</th><th>Documento</th><th>Revisão</th><th>Ciência</th><th>Treinamento</th><th>Prazo</th><th>Confirmação</th><th>Ações</th></tr></thead><tbody>
    {filtered.map(r=><tr key={r.ciencia_id}><td><strong>{r.funcionario_nome}</strong><small>{r.matricula||'Sem matrícula'} • {r.setor_nome}</small></td><td>{r.codigo_documento}<small>{r.titulo_documento}</small></td><td>R{r.revisao}</td><td><span className={'qms-matrix-status qms-matrix-status--'+statusClass(r.status)}>{statusNames[r.status]??r.status}</span></td><td>{r.treinamento_ok?<span className="qms-matrix-status qms-matrix-status--ok">Treinado</span>:<span className="qms-matrix-status qms-matrix-status--pending">Sem presença</span>}</td><td>{dateLabel(r.prazo_leitura)}</td><td>{dateLabel(r.lida_em)}</td><td><button className="qms-matrix-mini" type="button" disabled={r.status==='LIDA'} onClick={()=>{setTerminalRow(r);setBadge('');setPin('')}}>Terminal</button><button className="qms-matrix-mini" type="button" onClick={()=>{setPinEmployee(r);setNewPin('')}}>PIN</button></td></tr>)}
    {!filtered.length&&<tr><td colSpan={8} className="qms-matrix-empty">Nenhum registro individual encontrado. Publique uma revisão vigente e use “Convocar lote” para distribuir a ciência por setor.</td></tr>}
   </tbody></table></div>}
  </section>
  <section className="qms-matrix-footer"><span><ShieldCheck size={14}/> Evidência vinculada à empresa, colaborador, documento e revisão.</span><button type="button" className="qms-matrix-btn qms-matrix-btn--primary" onClick={()=>{setTrainingOpen(true);setTrainingId('');setParticipants([])}}><GraduationCap size={14}/> Registrar treinamento / presença</button></section>

  {dispatchOpen&&<div className="qms-matrix-backdrop"><form className="qms-matrix-modal" onSubmit={dispatchBatch}><div className="qms-matrix-modal-head"><div><h2>Convocar ciência por setor</h2><p>Cria pendências individuais para cada colaborador ativo do setor.</p></div><button type="button" onClick={()=>setDispatchOpen(false)} aria-label="Fechar"><X size={16}/></button></div><label>Revisão vigente<select value={dispatchRevision} onChange={e=>setDispatchRevision(e.target.value)} required><option value="">Selecione</option>{dispatchableRevisions.map(r=><option key={r.id} value={r.id}>{r.codigo_documento} • R{r.revisao} — {r.titulo_documento}</option>)}</select></label><label>Prazo para leitura<input type="date" min={dateToday()} value={deadline} onChange={e=>setDeadline(e.target.value)} required/></label><div className="qms-matrix-sector-list"><strong>Setores convocados</strong>{sectors.map(s=><label key={s.id}><input type="checkbox" checked={dispatchSectors.includes(s.id)} onChange={e=>setDispatchSectors(current=>e.target.checked?[...current,s.id]:current.filter(id=>id!==s.id))}/>{s.nome}</label>)}</div><div className="qms-matrix-modal-actions"><button className="qms-matrix-btn qms-matrix-btn--light" type="button" onClick={()=>setDispatchOpen(false)}>Cancelar</button><button className="qms-matrix-btn qms-matrix-btn--primary" type="submit" disabled={saving}>Distribuir ciência</button></div></form></div>}

  {trainingOpen&&<div className="qms-matrix-backdrop"><section className="qms-matrix-modal qms-matrix-modal--wide"><div className="qms-matrix-modal-head"><div><h2>Treinamento e lista de presença</h2><p>Vincule o treinamento à revisão documental e registre presença em lote.</p></div><button type="button" onClick={()=>{setTrainingOpen(false);setTrainingId('')}} aria-label="Fechar"><X size={16}/></button></div>
   {!trainingId?<form onSubmit={createTraining} className="qms-matrix-training-form"><label>Documento / revisão<select value={trainingRevision} onChange={e=>setTrainingRevision(e.target.value)} required><option value="">Selecione</option>{dispatchableRevisions.map(r=><option key={r.id} value={r.id}>{r.codigo_documento} • R{r.revisao} — {r.titulo_documento}</option>)}</select></label><label>Setor<select value={trainingSector} onChange={e=>void loadParticipants(e.target.value)} required><option value="">Selecione</option>{sectors.map(s=><option key={s.id} value={s.id}>{s.nome}</option>)}</select></label><label>Título do treinamento<input value={trainingTitle} onChange={e=>setTrainingTitle(e.target.value)} required/></label><label>Data e hora<input type="datetime-local" value={trainingDate} onChange={e=>setTrainingDate(e.target.value)} required/></label><label>Local<input value={trainingPlace} onChange={e=>setTrainingPlace(e.target.value)} placeholder="Sala / setor / terminal"/></label><small>{participants.length} colaborador(es) carregados para o setor selecionado.</small><div className="qms-matrix-modal-actions"><button className="qms-matrix-btn qms-matrix-btn--light" type="button" onClick={()=>setTrainingOpen(false)}>Cancelar</button><button className="qms-matrix-btn qms-matrix-btn--primary" type="submit" disabled={saving}>Criar lista de presença</button></div></form>:<div className="qms-matrix-attendance"><p>Marque os colaboradores presentes. Ao finalizar, as ciências desta revisão serão confirmadas para os presentes.</p><div className="qms-matrix-attendance-list">{participants.map(p=><label key={p.employeeId}><input type="checkbox" checked={p.presente} onChange={e=>setParticipants(current=>current.map(x=>x.employeeId===p.employeeId?{...x,presente:e.target.checked}:x))}/><span>{p.nome}</span><small>{p.matricula||'Sem matrícula'}</small></label>)}</div><div className="qms-matrix-modal-actions"><button className="qms-matrix-btn qms-matrix-btn--light" type="button" onClick={()=>window.print()}><Printer size={14}/> Imprimir lista</button><button className="qms-matrix-btn qms-matrix-btn--light" type="button" onClick={()=>setTrainingOpen(false)}>Fechar</button><button className="qms-matrix-btn qms-matrix-btn--primary" type="button" onClick={()=>void saveAttendance()} disabled={saving}>Salvar presença e concluir</button></div></div>}
  </section></div>}

  {terminalRow&&<div className="qms-matrix-backdrop"><form className="qms-matrix-modal" onSubmit={confirmTerminal}><div className="qms-matrix-modal-head"><div><h2>Confirmar ciência no terminal</h2><p>{terminalRow.funcionario_nome} • {terminalRow.codigo_documento} R{terminalRow.revisao}</p></div><button type="button" onClick={()=>setTerminalRow(null)} aria-label="Fechar"><X size={16}/></button></div><label>Crachá RFID<input value={badge} onChange={e=>setBadge(e.target.value)} autoFocus required/></label><label>PIN individual<input type="password" inputMode="numeric" maxLength={8} value={pin} onChange={e=>setPin(e.target.value.replace(/\D/g,''))} required/></label><small>O PIN é verificado e armazenado somente como hash no servidor. Após 5 tentativas inválidas, o crachá fica bloqueado por 15 minutos.</small><div className="qms-matrix-modal-actions"><button className="qms-matrix-btn qms-matrix-btn--light" type="button" onClick={()=>setTerminalRow(null)}>Cancelar</button><button className="qms-matrix-btn qms-matrix-btn--primary" type="submit" disabled={saving}>Confirmar ciência</button></div></form></div>}

  {pinEmployee&&<div className="qms-matrix-backdrop"><form className="qms-matrix-modal" onSubmit={provisionPin}><div className="qms-matrix-modal-head"><div><h2>Provisionar PIN de crachá</h2><p>{pinEmployee.funcionario_nome} • {pinEmployee.matricula||'Sem matrícula'}</p></div><button type="button" onClick={()=>setPinEmployee(null)} aria-label="Fechar"><X size={16}/></button></div><label>Novo PIN (6 a 8 dígitos)<input type="password" inputMode="numeric" maxLength={8} value={newPin} onChange={e=>setNewPin(e.target.value.replace(/\D/g,''))} required/></label><small>O banco grava hash bcrypt e limita tentativas. Nunca reutilize a senha de acesso ao ERP.</small><div className="qms-matrix-modal-actions"><button className="qms-matrix-btn qms-matrix-btn--light" type="button" onClick={()=>setPinEmployee(null)}>Cancelar</button><button className="qms-matrix-btn qms-matrix-btn--primary" type="submit" disabled={saving}>Salvar PIN</button></div></form></div>}

  {helpOpen&&<div className="qms-matrix-backdrop"><section className="qms-matrix-modal qms-matrix-help"><div className="qms-matrix-modal-head"><div><h2>Ajuda • Matriz de treinamento e ciência</h2><p>Leitura obrigatória dos operadores e evidência de competência.</p></div><button type="button" onClick={()=>setHelpOpen(false)} aria-label="Fechar"><X size={16}/></button></div><h3>Distribuição automática por revisão</h3><p>Quando uma revisão vigente é distribuída, o sistema cria uma pendência individual para cada colaborador ativo dos setores selecionados. A revisão antiga não substitui o registro de ciência da revisão nova.</p><h3>Terminal de máquina / crachá</h3><p>O colaborador identifica-se com crachá RFID e PIN individual. O PIN é validado no servidor com hash bcrypt; cinco tentativas inválidas bloqueiam temporariamente o crachá. Não armazene PIN em texto puro.</p><h3>Treinamento e lista de presença</h3><p>Crie uma sessão ligada à revisão exata, selecione o setor e marque presenças em lote. Ao concluir, as ciências dos presentes são confirmadas com modalidade TREINAMENTO e ficam registradas na auditoria.</p><h3>Auditoria ISO 9001</h3><p>Use os registros para demonstrar ciência, treinamento, prazo, responsável, data de confirmação e revisão documental aplicável, apoiando os itens 7.2 e 7.3 da ISO 9001:2015.</p><div className="qms-matrix-modal-actions"><button className="qms-matrix-btn qms-matrix-btn--primary" type="button" onClick={()=>setHelpOpen(false)}>Fechar ajuda</button></div></section></div>}
  <style>{styles}</style>
 </main>
}

const styles=`
.qms-matrix-page{padding:16px;background:#F4F8FA;min-height:100%;color:#173447;font:12px Inter,system-ui,sans-serif}
.qms-matrix-header{display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;margin-bottom:14px}.qms-matrix-header>div:first-child>span{font-size:9px;font-weight:800;letter-spacing:.08em;color:#0E7C86}.qms-matrix-header h1{margin:3px 0;font-size:20px;color:#0D1F2D}.qms-matrix-header p{margin:0;color:#647987;font-size:11px}
.qms-matrix-actions{display:flex;gap:8px;flex-wrap:wrap}.qms-matrix-btn{height:36px;padding:0 12px;border:1px solid #D3E3EA;border-radius:7px;background:#fff;color:#173447;font-size:11px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;gap:6px;cursor:pointer}.qms-matrix-btn--primary{background:#0E7C86;border-color:#0E7C86;color:#fff}.qms-matrix-btn--light{background:#fff}
.qms-matrix-filters{display:grid;grid-template-columns:2fr 1fr 1fr;gap:10px;padding:12px;background:#fff;border:1px solid #D3E3EA;border-radius:9px;margin-bottom:12px}.qms-matrix-filters label,.qms-matrix-modal label{display:grid;gap:5px;font-size:10px;font-weight:700;color:#647987}.qms-matrix-filters select,.qms-matrix-modal input,.qms-matrix-modal select{height:36px;width:100%;box-sizing:border-box;border:1px solid #CBD9E0;border-radius:7px;background:#fff;padding:0 9px;color:#173447;font:inherit;font-size:11px}
.qms-matrix-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-bottom:12px}.qms-matrix-kpis article{background:#fff;border:1px solid #D3E3EA;border-radius:9px;padding:12px 14px;display:grid;gap:5px}.qms-matrix-kpis span{font-size:9px;font-weight:800;color:#647987}.qms-matrix-kpis strong{font-size:23px;color:#0D1F2D;font-variant-numeric:tabular-nums}.qms-matrix-kpis small{font-size:9px;color:#718491}
.qms-matrix-alert{padding:9px 12px;border-radius:7px;margin-bottom:10px;font-size:11px}.qms-matrix-alert--error{background:#FCEBEC;color:#B42318}.qms-matrix-alert--success{background:#EAF7EF;color:#247A59}
.qms-matrix-table-panel{background:#fff;border:1px solid #D3E3EA;border-radius:9px;overflow:hidden}.qms-matrix-panel-head{display:flex;justify-content:space-between;align-items:center;padding:12px 14px;border-bottom:1px solid #E7EEF2}.qms-matrix-panel-head h2{margin:0;font-size:13px;color:#0D1F2D}.qms-matrix-panel-head p{margin:3px 0 0;color:#647987;font-size:10px}.qms-matrix-panel-head>span{font-size:10px;color:#647987}
.qms-matrix-table-wrap{overflow:auto}.qms-matrix-table-wrap table{width:100%;min-width:1100px;border-collapse:collapse;font-size:10px}.qms-matrix-table-wrap th{padding:10px 9px;text-align:left;background:#0D1F2D;color:#fff;font-size:9px;white-space:nowrap}.qms-matrix-table-wrap td{padding:9px;border-bottom:1px solid #E7EEF2;vertical-align:middle}.qms-matrix-table-wrap td strong{display:block;color:#173447}.qms-matrix-table-wrap td small{display:block;margin-top:3px;color:#718491;font-size:9px}.qms-matrix-status{display:inline-flex;padding:4px 7px;border-radius:99px;font-size:9px;font-weight:750;white-space:nowrap}.qms-matrix-status--ok{background:#E8F5EF;color:#247A59}.qms-matrix-status--pending{background:#FFF3DF;color:#9A6500}.qms-matrix-status--late{background:#FCEBEC;color:#B42318}.qms-matrix-status--off{background:#EEF2F4;color:#647987}
.qms-matrix-mini{height:28px;padding:0 8px;border:1px solid #D3E3EA;border-radius:6px;background:#fff;color:#0E7C86;font-size:9px;font-weight:700;margin-right:4px;cursor:pointer}.qms-matrix-mini:disabled{opacity:.5;cursor:not-allowed}
.qms-matrix-empty{padding:35px;text-align:center;color:#647987;font-size:11px}
.qms-matrix-footer{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-top:12px}.qms-matrix-footer>span{display:flex;align-items:center;gap:6px;color:#647987;font-size:10px}
.qms-matrix-backdrop{position:fixed;inset:0;z-index:1100;background:#0D1F2D88;display:grid;place-items:center;padding:18px}.qms-matrix-modal{width:min(540px,100%);max-height:90vh;overflow:auto;background:#fff;border-radius:12px;padding:18px;display:grid;gap:12px;box-shadow:0 18px 50px #0D1F2D33}.qms-matrix-modal--wide{width:min(760px,100%)}
.qms-matrix-modal-head{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}.qms-matrix-modal-head h2{margin:0;font-size:16px;color:#0D1F2D}.qms-matrix-modal-head p{margin:4px 0 0;font-size:10px;color:#647987}.qms-matrix-modal-head>button{border:0;background:transparent;color:#647987;cursor:pointer}
.qms-matrix-sector-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;padding:10px;background:#F4F8FA;border:1px solid #D3E3EA;border-radius:8px}.qms-matrix-sector-list>strong{grid-column:1/-1;font-size:10px;color:#173447}.qms-matrix-sector-list label{display:flex;align-items:center;gap:7px;font-size:10px;font-weight:500}.qms-matrix-sector-list input,.qms-matrix-attendance-list input{accent-color:#0E7C86}
.qms-matrix-modal-actions{display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;margin-top:4px}.qms-matrix-training-form{display:grid;grid-template-columns:1fr 1fr;gap:10px}.qms-matrix-training-form label:nth-child(3){grid-column:1/-1}.qms-matrix-training-form small{grid-column:1/-1;color:#647987;font-size:10px}
.qms-matrix-attendance>p{font-size:11px;color:#536B79}.qms-matrix-attendance-list{max-height:380px;overflow:auto;border:1px solid #D3E3EA;border-radius:8px}.qms-matrix-attendance-list label{display:flex;align-items:center;gap:9px;padding:8px 10px;border-bottom:1px solid #EEF2F4;font-size:10px}.qms-matrix-attendance-list label span{flex:1}.qms-matrix-attendance-list label small{color:#718491}
.qms-matrix-help h3{margin:4px 0 -7px;font-size:11px;color:#0E7C86}.qms-matrix-help p{margin:0;color:#415A69;font-size:11px;line-height:1.55}
@media(max-width:900px){.qms-matrix-filters{grid-template-columns:1fr 1fr}.qms-matrix-kpis{grid-template-columns:1fr 1fr}}
@media print{.qms-matrix-header,.qms-matrix-filters,.qms-matrix-kpis,.qms-matrix-footer,.qms-matrix-modal-head>button,.qms-matrix-modal-actions{display:none!important}.qms-matrix-backdrop{position:static;background:#fff;padding:0;display:block}.qms-matrix-modal{width:100%;max-height:none;overflow:visible;box-shadow:none;padding:0}.qms-matrix-attendance-list{max-height:none;overflow:visible}}
@media(max-width:620px){.qms-matrix-page{padding:10px}.qms-matrix-filters,.qms-matrix-training-form{grid-template-columns:1fr}.qms-matrix-kpis{grid-template-columns:1fr 1fr}.qms-matrix-actions{width:100%}.qms-matrix-btn{flex:1}.qms-matrix-sector-list{grid-template-columns:1fr}}
`
