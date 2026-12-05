---
AUTORIDADE: Proprietário do SYSNQRA ERP INDUSTRIAL
DATA_REVISAO: 2026-12-04
REVISAO: REV-REGISTRO-MESTRE-ENGENHARIA-20261204-01
STATUS: ATIVO — FONTE OPERACIONAL DE CONTINUIDADE
REPOSITORIO: plushbeauty/ERPSistemaIndustrial
---

# REGISTRO MESTRE DE ENGENHARIA — SYSNQRA ERP INDUSTRIAL

> **Este arquivo é a memória operacional persistente do trabalho.** Antes de qualquer tarefa, toda IA, Copilot, Qoder, agente ou desenvolvedor deve ler este registro, `AGENTS.md`, `.github/copilot-instructions.md` e o Padrão Visual preservado. Ao terminar qualquer alteração, deve atualizar este registro e o cabeçalho da página/arquivo alterado no mesmo conjunto de commits. Não confiar na memória da conversa.

## 1. Regra permanente: nada pode ficar apenas na conversa

Uma entrega só existe quando está gravada em:
1. **Código:** implementação efetiva na página, componente, serviço, migration, rota ou asset correspondente.
2. **Cabeçalho da própria página/arquivo:** autor, data, revisão única, finalidade, status e resumo do que mudou.
3. **Este registro mestre:** item do histórico com arquivos, motivo, dependências, commit, validações e estado real.
4. **GitHub:** commit na branch de trabalho correta; PR quando a integração exigir revisão.
5. **Vercel/CI:** resultado do SHA exato, com logs e URL do Preview. READY isoladamente não prova funcionamento visual ou operacional.

Não declarar "feito", "gravado", "integrado" ou "funcionando" se faltar qualquer evidência necessária. Não registrar como concluído trabalho apenas planejado, código ainda em PR aberto ou build não executado.

## 2. Procedimento obrigatório antes de editar

- Confirmar repositório `plushbeauty/ERPSistemaIndustrial`, branch, SHA e deployment Vercel relacionado.
- Ler este arquivo, `AGENTS.md`, `.github/copilot-instructions.md` e o documento visual preservado.
- Consultar histórico Git, PRs abertos/fechados e branches com trabalho relevante. A branch `main` não é automaticamente a fonte da última tela aprovada.
- Comparar o código atual com o último commit aprovado conhecido e identificar alterações ainda não integradas.
- Mapear rota → menu → página → componentes → hooks/serviços → Supabase/RPC/Edge Function → tabelas → RLS → testes.
- Conferir o manifesto de telas oficiais antes de tocar em qualquer arquivo protegido. As 223 telas do manifesto atual são protegidas: não recalcular hashes, remover entradas ou enfraquecer locks para fazer build passar.
- Verificar assets/imagens existentes e preservar os arquivos aprovados; não substituir imagem por placeholder nem criar cópia com nome diferente sem necessidade.
- Registrar causa raiz e escopo antes de corrigir. Fazer mudanças pequenas e revisáveis.

## 3. Procedimento obrigatório depois de editar

Para cada arquivo alterado:
- Atualizar o cabeçalho existente sem apagar autoria, aprovação ou histórico anterior.
- Acrescentar revisão única, data real, finalidade e status honesto.
- No próprio arquivo de página, incluir resumo curto das mudanças da revisão quando a alteração for funcional/visual; não sobrescrever revisões anteriores.
- Atualizar a seção "Histórico de alterações" deste documento com caminho exato, comportamento anterior, comportamento corrigido, dependências, commit e evidências.
- Se houver rota/menu, registrar origem e destino e testar navegação direta, refresh e guard de permissão.
- Se houver imagem, registrar caminho do asset, dimensão/formato quando verificados, tela que a utiliza e texto alternativo.
- Se houver integração de dados, registrar tabelas/RPCs/Edge Functions reais, tenant scope, RLS e migrations relacionadas.
- Executar os gates aplicáveis; registrar comando, código de saída e SHA testado. Se não puder executar, marcar **NÃO EXECUTADO** e explicar o bloqueio.
- Conferir diff e telas protegidas para evitar regressões.
- Criar commit; aguardar CI e Vercel Preview; abrir e testar o Preview real. Não promover produção sem os requisitos e autorização previstos.

## 4. Modelo obrigatório de cabeçalho para páginas novas ou revisadas

Manter o padrão de comentário compatível com o arquivo (`/** ... */` em TS/TSX ou comentário equivalente):

```ts
/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: AAAA-MM-DD
 * @REVISAO: REV-NOME-DA-PAGINA-AAAAMMDD-NN
 * @FINALIDADE: Descrever objetivamente a finalidade operacional da tela.
 * @STATUS_APROVACAO: EM_VALIDACAO | APROVADO PELO PROPRIETARIO | BLOQUEADO
 * @REGISTRO_MUDANCAS: Resumo do que mudou nesta revisão e o motivo.
 * @CONTRATOS_PRESERVADOS: Rotas, permissões, Supabase, empresa_id/RLS e fluxos mantidos.
 */
```

Não declarar aprovação do proprietário sem aprovação explícita. Para telas oficiais congeladas, não editar cabeçalho/hash sem autorização específica e procedimento do lock.

## 5. Proteções técnicas e funcionais

- Preservar Supabase Auth, RBAC, RLS, isolamento multiempresa por `empresa_id` e `erp_current_empresa_id()`.
- Nunca usar `service_role` no browser; nunca inventar tabela, coluna, RPC, bucket ou dados reais.
- Não remover páginas, operações, trilhas de auditoria, migrations, policies, scripts de CI ou contratos para contornar erros.
- Não apagar telas antigas até comprovar ausência de imports, rotas, menus, deep links, referências em testes, manifesto e dependências de negócio.
- Não apagar documentos técnicos antes de inventariar conteúdo e referências. A solicitação do proprietário é consolidar a documentação, preservando o Padrão Visual; antes da remoção, migrar para este registro tudo que for necessário para continuidade, contratos e segurança. Git history não substitui instruções operacionais ativas.
- Não usar carrossel na abertura pública. A referência aprovada da Home é a imagem única `public/images/ImagemPrincipal/principal.png`; a navegação dos módulos deve abrir detalhe flutuante, não rolar a página.
- O login institucional deve ser apresentado como modal flutuante central quando aberto a partir da Home; preservar integralmente o contrato Supabase Auth.
- Não mostrar nome de organização/repositório GitHub como marca do produto. A marca visível é SYSNQRA ERP INDUSTRIAL.
- Preservar o shell horizontal e a barra inferior estilo Windows 11 aprovados, sem barras duplicadas ou elementos ocultos por CSS.

## 6. Referências de continuidade já identificadas

- Repositório: `plushbeauty/ERPSistemaIndustrial`.
- Projeto Vercel: `erp-sistema-industrial`, ID `prj_Dxf8Hg9DB2Jz70YJjxaktSn03ECc`, time `team_HQocQmxw6ctXcrLRfbbNEoMw`.
- Branch desta revisão: `chore/auditoria-global-loop-20261204`.
- HEAD observado no início desta revisão: `511c4d2f9b512ed21ffea53ede42da53bd88e139`.
- Preview observado no início desta revisão: `dpl_AhgTLWMPnBE2M9nyfJbMuNY5eqqH`, estado READY, branch `chore/auditoria-global-loop-20261204`. READY comprova apenas a conclusão do deploy, não os comportamentos descritos neste registro.
- Referência histórica da Home aprovada: deployment `5fd2Q8u6uRvmHY7vZLtmg6orhaHf`, commit `c568d59cb6c241655042576b1eb7369798202339`, branch `feat/moagem-reaproveitamento-it-ac-001-20261201`, imagem `public/images/ImagemPrincipal/principal.png`. Revalidar o conteúdo e o diff antes de transplantar.
- Manifesto atual: `scripts/telas-oficiais-manifest.json`, 223 telas. Não modificar os hashes por conveniência.
- Documento visual atualmente localizado nesta branch: `docs/visual-redesign-2026.md`. Confirmar se contém o padrão completo aprovado antes de qualquer limpeza documental; preservar o Padrão Visual do SYSNQRA.

## 7. Diagnóstico confirmado na branch `chore/auditoria-global-loop-20261204` em 2026-12-04

Estado lido diretamente no código do SHA `511c4d2f9b512ed21ffea53ede42da53bd88e139`:
- `src/PublicIndustrialHome.tsx`: a abertura usa imagem única `/images/ImagemPrincipal/principal.png`, mas `StaticHeroImage` não possui camada de hotspots; `openModule` define `selectedModule` e faz `scrollIntoView` para `#modulo-detalhe`, em vez de abrir janela flutuante. Portanto, a interação pedida não está implementada nesta branch.
- Planos: há dados de planos e seção pública, mas não foi comprovada a experiência aprovada de tiles com imagens e detalhes flutuantes; assets próprios dos planos ainda precisam ser inventariados.
- `src/AppBootstrap.tsx`: `/login` é tratado como rota pública própria e renderiza `LoginBootstrap`; `IndustrialLoginDirect` contém um layout `AuthFrame` de página inteira. O modal central ainda não está integrado nesta branch.
- `src/AppEntryV2.tsx`: contém o shell autenticado e o registro de muitas rotas lazy; alterações de shell/login devem ser avaliadas contra todos os consumidores.
- `package.json`: `build:vercel` chama `verify:production`, que executa muitos contratos e gates. Não simplificar essa cadeia.
- Vercel: deployment acima está READY; runtime errors observados na janela de 7 dias não apresentaram clusters. Isso não substitui a investigação de erros históricos de build nem os testes de UI.

## 8. Histórico de alterações e evidências

### REV-REGISTRO-MESTRE-ENGENHARIA-20261204-01
- Data: 2026-12-04.
- Branch/base: `chore/auditoria-global-loop-20261204` / `511c4d2f9b512ed21ffea53ede42da53bd88e139`.
- Arquivos de código auditados: `src/PublicIndustrialHome.tsx`, `src/AppBootstrap.tsx`, `src/IndustrialLoginDirect.tsx`, `src/AppEntryV2.tsx`, `package.json`, `scripts/verify-official-screens-lock.mjs`, `scripts/telas-oficiais-manifest.json`.
- Resultado: diagnóstico de Home, navegação de módulos e login registrado; nenhuma alteração funcional nesses arquivos nesta revisão.
- CI/type-check/lint/build local: **NÃO EXECUTADOS nesta sessão**; o conector GitHub/Vercel não fornece checkout local nem execução npm.
- Deploy de referência: READY antes desta alteração documental; novo deploy ainda precisa ser observado após o commit.
- Status: REGISTRO CRIADO; correções funcionais e limpeza documental pendentes.

## 9. Fila de execução — manter estado verdadeiro

| ID | Entrega | Estado | Critério para concluir |
|---|---|---|---|
| SYS-001 | Consolidar documentação e definir fonte única de continuidade | EM ANDAMENTO | Inventariar docs, migrar conhecimento necessário, preservar Padrão Visual, remover apenas artefatos sem dependências |
| SYS-002 | Restaurar Home aprovada e hotspots da imagem | PENDENTE | Comparar commit aprovado, manter imagem única e abrir modais reais de módulo por hotspots acessíveis |
| SYS-003 | Planos com imagens e detalhes flutuantes | PENDENTE | Assets versionados, cards de imagem, modal de detalhes, links/cadastro funcionais |
| SYS-004 | Login como modal central | PENDENTE | Login abre modal na Home, rotas/returnTo/guards preservados e Supabase Auth validado |
| SYS-005 | Catálogo e telas tablet por setor | PENDENTE | Auditar branches/PRs e integrar sem duplicar rotas ou perder contratos |
| SYS-006 | Auditoria funcional/visual de todas as rotas | PENDENTE | Matriz completa rota-menu-página-contrato-teste, sem omissões |
| SYS-007 | Corrigir todos os gates e erros Vercel | PENDENTE | Corrigir causa raiz por SHA, gates verdes e Preview real testado |
| SYS-008 | Auditoria e limpeza de telas/documentos legados | PENDENTE | Dependências, rotas, imports, histórico e locks conferidos antes de remoção |

Atualizar os estados acima somente com evidência. Acrescentar linhas de histórico em cada commit relevante; não apagar entradas antigas.
