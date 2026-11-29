import React from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import {
  Tv,
  Volume2,
  VolumeX,
  Printer,
  Video,
  User,
  Heart,
  Settings,
  Cloud,
  Loader2,
  WifiOff,
  AlertCircle,
  HardDrive,
} from 'lucide-react';
import { Badge, BadgeVariant, Button, IconButton, OFFICIAL_LOGO_URL } from './ui';

interface HeaderProps {
  activeTab: 'draw' | 'search' | 'stats' | 'settings' | 'help' | 'support';
  onSelectTab: (tab: 'draw' | 'search' | 'stats' | 'settings' | 'help' | 'support') => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenPresentation: () => void;
  onOpenPrintSheet: () => void;
  onOpenObsOverlay: () => void;
  currentUser: FirebaseUser | null;
  onOpenAccount: () => void;
  totalParticipants: number;
  syncStatus?: 'synced' | 'saving' | 'offline' | 'error';
  organizerName?: string;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onSelectTab,
  soundEnabled,
  onToggleSound,
  onOpenPresentation,
  onOpenPrintSheet,
  onOpenObsOverlay,
  currentUser,
  onOpenAccount,
  syncStatus = 'synced',
}) => {
  const syncBadge: {
    text: string;
    variant: BadgeVariant;
    icon: React.ReactNode;
  } = !currentUser
    ? {
        text: 'Salvo no Navegador',
        variant: 'neutral',
        icon: <HardDrive className="w-3 h-3" />,
      }
    : syncStatus === 'saving'
      ? {
          text: 'Salvando…',
          variant: 'active',
          icon: <Loader2 className="w-3 h-3 animate-spin" />,
        }
      : syncStatus === 'offline'
        ? {
            text: 'Sem conexão',
            variant: 'warning',
            icon: <WifiOff className="w-3 h-3" />,
          }
        : syncStatus === 'error'
          ? {
              text: 'Erro de Sincronização',
              variant: 'danger',
              icon: <AlertCircle className="w-3 h-3" />,
            }
          : {
              text: 'Sincronizado na Nuvem',
              variant: 'success',
              icon: <Cloud className="w-3 h-3" />,
            };

  return (
    <header className="sticky top-0 z-40 bg-gio-bg/95 backdrop-blur-md border-b border-gio-border shadow-[var(--gio-shadow-sm)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-2 xl:gap-6 h-16">
          {/* Zone 1: Brand wordmark with official logo */}
          <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <div className="w-9 h-9 rounded-[var(--gio-radius-md)] overflow-hidden bg-[#050D20] shadow-[var(--gio-shadow-primary)] border border-[#7CA0FF]/35 shrink-0">
              <img
                src={OFFICIAL_LOGO_URL}
                alt="GIO DA SORTE"
                className="w-full h-full object-cover scale-[1.08]"
                draggable={false}
              />
            </div>
            <span className="font-display font-black text-lg sm:text-xl xl:text-2xl tracking-tight text-gio-white">
              GIO DA SORTE
            </span>
          </div>

          {/* Zone 2: Clean single-line navigation links */}
          <nav
            aria-label="Navegação principal"
            className="hidden lg:flex items-center gap-1 xl:gap-1.5 text-xs xl:text-sm font-semibold text-gio-text-secondary"
          >
            <button
              type="button"
              onClick={() => onSelectTab('draw')}
              aria-current={activeTab === 'draw' ? 'page' : undefined}
              className={`px-2.5 xl:px-3.5 py-1.5 rounded-[var(--gio-radius-sm)] gio-transition whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'draw'
                  ? 'bg-gio-primary text-gio-white shadow-[var(--gio-shadow-primary)] font-bold'
                  : 'hover:text-gio-white hover:bg-gio-surface-elevated text-gio-text-secondary'
              }`}
            >
              Sorteio
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('search')}
              aria-current={activeTab === 'search' ? 'page' : undefined}
              className={`px-2.5 xl:px-3.5 py-1.5 rounded-[var(--gio-radius-sm)] gio-transition whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'search'
                  ? 'bg-gio-primary text-gio-white shadow-[var(--gio-shadow-primary)] font-bold'
                  : 'hover:text-gio-white hover:bg-gio-surface-elevated text-gio-text-secondary'
              }`}
            >
              Consultar
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('stats')}
              aria-current={activeTab === 'stats' ? 'page' : undefined}
              className={`px-2.5 xl:px-3.5 py-1.5 rounded-[var(--gio-radius-sm)] gio-transition whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'stats'
                  ? 'bg-gio-primary text-gio-white shadow-[var(--gio-shadow-primary)] font-bold'
                  : 'hover:text-gio-white hover:bg-gio-surface-elevated text-gio-text-secondary'
              }`}
            >
              Chances & Dados
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('settings')}
              aria-current={activeTab === 'settings' ? 'page' : undefined}
              className={`px-2.5 xl:px-3.5 py-1.5 rounded-[var(--gio-radius-sm)] gio-transition whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'settings'
                  ? 'bg-gio-primary text-gio-white shadow-[var(--gio-shadow-primary)] font-bold'
                  : 'hover:text-gio-white hover:bg-gio-surface-elevated text-gio-text-secondary'
              }`}
            >
              <Settings className="w-3.5 h-3.5 shrink-0" />
              <span>Configurações</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('help')}
              aria-current={activeTab === 'help' ? 'page' : undefined}
              className={`px-2.5 xl:px-3.5 py-1.5 rounded-[var(--gio-radius-sm)] gio-transition whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'help'
                  ? 'bg-gio-primary text-gio-white shadow-[var(--gio-shadow-primary)] font-bold'
                  : 'hover:text-gio-white hover:bg-gio-surface-elevated text-gio-text-secondary'
              }`}
            >
              Como Funciona
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('support')}
              aria-current={activeTab === 'support' ? 'page' : undefined}
              className={`px-2.5 xl:px-3.5 py-1.5 rounded-[var(--gio-radius-sm)] gio-transition whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'support'
                  ? 'bg-gio-success text-gio-white shadow-[var(--gio-shadow-success)] font-bold'
                  : 'text-gio-text-secondary hover:text-gio-white hover:bg-gio-surface-elevated bg-gio-surface border border-gio-border'
              }`}
            >
              <Heart
                className={`w-3.5 h-3.5 shrink-0 ${
                  activeTab === 'support' ? 'fill-white text-white' : 'text-[#2CE07A]'
                }`}
              />
              <span>Apoiar / Gratidão</span>
            </button>
          </nav>

          {/* Zone 3: Real Sync Indicator & Quick Actions using Design System components */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="hidden sm:inline-flex items-center" role="status" aria-live="polite">
              <Badge
                variant={syncBadge.variant}
                icon={syncBadge.icon}
                className="whitespace-nowrap"
              >
                {syncBadge.text}
              </Badge>
            </div>

            <IconButton
              size="sm"
              onClick={onToggleSound}
              title={soundEnabled ? 'Desativar efeitos sonoros' : 'Ativar efeitos sonoros'}
              aria-label={soundEnabled ? 'Desativar som' : 'Ativar som'}
              icon={
                soundEnabled ? (
                  <Volume2 className="w-4 h-4 text-[#7CA0FF]" />
                ) : (
                  <VolumeX className="w-4 h-4 text-gio-text-muted" />
                )
              }
            />

            <IconButton
              size="sm"
              onClick={onOpenPrintSheet}
              title="Visualizar folha para impressão"
              aria-label="Visualizar folha para impressão"
              className="hidden sm:inline-flex"
              icon={<Printer className="w-4 h-4" />}
            />

            <Button
              variant="secondary"
              size="sm"
              onClick={onOpenObsOverlay}
              title="Modo Overlay Transparente para OBS / Lives"
              className="hidden md:inline-flex"
              leftIcon={<Video className="w-3.5 h-3.5 text-[#7CA0FF]" />}
            >
              <span className="hidden xl:inline">OBS Overlay</span>
              <span className="xl:hidden">OBS</span>
            </Button>

            <Button
              variant="primary"
              size="sm"
              onClick={onOpenPresentation}
              leftIcon={<Tv className="w-4 h-4 stroke-[2.5]" />}
            >
              <span className="hidden sm:inline">Modo Telão</span>
            </Button>

            {/* Account / Cloud Profile Button */}
            <button
              type="button"
              onClick={onOpenAccount}
              title={
                currentUser
                  ? `Conectado como ${currentUser.displayName || currentUser.email}`
                  : 'Conectar conta'
              }
              className="flex items-center gap-1.5 p-1 sm:px-2.5 sm:py-1.5 rounded-[var(--gio-radius-md)] bg-gio-surface border border-gio-border hover:border-gio-primary gio-transition text-xs font-semibold text-gio-text-primary cursor-pointer"
            >
              {currentUser?.photoURL ? (
                <img
                  src={currentUser.photoURL}
                  alt="Perfil"
                  referrerPolicy="no-referrer"
                  className="w-6 h-6 rounded-full border border-gio-primary"
                />
              ) : (
                <div className="w-6 h-6 rounded-full bg-gio-primary/30 text-gio-white flex items-center justify-center">
                  <User className="w-3.5 h-3.5" />
                </div>
              )}
              <span className="hidden md:inline max-w-[96px] truncate">
                {currentUser?.displayName ? currentUser.displayName.split(' ')[0] : 'Conta'}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile & Tablet Sub-Navigation Bar */}
        <div className="lg:hidden flex items-center justify-between gap-2 py-2.5 border-t border-gio-border">
          <nav
            aria-label="Navegação mobile"
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar"
          >
            <button
              type="button"
              onClick={() => onSelectTab('draw')}
              aria-current={activeTab === 'draw' ? 'page' : undefined}
              className={`px-3 py-1 text-xs font-semibold rounded-[var(--gio-radius-sm)] whitespace-nowrap shrink-0 gio-transition ${
                activeTab === 'draw'
                  ? 'bg-gio-primary text-gio-white font-bold'
                  : 'text-gio-text-secondary bg-gio-surface border border-gio-border'
              }`}
            >
              Sorteio
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('search')}
              aria-current={activeTab === 'search' ? 'page' : undefined}
              className={`px-3 py-1 text-xs font-semibold rounded-[var(--gio-radius-sm)] whitespace-nowrap shrink-0 gio-transition ${
                activeTab === 'search'
                  ? 'bg-gio-primary text-gio-white font-bold'
                  : 'text-gio-text-secondary bg-gio-surface border border-gio-border'
              }`}
            >
              Consultar
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('stats')}
              aria-current={activeTab === 'stats' ? 'page' : undefined}
              className={`px-3 py-1 text-xs font-semibold rounded-[var(--gio-radius-sm)] whitespace-nowrap shrink-0 gio-transition ${
                activeTab === 'stats'
                  ? 'bg-gio-primary text-gio-white font-bold'
                  : 'text-gio-text-secondary bg-gio-surface border border-gio-border'
              }`}
            >
              Chances & Dados
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('settings')}
              aria-current={activeTab === 'settings' ? 'page' : undefined}
              className={`px-3 py-1 text-xs font-semibold rounded-[var(--gio-radius-sm)] whitespace-nowrap shrink-0 flex items-center gap-1 gio-transition ${
                activeTab === 'settings'
                  ? 'bg-gio-primary text-gio-white font-bold'
                  : 'text-gio-text-secondary bg-gio-surface border border-gio-border'
              }`}
            >
              <Settings className="w-3 h-3 shrink-0" />
              <span>Configurações</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('help')}
              aria-current={activeTab === 'help' ? 'page' : undefined}
              className={`px-3 py-1 text-xs font-semibold rounded-[var(--gio-radius-sm)] whitespace-nowrap shrink-0 gio-transition ${
                activeTab === 'help'
                  ? 'bg-gio-primary text-gio-white font-bold'
                  : 'text-gio-text-secondary bg-gio-surface border border-gio-border'
              }`}
            >
              Como Funciona
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('support')}
              aria-current={activeTab === 'support' ? 'page' : undefined}
              className={`px-3 py-1 text-xs font-semibold rounded-[var(--gio-radius-sm)] whitespace-nowrap shrink-0 flex items-center gap-1 gio-transition ${
                activeTab === 'support'
                  ? 'bg-gio-success text-gio-white font-bold'
                  : 'text-gio-text-secondary bg-gio-surface border border-gio-border'
              }`}
            >
              <Heart
                className={`w-3 h-3 shrink-0 ${
                  activeTab === 'support' ? 'fill-white text-white' : 'text-[#2CE07A]'
                }`}
              />
              <span>Apoiar / Gratidão</span>
            </button>
          </nav>

          {/* Compact mobile sync badge for viewports < 640px */}
          <div className="sm:hidden shrink-0" role="status" aria-live="polite">
            <Badge
              variant={syncBadge.variant}
              icon={syncBadge.icon}
              className="whitespace-nowrap"
            >
              {syncBadge.text}
            </Badge>
          </div>
        </div>
      </div>
    </header>
  );
};

