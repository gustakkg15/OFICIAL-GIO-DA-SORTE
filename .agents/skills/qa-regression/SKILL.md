---
name: qa-regression
description: Protocolo de verificação de qualidade, validação de compilação TypeScript, build de produção Vite e checklist de regressão funcional para o GIO DA SORTE.
license: Proprietary (GIO DA SORTE Internal Baseline Skill)
metadata:
  project: GIO DA SORTE
  type: baseline-preserved
---

# QA & Regression — GIO DA SORTE

## Objetivo
Validar tecnicamente todas as entregas antes da conclusão de cada fase.

## Checklist de Verificação
1. **Verificação Estática**: Executar `tsc --noEmit` (`npm run lint`) garantindo zero erros de tipagem.
2. **Build de Produção**: Executar `vite build` (`npm run build`) confirmando geração limpa do bundle e do service worker PWA.
3. **Verificação Funcional**: Confirmar que fluxos de autenticação, cálculo de bilhetes, sorteio, modais e persistência local/nuvem permanecem íntegros.
