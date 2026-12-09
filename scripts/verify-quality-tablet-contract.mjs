import { existsSync, readFileSync } from 'node:fs'
const shell=readFileSync('src/components/layout/ERPHorizontalShell.tsx','utf8')
const app=readFileSync('src/AppEntryV2.tsx','utf8')
const modal=readFileSync('src/components/tablet/SectorTabletModal.tsx','utf8')
const catalog=readFileSync('src/components/tablet/index.ts','utf8')
const files=['types.ts','index.ts','SectorTabletModal.tsx','qualidade.ts','pcp.ts','producao.ts','engenharia.ts','compras.ts','estoque.ts','logistica.ts','vendas.ts','financeiro.ts','fiscal.ts','manutencao.ts','rh-diretoria.ts']
const checks=[
[shell.includes("action: 'sectorTablet'")&&shell.includes('<SectorTabletModal'),'Módulos do menu abrem o tablet setorial.'],
[shell.includes('erp-windows-taskbar') && shell.includes('erp-taskbar-clock'),'Barra de tarefas Windows 11 inferior com relógio presente.'],
[modal.includes('module-tablet-panel.css') && modal.includes('module-tablet-card'),'Tablets setoriais reutilizam o padrão visual do tablet Qualidade.'],
[modal.includes('role="dialog"')&&modal.includes('aria-modal="true"'),'Modal flutuante acessível.'],
[catalog.includes("key:'qualidade'")&&catalog.includes("key:'pcp'")&&catalog.includes("key:'logistica'")&&catalog.includes("key:'rh-diretoria'"),'Catálogo central cobre os setores.'],
[app.includes('path="qualidade/rpnc"')&&app.includes('path="pcp/ordens"'),'Rotas reais de Qualidade e PCP permanecem registradas.'],
...files.map(file=>[existsSync('src/components/tablet/'+file),'Arquivo setorial presente: '+file])]
let failed=false;for(const [ok,msg] of checks){console.log((ok?'PASS':'FAIL')+': '+msg);if(!ok)failed=true}if(failed)process.exit(1)
