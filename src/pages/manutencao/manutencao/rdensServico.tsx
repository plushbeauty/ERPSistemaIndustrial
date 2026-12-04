/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-04
 * @REVISAO: REV-MANUTENCAO-ORDENS-SERVICO-20261204-01
 * @FINALIDADE: Gerenciar ordens de manutenção preventiva, corretiva e preditiva com dados reais.
 * @STATUS_APROVACAO: INTEGRAÇÃO DE ROTA AUTORIZADA EM 2026-12-04; PADRONIZAÇÃO VISUAL E HOMOLOGAÇÃO FUNCIONAL PENDENTES.
 */
import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabaseClient'

type OrdemManutencaoRow = {
  id: string
  numero_om: string
  tipo_ativo: 'MAQUINA' | 'MOLDE'
  maquina_id: string | null
  molde_id: string | null
  ativo_nome: string
  tipo_manutencao: 'PREVENTIVA' | 'CORRETIVA' | 'PREDITIVA'
  prioridade: 'BAIXA' | 'MEDIA' | 'ALTA' | 'CRITICA'
  descricao_falha_servico: string
  tecnico_responsavel: string | null
  data_abertura: string
  data_conclusao: string | null
  custo_pecas_servicos: number
  status: 'ABERTA' | 'EM_EXECUCAO' | 'CONCLUIDA' | 'CANCELADA'
}

type SelectOption = {
  id: string
  label: string
}

export default function ManutencaoOrdensServico() {
  const [empresaId, setEmpresaId] = useState<string | null>(null)
  const [canEdit, setCanEdit] = useState<boolean>(false)
  const [loading, setLoading] = useState<boolean>(true)
  const [saving, setSaving] = useState<boolean>(false)
  const [error, setError] = useState<string>('')

  // Filtros superiores
  const [filtroBusca, setFiltroBusca] = useState<string>('')
  const [filtroTipoAtivo, setFiltroTipoAtivo] = useState<string>('TODOS')
  const [filtroStatus, setFiltroStatus] = useState<string>('TODOS')

  // Catálogos e dados reais
  const [maquinas, setMaquinas] = useState<SelectOption[]>([])
  const [moldes, setMoldes] = useState<SelectOption[]>([])
  const [ordens, setOrdens] = useState<OrdemManutencaoRow[]>([])
  const [selectedOm, setSelectedOm] = useState<OrdemManutencaoRow | null>(null)

  // Formulário Direita: Abertura / Atendimento / Encerramento de OM
  const [tipoAtivo, setTipoAtivo] = useState<'MAQUINA' | 'MOLDE'>('MAQUINA')
  const [ativoId, setAtivoId] = useState<string>('')
  const [tipoManutencao, setTipoManutencao] = useState<'PREVENTIVA' | 'CORRETIVA' | 'PREDITIVA'>('CORRETIVA')
  const [prioridade, setPrioridade] = useState<'BAIXA' | 'MEDIA' | 'ALTA' | 'CRITICA'>('ALTA')
  const [tecnicoResponsavel, setTecnicoResponsavel] = useState<string>('')
  const [custoPecasServicos, setCustoPecasServicos] = useState<string>('0')
  const [bloquearMaquinaProducao, setBloquearMaquinaProducao] = useState<boolean>(true)
  const [descricaoServico, setDescricaoServico] = useState<string>('')

  useEffect(() => {
    let alive = true
    const init = async () => {
      try {
        const { data: authData, error: authErr } = await supabase.auth.getUser()
        if (authErr) throw authErr
        if (!authData.user) throw new Error('Sessão não autenticada.')

        const { data: userRow, error: userErr } = await supabase
          .from('erp_usuarios')
          .select('empresa_id')
          .eq('auth_user_id', authData.user.id)
          .eq('ativo', true)
          .is('deleted_at', null)
          .maybeSingle()

        if (userErr) throw userErr
        if (!userRow?.empresa_id) throw new Error('Nenhuma empresa ativa vinculada ao usuário.')

        const [{ data: permView }, { data: permEdit }] = await Promise.all([
          supabase.rpc('erp_has_permission', { p_modulo: 'pcp', p_acao: 'visualizar' }),
          supabase.rpc('erp_has_permission', { p_modulo: 'pcp', p_acao: 'editar' }),
        ])

        if (permView !== true) throw new Error('Perfil sem permissão para acessar Manutenção Industrial.')

        if (alive) {
          setEmpresaId(userRow.empresa_id)
          setCanEdit(permEdit === true)
        }
      } catch (err) {
        if (alive) setError(err instanceof Error ? err.message : 'Erro ao validar permissões.')
      } finally {
        if (alive) setLoading(false)
      }
    }
    void init()
    return () => { alive = false }
  }, [])

  useEffect(() => {
    if (!empresaId) return
    let alive = true
    const loadCatalogos = async () => {
      const [{ data: maqData }, { data: moldeData }] = await Promise.all([
        supabase
          .from('erp_maquinas')
          .select('id, codigo, nome')
          .eq('empresa_id', empresaId)
          .eq('ativo', true)
          .order('nome'),
        supabase
          .from('erp_moldes')
          .select('id, codigo, nome')
          .eq('empresa_id', empresaId)
          .eq('ativo', true)
          .order('nome'),
      ])

      if (!alive) return
      setMaquinas((maqData ?? []).map((m) => ({ id: m.id, label: m.codigo ? `${m.codigo} - ${m.nome}` : m.nome })))
      setMoldes((moldeData ?? []).map((m) => ({ id: m.id, label: m.codigo ? `${m.codigo} - ${m.nome}` : m.nome })))
    }
    void loadCatalogos()
    return () => { alive = false }
  }, [empresaId])

  const carregarOrdens = async () => {
    if (!empresaId) return
    setLoading(true)
    setError('')
    try {
      let query = supabase
        .from('erp_manutencao_ordens')
        .select('*')
        .eq('empresa_id', empresaId)
        .order('created_at', { ascending: false })

      if (filtroTipoAtivo !== 'TODOS') query = query.eq('tipo_ativo', filtroTipoAtivo)
      if (filtroStatus !== 'TODOS') query = query.eq('status', filtroStatus)
      if (filtroBusca.trim()) {
        const termo = filtroBusca.trim()
        query = query.or(
          `numero_om.ilike.%${termo}%,ativo_nome.ilike.%${termo}%,descricao_falha_servico.ilike.%${termo}%`
        )
      }

      const { data, error: queryErr } = await query
      if (queryErr) throw queryErr
      setOrdens((data as OrdemManutencaoRow[]) ?? [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar ordens de manutenção.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void carregarOrdens()
  }, [empresaId, filtroTipoAtivo, filtroStatus])

  const selecionarOm = (om: OrdemManutencaoRow) => {
    setSelectedOm(om)
    setTipoAtivo(om.tipo_ativo)
    setAtivoId(om.tipo_ativo === 'MAQUINA' ? (om.maquina_id ?? '') : (om.molde_id ?? ''))
    setTipoManutencao(om.tipo_manutencao)
    setPrioridade(om.prioridade)
    setTecnicoResponsavel(om.tecnico_responsavel ?? '')
    setCustoPecasServicos(String(om.custo_pecas_servicos ?? 0))
    setDescricaoServico(om.descricao_falha_servico ?? '')
  }

  const novaOm = () => {
    setSelectedOm(null)
    setTipoAtivo('MAQUINA')
    setAtivoId('')
    setTipoManutencao('CORRETIVA')
    setPrioridade('ALTA')
    setTecnicoResponsavel('')
    setCustoPecasServicos('0')
    setBloquearMaquinaProducao(true)
    setDescricaoServico('')
  }

  const salvarOuAbrirOm = async () => {
    if (!empresaId || !canEdit) return
    if (!ativoId || !descricaoServico.trim()) {
      setError('Selecione a Máquina/Molde e informe a descrição da falha ou serviço preventivo.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const { error: rpcErr } = await supabase.rpc('erp_manut_salvar_ordem', {
        p_om_id: selectedOm?.id ?? null,
        p_tipo_ativo: tipoAtivo,
        p_ativo_id: ativoId,
        p_tipo_manutencao: tipoManutencao,
        p_prioridade: prioridade,
        p_tecnico_responsavel: tecnicoResponsavel.trim() || null,
        p_custo_pecas_servicos: Number(custoPecasServicos) || 0,
        p_descricao_servico: descricaoServico.trim(),
        p_bloquear_ativo: bloquearMaquinaProducao,
      })

      if (rpcErr) throw rpcErr
      novaOm()
      await carregarOrdens()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao gravar ordem de manutenção.')
    } finally {
      setSaving(false)
    }
  }

  const concluirOm = async () => {
    if (!empresaId || !canEdit || !selectedOm) return
    setSaving(true)
    setError('')
    try {
      const { error: rpcErr } = await supabase.rpc('erp_manut_concluir_ordem', {
        p_om_id: selectedOm.id,
        p_custo_final: Number(custoPecasServicos) || 0,
        p_tecnico_responsavel: tecnicoResponsavel.trim() || null,
        p_laudo_conclusao: descricaoServico.trim() || null,
      })

      if (rpcErr) throw rpcErr
      novaOm()
      await carregarOrdens()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao concluir ordem de manutenção.')
    } finally {
      setSaving(false)
    }
  }

  const formatBRL = (val: number) =>
    (Number(val) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

  const abertasCount = ordens.filter((o) => o.status === 'ABERTA' || o.status === 'EM_EXECUCAO').length
  const criticasCount = ordens.filter((o) => (o.status === 'ABERTA' || o.status === 'EM_EXECUCAO') && o.prioridade === 'CRITICA').length
  const concluidasCount = ordens.filter((o) => o.status === 'CONCLUIDA').length
  const custoTotalManutencao = ordens.reduce((acc, o) => acc + (Number(o.custo_pecas_servicos) || 0), 0)

  const listaAtivosAtual = tipoAtivo === 'MAQUINA' ? maquinas : moldes

return (
    <section className="pcp-modern-page pcp-hosted-by-synqra flex flex-col gap-4">
      {error&&<div role="alert" className="rounded border border-rose-300 bg-rose-50 p-3 text-sm">{error}</div>}
      <section className="grid grid-cols-1 gap-3 rounded border bg-white p-3 md:grid-cols-3">
        <label>Buscar OM / ativo<input className="h-8 w-full rounded border px-2" value={filtroBusca} onChange={e=>setFiltroBusca(e.target.value)} onKeyDown={e=>e.key==='Enter'&&void carregarOrdens()}/></label>
        <label>Tipo de ativo<select className="h-8 w-full rounded border px-2" value={filtroTipoAtivo} onChange={e=>setFiltroTipoAtivo(e.target.value)}><option value="TODOS">Todos</option><option value="MAQUINA">Máquina</option><option value="MOLDE">Molde</option></select></label>
        <label>Status<select className="h-8 w-full rounded border px-2" value={filtroStatus} onChange={e=>setFiltroStatus(e.target.value)}><option value="TODOS">Todos</option><option value="ABERTA">Aberta</option><option value="EM_EXECUCAO">Em execução</option><option value="CONCLUIDA">Concluída</option><option value="CANCELADA">Cancelada</option></select></label>
      </section>
      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <article className="pcp-dash-card p-3"><small>Ordens de manutenção</small><strong className="block text-xl">{ordens.length}</strong></article>
        <article className="pcp-dash-card p-3"><small>Paradas críticas</small><strong className="block text-xl">{criticasCount}</strong></article>
        <article className="pcp-dash-card p-3"><small>OMs concluídas</small><strong className="block text-xl">{concluidasCount}</strong></article>
        <article className="pcp-dash-card p-3"><small>Custo total</small><strong className="block text-xl">{formatBRL(custoTotalManutencao)}</strong></article>
      </section>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.2fr_1fr]">
        <section className="rounded border bg-white p-3"><h2 className="mb-2 font-bold">Ordens de manutenção</h2><div className="overflow-x-auto"><table className="w-full min-w-[650px] text-xs"><thead><tr><th>Nº OM</th><th>Ativo</th><th>Tipo</th><th>Prioridade</th><th>Custo</th><th>Status</th></tr></thead><tbody>
        {ordens.map(om=><tr key={om.id} className={'border-t cursor-pointer '+(selectedOm?.id===om.id?'bg-sky-50':'')} onClick={()=>selecionarOm(om)}><td>{om.numero_om}</td><td>{om.ativo_nome}</td><td>{om.tipo_manutencao}</td><td>{om.prioridade}</td><td>{formatBRL(om.custo_pecas_servicos)}</td><td>{om.status}</td></tr>)}
        {ordens.length===0&&<tr><td colSpan={6}>{loading?'Carregando...':'Nenhuma ordem encontrada.'}</td></tr>}</tbody></table></div></section>
        <section className="rounded border bg-white p-4 flex flex-col gap-3"><h2 className="font-bold">{selectedOm?'Atendimento da OM '+selectedOm.numero_om:'Nova ordem de manutenção'}</h2>
          <label>Tipo de ativo<select className="h-8 w-full rounded border px-2" value={tipoAtivo} onChange={e=>{setTipoAtivo(e.target.value as 'MAQUINA'|'MOLDE');setAtivoId('')}} disabled={Boolean(selectedOm)}><option value="MAQUINA">Máquina</option><option value="MOLDE">Molde</option></select></label>
          <label>Ativo<select className="h-8 w-full rounded border px-2" value={ativoId} onChange={e=>setAtivoId(e.target.value)} disabled={Boolean(selectedOm)}><option value="">Selecione</option>{listaAtivosAtual.map(a=><option key={a.id} value={a.id}>{a.label}</option>)}</select></label>
          <label>Tipo de manutenção<select className="h-8 w-full rounded border px-2" value={tipoManutencao} onChange={e=>setTipoManutencao(e.target.value as 'PREVENTIVA'|'CORRETIVA'|'PREDITIVA')}><option value="CORRETIVA">Corretiva</option><option value="PREVENTIVA">Preventiva</option><option value="PREDITIVA">Preditiva</option></select></label>
          <label>Prioridade<select className="h-8 w-full rounded border px-2" value={prioridade} onChange={e=>setPrioridade(e.target.value as 'BAIXA'|'MEDIA'|'ALTA'|'CRITICA')}><option value="BAIXA">Baixa</option><option value="MEDIA">Média</option><option value="ALTA">Alta</option><option value="CRITICA">Crítica</option></select></label>
          <label>Técnico responsável<input className="h-8 w-full rounded border px-2" value={tecnicoResponsavel} onChange={e=>setTecnicoResponsavel(e.target.value)}/></label>
          <label>Custo peças / serviços (R$)<input className="h-8 w-full rounded border px-2" type="number" min="0" step="0.01" value={custoPecasServicos} onChange={e=>setCustoPecasServicos(e.target.value)}/></label>
          {!selectedOm&&<label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={bloquearMaquinaProducao} onChange={e=>setBloquearMaquinaProducao(e.target.checked)}/> Bloquear máquina durante a manutenção</label>}
          <label>Descrição da falha / laudo técnico<textarea className="w-full rounded border p-2" rows={3} value={descricaoServico} onChange={e=>setDescricaoServico(e.target.value)}/></label>
          <div className="flex flex-wrap gap-2"><button type="button" className="erp-btn-primary" onClick={()=>void salvarOuAbrirOm()} disabled={!canEdit||saving||selectedOm?.status==='CONCLUIDA'}>{selectedOm?'Atualizar OM':'Abrir OM'}</button><button type="button" className="erp-btn-secondary" onClick={()=>void concluirOm()} disabled={!canEdit||saving||!selectedOm||selectedOm.status==='CONCLUIDA'}>Concluir e liberar ativo</button><button type="button" className="erp-btn-secondary" onClick={novaOm}>Nova OM</button></div>
        </section>
      </div>
    </section>
  )
}
