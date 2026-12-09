import type { LucideIcon } from 'lucide-react'
export type SectorTabletKey='qualidade'|'pcp'|'producao'|'engenharia'|'compras'|'estoque'|'logistica'|'vendas'|'financeiro'|'fiscal'|'manutencao'|'rh-diretoria'
export type SectorTabletItem={label:string;description:string;route:string|null;icon:LucideIcon;badge?:'NOVO'|'ATUALIZADO'|'Aguardando Banco';status?:'updated'}
export type SectorTabletCatalog={key:SectorTabletKey;title:string;description:string;icon:LucideIcon;items:readonly SectorTabletItem[]}
