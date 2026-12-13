import { existsSync, readFileSync } from 'node:fs'
const shell=readFileSync('src/components/layout/ERPHorizontalShell.tsx','utf8')
const app=readFileSync('src/AppEntryV2.tsx','utf8')
const modal=readFileSync('src/components/tablet/SectorTabletModal.tsx','utf8')
const catalog=readFileSync('src/components/tablet/index.ts','utf8')
const qualityModules=readFileSync('src/components/quality/qualityTabletModules.ts','utf8')
const editorWrapper=readFileSync('src/pages/qualidade/EditorDocumentoSGQ.tsx','utf8')
const listPage=readFileSync('src/pages/qualidade/ControleDocumentosListaMestra.tsx','utf8')
const editorPage=readFileSync('src/pages/qualidade/QualidadeEditorIT.tsx','utf8')
const files=['types.ts','index.ts','SectorTabletModal.tsx','qualidade.ts','pcp.ts','producao.ts','engenharia.ts','compras.ts','estoque.ts','logistica.ts','vendas.ts','financeiro.ts','fiscal.ts','manutencao.ts','rh-diretoria.ts']
const checks=[
[shell.includes("action: 'sectorTablet'")&&shell.includes('<SectorTabletModal'),'Módulos do menu abrem o tablet setorial.'],
[shell.includes('erp-windows-taskbar')&&shell.includes('erp-windows-start-button')&&!shell.includes('BarraWindows11'),'Taskbar inferior existe e não recria um componente duplicado.'],
[modal.includes('role="dialog"')&&modal.includes('aria-modal="true"'),'Modal flutuante acessível.'],
[catalog.includes("key:'qualidade'")&&catalog.includes("key:'pcp'")&&catalog.includes("key:'logistica'")&&catalog.includes("key:'rh-diretoria'"),'Catálogo central cobre os setores.'],
[app.includes('path="qualidade/lista-mestre"')&&app.includes('<QualityPlanGate><ControleDocumentosListaMestra')&&app.includes('path="qualidade/editor-it"')&&app.includes('<QualityPlanGate><EditorDocumentoSGQ'),'Rotas reais das duas telas SGQ permanecem registradas sob QualityPlanGate.'],
[qualityModules.includes("label: 'Lista mestra de documentos'")&&qualityModules.includes("route: '/pageprincipal/qualidade/lista-mestre'")&&qualityModules.includes("label: 'Instruções de trabalho'")&&qualityModules.includes("route: '/pageprincipal/qualidade/editor-it'"), 'Tablet Qualidade lista Lista Mestra e Editor IT nas rotas canônicas.'],
[editorWrapper.includes("import QualidadeEditorIT from './QualidadeEditorIT'")&&editorWrapper.includes('<QualidadeEditorIT />'),'Rota Editor IT realmente renderiza a página recebida, não um protótipo substituto.'],
[listPage.includes("rpc('erp_current_empresa_id')")&&listPage.includes('fetchAllPages')&&listPage.includes("from('erp_documentos_qualidade')"),'Lista Mestra usa empresa ativa e leitura integral das tabelas reais.'],
[editorPage.includes("rpc('erp_current_empresa_id')")&&editorPage.includes('fetchAllPages')&&editorPage.includes('p_motivo'),'Editor IT usa empresa ativa, histórico integral e motivo real da revisão.'],
...files.map(file=>[existsSync('src/components/tablet/'+file),'Arquivo setorial presente: '+file])]
let failed=false;for(const [ok,msg] of checks){console.log((ok?'PASS':'FAIL')+': '+msg);if(!ok)failed=true}if(failed)process.exit(1)
