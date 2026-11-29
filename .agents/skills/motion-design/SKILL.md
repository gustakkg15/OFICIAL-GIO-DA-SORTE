---
name: motion-design
description: Diretrizes de animações funcionais, transições de interface, física da roleta/tambor e respeito a prefers-reduced-motion no GIO DA SORTE.
license: Proprietary (GIO DA SORTE Internal Baseline Skill)
metadata:
  project: GIO DA SORTE
  type: baseline-preserved
---

# Motion Design — GIO DA SORTE

## Objetivo
Padronizar animações sutis, funcionais e responsivas que reforcem a estética de competição e transmissão ao vivo sem prejudicar a performance.

## Diretrizes Obrigatórias
1. **Tokens de Transição**: Utilizar `--gio-ease-out`, `--gio-duration-fast` (120ms), `--gio-duration-normal` (180ms) e `--gio-duration-modal` (200ms).
2. **Propósito Funcional**: Reservar animações intensas para o momento do sorteio (tambor numérico, roleta proporcional, Battle Royale e confetes de vitória).
3. **Acessibilidade**: Respeitar obrigatoriamente `@media (prefers-reduced-motion: reduce)`.
