import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabaseClient'
import { fetchAllPages } from '../../../lib/supabasePagination'

type LoteMoidoRow = {
  id: string
  codigo_lote_moido: string
  polimero_codigo: string
  polimero_descricao: string
  tipo_origem: 'GALHO_INJECAO' | 'APARA' | 'PECA_REFUGO'
  lote_virgem_origem: string | null
  ordem_producao_origem: string | null
  maquina_origem: string | null
  peso_gerado_kg: number
  saldo_disponivel_kg: number
  status: 'DISPONIVEL' | 'CONSUMIDO' | 'BLOQUEADO'
  data_moagem: string
}

type ComponenteMisturaItem = {
  tempId: string
  tipo_material: 'VIRGEM' | 'RECICLADO'
  lote_moido_id: string | null
  codigo_lote: string
  percentual: number
  peso_kg: number
  origem_rastreabilidade: string
}

type RastreabilidadeConsultaRow = {
  mistura_id: string
  codigo_lote_mistura: string
  lote_principal_virgem: string
  produto_destino_codigo: string | null
  peso_total_mistura_kg: number
  data_mistura: string
  tipo_material: 'VIRGEM' | 'RECICLADO'
  codigo_lote_componente: string
  percentual: number
  peso_componente_kg: number
  lote_virgem_origem: string | null
  ordem_producao_origem: string | null
  maquina_origem: string | null
}

export default function ControleMoagemMistura() {
  const [empresaId, setEmpresaId] = useState<string | null>(null)
  const [canEdit, setCanEdit] = useState<boolean>(false)
  const [loading, setLoading] = useState<boolean>(true)
  const [saving, setSaving] = useState<boolean>(false)
  const [error, setError] = useState<string>('')

  // Filtros superiores
  const [filtroBuscaLote, setFiltroBuscaLote] = useState<string>('')
  const [filtroPolimero, setFiltroPolimero] = useState<string>('')
  const [filtroStatus, setFiltroStatus] = useState<string>('TODOS')

  // Dados reais
  const [lotesMoidos, setLotesMoidos] = useState<LoteMoidoRow[]>([])
  const [rastreabilidadeList, setRastreabilidadeList] = useState<RastreabilidadeConsultaRow[]>([])

  // Modal / Painel inline: Registrar Lote de Moagem (Galhos)
  const [painelNovoMoidoAberto, setPainelNovoMoidoAberto] = useState<boolean>(false)
  const [novoMoidoCodigo, setNovoMoidoCodigo] = useState<string>('')
  const [novoMoidoPolimero, setNovoMoidoPolimero] = useState<string>('')
  const [novoMoidoTipo, setNovoMoidoTipo] = useState<'GALHO_INJECAO' | 'APARA' | 'PECA_REFUGO'>('GALHO_INJECAO')
  const [novoMoidoLoteVirgemOrigem, setNovoMoidoLoteVirgemOrigem] = useState<string>('')
  const [novoMoidoOpOrigem, setNovoMoidoOpOrigem] = useState<string>('')
  const [novoMoidoMaquinaOrigem, setNovoMoidoMaquinaOrigem] = useState<string>('')
  const [novoMoidoPesoKg, setNovoMoidoPesoKg] = useState<string>('')

  // Formulário Direita: Composição de Mistura (Lote Principal Virgem + % Lote Reciclado)
  const [codigoLoteMistura, setCodigoLoteMistura] = useState<string>('')
  const [lotePrincipalVirgem, setLotePrincipalVirgem] = useState<string>('')
  const [percentualVirgem, setPercentualVirgem] = useState<string>('70')
  const [pesoTotalMisturaKg, setPesoTotalMisturaKg] = useState<string>('100')
  const [produtoDestinoCodigo, setProdutoDestinoCodigo] = useState<string>('')
  const [loteRecicladoSelecionadoId, setLoteRecicladoSelecionadoId] = useState<string>('')
  const [percentualRecicladoAdd, setPercentualRecicladoAdd] = useState<string>('30')
  const [recicladosAdicionados, setRecicladosAdicionados] = useState<ComponenteMisturaItem[]>([])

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

        const [permView, permEdit] = await Promise.all([
          supabase.rpc('erp_has_permission', { p_modulo: 'pcp', p_acao: 'visualizar' }),
          supabase.rpc('erp_has_permission', { p_modulo: 'pcp', p_acao: 'editar' }),
        ])
        for (const result of [permView, permEdit]) if (result.error) throw result.error
        if (permView.data !== true) throw new Error('Perfil sem permissão para acessar Controle de Lotes de Moagem.')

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

  const carregarDados = async () => {
    if (!empresaId) return
    setLoading(true)
    setError('')
    try {
      const moidosData = await fetchAllPages<LoteMoidoRow>((from, to) => {
        let query = supabase.from('erp_moagem_lotes').select('*', { count: 'exact' }).eq('empresa_id', empresaId).order('created_at', { ascending: false }).range(from, to)
        if (filtroStatus !== 'TODOS') query = query.eq('status', filtroStatus)
        if (filtroPolimero.trim()) query = query.ilike('polimero_codigo', '%' + filtroPolimero.trim() + '%')
        if (filtroBuscaLote.trim()) {
          const termo = filtroBuscaLote.trim()
          query = query.or('codigo_lote_moido.ilike.%' + termo + '%,lote_virgem_origem.ilike.%' + termo + '%,ordem_producao_origem.ilike.%' + termo + '%')
        }
        return query
      })

      const rastrData = await fetchAllPages<RastreabilidadeConsultaRow>((from, to) => {
        let query = supabase.from('vw_pcp_rastreabilidade_mistura').select('*', { count: 'exact' }).eq('empresa_id', empresaId).order('data_mistura', { ascending: false }).range(from, to)
        if (filtroBuscaLote.trim()) {
          const termo = filtroBuscaLote.trim()
          query = query.or('codigo_lote_mistura.ilike.%' + termo + '%,lote_principal_virgem.ilike.%' + termo + '%,codigo_lote_componente.ilike.%' + termo + '%')
        }
        return query
      })

      setLotesMoidos(moidosData)
      setRastreabilidadeList(rastrData)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar lotes de moagem e rastreabilidade.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void carregarDados()
  }, [empresaId, filtroStatus])

  const salvarNovoLoteMoido = async () => {
    if (!empresaId || !canEdit) return
    if (!novoMoidoCodigo.trim() || !novoMoidoPolimero.trim() || Number(novoMoidoPesoKg) <= 0) {
      setError('Preencha Código do Lote Moído, Código do Polímero/Resina e Peso Gerado (kg).')
      return
    }
    setSaving(true)
    setError('')
    try {
      const { error: rpcErr } = await supabase.rpc('erp_prod_registrar_lote_moagem', {
        p_codigo_lote_moido: novoMoidoCodigo.trim(),
        p_polimero_codigo: novoMoidoPolimero.trim(),
        p_tipo_origem: novoMoidoTipo,
        p_lote_virgem_origem: novoMoidoLoteVirgemOrigem.trim() || null,
        p_ordem_producao_origem: novoMoidoOpOrigem.trim() || null,
        p_maquina_origem: novoMoidoMaquinaOrigem.trim() || null,
        p_peso_gerado_kg: Number(novoMoidoPesoKg),
      })

      if (rpcErr) throw rpcErr
      setPainelNovoMoidoAberto(false)
      setNovoMoidoCodigo('')
      setNovoMoidoPolimero('')
      setNovoMoidoLoteVirgemOrigem('')
      setNovoMoidoOpOrigem('')
      setNovoMoidoMaquinaOrigem('')
      setNovoMoidoPesoKg('')
      await carregarDados()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao registrar lote de moagem.')
    } finally {
      setSaving(false)
    }
  }

  const adicionarRecicladoNaMistura = () => {
    const loteObj = lotesMoidos.find((l) => l.id === loteRecicladoSelecionadoId)
    const pct = Number(percentualRecicladoAdd) || 0
    const pesoTotal = Number(pesoTotalMisturaKg) || 0

    if (!loteObj || pct <= 0 || pesoTotal <= 0) {
      setError('Selecione um Lote Reciclado disponível e informe percentual e peso total válidos.')
      return
    }

    const pesoNecessario = (pesoTotal * pct) / 100
    if (pesoNecessario > loteObj.saldo_disponivel_kg) {
      setError(`Saldo insuficiente no lote ${loteObj.codigo_lote_moido} (Disponível: ${loteObj.saldo_disponivel_kg.toFixed(2)} kg).`)
      return
    }

    setError('')
    setRecicladosAdicionados((prev) => [
      ...prev.filter((item) => item.lote_moido_id !== loteObj.id),
      {
        tempId: `${loteObj.id}-${Date.now()}`,
        tipo_material: 'RECICLADO',
        lote_moido_id: loteObj.id,
        codigo_lote: loteObj.codigo_lote_moido,
        percentual: pct,
        peso_kg: Number(pesoNecessario.toFixed(3)),
        origem_rastreabilidade: `OP: ${loteObj.ordem_producao_origem ?? '-'} | Virgem Origem: ${loteObj.lote_virgem_origem ?? '-'}`,
      },
    ])
  }

  const removerRecicladoDaMistura = (tempId: string) => {
    setRecicladosAdicionados((prev) => prev.filter((item) => item.tempId !== tempId))
  }

  const pesoTotalNum = Math.max(Number(pesoTotalMisturaKg) || 0, 0)
  const pctVirgemNum = Math.max(Number(percentualVirgem) || 0, 0)
  const pesoVirgemKg = Number(((pesoTotalNum * pctVirgemNum) / 100).toFixed(3))
  const pctRecicladosSoma = recicladosAdicionados.reduce((acc, r) => acc + r.percentual, 0)
  const percentualTotalMistura = pctVirgemNum + pctRecicladosSoma

  const confirmarMisturaRastreavel = async () => {
    if (!empresaId || !canEdit) return
    if (!codigoLoteMistura.trim() || !lotePrincipalVirgem.trim() || pesoTotalNum <= 0) {
setError('Informe o Código do Lote de Mistura, o Lote Principal (Virgem) e o Peso Total (kg).')
return
}
if (Math.abs(percentualTotalMistura - 100) > 0.01) {
setError(`A soma das porcentagens da mistura deve ser exatamente 100% (Atual: ${percentualTotalMistura.toFixed(1)}%).`)
return
}
setSaving(true)
setError('')
try {
const componentesPayload = [
{
tipo_material: 'VIRGEM',
lote_moido_id: null,
codigo_lote: lotePrincipalVirgem.trim(),
percentual: pctVirgemNum,
peso_kg: pesoVirgemKg,
},
...recicladosAdicionados.map((r) => ({
tipo_material: 'RECICLADO',
lote_moido_id: r.lote_moido_id,
codigo_lote: r.codigo_lote,
percentual: r.percentual,
peso_kg: r.peso_kg,
})),
]
const { error: rpcErr } = await supabase.rpc('erp_prod_criar_mistura_rastreavel', {
p_codigo_lote_mistura: codigoLoteMistura.trim(),
p_lote_principal_virgem: lotePrincipalVirgem.trim(),
p_produto_destino_codigo: produtoDestinoCodigo.trim() || null,
p_peso_total_kg: pesoTotalNum,
p_componentes: componentesPayload,
})
if (rpcErr) throw rpcErr
setCodigoLoteMistura('')
setLotePrincipalVirgem('')
setProdutoDestinoCodigo('')
setRecicladosAdicionados([])
await carregarDados()
} catch (err) {
setError(err instanceof Error ? err.message : 'Erro ao gravar mistura rastreável.')
} finally {
setSaving(false)
}
}
// Cálculo dos 4 KPIs reais
const saldoMoidoTotalKg = lotesMoidos
.filter((l) => l.status === 'DISPONIVEL')
.reduce((acc, l) => acc + (Number(l.saldo_disponivel_kg) || 0), 0)
const lotesAtivosCount = lotesMoidos.filter((l) => l.status === 'DISPONIVEL' && Number(l.saldo_disponivel_kg) > 0).length
const misturasGeradasCount = new Set(rastreabilidadeList.map((r) => r.mistura_id)).size
const mediaRecicladoPct =
rastreabilidadeList.filter((r) => r.tipo_material === 'RECICLADO').length > 0
? rastreabilidadeList
.filter((r) => r.tipo_material === 'RECICLADO')
.reduce((acc, r) => acc + Number(r.percentual), 0) /
new Set(rastreabilidadeList.filter((r) => r.tipo_material === 'RECICLADO').map((r) => r.mistura_id)).size
: 0
return (
<div className="pcp-modern-page pcp-hosted-by-synqra pcp-moagem-touch" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
{error && (
<div role="alert" style={{ padding: 12, border: '1px solid #F1B8B8', borderRadius: 6, background: '#FFF1F1', color: '#A52727', fontSize: 12 }}>
{error}

)}
{/* Barra Superior de Filtros e Ação */}
<div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Rastrear Lote (Mistura / Reciclado / Virgem / OP)
<input
id="moag-busca"
type="text"
value={filtroBuscaLote}
onChange={(e) => setFiltroBuscaLote(e.target.value)}
onKeyDown={(e) => e.key === 'Enter' && void carregarDados()}
style={{ width: 260 }}
/>
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Polímero / Resina
<input
id="moag-polimero"
type="text"
value={filtroPolimero}
onChange={(e) => setFiltroPolimero(e.target.value)}
onBlur={() => void carregarDados()}
style={{ width: 160 }}
/>
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Status Lote Moído
<select id="moag-status" value={filtroStatus} onChange={(e) => setFiltroStatus(e.target.value)} style={{ width: 160 }}>
Todos
Disponível
Consumido
Bloqueado


<button
type="button"
className="erp-btn-primary"
onClick={() => setPainelNovoMoidoAberto((v) => !v)}
disabled={!canEdit}
style={{ width: 210 }}
>
+ Registrar Moagem (Galhos)
{/* Painel Inline para Registrar Lote de Moagem oriundo de Galhos/Aparas */}
{painelNovoMoidoAberto && (
<h3 style={{ margin: 0, fontSize: 13, fontWeight: 700 }}>Novo Lote de Moagem (Origem de Galhos / Aparas / Refugo)
<div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12 }}>
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Código Lote Moído *
<input id="nm-codigo" type="text" value={novoMoidoCodigo} onChange={(e) => setNovoMoidoCodigo(e.target.value)} />

<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Código Resina / Material *
<input id="nm-polimero" type="text" value={novoMoidoPolimero} onChange={(e) => setNovoMoidoPolimero(e.target.value)} />

<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Origem do Resíduo
<select id="nm-tipo" value={novoMoidoTipo} onChange={(e) => setNovoMoidoTipo(e.target.value as 'GALHO_INJECAO' | 'APARA' | 'PECA_REFUGO')}>
Galho de Injeção
Apara / Rebarba
Peça Refugada Moída


<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Lote Virgem de Origem
<input id="nm-virgem" type="text" value={novoMoidoLoteVirgemOrigem} onChange={(e) => setNovoMoidoLoteVirgemOrigem(e.target.value)} />

<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
OP de Origem
<input id="nm-op" type="text" value={novoMoidoOpOrigem} onChange={(e) => setNovoMoidoOpOrigem(e.target.value)} />

<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Máquina / Moinho
<input id="nm-maq" type="text" value={novoMoidoMaquinaOrigem} onChange={(e) => setNovoMoidoMaquinaOrigem(e.target.value)} />

<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Peso Moído (kg) *
<input id="nm-peso" type="number" step="0.01" min="0" value={novoMoidoPesoKg} onChange={(e) => setNovoMoidoPesoKg(e.target.value)} />


<div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
<button type="button" className="erp-btn-secondary" onClick={() => setPainelNovoMoidoAberto(false)}>Cancelar
<button type="button" className="erp-btn-primary" onClick={() => void salvarNovoLoteMoido()} disabled={saving}>Salvar Lote Moído

)}
{/* Linha de 4 Cards KPI (Altura 92px) */}
<article className="pcp-dash-card" style={{ height: 92, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
<span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Saldo Moído Disponível (kg)
<strong style={{ fontSize: 22, color: '#123b50', marginTop: 4 }}>
{saldoMoidoTotalKg.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} kg

<article className="pcp-dash-card" style={{ height: 92, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
<span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Lotes Moídos Ativos
<strong style={{ fontSize: 24, color: '#123b50', marginTop: 4 }}>{lotesAtivosCount}
<article className="pcp-dash-card" style={{ height: 92, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
<span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Misturas Rastreáveis
<strong style={{ fontSize: 24, color: '#123b50', marginTop: 4 }}>{misturasGeradasCount}
<article className="pcp-dash-card" style={{ height: 92, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
<span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>% Médio Reciclado na Mistura
<strong style={{ fontSize: 24, color: '#123b50', marginTop: 4 }}>
{mediaRecicladoPct.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%

{/* Split Principal: Lotes de Moagem & Rastreabilidade (Flex 1.15) | Formular Mistura Virgem + % Reciclado (Flex 0.85) */}
{/* Coluna Esquerda /}
<div style={{ flex: 1.15, minWidth: 360, display: 'flex', flexDirection: 'column', gap: 16 }}>
{/ Tabela 1: Estoque de Lotes Moídos (Galhos) */}
<div className="pcp-modern-panel" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
<h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Lotes de Moagem Disponíveis (Galhos & Aparas)
<div style={{ overflowX: 'auto', border: '1px solid #d3e3ea', borderRadius: 6 }}>
{lotesMoidos.length === 0 ? (
) : (
lotesMoidos.map((l) => (
))
)}

Lote Moído	Polímero	Origem (OP / Lote Virgem)	Saldo (kg)	Status
{loading ? 'Carregando lotes de moagem...' : 'Nenhum lote de moagem registrado'}
{l.codigo_lote_moido}
	{l.polimero_codigo}	OP: {l.ordem_producao_origem ?? '-'} | Virgem: {l.lote_virgem_origem ?? '-'}	{Number(l.saldo_disponivel_kg).toFixed(2)}	{l.status}

{/* Tabela 2: Árvore de Rastreabilidade (Lote Mistura -> Lote Principal Virgem + Lotes Reciclados) */}
<div className="pcp-modern-panel" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
<h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Rastreabilidade da Mistura (Origem Virgem & Reciclado)
<div style={{ overflowX: 'auto', border: '1px solid #d3e3ea', borderRadius: 6 }}>
{rastreabilidadeList.length === 0 ? (
) : (
rastreabilidadeList.map((r, idx) => (
))
)}

Lote Mistura	Lote Principal (Virgem)	Componente	% Mistura	Peso (kg)	Origem Rastreável
Nenhuma mistura formulada encontrada
{r.codigo_lote_mistura}
	{r.lote_principal_virgem}	{r.tipo_material}: {r.codigo_lote_componente}	{Number(r.percentual).toFixed(1)}%	{Number(r.peso_componente_kg).toFixed(2)}	{r.tipo_material === 'VIRGEM'
? 'Lote Principal Virgem'
: OP ${r.ordem_producao_origem ?? '-'} / Virgem ${r.lote_virgem_origem ?? '-'}}

{/* Coluna Direita: Formular Mistura (Lote Principal Virgem + % Lotes Reciclados) */}
<div className="pcp-modern-panel" style={{ flex: 0.85, minWidth: 320, padding: 16, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
<div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
<h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Formular Mistura (Virgem + % Reciclado)
<div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Novo Lote de Mistura *
<input id="mist-codigo" type="text" value={codigoLoteMistura} onChange={(e) => setCodigoLoteMistura(e.target.value)} />
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Peso Total da Mistura (kg) *
<input id="mist-peso-total" type="number" step="0.01" min="0" value={pesoTotalMisturaKg} onChange={(e) => setPesoTotalMisturaKg(e.target.value)} />

<div style={{ display: 'grid', gridTemplateColumns: '1fr 110px', gap: 12 }}>
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Lote Principal (Material Virgem) *
<input id="mist-lote-virgem" type="text" value={lotePrincipalVirgem} onChange={(e) => setLotePrincipalVirgem(e.target.value)} />
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
% Virgem
<input id="mist-pct-virgem" type="number" step="0.1" min="0" max="100" value={percentualVirgem} onChange={(e) => setPercentualVirgem(e.target.value)} />

<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Produto / OP Destino (Opcional)
<input id="mist-prod-dest" type="text" value={produtoDestinoCodigo} onChange={(e) => setProdutoDestinoCodigo(e.target.value)} />
{/* Adicionar Lote Reciclado na Mistura */}
<div style={{ padding: 12, border: '1px solid #d3e3ea', borderRadius: 6, background: '#f4fbfd', display: 'flex', flexDirection: 'column', gap: 8 }}>
<strong style={{ fontSize: 12 }}>Adicionar Lote Reciclado / Moído na Mistura
<div style={{ display: 'grid', gridTemplateColumns: '1fr 90px auto', gap: 8, alignItems: 'flex-end' }}>
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Lote Reciclado
<select id="mist-sel-rec" value={loteRecicladoSelecionadoId} onChange={(e) => setLoteRecicladoSelecionadoId(e.target.value)}>
Selecione
{lotesMoidos
.filter((l) => l.status === 'DISPONIVEL' && Number(l.saldo_disponivel_kg) > 0)
.map((l) => (

{l.codigo_lote_moido} ({Number(l.saldo_disponivel_kg).toFixed(1)}kg)

))}

<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
% Rec.
<input id="mist-pct-rec" type="number" step="0.1" min="0" max="100" value={percentualRecicladoAdd} onChange={(e) => setPercentualRecicladoAdd(e.target.value)} />
+ Incluir


{/* Resumo da Composição % */}
<div style={{ border: '1px solid #d3e3ea', borderRadius: 6, overflow: 'hidden' }}>
{recicladosAdicionados.map((r) => (
))}

Tipo	Lote	%	Peso (kg)	Ação
VIRGEM
	{lotePrincipalVirgem || '-'}	{pctVirgemNum.toFixed(1)}%	{pesoVirgemKg.toFixed(2)}	Principal
RECICLADO
	{r.codigo_lote}	{r.percentual.toFixed(1)}%	{r.peso_kg.toFixed(2)}	

<div
style={{
padding: '8px 12px',
borderRadius: 6,
border: Math.abs(percentualTotalMistura - 100) <= 0.01 ? '1px solid #2d8db8' : '1px solid #b42318',
background: Math.abs(percentualTotalMistura - 100) <= 0.01 ? '#eaf4f8' : '#fde8e8',
display: 'flex',
justifyContent: 'space-between',
fontSize: 12,
fontWeight: 700,
}}
>
Total da Formulação (Obrigatório 100%):
{percentualTotalMistura.toFixed(1)}% ({pesoTotalNum.toFixed(2)} kg)

<button
type="button"
className="erp-btn-primary"
onClick={() => void confirmarMisturaRastreavel()}
disabled={!canEdit || saving || Math.abs(percentualTotalMistura - 100) > 0.01}
style={{ width: '100%' }}
>
Gravar Mistura & Amarrar Rastreabilidade



)
}<style>{`@media (max-width: 1024px) { .pcp-moagem-touch button, .pcp-moagem-touch input, .pcp-moagem-touch select, .pcp-moagem-touch textarea { min-height: 40px !important; } }`}</style>

