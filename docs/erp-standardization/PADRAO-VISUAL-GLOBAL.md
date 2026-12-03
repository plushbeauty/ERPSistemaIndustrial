# PADRÃO VISUAL GLOBAL — SYSNQRA ERP INDUSTRIAL

**Autor:** FernandoSch  
**Data de revisão:** 2026-12-03  
**Revisão:** REV-PADRAO-VISUAL-GLOBAL-20261203-01

## Dimensões e espaçamento

| Elemento | Padrão |
|---|---:|
| Conteúdo autenticado | 100% da largura disponível, sem segundo shell |
| Container principal | `.erp-horizontal-workspace`, largura máxima 100% |
| Página PCP hospedada | `.pcp-modern-page.pcp-hosted-by-synqra` |
| Cards KPI | altura 92px no desktop; altura automática em telas estreitas |
| Inputs e selects | 36px desktop |
| Inputs e selects Tablet | mínimo 40px |
| Botões operacionais Tablet | alvo mínimo 40px |
| Tabelas densas | cabeçalho claro, linhas legíveis e rolagem horizontal quando necessário |
| Espaçamento compacto | gap 12px |
| Espaçamento entre grupos | gap 16px |

## Paleta oficial

- Azul Petróleo primário: `#2D8DB8`
- Navy escuro: `#123B50`
- Fundo principal: `#F4FBFD`
- Fundo alternativo: `#EAF4F8`
- Bordas: `#D3E3EA`
- Texto principal: `#123B50`
- Texto secundário: `#5D7482`
- Texto de ação primária: `#FFFFFF`

## Abas e botões

- Aba ativa: fundo azul/navy (`#123B50` ou `#2D8DB8`), letras brancas e borda de contraste.
- Botão primário: azul petróleo ou navy com texto branco.
- Botão secundário: branco ou `#F4FBFD`, borda `#D3E3EA` e texto `#123B50`.
- Laranja não é cor de ação. `#EA580C` / `#F97316` fica reservado ao selo `ATUALIZADO` dos itens novos no menu.
- Nos menus lateral, horizontal e painéis Tablet, o laranja `#EA580C` / `#F97316` aparece exclusivamente no selo textual `ATUALIZADO`; bordas, faixas, ícones, fundos e ações permanecem na paleta azul institucional.
- O destaque laranja identifica a tela no painel; dentro da tela, botões e ações permanecem exclusivamente azul petróleo/navy (`#2D8DB8` / `#123B50`).
- Clicar no nome de um módulo com painel Tablet abre diretamente o painel daquele setor; os links operacionais ficam nos cards do painel, sem dropdown duplicado.

## Ajuda, acessibilidade e dados

- O botão Ajuda permanece no cabeçalho compartilhado e apresenta finalidade, fluxo, campos, ações, data e revisão da tela.
- Estados de carregamento, erro, vazio e sucesso devem ser explícitos; nunca preencher com dados fictícios.
- Usar `src/lib/supabaseClient.ts`, resolver tenant via `erp_current_empresa_id`, validar permissões via `erp_has_permission` e manter RLS como fronteira definitiva.
- Não criar tabelas concorrentes quando já existir contrato equivalente; migrações devem ser aditivas e tenant-scoped.
- Homologação exige type-check, lint, gate do manifesto, CI e Vercel READY.
