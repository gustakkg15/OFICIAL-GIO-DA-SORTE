---
name: project-preservation
description: Regras de preservação funcional, proteção contra regressões, compatibilidade retroativa e proibição de remoção de recursos existentes no GIO DA SORTE.
license: Proprietary (GIO DA SORTE Internal Baseline Skill)
metadata:
  project: GIO DA SORTE
  type: baseline-preserved
---

# Project Preservation — GIO DA SORTE

## Objetivo
Impedir a perda de funcionalidades, regressões em fluxos críticos ou alterações não autorizadas na arquitetura do GIO DA SORTE.

## Diretrizes Obrigatórias
1. **Preservação Funcional**: Nunca remover ou quebrar funcionalidades existentes (cadastro manual, importação XLSX/CSV/TXT/JSON, gerador de teste, roleta, bilhete azul, Battle Royale, Monte Carlo, Modo Telão, OBS Overlay, QR Code, consulta pública e sincronização Firebase).
2. **Edições Cirúrgicas**: Modificar apenas os arquivos estritamente necessários para a tarefa autorizada.
3. **Integridade de Configuração**: Não sobrescrever `firebase-applet-config.json`, `firestore.rules` ou variáveis de ambiente sem autorização explícita.
