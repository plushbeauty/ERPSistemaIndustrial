# REGRA OBRIGATÓRIA — LOCAL CORRETO DE CÓDIGO E ENTREGA

**Projeto:** SYSNQRA ERP Industrial  
**Repositório único autorizado:** `plushbeauty/ERPSistemaIndustrial`  
**Data de emissão:** 2026-12-11  
**Autoridade:** proprietário do SYSNQRA ERP Industrial  
**Status:** procedimento obrigatório para toda IA, agente, automação e pessoa que criar, editar, corrigir, transportar ou entregar código deste projeto.

## 1. Regra principal

Todo código solicitado para o SYSNQRA deve ser gravado no repositório oficial, na branch de trabalho correta e no caminho canônico correspondente à arquitetura existente. Não basta produzir um trecho no chat, criar um commit em outro repositório/worktree ou salvar um arquivo em uma pasta paralela.

Antes de escrever qualquer linha, confirmar:
- Repositório: `plushbeauty/ERPSistemaIndustrial`.
- Branch e SHA de origem e destino.
- Estado atual de `main` e PRs abertas relacionadas.
- Caminho real do arquivo existente, suas importações, rotas e consumidores.
- Se já existe implementação equivalente, tela oficial ou componente reutilizável.

**Proibido:** gravar código do SYSNQRA em outro repositório, fork, pasta local paralela, branch sem PR rastreável, diretório temporário, `docs/archive/` ou `docs/archive/pending-pages/` como se fosse código ativo.

## 2. Mapa de destino dos arquivos

Usar a estrutura que já existe no repositório. A tabela indica o destino esperado; confirmar o padrão real do módulo antes de criar diretórios ou arquivos.

| Tipo de entrega | Destino canônico |
|---|---|
| Página/tela de módulo | `src/pages/<modulo>/<funcionalidade>/` quando esse padrão já existir; caso contrário, seguir a organização real do módulo |
| Rotas e registro de páginas | Arquivo de roteamento oficial existente, atualmente conferir `src/AppEntryV2.tsx` e seus imports |
| Componentes compartilhados | `src/components/` |
| Layout, shell e navegação | Diretório existente em `src/components/layout/` |
| Hooks reutilizáveis | `src/hooks/` quando existente |
| Serviços, clientes e integrações | Diretórios reais existentes em `src/lib/` ou `src/services/`; nunca criar camada paralela sem auditoria |
| Estilos de tela/módulo | `src/styles/` ou folha já vinculada ao componente, respeitando o padrão existente |
| Imagens e arquivos públicos | `public/images/` e subpastas já adotadas; reutilizar assets aprovados |
| Scripts de validação | `scripts/` |
| Migrations Supabase | `supabase/migrations/`, com nome/ordem e contrato verificados |
| Documentação operacional | `docs/engineering/` |
| Material legado preservado | `docs/archive/` ou `docs/archive/pending-pages/`, apenas como arquivo histórico, nunca como destino de código ativo |

Não criar uma segunda versão de uma página só porque o nome ou o caminho parece mais conveniente. Procurar a implementação existente e confirmar a rota canônica antes de decidir.

## 3. Procedimento obrigatório antes de criar ou alterar

1. Ler `AGENTS.md`, `docs/ORDEM-MESTRE-SYSNQRA-ERP.md` e este procedimento.
2. Confirmar que o repositório aberto é exatamente `plushbeauty/ERPSistemaIndustrial`.
3. Conferir `main`, branch de trabalho, SHA base, PRs abertas/fechadas relacionadas e commits ainda não integrados.
4. Pesquisar o nome da tela, funcionalidade, rota, componente, serviço e tabelas no repositório inteiro.
5. Identificar a implementação canônica e verificar se o pedido exige criar, corrigir, integrar ou apenas conectar algo que já existe.
6. Confirmar o caminho e a capitalização exatos do arquivo no GitHub. Em Windows, considerar diferenças de maiúsculas/minúsculas.
7. Listar os arquivos que serão alterados e o impacto em rotas, menus, imports, permissões, empresas/tenant, Supabase, CSS e locks.
8. Trabalhar em branch rastreável baseada na referência correta. Não desenvolver sobre uma cópia local de outro projeto.

Se o destino ou a implementação correta não puderem ser confirmados, não inventar caminho: interromper a gravação e registrar o que falta verificar.

## 4. Regras para páginas e funcionalidades

- Uma tela nova só pode ser criada após pesquisa de duplicidade e confirmação de que não existe tela canônica equivalente.
- Uma tela existente deve ser editada no caminho real e manter sua rota, menu, permissões, contratos e integrações, salvo autorização explícita.
- Criar página não significa que ela está integrada: registrar rota, lazy import, menu/launcher e permissões conforme arquitetura existente.
- Reutilizar componentes compartilhados; não copiar componentes inteiros para pastas de páginas.
- Não substituir uma tela aprovada por arquivo antigo, wireframe, mock ou cópia arquivada.
- Preservar dados reais, sessão Supabase, RLS, RBAC e filtro de empresa. Nunca introduzir mock ou `service_role` no navegador.
- Imagens aprovadas devem usar o asset existente e seu caminho real. Não criar substituto, duplicata ou carrossel sem autorização.
- Código enviado pelo proprietário em mensagem deve ser analisado e adaptado ao projeto real; não presumir que imports, bibliotecas, roteador ou schema citados no trecho existem.

## 5. Manifestos, hashes e telas protegidas

Quando uma alteração autorizada modificar arquivo protegido:
1. Corrigir primeiro o código real.
2. Calcular SHA-1 Git/blob ou o algoritmo exigido pelo verificador a partir do conteúdo final real — nunca inventar hash nem copiar hash de versão diferente.
3. Atualizar somente a entrada correspondente no manifesto oficial e no lock aplicável.
4. Manter os verificadores ativos, especialmente `verify:official-screens-lock`, `verify:approved-ui-lock` e `verify:production`.
5. Executar os verificadores e conferir que o hash calculado corresponde exatamente ao arquivo commitado.

Nunca alterar manifesto/lock para mascarar regressão, nunca remover proteção para fazer CI passar e nunca atualizar hashes de páginas que não foram legitimamente modificadas.

## 6. Commit e integração

- Commit deve ser feito no repositório e branch corretos, com mensagem que identifique o escopo.
- Antes do commit, revisar `git status`, diff completo, caminhos, arquivos novos, exclusões e renomes.
- Depois do commit, reler os arquivos pelo caminho do GitHub e conferir SHA/blob e conteúdo.
- Comparar branch com a `main` atual: commits à frente/atrás, arquivos compartilhados e conflitos.
- Transportar apenas mudanças necessárias. Não fazer merge integral de branch antiga/divergente quando ela puder sobrescrever recuperações recentes.
- PR aberta não é integração. Não declarar código entregue em produção sem merge confirmado e deployment de produção verificado.

## 7. Validação obrigatória

Executar os gates aplicáveis ao escopo, preservando os comandos oficiais do projeto: type-check, lint, verificações de release/produção, rotas, contratos, build e GitHub Actions. Para alteração visual, abrir e testar o Preview correspondente ao mesmo SHA; para alteração de fluxo autenticado, validar o comportamento com sessão e permissões reais.

O Vercel Preview deve estar `READY` no SHA exato que passou no CI. Um Preview READY de commit anterior não valida o commit novo. Não declarar teste executado sem evidência.

## 8. Registro de cada entrega

Toda PR deve registrar:
- Repositório, branch, SHA base e SHA final.
- Caminho exato de cada arquivo criado/alterado/removido.
- Motivo e revisão/data da alteração.
- Rotas, menus, componentes e integrações afetados.
- Telas e funcionalidades preservadas.
- Manifestos/hashes atualizados e método de verificação, quando aplicável.
- Comandos/gates executados e resultado por SHA.
- URL/status do Preview e testes funcionais realizados.
- Pendências, limitações e motivo de qualquer etapa não executada.

## 9. Checklist de encerramento

- [ ] Repositório oficial confirmado.
- [ ] Branch e SHA base corretos confirmados.
- [ ] PRs e recuperações recentes comparadas.
- [ ] Caminho canônico confirmado no GitHub.
- [ ] Duplicidade, rota e imports auditados.
- [ ] Código gravado no local correto.
- [ ] Diff revisado sem perda de trabalho válido.
- [ ] Manifesto e hashes verdadeiros conferidos, quando aplicável.
- [ ] Locks e gates oficiais mantidos e aprovados.
- [ ] Commit relido no GitHub.
- [ ] CI aprovado no SHA final.
- [ ] Preview READY no mesmo SHA e fluxo validado.
- [ ] Merge/produção confirmados separadamente.

**Critério final:** se o arquivo não estiver no caminho correto deste repositório, commitado e conferido no GitHub, a tarefa não está entregue. Se CI, Preview, merge ou produção ainda estiverem pendentes, declarar explicitamente a pendência — sem afirmar conclusão.
