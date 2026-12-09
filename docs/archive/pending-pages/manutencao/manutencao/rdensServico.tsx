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
    <div className="pcp-modern-page pcp-hosted-by-synqra" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {error && (
        <div role="alert" style={{ padding: 12, border: '1px solid #F1B8B8', borderRadius: 6, background: '#FFF1F1', color: '#A52727', fontSize: 12 }}>
          {error}
        </div>
      )}

      {/* Barra Superior */}
      <section className="pcp-modern-panel" style={{ padding: '12px 16px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label htmlFor="manut-busca">Nº OM / Máquina / Molde</label>
            <input
              id="manut-busca"
              type="text"
              value={filtroBusca}
              onChange={(e) => setFiltroBusca(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && void carregarOrdens()}
              style={{ width: 240 }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Use o código com cuidado.
Tipo Ativo
<select id="manut-tipo-ativo" value={filtroTipoAtivo} onChange={(e) => setFiltroTipoAtivo(e.target.value)} style={{ width: 160 }}>
Todos
Máquinas / Prensas
Moldes / Ferramentaria

<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Status OM
<select id="manut-status" value={filtroStatus} onChange={(e) => setFiltroStatus(e.target.value)} style={{ width: 160 }}>
Todos
Aberta
Em Execução
Concluída


<button type="button" className="erp-btn-primary" onClick={novaOm} disabled={!canEdit} style={{ width: 180 }}>
+ Abrir Ordem Manutenção
{/* 4 KPIs */}
<article className="pcp-dash-card" style={{ height: 92, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
<span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>OMs em Aberto
<strong style={{ fontSize: 24, color: '#123b50', marginTop: 4 }}>{abertasCount}

<article className="pcp-dash-card" style={{ height: 92, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
<span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Paradas Críticas
<strong style={{ fontSize: 24, color: '#123b50', marginTop: 4 }}>{criticasCount}

<article className="pcp-dash-card" style={{ height: 92, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
<span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>OMs Concluídas
<strong style={{ fontSize: 24, color: '#123b50', marginTop: 4 }}>{concluidasCount}

<article className="pcp-dash-card" style={{ height: 92, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
<span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Custo Total Manutenção
<strong style={{ fontSize: 22, color: '#123b50', marginTop: 4 }}>{formatBRL(custoTotalManutencao)}
{/* Split Principal */}
{/* Coluna Esquerda: Carteira de Ordens de Manutenção */}
<div className="pcp-modern-panel" style={{ flex: 1.15, minWidth: 340, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
<h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Carteira de Ordens de Manutenção (TPM)
<div style={{ flex: 1, overflowX: 'auto', border: '1px solid #d3e3ea', borderRadius: 6 }}>
{ordens.length === 0 ? (
) : (
ordens.map((om) => {
const isSelected = selectedOm?.id === om.id
return (
)})
)}

Nº OM	Ativo (Máquina / Molde)	Tipo	Prioridade	Custo (R$)	Status
{loading ? 'Carregando ordens de manutenção...' : 'Nenhuma ordem de manutenção registrada'}
{om.numero_om}
	{om.ativo_nome}	{om.tipo_manutencao}	{om.prioridade}	{formatBRL(om.custo_pecas_servicos)}	{om.status}

{/* Coluna Direita: Detalhes & Liberação do Ativo */}
<div className="pcp-modern-panel" style={{ flex: 0.85, minWidth: 320, padding: 16, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
<div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
<h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>
{selectedOm ? Atendimento OM ${selectedOm.numero_om} : 'Nova Ordem de Manutenção'}
<div style={{ display: 'grid', gridTemplateColumns: '140px 1fr', gap: 12 }}>
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Tipo de Ativo
<select
id="om-tipo-ativo"
value={tipoAtivo}
onChange={(e) => {
setTipoAtivo(e.target.value as 'MAQUINA' | 'MOLDE')
setAtivoId('')
}}
disabled={Boolean(selectedOm)}
>
Máquina
Molde

<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Selecione o Ativo *
<select id="om-ativo" value={ativoId} onChange={(e) => setAtivoId(e.target.value)} disabled={Boolean(selectedOm)}>
Selecione
{listaAtivosAtual.map((a) => (
{a.label}
))}


<div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Tipo Manutenção
<select
id="om-tipo-manut"
value={tipoManutencao}
onChange={(e) => setTipoManutencao(e.target.value as 'PREVENTIVA' | 'CORRETIVA' | 'PREDITIVA')}
>
Corretiva
Preventiva
Preditiva

<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Prioridade
<select
id="om-prioridade"
value={prioridade}
onChange={(e) => setPrioridade(e.target.value as 'BAIXA' | 'MEDIA' | 'ALTA' | 'CRITICA')}
>
Baixa
Média
Alta
Crítica (Parada Total)


<div style={{ display: 'grid', gridTemplateColumns: '1fr 150px', gap: 12 }}>
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Técnico / Ferramenteiro
<input id="om-tecnico" type="text" value={tecnicoResponsavel} onChange={(e) => setTecnicoResponsavel(e.target.value)} />
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Custo Peças/Serv. (R$)
<input id="om-custo" type="number" step="0.01" min="0" value={custoPecasServicos} onChange={(e) => setCustoPecasServicos(e.target.value)} />

{!selectedOm && (
)}
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Descrição da Falha / Laudo Técnico *
<textarea id="om-desc" rows={3} value={descricaoServico} onChange={(e) => setDescricaoServico(e.target.value)} />

<div style={{ display: 'flex', gap: 12 }}>
<button
type="button"
className="erp-btn-secondary"
onClick={() => void salvarOuAbrirOm()}
disabled={!canEdit || saving || selectedOm?.status === 'CONCLUIDA'}
style={{ flex: 1 }}
>
{selectedOm ? 'Atualizar OM' : 'Abrir OM'}
<button
type="button"
className="erp-btn-primary"
onClick={() => void concluirOm()}
disabled={!canEdit || saving || !selectedOm || selectedOm.status === 'CONCLUIDA'}
style={{ flex: 1 }}
>
Concluir & Liberar Ativo




)
}
