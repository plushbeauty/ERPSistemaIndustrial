import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabaseClient'

type MaquinaOption = {
  id: string
  label: string
}

type OpAtivaRow = {
  id: string
  numero_op: string
  produto_codigo?: string
  produto_descricao?: string
  quantidade_planejada: number
  quantidade_produzida: number
  quantidade_refugo: number
  ciclo_padrao_segundos: number
  ciclo_real_segundos: number
  oee_percentual: number
  status: string
}

type ModoAcaoTouch = 'BOAS' | 'REFUGO' | 'PARADA' | 'TROCA_OPERADOR' | 'LOGIN_CRACHA' | null

export default function TerminalMaquina() {
  const [empresaId, setEmpresaId] = useState<string | null>(null)
  const [canEdit, setCanEdit] = useState<boolean>(false)
  const [loading, setLoading] = useState<boolean>(true)
  const [saving, setSaving] = useState<boolean>(false)
  const [error, setError] = useState<string>('')

  // Seleção de Máquina e OP Ativa
  const [maquinas, setMaquinas] = useState<MaquinaOption[]>([])
  const [maquinaId, setMaquinaId] = useState<string>('')
  const [opAtual, setOpAtual] = useState<OpAtivaRow | null>(null)

  // Controle de Operador e Ações Touch
  const [operadorCracha, setOperadorCracha] = useState<string>('')
  const [modoAcao, setModoAcao] = useState<ModoAcaoTouch>(null)
  const [qtdProduzidaInput, setQtdProduzidaInput] = useState<string>('')
  const [motivoObservacao, setMotivoObservacao] = useState<string>('')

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

        const [permView, permEdit, productionRead] = await Promise.all([
          supabase.rpc('erp_has_permission', { p_modulo: 'pcp', p_acao: 'visualizar' }),
          supabase.rpc('erp_has_permission', { p_modulo: 'pcp', p_acao: 'editar' }),
          supabase.rpc('erp_has_permission', { p_code: 'production.read' }),
        ])
        for (const result of [permView, permEdit, productionRead]) if (result.error) throw result.error
        if (permView.data !== true || productionRead.data !== true) throw new Error('Perfil sem permissão para acessar o Terminal de Máquina.')

        if (alive) {
          setEmpresaId(userRow.empresa_id)
          setCanEdit(permEdit.data === true)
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
    const loadMaquinas = async () => {
      const { data, error: maqErr } = await supabase
        .from('erp_maquinas')
        .select('id, codigo, nome')
        .eq('empresa_id', empresaId)
        .eq('ativo', true)
        .order('nome')

      if (!alive) return
      if (maqErr) {
        setError(maqErr.message)
        return
      }
      setMaquinas((data ?? []).map((m) => ({ id: m.id, label: m.codigo ? `${m.codigo} - ${m.nome}` : m.nome })))
    }
    void loadMaquinas()
    return () => { alive = false }
  }, [empresaId])

  const carregarOpDaMaquina = async () => {
    if (!empresaId || !maquinaId) {
      setOpAtual(null)
      return
    }
    setLoading(true)
    setError('')
    try {
      const { data, error: opErr } = await supabase
        .from('vw_pcp_terminal_maquina_op')
        .select('*')
        .eq('empresa_id', empresaId)
        .eq('maquina_id', maquinaId)
        .in('status', ['EM_PRODUCAO', 'LIBERADA'])
        .order('status', { ascending: true })
        .limit(1)
        .maybeSingle()

      if (opErr) throw opErr
      setOpAtual((data as OpAtivaRow) ?? null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar OP ativa da máquina.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void carregarOpDaMaquina()
  }, [empresaId, maquinaId])

  const cancelarAcao = () => {
    setModoAcao(null)
    setQtdProduzidaInput('')
    setMotivoObservacao('')
  }

  const finalizarApontamento = async () => {
    if (!empresaId || !canEdit || !maquinaId || !modoAcao) return

    if ((modoAcao === 'TROCA_OPERADOR' || modoAcao === 'LOGIN_CRACHA') && !motivoObservacao.trim()) {
      setError('Informe o código/crachá do operador no campo abaixo.')
      return
    }

    if ((modoAcao === 'BOAS' || modoAcao === 'REFUGO') && (!opAtual || Number(qtdProduzidaInput) <= 0)) {
      setError('Selecione uma OP ativa e informe uma quantidade maior que zero.')
      return
    }

    setSaving(true)
    setError('')
    try {
      if (modoAcao === 'TROCA_OPERADOR' || modoAcao === 'LOGIN_CRACHA') {
        setOperadorCracha(motivoObservacao.trim())
        cancelarAcao()
        return
      }

      const { error: rpcErr } = await supabase.rpc('erp_pcp_registrar_apontamento_terminal', {
        p_maquina_id: maquinaId,
        p_ordem_producao_id: opAtual?.id ?? null,
        p_tipo_evento: modoAcao,
        p_quantidade: Number(qtdProduzidaInput) || 0,
        p_operador_cracha: operadorCracha || null,
        p_motivo: motivoObservacao.trim() || null,
      })

      if (rpcErr) throw rpcErr
      cancelarAcao()
      await carregarOpDaMaquina()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao registrar apontamento no terminal.')
    } finally {
      setSaving(false)
    }
  }

  const labelAcaoSelecionada =
    modoAcao === 'BOAS'
      ? 'Ação ativa: Registrar Peças Boas'
      : modoAcao === 'REFUGO'
        ? 'Ação ativa: Registrar Refugo'
        : modoAcao === 'PARADA'
          ? 'Ação ativa: Registrar Parada de Máquina'
          : modoAcao === 'TROCA_OPERADOR'
            ? 'Ação ativa: Troca de Operador (digite o crachá no campo Motivo)'
            : modoAcao === 'LOGIN_CRACHA'
              ? 'Ação ativa: Login Crachá (digite o crachá no campo Motivo)'
              : 'Selecione uma ação para iniciar'

  return (
    <div className="pcp-modern-page pcp-hosted-by-synqra" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {error && (
        <div role="alert" style={{ padding: 12, border: '1px solid #F1B8B8', borderRadius: 6, background: '#FFF1F1', color: '#A52727', fontSize: 12 }}>
          {error}
        </div>
      )}

      {/* Barra Superior: Máquina | OP - Produto | Nova OP | Apontamento Manual */}
      <section className="pcp-modern-panel" style={{ padding: '12px 16px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: 12 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label htmlFor="term-maquina">Máquina / ID / Setor</label>
            <select id="term-maquina" value={maquinaId} onChange={(e) => setMaquinaId(e.target.value)} style={{ width: 220 }}>
              <option value="">Selecione a Máquina</option>
              {maquinas.map((m) => (
                <option key={m.id} value={m.id}>{m.label}</option>
              ))}
            </select>
          </div>

          <div
            style={{
              minWidth: 240,
              height: 36,
              padding: '0 12px',
              border: '1px solid #d3e3ea',
              borderRadius: 5,
              background: '#f4fbfd',
              display: 'flex',
              alignItems: 'center',
              fontSize: 12,
              fontWeight: 700,
              color: '#123b50',
            }}
          >
            {opAtual
              ? `OP: ${opAtual.numero_op}${opAtual.produto_codigo ? ` - ${opAtual.produto_codigo}` : ''}`
              : 'OP - Produto: [Nenhuma OP ativa]'}
          </div>

          {operadorCracha && (
            <div
              style={{
                height: 36,
                padding: '0 12px',
                border: '1px solid #2d8db8',
                borderRadius: 5,
                background: '#eaf4f8',
                display: 'flex',
                alignItems: 'center',
                fontSize: 12,
                fontWeight: 700,
                color: '#123b50',
              }}
            >
              Operador: {operadorCracha}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: 12 }}>
          <button
            type="button"
            className="erp-btn-secondary"
            onClick={() => void carregarOpDaMaquina()}
            disabled={!maquinaId || loading}
            style={{ width: 140 }}
          >
            Atualizar OP
          </button>
          <button
            type="button"
            className="erp-btn-primary"
            onClick={() => setModoAcao('BOAS')}
            disabled={!canEdit || !opAtual}
            style={{ width: 170 }}
          >
            Apontamento Manual
          </button>
        </div>
      </section>

      {/* Split Principal (Flex 1 vs Flex 1): Monitoramento de Produção | Ações & Apontamento Rápido (Touch) */}
      <section style={{ display: 'flex', flexWrap: 'wrap', gap: 16, minHeight: 500 }}>
        {/* Coluna Esquerda: Monitoramento de Produção e OP Atual */}
        <div className="pcp-modern-panel" style={{ flex: 1, minWidth: 320, padding: 16, display: 'flex', gap: 16 }}>
          {/* Pilha Vertical de 4 KPIs (92px cada) */}
          <div style={{ width: 190, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <article className="pcp-dash-card" style={{ height: 92, padding: 10, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center' }}>
<span style={{ fontSize: 11, fontWeight: 600, color: '#5d7482' }}>Meta de Produção (OP)
<strong style={{ fontSize: 18, color: '#123b50', marginTop: 4 }}>
{opAtual ? ${opAtual.quantidade_produzida} pç / ${opAtual.quantidade_planejada} pç : '0 pç / 0 pç'}

<article className="pcp-dash-card" style={{ height: 92, padding: 10, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center' }}>
<span style={{ fontSize: 11, fontWeight: 600, color: '#5d7482' }}>Produção Realizada
<strong style={{ fontSize: 22, color: '#123b50', marginTop: 4 }}>
{opAtual ? ${opAtual.quantidade_produzida} pç : '0 pç'}

<article className="pcp-dash-card" style={{ height: 92, padding: 10, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center' }}>
<span style={{ fontSize: 11, fontWeight: 600, color: '#5d7482' }}>Tempo de Ciclo / Ritmo
<strong style={{ fontSize: 18, color: '#123b50', marginTop: 4 }}>
{opAtual
? ${Number(opAtual.ciclo_real_segundos || 0).toFixed(1)}s / ${Number(opAtual.ciclo_padrao_segundos || 0).toFixed(1)}s
: '0,0s / 0,0s'}

<article className="pcp-dash-card" style={{ height: 92, padding: 10, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center' }}>
<span style={{ fontSize: 11, fontWeight: 600, color: '#5d7482' }}>OEE da OP
<strong style={{ fontSize: 22, color: '#123b50', marginTop: 4 }}>
{opAtual
? ${Number(opAtual.oee_percentual || 0).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%
: '0,0%'}


{/* Painel Central de Status da Máquina / OP */}
<div
style={{
flex: 1,
border: '1px solid #d3e3ea',
borderRadius: 8,
background: '#f4fbfd',
padding: 16,
display: 'flex',
flexDirection: 'column',
justifyContent: 'space-between',
alignItems: 'center',
textAlign: 'center',
}}
>
<h2 style={{ margin: 0, fontSize: 14, fontWeight: 700, alignSelf: 'flex-start' }}>
Monitoramento de Produção e OP Atual
<div style={{ padding: '12px 18px', border: '1px solid #d3e3ea', borderRadius: 6, background: '#fff', fontSize: 12, fontWeight: 600, color: '#5d7482' }}>
{loading
? 'Carregando dados da máquina...'
: !maquinaId
? 'Aguardando Seleção de Máquina'
: !opAtual
? 'Nenhuma OP liberada ou em produção para esta máquina'
: ${opAtual.produto_descricao ?? opAtual.numero_op} • Refugo: ${opAtual.quantidade_refugo} pç • Status: ${opAtual.status}}
<div style={{ padding: '10px 16px', border: '1px dashed #2d8db8', borderRadius: 6, background: '#fff', fontSize: 12, fontWeight: 700, color: '#123b50' }}>
{labelAcaoSelecionada}


{/* Coluna Direita: Ações & Apontamento Rápido (Touch) */}
<div className="pcp-modern-panel" style={{ flex: 1, minWidth: 320, padding: 16, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16 }}>
<div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
<h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Ações & Apontamento Rápido (Touch)
{/* Linha 1 de Botões Touch (92px altura) */}
<div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
<button
type="button"
className={modoAcao === 'BOAS' ? 'erp-btn-primary' : 'erp-btn-secondary'}
onClick={() => setModoAcao('BOAS')}
disabled={!canEdit || !opAtual}
style={{ height: 92, fontSize: 13, fontWeight: 700 }}
>
Registrar Boas
<button
type="button"
className={modoAcao === 'REFUGO' ? 'erp-btn-primary' : 'erp-btn-secondary'}
onClick={() => setModoAcao('REFUGO')}
disabled={!canEdit || !opAtual}
style={{ height: 92, fontSize: 13, fontWeight: 700 }}
>
Registrar Refugo
<button
type="button"
className={modoAcao === 'PARADA' ? 'erp-btn-primary' : 'erp-btn-secondary'}
onClick={() => setModoAcao('PARADA')}
disabled={!canEdit || !maquinaId}
style={{ height: 92, fontSize: 13, fontWeight: 700 }}
>
Registrar Parada

{/* Linha 2 de Botões Touch (92px altura) */}
<div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
<button
type="button"
className={modoAcao === 'TROCA_OPERADOR' ? 'erp-btn-primary' : 'erp-btn-secondary'}
onClick={() => setModoAcao('TROCA_OPERADOR')}
disabled={!canEdit}
style={{ height: 92, fontSize: 13, fontWeight: 700 }}
>
Troca Operador
<button
type="button"
className={modoAcao === 'LOGIN_CRACHA' ? 'erp-btn-primary' : 'erp-btn-secondary'}
onClick={() => setModoAcao('LOGIN_CRACHA')}
disabled={!canEdit}
style={{ height: 92, fontSize: 13, fontWeight: 700 }}
>
Login Crachá

{/* Campo Touch Qtd. Produzida (Scanner/Touch) */}
<div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
Qtd. Produzida (Scanner/Touch)
<input
id="term-qtd-touch"
type="number"
inputMode="numeric"
min="0"
step="any"
value={qtdProduzidaInput}
onChange={(e) => setQtdProduzidaInput(e.target.value)}
disabled={modoAcao !== 'BOAS' && modoAcao !== 'REFUGO'}
style={{ height: 56, fontSize: 20, fontWeight: 700, textAlign: 'center' }}
/>
{/* Campo Touch Motivo Parada / Refugo / Crachá */}
<div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
Motivo Parada / Refugo (opcional)
<input
id="term-motivo-touch"
type="text"
value={motivoObservacao}
onChange={(e) => setMotivoObservacao(e.target.value)}
style={{ height: 56, fontSize: 14 }}
/>

{/* Rodapé: Cancelar | Finalizar Apontamento */}
<div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
<button
type="button"
className="erp-btn-secondary"
onClick={cancelarAcao}
disabled={!modoAcao || saving}
style={{ width: 120 }}
>
Cancelar

<button
type="button"
className="erp-btn-primary"
onClick={() => void finalizarApontamento()}
disabled={!modoAcao || !canEdit || saving}
style={{ width: 190 }}
>
Finalizar Apontamento




)
}
