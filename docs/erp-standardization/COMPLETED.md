<!--
@REVISAO: REV-COMPLETED-20261129-04
@DATA_REVISAO: 2026-11-29
@ALTERACOES: registra a cobertura comportamental da emissão NF-e e o Mutation Check 9/9, sem homologar o módulo fiscal.
@STATUS_APROVACAO: PENDENTE_VALIDACAO
-->
# Histórico de itens concluídos — padronização ERP

- Data inicial: 2026-10-16
- Revisão: UI-DONE-R1

Nenhuma tela foi marcada como integralmente concluída por esta nova fila. Tokens compartilhados e ajustes anteriores em páginas específicas são evidência parcial, não comprovação de varredura completa ou padronização global.

## Regististro de validação local — 2026-11-29 (não é homologação)

| Incremento | Evidência local executada | Pendência que impede conclusão |
|---|---|---|
| Sino de notificações | 22 testes específicos; comportamento, contrato, sessão, Realtime, filtro, expiração e leitura confirmada cobertos | Sessão autenticada, RLS/Realtime reais e validação visual desktop/tablet/mobile |
| Ajuda contextual | Shell e Central de Ajuda usam o mesmo resolvedor; 5 testes de ajuda/workspace e gate contextual aprovados | Inspeção visual e navegação autenticada |
| Dashboard principal | 13 testes de métricas, 3 de paginação e 3 de contrato; relógio do servidor, OEE estrito e recorte temporal protegidos | Fuso empresarial validado, calendário produtivo e inspeção visual autenticada |
| Estoque/scanner | 4 testes de scanner; consulta somente leitura e ação NF-e verificadas estaticamente | Leitura HID/câmera em aparelho real e permissões Supabase |
| Recebimento NF-e | 13 testes focados e 83/83 na suíte local; chave, payload, limite do RPC e parser no navegador cobertos | RPC transacional com dados reais, lotes, estoque, custos, Contas a Pagar, emissão e cancelamento |
| Emissão NF-e | 11 testes comportamentais; 24/24 na suíte NF-e; type-check isolado e gate fiscal aprovados; Mutation Check 9/9 | Certificado, cancelamento/protocolo, persistência real com RLS e provedor, estoque/financeiro em emissão não autorizada |
| Qualidade de build | 63/63 testes; TypeScript; lint sem erros; build; `verify:build`; gates locais aplicáveis | CI/Vercel Preview READY no SHA final |

## Endurecimento comportamental do recebimento NF-e — 2026-11-29 (não é homologação)

- Removidos os testes que apenas liam texto-fonte de rotas e componentes; nenhum teste novo depende de regex sobre arquivos.
- `src/lib/nfeReceipt.ts` passou a ser o limite real usado pela tela: valida e normaliza o payload, chama `erp_confirmar_recebimento_nfe`, propaga falha do banco e rejeita retorno vazio.
- RED comprovado: 4/4 testes novos falharam antes da existência do módulo de confirmação. GREEN: 13/13 testes NF-e focados e 83/83 testes da suíte local; TypeScript e ESLint dos arquivos alterados sem erros.
- Mutation Check executado: RPC com nome errado, validação removida, erro do RPC ignorado e retorno vazio aceito produziram falhas nos testes; a produção foi restaurada após cada mutação.
- Parser executado no navegador real com XML NF-e literal: entrada em produção com protocolo 100 aceita; XML malformado, protocolo ausente, operação de saída e homologação rejeitados.
- Permanecem pendentes: RPC com Supabase autenticado/RLS, emissão e cancelamento, certificado, tributos, persistência e estoque/financeiro em estados não autorizados.

## Endurecimento comportamental da emissão NF-e — 2026-11-29 (não é homologação)

- `src/lib/nfeEmission.ts` concentra as regras reais usadas pela Edge Function: emitente obrigatório e válido; CPF/CNPJ; modelo, tipo, status, numeração e ambiente; permissão e tenant; regra tributária mais específica; CST/CSOSN e alíquotas; conferência monetária; e prova estrutural `nfeProc/NFe/infNFe` + `nfeProc/protNFe/infProt`.
- `tests/nfe-emission.test.mjs` exercita o módulo de produção com fixtures literais e expectativas manuais, sem mocks e sem testes de texto-fonte. Os casos cobrem sucesso, vazio, limite, inválido, não autorizado, empresa incorreta, divergência de um centavo, XML malformado, rejeição, indisponibilidade e ausência de prova.
- RED comprovado: o arquivo falhou antes da existência do módulo; novos casos também falharam para totais negativos, arredondamento por item do IPI, ausência de `cStat` e `cStat` fora do protocolo. GREEN: 24/24 testes NF-e, incluindo 11/11 de emissão.
- Mutation Check: nove defeitos temporários foram aplicados um a um e todos os nove fizeram a suíte falhar; o arquivo de produção foi restaurado automaticamente e a suíte reexecutada em seguida.
- Type-check isolado de `src/lib/nfeEmission.ts`: exit 0. `scripts/verify-nfe-contract.mjs`: zero falhas. `git diff --check`: aprovado.
- A Edge Function agora lê o emitente em `erp_empresas`, pagina todas as regras fiscais ativas em blocos de 1000 e confere os totais antes de `erp_iniciar_emissao_nfe`; a autorização somente é gravada após chave, protocolo e `cStat` 100/150 compatíveis no XML.
- Permanecem bloqueados por ausência de contrato/ambiente: validade de certificado, cancelamento/protocolo, persistência e provedor real com RLS/tenant, e movimentação de estoque/financeiro em emissão não autorizada. Nenhuma simulação fiscal foi introduzida.

`[BLOQUEIO AMBIENTAL]` o cliente Supabase exige `VITE_SUPABASE_URL` e chave pública; o gate estrutural passa em modo LOCAL, mas isso não substitui conexão, autenticação, RLS ou gravação real.

## Formato por item concluído

- ID e módulo/rota;
- arquivo(s) realmente renderizado(s);
- resumo da correção e exceções justificadas;
- checks executados e resultados exatos;
- evidência visual/funcional;
- commit GitHub;
- bloqueios remanescentes.

## UI-001 — Auditoria estática de padronização (2026-11-11)

- Workflow: `ERP Industrial CI`, run `43044102410`, commit `a895eb88bc89c6b16408865388d5cfcbfb17967d` — concluído com sucesso.
- Etapas confirmadas: instalação determinística; auditoria estática; hash lock das telas aprovadas; type-check; lint; auditorias global, brutal e de interações; build; verificação do build; rotas; publicação do artefato.
- Artefato: `erp-ui-standardization-audit` (ID `13865828141`), gerado em 2026-11-11 15:01 UTC e inspecionado.
- Métricas: 244 arquivos analisados; 334 declarações de rota; 3 arquivos importam tokens compartilhados; 94 apresentam estilos locais; 208 possuem controles sem altura estática detectada.
- Limites: a análise é estática por regex; não comprova altura renderizada, responsividade, alinhamento, comportamento de negócio ou correspondência rota-componente. Essas verificações permanecem no backlog.

