# LOOP DE AUDITORIA CONTÍNUA — SYSNQRA ERP INDUSTRIAL

**Repositório:** `plushbeauty/ERPSistemaIndustrial`  
**Regra de identidade:** confirmar repositório, branch, SHA e caminho antes de qualquer gravação. Sem identidade confirmada, não gravar.  
**Objetivo:** auditar e evoluir cada tela com evidência, sem declarar conclusão antecipada.

## 1. Baseline obrigatório
1. Confirmar branch e HEAD no GitHub; verificar PRs abertos que alterem os mesmos arquivos.
2. Ler `docs/ORDEM-MESTRE-SYSNQRA-ERP.md`, `docs/COMPARATIVO-GERAL.md`, `docs/erp-standardization/REFERENCE.md`, `BACKLOG.md`, `COMPLETED.md`, o contrato visual e os locks oficiais.
3. Conferir a rota real em `src/AppEntryV2.tsx`, o componente renderizado, imports, consumidores, menus, permissões e manifestos.
4. Comparar a tela atual com a versão arquivada em `docs/archive/pending-pages` e com referências funcionais externas pertinentes. Não presumir que a versão mais nova seja melhor.
5. Conferir schema, migrations, RPCs, RLS, RBAC e escopo de empresa no banco real. Não inventar colunas, tabelas, registros ou sucesso de integração.

## 2. Matriz de auditoria por tela
Registrar o que se aplica à função da tela; não exigir CRUD de dashboards ou páginas somente de consulta.

- **Função e fluxo:** objetivo, usuários, estados, transições, origem/destino dos dados e integração com módulos vizinhos.
- **Campos e formulários:** obrigatoriedade, tipo, limite, máscara, unidade, largura, altura, alinhamento e validação coerente com schema.
- **Listagens e tabelas:** busca, filtros úteis, ordenação, paginação, estados vazios/erro/loading, colunas e ações por registro.
- **Ações e permissões:** cada ação deve funcionar, apresentar feedback e respeitar RBAC; CRUD somente quando fizer sentido funcional.
- **Operação industrial:** lote/série, OP, máquina, operação, turno, operador, refugo, inspeção, estoque e rastreabilidade quando aplicáveis.
- **Documentos e impressão:** visualização, anexos, histórico, impressão e relatórios próprios quando necessários.
- **Visual e acessibilidade:** padrão azul institucional, controles de referência de 34px quando aplicável, densidade compacta, responsividade, contraste, foco e teclado.
- **Segurança e dados:** Supabase real, `erp_current_empresa_id()`, RLS/RBAC, auditoria e ausência de mocks em produção.
- **Comparação externa:** registrar capacidade de referência, evidência no SYSNQRA, lacuna comprovada, dependência e critério de aceite.

## 3. Regras de preservação
- Não alterar tela, componente ou hash protegido sem autorização explícita para aquele escopo.
- Não desativar `verify:official-screens-lock`, `verify:approved-ui-lock`, `verify:production` ou qualquer gate.
- Não remover rota, alias, componente compartilhado, migration ou contrato sem rastrear todas as dependências.
- Não copiar identidade visual, textos proprietários ou código de terceiros.
- Não transformar integração planejada em integração disponível; credenciais e testes reais são necessários.
- Não declarar uma tela funcional apenas porque existe arquivo, rota ou migration.

## 4. Validação antes de cada commit
Executar os scripts existentes e aplicáveis ao repositório, incluindo:
`npm run type-check`, `npm run lint:check`, `npm run audit:all`, `npm run verify:lazy-imports`, `npm run verify-routes`, `npm run verify:official-screens-lock`, `npm run verify:approved-ui-lock`, `npm run verify:production` e `npm run build`.

Se algum script não existir, registrar como não disponível; não substituir por um comando inventado. Se o ambiente não permitir executar localmente, usar CI do commit exato e declarar essa limitação.

## 5. Registro de conclusão
- Atualizar `BACKLOG.md` somente quando o critério do item tiver evidência.
- Registrar em `COMPLETED.md` tela/rota, arquivos, mudança, checks, commit e limitações.
- Atualizar o documento único `docs/COMPARATIVO-GERAL.md` com lacunas transversais e prioridades, sem criar relatórios redundantes por módulo.
- Uma tela só é concluída após CI verde, Preview READY e validação funcional/visual compatível com seu nível de risco.
