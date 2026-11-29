import type { LucideIcon } from 'lucide-react';
import {
  Sparkles,
  Search,
  BarChart3,
  Tv,
  Video,
  Trophy,
  Printer,
  Settings,
  HelpCircle,
  Heart,
  History,
} from 'lucide-react';

export type AppTabId = 'draw' | 'search' | 'stats' | 'history' | 'help' | 'support';

export type StageActionId = 'presentation' | 'obs' | 'prize-queue' | 'print';

export type NavGroupId = 'operacao' | 'palco' | 'sistema';

export interface NavItemConfig {
  id: string;
  label: string;
  shortLabel?: string;
  group: NavGroupId;
  groupLabel: string;
  icon: LucideIcon;
  tabId?: AppTabId;
  stageAction?: StageActionId;
  description?: string;
  proTag?: boolean;
  onboardingAnchor?: string;
}

export interface NavGroupConfig {
  id: NavGroupId;
  label: string;
  items: NavItemConfig[];
}

export const NAV_GROUPS: NavGroupConfig[] = [
  {
    id: 'operacao',
    label: 'Sorteios',
    items: [
      {
        id: 'draw',
        tabId: 'draw',
        label: 'Sorteios',
        shortLabel: 'Sorteios',
        group: 'operacao',
        groupLabel: 'Sorteios',
        icon: Sparkles,
        description: 'Painel oficial, globo, roleta e participantes',
        onboardingAnchor: 'nav-draw',
      },
      {
        id: 'search',
        tabId: 'search',
        label: 'Portal e Consulta',
        shortLabel: 'Consultar',
        group: 'operacao',
        groupLabel: 'Sorteios',
        icon: Search,
        description: 'Consulta pública de bilhetes e transparência',
      },
      {
        id: 'stats',
        tabId: 'stats',
        label: 'Chances & Dados',
        shortLabel: 'Chances',
        group: 'operacao',
        groupLabel: 'Sorteios',
        icon: BarChart3,
        description: 'Ranking de probabilidades e distribuição',
        onboardingAnchor: 'nav-stats',
      },
      {
        id: 'history',
        tabId: 'history',
        label: 'Histórico de Sorteios',
        shortLabel: 'Histórico',
        group: 'operacao',
        groupLabel: 'Sorteios',
        icon: History,
        description: 'Log cronológico de vencedores, horários e prêmios',
        onboardingAnchor: 'nav-history',
      },
    ],
  },
  {
    id: 'palco',
    label: 'Palco e Transmissão',
    items: [
      {
        id: 'presentation',
        stageAction: 'presentation',
        label: 'Modo Telão',
        shortLabel: 'Telão',
        group: 'palco',
        groupLabel: 'Palco e Transmissão',
        icon: Tv,
        description: 'Exibição em tela cheia para lives e eventos',
      },
      {
        id: 'obs',
        stageAction: 'obs',
        label: 'OBS Overlay',
        shortLabel: 'OBS',
        group: 'palco',
        groupLabel: 'Palco e Transmissão',
        icon: Video,
        description: 'Sobreposição transparente / chroma para stream',
      },
      {
        id: 'prize-queue',
        stageAction: 'prize-queue',
        label: 'Pódio e Fila de Prêmios',
        shortLabel: 'Prêmios',
        group: 'palco',
        groupLabel: 'Palco e Transmissão',
        icon: Trophy,
        description: 'Gerenciar fila de prêmios e pódio oficial',
      },
      {
        id: 'print',
        stageAction: 'print',
        label: 'Imprimir Bilhetes',
        shortLabel: 'Imprimir',
        group: 'palco',
        groupLabel: 'Palco e Transmissão',
        icon: Printer,
        description: 'Folha oficial de conferência para impressão/PDF',
      },
    ],
  },
  {
    id: 'sistema',
    label: 'Sistema',
    items: [
      {
        id: 'help',
        tabId: 'help',
        label: 'Como Funciona',
        shortLabel: 'Ajuda',
        group: 'sistema',
        groupLabel: 'Sistema',
        icon: HelpCircle,
        description: 'Guia rápido e regras matemáticas',
      },
      {
        id: 'support',
        tabId: 'support',
        label: 'Apoiar o Projeto',
        shortLabel: 'Apoiar',
        group: 'sistema',
        groupLabel: 'Sistema',
        icon: Heart,
        description: 'Contribua para manter o projeto ativo',
      },
    ],
  },
];

export const TAB_META: Record<AppTabId, { title: string; groupLabel: string }> = {
  draw: { title: 'Sorteios', groupLabel: 'Sorteios' },
  search: { title: 'Portal e Consulta', groupLabel: 'Sorteios' },
  stats: { title: 'Chances & Dados', groupLabel: 'Sorteios' },
  history: { title: 'Histórico de Sorteios', groupLabel: 'Sorteios' },
  help: { title: 'Como Funciona', groupLabel: 'Sistema' },
  support: { title: 'Apoiar o Projeto', groupLabel: 'Sistema' },
};
