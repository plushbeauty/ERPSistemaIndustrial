# SYSNQRA ERP — Padrão Visual Global Único

**Responsável:** FernandoSch  
**Revisão:** REV-PADRAO-VISUAL-GLOBAL-20261202-01  
**Fonte normativa:** `src/styles/erp-horizontal-workspace-standard-20261201.css`

Este documento e a folha CSS acima são a referência única para novas telas e para a padronização progressiva das telas existentes. Não criar folhas de estilo por módulo para repetir cores, dimensões, tipografia, botões ou tabelas.

## Contrato visual

| Elemento | Padrão |
|---|---|
| Container | `.erp-horizontal-workspace` em toda rota autenticada |
| Fundo | `--ui-canvas: #f4fbfd` |
| Superfície | `--ui-surface: #ffffff` |
| Texto principal | `--ui-ink: #123b50` |
| Texto auxiliar | `--ui-muted: #5d7482` |
| Borda | `--ui-line: #d3e3ea` |
| Ação primária | `--ui-brand: #2d8db8`, texto branco |
| Hover primário | `--ui-brand-hover: #246f91` |
| Aba ativa | `--ui-active-bg: #123b50`, texto branco |
| Controles desktop | 34px |
| Controles mobile/toque | 40px |
| Exceções fiscais/NF-e/PCP | 36px em desktop; 40px em mobile |
| Tipografia | Inter / Segoe UI / system-ui, 12px base e 11px auxiliar |
| Cantos | 4px, 5px e 6px |
| Tabelas | cabeçalho `#eaf4f8`, hover `#f2f8fb` |
| Laranja | exclusivo do selo `ATUALIZADO` no menu |

## Regras obrigatórias para cada tela

1. O conteúdo autenticado deve estar sob o container global do shell: `.erp-horizontal-workspace`. Não criar um segundo workspace aninhado.
2. Usar as classes `.erp-btn-primary` e `.erp-btn-secondary` para ações. Não aplicar cores locais em botões.
3. Não definir alturas, cores, bordas, raios ou tipografia em estilos inline para controles comuns.
4. Não criar CSS local para reproduzir tokens globais. CSS local só pode tratar layout/visualização exclusiva da funcionalidade.
5. Abas devem declarar `role="tab"` e `aria-selected`; navegação deve declarar `aria-current="page"`.
6. Formulários devem ter labels associados, foco visível, estados disabled e mensagens de erro acessíveis.
7. Tabelas devem ter cabeçalhos semânticos, estado vazio real e responsividade.
8. Preservar impressão oficial (DANFE/relatórios), identidade pública e regras de negócio.
9. Dados devem vir do Supabase; nunca preencher tabelas ou KPIs com mocks ou valores fictícios.
10. Não alterar telas homologadas protegidas nem recalcular hashes do lock sem autorização específica.

## Exceções controladas

- NF-e/Fiscal e PCP podem usar 36px no desktop por exigência operacional.
- Dispositivos móveis ou interação por toque usam 40px.
- A folha global é escopada a `.erp-horizontal-workspace`; páginas públicas não herdam esse contrato.
- A impressão mantém fundo branco e texto preto; DANFE e relatórios mantêm seus próprios layouts.

## Processo de migração

1. Envolver a tela pelo shell global existente; não duplicar wrappers.
2. Trocar classes de botões legados pelas variantes primária/secundária.
3. Remover estilos locais conflitantes de cores, alturas, bordas, tipografia e estados.
4. Conferir consultas, permissões, tenant `empresa_id`, estados vazios e persistência separadamente do visual.
5. Executar `npm run type-check`, `npm run build`, `npm run verify-routes` e os gates de integridade aplicáveis.
6. Atualizar este documento somente quando houver decisão formal de mudança no padrão.

## Política de limpeza

Remover documentação histórica redundante e artefatos de auditoria obsoletos somente após inventário de referências e dependências. Não apagar scripts de segurança, verificadores de produção, locks de telas homologadas, evidências legais/operacionais ou módulos funcionais chamados Auditoria. O termo “auditoria” pode identificar uma função de negócio e não deve ser tratado como lixo automaticamente.
