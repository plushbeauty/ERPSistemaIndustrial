import { useMemo, useState } from 'react'
import { AlertTriangle, ArrowRight, Boxes, MapPin, PackageCheck, RefreshCw, Search, Warehouse } from 'lucide-react'
import { useProdutosWorkspaceData } from './useProdutosWorkspaceData'

type Props = { onNavigate: (view: 'lista' | 'enderecamento') => void }

const moneyless = (value: number) =>
  new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 4 }).format(Number(value || 0))

export function ProdutosVisaoGeral({ onNavigate }: Props) {
  const { products, loading, error, refresh } = useProdutosWorkspaceData()
  const ativos = products.filter((product) => product.ativo)
  const abaixoReposicao = ativos.filter((product) =>
    Number(product.ponto_reposicao) > 0 &&
    product.estoque_atual !== null &&
    Number(product.estoque_atual) < Number(product.ponto_reposicao),
  )
  const semLocalizacao = ativos.filter((product) => !product.localizacao_padrao_id)

  return (
    <section className="mx-auto w-full max-w-[1500px] space-y-3 p-2 text-slate-800">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#D3E3EA] bg-white px-3 py-2">
        <div>
          <p className="text-[9px] font-black uppercase tracking-[.16em] text-[#2D8DB8]">Indicadores reais do catálogo · erp_produtos</p>
          <h2 className="text-sm font-extrabold text-[#123B50]">Visão geral do cadastro de produtos</h2>
          <p className="text-[10px] text-slate-500">Consulta integral da empresa ativa; saldo e parâmetros não são simulados.</p>
        </div>
        <button type="button" onClick={() => void refresh()} disabled={loading} className="inline-flex h-8 items-center gap-2 rounded-md border border-[#D3E3EA] bg-white px-3 text-[10px] font-bold text-[#123B50] disabled:opacity-50">
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''}/> Atualizar
        </button>
      </div>

      {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">{error}</div>}

      <section className="grid gap-3 md:grid-cols-3" aria-label="Indicadores do catálogo">
        <article className="rounded-lg border border-[#D3E3EA] bg-white p-3 shadow-sm">
          <p className="text-[9px] font-black uppercase tracking-wider text-slate-500">Total cadastrado</p>
          <strong className="mt-2 block text-2xl font-black tabular-nums text-[#123B50]">{loading ? '—' : moneyless(products.length)}</strong>
          <p className="mt-1 text-[9px] text-slate-500">Todos os produtos da empresa, ativos e inativos</p>
        </article>
        <article className="rounded-lg border border-[#D3E3EA] bg-white p-3 shadow-sm">
          <p className="text-[9px] font-black uppercase tracking-wider text-slate-500">Abaixo do ponto de reposição</p>
          <strong className="mt-2 block text-2xl font-black tabular-nums text-rose-700">{loading ? '—' : moneyless(abaixoReposicao.length)}</strong>
          <p className="mt-1 text-[9px] text-slate-500">Ativos com saldo menor que o ponto configurado</p>
        </article>
        <article className="rounded-lg border border-[#D3E3EA] bg-white p-3 shadow-sm">
          <p className="text-[9px] font-black uppercase tracking-wider text-slate-500">Sem localização padrão</p>
          <strong className="mt-2 block text-2xl font-black tabular-nums text-amber-700">{loading ? '—' : moneyless(semLocalizacao.length)}</strong>
          <p className="mt-1 text-[9px] text-slate-500">Produtos ativos sem endereço padrão vinculado</p>
        </article>
      </section>

      <section className="grid gap-3 md:grid-cols-2">
        <button type="button" onClick={() => onNavigate('lista')} className="flex items-center gap-3 rounded-lg border border-[#D3E3EA] bg-white p-4 text-left shadow-sm transition hover:border-[#2D8DB8]">
          <span className="grid h-10 w-10 place-items-center rounded-md bg-[#EAF5F8] text-[#123B50]"><Boxes size={20}/></span>
          <span className="min-w-0 flex-1"><strong className="block text-xs font-extrabold text-[#123B50]">Produtos ativos</strong><small className="text-[10px] text-slate-500">Pesquisar, cadastrar, editar e abrir ficha técnica</small></span>
          <ArrowRight size={16} className="text-[#2D8DB8]"/>
        </button>
        <button type="button" onClick={() => onNavigate('enderecamento')} className="flex items-center gap-3 rounded-lg border border-[#D3E3EA] bg-white p-4 text-left shadow-sm transition hover:border-[#2D8DB8]">
          <span className="grid h-10 w-10 place-items-center rounded-md bg-[#EAF5F8] text-[#123B50]"><Warehouse size={20}/></span>
          <span className="min-w-0 flex-1"><strong className="block text-xs font-extrabold text-[#123B50]">Endereçamento / Saldos</strong><small className="text-[10px] text-slate-500">Conferir localização padrão e saldo total por produto</small></span>
          <ArrowRight size={16} className="text-[#2D8DB8]"/>
        </button>
      </section>

      <section className="overflow-hidden rounded-lg border border-[#D3E3EA] bg-white">
        <div className="flex items-center gap-2 border-b border-[#D3E3EA] px-3 py-2">
          <AlertTriangle size={14} className="text-rose-700"/>
          <h3 className="text-[11px] font-extrabold text-[#123B50]">Itens que exigem atenção de reposição</h3>
          <span className="ml-auto text-[9px] text-slate-500">{loading ? 'Carregando…' : abaixoReposicao.length + ' item(ns)'}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-[10px]">
            <thead className="bg-[#123B50] text-white"><tr><th className="px-3 py-2">Código</th><th className="px-3 py-2">Produto</th><th className="px-3 py-2 text-right">Saldo</th><th className="px-3 py-2 text-right">Ponto rep.</th></tr></thead>
            <tbody>
              {abaixoReposicao.slice(0, 8).map((product) => (
                <tr key={product.id} className="border-b border-slate-100">
                  <td className="px-3 py-2 font-mono font-bold text-[#2D8DB8]">{product.codigo}</td>
                  <td className="px-3 py-2 font-semibold">{product.nome}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{product.estoque_atual === null ? '—' : moneyless(Number(product.estoque_atual))} {product.unidade}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{moneyless(Number(product.ponto_reposicao))}</td>
                </tr>
              ))}
              {!loading && !error && abaixoReposicao.length === 0 && <tr><td colSpan={4} className="px-3 py-7 text-center text-slate-500">Nenhum produto ativo abaixo do ponto de reposição configurado.</td></tr>}
              {loading && <tr><td colSpan={4} className="px-3 py-7 text-center text-slate-500">Consultando o catálogo real…</td></tr>}
            </tbody>
          </table>
        </div>
        {abaixoReposicao.length > 8 && <p className="px-3 py-2 text-right text-[9px] text-slate-500">Exibindo 8 de {abaixoReposicao.length} itens; abra Produtos ativos para consultar o catálogo.</p>}
      </section>
      <footer className="flex items-center gap-2 text-[10px] text-slate-500"><PackageCheck size={13}/> Acesso pela sessão Supabase e políticas RLS da empresa ativa.</footer>
    </section>
  )
}

export function ProdutosEnderecamentoSaldos() {
  const { products, locations, loading, error, refresh } = useProdutosWorkspaceData()
  const [search, setSearch] = useState('')
  const locationById = useMemo(() => new Map(locations.map((location) => [location.id, location] as const)), [locations])
  const rows = useMemo(() => {
    const term = search.trim().toLocaleLowerCase('pt-BR')
    return products
      .filter((product) => product.ativo)
      .filter((product) => {
        const location = product.localizacao_padrao_id ? locationById.get(product.localizacao_padrao_id) : undefined
        return !term || [product.codigo, product.nome, product.categoria ?? '', location?.codigo ?? '', location?.nome ?? '']
          .join(' ').toLocaleLowerCase('pt-BR').includes(term)
      })
  }, [products, locationById, search])

  return (
    <section className="mx-auto w-full max-w-[1500px] space-y-3 p-2 text-slate-800">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#D3E3EA] bg-white p-3">
        <div><p className="text-[9px] font-black uppercase tracking-[.16em] text-[#2D8DB8]">Estoque · Cadastro mestre</p><h2 className="text-sm font-extrabold text-[#123B50]">Endereçamento e saldos por produto</h2><p className="text-[10px] text-slate-500">O endereço exibido é a localização padrão; o saldo é o total do produto em erp_produtos.estoque_atual.</p></div>
        <button type="button" onClick={() => void refresh()} disabled={loading} className="inline-flex h-8 items-center gap-2 rounded-md border border-[#D3E3EA] bg-white px-3 text-[10px] font-bold text-[#123B50] disabled:opacity-50"><RefreshCw size={13} className={loading ? 'animate-spin' : ''}/> Atualizar</button>
      </div>
      {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">{error}</div>}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#D3E3EA] bg-white p-3">
        <label className="flex h-8 min-w-[240px] flex-1 items-center gap-2 rounded-md border border-slate-200 px-2 text-slate-400">
          <Search size={13}/><input value={search} onChange={(event) => setSearch(event.target.value)} maxLength={80} placeholder="Pesquisar código, produto ou endereço…" className="h-full min-w-0 flex-1 border-0 bg-transparent text-[11px] text-slate-800 outline-none"/>
        </label>
        <span className="text-[10px] font-semibold text-slate-500">{loading ? 'Carregando…' : rows.length + ' produto(s) ativo(s)'}</span>
      </div>
      <section className="overflow-hidden rounded-lg border border-[#D3E3EA] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-[10px]">
            <thead className="bg-[#123B50] text-white"><tr><th className="px-3 py-2">Código</th><th className="px-3 py-2">Produto</th><th className="px-3 py-2">Categoria</th><th className="px-3 py-2">Localização padrão</th><th className="px-3 py-2 text-right">Saldo total</th><th className="px-3 py-2 text-right">Ponto rep.</th><th className="px-3 py-2">Situação</th></tr></thead>
            <tbody>
              {rows.map((product) => {
                const location = product.localizacao_padrao_id ? locationById.get(product.localizacao_padrao_id) : undefined
                const low = Number(product.ponto_reposicao) > 0 && product.estoque_atual !== null && Number(product.estoque_atual) < Number(product.ponto_reposicao)
                return <tr key={product.id} className="border-b border-slate-100 even:bg-slate-50/70">
                  <td className="px-3 py-2 font-mono font-bold text-[#2D8DB8]">{product.codigo}</td>
                  <td className="px-3 py-2 font-semibold text-[#123B50]">{product.nome}</td>
                  <td className="px-3 py-2">{product.categoria || '—'}</td>
                  <td className="px-3 py-2">{location ? location.codigo + ' · ' + location.nome + (location.ativo ? '' : ' · INATIVA') : product.localizacao_padrao_id ? <span className="font-bold text-amber-700">Endereço vinculado · sem acesso de leitura</span> : <span className="font-bold text-amber-700">Sem localização padrão</span>}</td>
                  <td className="px-3 py-2 text-right font-bold tabular-nums">{product.estoque_atual === null ? '—' : moneyless(Number(product.estoque_atual))} {product.unidade}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{Number(product.ponto_reposicao) > 0 ? moneyless(Number(product.ponto_reposicao)) : '—'}</td>
                  <td className="px-3 py-2">{low ? <span className="inline-flex items-center gap-1 font-bold text-rose-700"><AlertTriangle size={11}/> Abaixo do ponto</span> : <span className="text-emerald-700">Regular</span>}</td>
                </tr>
              })}
              {!loading && !error && rows.length === 0 && <tr><td colSpan={7} className="px-3 py-8 text-center text-slate-500">Nenhum produto ativo encontrado para este filtro.</td></tr>}
              {loading && <tr><td colSpan={7} className="px-3 py-8 text-center text-slate-500">Consultando produtos e localizações da empresa ativa…</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
      <footer className="flex items-center gap-2 text-[10px] text-slate-500"><MapPin size={13}/> O endereço padrão não substitui a rastreabilidade de lote nem o saldo por endereço gerado pelos movimentos do estoque.</footer>
    </section>
  )
}
