---
name: interface-quality
description: Critérios de qualidade de interface, hierarquia visual, legibilidade, estados vazios/erro/carregamento e responsividade multi-dispositivo do GIO DA SORTE.
license: Proprietary (GIO DA SORTE Internal Baseline Skill)
metadata:
  project: GIO DA SORTE
  type: baseline-preserved
---

# Interface Quality — GIO DA SORTE

## Objetivo
Assegurar que todas as telas, tabelas, cartões e modais do GIO DA SORTE apresentem acabamento de SaaS premium sob a direção Gaming Tecnológico.

## Diretrizes Obrigatórias
1. **Hierarquia Clara**: Destacar ações primárias (`#0131CD`) e indicadores de vitória/sucesso (`#018D3E`) sobre superfícies escuras (`#040711`, `#080E1E`, `#0D162E`).
2. **Estados Completos**: Todo componente assíncrono ou coleção de dados deve tratar estados de carregamento, vazio, erro e sucesso.
3. **Acessibilidade e Toque**: Garantir contraste elevado, foco visível (`:focus-visible`), suporte a teclado (`ESC` em modais) e áreas de toque adequadas em dispositivos móveis.
