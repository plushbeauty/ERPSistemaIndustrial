# Auditoria e recuperação dos entrypoints — 2026-12-13

**Repositório:** `plushbeauty/ERPSistemaIndustrial`  
**Base:** `main`, commit `e61a2ccb15e2f0783b0c569bd96cf6b58d2a4ece`  
**Branch corretiva:** `fix/bootstrap-sgq-loading-help-20261213`

## 1. Falhas reproduzidas na main

Os commits `d843d6b16730486ffe35e9d307edd97b9763cd47` (`src/AppBootstrap.tsx`) e `e61a2ccb15e2f0783b0c569bd96cf6b58d2a4ece` (`src/main.tsx`) gravaram texto de instrução e exemplos incompletos dentro de arquivos de código.

Evidência no CI da main:
- `quality` falhou no TypeScript, com erros TS1434/TS1005/TS17008 a partir de `src/main.tsx:177` e tags JSX sem fechamento.
- `P0 — Full Release Gate` falhou no `verify:official-screens-lock`, porque as duas páginas SGQ atualizadas na main tinham hashes diferentes dos valores ainda registrados no manifesto.
- `Production release gate` também falhou.

## 2. Recuperação executada nesta branch

### `src/AppBootstrap.tsx`
- Mantidos o CSS e os componentes de carregamento/erro no padrão navy SGQ introduzidos pelo proprietário.
- Restaurados o final íntegro do `AccessGate` e a seleção de rotas para Login, Login Operador, cadastro Master, Home pública e área autenticada.
- Mantida a regra MASTER estrita: `is_master`, `nivel_admin >= 100`, perfil `MASTER` e `empresa_id IS NULL`.
- Mantidas a consulta a `erp_usuarios`, a validação de empresa ativa e a proteção de rotas.

### `src/main.tsx`
- Mantidos o tema navy SGQ, o fallback de erro, o loader, providers, boundary e limpeza única do PWA legado.
- Removido somente o texto de instrução e o bloco de exemplo colados após `limparAplicacaoPwaLegadaUmaVez()`.

### `src/AppEntryV2.tsx`
- LoadingWorkspace substituído pelo cartão compacto de carregamento SGQ indicado no manual, sem mudar rotas ou gates.

### `src/GlobalHelp.tsx`
- Painel e botão flutuante alinhados ao azul-marinho, azul de ação e fundo claro; campos e ações compactos, painel responsivo.
- Preservados a leitura de `erp_ajuda_documentos`, a Edge Function `erp-ai-help`, pesquisa, anexos de imagem, fala e reconhecimento de voz.
- **Observação de integração:** `GlobalHelp.tsx` não possui importador ativo na árvore atual. O shell já renderiza um assistente contextual próprio em `ERPHorizontalShell.tsx`. Para evitar dois botões/painéis de ajuda concorrentes, não conectei o componente adicional ao shell nesta PR; a integração unificada exige decisão explícita sobre substituir ou fundir os dois fluxos.

### Manifesto
- Hashes das páginas SGQ que o proprietário já atualizou na main foram sincronizados aos blobs Git reais, com os registros de revisão existentes preservados. O lock continua ativo; nenhuma regra foi desativada.

## 3. Validação desta branch

No commit `725d0ab95854c8ef217f15d5fd1509e77c8c49a0`, o workflow P0 concluiu com sucesso:
- TypeScript;
- ESLint;
- auditoria global, brutal e de interações;
- lazy imports;
- build de produção;
- rotas;
- contrato do Tablet Qualidade;
- contrato do shell horizontal;
- contrato de logos;
- lock imutável da UI aprovada;
- política de segurança sem bypass.

A validação da Vercel Preview e o teste visual em sessão autenticada ainda devem ser confirmados no SHA final após esta documentação.

## 4. Escopo e segurança

- Nenhuma pasta foi criada fora da estrutura existente.
- Nenhuma rota, policy, RLS, RPC, tabela, migration, sessão ou regra MASTER foi removida ou enfraquecida.
- Nenhum dado de produção foi escrito.
- Nenhuma PR foi mesclada.
