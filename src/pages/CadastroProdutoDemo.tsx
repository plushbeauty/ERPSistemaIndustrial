/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-04
 * @REVISAO: REV-TELA-TESTE-CADASTRO-PRODUTO-20261204-03
 * @FINALIDADE: Validar visualmente o layout do cadastro de produto sem executar operações de negócio.
 * @STATUS_APROVACAO: DEMONSTRAÇÃO VISUAL ISOLADA — NÃO PERSISTE DADOS.
 * @REGISTRO_MUDANCAS: Rota pública /tela-teste-cadastro-produto; marca SYSNQRA; dados ilustrativos sem persistência; CSS importado do caminho versionado correto; nenhum acesso ao Supabase.
 * Tela demonstrativa para validar a organização visual do cadastro de produto; não executa gravações.
 */
import { useState, type ReactNode } from 'react'
import {
  ArrowLeft, Bell, Box, Boxes, Building2, Calculator, CalendarClock, Check,
  ChevronDown, ChevronRight, CircleDollarSign, ClipboardList, Cog, FileImage,
  FileText, Factory, History, Home, Image, Layers, List, Package, PackageCheck,
  Printer, Search, Settings, ShieldCheck, ShoppingCart, SlidersHorizontal,
  Trash2, Truck, Users, Wrench, X, Plus, Save, Copy, ChartNoAxesCombined,
} from 'lucide-react'
import '../styles/cadastro-produto-demo.css'

type TabKey = 'gerais' | 'comercial' | 'pcp' | 'fiscal' | 'estoque' | 'imagens' | 'historico'

const tabs: { key: TabKey; label: string; Icon: typeof Cog }[] = [
  { key: 'gerais', label: 'Dados Gerais', Icon: Cog },
  { key: 'comercial', label: 'Comercial', Icon: ShoppingCart },
  { key: 'pcp', label: 'Produção / PCP', Icon: Factory },
  { key: 'fiscal', label: 'Fiscal', Icon: FileText },
  { key: 'estoque', label: 'Estoque', Icon: Box },
  { key: 'imagens', label: 'Imagens e Anexos', Icon: Image },
  { key: 'historico', label: 'Histórico', Icon: History },
]

const menu = [
  { label: 'Início', Icon: Home },
  { label: 'Cadastros', Icon: SlidersHorizontal, arrow: true },
  { label: 'Produtos', Icon: Package, active: true, arrow: true, children: ['Cadastro de Produto', 'Lista de Produtos', 'Ficha Técnica', 'Categorias', 'Grupos', 'Unidades'] },
  { label: 'Vendas', Icon: ShoppingCart }, { label: 'Compras', Icon: Truck },
  { label: 'PCP', Icon: Cog }, { label: 'Produção', Icon: Factory },
  { label: 'Estoque', Icon: Boxes }, { label: 'Fiscal', Icon: FileText },
  { label: 'Financeiro', Icon: CircleDollarSign }, { label: 'RH', Icon: Users },
  { label: 'Qualidade', Icon: ShieldCheck }, { label: 'Relatórios', Icon: ChartNoAxesCombined },
  { label: 'Configurações', Icon: Settings },
]

function Field({ label, value, required = false, select = false, width, muted = false }: { label: string; value: string; required?: boolean; select?: boolean; width?: string; muted?: boolean }) {
  return <label className="cp-field" style={width ? { minWidth: width } : undefined}>
    <span>{label}{required && <i> *</i>}</span>
    <div className={`cp-control ${muted ? 'is-muted' : ''}`}>{value}{select && <ChevronDown size={15} />}</div>
  </label>
}

function Panel({ title, Icon, children, className = '' }: { title: string; Icon: typeof Cog; children: ReactNode; className?: string }) {
  return <section className={`cp-panel ${className}`}><h3><span><Icon size={17} /></span>{title}</h3>{children}</section>
}

export default function CadastroProdutoDemo() {
  const [tab, setTab] = useState<TabKey>('gerais')
  const [notice, setNotice] = useState('')
  const [activeMenu, setActiveMenu] = useState('Produtos')
  const [activeChild, setActiveChild] = useState('Cadastro de Produto')
  const [activeBottom, setActiveBottom] = useState('Fornecedores')

  const notify = (message: string) => {
    setNotice(message)
    window.setTimeout(() => setNotice(''), 2600)
  }

  return <main className="cp-demo">
    <div className="cp-demo-ribbon"><span><ShieldCheck size={13} /> AMBIENTE DE DEMONSTRAÇÃO</span><b>Dados ilustrativos · Nenhuma informação será gravada</b></div>
    <header className="cp-topbar">
      <div className="cp-brand"><strong>SYSNQRA</strong><small>ERP INDUSTRIAL</small></div>
      <div className="cp-brand-divider" />
      <div className="cp-client-brand"><b>Empresa de Demonstração</b></div>
      <p>Gestão integrada. Produção mais eficiente.</p>
      <div className="cp-search"><Search size={19} /><span>Pesquisar no sistema...</span></div>
      <button className="cp-bell" aria-label="Notificações" onClick={() => notify('Esta é uma demonstração de notificações.')}><Bell size={21}/><i>3</i></button>
      <div className="cp-avatar">FS</div><div className="cp-user"><b>Fernando Sch.</b><small>Administrador</small></div><ChevronDown size={17}/>
    </header>
    <aside className="cp-sidebar">
      <nav>{menu.map(({label,Icon,arrow,active,children}) => <div key={label}>
        <button className={`cp-nav-item ${activeMenu===label?'selected':''}`} onClick={() => {setActiveMenu(label); if(children) setActiveChild(children[0])}}>
          <Icon size={19}/><span>{label}</span>{arrow && <ChevronRight className="cp-nav-arrow" size={15}/>}
        </button>
        {activeMenu===label && children?.map(child => <button key={child} className={`cp-subnav ${activeChild===child?'chosen':''}`} onClick={() => setActiveChild(child)}><span/> {child}</button>)}
      </div>)}</nav>
      <div className="cp-company"><b><i/> Empresa: Empresa de Demonstração</b><span>CNPJ: Não informado</span><span>Ambiente: Demonstração</span></div>
    </aside>
    <section className="cp-workspace">
      <div className="cp-page-heading">
        <div className="cp-cube"><Box size={42}/></div>
        <div><h1>Cadastro de Produto</h1><p>Vendas • PCP • Fiscal</p></div>
        <div className="cp-success"><span><Check size={19}/></span><div><b>Produto cadastrado com sucesso!</b><small>Código: PRD-000123</small></div></div>
      </div>
      <div className="cp-tabs" role="tablist" aria-label="Seções do cadastro">
        {tabs.map(({key,label,Icon}) => <button key={key} role="tab" aria-selected={tab===key} className={tab===key?'active':''} onClick={() => setTab(key)}><Icon size={18}/>{label}</button>)}
      </div>
      {tab === 'gerais' ? <div className="cp-form-grid">
        <Panel title="Identificação" Icon={ClipboardList} className="cp-identification">
          <div className="cp-ident-grid">
            <Field label="Código do Produto" value="PRD-000123" required/>
            <Field label="Descrição Completa" value="Tampa Plástica 28mm - Azul" required/>
            <Field label="Tipo de Produto" value="Produto Acabado" required select/>
            <Field label="Status" value="● Ativo" required/>
            <Field label="Grupo" value="Tampas" select/>
            <Field label="Descrição Reduzida" value="Tampa 28mm"/>
          </div>
        </Panel>
        <Panel title="Classificação" Icon={Layers} className="cp-classification">
          <div className="cp-inline-fields">
            <Field label="Categoria" value="Embalagens" select/><Field label="Família" value="Tampas" select/><Field label="Subfamília" value="Plástico" select/><Field label="NCM (Fiscal)" value="3923.10.00"/><Field label="CEST (Opcional)" value="17.001.00"/>
          </div>
        </Panel>
        <Panel title="Unidade e Medidas" Icon={PackageCheck} className="cp-measures">
          <div className="cp-inline-fields">
            <Field label="Unidade Comercial" value="PC - Peça" required select/><Field label="Unidade de Estoque" value="PC - Peça" select/><Field label="Peso Líquido (kg)" value="0,010"/><Field label="Peso Bruto (kg)" value="0,012"/><Field label="Dimensões (cm)" value="2,0 × 2,0 × 1,0"/>
          </div>
        </Panel>
        <Panel title="Comercial" Icon={ShoppingCart} className="cp-commercial">
          <div className="cp-inline-fields">
            <Field label="Preço de Venda (R$)" value="—" required/><Field label="Custo Médio (R$)" value="—"/><Field label="Margem de Lucro (%)" value="—"/><Field label="Lista de Preços" value="Padrão" select/><button className="cp-config" onClick={() => notify('Configuração de impostos — demonstração')}>▤ Configurar impostos</button>
          </div>
        </Panel>
        <Panel title="Produção / PCP" Icon={Factory} className="cp-production">
          <div className="cp-inline-fields">
            <Field label="Tipo de Suprimento" value="Comprado" select/><Field label="Roteiro de Produção" value="Selecione..." select muted/><Field label="Tempo de Fabricação (min)" value="0"/><Field label="Máquina Padrão" value="Selecione..." select muted/>
          </div>
        </Panel>
        <Panel title="Fiscal" Icon={FileText} className="cp-fiscal">
          <div className="cp-inline-fields">
            <Field label="Código Fiscal (CFOP)" value="5102 - Venda de mercadoria" select/><Field label="CSOSN" value="102 - Tributada pelo SN" select/><Field label="Alíquota ICMS (%)" value="18,00"/><Field label="IPI (%)" value="0,00"/><Field label="CST PIS/COFINS" value="01 - Alíquota básica" select/>
          </div>
        </Panel>
        <Panel title="Controle de Lotes e Validade" Icon={CalendarClock} className="cp-lots">
          <div className="cp-inline-fields">
            <Field label="Controla Lote" value="Sim"/><Field label="Validade Obrigatória" value="Sim"/><Field label="Prazo de Validade (dias)" value="365"/><Field label="Lote Automático" value="Sim" select/>
          </div>
        </Panel>
        <div className="cp-bottom-tabs">
          <div className="cp-subtabs">{['Fornecedores','Clientes Preferenciais','Observações'].map(x => <button key={x} className={activeBottom===x?'active':''} onClick={() => setActiveBottom(x)}>{x==='Fornecedores'?<Truck size={17}/>:x==='Clientes Preferenciais'?<Users size={17}/>:<ClipboardList size={17}/>} {x}</button>)}</div>
          {activeBottom==='Fornecedores' ? <div className="cp-table-wrap"><table><thead><tr><th>Fornecedor</th><th>CNPJ/CPF</th><th>Condição de Pagamento</th><th>Preço de Compra (R$)</th><th>Prazo (dias)</th><th>Ações</th></tr></thead><tbody><tr><td>Fornecedor de demonstração</td><td>Não informado</td><td>30/60/90</td><td>—</td><td>30</td><td><button onClick={() => notify('Edição demonstrativa')}>✎</button><button className="danger" onClick={() => notify('Exclusão desabilitada na demonstração')}><Trash2 size={14}/></button></td></tr></tbody></table></div> : <div className="cp-bottom-empty">{activeBottom==='Clientes Preferenciais'?'Nenhum cliente preferencial cadastrado nesta demonstração.':'Observações: Produto de alta rotatividade.'}</div>}
        </div>
        <Panel title="Observações Gerais" Icon={FileText} className="cp-observations"><div className="cp-note">Produto de alta rotatividade.</div><small>27 / 500</small></Panel>
      </div> : <section className="cp-tab-placeholder"><div><span>{tabs.find(t=>t.key===tab)?.label}</span><h2>Área de demonstração</h2><p>Esta aba representa a organização da tela de referência. Os dados exibidos são ilustrativos e não são salvos.</p><button onClick={() => setTab('gerais')}><ArrowLeft size={16}/> Voltar aos Dados Gerais</button></div></section>}
      <footer className="cp-actions"><button className="cp-back" onClick={() => window.history.length>1?window.history.back():window.location.assign('/')}><ArrowLeft size={18}/> Voltar</button><div><button onClick={() => notify('Impressão demonstrativa — nenhuma ficha real será emitida.')}><Printer size={17}/> Imprimir Ficha</button><button onClick={() => notify('Duplicação desabilitada na demonstração.')}><Copy size={17}/> Duplicar</button><button className="cp-delete" onClick={() => notify('Exclusão desabilitada na demonstração.')}><Trash2 size={17}/> Excluir</button><button className="cp-save" onClick={() => notify('Modo demonstração: nenhum dado foi gravado.')}><Check size={18}/> Salvar Produto</button></div></footer>
    </section>
    {notice && <div className="cp-toast" role="status">{notice}</div>}
    <a className="cp-return-demo" href="/">Sair da tela de teste <X size={14}/></a>
  </main>
}
