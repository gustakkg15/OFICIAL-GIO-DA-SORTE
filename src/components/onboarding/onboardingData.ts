import type { AppTabId, StageActionId } from '../navigation/navConfig';
import type { ContextualTipId } from '../../utils/onboardingStorage';

export type OnboardingToolIconId =
  | 'draw'
  | 'comments'
  | 'participants'
  | 'tickets'
  | 'stats'
  | 'history'
  | 'presentation'
  | 'obs';

export interface WelcomeFeatureItem {
  id: OnboardingToolIconId;
  title: string;
  subtitle: string;
}

export interface OnboardingToolCard {
  id: OnboardingToolIconId;
  title: string;
  shortDescription: string;
  mechanismLabel: string;
  outcomeLabel: string;
  previewBadge: string;
  previewMetric: string;
  previewDetail: string;
  targetTab?: AppTabId;
  targetStageAction?: StageActionId;
}

export interface GuidedTourStep {
  id: string;
  title: string;
  description: string;
  tip: string;
  /** Ordered list of real data-onboarding attributes; first visible element in the current viewport wins. */
  anchorIds: string[];
  /** Tab to activate so the real interface element is visible during this tour step. */
  targetTab?: AppTabId;
  /** Honest contextual explanation shown if the anchor is not currently mounted in this viewport/layout. */
  fallbackHint: string;
}

export interface ContextualTipContent {
  id: ContextualTipId;
  badge: string;
  title: string;
  description: string;
  actionHint: string;
}

export const WELCOME_FEATURES: WelcomeFeatureItem[] = [
  {
    id: 'draw',
    title: 'Mesa de Sorteio',
    subtitle: 'Sorteio proporcional com transparência criptográfica',
  },
  {
    id: 'comments',
    title: 'Sorteio por Comentários',
    subtitle: 'Importe comentários e aplique filtros avançados',
  },
  {
    id: 'participants',
    title: 'Gerenciamento de Participantes',
    subtitle: 'Cadastro ágil, edição de moedas e importação em lote',
  },
  {
    id: 'tickets',
    title: 'Bilhetes e Chances',
    subtitle: 'Distribuição automática e consulta pública por código',
  },
  {
    id: 'history',
    title: 'Resultados e Histórico',
    subtitle: 'Registro de ganhadores, cartões VIP e certificados',
  },
  {
    id: 'obs',
    title: 'Modo Telão e OBS Overlay',
    subtitle: 'Apresentação em tela cheia e overlay para lives',
  },
];

export const TOOL_CARDS: OnboardingToolCard[] = [
  {
    id: 'draw',
    title: 'Mesa de Sorteio',
    shortDescription:
      'Painel central para configurar prêmios, alternar entre Roleta, Globo ou Batalha e realizar sorteios em tempo real.',
    mechanismLabel: 'Web Crypto API',
    outcomeLabel: 'Sorteio imparcial e auditável',
    previewBadge: 'MESA ATIVA',
    previewMetric: '001 – 500',
    previewDetail: 'Bilhetes proporcionais com animação fluida',
    targetTab: 'draw',
  },
  {
    id: 'comments',
    title: 'Sorteio por Comentários',
    shortDescription:
      'Módulo dedicado para campanhas sociais com deduplicação, filtros por palavra-chave e menções.',
    mechanismLabel: 'Filtros inteligentes',
    outcomeLabel: 'Seleção limpa sem duplicidades',
    previewBadge: 'COMENTÁRIOS PRO',
    previewMetric: '100% Filtrado',
    previewDetail: 'Suporta importação e conferência de regras',
    targetTab: 'comment-pro',
  },
  {
    id: 'participants',
    title: 'Participantes',
    shortDescription:
      'Adicione participantes individualmente ou em massa, ajuste quantidades de moedas e acompanhe a lista ao vivo.',
    mechanismLabel: 'Cálculo instantâneo',
    outcomeLabel: 'Bilhetes atualizados na hora',
    previewBadge: 'LISTA AO VIVO',
    previewMetric: '+1 em 1 clique',
    previewDetail: 'Busca rápida, edição e importação em lote',
    targetTab: 'draw',
  },
  {
    id: 'tickets',
    title: 'Bilhetes',
    shortDescription:
      'Cada participante recebe bilhetes numerados automaticamente. Qualquer pessoa pode consultar seu número pelo código público.',
    mechanismLabel: 'Consulta por código',
    outcomeLabel: 'Mais confiança para o público',
    previewBadge: 'BUSCA PÚBLICA',
    previewMetric: '#GIO-2026',
    previewDetail: 'Rastreabilidade por nome ou número',
    targetTab: 'search',
  },
  {
    id: 'stats',
    title: 'Chances e Estatísticas',
    shortDescription:
      'Visualize probabilidades exatas por participante, participação percentual e auditoria estatística Monte Carlo.',
    mechanismLabel: 'Probabilidade real',
    outcomeLabel: 'Transparência matemática total',
    previewBadge: 'ESTATÍSTICAS',
    previewMetric: '100,0% Exato',
    previewDetail: 'Distribuição proporcional verificável',
    targetTab: 'stats',
  },
  {
    id: 'history',
    title: 'Resultados e Histórico',
    shortDescription:
      'Todos os ganhadores ficam registrados com data, horário, número premiado, Cartão de Vitória e Certificado PDF.',
    mechanismLabel: 'Registro permanente',
    outcomeLabel: 'Comprovantes prontos para compartilhar',
    previewBadge: 'HISTÓRICO',
    previewMetric: 'Card + PDF',
    previewDetail: 'Exportação pronta para redes sociais',
    targetTab: 'history',
  },
  {
    id: 'presentation',
    title: 'Modo Telão',
    shortDescription:
      'Interface em tela cheia de alto contraste projetada para eventos presenciais, TVs e transmissões ao vivo.',
    mechanismLabel: 'Tela cheia limpa',
    outcomeLabel: 'Impacto visual no momento do prêmio',
    previewBadge: 'PALCO & EVENTOS',
    previewMetric: '16:9 Fullscreen',
    previewDetail: 'Atalho por barra de espaço e som opcional',
    targetStageAction: 'presentation',
  },
  {
    id: 'obs',
    title: 'OBS Overlay',
    shortDescription:
      'Overlay dedicado para OBS Studio com fundo transparente ou Chroma Key verde para integrar o sorteio direto na live.',
    mechanismLabel: 'Transparente / Chroma',
    outcomeLabel: 'Live profissional sem sobreposição manual',
    previewBadge: 'STREAMING OBS',
    previewMetric: '800 × 600',
    previewDetail: 'Barra ocultável para captura limpa no OBS',
    targetStageAction: 'obs',
  },
];

export const GUIDED_TOUR_STEPS: GuidedTourStep[] = [
  {
    id: 'main-menu',
    title: 'Menu Principal',
    description:
      'Navegue rapidamente entre a Mesa de Sorteio, Sorteio por Comentários, Bilhetes, Chances, Resultados e ferramentas de palco.',
    tip: 'No celular, use o botão de menu no topo ou a barra inferior para trocar de área com um toque.',
    anchorIds: ['nav-main-sidebar', 'nav-main-mobile-trigger', 'nav-bottom-bar'],
    targetTab: 'draw',
    fallbackHint: 'O menu principal fica fixo na lateral esquerda em telas maiores e acessível pelo topo ou barra inferior no celular.',
  },
  {
    id: 'draw-stage',
    title: 'Mesa de Sorteio',
    description:
      'Aqui você controla o sorteio ativo, confere o prêmio configurado, acompanha a contagem de bilhetes e aciona o sorteio quando tudo estiver pronto.',
    tip: 'Você também pode criar várias mesas independentes e alternar entre o modo único e múltiplas mesas.',
    anchorIds: ['stage-draw-arena', 'nav-draw'],
    targetTab: 'draw',
    fallbackHint: 'A Mesa de Sorteio é a tela inicial do aplicativo, exibindo o palco de sorteio e os controles do prêmio.',
  },
  {
    id: 'participants-tickets',
    title: 'Participantes e Bilhetes',
    description:
      'Adicione participantes, defina as moedas de cada um e deixe o GIO DA SORTE distribuir automaticamente os bilhetes proporcionais.',
    tip: 'Use a aba Bilhetes ou o buscador no topo (⌘K / Ctrl+K) para localizar qualquer número instantaneamente.',
    anchorIds: ['section-participants', 'nav-participants'],
    targetTab: 'draw',
    fallbackHint: 'A seção de Participantes fica logo abaixo da Mesa de Sorteio, com adição rápida e edição de moedas.',
  },
  {
    id: 'comment-raffle',
    title: 'Sorteio por Comentários',
    description:
      'Realize sorteios a partir de comentários com controle de regras, filtragem por palavra-chave e remoção automática de duplicatas.',
    tip: 'Ideal para ações promocionais e engajamento em redes sociais.',
    anchorIds: ['nav-comment-pro', 'comment-pro-root'],
    targetTab: 'comment-pro',
    fallbackHint: 'Acesse o módulo Comentários pelo menu lateral ou drawer mobile para configurar sorteios por comentários.',
  },
  {
    id: 'chances-stats',
    title: 'Chances e Estatísticas',
    description:
      'Acompanhe a porcentagem exata de chance de cada participante e confira a transparência matemática antes de sortear.',
    tip: 'Os percentuais são atualizados em tempo real conforme novos bilhetes entram.',
    anchorIds: ['nav-stats', 'nav-bottom-stats', 'stats-root'],
    targetTab: 'stats',
    fallbackHint: 'A aba Chances exibe gráficos e probabilidades detalhadas de todos os participantes elegíveis.',
  },
  {
    id: 'results-history',
    title: 'Resultados e Histórico',
    description:
      'Consulte todos os ganhadores já sorteados, gere o Cartão de Vitória para redes sociais ou emita o Certificado oficial em PDF.',
    tip: 'Cada resultado preserva data, prêmio e número do bilhete vencedor.',
    anchorIds: ['nav-history', 'history-root'],
    targetTab: 'history',
    fallbackHint: 'A aba Resultados concentra o histórico completo de ganhadores com geração de cartão e certificado.',
  },
  {
    id: 'stage-obs',
    title: 'Modo Telão e OBS Overlay',
    description:
      'Use as ferramentas de Palco & Lives para abrir o Modo Telão em tela cheia ou o OBS Overlay com fundo transparente e Chroma Key verde.',
    tip: 'Pressione a barra de espaço dentro do Modo Telão ou do OBS Overlay para disparar o sorteio ao vivo.',
    anchorIds: ['nav-stage-lives', 'stage-draw-arena'],
    targetTab: 'draw',
    fallbackHint: 'As opções Modo Telão e OBS Overlay estão agrupadas no menu "Palco & Lives" na barra lateral ou no menu mobile.',
  },
  {
    id: 'account-settings',
    title: 'Conta, Nuvem e Configurações',
    description:
      'Gerencie sua conta, alterne entre o Modo Local e a sincronização na Nuvem, ajuste o áudio e acesse preferências do aplicativo.',
    tip: 'Você pode continuar usando no Modo Local ou conectar sua conta quando quiser sincronizar entre dispositivos.',
    anchorIds: ['nav-account-desktop', 'nav-account-sidebar', 'nav-account-mobile', 'nav-bottom-account'],
    targetTab: 'draw',
    fallbackHint: 'O painel de Conta e Configurações fica no canto superior direito ou na barra inferior no celular.',
  },
];

export const CONTEXTUAL_TIPS: Record<ContextualTipId, ContextualTipContent> = {
  draw: {
    id: 'draw',
    badge: 'Dica · Mesa de Sorteio',
    title: 'Configure o prêmio e teste antes de sortear',
    description:
      'Defina o nome do prêmio, confira a taxa de moedas por bilhete e adicione os participantes abaixo. O sorteio só acontece quando você acionar o botão principal.',
    actionHint: 'Você pode rever o tutorial completo em "Como Funciona" a qualquer momento.',
  },
  participants: {
    id: 'participants',
    badge: 'Dica · Participantes',
    title: 'Bilhetes proporcionais gerados automaticamente',
    description:
      'Cada participante recebe bilhetes de acordo com as moedas informadas. Você pode editar valores individualmente ou colar vários nomes de uma vez em lote.',
    actionHint: 'Os números são recalculados na hora sem perder o controle da lista.',
  },
  stats: {
    id: 'stats',
    badge: 'Dica · Chances e Estatísticas',
    title: 'Transparência matemática em tempo real',
    description:
      'Esta tela mostra a probabilidade exata de cada participante com base nos bilhetes elegíveis, ajudando você a comprovar a justiça do sorteio ao vivo.',
    actionHint: 'Ideal para compartilhar a tela antes de iniciar o sorteio oficial.',
  },
  history: {
    id: 'history',
    badge: 'Dica · Resultados e Histórico',
    title: 'Gere Cartões de Vitória e Certificados em PDF',
    description:
      'Assim que um sorteio for realizado, o ganhador aparece aqui com opções prontas para exportar um Cartão VIP para redes sociais ou um Certificado auditável.',
    actionHint: 'Os resultados ficam salvos na sua mesa atual.',
  },
  obs: {
    id: 'obs',
    badge: 'Dica · OBS Overlay',
    title: 'Capture no OBS Studio em 3 passos',
    description:
      'Escolha fundo Transparente ou Chroma Verde, clique em "Ocultar barra" para deixar apenas o card flutuante e use a barra de espaço para sortear ao vivo.',
    actionHint: 'Tamanho recomendado da fonte de navegador no OBS: 800×600.',
  },
};
