# PROTOCOLO OBRIGATÓRIO — IDENTIDADE DO REPOSITÓRIO, BRANCH E LOCAL DE GRAVAÇÃO

**Projeto oficial:** SYSNQRA ERP Industrial  
**Repositório canônico e único:** `plushbeauty/ERPSistemaIndustrial`  
**Branch de produção:** `main`  
**Projeto Vercel associado:** `erp-sistema-industrial`  
**Projeto Supabase associado:** `zsklkydlawgvwgnvxwwx`  
**Aplicação:** obrigatória antes de qualquer leitura operacional, criação/edição/remoção de arquivo, geração de artefato, commit, push, PR, merge ou deploy.

> **REGRA ZERO — SEM IDENTIDADE CONFIRMADA, NÃO GRAVAR.** Nenhum arquivo pode ser criado, editado, movido, excluído ou commitado até que o agente comprove que está trabalhando no repositório oficial, na branch pretendida e no caminho canônico dentro desse repositório. Dúvida ou divergência significa PARAR; nunca tentar adivinhar, copiar para outra pasta ou continuar em um clone/worktree diferente.

## 1. Identificação obrigatória antes de cada tarefa

Registrar e conferir, usando evidência atual (não memória, suposição ou saída antiga):

1. Nome completo do repositório remoto: `plushbeauty/ERPSistemaIndustrial`.
2. URL remota: `https://github.com/plushbeauty/ERPSistemaIndustrial`.
3. Diretório raiz real do projeto aberto; confirmar que contém o `package.json` deste ERP e o `AGENTS.md` deste repositório.
4. Remoto Git efetivo (`git remote -v`), branch atual (`git branch --show-current`), SHA HEAD (`git rev-parse HEAD`) e estado de alterações (`git status --short --branch`).
5. Branch-base e SHA atuais do destino, normalmente `main`; confirmar no GitHub imediatamente antes de criar a branch/PR.
6. PRs abertos ou encadeados que alterem os mesmos arquivos, dependências, rotas, estilos ou contratos; identificar a última versão aprovada, mesmo que ainda não esteja em `main`.
7. Associação real do projeto Vercel e Supabase, sem reutilizar projeto, URL, credencial ou diretório de outro produto.

**Validação cruzada:** o nome da pasta, isoladamente, não comprova identidade. O remoto Git, o conteúdo do projeto, o branch/SHA e o vínculo com o projeto devem ser coerentes. Se o ambiente não permitir verificar algum item, registrar o bloqueio e não gravar.

## 2. Proibição de repositório, worktree e pasta incorretos

- É proibido gravar código do SYSNQRA em `PRISMAPRESS`, em outro ERP, em forks, repositórios pessoais, diretórios temporários, clones antigos, worktrees abandonados ou pastas de mesmo nome.
- Não criar um segundo projeto, clone, worktree ou diretório alternativo para contornar falta de acesso. Só usar um worktree se o usuário tiver autorizado e se sua raiz/remoto/branch forem verificados e documentados.
- Não assumir que o caminho fornecido pelo usuário é o caminho local correto. Confirmar a raiz e o caminho relativo dentro do repositório oficial.
- Todo arquivo de aplicação deve ficar na pasta canônica definida pela arquitetura/roteador/imports existentes. Não salvar páginas em `src/pages` raiz quando o módulo já possui subpasta canônica; não criar cópias paralelas.
- Antes de mover ou renomear, localizar imports, lazy imports, rotas, menus, testes, manifests e locks que referenciam o caminho antigo.
- Nunca executar comandos de escrita, geração, formatação automática, limpeza ou scripts com efeitos colaterais antes da validação de identidade.
- Não copiar uma alteração pronta para outro repositório para “fazer o commit”. O commit deve ser criado no mesmo repositório oficial e conter os caminhos corretos.

## 3. Branch e commit — fluxo controlado

1. Não desenvolver diretamente em `main`. Criar/usar branch de trabalho no repositório oficial, baseada no SHA atualizado e correto, respeitando dependências de PRs.
2. Antes de cada commit, repetir a checagem de remoto, raiz, branch e SHA; revisar `git status` e `git diff --check`.
3. Confirmar que o diff contém somente os arquivos esperados e que cada arquivo está no caminho canônico. Inspecionar `git diff --name-status` e o diff integral.
4. Não incluir arquivos de outro projeto, arquivos locais temporários, segredos, builds ou alterações preexistentes não relacionadas.
5. Commitar apenas na branch de trabalho correta. Nunca empurrar para branch de outro produto, branch errada ou repositório de destino inferido.
6. PR deve declarar explicitamente: repositório, branch-base, branch de trabalho, SHA-base, arquivos/caminhos alterados, motivo, testes e dependências de outros PRs.
7. Não fazer merge automático. Antes de integrar, conferir base/head/SHA, commits exclusivos, arquivos compartilhados, conflitos, CI e Preview. Obter autorização do proprietário para publicação/produção quando exigida pela Ordem-Mestre.
8. Depois do commit, verificar no GitHub o commit, repositório, branch e lista de arquivos; depois verificar CI e deployment pelo SHA exato. Um commit criado não prova que a alteração chegou à produção.

## 4. Verificação especial para telas, imagens e recursos públicos

- Confirmar arquivo físico no repositório e branch de destino; confirmar capitalização exata do caminho (produção Linux é sensível a maiúsculas/minúsculas).
- Confirmar que o componente usa o caminho público correto (ex.: `/images/principal.png` corresponde a `public/images/principal.png`).
- Confirmar imports, CSS, dimensões/responsividade, rotas e referência no componente realmente montado pela aplicação. Não basta o arquivo existir.
- Ao alterar Home, shell, login, CSS global, menu ou roteador, comparar `main`, PRs em andamento e última versão aprovada; verificar se outra PR substitui ou reverte o componente.
- Adicionar/atualizar contrato de regressão quando um recurso aprovado desaparecer. Não remover nem enfraquecer `verify:official-screens-lock`, `verify:approved-ui-lock` ou `npm run verify:production`.

## 5. Gates e evidências

- Seguir integralmente `AGENTS.md`, `docs/ORDEM-MESTRE-SYSNQRA-ERP.md` e `docs/REGRA_PERMANENTE_ANTI_REGRESSAO.md`.
- Executar `npm run verify:production` como gate obrigatório antes de commit/push/deploy, além dos testes específicos da alteração. Se falhar, não publicar; corrigir a causa e repetir.
- Nunca alterar hashes/manifests/locks apenas para produzir aprovação artificial.
- Registrar no documento de auditoria aplicável: data, tarefa, repo, branch, SHA-base, SHA resultante, caminhos alterados, PR, resultados de CI/Vercel e pendências.
- Se não houver acesso ao checkout local para rodar os comandos, declarar claramente que a validação local não foi executada. Não afirmar que foi executada.
- Só declarar “aplicado” quando o arquivo estiver no caminho correto do repositório e branch confirmados; “publicado” somente após merge e deploy de produção verificados.

## 6. Checklist obrigatório — copiar para toda execução

- [ ] Repositório remoto confirmado: `plushbeauty/ERPSistemaIndustrial`.
- [ ] Raiz do projeto e `package.json`/ `AGENTS.md` confirmados.
- [ ] Remoto, branch, SHA e status Git verificados agora.
- [ ] Branch-base/SHA atualizados e PRs relacionados revisados.
- [ ] Última versão aprovada comparada; nenhuma alteração pendente será perdida.
- [ ] Caminho canônico de cada arquivo confirmado por imports/rotas/estrutura.
- [ ] Diff restrito aos arquivos solicitados; nenhum arquivo de outro projeto.
- [ ] Gates aplicáveis executados; falhas registradas sem bypass.
- [ ] Commit conferido no repositório e branch corretos.
- [ ] CI e Preview conferidos pelo SHA exato.
- [ ] Merge/produção somente com autorização e validação exigidas.

**Regra de encerramento:** se qualquer caixa obrigatória não puder ser marcada com evidência, a tarefa fica **BLOQUEADA/PENDENTE**. Não criar commit, não abrir PR e não publicar para esconder a pendência.
