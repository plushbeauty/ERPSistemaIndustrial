import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { supabase } from '../../../lib/supabaseClient'

type TituloFinanceiroDetalhe = {
  id: string
  tipo_operacao: 'PAGAR' | 'RECEBER'
  documento_nf: string
  parceiro_nome: string
  data_emissao: string | null
  data_vencimento: string
  categoria_centro_custo: string
  valor_original: number
  saldo_aberto: number
  status: string
}

type SelectOption = {
  id: string
  label: string
}

export default function FinanceiroBaixaTitulo() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const tituloIdParam = searchParams.get('titulo_id')

  const [empresaId, setEmpresaId] = useState<string | null>(null)
  const [canEdit, setCanEdit] = useState<boolean>(false)
  const [loading, setLoading] = useState<boolean>(true)
  const [saving, setSaving] = useState<boolean>(false)
  const [error, setError] = useState<string>('')

  // Dados do título selecionado (somente leitura)
  const [titulo, setTitulo] = useState<TituloFinanceiroDetalhe | null>(null)
  const [contasBancarias, setContasBancarias] = useState<SelectOption[]>([])

  // Formulário de Liquidação / Baixa
  const [dataBaixa, setDataBaixa] = useState<string>(() => new Date().toISOString().slice(0, 10))
  const [contaBancariaId, setContaBancariaId] = useState<string>('')
  const [formaPagamento, setFormaPagamento] = useState<string>('PIX')
  const [valorPrincipal, setValorPrincipal] = useState<string>('')
  const [jurosMulta, setJurosMulta] = useState<string>('0')
  const [desconto, setDesconto] = useState<string>('0')
  const [baixaParcial, setBaixaParcial] = useState<boolean>(false)
  const [arquivoComprovante, setArquivoComprovante] = useState<File | null>(null)
  const [observacoesBaixa, setObservacoesBaixa] = useState<string>('')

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

        if (permView !== true) throw new Error('Perfil sem permissão para acessar Baixa de Título.')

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

    const carregarContexto = async () => {
      setLoading(true)
      setError('')
      try {
        const { data: contasData } = await supabase
          .from('erp_contas_bancarias')
          .select('id, banco_nome, agencia, conta_numero')
          .eq('empresa_id', empresaId)
          .eq('ativo', true)
          .order('banco_nome')

        if (!alive) return
        setContasBancarias(
          (contasData ?? []).map((c) => ({
            id: c.id,
            label: `${c.banco_nome} • Ag ${c.agencia ?? '-'} / Cc ${c.conta_numero ?? '-'}`,
          }))
        )

        if (!tituloIdParam) {
          setTitulo(null)
          return
        }

        const { data: tituloData, error: titErr } = await supabase
          .from('vw_fin_titulos_pagar_receber')
          .select('*')
          .eq('empresa_id', empresaId)
          .eq('id', tituloIdParam)
          .maybeSingle()

        if (titErr) throw titErr
        if (!alive) return

        const det = (tituloData as TituloFinanceiroDetalhe) ?? null
        setTitulo(det)
        if (det) {
          setValorPrincipal(String(det.saldo_aberto ?? det.valor_original ?? 0))
        }
      } catch (err) {
        if (alive) setError(err instanceof Error ? err.message : 'Erro ao carregar dados do título.')
      } finally {
        if (alive) setLoading(false)
      }
    }

    void carregarContexto()
    return () => { alive = false }
  }, [empresaId, tituloIdParam])

  const principalNum = Math.max(Number(valorPrincipal) || 0, 0)
  const jurosNum = Math.max(Number(jurosMulta) || 0, 0)
  const descontoNum = Math.max(Number(desconto) || 0, 0)
  const valorTotalLiquidado = Math.max(principalNum + jurosNum - descontoNum, 0)

  const confirmarBaixa = async () => {
    if (!empresaId || !canEdit || !titulo) return
    if (!dataBaixa || !contaBancariaId || principalNum <= 0) {
      setError('Informe Data da Baixa, Conta Bancária / Caixa e Valor Principal maior que zero.')
      return
    }
    if (principalNum > titulo.saldo_aberto) {
      setError('O Valor Principal não pode ser maior que o Saldo Devedor / Aberto do título.')
      return
    }

    setSaving(true)
    setError('')
    try {
      let comprovantePath: string | null = null
      if (arquivoComprovante) {
        const cleanName = arquivoComprovante.name.replace(/[^a-zA-Z0-9._-]/g, '_')
        const storagePath = `${empresaId}/baixas/${titulo.id}/${Date.now()}_${cleanName}`
        const { error: uploadErr } = await supabase.storage
          .from('financeiro-comprovantes')
          .upload(storagePath, arquivoComprovante, { upsert: true })

        if (uploadErr) throw uploadErr
        comprovantePath = storagePath
      }

      const { error: rpcErr } = await supabase.rpc('erp_fin_confirmar_baixa_titulo', {
        p_titulo_id: titulo.id,
        p_data_baixa: dataBaixa,
        p_conta_bancaria_id: contaBancariaId,
        p_forma_pagamento: formaPagamento,
        p_valor_principal: principalNum,
        p_juros_multa: jurosNum,
        p_desconto: descontoNum,
        p_baixa_parcial: baixaParcial,
        p_comprovante_path: comprovantePath,
        p_observacoes: observacoesBaixa.trim() || null,
      })

      if (rpcErr) throw rpcErr
      navigate('/financeiro/contas-pagar-receber')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao confirmar liquidação / baixa do título.')
    } finally {
      setSaving(false)
    }
  }

  const formatBRL = (val: number) =>
    (Number(val) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

  return (
    <div className="pcp-modern-page pcp-hosted-by-synqra" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {error && <div role="alert" style={{ padding: 12, border: '1px solid #F1B8B8', borderRadius: 6, background: '#FFF1F1', color: '#A52727', fontSize: 12 }}>{error}</div>}

      <section style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 16, alignItems: 'start' }}>
        <div className="pcp-modern-panel" style={{ minWidth: 0, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Dados do Título Selecionado (Somente Leitura)</h2>
          <label style={{ display: 'grid', gap: 4 }}>Tipo Operação (Pagar | Receber)
            <input id="bx-tipo-op" type="text" readOnly disabled value={titulo ? (titulo.tipo_operacao === 'PAGAR' ? 'Contas a Pagar' : 'Contas a Receber') : loading ? 'Carregando...' : ''} />
          </label>
          <label style={{ display: 'grid', gap: 4 }}>Documento / NF
            <input id="bx-documento" type="text" readOnly disabled value={titulo?.documento_nf ?? ''} />
          </label>
          <label style={{ display: 'grid', gap: 4 }}>Fornecedor / Cliente
            <input id="bx-parceiro" type="text" readOnly disabled value={titulo?.parceiro_nome ?? ''} />
          </label>
          <label style={{ display: 'grid', gap: 4 }}>Data Emissão
            <input id="bx-emissao" type="text" readOnly disabled value={titulo?.data_emissao ?? ''} />
          </label>
          <label style={{ display: 'grid', gap: 4 }}>Data Vencimento
            <input id="bx-vencimento" type="text" readOnly disabled value={titulo?.data_vencimento ?? ''} />
          </label>
          <label style={{ display: 'grid', gap: 4 }}>Categoria / Centro de Custo
            <input id="bx-categoria" type="text" readOnly disabled value={titulo?.categoria_centro_custo ?? ''} />
          </label>
          <label style={{ display: 'grid', gap: 4 }}>Valor Original (R$)
            <input id="bx-valor-orig" type="text" readOnly disabled value={titulo ? formatBRL(titulo.valor_original) : ''} />
          </label>
          <label style={{ display: 'grid', gap: 4 }}>Saldo Devedor / Aberto (R$)
            <input id="bx-saldo-aberto" type="text" readOnly disabled value={titulo ? formatBRL(titulo.saldo_aberto) : ''} style={{ fontWeight: 700 }} />
          </label>
        </div>

        <div className="pcp-modern-panel" style={{ minWidth: 0, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Formulário de Liquidação / Baixa</h2>
          <label style={{ display: 'grid', gap: 4 }}>Data da Baixa / Pagamento
            <input id="bx-data-baixa" type="date" value={dataBaixa} onChange={(e) => setDataBaixa(e.target.value)} disabled={!canEdit || !titulo} />
          </label>
          <label style={{ display: 'grid', gap: 4 }}>Conta Bancária / Caixa
            <select id="bx-conta-bancaria" value={contaBancariaId} onChange={(e) => setContaBancariaId(e.target.value)} disabled={!canEdit || !titulo}>
              <option value="">Selecione a Conta / Caixa</option>
              {contasBancarias.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </label>
          <label style={{ display: 'grid', gap: 4 }}>Forma de Pagamento
            <select id="bx-forma-pgto" value={formaPagamento} onChange={(e) => setFormaPagamento(e.target.value)} disabled={!canEdit || !titulo}>
              <option value="PIX">PIX</option>
              <option value="TRANSFERENCIA">Transferência / TED</option>
              <option value="BOLETO">Boleto Bancário</option>
              <option value="CARTAO">Cartão Corporativo</option>
              <option value="DINHEIRO">Dinheiro / Caixa</option>
            </select>
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 12 }}>
            <label style={{ display: 'grid', gap: 4 }}>Valor Principal (R$)
              <input id="bx-principal" type="number" step="0.01" min="0" value={valorPrincipal} onChange={(e) => setValorPrincipal(e.target.value)} disabled={!canEdit || !titulo} />
            </label>
            <label style={{ display: 'grid', gap: 4 }}>Juros / Multa (+)
              <input id="bx-juros" type="number" step="0.01" min="0" value={jurosMulta} onChange={(e) => setJurosMulta(e.target.value)} disabled={!canEdit || !titulo} />
            </label>
            <label style={{ display: 'grid', gap: 4 }}>Desconto (-)
              <input id="bx-desconto" type="number" step="0.01" min="0" value={desconto} onChange={(e) => setDesconto(e.target.value)} disabled={!canEdit || !titulo} />
            </label>
          </div>
          <label style={{ display: 'grid', gap: 4 }}>Valor Total Liquidado (R$)
            <input id="bx-total-liquidado" type="text" readOnly disabled value={formatBRL(valorTotalLiquidado)} style={{ fontWeight: 700, fontSize: 14, backgroundColor: '#eaf4f8' }} />
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input type="checkbox" checked={baixaParcial} onChange={(e) => setBaixaParcial(e.target.checked)} disabled={!canEdit || !titulo} />
            Registrar como baixa parcial
          </label>
          <label style={{ display: 'grid', gap: 4 }}>
            Comprovante de Pagamento
            <input type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={(e) => setArquivoComprovante(e.target.files?.[0] ?? null)} disabled={!canEdit || !titulo} />
            <span style={{ fontSize: 11, color: '#5d7482' }}>{arquivoComprovante ? arquivoComprovante.name : 'Nenhum comprovante selecionado'}</span>
          </label>
          <label style={{ display: 'grid', gap: 4 }}>Observações da Baixa
            <textarea id="bx-obs" rows={3} value={observacoesBaixa} onChange={(e) => setObservacoesBaixa(e.target.value)} disabled={!canEdit || !titulo} />
          </label>
          {!titulo && <p style={{ margin: 0, color: '#5d7482', fontSize: 12 }}>Selecione um título financeiro para habilitar a baixa.</p>}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="erp-btn-secondary" onClick={() => navigate('/financeiro/contas-pagar-receber')} disabled={saving}>Cancelar</button>
            <button type="button" className="erp-btn-primary" onClick={() => void confirmarBaixa()} disabled={!canEdit || !titulo || saving}>
              {saving ? 'Processando...' : 'Confirmar Baixa'}
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}
