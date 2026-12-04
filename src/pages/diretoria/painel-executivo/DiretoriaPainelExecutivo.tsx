/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-04
 * @REVISAO: REV-DIRETORIA-PAINEL-EXECUTIVO-20261204-01
 * @FINALIDADE: Apresentar indicadores executivos consolidados da empresa autenticada, com origem nos módulos operacionais.
 * @STATUS_APROVACAO: INTEGRAÇÃO DE ROTA AUTORIZADA EM 2026-12-04; PADRONIZAÇÃO VISUAL E HOMOLOGAÇÃO FUNCIONAL PENDENTES.
 */
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../../lib/supabaseClient'

type IndicadoresExecutivos = {
  oee_medio_fabrica: number
  taxa_reaproveitamento_reciclados: number
  faturamento_total: number
  carteira_pedidos_aberta: number
  contas_receber_aberto: number
  contas_pagar_aberto: number
  saldo_estoque_valor: number
  oms_manutencao_abertas: number
  ops_em_andamento: number
  indice_qualidade_medio: number
}

export default function DiretoriaPainelExecutivo() {
  const navigate = useNavigate()
  const [empresaId, setEmpresaId] = useState<string | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string>('')
  const [dados, setDados] = useState<IndicadoresExecutivos | null>(null)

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

        const { data: permView, error: permErr } = await supabase.rpc('erp_has_permission', {
          p_modulo: 'pcp',
          p_acao: 'visualizar',
        })
        if (permErr) throw permErr
        if (permView !== true) throw new Error('Perfil sem permissão para acessar o Painel Executivo.')

        if (alive) setEmpresaId(userRow.empresa_id)
      } catch (err) {
        if (alive) setError(err instanceof Error ? err.message : 'Erro ao validar permissões.')
      } finally {
        if (alive) setLoading(false)
      }
    }
    void init()
    return () => { alive = false }
  }, [])

  const carregarIndicadores = async () => {
    if (!empresaId) return
    setLoading(true)
    setError('')
    try {
      const { data, error: viewErr } = await supabase
        .from('vw_exec_painel_diretoria')
        .select('*')
        .eq('empresa_id', empresaId)
        .maybeSingle()

      if (viewErr) throw viewErr
      setDados((data as IndicadoresExecutivos) ?? null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar indicadores consolidados.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void carregarIndicadores()
  }, [empresaId])

  const formatBRL = (val: number | undefined) =>
    (Number(val) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

  const formatPct = (val: number | undefined) =>
    `${(Number(val) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`

  return (
    <div className="pcp-modern-page pcp-hosted-by-synqra" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {error && (
        <div role="alert" style={{ padding: 12, border: '1px solid #F1B8B8', borderRadius: 6, background: '#FFF1F1', color: '#A52727', fontSize: 12 }}>
          {error}
        </div>
      )}

      {/* Barra Superior */}
      <section className="pcp-modern-panel" style={{ padding: '12px 16px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <div>
          <strong style={{ fontSize: 15, color: '#123b50' }}>Visão Executiva Consolidada — SYNQRA ERP Industrial</strong>
          <div style={{ fontSize: 12, color: '#5d7482' }}>Indicadores integrados de Produção, Moagem, Qualidade, Estoque, Comercial e Financeiro</div>
        </div>

        <button type="button" className="erp-btn-primary" onClick={() => void carregarIndicadores()} disabled={loading} style={{ width: 170 }}>
          {loading ? 'Atualizando...' : 'Atualizar Indicadores'}
        </button>
      </section>

      {/* Linha 1 de 4 KPIs Industriais */}
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 16 }}>
        <article className="pcp-dash-card" style={{ height: 92, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
          <span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>OEE Médio da Fábrica</span>
          <strong style={{ fontSize: 24, color: '#123b50', marginTop: 4 }}>{formatPct(dados?.oee_medio_fabrica)}</strong>
        </article>

        <article className="pcp-dash-card" style={{ height: 92, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
          <span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Reaproveitamento Moídos</span>
          <strong style={{ fontSize: 24, color: '#123b50', marginTop: 4 }}>{formatPct(dados?.taxa_reaproveitamento_reciclados)}</strong>
        </article>

        <article className="pcp-dash-card" style={{ height: 92, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
          <span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Índice Qualidade (1ª Peça)</span>
          <strong style={{ fontSize: 24, color: '#123b50', marginTop: 4 }}>{formatPct(dados?.indice_qualidade_medio)}</strong>
        </article>

        <article className="pcp-dash-card" style={{ height: 92, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
          <span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>OPs Ativas / OMs Abertas</span>
          <strong style={{ fontSize: 22, color: '#123b50', marginTop: 4 }}>
            {dados?.ops_em_andamento ?? 0} OPs • {dados?.oms_manutencao_abertas ?? 0} OMs
          </strong>
        </article>
      </section>

      {/* Linha 2 de 4 KPIs Comerciais & Financeiros */}
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 16 }}>
        <article className="pcp-dash-card" style={{ height: 92, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
          <span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Faturamento Realizado</span>
          <strong style={{ fontSize: 21, color: '#123b50', marginTop: 4 }}>{formatBRL(dados?.faturamento_total)}</strong>
        </article>

        <article className="pcp-dash-card" style={{ height: 92, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
          <span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Contas a Receber (Aberto)</span>
          <strong style={{ fontSize: 21, color: '#123b50', marginTop: 4 }}>{formatBRL(dados?.contas_receber_aberto)}</strong>
        </article>

        <article className="pcp-dash-card" style={{ height: 92, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
          <span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Contas a Pagar (Aberto)</span>
          <strong style={{ fontSize: 21, color: '#123b50', marginTop: 4 }}>{formatBRL(dados?.contas_pagar_aberto)}</strong>
        </article>

        <article className="pcp-dash-card" style={{ height: 92, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
          <span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Valor Total em Almoxarifado</span>
          <strong style={{ fontSize: 21, color: '#123b50', marginTop: 4 }}>{formatBRL(dados?.saldo_estoque_valor)}</strong>
        </article>
      </section>

      {/* Painel Inferior de Acesso Rápido por Área */}
      <section className="pcp-modern-panel" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Acesso Direto aos Módulos Operacionais</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
          <button type="button" className="erp-btn-secondary" onClick={() => navigate('/pcp/capacidade')}>
            PCP • Capacidade &amp; Carga
          </button>
          <button type="button" className="erp-btn-secondary" onClick={() => navigate('/producao/chao-fabrica-mes')}>
            Chão de Fábrica • MES
          </button>
          <button type="button" className="erp-btn-secondary" onClick={() => navigate('/producao/controle-moagem-mistura')}>
            Moagem &amp; Mistura Rastreável
          </button>
          <button type="button" className="erp-btn-secondary" onClick={() => navigate('/financeiro/dre-gerencial')}>
            Financeiro • DRE Gerencial
          </button>
        </div>
      </section>
    </div>
  )
}
