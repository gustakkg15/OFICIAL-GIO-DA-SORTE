---
name: security-review
description: Auditoria contínua de segurança de aplicação, autenticação Firebase, regras Firestore, proteção anti-enumeração, rate limiting e proteção de dados no GIO DA SORTE.
license: Proprietary (GIO DA SORTE Internal Baseline Skill)
metadata:
  project: GIO DA SORTE
  type: baseline-preserved
---

# Security Review — GIO DA SORTE

## Objetivo
Garantir segurança de nível de produção em autenticação, banco de dados, pagamentos e sorteios.

## Diretrizes Obrigatórias
1. **Autenticação e Sessão**: Utilizar Firebase Authentication com mensagens anti-enumeração, rate-limiting contra força bruta (`src/utils/authSecurity.ts`), suporte a frases-senha longas e reautenticação (step-up) para troca de senha.
2. **Isolamento de Dados**: Garantir que cada streamer acesse e modifique exclusivamente seus próprios documentos em `users/{userId}/raffles/{raffleId}`.
3. **Proteção de Segredos e PII**: Nunca expor chaves privadas no frontend, nunca registrar senhas ou tokens em logs e sanitizar entradas importadas de arquivos ou formulários.
