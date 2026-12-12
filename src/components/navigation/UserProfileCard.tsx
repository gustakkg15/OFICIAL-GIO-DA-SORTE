import React, { useEffect, useState } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import {
  Cloud,
  HardDrive,
  Loader2,
  WifiOff,
  AlertCircle,
  LogOut,
  LogIn,
  ShieldCheck,
  ShieldAlert,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { MaskedRevealImage } from '../ui/motion';

export interface UserProfileCardProps {
  currentUser: FirebaseUser | null;
  syncStatus: 'synced' | 'saving' | 'offline' | 'error';
  collapsed?: boolean;
  onOpenAccount: () => void;
  onRequestSignOut: () => void;
}

export const UserProfileCard: React.FC<UserProfileCardProps> = ({
  currentUser,
  syncStatus,
  collapsed = false,
  onOpenAccount,
  onRequestSignOut,
}) => {
  const { t } = useLanguage();
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    setAvatarFailed(false);
  }, [currentUser?.photoURL]);

  const displayName = currentUser?.displayName?.trim() || t.common.organizerFallback;
  const email = currentUser?.email?.trim() || '';
  const initials =
    displayName
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('') || 'GS';

  const syncMeta = !currentUser
    ? {
        label: t.common.savedInBrowser,
        icon: <HardDrive className="w-3.5 h-3.5 text-gio-text-secondary shrink-0" aria-hidden="true" />,
        tone: 'text-gio-text-secondary bg-gio-surface-elevated border-gio-border',
      }
    : syncStatus === 'saving'
      ? {
          label: t.common.savingChanges,
          icon: (
            <Loader2
              data-functional-spinner="true"
              className="w-3.5 h-3.5 text-[#7CA0FF] animate-spin shrink-0"
              aria-hidden="true"
            />
          ),
          tone: 'text-[#93B4FF] bg-[#0131CD]/20 border-[#0131CD]/45',
        }
      : syncStatus === 'offline'
        ? {
            label: t.common.offline,
            icon: <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />,
            tone: 'text-amber-300 bg-amber-500/15 border-amber-500/35',
          }
        : syncStatus === 'error'
          ? {
              label: t.common.syncError,
              icon: <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" aria-hidden="true" />,
              tone: 'text-rose-300 bg-rose-500/15 border-rose-500/35',
            }
          : {
              label: t.common.synced,
              icon: <Cloud className="w-3.5 h-3.5 text-[#35D07F] shrink-0" aria-hidden="true" />,
              tone: 'text-[#35D07F] bg-[#018D3E]/18 border-[rgb(32_201_151/0.25)]',
            };

  if (collapsed) {
    return (
      <div className="flex flex-col items-center gap-2 pt-3 border-t border-gio-border">
        <div className="relative group">
          <button
            type="button"
            onClick={onOpenAccount}
            aria-label={currentUser ? `${t.nav.account} (${displayName})` : t.nav.connectCloud}
            className="w-11 h-11 rounded-xl bg-gio-surface-elevated border border-gio-border-strong text-[#7CA0FF] font-display font-bold text-xs flex items-center justify-center hover:bg-gio-primary hover:text-white hover:border-[#0131CD] active:scale-[0.95] gio-transition cursor-pointer overflow-hidden"
          >
            {currentUser?.photoURL && !avatarFailed ? (
              <MaskedRevealImage
                src={currentUser.photoURL}
                alt={displayName}
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                containerClassName="w-full h-full"
                className="w-full h-full object-cover"
                fallback={<span>{initials}</span>}
              />
            ) : (
              <span>{currentUser ? initials : <LogIn className="w-4 h-4" />}</span>
            )}
          </button>
          <span
            role="tooltip"
            className="pointer-events-none opacity-0 scale-95 origin-left group-hover:opacity-100 group-hover:scale-100 group-focus-within:opacity-100 group-focus-within:scale-100 transition-[opacity,transform] duration-150 ease-[var(--gio-ease-out)] absolute left-full top-1/2 -translate-y-1/2 ml-3 px-2.5 py-1.5 rounded-lg bg-gio-surface-elevated border border-gio-border-strong text-gio-white text-xs font-semibold whitespace-nowrap shadow-[var(--gio-shadow-md)] z-50"
          >
            {currentUser ? `${displayName} · ${syncMeta.label}` : t.nav.connectCloud}
          </span>
        </div>

        {currentUser && (
          <div className="relative group">
            <button
              type="button"
              onClick={onRequestSignOut}
              aria-label={t.nav.signOut}
              className="w-11 h-11 rounded-xl border border-gio-border bg-gio-surface-elevated text-gio-text-secondary hover:text-rose-300 hover:bg-rose-500/15 hover:border-rose-500/40 active:scale-[0.95] flex items-center justify-center gio-transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
            <span
              role="tooltip"
              className="pointer-events-none opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-150 absolute left-full top-1/2 -translate-y-1/2 ml-3 px-2.5 py-1.5 rounded-lg bg-gio-surface-elevated border border-gio-border-strong text-gio-white text-xs font-semibold whitespace-nowrap shadow-[var(--gio-shadow-md)] z-50"
            >
              {t.nav.signOut}
            </span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {currentUser ? (
        <div className="rounded-xl border border-white/[0.08] bg-gio-surface p-3 space-y-2.5">
          <button
            type="button"
            onClick={onOpenAccount}
            className="w-full flex items-center gap-2.5 text-left group cursor-pointer rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#60A5FA]"
          >
            <div className="relative w-9 h-9 rounded-lg bg-gio-surface-elevated text-gio-text-primary font-display font-bold text-xs flex items-center justify-center shrink-0 border border-white/[0.12]">
              <div className="w-full h-full rounded-lg overflow-hidden flex items-center justify-center">
                {currentUser.photoURL && !avatarFailed ? (
                  <MaskedRevealImage
                    src={currentUser.photoURL}
                    alt={displayName}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarFailed(true)}
                    containerClassName="w-full h-full"
                    className="w-full h-full object-cover"
                    fallback={<span>{initials}</span>}
                  />
                ) : (
                  <span>{initials}</span>
                )}
              </div>
              <span
                aria-hidden="true"
                className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#4ADE80] border-2 border-gio-surface"
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-gio-text-primary truncate group-hover:text-white gio-transition">
                {displayName}
              </div>
              <div className="text-[11px] text-gio-text-muted truncate">{email || t.common.cloudAccount}</div>
            </div>
          </button>

          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-medium ${syncMeta.tone}`}
            >
              {syncMeta.icon}
              <span>{syncMeta.label}</span>
            </span>

            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-medium ${
                currentUser.emailVerified
                  ? 'text-[#4ADE80] bg-[#16A34A]/14 border-[#22C55E]/30'
                  : 'text-amber-300 bg-amber-500/12 border-amber-500/30'
              }`}
            >
              {currentUser.emailVerified ? (
                <>
                  <ShieldCheck className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>{t.profile.emailVerified}</span>
                </>
              ) : (
                <>
                  <ShieldAlert className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>{t.profile.verifyEmail}</span>
                </>
              )}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5 pt-0.5">
            <button
              type="button"
              onClick={onOpenAccount}
              className="min-h-[44px] px-2.5 py-1.5 rounded-lg bg-gio-surface-elevated hover:bg-gio-surface-interactive border border-white/[0.1] text-gio-text-primary text-[11px] font-semibold active:scale-[0.98] gio-transition cursor-pointer truncate"
            >
              {t.nav.manageAccount}
            </button>
            <button
              type="button"
              onClick={onRequestSignOut}
              className="min-h-[44px] px-2.5 py-1.5 rounded-lg bg-gio-surface-elevated hover:bg-rose-500/15 border border-white/[0.1] hover:border-rose-500/35 text-gio-text-secondary hover:text-rose-300 text-[11px] font-semibold active:scale-[0.98] flex items-center justify-center gap-1 gio-transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{t.nav.signOut}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-white/[0.08] bg-gio-surface p-3 space-y-2.5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-white/[0.05] border border-white/[0.08] text-gio-text-secondary flex items-center justify-center shrink-0">
              <HardDrive className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-gio-text-primary">{t.common.localMode}</div>
              <div className="text-[11px] text-gio-text-muted truncate">{t.common.savedInBrowser}</div>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenAccount}
            className="w-full min-h-[44px] px-3 py-2 rounded-lg bg-[#0866F5] hover:bg-[#0131CD] border border-[#00A9FF]/35 text-white text-xs font-semibold active:scale-[0.985] flex items-center justify-center gap-2 gio-transition cursor-pointer shadow-[var(--gio-shadow-primary)]"
          >
            <LogIn className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t.nav.connectCloud}</span>
          </button>
        </div>
      )}
    </div>
  );
};
