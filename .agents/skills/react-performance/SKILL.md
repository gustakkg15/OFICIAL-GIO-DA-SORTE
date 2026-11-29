---
name: react-performance
description: Otimização de renderização no React 19, memoização seletiva, prevenção de vazamentos de memória e eficiência em listas grandes de participantes e bilhetes.
license: Proprietary (GIO DA SORTE Internal Baseline Skill)
metadata:
  project: GIO DA SORTE
  type: baseline-preserved
---

# React Performance — GIO DA SORTE

## Objetivo
Garantir fluidez de 60fps durante transmissões ao vivo, mesmo com centenas de participantes e milhares de bilhetes.

## Diretrizes Obrigatórias
1. **Cálculos Derivados Memoizados**: Manter `computeRaffle` encapsulado em `useMemo` e handlers críticos em `useCallback`.
2. **Controle de Renderização em Listas**: Limitar a renderização excessiva de chips de bilhetes na listagem geral e limpar timers (`setTimeout`, `setInterval`, `requestAnimationFrame`) no unmount.
3. **Animações Otimizadas**: Executar a roleta proporcional em HTML5 Canvas e animações de sorteio sem bloquear a thread principal.
