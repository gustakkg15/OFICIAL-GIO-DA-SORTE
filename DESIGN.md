# GIO DA SORTE — DESIGN ENGINEERING SYSTEM (`DESIGN.md`)

> **Regra de leitura obrigatória:** Antes de criar, refatorar ou revisar qualquer componente de interface, animação, modal, navegação ou layout no **GIO DA SORTE**, consulte este documento junto aos tokens em `src/styles/design-tokens.css` e `src/index.css`.

---

## 1. Identidade Visual e Direção Estética

O **GIO DA SORTE** segue a linguagem **Futurismo Luminoso / Gaming Tecnológico** — um SaaS profissional de sorteios ao vivo com energia de palco e legibilidade rigorosa em telas mobile, tablet, desktop e telão/OBS.

**Não descaracterizar o produto:**
- Não transformar a interface em um clone plano, cinza ou minimalista excessivo.
- Preservar o contraste profundo de azul-marinho estelar, o azul elétrico/cobalto da marca, os acentos de esmeralda oficial e os detalhes dourados de celebração.

---

## 2. Paleta Oficial e Semântica de Cores

Definida como fonte única da verdade em `src/styles/design-tokens.css`:

| Papel | Hex / Token | Uso Permitido |
| :--- | :--- | :--- |
| Canvas Profundo | `#050D20` (`--gio-bg`) | Fundo principal, `<meta name="theme-color">`, superfícies imersivas. |
| Superfície Base | `#0B1730` (`--gio-surface`) | Cards principais, drawers, painéis de controle. |
| Superfície Elevada | `#12213D` (`--gio-surface-elevated`) | Modais, tooltips, badges neutros, botões secundários. |
| Azul Marca (Cobalto) | `#0131CD` (`--gio-primary`) | Ação primária, bilhetes oficiais, selos institucionais. |
| Azul Elétrico | `#0866F5` (`--gio-primary-electric`) | Gradientes luminosos, foco, hover em dispositivos com ponteiro fino. |
| Ciano Luminoso | `#00D2FF` (`--gio-cyan`) | Spotlight do palco, foco acessível, realces de transmissão ao vivo. |
| Violeta Arena | `#8B5CF6` (`--gio-violet`) | Cards de celebração/último ganhador e gradientes do CTA "+ Novo Sorteio". |
| Verde Oficial | `#018D3E` / `#20C997` / `#35D07F` | Ação de sorteio ("Sortear Agora"), confirmação de ganhador, status sincronizado. *Nunca substituir por verde neon artificial.* |
| Ouro Celebração | `#F5B942` / `#FCD34D` | Louros do palco, troféus, coroas e destaque do momento do sorteio. |
| Texto Primário / Secundário / Mudo | `#F8FAFC` / `#A8B6CE` / `#7C90B0` | Contraste WCAG AA em fundo escuro. |

---

## 3. Superfícies, Camadas e Glassmorphism Controlado

- **Painéis de vidro:** `.gio-glass-panel`, `.gio-glass-panel-blue`, `.gio-glass-panel-violet` e `.gio-stage-showcase`.
- **Restrição de performance:** Usar `backdrop-filter: blur(...)` apenas em superfícies fixas ou containers principais (topbar, drawer, modais, stage cards) — nunca animar `backdrop-filter`, `box-shadow` ou `filter` durante transições interativas.
- **Border radius concêntrico:** Containers externos `20px–28px`, elementos internos `12px–16px` (`--gio-radius-lg` / `.gio-concentric-inner`), botões principais e segmented controls em cápsula (`rounded-full`).

---

## 4. Tipografia e Alinhamento Numérico

- **Display / Títulos:** `Outfit` (`font-display`) com tracking apertado (`-0.02em`) e `text-balance` em títulos de destaque.
- **Corpo / UI:** `Plus Jakarta Sans` (`font-sans`).
- **Números, Códigos e Bilhetes:** `JetBrains Mono` (`font-mono`) com **`tabular-nums` obrigatório** em contadores, porcentagens, códigos `#...`, bilhetes e estatísticas para evitar tremulação horizontal durante sorteios e atualizações ao vivo.
- **Dimensionamento dinâmico de bilhetes:** Sempre utilizar `getDynamicTicketFontClass(...)` de `src/utils/ticketSizing.ts` para acomodar de 1 a 10+ dígitos sem overflow.

---

## 5. Motion, Curvas e Performance de Animação

Inspirado nas regras de engenharia de movimento (`emil-design-eng`, `improve-animations`, `animation-performance`, `choreograph`):

### 5.1 Tokens Oficiais de Curva e Duração (`src/styles/design-tokens.css`)
- **Entrada / resposta principal (`--gio-ease-out`):** `cubic-bezier(0.23, 1, 0.32, 1)` — saída rápida e desaceleração firme (nunca usar `ease-out` genérico em revelações importantes).
- **Movimento interno / estado contínuo (`--gio-ease-in-out`):** `cubic-bezier(0.77, 0, 0.175, 1)`.
- **Drawers e painéis deslizantes (`--gio-ease-drawer`):** `cubic-bezier(0.32, 0.72, 0, 1)`.
- **Orçamentos de duração:**
  - Press / feedback tátil (`--gio-duration-press`): `120ms`
  - Hover / popover / micro-interação (`--gio-duration-fast`): `140ms–160ms`
  - Modal / transição padrão (`--gio-duration-normal`): `180ms–220ms`
  - Drawer mobile (`--gio-duration-drawer`): `280ms` entrada / `200ms` saída (saída sempre mais rápida que entrada).

### 5.2 Regras Rígidas de Motion
1. **Zero `transition-all`:** Proibido usar `transition-all` ou `transition: all` em `src/`. Sempre declarar propriedades explícitas (`transform`, `opacity`, `background-color`, `border-color`, `color`, ou `width` quando estritamente necessário em barras de progresso).
2. **GPU-only nas animações contínuas e interativas:** Animar preferencialmente `transform` (`translate3d`, `scale`) e `opacity`. `.gio-transition` não pode animar `box-shadow` ou `filter`.
3. **Piso de escala em entradas:** Nenhum modal, popover ou cartão de vitória deve surgir de `scale: 0` ou `scale: 0.5`; iniciar em **`scale >= 0.90`** (ex.: `0.94–0.96` para modais/popovers, `0.90` para a cápsula do vencedor) combinado com `opacity` e pequeno deslocamento (`6px–12px`).
4. **Origem consistente:** Popovers e tooltips escalam a partir do ponto de origem (`origin-top-right`, `origin-bottom`, `origin-left`).
5. **Acessibilidade (`prefers-reduced-motion`):** O root da aplicação em `src/main.tsx` envolve tudo com `<MotionConfig reducedMotion="user">`, e as regras CSS em `src/index.css` reduzem animações para transições mínimas de opacidade quando o usuário ativa movimento reduzido.

---

## 6. Padrões Mobile-Native e Responsividade

Baseado na skill `mobile-native`:

1. **Viewport e Safe Areas:**
   - `index.html` usa `viewport-fit=cover, interactive-widget=resizes-content`, `<meta name="color-scheme" content="dark" />` e `<meta name="theme-color" content="#050D20" />` sincronizado com o topo do app.
   - Containers de tela cheia usam `100dvh` (`.gio-min-h-dvh`), nunca `100vh` fixo.
   - Topbar mobile, `MobileDrawer`, `Modal`, `BottomNavigation`, `DrawCelebrationOverlay`, `PresentationModal` e `ObsOverlayModal` respeitam `env(safe-area-inset-top)` e `env(safe-area-inset-bottom)`.
2. **Toque e Alvos Táteis:**
   - `-webkit-tap-highlight-color: transparent` e `touch-action: manipulation` aplicados globalmente a controles interativos (`button`, `a`, `[role="button"]`, `[role="tab"]`).
   - `user-select: none` e `-webkit-touch-callout: none` em controles interativos (preservando seleção normal em textos e inputs).
   - Alvos táteis mínimos de `44x44px` em mobile para navegação, fechar modais e ações principais.
   - Feedback tátil imediato em press: `active:scale-[0.97]` para botões/pills e `active:scale-[0.95]` para botões icônicos circulares/compactos.
3. **Hover Protegido por Capacidade:**
   - Efeitos de `:hover` que deslocam (`translateY`) ou intensificam glow nos botões/tiles principais são encapsulados em `@media (hover: hover) and (pointer: fine)` para eliminar hover preso em iOS/Android.
4. **Prevenção de Auto-Zoom no iOS e Teclados Contextuais:**
   - Em `@media (pointer: coarse)`, `input`, `textarea` e `select` mantêm piso de `font-size: 16px` (`text-base sm:text-sm` nos inputs de design system).
   - Campos numéricos usam `inputMode="numeric"` ou `inputMode="decimal"`; campos de busca usam `enterKeyHint="search"`.
5. **Contenção de Scroll:**
   - `overscroll-behavior: none` em `html, body`.
   - `overscroll-contain` obrigatório em corpos de modais, drawers, listas roláveis (`Sidebar`, `MobileDrawer`, `ParticipantManager`, `BattleRoyaleModal`) e overlays de palco.

---

## 7. Resiliência a Casos Extremos (`break-ui`)

Todo componente que exibe dados dinâmicos (nomes de participantes, prêmios, avatares, fotos de prêmios, contadores) deve respeitar:

1. **Strings longas sem espaços (`@handle_muito_longo_sem_espacos_123456`):**
   - Títulos de destaque/vencedores usam `[overflow-wrap:anywhere]` (com `line-clamp-2` quando o card tiver altura limitada).
   - Itens de lista/tabela truncados (`truncate`) sempre incluem `min-w-0` no container pai e atributo `title={textoCompleto}` para leitura completa em hover/assistivo.
2. **Imagens quebradas ou URLs externas expiradas:**
   - Toda imagem remota (`photoURL`, `prizeImage`, ilustrações) implementa `onError` com fallback visual limpo (iniciais, `<UserIcon>`, `<Gift>` ou `<Trophy>`) e reseta o estado de erro via `useEffect` quando a URL muda.
3. **Formatação numérica e pluralização:**
   - Números visíveis ao usuário devem usar formatação localizada (`toLocaleString('pt-BR')` ou `formatNumber` do `LanguageContext`) + `tabular-nums`.
   - Sempre tratar singular e plural explicitamente (`1 bilhete` vs `N bilhetes`, `1 Participante` vs `N Participantes`).

---

## 8. Governança e Fronteiras de Preservação

Ao evoluir o design do GIO DA SORTE, **nunca** alterar durante tarefas puramente visuais:
- `src/firebase.ts`, `server/firebaseAdmin.ts`, `firestore.rules`, `firebase-applet-config.json`, `src/utils/environmentGuard.ts`.
- Motor criptográfico de sorteio (`secureRandomInt`, `computeRaffle`, `generateRosterHash`) e regra proporcional `100 moedas = 1 bilhete`.
- Fluxos de autenticação Firebase, integrações TikTok/pagamentos ou configurações de deploy.
