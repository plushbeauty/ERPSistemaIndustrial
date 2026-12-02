/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-02
 * @REVISAO: REV-CADASTRO-MOLDES-FERRAMENTARIA-20261202-02
 * @STATUS_APROVACAO: IMPLEMENTACAO AUTORIZADA PELO PROPRIETARIO
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import { supabase } from '../../../lib/supabaseClient'

type Molde = {
  id: string; empresa_id: string; codigo: string; nome: string
  familia_categoria: string | null; localizacao_setor: string | null
  material_aco: string | null; peso_kg: number | null
  cavidades: number; cavidades_ativas: number; cavidades_totais: number
  vida_util_ciclos: number; ciclos_realizados: number; horas_produtivas_totais: number
  proxima_manutencao_data: string | null; ultima_intervencao_data: string | null
  status_manutencao: string; ativo: boolean
}
type Manutencao = {
  id: string; tipo_manutencao: string; data_programada: string
  data_realizada: string | null; ciclos_no_momento: number
  descricao_servico: string | null; status: string
}
const MOLDE_FIELDS = 'id,empresa_id,codigo,nome,familia_categoria,localizacao_setor,material_aco,peso_kg,cavidades,cavidades_ativas,cavidades_totais,vida_util_ciclos,ciclos_realizados,horas_produtivas_totais,proxima_manutencao_data,ultima_intervencao_data,status_manutencao,ativo'

export default function CadastroMoldesFerramentaria() {
  const [empresaId, setEmpresaId] = useState<string | null>(null)
  const [canView, setCanView] = useState(false)
  const [canEdit, setCanEdit] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [moldes, setMoldes] = useState<Molde[]>([])
  const [selected, setSelected] = useState<Molde | null>(null)
  const [query, setQuery] = useState('')
  const [family, setFamily] = useState('')
  const [status, setStatus] = useState('ATIVO')
  const [location, setLocation] = useState('')
  const [form, setForm] = useState({codigo:'',nome:'',familia_categoria:'',localizacao_setor:'',material_aco:'',peso_kg:'',cavidades:'1',cavidades_ativas:'1',cavidades_totais:'1',vida_util_ciclos:'0',ativo:true})
  const [manutencoes, setManutencoes] = useState<Manutencao[]>([])
  const [maintenanceOpen, setMaintenanceOpen] = useState(false)
  const [maintenanceForm, setMaintenanceForm] = useState({tipo_manutencao:'PREVENTIVA',data_programada:new Date().toISOString().slice(0,10),descricao_servico:''})

  useEffect(() => {
    let alive = true
    const init = async () => {
      try {
        const { data: auth, error: authError } = await supabase.auth.getUser()
        if (authError) throw authError
        if (!auth.user) throw new Error('Sessão não autenticada.')
        const { data: user, error: userError } = await supabase.from('erp_usuarios').select('empresa_id').eq('auth_user_id', auth.user.id).eq('ativo', true).is('deleted_at', null).maybeSingle()
        if (userError) throw userError
        if (!user?.empresa_id) throw new Error('Nenhuma empresa ativa vinculada ao usuário.')
        const [pcpView,pcpEdit,productionRead,productionCreate,productionUpdate] = await Promise.all([
          supabase.rpc('erp_has_permission',{p_modulo:'pcp',p_acao:'visualizar'}),
          supabase.rpc('erp_has_permission',{p_modulo:'pcp',p_acao:'editar'}),
          supabase.rpc('erp_has_permission',{p_code:'production.read'}),
          supabase.rpc('erp_has_permission',{p_code:'production.create'}),
          supabase.rpc('erp_has_permission',{p_code:'production.update'}),
        ])
        for (const result of [pcpView,pcpEdit,productionRead,productionCreate,productionUpdate]) if (result.error) throw result.error
        if (pcpView.data !== true || productionRead.data !== true) throw new Error('Perfil sem permissão para visualizar Moldes / Ferramentaria.')
        if (alive) { setEmpresaId(user.empresa_id); setCanView(true); setCanEdit(pcpEdit.data === true && productionCreate.data === true && productionUpdate.data === true) }
      } catch (e) { if (alive) setError(e instanceof Error ? e.message : 'Falha ao validar acesso.') }
      finally { if (alive) setLoading(false) }
    }
    void init()
    return () => { alive = false }
  }, [])

  const loadMoldes = useCallback(async () => {
    if (!empresaId || !canView) return
    setLoading(true); setError('')
    try {
      let q = supabase.from('erp_moldes').select(MOLDE_FIELDS).eq('empresa_id',empresaId).order('codigo')
      if (status === 'ATIVO') q = q.eq('ativo',true)
      if (status === 'INATIVO') q = q.eq('ativo',false)
      if (family) q = q.eq('familia_categoria',family)
      if (location) q = q.eq('localizacao_setor',location)
      if (query.trim()) { const term = query.trim().replace(/[%_,]/g,' '); q = q.or(`codigo.ilike.%${term}%,nome.ilike.%${term}%`) }
      const {data,error:loadError} = await q
      if (loadError) throw loadError
      const rows = (data ?? []) as Molde[]
      setMoldes(rows)
    } catch(e) { setError(e instanceof Error ? e.message : 'Falha ao carregar moldes.') }
    finally { setLoading(false) }
  },[empresaId,canView,status,family,location,query])

  useEffect(() => { void loadMoldes() },[loadMoldes])

  const families = useMemo(() => [...new Set(moldes.map(m=>m.familia_categoria).filter((v):v is string=>Boolean(v)))].sort(),[moldes])
  const locations = useMemo(() => [...new Set(moldes.map(m=>m.localizacao_setor).filter((v):v is string=>Boolean(v)))].sort(),[moldes])

  const selectMolde = (m: Molde) => {
    setSelected(m)
    setForm({codigo:m.codigo,nome:m.nome,familia_categoria:m.familia_categoria??'',localizacao_setor:m.localizacao_setor??'',material_aco:m.material_aco??'',peso_kg:m.peso_kg==null?'':String(m.peso_kg),cavidades:String(m.cavidades??0),cavidades_ativas:String(m.cavidades_ativas??0),cavidades_totais:String(m.cavidades_totais??0),vida_util_ciclos:String(m.vida_util_ciclos??0),ativo:m.ativo})
  }
  const newMolde = () => { setSelected(null); setForm({codigo:'',nome:'',familia_categoria:'',localizacao_setor:'',material_aco:'',peso_kg:'',cavidades:'1',cavidades_ativas:'1',cavidades_totais:'1',vida_util_ciclos:'0',ativo:true}) }

  const saveMolde = async () => {
    if (!empresaId || !canEdit) return
    if (!form.codigo.trim() || !form.nome.trim()) { setError('Código e nome do molde são obrigatórios.'); return }
    const active = Number(form.cavidades_ativas), total = Number(form.cavidades_totais)
    if (![active,total].every(Number.isInteger) || active < 0 || total < 0 || active > total) { setError('Cavidades ativas deve ser um inteiro entre zero e cavidades totais.'); return }
    setSaving(true); setError('')
    const payload = {empresa_id:empresaId,codigo:form.codigo.trim(),nome:form.nome.trim(),familia_categoria:form.familia_categoria.trim()||null,localizacao_setor:form.localizacao_setor.trim()||null,material_aco:form.material_aco.trim()||null,peso_kg:form.peso_kg===''?null:Number(form.peso_kg),cavidades:Number(form.cavidades)||0,cavidades_ativas:active,cavidades_totais:total,vida_util_ciclos:Number(form.vida_util_ciclos)||0,ativo:form.ativo}
    try {
      if (selected) {
        const {error:updateError}=await supabase.from('erp_moldes').update(payload).eq('id',selected.id).eq('empresa_id',empresaId)
        if(updateError) throw updateError
      } else {
        const {data,error:insertError}=await supabase.from('erp_moldes').insert(payload).select(MOLDE_FIELDS).single()
        if(insertError) throw insertError
        setSelected(data as Molde)
      }
      await loadMoldes()
    } catch(e) { setError(e instanceof Error ? e.message : 'Falha ao salvar molde.') }
    finally { setSaving(false) }
  }

  const loadMaintenance = async () => {
    if (!empresaId || !selected) return
    setError('')
    const {data,error:queryError}=await supabase.from('erp_moldes_manutencoes').select('id,tipo_manutencao,data_programada,data_realizada,ciclos_no_momento,descricao_servico,status').eq('empresa_id',empresaId).eq('molde_id',selected.id).order('data_programada',{ascending:false})
    if(queryError) { setError(queryError.message); return }
    setManutencoes((data??[]) as Manutencao[])
    setMaintenanceOpen(true)
  }
  const scheduleMaintenance = async () => {
    if(!empresaId||!selected||!canEdit) return
    if(!maintenanceForm.data_programada) { setError('Informe a data programada.'); return }
    setSaving(true);setError('')
    try {
      const {error:insertError}=await supabase.from('erp_moldes_manutencoes').insert({empresa_id:empresaId,molde_id:selected.id,tipo_manutencao:maintenanceForm.tipo_manutencao,data_programada:maintenanceForm.data_programada,ciclos_no_momento:Number(selected.ciclos_realizados||0),descricao_servico:maintenanceForm.descricao_servico.trim()||null,status:'PROGRAMADA'})
      if(insertError) throw insertError
      await loadMaintenance()
      setMaintenanceForm({...maintenanceForm,descricao_servico:''})
    } catch(e) { setError(e instanceof Error ? e.message : 'Falha ao programar manutenção.') }
    finally { setSaving(false) }
  }

  const exportCsv = () => {
    const rows=[['Código','Nome','Família','Cavidades ativas','Cavidades totais','Vida útil (ciclos)','Ciclos realizados','Localização','Próxima manutenção','Status'],...moldes.map(m=>[m.codigo,m.nome,m.familia_categoria??'',m.cavidades_ativas,m.cavidades_totais,m.vida_util_ciclos,m.ciclos_realizados,m.localizacao_setor??'',m.proxima_manutencao_data??'',m.ativo?'ATIVO':'INATIVO'])]
    const csv=rows.map(row=>row.map(value=>`"${String(value??'').replace(/"/g,'""')}"`).join(';')).join('\r\n')
    const url=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}))
    const a=document.createElement('a');a.href=url;a.download='cadastro-moldes-ferramentaria.csv';a.click();URL.revokeObjectURL(url)
  }

  if (!canView && !loading) return <main className="pcp-modern-page pcp-hosted-by-synqra" role="alert">{error||'Acesso não autorizado.'}</main>
  const inputStyle: CSSProperties = {minHeight:40,width:'100%',border:'1px solid #cbd5e1',borderRadius:6,padding:'8px 10px',background:'#fff',color:'#123b50'}
  const fieldStyle: React.CSSProperties = {display:'grid',gap:4,minWidth:0,fontSize:12,fontWeight:600,color:'#365365'}
  const setField = (key:keyof typeof form,value:string|boolean) => setForm(prev=>({...prev,[key]:value} as typeof form))

  return <main className="pcp-modern-page pcp-hosted-by-synqra" style={{display:'grid',gap:14}}>
    <style>{`@media(max-width:1024px){.pcp-moldes-touch button,.pcp-moldes-touch input,.pcp-moldes-touch select{min-height:40px!important}} .pcp-moldes-table th,.pcp-moldes-table td{padding:10px 12px;text-align:left;white-space:nowrap;border-bottom:1px solid #e2e8f0}`}</style>
    <div className="pcp-moldes-touch" style={{display:'grid',gap:12}}>
      {error&&<div role="alert" style={{padding:12,border:'1px solid #fecaca',background:'#fff1f2',color:'#991b1b',borderRadius:8}}>{error}</div>}
      <section className="pcp-modern-panel" style={{padding:14,display:'flex',flexWrap:'wrap',alignItems:'end',gap:10}}>
        <label style={{...fieldStyle,flex:'1 1 210px'}}>Nome / Código do Molde<input style={inputStyle} value={query} onChange={e=>setQuery(e.target.value)} placeholder="Pesquisar código ou nome"/></label>
        <label style={{...fieldStyle,flex:'1 1 160px'}}>Família / Categoria<select style={inputStyle} value={family} onChange={e=>setFamily(e.target.value)}><option value="">Todas</option>{families.map(v=><option key={v}>{v}</option>)}</select></label>
        <label style={{...fieldStyle,flex:'0 1 130px'}}>Status<select style={inputStyle} value={status} onChange={e=>setStatus(e.target.value)}><option value="ATIVO">Ativo</option><option value="INATIVO">Inativo</option><option value="TODOS">Todos</option></select></label>
        <label style={{...fieldStyle,flex:'1 1 160px'}}>Localização / Setor<select style={inputStyle} value={location} onChange={e=>setLocation(e.target.value)}><option value="">Todos</option>{locations.map(v=><option key={v}>{v}</option>)}</select></label>
        <button type="button" className="erp-btn-secondary" onClick={exportCsv} disabled={!moldes.length} style={{minHeight:40}}>Exportar Dados</button>
        <button type="button" className="erp-btn-primary" onClick={newMolde} disabled={!canEdit} style={{minHeight:40}}>+ Novo Molde</button>
      </section>
      <section className="pcp-modern-panel" style={{padding:14,display:'grid',gap:10}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8}}><h2 style={{fontSize:14,fontWeight:700,margin:0}}>Tabela de Moldes & Ferramentas</h2><span>{moldes.length} registros</span></div>
        <div style={{overflowX:'auto'}}><table className="pcp-moldes-table" style={{width:'100%',borderCollapse:'collapse',fontSize:12}}><thead><tr>{['Código / ID','Descrição / Nome do Molde','Cavidades','Vida Útil (Ciclos)','Localização','Próx. Manut.','Ações'].map(v=><th key={v}>{v}</th>)}</tr></thead><tbody>
          {loading?<tr><td colSpan={7}>Carregando dados reais...</td></tr>:moldes.length===0?<tr><td colSpan={7}>Nenhum molde encontrado para os filtros selecionados.</td></tr>:moldes.map(m=><tr key={m.id} aria-selected={selected?.id===m.id}><td>{m.codigo}</td><td>{m.nome}</td><td>{m.cavidades_ativas}/{m.cavidades_totais}</td><td>{Number(m.vida_util_ciclos||0).toLocaleString('pt-BR')}</td><td>{m.localizacao_setor||'—'}</td><td>{m.proxima_manutencao_data||'—'}</td><td><button type="button" className="erp-btn-secondary" onClick={()=>selectMolde(m)} style={{minHeight:36,marginRight:6}}>Ver</button><button type="button" className="erp-btn-secondary" onClick={()=>selectMolde(m)} disabled={!canEdit} style={{minHeight:36}}>Editar</button></td></tr>)}
        </tbody></table></div>
      </section>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,360px),1fr))',gap:14}}>
        <section className="pcp-modern-panel" style={{padding:16,display:'grid',gap:10}}>
          <h2 style={{fontSize:14,fontWeight:700,margin:0}}>Detalhes Cadastrais & Atributos Técnicos</h2>
          <div style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:10}}>
            {([['Código','codigo'],['Nome / Descrição','nome'],['Família / Categoria','familia_categoria'],['Localização / Setor','localizacao_setor'],['Material / Aço','material_aco'],['Peso (kg)','peso_kg'],['Cavidades (legado)','cavidades'],['Cavidades Ativas','cavidades_ativas'],['Cavidades Totais','cavidades_totais'],['Vida Útil (Ciclos)','vida_util_ciclos']] as const).map(([label,key])=><label key={key} style={fieldStyle}>{label}<input style={inputStyle} type={key==='peso_kg'||key.startsWith('cavidades')||key==='vida_util_ciclos'?'number':'text'} min={key.startsWith('cavidades')||key==='vida_util_ciclos'||key==='peso_kg'?0:undefined} value={String(form[key])} onChange={e=>setField(key,e.target.value)}/></label>)}
          </div>
          <label style={{display:'flex',alignItems:'center',gap:8,fontSize:12}}><input type="checkbox" checked={form.ativo} onChange={e=>setField('ativo',e.target.checked)}/> Molde ativo</label>
          <button type="button" className="erp-btn-primary" onClick={()=>void saveMolde()} disabled={!canEdit||saving} style={{minHeight:40,justifySelf:'start'}}>Salvar Molde</button>
        </section>
        <section className="pcp-modern-panel" style={{padding:16,display:'grid',gap:10}}>
          <h2 style={{fontSize:14,fontWeight:700,margin:0}}>Manutenção Preventiva & Histórico de Ciclos</h2>
          <div style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:10}}>
            {[['Total de Ciclos Realizados',selected?.ciclos_realizados??'—'],['Ciclos p/ Manutenção',selected?.vida_util_ciclos??'—'],['Status Manutenção',selected?.status_manutencao??'—'],['Horas Produtivas Totais',selected?selected.horas_produtivas_totais+' h':'—'],['Data Última Intervenção',selected?.ultima_intervencao_data??'—']].map(([label,value])=><div key={label} style={{border:'1px solid #d3e3ea',borderRadius:8,padding:12,minHeight:76}}><div style={{fontSize:10,color:'#5d7482',fontWeight:700}}>{label}</div><strong style={{display:'block',fontSize:17,color:'#123b50',marginTop:6}}>{typeof value==='number'?value.toLocaleString('pt-BR'):value}</strong></div>)}
          </div>
          <div style={{display:'flex',flexWrap:'wrap',gap:8}}>
            <button type="button" className="erp-btn-secondary" onClick={()=>void loadMaintenance()} disabled={!selected} style={{minHeight:40}}>Acessar Ferramentaria</button>
            <button type="button" className="erp-btn-primary" onClick={()=>{setMaintenanceOpen(true);setManutencoes([])}} disabled={!selected||!canEdit} style={{minHeight:40}}>Programar Manutenção</button>
          </div>
          {maintenanceOpen&&<div style={{display:'grid',gap:10,borderTop:'1px solid #d3e3ea',paddingTop:12}}>
            <h3 style={{fontSize:13,fontWeight:700,margin:0}}>Programações e histórico — {selected?.codigo}</h3>
            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(150px,1fr))',gap:8}}>
              <label style={fieldStyle}>Tipo<select style={inputStyle} value={maintenanceForm.tipo_manutencao} onChange={e=>setMaintenanceForm(p=>({...p,tipo_manutencao:e.target.value}))}><option value="PREVENTIVA">Preventiva</option><option value="CORRETIVA">Corretiva</option><option value="PREDITIVA">Preditiva</option></select></label>
              <label style={fieldStyle}>Data programada<input style={inputStyle} type="date" value={maintenanceForm.data_programada} onChange={e=>setMaintenanceForm(p=>({...p,data_programada:e.target.value}))}/></label>
              <label style={fieldStyle}>Descrição do serviço<input style={inputStyle} value={maintenanceForm.descricao_servico} onChange={e=>setMaintenanceForm(p=>({...p,descricao_servico:e.target.value}))}/></label>
            </div>
            <button type="button" className="erp-btn-primary" onClick={()=>void scheduleMaintenance()} disabled={!canEdit||saving} style={{minHeight:40,justifySelf:'start'}}>Confirmar Programação</button>
            <div style={{overflowX:'auto'}}><table className="pcp-moldes-table" style={{width:'100%',borderCollapse:'collapse',fontSize:12}}><thead><tr>{['Tipo','Programada','Realizada','Ciclos','Serviço','Status'].map(v=><th key={v}>{v}</th>)}</tr></thead><tbody>{manutencoes.length?manutencoes.map(x=><tr key={x.id}><td>{x.tipo_manutencao}</td><td>{x.data_programada}</td><td>{x.data_realizada||'—'}</td><td>{Number(x.ciclos_no_momento||0).toLocaleString('pt-BR')}</td><td>{x.descricao_servico||'—'}</td><td>{x.status}</td></tr>):<tr><td colSpan={6}>Nenhuma manutenção encontrada ou ainda não consultada.</td></tr>}</tbody></table></div>
          </div>}
        </section>
      </div>
    </div>
  </main>
}
