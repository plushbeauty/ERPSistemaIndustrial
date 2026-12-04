/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-04
 * @REVISAO: REV-FINANCEIRO-PLANO-CONTAS-20261204-01
 * @FINALIDADE: Manter plano de contas hierárquico e natureza contábil por empresa.
 * @STATUS_APROVACAO: ROTA E IDENTIFICAÇÃO DOCUMENTAL AUTORIZADAS PELO PROPRIETÁRIO EM 2026-12-04; PADRONIZAÇÃO VISUAL E HOMOLOGAÇÃO FUNCIONAL PENDENTES.
 */
import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabaseClient'

type PlanoContaRow = {
  id: string
  codigo_estruturado: string
  nome_conta: string
  natureza_tipo: 'RECEITA' | 'DESPESA' | 'ATIVO' | 'PASSIVO'
  tipo_saldo: 'ANALITICA' | 'SINTETICA'
  nivel_hierarquico: number
  conta_superior_id: string | null
  centro_custo_padrao_id: string | null
  regras_observacoes: string | null
  ativa: boolean
}

type SelectOption = {
  id: string
  label: string
}

export default function FinanceiroPlanoContas() {
  const [empresaId, setEmpresaId] = useState<string | null>(null)
  const [canEdit, setCanEdit] = useState<boolean>(false)
  const [loading, setLoading] = useState<boolean>(true)
  const [saving, setSaving] = useState<boolean>(false)
  const [error, setError] = useState<string>('')

  // Filtros superiores
  const [filtroBusca, setFiltroBusca] = useState<string>('')
  const [filtroGrupoSuperior, setFiltroGrupoSuperior] = useState<string>('')
  const [filtroStatus, setFiltroStatus] = useState<string>('TODOS')

  // Listas reais
  const [contas, setContas] = useState<PlanoContaRow[]>([])
  const [centrosCusto, setCentrosCusto] = useState<SelectOption[]>([])
  const [selectedConta, setSelectedConta] = useState<PlanoContaRow | null>(null)

  // Formulário Detalhes da Conta Selecionada / Cadastro
  const [codigoEstruturado, setCodigoEstruturado] = useState<string>('')
  const [ativa, setAtiva] = useState<boolean>(true)
  const [nomeConta, setNomeConta] = useState<string>('')
  const [naturezaTipo, setNaturezaTipo] = useState<'RECEITA' | 'DESPESA' | 'ATIVO' | 'PASSIVO'>('RECEITA')
  const [contaSuperiorId, setContaSuperiorId] = useState<string>('')
  const [tipoSaldo, setTipoSaldo] = useState<'ANALITICA' | 'SINTETICA'>('ANALITICA')
  const [nivelHierarquico, setNivelHierarquico] = useState<number>(1)
  const [centroCustoPadraoId, setCentroCustoPadraoId] = useState<string>('')
  const [regrasObservacoes, setRegrasObservacoes] = useState<string>('')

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
          supabase.rpc('erp_has_permission', { p_modulo: 'financeiro', p_acao: 'visualizar' }),
          supabase.rpc('erp_has_permission', { p_modulo: 'financeiro', p_acao: 'editar' }),
        ])

        if (permView !== true) throw new Error('Perfil sem permissão para acessar Plano de Contas.')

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
    const loadCentros = async () => {
      const { data } = await supabase
        .from('erp_centros_custo')
        .select('id, codigo, descricao')
        .eq('empresa_id', empresaId)
        .eq('ativo', true)
        .order('codigo')

      if (!alive) return
      setCentrosCusto(
        (data ?? []).map((c) => ({
          id: c.id,
          label: c.codigo ? `${c.codigo} - ${c.descricao}` : c.descricao,
        }))
      )
    }
    void loadCentros()
    return () => { alive = false }
  }, [empresaId])

  const carregarContas = async () => {
    if (!empresaId) return
    setLoading(true)
    setError('')
    try {
      let query = supabase
        .from('erp_plano_contas')
        .select('*')
        .eq('empresa_id', empresaId)
        .order('codigo_estruturado', { ascending: true })

      if (filtroStatus === 'ATIVAS') query = query.eq('ativa', true)
      if (filtroStatus === 'INATIVAS') query = query.eq('ativa', false)
      if (filtroGrupoSuperior) query = query.eq('conta_superior_id', filtroGrupoSuperior)
      if (filtroBusca.trim()) {
        const termo = filtroBusca.trim()
        query = query.or(`codigo_estruturado.ilike.%${termo}%,nome_conta.ilike.%${termo}%`)
      }

      const { data, error: queryErr } = await query
      if (queryErr) throw queryErr

      setContas((data as PlanoContaRow[]) ?? [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar Plano de Contas.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void carregarContas()
  }, [empresaId, filtroStatus, filtroGrupoSuperior])

  const selecionarConta = (conta: PlanoContaRow) => {
    setSelectedConta(conta)
    setCodigoEstruturado(conta.codigo_estruturado)
    setAtiva(Boolean(conta.ativa))
    setNomeConta(conta.nome_conta)
    setNaturezaTipo(conta.natureza_tipo)
    setContaSuperiorId(conta.conta_superior_id ?? '')
    setTipoSaldo(conta.tipo_saldo)
    setNivelHierarquico(Number(conta.nivel_hierarquico) || 1)
    setCentroCustoPadraoId(conta.centro_custo_padrao_id ?? '')
    setRegrasObservacoes(conta.regras_observacoes ?? '')
  }

  const novaConta = () => {
    setSelectedConta(null)
    setCodigoEstruturado('')
    setAtiva(true)
    setNomeConta('')
    setNaturezaTipo('RECEITA')
    setContaSuperiorId('')
    setTipoSaldo('ANALITICA')
    setNivelHierarquico(1)
    setCentroCustoPadraoId('')
    setRegrasObservacoes('')
  }

  const salvarConta = async () => {
    if (!empresaId || !canEdit) return
    if (!codigoEstruturado.trim() || !nomeConta.trim()) {
      setError('Preencha o Código Estruturado e o Nome da Conta.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const payload = {
        empresa_id: empresaId,
        codigo_estruturado: codigoEstruturado.trim(),
        nome_conta: nomeConta.trim(),
        natureza_tipo: naturezaTipo,
        tipo_saldo: tipoSaldo,
        nivel_hierarquico: nivelHierarquico,
        conta_superior_id: contaSuperiorId || null,
        centro_custo_padrao_id: centroCustoPadraoId || null,
        regras_observacoes: regrasObservacoes.trim() || null,
        ativa,
      }

      if (selectedConta?.id) {
        const { error: updErr } = await supabase
          .from('erp_plano_contas')
          .update(payload)
          .eq('id', selectedConta.id)
          .eq('empresa_id', empresaId)
        if (updErr) throw updErr
      } else {
        const { error: insErr } = await supabase
          .from('erp_plano_contas')
          .insert(payload)
        if (insErr) throw insErr
      }

      await carregarContas()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar conta contábil/gerencial.')
    } finally {
      setSaving(false)
    }
  }

  const exportarCsv = () => {
    if (contas.length === 0) return
    const header = ['Codigo_Estruturado', 'Nome_Conta', 'Natureza', 'Tipo_Saldo', 'Nivel', 'Ativa']
    const rows = contas.map((c) => [
      c.codigo_estruturado,
      `"${(c.nome_conta ?? '').replace(/"/g, '""')}"`,
      c.natureza_tipo,
      c.tipo_saldo,
      c.nivel_hierarquico,
      c.ativa ? 'SIM' : 'NAO',
    ])
    const csv = [header.join(';'), ...rows.map((r) => r.join(';'))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'plano-de-contas.csv'
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  const contasSinteticas = contas.filter((c) => c.tipo_saldo === 'SINTETICA')

  return (
    <div className="pcp-modern-page pcp-hosted-by-synqra" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {error && (
        <div role="alert" style={{ padding: 12, border: '1px solid #F1B8B8', borderRadius: 6, background: '#FFF1F1', color: '#A52727', fontSize: 12 }}>
          {error}
        </div>
      )}

      {/* Barra Superior de Filtros e Ações */}
      <section className="pcp-modern-panel" style={{ padding: '12px 16px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          <input
            type="text"
            aria-label="Código / Nome Conta (Exato)"
            placeholder="Código / Nome Conta (Exato)"
            value={filtroBusca}
            onChange={(e) => setFiltroBusca(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && void carregarContas()}
            style={{ width: 240 }}
          />

          <select
            aria-label="Grupo Superior (Nível)"
            value={filtroGrupoSuperior}
            onChange={(e) => setFiltroGrupoSuperior(e.target.value)}
            style={{ width: 220 }}
          >
            <option value="">Grupo Superior (Todos)</option>
            {contasSinteticas.map((g) => (
              <option key={g.id} value={g.id}>
                {g.codigo_estruturado} - {g.nome_conta}
              </option>
            ))}
          </select>

          <select
            aria-label="Status"
            value={filtroStatus}
            onChange={(e) => setFiltroStatus(e.target.value)}
            style={{ width: 140 }}
          >
Use o código com cuidado.
Status (Todos)
Ativas
Inativas

<div style={{ display: 'flex', gap: 12 }}>
<button type="button" className="erp-btn-secondary" onClick={exportarCsv} disabled={contas.length === 0} style={{ width: 150 }}>
Exportar PDF/Excel

<button type="button" className="erp-btn-primary" onClick={novaConta} disabled={!canEdit} style={{ width: 160 }}>
+ Nova Conta

{/* Split Principal (Flex 1 vs Flex 1, Gap 16px) */}
{/* Coluna Esquerda: Árvore Hierárquica do Plano de Contas */}
<div className="pcp-modern-panel" style={{ flex: 1, minWidth: 340, padding: 12, display: 'flex', flexDirection: 'column', gap: 12 }}>
<h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Árvore Hierárquica do Plano de Contas
<div style={{ flex: 1, overflowX: 'auto', border: '1px solid #d3e3ea', borderRadius: 6 }}>
{contas.length === 0 ? (
) : (
contas.map((c) => {
const isSelected = selectedConta?.id === c.id
const naturezaDC = c.natureza_tipo === 'RECEITA' || c.natureza_tipo === 'PASSIVO' ? 'C' : 'D'
return (
)})
)}

Nível / Código	Nome da Conta	Natureza (D/C)	Analítica/Sintética	Ativa
{loading ? 'Carregando plano de contas...' : 'Nenhuma conta cadastrada'}
{c.codigo_estruturado}
	{c.nome_conta}	{naturezaDC} ({c.natureza_tipo})	{c.tipo_saldo}	{c.ativa ? 'Sim' : 'Não'}

{/* Coluna Direita: Detalhes da Conta Selecionada / Cadastro */}
<div className="pcp-modern-panel" style={{ flex: 1, minWidth: 340, padding: 16, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
<div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
<h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Detalhes da Conta Selecionada / Cadastro
<div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 }}>
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Código Estruturado (Ex: 1.01.01)
<input
id="pc-codigo"
type="text"
value={codigoEstruturado}
onChange={(e) => setCodigoEstruturado(e.target.value)}
style={{ width: 200 }}
/>
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Nome da Conta
<input id="pc-nome" type="text" value={nomeConta} onChange={(e) => setNomeConta(e.target.value)} />
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Natureza / Tipo (Receita|Despesa|Ativo|Passivo)
<select
id="pc-natureza"
value={naturezaTipo}
onChange={(e) => setNaturezaTipo(e.target.value as 'RECEITA' | 'DESPESA' | 'ATIVO' | 'PASSIVO')}
style={{ width: 240 }}
>
Receita
Despesa
Ativo
Passivo

<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Conta Superior / Grupo
<select id="pc-superior" value={contaSuperiorId} onChange={(e) => setContaSuperiorId(e.target.value)}>
Nenhuma (Raiz)
{contasSinteticas
.filter((g) => g.id !== selectedConta?.id)
.map((g) => (

{g.codigo_estruturado} - {g.nome_conta}

))}

<div style={{ display: 'grid', gridTemplateColumns: '200px 1fr', gap: 12 }}>
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Tipo de Saldo (Analítica | Sintética)
<select
id="pc-tipo-saldo"
value={tipoSaldo}
onChange={(e) => setTipoSaldo(e.target.value as 'ANALITICA' | 'SINTETICA')}
>
Analítica
Sintética

<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Nível Hierárquico
<select
id="pc-nivel"
value={nivelHierarquico}
onChange={(e) => setNivelHierarquico(Number(e.target.value))}
>
Nível 1 (Grupo Principal)
Nível 2 (Subgrupo)
Nível 3 (Conta Sintética)
Nível 4 (Conta Analítica)


<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Centro de Custo Vinculado (Padrão)
<select id="pc-centro-custo" value={centroCustoPadraoId} onChange={(e) => setCentroCustoPadraoId(e.target.value)}>
Nenhum
{centrosCusto.map((cc) => (
{cc.label}
))}

<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Regras / Observações
<textarea id="pc-regras" rows={3} value={regrasObservacoes} onChange={(e) => setRegrasObservacoes(e.target.value)} />

<div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
<button type="button" className="erp-btn-secondary" onClick={novaConta} disabled={saving} style={{ width: 120 }}>
Cancelar

<button type="button" className="erp-btn-primary" onClick={() => void salvarConta()} disabled={!canEdit || saving} style={{ width: 160 }}>
Salvar




)
}
