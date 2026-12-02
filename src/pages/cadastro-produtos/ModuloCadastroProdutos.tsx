/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-02
 * @REVISAO: REV-PRODUTOS-ENDERECAMENTO-20261202-01 — visão geral real, produtos ativos,
 * endereçamento/saldos e modal transacional integrados à tela mestre existente.
 * @REVISAO_ANTERIOR: REV-PRODUTOS-TELA-UNICA-20261127-02 — preserva ficha técnica, etiquetas e regras de código.
 * @STATUS_APROVACAO: INCREMENTO AUTORIZADO PELO PROPRIETÁRIO EM 2026-12-02.
 */

import { Barcode, ClipboardList, FileText, Home, LayoutDashboard, PackagePlus, Settings2, Warehouse } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import IndustrialReferenceShell from '../../layout/IndustrialReferenceShell'
import { SynqraLayoutProvider } from '../../layout/SynqraLayoutContext'
import ListagemProdutos from './ListagemProdutos'
import FormFichaTecnica from './FormFichaTecnica'
import ImpressaoEtiquetas from './ImpressaoEtiquetas'
import ParametrosCodigo from './ParametrosCodigo'
import { ProdutosEnderecamentoSaldos, ProdutosVisaoGeral } from './ProdutosWorkspacePanels'

const ROTA_MESA = '/pageprincipal'

const nav = [
  { id: 'visao', label: 'Visão geral', icon: LayoutDashboard },
  { id: 'lista', label: 'Produtos ativos', icon: ClipboardList },
  { id: 'enderecamento', label: 'Endereçamento / Saldos', icon: Warehouse },
  { id: 'ficha', label: 'Ficha Técnica', icon: FileText },
  { id: 'barcode', label: 'Código de Barras', icon: Barcode },
  { id: 'regras', label: 'Regras do Código', icon: Settings2 },
] as const

type View = (typeof nav)[number]['id']
const VIEWS: readonly View[] = nav.map((item) => item.id)

function isView(value: string | null): value is View {
  return value !== null && (VIEWS as readonly string[]).includes(value)
}

/** Aba vinda da URL (?aba=ficha&id=123). Aliases antigos continuam apontando para esta tela única. */
function lerAba(param: string | null): View {
  return isView(param) ? param : 'visao'
}

export default function ModuloCadastroProdutos() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [view, setViewState] = useState<View>(() => lerAba(searchParams.get('aba')))
  const [id, setId] = useState<string | undefined>(() => searchParams.get('id') ?? undefined)

  useEffect(() => {
    setViewState(lerAba(searchParams.get('aba')))
    setId(searchParams.get('id') ?? undefined)
  }, [searchParams])

  const irPara = useCallback(
    (next: View, productId?: string) => {
      const params: Record<string, string> = { aba: next }
      if (next === 'ficha' && productId) params.id = productId
      setSearchParams(params, { replace: false })
      setViewState(next)
      setId(next === 'ficha' ? productId : undefined)
    },
    [setSearchParams],
  )

  const voltarMesa = () => navigate(ROTA_MESA)

  return (
    <SynqraLayoutProvider>
      <IndustrialReferenceShell
        moduleLabel="Cadastro de Produtos"
        title="Cadastro e Identificação de Produtos"
        nav={nav}
        activeId={view}
        onNav={(next) => { if (isView(next)) irPara(next) }}
        onHome={voltarMesa}
      >
        <nav aria-label="Seções do cadastro de produtos" className="mb-3 flex flex-wrap gap-1 rounded-lg border border-[#D3E3EA] bg-white p-1 shadow-sm">
          {nav.map((item) => {
            const Icon = item.icon
            const active = view === item.id
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => irPara(item.id)}
                className={'inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-[10px] font-bold transition ' + (active ? 'bg-[#123B50] text-white' : 'bg-white text-[#315466] hover:bg-[#EAF5F8]')}
              >
                <Icon size={13}/>{item.label}
              </button>
            )
          })}
        </nav>
        <div className="min-h-[500px] w-full bg-[#F4FBFD]">
          {view === 'visao' && <ProdutosVisaoGeral onNavigate={(next) => irPara(next)} />}
          {view === 'lista' && <ListagemProdutos onOpenFicha={(productId?: string) => irPara('ficha', productId)} />}
          {view === 'enderecamento' && <ProdutosEnderecamentoSaldos />}
          {view === 'ficha' && (
            <FormFichaTecnica
              key={id ?? 'novo'}
              productId={id}
              onSaved={() => irPara('lista')}
            />
          )}
          {view === 'barcode' && <ImpressaoEtiquetas />}
          {view === 'regras' && <ParametrosCodigo />}
        </div>

        <footer className="mt-3 flex min-h-12 items-center justify-between gap-3 rounded-lg border border-[#D3E3EA] bg-white px-3 py-2 shadow-sm">
          <div className="flex min-w-0 items-center gap-2">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-[#123B50] text-white"><PackagePlus size={16}/></span>
            <div className="min-w-0">
              <p className="text-[9px] font-black uppercase leading-none tracking-wider text-slate-400">Módulo ativo</p>
              <p className="truncate text-[10px] font-bold leading-tight text-[#123B50]">
                Cadastro Mestre de Produtos · {nav.find((item) => item.id === view)?.label}
                {view === 'ficha' && (id ? ' · #' + id : ' · Novo')}
              </p>
            </div>
          </div>
          <button type="button" onClick={voltarMesa} className="inline-flex h-8 shrink-0 items-center gap-2 rounded-full border border-slate-200 bg-white px-3 text-[10px] font-bold text-slate-700 transition hover:bg-slate-50">
            <Home size={13}/> Voltar à Mesa
          </button>
        </footer>
      </IndustrialReferenceShell>
    </SynqraLayoutProvider>
  )
}
