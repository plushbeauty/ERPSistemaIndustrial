<!--
@REVISAO: REV-F2U-REUSE-20261129-01
@DATA_REVISAO: 2026-11-29
@ALTERACOES: registra a análise de reutilização autorizada do F2U ERP e a decisão técnica e de licença.
@STATUS_APROVACAO: PENDENTE_VALIDACAO
-->
# Revisão de reutilização autorizada — F2U ERP

- Data: 2026-11-29
- Repositório: https://github.com/MarcusTechs/f2u-erp
- HEAD analisado: `cebc8add95b5c3df4a5565a4f3b9f69910b74c4d`
- Licença do F2U: MIT, `Copyright (c) 2026 MarcusTechs`
- Escopo: leitura de código-fonte; nenhum arquivo externo foi copiado para o SYSNQRA.

## Evidência de leitura

Foram examinados `core.php` (1–330, 330–561, 562–900, 902–949, 950–1140 e 1228–1270), `views.php` (548–700, 795–920, 923–981, 984–1180 e 1418–1515), `index.php` (1–57), `README.md` (1–235), `composer.json` (1–22), `.env.example` (1–8), `.gitignore` (1–27), `certs/.htaccess` (1) e `nfe/.htaccess` (1).

## Decisão

Nenhum código substancial do F2U foi incorporado. O projeto é PHP/MySQL/PDO e não possui React, TypeScript, Supabase, RLS ou isolamento por `empresa_id`; copiar o emissor exigiria reescrita e introduziria riscos fiscais e de segurança.

## Candidatos avaliados

| Candidato | Evidência | Decisão |
|---|---|---|
| Mapas puros UF→cUF e pagamento→tPag | `core.php:866-882` | Portáveis em tese, mas não necessários nesta entrega; qualquer futura cópia deve manter MIT completo, copyright e SHA de origem. |
| Modelo fiscal de produto | `core.php:87-111`; `views.php:846-880` | Referência conceitual; o SYSNQRA já possui campos e validações próprios. |
| Fluxo construir→assinar→enviar→consultar→persistir | `core.php:569-664` | Não copiado: acoplado a PDO, certificado e `sped-nfe`. |
| Cancelamento e auditoria | `core.php:826-864`, `1046-1064` | Referência apenas; o fluxo local precisa de testes comportamentais próprios. |
| Lotes, giro e ruptura | `core.php:902-943` | Referência conceitual; adaptação PostgreSQL não foi justificada. |

## Riscos que impedem reutilização direta

- Sem biblioteca/certificado, o F2U cria chave e protocolo aleatórios e grava `nfe_status='autorizada'` com XML vazio (`core.php:1024-1037`, `885-895`).
- Tributos incompletos: CSOSN fixo `400`, PIS/COFINS e totais ICMS zerados (`core.php:762-806`).
- DANFE usa variável indefinida `$xmlProt` (`core.php:644`).
- Venda confia em preços/totais do navegador (`core.php:977-996`).
- Senhas padrão e dados fictícios são semeados (`core.php:265-318`); senha do certificado é gravada em texto (`core.php:1115-1124`).
- A dependência `sped-nfe` v5.1.0 é LGPL-3.0 e exige revisão jurídica separada.

## Consequência para o SYSNQRA

As validações NF-e entregues nesta rodada são implementações próprias do SYSNQRA, testadas contra seus contratos Supabase. Não houve substituição da integração fiscal real por simulação, alteração de RLS/tenant/RPC/FK ou cópia de código sem atribuição.

