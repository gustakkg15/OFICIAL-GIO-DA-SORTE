# GIO DA SORTE

Plataforma web responsiva para sorteios proporcionais por moedas, bilhetes da sorte, roleta, modo telão, overlay OBS e auditoria criptográfica SHA-256.

## Stack principal

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS 4, Motion
- **Backend:** Express + TypeScript (`server.ts`)
- **Persistência & Auth:** Firebase Web SDK / Firestore (`firestore.rules`)
- **Testes:** Vitest (`vitest run`)

## Pré-requisitos

- Node.js `>= 20` (recomendado `22 LTS`)
- Bun (lockfile oficial em `bun.lock`) ou npm

## Como executar localmente

1. Instale as dependências:
   ```bash
   bun install --frozen-lockfile
   ```
2. Copie o modelo de variáveis de ambiente:
   ```bash
   cp .env.example .env
   ```
3. Inicie o ambiente de desenvolvimento (porta `3000`):
   ```bash
   npm run dev
   ```

## Scripts disponíveis

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia o servidor Express + Vite em modo desenvolvimento (`http://localhost:3000`) |
| `npm run lint` | Executa checagem estática de tipos TypeScript (`tsc --noEmit`) |
| `npm test` | Executa toda a suíte de testes automatizados (Vitest) |
| `npm run build` | Gera o bundle otimizado de produção em `dist/` |
| `npm run check` | Executa `lint`, `test` e `build` em sequência |
| `npm start` | Inicia o servidor em produção (`node server.ts`) |

## Integração contínua (GitHub Actions)

O workflow `.github/workflows/ci.yml` executa automaticamente em `push` e `pull_request` nas branches `main` e `develop`:
- Instalação determinística via `bun.lock`
- Verificação de higiene contra arquivos sensíveis no índice Git
- Auditoria de dependências (`bun audit --audit-level=high`)
- Verificação de tipos (`npm run lint`)
- Testes automatizados (`npm test`)
- Build de produção (`npm run build`)

## Publicação no GitHub Pages

O workflow `.github/workflows/deploy-pages.yml` compila o bundle em `dist/` com o caminho base automático do repositório (`VITE_BASE_PATH`), adiciona `404.html` e `.nojekyll` e publica automaticamente na branch `main`.

Para ativar no repositório GitHub:
1. Acesse **Settings → Pages** no repositório.
2. Em **Build and deployment → Source**, selecione **GitHub Actions** (não use *Deploy from a branch*, pois o navegador não executa arquivos `.tsx` sem build).
3. Faça push na branch `main` ou execute o workflow **Deploy — GitHub Pages** manualmente na aba **Actions**.

## Segurança

Consulte [SECURITY.md](./SECURITY.md) para diretrizes de divulgação responsável e proteção de credenciais.
