# Manual permanente de engenharia — SYSNQRA ERP Industrial

- Revisão: SYSNQRA-ENG-PLAYBOOK-001
- Data: 2026-12-04
- Aplicação: toda página nova, atualização, correção, refatoração, integração de branch/PR e publicação.
- Repositório oficial: `plushbeauty/ERPSistemaIndustrial`
- Regra de ouro: código gravado não é entrega. Uma mudança só está concluída quando está integrada, visualmente coerente, funcional, segura, validada e publicada no destino correto.

## 1. Leitura obrigatória antes de qualquer alteração

Não começar a editar antes de consultar, na versão da branch/base que será alterada:

1. `AGENTS.md` e `docs/ORDEM-MESTRE-SYSNQRA-ERP.md`.
2. Este manual.
3. `docs/REGRA_PERMANENTE_ANTI_REGRESSAO.md`.
4. `docs/ui/CONTRATO-APROVACAO-VISUAL.md`.
5. `docs/erp-standardization/REFERENCE.md`, `LOOP.md`, `BACKLOG.md` e `COMPLETED.md`.
6. `docs/APPROVED_UI_LOCK.md` e os verificadores executáveis de UI/telas oficiais.
7. Relatório atual `docs/erp-standardization/generated/ui-audit.json`, quando disponível; se desatualizado, gerar novamente com `npm run audit:ui-standardization`.
8. A rota, componente real, CSS, catálogo de ajuda, menu e dependências da página que será alterada.
9. O último commit/PR que contém a implementação aprovada e o estado dos deployments relevantes no Vercel.

Se algum documento citado não existir na branch, registrar a ausência e localizar a referência válida; não inventar que a leitura foi feita. Se duas referências divergirem, comparar data, revisão, aprovação explícita e código efetivamente usado. Não escolher silenciosamente a versão mais antiga.

## 2. Fontes oficiais do padrão visual

O padrão visual não deve ser inventado a cada tela. Consultar estas fontes reais:

- Referência de geometria: `docs/erp-standardization/REFERENCE.md`.
- Aprovação e limites de alteração: `docs/ui/CONTRATO-APROVACAO-VISUAL.md`.
- Card de abertura: `src/components/layout/PageIntroCard.tsx` e `src/styles/page-intro-card.css`.
- Shell, menu, contexto de navegação e build stamp: `src/components/layout/ERPHorizontalShell.tsx`.
- Catálogo de títulos, descrições e ajuda: `src/components/layout/pageIntroCatalog.ts`.
- Tokens de formulários: `src/components/industrial/forms/industrialFormStyles.ts`.
- Padrão compartilhado: `src/styles/synqra-workspace-standard.css`.
- Regras e contratos: `scripts/verify-approved-ui-lock.mjs`, `scripts/verify-official-screens-lock.mjs`, `scripts/audit-erp-ui-standardization.mjs`.

### 2.1 Regra visual base

- Usar a estrutura de workspace já existente no ERP; não criar um segundo shell, segundo cabeçalho global ou navegação paralela.
- Para páginas internas comuns, usar o `PageIntroCard` integrado ao shell/catálogo: módulo, título, finalidade e ajuda contextual. Verificar se o shell já fornece o card por catálogo/fallback antes de adicionar outro. Não duplicar cabeçalhos.
- A ajuda deve explicar, com conteúdo específico da página: para que serve, como preencher e como usar no processo. Não copiar instruções genéricas ou inventar regras.
- Usar o padrão aprovado de abertura navy e a hierarquia tipográfica definida pelo componente/CSS real. Não recriar o card com CSS local.
- Controles operacionais seguem a referência de 32 px (`h-8`) salvo exceção funcional documentada. Labels normalmente 9–11 px; largura de cada campo é definida pela função, não por igualdade artificial.
- Usar os tokens e classes existentes para campos, ações, tabelas, grids e modais. Preservar estados de foco, erro, obrigatório, disabled, loading e acessibilidade.
- Manter cantos, bordas, cores, densidade, espaçamento e tipografia coerentes com a tela aprovada e com os tokens carregados na rota. Não misturar livremente CSS de gerações antigas.
- Layout deve ser responsivo, com `min-w-0`, grids flexíveis, sem overflow horizontal indevido, sobreposição ou corte em desktop e tablet.
- Tabelas: cabeçalho consistente, texto à esquerda, quantidades/valores à direita com números tabulares, ações acessíveis, estado vazio e loading/skeleton. Scroll horizontal só dentro do contêiner da tabela quando necessário.
- Botões: ação principal e secundárias com hierarquia existente; nunca deixar botão decorativo ou sem callback/ação real.
- Modais: foco acessível, fechamento coerente, confirmação para ação destrutiva, limites de altura e rolagem interna.
- Impressão: validar o documento final, cabeçalho da empresa, margens, quebra de página e ocultação de controles de tela.

### 2.2 Exceções permitidas

Páginas públicas, login, telas de operador/kiosk, dashboards de tela cheia, impressão e modais podem ter composição diferente quando a finalidade exigir. A exceção precisa ser intencional, documentada e coerente com o produto; não é licença para usar uma tela antiga ou padrão visual aleatório.

### 2.3 Não fazer

- Não copiar uma tela antiga apenas porque compila.
- Não criar um novo design system, CSS global ou shell para resolver uma página isolada.
- Não inserir cabeçalho duplicado quando o shell já renderiza `PageIntroCard`.
- Não aplicar substituição global/Find & Replace sem análise por componente e diff.
- Não alterar telas aprovadas, seus hashes ou manifesto para fazer um gate passar.
- Não trocar o padrão de uma página por outro sem identificar a referência aprovada e registrar a decisão.

## 3. Procedimento antes de codificar

Para cada tarefa, registrar no PR/relatório:

- Branch, SHA base, destino pretendido e último deployment READY conhecido.
- Pedido funcional e resultado esperado, sem ampliar o escopo silenciosamente.
- Rota real e componente que efetivamente renderiza a página (incluindo wrappers, lazy imports e redirects).
- Estado da página: aprovada/congelada, pendente de referência, em desenvolvimento ou legada.
- PRs e branches relacionados, commits ainda não integrados e dependências.
- Arquivos compartilhados que serão tocados e páginas consumidoras.
- Contratos de banco, RPC, RLS, RBAC, tenant e integrações afetadas.
- Evidências de comportamento atual e o que deve permanecer intacto.

Se o arquivo estiver protegido por hash, parar antes de editar e verificar autorização explícita. A autorização deve ser específica ao arquivo/escopo. Nunca atualizar hash apenas para apagar o erro do gate.

## 4. Construção ou atualização de uma página

### 4.1 Navegação e integração

1. Registrar a rota correta no roteador existente, respeitando autenticação, plano e RBAC.
2. Conferir o import estático/lazy, casing exato, caminho real e export esperado.
3. Integrar a entrada ao menu/catálogo/tablet correto; preservar labels e atalhos existentes.
4. Confirmar que o clique abre a página/modal/rota pretendida e que voltar/refresh/deep link funcionam.
5. Evitar rota duplicada, órfã, escondida, pública indevidamente ou com redirect circular.
6. Confirmar que o build stamp identifica branch e commit implantados.

### 4.2 Funcionalidade real

- Implementar os fluxos que pertencem ao objetivo da página; não simular CRUD que não existe.
- Toda ação deve ter comportamento real, validação, feedback de sucesso/erro e estado loading/disabled.
- Listagens devem oferecer busca, filtros e paginação quando o volume e a finalidade exigirem.
- Cadastro/edição deve validar obrigatoriedade, limites, formatos e relações.
- Ações destrutivas precisam de confirmação e permissão.
- Estados vazios, carregamento, erro, ausência de permissão e ausência de conexão devem ser tratados.
- Não deixar links, botões, abas, menus, exportações ou impressões sem comportamento.
- Não usar dados fictícios, mocks de produção, números inventados, fallback silencioso ou sucesso falso.
- Se uma dependência de negócio ainda não existe, declarar bloqueio real; não fingir que o módulo está concluído.

### 4.3 Banco, segurança e multiempresa

- Inspecionar o schema real e as migrations antes de criar/usar tabelas, colunas, views ou RPCs.
- Preservar `empresa_id`, `erp_current_empresa_id()`, RLS, RBAC, sessão Supabase e isolamento entre empresas.
- Não usar `service_role` no browser nem contornar permissões.
- Não criar endpoint `/api/v1` nem API paralela não autorizada.
- Usar transações/RPCs para operações que precisam de atomicidade, conforme o contrato real.
- Considerar paginação completa, concorrência, duplicidade, idempotência e tabelas vazias.
- Não alterar schema/RLS/migrations numa correção visual.
- Validar erros de rede, dados nulos, limites de listagem e respostas incompletas.

### 4.4 Metadados e rastreabilidade

Toda página React/TSX nova ou substancialmente revisada deve conter o cabeçalho oficial exigido pelos gates: autor, data de revisão/aprovação, identificador de revisão, finalidade e status de aprovação, no formato já usado pelo repositório. Não declarar aprovada uma página que ainda não foi homologada. Atualizar o registro de rota/inventário e a documentação de conclusão com evidências reais.

## 5. Revisão visual e funcional obrigatória

Revisar a página inteira, não apenas o primeiro viewport:

- Todas as abas, subtelas, modais, drawers e estados.
- Todos os campos, labels, placeholders, validações, máscaras, limites e lookups.
- Todos os botões, menus, atalhos e ações de linha.
- Busca, filtros, paginação, ordenação e estado vazio.
- Grids, tabelas, cards, gráficos, mensagens, loading e erros.
- Impressão, PDF, etiquetas e exportação quando existirem.
- Desktop e tablet; verificar mobile quando a rota for responsiva.
- Acesso com usuário autorizado e tentativa com perfil sem permissão.
- Fluxo real de leitura, gravação, edição, cancelamento e reabertura dos dados.

A auditoria estática não prova qualidade visual. É obrigatório abrir a rota no Preview e interagir com ela. Se não houver ambiente autenticado/dados de teste seguros, registrar como pendência, nunca como aprovado.

## 6. Pipeline técnico obrigatório

Executar na raiz do repositório, na mesma revisão que será entregue. A sequência mínima de pré-validação é:

1. `npm ci` (quando o ambiente exigir instalação limpa).
2. `npm run type-check`.
3. `npm run lint:check`.
4. `npm run audit:all`.
5. `npm run audit:ui-standardization` e revisar o relatório gerado.
6. `npm run verify:lazy-imports`.
7. `npm run verify-routes`.
8. Verificadores de contrato aplicáveis: auth/master, Supabase/RLS, tablets, shell, ajuda, fiscal/NF-e, logo, nomenclatura pública e locks oficiais.
9. `npm run build`.
10. `npm run verify:build`.
11. `npm run build:vercel` como gate completo de produção.

O comando `build:vercel` executa a cadeia definida no `package.json` da branch; essa definição é a fonte do pipeline. Não substituir por uma lista improvisada nem ignorar um gate. Se algum comando falhar, corrigir a causa raiz e repetir os gates afetados e depois a cadeia completa.

Não mascarar erros com `any`, `@ts-ignore`, desativação de regras, remoção de testes, alteração de hashes, exclusão de rota ou enfraquecimento do gate. Se um arquivo incompleto não puder entrar no runtime, preservar sua fonte em arquivo de arquivo/backlog e documentar o motivo, sem apagar trabalho.

## 7. Commits, branches e PRs — evitar repetição dos deploys vermelhos

- Um conjunto coerente de mudanças deve ficar em uma branch de trabalho dedicada, criada a partir da base correta.
- Não fazer commit diretamente na `main` para contornar revisão.
- Antes de abrir/atualizar PR, comparar base e head, verificar dependências e ler o diff completo.
- Evitar dezenas de commits intermediários que disparem builds repetidos sem validação local. Agrupar correções coerentes; commits devem ser rastreáveis e pequenos o suficiente para revisão, não fragmentados em cada linha.
- Não misturar módulos independentes, refatoração global e correção pontual sem necessidade.
- PR dependente só integra depois de sua base; se a ordem mudar, reavaliar o diff inteiro contra a base atual.
- Antes de push, rodar validação local completa disponível. Após push, aguardar o deployment correspondente ao SHA exato.
- Se o Vercel rate-limit, QUEUED, CANCELED ou não criar deployment, registrar como **NÃO VALIDADO**. Não continuar empilhando commits que gerem novas tentativas inúteis.
- Não fazer merge/promover produção enquanto CI, preview, contratos e inspeção funcional não estiverem aprovados e a autorização exigida pelo proprietário não existir.
- Depois do merge autorizado, conferir o SHA implantado em produção e o status READY.

## 8. Critérios de aceite (Definition of Done)

Uma página/atualização só recebe status CONCLUÍDO quando todos os itens aplicáveis forem verdadeiros:

- [ ] A página usa o padrão visual aprovado ou tem exceção documentada.
- [ ] Não há cabeçalho/shell duplicado nem regressão visual conhecida.
- [ ] Rota, menu, lazy import, autenticação, plano e RBAC estão corretos.
- [ ] Todas as ações e fluxos da página funcionam com dados reais.
- [ ] Supabase/schema/RLS/tenant foram respeitados.
- [ ] Todas as abas, modais, estados e resoluções relevantes foram revisados.
- [ ] Metadados e documentação foram atualizados.
- [ ] Type-check, lint, auditorias, imports, rotas e build passaram.
- [ ] Locks oficiais passaram sem recalcular hashes não autorizados.
- [ ] Preview do SHA exato está READY e foi aberto/testado.
- [ ] PR integrado na branch de destino autorizada.
- [ ] Deploy do SHA integrado está READY e confirmado.

Se qualquer evidência estiver ausente, o status é **PENDENTE**, com o bloqueio e próximo passo registrados.

## 9. Registro obrigatório por entrega

Atualizar `docs/erp-standardization/BACKLOG.md` e `COMPLETED.md` sem apagar histórico. Para cada entrega, registrar:

- ID, módulo, rota e componente real.
- Branch, SHA base, commit final e PR.
- Arquivos alterados e dependências.
- Referência visual utilizada e telas aprovadas preservadas.
- Testes executados com resultado literal.
- URL/ID do Preview e SHA implantado.
- Resultado do teste funcional/visual.
- Pendências e motivo de qualquer status não concluído.

Não registrar “feito” com base apenas em commit, resposta de ferramenta, build local ou PR aberto.

## 10. Resposta a incidentes e regressões

Quando surgir erro vermelho no Vercel:

1. Identificar deployment, branch, SHA e etapa exata que falhou.
2. Ler o log completo e separar causa raiz de erros em cascata.
3. Verificar se o mesmo bloqueio já existe em commits anteriores.
4. Corrigir a causa no ramo certo; não abrir uma nova tentativa sem corrigir.
5. Reexecutar localmente os gates pertinentes e a cadeia completa.
6. Fazer um único push coerente e acompanhar o deployment daquele SHA.
7. Se o erro for de infraestrutura/rate-limit, parar de gerar commits e aguardar a janela de build; não classificar como erro de código.
8. Registrar causa, correção, evidência e prevenção para que não se repita.

Quando uma tela aprovada regredir, congelar alterações não relacionadas, localizar o último commit comprovadamente correto, comparar diffs, restaurar o comportamento sem descartar correções posteriores válidas e criar teste de regressão.

## 11. Prioridade de recuperação atual

Antes de desenvolver funcionalidades novas, concluir a recuperação do histórico já existente:

1. Inventariar branches, PRs, commits, deployments ERROR/CANCELED/READY e dependências.
2. Mapear cada atualização solicitada ao seu estado: só commit, branch, PR, merge, preview ou produção.
3. Corrigir bloqueios compartilhados que impedem vários módulos de compilar.
4. Recuperar e integrar as atualizações úteis sem sobrescrever versões aprovadas.
5. Validar por lote coerente e registrar cada entrega.
6. Só então retomar novas telas e evoluções.

Este manual complementa e detalha `AGENTS.md`, `docs/ORDEM-MESTRE-SYSNQRA-ERP.md`, `docs/REGRA_PERMANENTE_ANTI_REGRESSAO.md` e os contratos existentes. Em caso de conflito, prevalecem a ordem explícita mais recente do proprietário e os contratos de segurança/aprovação; o conflito deve ser documentado antes de qualquer alteração.
