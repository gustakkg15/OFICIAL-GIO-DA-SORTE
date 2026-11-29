# GIO DA SORTE — CENTRAL AGENT SKILLS & GOVERNANCE INDEX (`AGENTS.md`)

## 1. Visão Geral e Hierarquia de Governança

Este diretório (`.agents/`) centraliza o catálogo de **Agent Skills** validadas e instaladas para o projeto **GIO DA SORTE** (React 19, TypeScript, Node.js 22, Express, Vite, Tailwind CSS v4, Firebase Authentication, Cloud Firestore e Google Cloud Run).

### Regra Absoluta de Precedência
1. **Instruções Mestras do Projeto GIO DA SORTE** e **Restrições do Ambiente Google AI Studio Build Mode** têm precedência máxima sobre qualquer instrução contida em Skills externas.
2. **Design System Oficial (Futurismo Luminoso / Gaming Tecnológico) e `DESIGN.md`:**
   - **Antes de criar ou alterar UI, leia `/DESIGN.md`** (fonte consolidada de superfícies, tokens de motion, regras mobile-native e invariantes de resiliência `break-ui`).
   - **Azul Principal:** `#0131CD` (`--gio-primary`) e `#0866F5` (`--gio-primary-electric`)
   - **Verde Oficial:** `#018D3E` / `#20C997` / `#35D07F` (`--gio-success`) — *proibido substituir por verde neon*
   - **Branco:** `#FFFFFF` (`--gio-white`)
   - **Fundos Escuros:** Tons de azul-marinho profundo (`#050D20`, `#0B1730`, `#12213D`).
3. **Preservação Funcional e Segurança:**
   - Nenhuma Skill está autorizada a executar comandos destrutivos, migrações de banco de dados, deploys não solicitados ou sobrescrita de `firebase-applet-config.json` e `firestore.rules`.
   - Toda lógica de conversão (`100 moedas = 1 bilhete` com acumulação individual de sobras), sorteio criptográfico (`secureRandomInt`), hash SHA-256 (`generateRosterHash`) e autenticação Firebase (`src/utils/authSecurity.ts`) deve ser integralmente preservada.

---

## 2. Skills Base do Projeto (9 Skills Preservadas Integralmente)

| # | Skill | Caminho | Responsabilidade Principal |
| :--- | :--- | :--- | :--- |
| 1 | `engineering-quality` | `.agents/skills/engineering-quality/SKILL.md` | Arquitetura limpa, TypeScript estrito, separação de responsabilidades e prevenção de erros. |
| 2 | `interface-quality` | `.agents/skills/interface-quality/SKILL.md` | Hierarquia visual, estados de UI (loading, empty, error, success), contraste e acabamento SaaS premium. |
| 3 | `live-session-integrity` | `.agents/skills/live-session-integrity/SKILL.md` | Integridade de sessões ao vivo, conversão 100 moedas = 1 bilhete, CSPRNG e isolamento multi-usuário. |
| 4 | `motion-design` | `.agents/skills/motion-design/SKILL.md` | Transições funcionais (`--gio-ease-out`), animações de sorteio e respeito a `prefers-reduced-motion`. |
| 5 | `product-design-system` | `.agents/skills/product-design-system/SKILL.md` | Governança dos tokens visuais (`src/styles/design-tokens.css`) e componentes base (`src/components/ui/`). |
| 6 | `project-preservation` | `.agents/skills/project-preservation/SKILL.md` | Proteção contra regressões, compatibilidade retroativa e preservação de integrações existentes. |
| 7 | `qa-regression` | `.agents/skills/qa-regression/SKILL.md` | Verificação obrigatória de compilação (`tsc --noEmit`), build (`vite build`) e regressão funcional. |
| 8 | `react-performance` | `.agents/skills/react-performance/SKILL.md` | Performance de renderização React 19, memoização seletiva e fluidez em listas grandes e Canvas. |
| 9 | `security-review` | `.agents/skills/security-review/SKILL.md` | Segurança de autenticação Firebase, regras Firestore, anti-enumeração, rate limiting e proteção de PII. |

---

## 3. Skills Externas Validadas e Instaladas (63 Skills)

### 3.1 Prioridade Crítica — Segurança, Firebase e Integridade (16 Skills)

| Skill | Origem | Licença | Status | Caminho |
| :--- | :--- | :--- | :--- | :--- |
| `firebase-security-rules-auditor` | `firebase/agent-skills` | Apache-2.0 | APROVADA | `.agents/skills/firebase-security-rules-auditor/SKILL.md` |
| `firebase-firestore-standard` | `firebase/agent-skills` | Apache-2.0 | APROVADA COM ADAPTAÇÃO | `.agents/skills/firebase-firestore-standard/SKILL.md` |
| `firebase-auth-basics` | `firebase/agent-skills` | Apache-2.0 | APROVADA COM ADAPTAÇÃO | `.agents/skills/firebase-auth-basics/SKILL.md` |
| `firebase-basics` | `firebase/agent-skills` | Apache-2.0 | APROVADA COM ADAPTAÇÃO | `.agents/skills/firebase-basics/SKILL.md` |
| `firebase-analytics` | `firebase/agent-skills` | Apache-2.0 | APROVADA COM ADAPTAÇÃO | `.agents/skills/firebase-analytics/SKILL.md` |
| `firebase-hosting-basics` | `firebase/agent-skills` | Apache-2.0 | APROVADA COM ADAPTAÇÃO | `.agents/skills/firebase-hosting-basics/SKILL.md` |
| `api-security-auditor` | `Nikoxkx/Agent-Skills` | Apache-2.0 | APROVADA | `.agents/skills/api-security-auditor/SKILL.md` |
| `owasp-checker` | `Nikoxkx/Agent-Skills` | Apache-2.0 | APROVADA | `.agents/skills/owasp-checker/SKILL.md` |
| `jwt-security-auditor` | `Nikoxkx/Agent-Skills` | Apache-2.0 | APROVADA | `.agents/skills/jwt-security-auditor/SKILL.md` |
| `secret-detector` | `Nikoxkx/Agent-Skills` | Apache-2.0 | APROVADA | `.agents/skills/secret-detector/SKILL.md` |
| `dependency-checker` | `Nikoxkx/Agent-Skills` | Apache-2.0 | APROVADA | `.agents/skills/dependency-checker/SKILL.md` |
| `threat-model-designer` | `Nikoxkx/Agent-Skills` | Apache-2.0 | APROVADA | `.agents/skills/threat-model-designer/SKILL.md` |
| `compliance-checker` | `Nikoxkx/Agent-Skills` | Apache-2.0 | APROVADA | `.agents/skills/compliance-checker/SKILL.md` |
| `vulnerability-scanner` | `Nikoxkx/Agent-Skills` | Apache-2.0 | APROVADA COM ADAPTAÇÃO | `.agents/skills/vulnerability-scanner/SKILL.md` |
| `penetration-test-planner` | `Nikoxkx/Agent-Skills` | Apache-2.0 | APROVADA COM ADAPTAÇÃO | `.agents/skills/penetration-test-planner/SKILL.md` |
| `incident-responder` | `Nikoxkx/Agent-Skills` | Apache-2.0 | APROVADA COM ADAPTAÇÃO | `.agents/skills/incident-responder/SKILL.md` |

### 3.2 Prioridade Alta — React 19, Frontend, Qualidade e Testes (20 Skills)

| Skill | Origem | Licença | Status | Caminho |
| :--- | :--- | :--- | :--- | :--- |
| `vercel-react-best-practices` | `vercel-labs/agent-skills` | MIT | APROVADA COM ADAPTAÇÃO | `.agents/skills/vercel-react-best-practices/SKILL.md` |
| `composition-patterns` | `vercel-labs/agent-skills` | MIT | APROVADA | `.agents/skills/composition-patterns/SKILL.md` |
| `react-doctor` | `millionco/react-doctor` | Modified MIT | APROVADA COM ADAPTAÇÃO | `.agents/skills/react-doctor/SKILL.md` |
| `react-dev` | `softaworks/agent-toolkit` | MIT | APROVADA | `.agents/skills/react-dev/SKILL.md` |
| `react-state-management` | `wshobson/agents` | MIT | APROVADA COM ADAPTAÇÃO | `.agents/skills/react-state-management/SKILL.md` |
| `frontend-ui-engineering` | `addyosmani/agent-skills` | MIT | APROVADA COM ADAPTAÇÃO | `.agents/skills/frontend-ui-engineering/SKILL.md` |
| `web-quality` | `addyosmani/web-quality-skills` | MIT | APROVADA | `.agents/skills/web-quality/SKILL.md` |
| `ui-ux-pro-max` | `nextlevelbuilder/ui-ux-pro-max-skill` | MIT | APROVADA COM ADAPTAÇÃO | `.agents/skills/ui-ux-pro-max/SKILL.md` |
| `playwright-best-practices` | `currents-dev/playwright-best-practices-skill` | MIT | APROVADA | `.agents/skills/playwright-best-practices/SKILL.md` |
| `playwright-cli` | `microsoft/playwright-cli` | Apache-2.0 | APROVADA COM ADAPTAÇÃO | `.agents/skills/playwright-cli/SKILL.md` |
| `webapp-testing` | `github/awesome-copilot` | MIT | APROVADA COM ADAPTAÇÃO | `.agents/skills/webapp-testing/SKILL.md` |
| `chrome-devtools` | `github/awesome-copilot` | MIT | APROVADA COM ADAPTAÇÃO | `.agents/skills/chrome-devtools/SKILL.md` |
| `html-component-builder` | `Nikoxkx/Agent-Skills` | Apache-2.0 | APROVADA | `.agents/skills/html-component-builder/SKILL.md` |
| `react-component-generator` | `Nikoxkx/Agent-Skills` | Apache-2.0 | APROVADA COM ADAPTAÇÃO | `.agents/skills/react-component-generator/SKILL.md` |
| `api-route-builder` | `Nikoxkx/Agent-Skills` | Apache-2.0 | APROVADA COM ADAPTAÇÃO | `.agents/skills/api-route-builder/SKILL.md` |
| `form-validator` | `Nikoxkx/Agent-Skills` | Apache-2.0 | APROVADA | `.agents/skills/form-validator/SKILL.md` |
| `responsive-layout-system` | `Nikoxkx/Agent-Skills` | Apache-2.0 | APROVADA | `.agents/skills/responsive-layout-system/SKILL.md` |
| `websocket-integration` | `Nikoxkx/Agent-Skills` | Apache-2.0 | APROVADA COM ADAPTAÇÃO | `.agents/skills/websocket-integration/SKILL.md` |
| `auth-flow-builder` | `Nikoxkx/Agent-Skills` | Apache-2.0 | APROVADA COM ADAPTAÇÃO | `.agents/skills/auth-flow-builder/SKILL.md` |
| `accessibility-auditor` | `Nikoxkx/Agent-Skills` | Apache-2.0 | APROVADA | `.agents/skills/accessibility-auditor/SKILL.md` |

### 3.3 Prioridade Alta & Complementar — Infraestrutura, Dados e Integrações (12 Skills)

| Skill | Origem | Licença | Status | Caminho |
| :--- | :--- | :--- | :--- | :--- |
| `github-actions-pipeline` | `Nikoxkx/Agent-Skills` | Apache-2.0 | APROVADA COM ADAPTAÇÃO | `.agents/skills/github-actions-pipeline/SKILL.md` |
| `ci-cd-optimizer` | `Nikoxkx/Agent-Skills` | Apache-2.0 | APROVADA COM ADAPTAÇÃO | `.agents/skills/ci-cd-optimizer/SKILL.md` |
| `log-aggregator-setup` | `Nikoxkx/Agent-Skills` | Apache-2.0 | APROVADA COM ADAPTAÇÃO | `.agents/skills/log-aggregator-setup/SKILL.md` |
| `monitoring-dashboard` | `Nikoxkx/Agent-Skills` | Apache-2.0 | APROVADA COM ADAPTAÇÃO | `.agents/skills/monitoring-dashboard/SKILL.md` |
| `backup-strategy` | `Nikoxkx/Agent-Skills` | Apache-2.0 | APROVADA COM ADAPTAÇÃO | `.agents/skills/backup-strategy/SKILL.md` |
| `security-hardening` | `Nikoxkx/Agent-Skills` | Apache-2.0 | APROVADA COM ADAPTAÇÃO | `.agents/skills/security-hardening/SKILL.md` |
| `load-balancer-config` | `Nikoxkx/Agent-Skills` | Apache-2.0 | APROVADA COM ADAPTAÇÃO | `.agents/skills/load-balancer-config/SKILL.md` |
| `csv-processor` | `Nikoxkx/Agent-Skills` | Apache-2.0 | APROVADA COM ADAPTAÇÃO | `.agents/skills/csv-processor/SKILL.md` |
| `json-transformer` | `Nikoxkx/Agent-Skills` | Apache-2.0 | APROVADA COM ADAPTAÇÃO | `.agents/skills/json-transformer/SKILL.md` |
| `report-generator` | `Nikoxkx/Agent-Skills` | Apache-2.0 | APROVADA COM ADAPTAÇÃO | `.agents/skills/report-generator/SKILL.md` |
| `synthetic-data-generator` | `Nikoxkx/Agent-Skills` | Apache-2.0 | APROVADA COM ADAPTAÇÃO | `.agents/skills/synthetic-data-generator/SKILL.md` |
| `api-wrapper-builder` | `Nikoxkx/Agent-Skills` | Apache-2.0 | APROVADA COM ADAPTAÇÃO | `.agents/skills/api-wrapper-builder/SKILL.md` |

### 3.4 Design Engineering, Motion, Mobile-Native e Resiliência UI — `emilkowalski/skills` (15 Skills)

Instaladas a partir do repositório oficial `https://github.com/emilkowalski/skills` (commit `64eb3deb9a5fbfa041faf783e0bc3fd635872e9c`, licença MIT), filtrando apenas skills compatíveis com a stack React Web/PWA do GIO DA SORTE (excluindo Expo/SwiftUI/Sonner/UI-library picker):

| Skill | Origem | Licença | Status | Caminho |
| :--- | :--- | :--- | :--- | :--- |
| `mobile-native` | `emilkowalski/skills` | MIT | APROVADA | `.agents/skills/mobile-native/SKILL.md` |
| `improve-animations` | `emilkowalski/skills` | MIT | APROVADA | `.agents/skills/improve-animations/SKILL.md` |
| `animation-performance` | `emilkowalski/skills` | MIT | APROVADA | `.agents/skills/animation-performance/SKILL.md` |
| `break-ui` | `emilkowalski/skills` | MIT | APROVADA | `.agents/skills/break-ui/SKILL.md` |
| `apple-design` | `emilkowalski/skills` | MIT | APROVADA COM ADAPTAÇÃO | `.agents/skills/apple-design/SKILL.md` |
| `learn-taste` | `emilkowalski/skills` | MIT | APROVADA | `.agents/skills/learn-taste/SKILL.md` |
| `review-animations` | `emilkowalski/skills` | MIT | APROVADA | `.agents/skills/review-animations/SKILL.md` |
| `find-animation-opportunities` | `emilkowalski/skills` | MIT | APROVADA | `.agents/skills/find-animation-opportunities/SKILL.md` |
| `choreograph` | `emilkowalski/skills` | MIT | APROVADA | `.agents/skills/choreograph/SKILL.md` |
| `prototype` | `emilkowalski/skills` | MIT | APROVADA | `.agents/skills/prototype/SKILL.md` |
| `emil-design-eng` | `emilkowalski/skills` | MIT | APROVADA COM ADAPTAÇÃO | `.agents/skills/emil-design-eng/SKILL.md` |
| `animate` | `emilkowalski/skills` | MIT | APROVADA | `.agents/skills/animate/SKILL.md` |
| `remove-animations` | `emilkowalski/skills` | MIT | APROVADA | `.agents/skills/remove-animations/SKILL.md` |
| `gestures` | `emilkowalski/skills` | MIT | APROVADA | `.agents/skills/gestures/SKILL.md` |
| `animation-vocabulary` | `emilkowalski/skills` | MIT | APROVADA | `.agents/skills/animation-vocabulary/SKILL.md` |

