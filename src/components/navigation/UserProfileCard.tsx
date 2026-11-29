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
          icon: <Loader2 className="w-3.5 h-3.5 text-[#7CA0FF] animate-spin shrink-0" aria-hidden="true" />,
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
              <img
                src={currentUser.photoURL}
                alt={displayName}
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="w-full h-full object-cover"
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
    <div className="pt-3 border-t border-white/[0.08] space-y-2.5">
      {currentUser ? (
        <div className="rounded-2xl border border-white/[0.1] bg-[#0B1730]/80 p-3 space-y-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
          <button
            type="button"
            onClick={onOpenAccount}
            className="w-full flex items-center gap-2.5 text-left group cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4B74FF]"
          >
            <div className="relative w-10 h-10 rounded-full bg-gradient-to-br from-[#0131CD] to-[#0866F5] text-white font-display font-bold text-xs flex items-center justify-center shrink-0 border border-[#7CA0FF]/45 shadow-[0_0_14px_rgba(8,102,245,0.35)]">
              <div className="w-full h-full rounded-full overflow-hidden flex items-center justify-center">
                {currentUser.photoURL && !avatarFailed ? (
                  <img
                    src={currentUser.photoURL}
                    alt={displayName}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span>{initials}</span>
                )}
              </div>
              <span
                aria-hidden="true"
                className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#35D07F] border-2 border-[#0B1730]"
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-gio-white truncate group-hover:text-[#7CA0FF] gio-transition">
                {displayName}
              </div>
              <div className="text-[11px] text-gio-text-secondary truncate">{email || t.common.cloudAccount}</div>
            </div>
          </button>

          {/* Real verification & sync metadata */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-semibold ${syncMeta.tone}`}
            >
              {syncMeta.icon}
              <span>{syncMeta.label}</span>
            </span>

            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-semibold ${
                currentUser.emailVerified
                  ? 'text-[#35D07F] bg-[#018D3E]/18 border-[rgb(32_201_151/0.3)]'
                  : 'text-amber-300 bg-amber-500/15 border-amber-500/35'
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
              className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-[#12213D]/85 hover:bg-[#1A2D52] border border-white/[0.1] text-gio-text-primary text-[11px] font-semibold active:scale-[0.97] gio-transition cursor-pointer truncate"
            >
              {t.nav.manageAccount}
            </button>
            <button
              type="button"
              onClick={onRequestSignOut}
              className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-[#12213D]/85 hover:bg-rose-500/15 border border-white/[0.1] hover:border-rose-500/40 text-gio-text-secondary hover:text-rose-300 text-[11px] font-semibold active:scale-[0.97] flex items-center justify-center gap-1 gio-transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{t.nav.signOut}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-white/[0.1] bg-[#0B1730]/80 p-3 space-y-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-[#12213D]/90 border border-white/[0.1] text-[#7CA0FF] flex items-center justify-center shrink-0">
              <HardDrive className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-gio-white">{t.common.localMode}</div>
              <div className="text-[11px] text-gio-text-secondary truncate">{t.common.savedInBrowser}</div>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenAccount}
            className="w-full min-h-[42px] px-3 py-2 rounded-full gio-btn-luminous text-white text-xs font-bold active:scale-[0.97] flex items-center justify-center gap-2 gio-transition cursor-pointer"
          >
            <LogIn className="w-4 h-4 shrink-0 gio-icon-bold" aria-hidden="true" />
            <span>{t.nav.connectCloud}</span>
          </button>
        </div>
      )}
    </div>
  );
};
