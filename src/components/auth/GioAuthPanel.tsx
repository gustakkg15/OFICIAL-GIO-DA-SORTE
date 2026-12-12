import React from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Sliders,
  User,
  X,
} from 'lucide-react';
import { OFFICIAL_LOGO_URL } from '../ui/GioLogo';
import { useLanguage } from '../../i18n/LanguageContext';
import { evaluatePassphrase } from '../../utils/authSecurity';
import type { AuthMethodType } from '../../utils/authMethodMemory';
import type { LegalTabId } from '../LegalDocsModal';

export type AuthPanelView = 'method_select' | 'email_login' | 'register' | 'forgot_password';

export interface GioAuthPanelProps {
  viewMode: AuthPanelView;
  onChangeViewMode: (next: AuthPanelView) => void;
  email: string;
  onChangeEmail: (value: string) => void;
  password: string;
  onChangePassword: (value: string) => void;
  displayName: string;
  onChangeDisplayName: (value: string) => void;
  showPassword: boolean;
  onToggleShowPassword: () => void;
  acceptedTermsAndAge: boolean;
  onChangeAcceptedTermsAndAge: (checked: boolean) => void;
  loading: boolean;
  pendingMethod: AuthMethodType | null;
  throttleRemaining: number;
  lastAuthMethod: AuthMethodType | null;
  errorMsg: string | null;
  successMsg: string | null;
  onGoogleSignIn: () => void;
  onEmailLogin: (e: React.FormEvent) => void;
  onRegister: (e: React.FormEvent) => void;
  onForgotPassword: (e: React.FormEvent) => void;
  onOpenLegalTab?: (tab: LegalTabId) => void;
  onOpenPreferences: () => void;
  onClose: () => void;
  initialInputRef: React.RefObject<HTMLInputElement | null>;
}

const GoogleBrandIcon: React.FC<{ className?: string }> = ({ className = 'w-[18px] h-[18px]' }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    aria-hidden="true"
    focusable="false"
  >
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.56-5.17 3.56-8.65Z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.88-3c-1.07.72-2.44 1.15-4.05 1.15-3.12 0-5.76-2.11-6.71-4.94H1.28v3.09A12 12 0 0 0 12 24Z"
    />
    <path
      fill="#FBBC05"
      d="M5.29 14.3a7.19 7.19 0 0 1 0-4.6V6.61H1.28a12 12 0 0 0 0 10.78l4.01-3.09Z"
    />
    <path
      fill="#EA4335"
      d="M12 4.76c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.94 1.19 15.23 0 12 0A12 12 0 0 0 1.28 6.61l4.01 3.09C6.24 6.87 8.88 4.76 12 4.76Z"
    />
  </svg>
);

export const GioAuthPanel: React.FC<GioAuthPanelProps> = ({
  viewMode,
  onChangeViewMode,
  email,
  onChangeEmail,
  password,
  onChangePassword,
  displayName,
  onChangeDisplayName,
  showPassword,
  onToggleShowPassword,
  acceptedTermsAndAge,
  onChangeAcceptedTermsAndAge,
  loading,
  pendingMethod,
  throttleRemaining,
  lastAuthMethod,
  errorMsg,
  successMsg,
  onGoogleSignIn,
  onEmailLogin,
  onRegister,
  onForgotPassword,
  onOpenLegalTab,
  onOpenPreferences,
  onClose,
  initialInputRef,
}) => {
  const { t } = useLanguage();
  const p = t.profile;
  const passEval = evaluatePassphrase(password);
  const isGoogleLoading = loading && pendingMethod === 'google';
  const isMethodSelect = viewMode === 'method_select';

  const headingText =
    viewMode === 'method_select'
      ? p.authWelcomeHeading
      : viewMode === 'email_login'
        ? p.authEmailHeading
        : viewMode === 'register'
          ? p.authRegisterHeading
          : p.authForgotHeading;

  const subtextText =
    viewMode === 'method_select'
      ? p.authWelcomeSubtext
      : viewMode === 'email_login'
        ? p.authEmailSubtext
        : viewMode === 'register'
          ? p.authRegisterSubtext
          : p.authForgotSubtext;

  const handleBack = () => {
    if (viewMode === 'forgot_password') {
      onChangeViewMode('email_login');
      return;
    }
    onChangeViewMode('method_select');
  };

  return (
    <div className="relative flex flex-col">
      {/* Mobile Bottom Sheet Grab Handle */}
      <div className="sm:hidden flex justify-center pt-1 pb-2" aria-hidden="true">
        <span className="w-10 h-1 rounded-full bg-white/20" />
      </div>

      {/* Minimalist Top Bar: Contextual Back + Subtle Utility Controls (Zero Top Tabs) */}
      <div className="flex items-center justify-between gap-2 min-h-[44px]">
        <div className="flex items-center">
          {!isMethodSelect && (
            <button
              type="button"
              onClick={handleBack}
              className="min-h-[44px] -ml-2 px-2.5 rounded-xl inline-flex items-center gap-1.5 text-xs font-medium text-[#9BB0D3] hover:text-white hover:bg-white/[0.06] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="whitespace-nowrap">
                {viewMode === 'forgot_password' ? p.backToLogin : p.backToMethods}
              </span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onOpenPreferences}
            aria-label={p.tabPreferences}
            title={p.tabPreferences}
            className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-[#9BB0D3] hover:text-white hover:bg-white/[0.07] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF] cursor-pointer"
          >
            <Sliders className="w-[18px] h-[18px]" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="min-w-[44px] min-h-[44px] -mr-1.5 rounded-xl flex items-center justify-center text-[#9BB0D3] hover:text-white hover:bg-white/[0.07] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF] cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Brand Identity & Welcome Presentation */}
      <div className={`text-center ${isMethodSelect ? 'pt-3 pb-6' : 'pt-1 pb-5'}`}>
        <div className="relative inline-flex items-center justify-center mb-3.5">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-3 rounded-full bg-gradient-to-tr from-[#0866F5]/35 via-[#00A9FF]/25 to-[#20C997]/25 blur-xl"
          />
          <div
            className={`relative ${
              isMethodSelect ? 'w-14 h-14 rounded-2xl' : 'w-11 h-11 rounded-xl'
            } p-[1.5px] bg-gradient-to-br from-[#00A9FF]/70 via-[#8B7CFF]/45 to-[#20C997]/65 shadow-[0_12px_32px_-8px_rgba(8,102,245,0.55)]`}
          >
            <div className="w-full h-full rounded-[inherit] overflow-hidden bg-[#050D20] flex items-center justify-center">
              <img
                src={OFFICIAL_LOGO_URL}
                alt="GIO DA SORTE"
                referrerPolicy="no-referrer"
                draggable={false}
                className="w-full h-full object-cover scale-[1.06]"
              />
            </div>
          </div>
        </div>

        <div className="font-display font-extrabold text-[13px] tracking-[0.16em] text-white/90 mb-2 select-none">
          <span>GIO </span>
          <span className="text-[#00A9FF]">DA</span>
          <span> SORTE</span>
        </div>

        <h2
          id="account-modal-title"
          className="font-display font-bold text-[22px] sm:text-[24px] leading-tight tracking-[-0.02em] text-white text-balance"
        >
          {headingText}
        </h2>

        <p className="mt-2 text-[13.5px] leading-relaxed text-[#9BB0D3] max-w-[34ch] mx-auto text-balance">
          {subtextText}
        </p>
      </div>

      {/* Semantic Feedback Banners */}
      {successMsg && (
        <div
          role="status"
          aria-live="polite"
          className="mb-4 px-3.5 py-3 rounded-[14px] bg-[#20C997]/12 border border-[#20C997]/35 text-[12.5px] text-[#7CF0C9] flex items-start gap-2.5"
        >
          <CheckCircle2 className="w-4 h-4 text-[#20C997] shrink-0 mt-0.5" aria-hidden="true" />
          <span className="leading-relaxed font-medium">{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          aria-live="assertive"
          className="mb-4 px-3.5 py-3 rounded-[14px] bg-rose-500/12 border border-rose-400/35 text-[12.5px] text-rose-200 flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
          <span className="leading-relaxed font-medium">{errorMsg}</span>
        </div>
      )}

      {/* ===================================================================
       * VIEW 1: PRIMARY METHOD SELECTION (GOOGLE SPOTLIGHT + EMAIL OPTION)
       * =================================================================== */}
      {viewMode === 'method_select' && (
        <div className="space-y-3.5">
          {/* Primary Spotlight CTA: Continue with Google */}
          <button
            type="button"
            disabled={loading}
            onClick={onGoogleSignIn}
            data-auth-method="google"
            className="group relative w-full min-h-[54px] px-4 py-3 rounded-[14px] bg-white hover:bg-[#F3F8FF] active:scale-[0.985] text-[#050D20] font-semibold text-[14.5px] shadow-[0_12px_32px_-10px_rgba(8,102,245,0.55),0_0_0_1px_rgba(255,255,255,0.85)] transition-[transform,background-color,box-shadow] duration-150 flex items-center justify-between gap-3 disabled:opacity-60 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#07132B] cursor-pointer"
          >
            <span className="inline-flex items-center gap-3 min-w-0">
              {isGoogleLoading ? (
                <Loader2 className="w-[18px] h-[18px] text-[#0866F5] animate-spin shrink-0" aria-hidden="true" />
              ) : (
                <GoogleBrandIcon className="w-[18px] h-[18px] shrink-0" />
              )}
              <span className="truncate whitespace-nowrap">
                {isGoogleLoading ? p.connectingGoogle : p.continueWithGoogle}
              </span>
            </span>

            {lastAuthMethod === 'google' && !isGoogleLoading && (
              <span
                data-testid="last-used-google"
                className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#0A7D5C] whitespace-nowrap shrink-0"
              >
                <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{p.lastUsedLabel}</span>
              </span>
            )}
          </button>

          {/* Subtle Divider */}
          <div className="relative py-1 flex items-center gap-3" aria-hidden="true">
            <div className="h-px flex-1 bg-gradient-to-r from-transparent via-white/14 to-white/14" />
            <span className="text-[11.5px] font-medium text-[#7B92BA] select-none">
              {p.orDivider}
            </span>
            <div className="h-px flex-1 bg-gradient-to-l from-transparent via-white/14 to-white/14" />
          </div>

          {/* Secondary Action: Sign in with Email */}
          <button
            type="button"
            disabled={loading}
            onClick={() => onChangeViewMode('email_login')}
            data-auth-method="email"
            className="w-full min-h-[52px] px-4 py-3 rounded-[14px] bg-white/[0.045] hover:bg-white/[0.085] active:scale-[0.985] border border-white/[0.12] hover:border-[#00A9FF]/45 text-[#F1F5FF] font-semibold text-[14px] transition-[transform,background-color,border-color] duration-150 flex items-center justify-between gap-3 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF] cursor-pointer"
          >
            <span className="inline-flex items-center gap-3 min-w-0">
              <Mail className="w-[18px] h-[18px] text-[#00A9FF] shrink-0" aria-hidden="true" />
              <span className="truncate whitespace-nowrap">{p.continueWithEmail}</span>
            </span>

            {lastAuthMethod === 'email' && (
              <span
                data-testid="last-used-email"
                className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#20C997] whitespace-nowrap shrink-0"
              >
                <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{p.lastUsedLabel}</span>
              </span>
            )}
          </button>

          {/* Distinct Account Creation Entry */}
          <div className="pt-3 text-center text-[13px] text-[#9BB0D3]">
            <span>{p.noAccountPrompt} </span>
            <button
              type="button"
              onClick={() => onChangeViewMode('register')}
              className="font-semibold text-[#00A9FF] hover:text-white transition-colors duration-150 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF] rounded cursor-pointer"
            >
              {p.createAccountAction}
            </button>
          </div>
        </div>
      )}

      {/* ===================================================================
       * VIEW 2: EMAIL & PASSWORD LOGIN FORM
       * =================================================================== */}
      {viewMode === 'email_login' && (
        <form onSubmit={onEmailLogin} className="space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="block text-[12.5px] font-medium text-[#C5D5EE] mb-1.5"
            >
              {p.emailLabel}
            </label>
            <div className="relative">
              <input
                ref={initialInputRef}
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => onChangeEmail(e.target.value)}
                placeholder="voce@exemplo.com"
                className="w-full min-h-[48px] pl-10 pr-3.5 py-2.5 text-[14px] bg-[#050D20]/85 border border-white/[0.13] hover:border-white/[0.22] rounded-[13px] text-white placeholder:text-[#63789E] focus:outline-none focus:border-[#00A9FF] focus:ring-2 focus:ring-[#0866F5]/35 transition-colors duration-150"
              />
              <Mail
                className="w-4 h-4 text-[#7B92BA] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label
                htmlFor="login-password"
                className="block text-[12.5px] font-medium text-[#C5D5EE]"
              >
                {p.passwordLabel}
              </label>
              <button
                type="button"
                onClick={() => onChangeViewMode('forgot_password')}
                className="text-[12px] font-medium text-[#00A9FF] hover:text-white transition-colors duration-150 hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF] rounded cursor-pointer whitespace-nowrap"
              >
                {p.forgotPasswordLink}
              </button>
            </div>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => onChangePassword(e.target.value)}
                placeholder="••••••••"
                className="w-full min-h-[48px] pl-10 pr-12 py-2.5 text-[14px] bg-[#050D20]/85 border border-white/[0.13] hover:border-white/[0.22] rounded-[13px] text-white placeholder:text-[#63789E] focus:outline-none focus:border-[#00A9FF] focus:ring-2 focus:ring-[#0866F5]/35 transition-colors duration-150"
              />
              <Lock
                className="w-4 h-4 text-[#7B92BA] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <button
                type="button"
                onClick={onToggleShowPassword}
                aria-label={showPassword ? p.hidePasswordAria : p.showPasswordAria}
                className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center text-[#8EA6CE] hover:text-white rounded-xl transition-colors duration-150 cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {throttleRemaining > 0 && (
            <div className="px-3.5 py-2.5 rounded-[13px] bg-amber-500/12 border border-amber-400/35 text-xs text-amber-200 flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
              <span className="tabular-nums">
                {p.throttleWaitPrefix} {throttleRemaining}s {p.throttleWaitSuffix}
              </span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || throttleRemaining > 0}
            className="w-full min-h-[52px] py-3 px-4 rounded-[14px] bg-gradient-to-r from-[#0866F5] to-[#0095F0] hover:from-[#1873FF] hover:to-[#00A9FF] active:scale-[0.985] text-white font-semibold text-[14.5px] shadow-[0_12px_28px_-8px_rgba(8,102,245,0.6)] transition-[transform,background-color,box-shadow] duration-150 flex items-center justify-center gap-2 disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#07132B] cursor-pointer"
          >
            {loading && pendingMethod === 'email' ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <Lock className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{loading && pendingMethod === 'email' ? p.loggingIn : p.continueWithEmail}</span>
          </button>

          <div className="pt-1 flex flex-col items-center gap-2 text-[12.5px] text-[#9BB0D3]">
            <div>
              <span>{p.preferGooglePrompt} </span>
              <button
                type="button"
                disabled={loading}
                onClick={onGoogleSignIn}
                className="font-semibold text-white hover:text-[#00A9FF] transition-colors duration-150 underline-offset-4 hover:underline cursor-pointer"
              >
                {p.continueWithGoogle}
              </button>
            </div>
            <div>
              <span>{p.noAccountPrompt} </span>
              <button
                type="button"
                onClick={() => onChangeViewMode('register')}
                className="font-semibold text-[#00A9FF] hover:text-white transition-colors duration-150 underline-offset-4 hover:underline cursor-pointer"
              >
                {p.createAccountAction}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* ===================================================================
       * VIEW 3: DEDICATED ACCOUNT REGISTRATION FLOW
       * =================================================================== */}
      {viewMode === 'register' && (
        <form onSubmit={onRegister} className="space-y-3.5">
          <div>
            <label
              htmlFor="reg-name"
              className="block text-[12.5px] font-medium text-[#C5D5EE] mb-1.5"
            >
              {p.nameOrChannelOptional}
            </label>
            <div className="relative">
              <input
                ref={initialInputRef}
                id="reg-name"
                type="text"
                autoComplete="name"
                value={displayName}
                onChange={(e) => onChangeDisplayName(e.target.value)}
                placeholder={p.displayNamePlaceholder}
                className="w-full min-h-[48px] pl-10 pr-3.5 py-2.5 text-[14px] bg-[#050D20]/85 border border-white/[0.13] hover:border-white/[0.22] rounded-[13px] text-white placeholder:text-[#63789E] focus:outline-none focus:border-[#00A9FF] focus:ring-2 focus:ring-[#0866F5]/35 transition-colors duration-150"
              />
              <User
                className="w-4 h-4 text-[#7B92BA] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="reg-email"
              className="block text-[12.5px] font-medium text-[#C5D5EE] mb-1.5"
            >
              {p.emailLabel}
            </label>
            <div className="relative">
              <input
                id="reg-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => onChangeEmail(e.target.value)}
                placeholder="voce@exemplo.com"
                className="w-full min-h-[48px] pl-10 pr-3.5 py-2.5 text-[14px] bg-[#050D20]/85 border border-white/[0.13] hover:border-white/[0.22] rounded-[13px] text-white placeholder:text-[#63789E] focus:outline-none focus:border-[#00A9FF] focus:ring-2 focus:ring-[#0866F5]/35 transition-colors duration-150"
              />
              <Mail
                className="w-4 h-4 text-[#7B92BA] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="reg-password"
              className="block text-[12.5px] font-medium text-[#C5D5EE] mb-1.5"
            >
              {p.minCharsHint}
            </label>
            <div className="relative">
              <input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                value={password}
                onChange={(e) => onChangePassword(e.target.value)}
                placeholder="••••••••"
                className="w-full min-h-[48px] pl-10 pr-12 py-2.5 text-[14px] bg-[#050D20]/85 border border-white/[0.13] hover:border-white/[0.22] rounded-[13px] text-white placeholder:text-[#63789E] focus:outline-none focus:border-[#00A9FF] focus:ring-2 focus:ring-[#0866F5]/35 transition-colors duration-150"
              />
              <Lock
                className="w-4 h-4 text-[#7B92BA] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <button
                type="button"
                onClick={onToggleShowPassword}
                aria-label={showPassword ? p.hidePasswordAria : p.showPasswordAria}
                className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center text-[#8EA6CE] hover:text-white rounded-xl transition-colors duration-150 cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>

            {password.length > 0 && (
              <div className="mt-2 space-y-1.5">
                <div className="h-1.5 w-full bg-white/[0.08] rounded-full overflow-hidden flex">
                  <div
                    className={`h-full transition-[width,background-color] duration-200 ${
                      passEval.score === 0
                        ? 'w-1/4 bg-rose-500'
                        : passEval.score === 1
                          ? 'w-2/4 bg-amber-400'
                          : passEval.score === 2
                            ? 'w-3/4 bg-[#00A9FF]'
                            : 'w-full bg-[#20C997]'
                    }`}
                  />
                </div>
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span
                    className={`font-semibold shrink-0 ${
                      passEval.score === 0
                        ? 'text-rose-300'
                        : passEval.score === 1
                          ? 'text-amber-300'
                          : passEval.score === 2
                            ? 'text-[#00A9FF]'
                            : 'text-[#20C997]'
                    }`}
                  >
                    {passEval.label}
                  </span>
                  <span className="text-[#9BB0D3] text-right">{passEval.feedback}</span>
                </div>
              </div>
            )}
            <p className="text-[11px] text-[#7B92BA] mt-1.5">{p.passphraseHint}</p>
          </div>

          <div className="pt-0.5">
            <label
              htmlFor="reg-accept-terms-age"
              className="flex items-start gap-2.5 cursor-pointer text-[12px] text-[#A8BCDC] leading-relaxed"
            >
              <input
                id="reg-accept-terms-age"
                type="checkbox"
                checked={acceptedTermsAndAge}
                onChange={(e) => onChangeAcceptedTermsAndAge(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-white/25 accent-[#20C997] cursor-pointer shrink-0"
              />
              <span>
                {p.registerConsentPrefix}{' '}
                <button
                  type="button"
                  onClick={() => onOpenLegalTab?.('terms')}
                  className="text-[#00A9FF] hover:text-white underline underline-offset-2 font-medium cursor-pointer"
                >
                  {p.termsLabel}
                </button>{' '}
                {p.legalNoticeAnd}{' '}
                <button
                  type="button"
                  onClick={() => onOpenLegalTab?.('privacy')}
                  className="text-[#00A9FF] hover:text-white underline underline-offset-2 font-medium cursor-pointer"
                >
                  {p.privacyLabel}
                </button>
                . {p.registerConsentSuffix}
              </span>
            </label>
          </div>

          <button
            type="submit"
            disabled={
              loading ||
              !acceptedTermsAndAge ||
              (password.length > 0 && !passEval.isValid)
            }
            className="w-full min-h-[52px] py-3 px-4 rounded-[14px] bg-[#20C997] hover:bg-[#2AD7A4] active:scale-[0.985] text-[#050D20] font-bold text-[14.5px] shadow-[0_12px_28px_-8px_rgba(32,201,151,0.48)] transition-[transform,background-color,box-shadow] duration-150 flex items-center justify-center gap-2 disabled:opacity-45 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#20C997] focus-visible:ring-offset-2 focus-visible:ring-offset-[#07132B] cursor-pointer"
          >
            {loading && pendingMethod === 'email' ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <Check className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
            )}
            <span>{loading && pendingMethod === 'email' ? p.registering : p.createSecureAccount}</span>
          </button>

          <div className="pt-1 text-center text-[13px] text-[#9BB0D3]">
            <span>{p.hasAccountPrompt} </span>
            <button
              type="button"
              onClick={() => onChangeViewMode('method_select')}
              className="font-semibold text-[#00A9FF] hover:text-white transition-colors duration-150 underline-offset-4 hover:underline cursor-pointer"
            >
              {p.signInAction}
            </button>
          </div>
        </form>
      )}

      {/* ===================================================================
       * VIEW 4: PASSWORD RECOVERY FLOW
       * =================================================================== */}
      {viewMode === 'forgot_password' && (
        <form onSubmit={onForgotPassword} className="space-y-4">
          <p className="text-[12.5px] text-[#A8BCDC] leading-relaxed">
            {p.forgotHint}
          </p>

          <div>
            <label
              htmlFor="reset-email"
              className="block text-[12.5px] font-medium text-[#C5D5EE] mb-1.5"
            >
              {p.registeredEmailLabel}
            </label>
            <div className="relative">
              <input
                ref={initialInputRef}
                id="reset-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => onChangeEmail(e.target.value)}
                placeholder="voce@exemplo.com"
                className="w-full min-h-[48px] pl-10 pr-3.5 py-2.5 text-[14px] bg-[#050D20]/85 border border-white/[0.13] hover:border-white/[0.22] rounded-[13px] text-white placeholder:text-[#63789E] focus:outline-none focus:border-[#00A9FF] focus:ring-2 focus:ring-[#0866F5]/35 transition-colors duration-150"
              />
              <Mail
                className="w-4 h-4 text-[#7B92BA] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[52px] py-3 px-4 rounded-[14px] bg-gradient-to-r from-[#0866F5] to-[#0095F0] hover:from-[#1873FF] hover:to-[#00A9FF] active:scale-[0.985] text-white font-semibold text-[14.5px] shadow-[0_12px_28px_-8px_rgba(8,102,245,0.6)] transition-[transform,background-color,box-shadow] duration-150 flex items-center justify-center gap-2 disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF] cursor-pointer"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <KeyRound className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{loading ? p.sending : p.sendRecoveryLink}</span>
          </button>
        </form>
      )}

      {/* Quiet Legal & Trust Footer */}
      <div className="mt-6 pt-4 border-t border-white/[0.08] space-y-2.5 text-center">
        {viewMode !== 'register' && onOpenLegalTab && (
          <p className="text-[11.5px] leading-relaxed text-[#7B92BA]">
            {p.legalNoticePrefix}{' '}
            <button
              type="button"
              onClick={() => onOpenLegalTab('terms')}
              className="text-[#A8C4F0] hover:text-white underline underline-offset-2 transition-colors cursor-pointer"
            >
              {p.termsLabel}
            </button>{' '}
            {p.legalNoticeAnd}{' '}
            <button
              type="button"
              onClick={() => onOpenLegalTab('privacy')}
              className="text-[#A8C4F0] hover:text-white underline underline-offset-2 transition-colors cursor-pointer"
            >
              {p.privacyLabel}
            </button>
            .
          </p>
        )}

        <div className="inline-flex items-center justify-center gap-1.5 text-[11px] text-[#6F86AE]">
          <ShieldCheck className="w-3.5 h-3.5 text-[#20C997] shrink-0" aria-hidden="true" />
          <span>{p.firebaseSecurityNote}</span>
        </div>
      </div>
    </div>
  );
};
