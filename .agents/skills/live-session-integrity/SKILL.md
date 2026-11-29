---
name: live-session-integrity
description: Integridade de sessões de sorteio ao vivo, prevenção de duplicidade de eventos, cálculo exato de bilhetes (100 moedas = 1 bilhete), acumulação de sobras e isolamento por usuário.
license: Proprietary (GIO DA SORTE Internal Baseline Skill)
metadata:
  project: GIO DA SORTE
  type: baseline-preserved
---

# Live Session Integrity — GIO DA SORTE

## Objetivo
Proteger a integridade matemática, operacional e de sincronização dos sorteios ao vivo (TikTok LIVE, sorteios por moedas, roleta proporcional e globo digital).

## Diretrizes Obrigatórias
1. **Regra Oficial de Conversão**: Preservar a conversão exata (`settings.rate`, padrão 100 moedas = 1 bilhete) e acumulação individual de moedas restantes por participante.
2. **Aleatoriedade Criptográfica**: Utilizar CSPRNG (`crypto.getRandomValues` via `secureRandomInt`) para seleção de ganhadores e hash SHA-256 (`generateRosterHash`) para auditoria.
3. **Prevenção de Condições de Corrida**: Bloquear múltiplos disparos concorrentes durante a animação de sorteio (`drawingRef`, `isDrawing`) e aplicar debounce seguro na sincronização com o Firestore.
