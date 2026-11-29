# Política de Segurança — GIO DA SORTE

## Reportando vulnerabilidades

Se você identificar uma vulnerabilidade de segurança, falha de autorização ou exposição indevida de dados, **não abra uma Issue pública**.

Entre em contato diretamente por canal privado com a equipe mantenedora informando:
- Descrição clara do problema e impacto potencial;
- Passos mínimos para reprodução em ambiente de teste;
- Sugestão de mitigação (opcional).

## Boas práticas obrigatórias no repositório

- Nunca faça commit de arquivos `.env`, chaves privadas (`*.pem`, `*.key`) ou credenciais de contas de serviço (`serviceAccountKey.json`).
- Segredos de backend (`COMMENT_RAFFLE_SEAL_KEY`, `SOCIAL_TOKEN_ENCRYPTION_KEY`, etc.) devem permanecer exclusivamente em variáveis de ambiente do servidor e nunca receber prefixo `VITE_`.
- Alterações em `firestore.rules` devem ser acompanhadas de testes em `src/utils/firestoreRules.test.ts` e `src/utils/firestoreEmulator.test.ts`.
