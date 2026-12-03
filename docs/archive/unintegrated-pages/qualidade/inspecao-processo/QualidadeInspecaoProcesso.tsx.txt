import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabaseClient'

type SelectOption = {
  id: string
  label: string
}

type CaracteristicaInspecaoRow = {
  id: string
  codigo_parametro: string
  cota_parametro: string
  nominal: number
  minimo: number
  maximo: number
  medido: number | null
  status_medicao: 'AGUARDANDO' | 'CONFORME' | 'NAO_CONFORME'
  validade_data: string | null
}

export default function QualidadeInspecaoProcesso() {
  const [empresaId, setEmpresaId] = useState<string | null>(null)
  const [canEdit, setCanEdit] = useState<boolean>(false)
  const [loading, setLoading] = useState<boolean>(true)
  const [saving, setSaving] = useState<boolean>(false)
  const [error, setError] = useState<string>('')

  // Filtros superiores
  const [ordemProducaoId, setOrdemProducaoId] = useState<string>('')
  const [maquinaId, setMaquinaId] = useState<string>('')
  const [tipoInspecao, setTipoInspecao] = useState<string>('PRIMEIRA_PECA')

  // Catálogos e dados reais
  const [ordens, setOrdens] = useState<SelectOption[]>([])
  const [maquinas, setMaquinas] = useState<SelectOption[]>([])
  const [caracteristicas, setCaracteristicas] = useState<CaracteristicaInspecaoRow[]>([])
  const [selectedParametro, setSelectedParametro] = useState<CaracteristicaInspecaoRow | null>(null)

  // Formulário Registro de Medição & Liberação
  const [formCodigoParametro, setFormCodigoParametro] = useState<string>('')
  const [formNomeDescricao, setFormNomeDescricao] = useState<string>('')
  const [formValorMedido, setFormValorMedido] = useState<string>('')
  const [formValidadeData, setFormValidadeData] = useState<string>('')
  const [aprovarLiberacaoMaquina, setAprovarLiberacaoMaquina] = useState<boolean>(false)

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

        if (permView !== true) throw new Error('Perfil sem permissão para acessar Qualidade > Inspeção.')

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
      const [{ data: opData }, { data: maqData }] = await Promise.all([
        supabase
          .from('erp_ordens_producao')
          .select('id, numero_op')
          .eq('empresa_id', empresaId)
          .in('status', ['LIBERADA', 'EM_PRODUCAO'])
          .order('created_at', { ascending: false }),
        supabase
          .from('erp_maquinas')
          .select('id, codigo, nome')
          .eq('empresa_id', empresaId)
          .eq('ativo', true)
          .order('nome'),
      ])

      if (!alive) return
      setOrdens((opData ?? []).map((o) => ({ id: o.id, label: o.numero_op })))
      setMaquinas((maqData ?? []).map((m) => ({ id: m.id, label: m.codigo ? `${m.codigo} - ${m.nome}` : m.nome })))
    }
    void loadCatalogos()
    return () => { alive = false }
  }, [empresaId])

  const carregarPlanoControle = async () => {
    if (!empresaId || !ordemProducaoId) {
      setCaracteristicas([])
      return
    }
    setLoading(true)
    setError('')
    try {
      let query = supabase
        .from('erp_qualidade_inspecoes_itens')
        .select('*')
        .eq('empresa_id', empresaId)
        .eq('ordem_producao_id', ordemProducaoId)
        .eq('tipo_inspecao', tipoInspecao)
        .order('codigo_parametro', { ascending: true })

      if (maquinaId) query = query.eq('maquina_id', maquinaId)

      const { data, error: queryErr } = await query
      if (queryErr) throw queryErr

      setCaracteristicas((data as CaracteristicaInspecaoRow[]) ?? [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar plano de controle.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void carregarPlanoControle()
  }, [empresaId, ordemProducaoId, maquinaId, tipoInspecao])

  const selecionarParametro = (item: CaracteristicaInspecaoRow) => {
    setSelectedParametro(item)
    setFormCodigoParametro(item.codigo_parametro)
    setFormNomeDescricao(item.cota_parametro)
    setFormValorMedido(item.medido != null ? String(item.medido) : '')
    setFormValidadeData(item.validade_data ?? '')
  }

  const iniciarNovaInspecao = async () => {
    if (!empresaId || !canEdit || !ordemProducaoId) {
      setError('Selecione uma Ordem de Produção (OP) antes de iniciar uma nova inspeção.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const { error: rpcErr } = await supabase.rpc('erp_qualidade_gerar_plano_op', {
        p_ordem_producao_id: ordemProducaoId,
        p_maquina_id: maquinaId || null,
        p_tipo_inspecao: tipoInspecao,
      })
      if (rpcErr) throw rpcErr
      await carregarPlanoControle()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao gerar plano de inspeção.')
    } finally {
      setSaving(false)
    }
  }

  const registrarMedicao = async () => {
    if (!empresaId || !canEdit || !selectedParametro || formValorMedido === '') return
    setSaving(true)
    setError('')
    try {
      const medidoNum = Number(formValorMedido)
      const dentroTolerancia = medidoNum >= Number(selectedParametro.minimo) && medidoNum <= Number(selectedParametro.maximo)
      const novoStatus = dentroTolerancia ? 'CONFORME' : 'NAO_CONFORME'

      const { error: updErr } = await supabase
        .from('erp_qualidade_inspecoes_itens')
        .update({
          medido: medidoNum,
          status_medicao: novoStatus,
          validade_data: formValidadeData || null,
        })
        .eq('id', selectedParametro.id)
        .eq('empresa_id', empresaId)

      if (updErr) throw updErr
      await carregarPlanoControle()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao registrar medição.')
    } finally {
      setSaving(false)
    }
  }

  const abrirRnc = async () => {
    if (!empresaId || !canEdit || !ordemProducaoId) return
    setSaving(true)
    setError('')
    try {
      const { error: rncErr } = await supabase.from('erp_qualidade_rnc').insert({
        empresa_id: empresaId,
        ordem_producao_id: ordemProducaoId,
        maquina_id: maquinaId || null,
        parametro_codigo: selectedParametro?.codigo_parametro ?? null,
        descricao_nao_conformidade: selectedParametro
          ? `Desvio detectado em ${selectedParametro.cota_parametro} (Medido: ${formValorMedido})`
          : 'Não conformidade registrada durante inspeção de processo',
        status: 'ABERTA',
      })
      if (rncErr) throw rncErr
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao abrir Registro de Não Conformidade (RNC).')
    } finally {
      setSaving(false)
    }
  }

  const finalizarInspecao = async () => {
    if (!empresaId || !canEdit || !ordemProducaoId) return
    if (formValorMedido !== '' && selectedParametro) {
      await registrarMedicao()
    }
    if (aprovarLiberacaoMaquina && maquinaId) {
      await supabase
        .from('erp_ordens_producao')
        .update({ status: 'EM_PRODUCAO' })
        .eq('id', ordemProducaoId)
        .eq('empresa_id', empresaId)
    }
    await carregarPlanoControle()
  }

  // Cálculo dos 4 KPIs reais
  const avaliadas = caracteristicas.filter((c) => c.status_medicao !== 'AGUARDANDO')
  const amostrasAvaliadas = avaliadas.length
  const conformes = avaliadas.filter((c) => c.status_medicao === 'CONFORME').length
  const naoConformes = avaliadas.filter((c) => c.status_medicao === 'NAO_CONFORME').length
  const indiceQualidade = amostrasAvaliadas > 0 ? (conformes / amostrasAvaliadas) * 100 : 0

  return (
    <div className="pcp-modern-page pcp-hosted-by-synqra" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {error && (
        <div role="alert" style={{ padding: 12, border: '1px solid #F1B8B8', borderRadius: 6, background: '#FFF1F1', color: '#A52727', fontSize: 12 }}>
          {error}
        </div>
      )}

      {/* Barra Superior: Ordem de Produção (OP) | Máquina / Linha | Tipo Inspeção | Nova Inspeção | Imprimir Laudo */}
      <section className="pcp-modern-panel" style={{ padding: '12px 16px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label htmlFor="qual-op">Ordem de Produção (OP)</label>
            <select id="qual-op" value={ordemProducaoId} onChange={(e) => setOrdemProducaoId(e.target.value)} style={{ width: 180 }}>
              <option value="">Selecione a OP</option>
Use o código com cuidado.
{ordens.map((o) => (
{o.label}
))}

<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Máquina / Linha
<select id="qual-maquina" value={maquinaId} onChange={(e) => setMaquinaId(e.target.value)} style={{ width: 220 }}>
Todas
{maquinas.map((m) => (
{m.label}
))}

<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Tipo Inspeção
<select id="qual-tipo" value={tipoInspecao} onChange={(e) => setTipoInspecao(e.target.value)} style={{ width: 180 }}>
Primeira Peça
Ronda de Processo
Liberação Final


<div style={{ display: 'flex', gap: 12 }}>
<button type="button" className="erp-btn-secondary" onClick={() => void iniciarNovaInspecao()} disabled={!canEdit || !ordemProducaoId || saving} style={{ width: 140 }}>
Nova Inspeção

<button type="button" className="erp-btn-primary" onClick={() => window.print()} disabled={caracteristicas.length === 0} style={{ width: 150 }}>
Imprimir Laudo

{/* Linha de 4 Cards KPI (Altura 92px) */}
<article className="pcp-dash-card" style={{ height: 92, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
<span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Amostras Avaliadas
<strong style={{ fontSize: 24, color: '#123b50', marginTop: 4 }}>{amostrasAvaliadas}
<article className="pcp-dash-card" style={{ height: 92, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
<span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Conformes
<strong style={{ fontSize: 24, color: '#123b50', marginTop: 4 }}>{conformes}
<article className="pcp-dash-card" style={{ height: 92, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
<span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Não Conformes
<strong style={{ fontSize: 24, color: '#123b50', marginTop: 4 }}>{naoConformes}
<article className="pcp-dash-card" style={{ height: 92, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
<span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Índice Qualidade
<strong style={{ fontSize: 24, color: '#123b50', marginTop: 4 }}>
{indiceQualidade.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%

{/* Split Inferior: Plano de Controle & Características Críticas (Flex 1.1) | Registro de Medição & Liberação (Flex 0.9) */}
{/* Coluna Esquerda */}
<div className="pcp-modern-panel" style={{ flex: 1.1, minWidth: 340, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
<h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Plano de Controle & Características Críticas
<div style={{ flex: 1, overflowX: 'auto', border: '1px solid #d3e3ea', borderRadius: 6 }}>
{caracteristicas.length === 0 ? (
) : (
caracteristicas.map((item) => {
const isSelected = selectedParametro?.id === item.id
return (
)})
)}

Cota / Parâmetro	Nominal	Mín	Máx	Medido	Status
{loading ? 'Carregando plano de controle...' : 'Nenhum item carregado'}
{item.cota_parametro}
	{item.nominal}	{item.minimo}	{item.maximo}	{item.medido != null ? item.medido : '-'}	{item.status_medicao}

{/* Coluna Direita */}
<div className="pcp-modern-panel" style={{ flex: 0.9, minWidth: 320, padding: 16, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
<div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
<h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Registro de Medição & Liberação
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Código Parâmetro
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Nome / Descrição
<div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Valor Medido
<input
id="qual-form-medido"
type="number"
step="any"
value={formValorMedido}
onChange={(e) => setFormValorMedido(e.target.value)}
disabled={!selectedParametro || !canEdit}
/>
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Validade / Próxima Ronda
<input
id="qual-form-validade"
type="date"
value={formValidadeData}
onChange={(e) => setFormValidadeData(e.target.value)}
disabled={!selectedParametro || !canEdit}
/>

<div style={{ display: 'flex', justifyContent: 'center', gap: 12 }}>
<button type="button" className="erp-btn-secondary" onClick={() => void abrirRnc()} disabled={!canEdit || !ordemProducaoId || saving} style={{ width: 140 }}>
Abrir RNC

<button type="button" className="erp-btn-primary" onClick={() => void finalizarInspecao()} disabled={!canEdit || !ordemProducaoId || saving} style={{ width: 170 }}>
Finalizar Inspeção




)
}
