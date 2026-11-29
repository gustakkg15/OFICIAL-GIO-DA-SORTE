---
name: engineering-quality
description: Padrões de arquitetura limpa, tipagem estrita em TypeScript, separação de responsabilidades, tratamento de erros e manutenibilidade para o GIO DA SORTE.
license: Proprietary (GIO DA SORTE Internal Baseline Skill)
metadata:
  project: GIO DA SORTE
  type: baseline-preserved
---

# Engineering Quality — GIO DA SORTE

## Objetivo
Garantir excelência de engenharia de software em todas as camadas do GIO DA SORTE (React 19, TypeScript, Node.js 22, Express, Firebase Auth e Cloud Firestore).

## Diretrizes Obrigatórias
1. **Inspeção Prévia**: Sempre inspecionar os arquivos reais antes de propor ou aplicar modificações.
2. **Tipagem Estrita**: Utilizar contratos TypeScript explícitos (`src/types.ts`), evitando `any` e garantindo compilação limpa com `tsc --noEmit`.
3. **Separação de Responsabilidades**: Manter cálculos determinísticos e criptográficos (`src/utils/raffle.ts`, `src/utils/hash.ts`) desacoplados da camada visual React.
4. **Preservação de Contratos**: Nunca quebrar props, callbacks ou formatos de persistência existentes sem migração controlada.
