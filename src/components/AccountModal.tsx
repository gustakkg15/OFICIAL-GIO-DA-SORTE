import React, { useState, useEffect, useRef, useMemo } from 'react';
import { OverlayPortal } from './ui/OverlayPortal';
import {
  X,
  User,
  Lock,
  Mail,
  Eye,
  EyeOff,
  LogOut,
  Cloud,
  RefreshCw,
  ShieldCheck,
  ShieldAlert,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  ArrowLeft,
  Clock,
  Sparkles,
  Check,
  Sliders,
  Copy,
  Users,
  Coins,
  Trophy,
  Volume2,
  VolumeX,
  Globe,
  Gauge,
  Ticket,
  Disc,
  HardDrive,
  Download,
  Trash2,
  Cookie,
  FileText,
} from 'lucide-react';
import {
  auth,
  googleProvider,
  signInWithPopup,
  signOut,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  updateProfile,
  updatePassword,
  reauthenticateWithCredential,
  EmailAuthProvider,
  User as FirebaseUser,
} from '../firebase';
import { RaffleSettings, Participant, Winner } from '../types';
import {
  evaluatePassphrase,
  getGenericAuthErrorMessage,
  getThrottleState,
  recordFailedAttempt,
  resetThrottleState,
} from '../utils/authSecurity';
import { useLanguage } from '../i18n/LanguageContext';
import { LanguageSelector } from './ui/LanguageSelector';
import { LegalTabId } from './LegalDocsModal';
import {
  deleteAuthenticatedAccountAndData,
  exportUserPrivacyData,
} from '../utils/privacyConsent';

interface AccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: FirebaseUser | null;
  syncStatus: 'synced' | 'saving' | 'offline' | 'error';
  onSaveToCloud: () => Promise<void>;
  onLoadFromCloud: () => Promise<void>;
  settings: RaffleSettings;
  participants: Participant[];
  winners: Winner[];
  signOutRequestSeq?: number;
  onUpdateSettings?: (patch: Partial<RaffleSettings>) => void;
  soundEnabled?: boolean;
  onToggleSound?: () => void;
  onOpenLegalTab?: (tab: LegalTabId) => void;
  onOpenCookieSettings?: () => void;
}

type AuthViewMode = 'login' | 'register' | 'forgot_password';
type ProfileTab = 'overview' | 'preferences' | 'security';
type GuestTab = 'auth' | 'preferences';

export const AccountModal: React.FC<AccountModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  syncStatus,
  onSaveToCloud,
  onLoadFromCloud,
  settings,
  participants,
  winners,
  signOutRequestSeq = 0,
  onUpdateSettings,
  soundEnabled = true,
  onToggleSound,
  onOpenLegalTab,
  onOpenCookieSettings,
}) => {
  const { locale, t, formatNumber } = useLanguage();
  const p = t.profile;

  const [viewMode, setViewMode] = useState<AuthViewMode>('login');
  const [profileTab, setProfileTab] = useState<ProfileTab>('overview');
  const [guestTab, setGuestTab] = useState<GuestTab>('auth');

  // Auth Form Fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedTermsAndAge, setAcceptedTermsAndAge] = useState(false);

  // Logged-in Profile Identity Editor
  const [profileDisplayName, setProfileDisplayName] = useState('');
  const [organizerBrand, setOrganizerBrand] = useState('');
  const [copiedUid, setCopiedUid] = useState(false);

  // Sensitive Step-Up Action State (Password Change & LGPD Rights)
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [isExportingPrivacy, setIsExportingPrivacy] = useState(false);
  const [showDeleteAccountConfirm, setShowDeleteAccountConfirm] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletePasswordInput, setDeletePasswordInput] = useState('');
  const [deleteReauthProvider, setDeleteReauthProvider] = useState<'password' | 'google' | null>(null);

  // Operation States
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Protected Logout States & Concurrency Guards (P3-AUD2-01)
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [logoutWarningMsg, setLogoutWarningMsg] = useState<string | null>(null);
  const isSigningOutRef = useRef<boolean>(false);
  const logoutAttemptSeqRef = useRef<number>(0);
  const isOpenRef = useRef<boolean>(isOpen);
  isOpenRef.current = isOpen;
  const syncStatusRef = useRef<'synced' | 'saving' | 'offline' | 'error'>(syncStatus);
  syncStatusRef.current = syncStatus;
  const currentUserUidRef = useRef<string | null>(currentUser?.uid ?? null);
  currentUserUidRef.current = currentUser?.uid ?? null;
  const inFlightSavePromiseRef = useRef<Promise<void> | null>(null);
  const syncTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const syncCommitListenersRef = useRef<Set<(status: 'synced' | 'saving' | 'offline' | 'error') => void>>(new Set());

  // Rate Limiting / Throttle Countdown
  const [throttleRemaining, setThrottleRemaining] = useState<number>(0);

  const initialInputRef = useRef<HTMLInputElement>(null);
  const dialogContainerRef = useRef<HTMLDivElement>(null);
  const handledSignOutSeqRef = useRef<number>(signOutRequestSeq);

  const totalCoins = useMemo(
    () => participants.reduce((acc, item) => acc + (Number.isFinite(item.coins) ? Math.max(0, item.coins) : 0), 0),
    [participants]
  );

  // Sync editable profile inputs when opening or user changes
  useEffect(() => {
    if (!isOpen) return;
    setProfileDisplayName(currentUser?.displayName || '');
    setOrganizerBrand(settings.organizerName || '');
  }, [isOpen, currentUser?.displayName, currentUser?.uid, settings.organizerName]);

  const clearSyncTimeout = () => {
    if (syncTimeoutRef.current !== null) {
      clearTimeout(syncTimeoutRef.current);
      syncTimeoutRef.current = null;
    }
  };

  // Notify any waiting pre-logout sync observer when React commits a syncStatus update
  useEffect(() => {
    syncStatusRef.current = syncStatus;
    if (syncCommitListenersRef.current.size > 0) {
      for (const listener of Array.from(syncCommitListenersRef.current)) {
        listener(syncStatus);
      }
    }
  }, [syncStatus]);

  // Reset transient logout confirmation if modal closes or user identity changes
  useEffect(() => {
    if (!isOpen) {
      logoutAttemptSeqRef.current += 1;
      isSigningOutRef.current = false;
      clearSyncTimeout();
      syncCommitListenersRef.current.clear();
      setShowLogoutConfirm(false);
      setLogoutWarningMsg(null);
      setShowDeleteAccountConfirm(false);
      setDeleteConfirmText('');
      setDeletePasswordInput('');
      setDeleteReauthProvider(null);
      setLoading(false);
    }
  }, [isOpen]);

  useEffect(() => {
    logoutAttemptSeqRef.current += 1;
    isSigningOutRef.current = false;
    clearSyncTimeout();
    syncCommitListenersRef.current.clear();
    setShowLogoutConfirm(false);
    setLogoutWarningMsg(null);
  }, [currentUser?.uid]);

  useEffect(() => {
    return () => {
      isOpenRef.current = false;
      logoutAttemptSeqRef.current += 1;
      isSigningOutRef.current = false;
      clearSyncTimeout();
      syncCommitListenersRef.current.clear();
    };
  }, []);

  // Check rate limit on mount and run timer
  useEffect(() => {
    if (!isOpen) return;

    const checkThrottle = () => {
      const state = getThrottleState();
      setThrottleRemaining(state.isThrottled ? state.remainingSeconds : 0);
    };

    checkThrottle();
    const timer = setInterval(() => {
      setThrottleRemaining((prev) => {
        if (prev <= 1) return 0;
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isOpen]);

  // Clear messages & focus on view switch
  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      setSuccessMsg(null);
      setTimeout(() => {
        initialInputRef.current?.focus();
      }, 50);
    }
  }, [isOpen, viewMode, currentUser, profileTab, guestTab]);

  // Close on ESC key + focus trap
  useEffect(() => {
    if (!isOpen) return;
    const previousFocused = document.activeElement as HTMLElement | null;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'Tab' && dialogContainerRef.current) {
        const focusables = Array.from(
          dialogContainerRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => el.offsetParent !== null);
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (previousFocused && typeof previousFocused.focus === 'function') {
        previousFocused.focus();
      }
    };
  }, [isOpen, onClose]);

  const clearForm = () => {
    setPassword('');
    setCurrentPassword('');
    setNewPassword('');
    setConfirmNewPassword('');
    setAcceptedTermsAndAge(false);
  };

  // Update Firebase Display Name + Organizer Name
  const handleSaveProfileIdentity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;

    const cleanDisplay = profileDisplayName.trim();
    const cleanOrg = organizerBrand.trim();

    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      if (cleanDisplay && cleanDisplay !== (currentUser.displayName || '')) {
        await updateProfile(currentUser, { displayName: cleanDisplay });
      }
      if (onUpdateSettings && cleanOrg !== (settings.organizerName || '')) {
        onUpdateSettings({ organizerName: cleanOrg || cleanDisplay || 'Sorteador Oficial' });
      }
      setSuccessMsg(p.profileUpdatedSuccess);
      setTimeout(() => setSuccessMsg(null), 3200);
    } catch {
      setErrorMsg(p.profileUpdateError);
    } finally {
      setLoading(false);
    }
  };

  const handleCopyUid = () => {
    if (!currentUser?.uid) return;
    navigator.clipboard.writeText(currentUser.uid).then(() => {
      setCopiedUid(true);
      setTimeout(() => setCopiedUid(false), 2000);
    });
  };

  // 1. Login with Email & Password
  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (throttleRemaining > 0) return;

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setErrorMsg('Preencha seu e-mail e sua senha.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      await signInWithEmailAndPassword(auth, cleanEmail, password);
      resetThrottleState();
      clearForm();
      setSuccessMsg('Login efetuado com sucesso!');
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err) {
      const throttle = recordFailedAttempt();
      if (throttle.isThrottled) {
        setThrottleRemaining(throttle.remainingSeconds);
      }
      const genericMsg = getGenericAuthErrorMessage(err, 'login');
      setErrorMsg(genericMsg);
    } finally {
      setLoading(false);
      setPassword('');
    }
  };

  // 2. Register Account with Email & Password
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    const cleanName = displayName.trim();

    if (!cleanEmail) {
      setErrorMsg('Informe um endereço de e-mail válido.');
      return;
    }

    if (!acceptedTermsAndAge) {
      setErrorMsg(
        'Confirme que você possui 18 anos ou mais (ou autorização dos responsáveis legais) e concorda com os Termos de Uso e Política de Privacidade.'
      );
      return;
    }

    const passEval = evaluatePassphrase(password);
    if (!passEval.isValid) {
      setErrorMsg(passEval.feedback);
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const credential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      if (cleanName && credential.user) {
        await updateProfile(credential.user, { displayName: cleanName });
      }
      if (credential.user) {
        try {
          await sendEmailVerification(credential.user);
        } catch {
          // Non-blocking notice
        }
      }
      resetThrottleState();
      clearForm();
      setSuccessMsg('Conta criada com sucesso! Um link de verificação foi enviado para o seu e-mail.');
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err) {
      const genericMsg = getGenericAuthErrorMessage(err, 'register');
      setErrorMsg(genericMsg);
    } finally {
      setLoading(false);
      setPassword('');
    }
  };

  // 3. Request Password Reset Link (Anti-Enumeration Compliant)
  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();

    if (!cleanEmail) {
      setErrorMsg('Informe o e-mail cadastrado para enviarmos as instruções.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      setSuccessMsg(
        'Se houver uma conta associada a este e-mail, as instruções de redefinição foram enviadas para a sua caixa de entrada. Verifique também a pasta de spam.'
      );
    } catch (err) {
      const msg = getGenericAuthErrorMessage(err, 'reset');
      setSuccessMsg(msg || 'Instruções enviadas com sucesso.');
    } finally {
      setLoading(false);
    }
  };

  // 4. Google OAuth Sign-In
  const handleGoogleSignIn = async () => {
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      await signInWithPopup(auth, googleProvider);
      resetThrottleState();
      setSuccessMsg('Conectado via Google com sucesso!');
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err) {
      const genericMsg = getGenericAuthErrorMessage(err, 'login');
      if (genericMsg) setErrorMsg(genericMsg);
    } finally {
      setLoading(false);
    }
  };

  // 5. Protected Sign Out (P3-AUD2-01)
  const executeFinalSignOut = async (targetUid: string, attemptSeq: number) => {
    if (
      attemptSeq !== logoutAttemptSeqRef.current ||
      !isOpenRef.current ||
      currentUserUidRef.current !== targetUid ||
      auth.currentUser?.uid !== targetUid
    ) {
      isSigningOutRef.current = false;
      setLoading(false);
      return;
    }

    isSigningOutRef.current = true;
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      await signOut(auth);
      clearForm();
      setShowChangePassword(false);
      setShowLogoutConfirm(false);
      setLogoutWarningMsg(null);
      setSuccessMsg('Você desconectou da sua conta com segurança. Os dados locais da sessão foram limpos deste navegador.');
      setTimeout(() => setSuccessMsg(null), 3500);
    } catch {
      if (attemptSeq === logoutAttemptSeqRef.current && isOpenRef.current) {
        setErrorMsg('Não foi possível encerrar a sessão no momento.');
      }
    } finally {
      isSigningOutRef.current = false;
      if (isOpenRef.current) {
        setLoading(false);
      }
    }
  };

  const attemptCloudSyncBeforeLogout = async (
    targetUid: string,
    attemptSeq: number
  ): Promise<{ confirmed: boolean; reason?: string }> => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return {
        confirmed: false,
        reason:
          'Você está sem conexão com a internet. Não foi possível sincronizar suas alterações antes de sair.',
      };
    }

    let sawSyncedCommit = false;
    let sawErrorCommit = false;
    const commitListener = (nextStatus: 'synced' | 'saving' | 'offline' | 'error') => {
      if (nextStatus === 'synced') sawSyncedCommit = true;
      if (nextStatus === 'error' || nextStatus === 'offline') sawErrorCommit = true;
    };
    syncCommitListenersRef.current.add(commitListener);

    try {
      let activeSavePromise = inFlightSavePromiseRef.current;
      if (!activeSavePromise) {
        const started = onSaveToCloud();
        const tracked = Promise.resolve(started).finally(() => {
          if (inFlightSavePromiseRef.current === tracked) {
            inFlightSavePromiseRef.current = null;
          }
        });
        inFlightSavePromiseRef.current = tracked;
        activeSavePromise = tracked;
      }

      clearSyncTimeout();
      const raceResult = await Promise.race<'completed' | 'timeout'>([
        activeSavePromise.then(() => 'completed' as const),
        new Promise<'timeout'>((resolve) => {
          syncTimeoutRef.current = setTimeout(() => {
            syncTimeoutRef.current = null;
            resolve('timeout');
          }, 4500);
        }),
      ]);
      clearSyncTimeout();

      if (
        attemptSeq !== logoutAttemptSeqRef.current ||
        !isOpenRef.current ||
        currentUserUidRef.current !== targetUid ||
        auth.currentUser?.uid !== targetUid
      ) {
        return { confirmed: false };
      }

      if (raceResult === 'timeout') {
        return {
          confirmed: false,
          reason:
            'A sincronização com a nuvem demorou mais do que o esperado. Escolha se deseja tentar novamente, cancelar ou sair descartando alterações não salvas.',
        };
      }

      if (!sawSyncedCommit && !sawErrorCommit && syncStatusRef.current !== 'synced') {
        await new Promise<void>((resolve) => {
          let settled = false;
          const finish = () => {
            if (!settled) {
              settled = true;
              syncCommitListenersRef.current.delete(onCommit);
              resolve();
            }
          };
          const onCommit = (st: 'synced' | 'saving' | 'offline' | 'error') => {
            if (st === 'synced' || st === 'error' || st === 'offline') {
              finish();
            }
          };
          syncCommitListenersRef.current.add(onCommit);
          setTimeout(finish, 180);
        });
      }

      if (
        attemptSeq !== logoutAttemptSeqRef.current ||
        !isOpenRef.current ||
        currentUserUidRef.current !== targetUid ||
        auth.currentUser?.uid !== targetUid
      ) {
        return { confirmed: false };
      }

      const isTrulySynced =
        !sawErrorCommit && (sawSyncedCommit || syncStatusRef.current === 'synced') && syncStatusRef.current === 'synced';

      if (!isTrulySynced) {
        return {
          confirmed: false,
          reason:
            'Não foi possível confirmar a sincronização das suas alterações na nuvem. Se você sair agora, alterações locais não sincronizadas serão descartadas.',
        };
      }

      return { confirmed: true };
    } catch {
      clearSyncTimeout();
      return {
        confirmed: false,
        reason:
          'Falha ao sincronizar suas alterações na nuvem. Se você sair agora, os dados locais não salvos serão perdidos.',
      };
    } finally {
      syncCommitListenersRef.current.delete(commitListener);
    }
  };

  const handleSignOut = async () => {
    if (isSigningOutRef.current || loading || !currentUser) return;

    const targetUid = currentUser.uid;
    const attemptSeq = ++logoutAttemptSeqRef.current;
    const isBrowserOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
    const currentSyncStatus = syncStatusRef.current;

    setErrorMsg(null);
    setSuccessMsg(null);

    if (
      isBrowserOffline ||
      currentSyncStatus === 'saving' ||
      currentSyncStatus === 'offline' ||
      currentSyncStatus === 'error' ||
      inFlightSavePromiseRef.current !== null
    ) {
      setProfileTab('security');
      setShowLogoutConfirm(true);
      if (isBrowserOffline || currentSyncStatus === 'offline') {
        setLogoutWarningMsg(
          'Você está offline. Existem alterações potencialmente não sincronizadas na nuvem que podem ser perdidas se você sair agora.'
        );
      } else if (currentSyncStatus === 'saving' || inFlightSavePromiseRef.current !== null) {
        setLogoutWarningMsg(
          'Existem alterações sendo salvas na nuvem neste momento (sincronização pendente). Se você sair agora, dados ainda não sincronizados poderão ser perdidos.'
        );
      } else {
        setLogoutWarningMsg(
          'A sincronização com a nuvem está com erro pendente. Se você sair agora, alterações potencialmente não sincronizadas serão perdidas.'
        );
      }
      return;
    }

    await executeFinalSignOut(targetUid, attemptSeq);
  };

  const handleRetrySyncAndSignOut = async () => {
    if (isSigningOutRef.current || loading || !currentUser) return;

    const targetUid = currentUser.uid;
    const attemptSeq = ++logoutAttemptSeqRef.current;

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setLogoutWarningMsg(
        'Seu navegador continua sem conexão com a internet. Conecte-se para sincronizar ou escolha cancelar/sair mesmo assim.'
      );
      return;
    }

    isSigningOutRef.current = true;
    setLoading(true);
    setErrorMsg(null);

    const syncOutcome = await attemptCloudSyncBeforeLogout(targetUid, attemptSeq);

    if (
      attemptSeq !== logoutAttemptSeqRef.current ||
      !isOpenRef.current ||
      currentUserUidRef.current !== targetUid ||
      auth.currentUser?.uid !== targetUid
    ) {
      isSigningOutRef.current = false;
      if (isOpenRef.current) setLoading(false);
      return;
    }

    if (syncOutcome.confirmed) {
      await executeFinalSignOut(targetUid, attemptSeq);
    } else {
      isSigningOutRef.current = false;
      setLoading(false);
      setShowLogoutConfirm(true);
      setLogoutWarningMsg(
        syncOutcome.reason ||
          'A tentativa de sincronização falhou novamente. Você pode cancelar o logout ou sair descartando as alterações locais.'
      );
    }
  };

  // Trigger protected sign-out automatically if requested from Sidebar/MobileDrawer
  useEffect(() => {
    if (isOpen && signOutRequestSeq > handledSignOutSeqRef.current) {
      handledSignOutSeqRef.current = signOutRequestSeq;
      if (currentUser) {
        setProfileTab('security');
        handleSignOut();
      }
    }
  });

  const handleCancelSignOut = () => {
    logoutAttemptSeqRef.current += 1;
    isSigningOutRef.current = false;
    clearSyncTimeout();
    setLoading(false);
    setShowLogoutConfirm(false);
    setLogoutWarningMsg(null);
  };

  const handleForceSignOut = async () => {
    if (isSigningOutRef.current || !currentUser) return;
    const targetUid = currentUser.uid;
    const attemptSeq = ++logoutAttemptSeqRef.current;
    clearSyncTimeout();
    await executeFinalSignOut(targetUid, attemptSeq);
  };

  // 6. Sensitive Step-Up Operation: Change Password with Current Password Re-Auth
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !currentUser.email) return;

    if (!currentPassword) {
      setErrorMsg('Digite sua senha atual para autorizar esta alteração sensível.');
      return;
    }

    const passEval = evaluatePassphrase(newPassword);
    if (!passEval.isValid) {
      setErrorMsg(`Nova senha inválida: ${passEval.feedback}`);
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setErrorMsg('A confirmação não coincide com a nova senha.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const credential = EmailAuthProvider.credential(currentUser.email, currentPassword);
      await reauthenticateWithCredential(currentUser, credential);
      await updatePassword(currentUser, newPassword);

      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setShowChangePassword(false);
      setSuccessMsg('Senha atualizada com sucesso! Todas as sessões anteriores foram invalidadas.');
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err) {
      const genericMsg = getGenericAuthErrorMessage(err, 'sensitive');
      setErrorMsg(genericMsg);
    } finally {
      setLoading(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
    }
  };

  // 7. Send Verification Email
  const handleSendVerificationEmail = async () => {
    if (!currentUser) return;
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      await sendEmailVerification(currentUser);
      setSuccessMsg('E-mail de confirmação enviado! Verifique sua caixa de entrada.');
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err) {
      const genericMsg = getGenericAuthErrorMessage(err, 'sensitive');
      setErrorMsg(genericMsg);
    } finally {
      setLoading(false);
    }
  };

  // 8. Manual Cloud Sync Actions
  const handleManualSave = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      await onSaveToCloud();
      setSuccessMsg('Todos os participantes e configurações foram salvos na sua conta na nuvem!');
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch {
      setErrorMsg('Não foi possível salvar na nuvem neste momento.');
    } finally {
      setLoading(false);
    }
  };

  const handleManualLoad = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      await onLoadFromCloud();
      setSuccessMsg('Dados sincronizados da nuvem com sucesso!');
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch {
      setErrorMsg('Nenhum dado encontrado na sua conta na nuvem.');
    } finally {
      setLoading(false);
    }
  };

  // 9. LGPD Data Portability Export (JSON)
  const handleExportPrivacyData = async () => {
    setIsExportingPrivacy(true);
    setErrorMsg(null);
    try {
      const bundle = await exportUserPrivacyData(currentUser);
      const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `gio-da-sorte-meus-dados-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setSuccessMsg('Seus dados pessoais e de sorteios foram exportados em formato JSON.');
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch {
      setErrorMsg('Não foi possível exportar seus dados neste momento.');
    } finally {
      setIsExportingPrivacy(false);
    }
  };

  // 10. LGPD Account & Cloud Data Deletion (with Reauth)
  const handleConfirmDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    if (deleteConfirmText.trim().toUpperCase() !== 'EXCLUIR') {
      setErrorMsg('Digite EXCLUIR em letras maiúsculas para confirmar a exclusão definitiva da conta.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await deleteAuthenticatedAccountAndData(currentUser, {
        currentPassword: deletePasswordInput || undefined,
        useGoogleReauth: deleteReauthProvider === 'google',
      });

      if (res.requiresReauth) {
        setDeleteReauthProvider(res.provider || 'password');
        setErrorMsg(res.error || 'Confirme sua identidade novamente antes de excluir a conta.');
        return;
      }

      if (!res.ok) {
        setErrorMsg(res.error || 'Não foi possível concluir a exclusão da conta.');
        return;
      }

      setShowDeleteAccountConfirm(false);
      setDeleteConfirmText('');
      setDeletePasswordInput('');
      setDeleteReauthProvider(null);
      const auditNote =
        res.retainedAuditNotes.length > 0 ? ` Observação: ${res.retainedAuditNotes.join(' ')}` : '';
      setSuccessMsg(
        `Conta e dados locais/nuvem excluídos com sucesso (${res.deletedCloudDocs} registro(s) removidos).${auditNote}`
      );
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const registrationPassEvaluation = evaluatePassphrase(password);
  const userNameDisplay = currentUser?.displayName?.trim() || t.common.organizerFallback;
  const userInitials = userNameDisplay
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('') || 'GS';

  const formatMetaDate = (rawDate?: string) => {
    if (!rawDate) return '—';
    try {
      return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(rawDate));
    } catch {
      return rawDate;
    }
  };

  const isGoogleProvider = currentUser?.providerData?.some((pd) => pd.providerId === 'google.com');
  const syncLabel = !currentUser
    ? t.common.localMode
    : syncStatus === 'saving'
    ? t.common.savingChanges
    : syncStatus === 'offline'
    ? t.common.offline
    : syncStatus === 'error'
    ? t.common.syncError
    : t.common.synced;

  // Shared Preferences Section (available to BOTH logged-in users and Local Mode guests)
  const renderPreferencesPanel = () => (
    <div className="space-y-5">
      {/* Language Selector Block */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2">
          <Globe className="w-4 h-4 text-[#7CA0FF] shrink-0" aria-hidden="true" />
          <div>
            <h3 className="text-sm font-bold text-gio-text-primary">{p.prefLanguageTitle}</h3>
            <p className="text-xs text-gio-text-secondary">{p.prefLanguageDesc}</p>
          </div>
        </div>
        <LanguageSelector variant="segmented" />
      </div>

      <div className="border-t border-gio-border pt-4 space-y-4">
        {/* Audio Toggle */}
        {onToggleSound && (
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="text-sm font-bold text-gio-text-primary">{p.prefAudioTitle}</div>
              <p className="text-xs text-gio-text-secondary">{p.prefAudioDesc}</p>
            </div>
            <button
              type="button"
              onClick={onToggleSound}
              className={`min-h-[42px] px-4 rounded-full text-xs font-bold inline-flex items-center gap-2 border gio-transition cursor-pointer shrink-0 whitespace-nowrap ${
                soundEnabled
                  ? 'bg-[#018D3E]/25 border-[#35D07F]/55 text-[#35D07F]'
                  : 'bg-gio-bg-deep border-gio-border text-gio-text-secondary hover:text-white'
              }`}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              <span>{soundEnabled ? p.prefAudioEnabled : p.prefAudioMuted}</span>
            </button>
          </div>
        )}

        {/* Draw Animation Speed */}
        {onUpdateSettings && (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Gauge className="w-4 h-4 text-[#7CA0FF] shrink-0" aria-hidden="true" />
              <div>
                <div className="text-sm font-bold text-gio-text-primary">{p.prefDrawSpeedTitle}</div>
                <p className="text-xs text-gio-text-secondary">{p.prefDrawSpeedDesc}</p>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[
                { ms: 1500, label: p.speedFast },
                { ms: 3000, label: p.speedStandard },
                { ms: 5000, label: p.speedSuspense },
              ].map((opt) => {
                const active = (settings.spinDuration || 3000) === opt.ms;
                return (
                  <button
                    key={opt.ms}
                    type="button"
                    onClick={() => onUpdateSettings({ spinDuration: opt.ms })}
                    className={`min-h-[42px] px-2.5 py-2 rounded-xl text-xs font-bold border gio-transition cursor-pointer ${
                      active
                        ? 'gio-btn-nav-active text-white'
                        : 'bg-gio-bg-deep border-gio-border text-gio-text-secondary hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Default Draw Visual Mode */}
        {onUpdateSettings && (
          <div className="space-y-2">
            <div>
              <div className="text-sm font-bold text-gio-text-primary">{p.prefDrawModeTitle}</div>
              <p className="text-xs text-gio-text-secondary">{p.prefDrawModeDesc}</p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onUpdateSettings({ drawMode: 'drum' })}
                className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-bold border flex items-center justify-center gap-2 gio-transition cursor-pointer ${
                  settings.drawMode !== 'wheel'
                    ? 'gio-btn-nav-active text-white'
                    : 'bg-gio-bg-deep border-gio-border text-gio-text-secondary hover:text-white'
                }`}
              >
                <Ticket className="w-4 h-4 shrink-0" />
                <span>{t.draw.blueTicket}</span>
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ drawMode: 'wheel' })}
                className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-bold border flex items-center justify-center gap-2 gio-transition cursor-pointer ${
                  settings.drawMode === 'wheel'
                    ? 'gio-btn-nav-active text-white'
                    : 'bg-gio-bg-deep border-gio-border text-gio-text-secondary hover:text-white'
                }`}
              >
                <Disc className="w-4 h-4 shrink-0" />
                <span>{t.draw.fortuneWheel}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <OverlayPortal isOpen={isOpen}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="account-modal-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        className="fixed inset-0 z-[100] gio-min-h-dvh bg-[#050D20]/84 backdrop-blur-md flex items-start justify-center p-3 sm:p-4 overflow-y-auto"
      >
        <div
          ref={dialogContainerRef}
          className={`gio-surface-modal border gio-border-modal gio-concentric-lg w-full ${
            currentUser ? 'max-w-2xl' : 'max-w-lg'
          } p-5 sm:p-6 shadow-[var(--gio-shadow-lg)] space-y-5 animate-gio-modal my-auto`}
        >
        {/* Header */}
        <div className="flex items-center justify-between pb-3.5 border-b border-gio-border">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 gio-concentric-inner bg-[#0131CD]/25 text-[#7CA0FF] flex items-center justify-center border border-[#3B7CEB]/45 shrink-0">
              {currentUser ? <User className="w-5 h-5" /> : <ShieldCheck className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <h2
                id="account-modal-title"
                className="font-display font-bold text-base sm:text-lg text-gio-text-primary truncate"
              >
                {currentUser
                  ? p.modalTitleLoggedIn
                  : guestTab === 'preferences'
                  ? p.tabPreferences
                  : viewMode === 'login'
                  ? p.modalTitleLogin
                  : viewMode === 'register'
                  ? p.modalTitleRegister
                  : p.modalTitleForgot}
              </h2>
              <span className="text-xs text-gio-text-secondary block truncate">
                {currentUser ? p.modalSubtitleLoggedIn : p.modalSubtitleGuest}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-gio-text-secondary hover:text-gio-text-primary rounded-xl transition hover:bg-gio-surface-elevated focus:outline-none focus:ring-2 focus:ring-[#7CA0FF] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Global Feedback Messages */}
        {successMsg && (
          <div
            role="status"
            aria-live="polite"
            className="p-3 bg-[#018D3E]/15 border border-[#018D3E]/40 rounded-xl text-xs text-[#2CE07A] flex items-start gap-2.5"
          >
            <CheckCircle2 className="w-4 h-4 text-[#2CE07A] shrink-0 mt-0.5" />
            <span className="leading-relaxed font-medium">{successMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            aria-live="assertive"
            className="p-3 bg-rose-500/15 border border-rose-500/35 rounded-xl text-xs text-rose-300 flex items-start gap-2.5"
          >
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span className="leading-relaxed font-medium">{errorMsg}</span>
          </div>
        )}

        {/* =================================================================
         * LOGGED-IN USER PROFILE HUB
         * ================================================================= */}
        {currentUser ? (
          <div className="space-y-5">
            {/* Profile Hero Banner */}
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0D1E46] via-[#0B1733] to-[#08132B] border border-[#3461B8]/45 p-4 sm:p-5">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-10 -top-10 w-44 h-44 rounded-full bg-[#0866F5]/20 blur-3xl"
              />
              <div className="relative z-10 flex flex-col sm:flex-row sm:items-center gap-4">
                {/* Avatar */}
                <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-[#0866F5] to-[#0131CD] border-2 border-[#7CA0FF]/60 shadow-[0_0_24px_rgba(8,102,245,0.4)] flex items-center justify-center text-white font-display font-black text-xl shrink-0 overflow-hidden">
                  {currentUser.photoURL ? (
                    <img
                      src={currentUser.photoURL}
                      alt={userNameDisplay}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>{userInitials}</span>
                  )}
                </div>

                {/* Identity & Metadata */}
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display font-extrabold text-lg text-white truncate">
                      {userNameDisplay}
                    </h3>
                    {currentUser.emailVerified ? (
                      <span className="inline-flex items-center gap-1 text-[11px] text-[#35D07F] font-semibold">
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{p.emailVerified}</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={handleSendVerificationEmail}
                        disabled={loading}
                        className="inline-flex items-center gap-1 text-[11px] text-amber-300 hover:text-amber-200 font-semibold underline underline-offset-2 cursor-pointer"
                      >
                        <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{p.verifyEmail}</span>
                      </button>
                    )}
                  </div>
                  <div className="text-xs text-[#C8D8F0] truncate">{currentUser.email}</div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#8DA8D6] pt-0.5">
                    <span>
                      {p.memberSince}: <strong className="text-[#D6E4FA]">{formatMetaDate(currentUser.metadata.creationTime)}</strong>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {p.authProviderLabel}:{' '}
                      <strong className="text-[#D6E4FA]">
                        {isGoogleProvider ? p.providerGoogle : p.providerEmail}
                      </strong>
                    </span>
                  </div>
                </div>
              </div>

              {/* Real Activity KPI Strip */}
              <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-4 pt-4 border-t border-white/10">
                <div className="space-y-0.5 min-w-0">
                  <div className="text-[10.5px] font-semibold text-[#8DA8D6] flex items-center gap-1 min-w-0">
                    <Users className="w-3 h-3 text-[#7CA0FF] shrink-0" aria-hidden="true" />
                    <span className="truncate">{p.statParticipants}</span>
                  </div>
                  <div className="font-mono font-bold text-base text-white tabular-nums truncate">
                    {formatNumber(participants.length)}
                  </div>
                </div>
                <div className="space-y-0.5 min-w-0">
                  <div className="text-[10.5px] font-semibold text-[#8DA8D6] flex items-center gap-1 min-w-0">
                    <Coins className="w-3 h-3 text-[#FCD34D] shrink-0" aria-hidden="true" />
                    <span className="truncate">{p.statCoins}</span>
                  </div>
                  <div className="font-mono font-bold text-base text-white tabular-nums truncate">
                    {formatNumber(totalCoins)}
                  </div>
                </div>
                <div className="space-y-0.5 min-w-0">
                  <div className="text-[10.5px] font-semibold text-[#8DA8D6] flex items-center gap-1 min-w-0">
                    <Trophy className="w-3 h-3 text-[#35D07F] shrink-0" aria-hidden="true" />
                    <span className="truncate">{p.statWinners}</span>
                  </div>
                  <div className="font-mono font-bold text-base text-white tabular-nums truncate">
                    {formatNumber(winners.length)}
                  </div>
                </div>
                <div className="space-y-0.5 min-w-0">
                  <div className="text-[10.5px] font-semibold text-[#8DA8D6] flex items-center gap-1 min-w-0">
                    <Cloud className="w-3 h-3 text-[#38BDF8] shrink-0" aria-hidden="true" />
                    <span className="truncate">{p.statSync}</span>
                  </div>
                  <div className="text-xs font-bold text-[#35D07F] truncate pt-0.5">{syncLabel}</div>
                </div>
              </div>
            </div>

            {/* 3-Tab Profile Navigation */}
            <div
              role="tablist"
              aria-label={p.modalTitleLoggedIn}
              className="grid grid-cols-3 p-1 bg-gio-bg-deep border border-gio-border rounded-2xl text-xs font-bold gap-1"
            >
              {[
                { id: 'overview' as const, label: p.tabOverview, icon: User },
                { id: 'preferences' as const, label: p.tabPreferences, icon: Sliders },
                { id: 'security' as const, label: p.tabSecurity, icon: ShieldCheck },
              ].map((tab) => {
                const TabIcon = tab.icon;
                const active = profileTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setProfileTab(tab.id)}
                    className={`min-h-[44px] px-1.5 sm:px-2.5 py-2 rounded-xl flex flex-col min-[400px]:flex-row items-center justify-center gap-1 min-[400px]:gap-1.5 text-[10.5px] min-[400px]:text-xs min-w-0 gio-transition cursor-pointer ${
                      active
                        ? 'gio-btn-nav-active text-white'
                        : 'text-gio-text-secondary hover:text-white'
                    }`}
                  >
                    <TabIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate max-w-full">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* TAB 1: PROFILE OVERVIEW & CLOUD SYNC */}
            {profileTab === 'overview' && (
              <div className="space-y-5">
                <form onSubmit={handleSaveProfileIdentity} className="space-y-3.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#7CA0FF]">
                    {p.editProfileName}
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="profile-display-name" className="block text-xs font-semibold text-gio-text-secondary mb-1">
                        {p.displayNameLabel}
                      </label>
                      <input
                        id="profile-display-name"
                        type="text"
                        value={profileDisplayName}
                        onChange={(e) => setProfileDisplayName(e.target.value)}
                        placeholder={p.displayNamePlaceholder}
                        className="w-full min-h-[42px] px-3 py-2 text-xs bg-gio-bg-deep border border-gio-border-strong rounded-xl text-gio-text-primary placeholder:text-gio-text-muted focus:outline-none focus:ring-2 focus:ring-[#7CA0FF]"
                      />
                    </div>
                    <div>
                      <label htmlFor="profile-org-brand" className="block text-xs font-semibold text-gio-text-secondary mb-1">
                        {p.organizerBrandLabel}
                      </label>
                      <input
                        id="profile-org-brand"
                        type="text"
                        value={organizerBrand}
                        onChange={(e) => setOrganizerBrand(e.target.value)}
                        placeholder={p.organizerBrandPlaceholder}
                        className="w-full min-h-[42px] px-3 py-2 text-xs bg-gio-bg-deep border border-gio-border-strong rounded-xl text-gio-text-primary placeholder:text-gio-text-muted focus:outline-none focus:ring-2 focus:ring-[#7CA0FF]"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-gio-primary hover:bg-gio-primary-hover text-white font-bold text-xs inline-flex items-center gap-2 transition shadow-[var(--gio-shadow-primary)] disabled:opacity-50 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{p.saveProfileBtn}</span>
                  </button>
                </form>

                {/* Cloud Sync Actions */}
                <div className="pt-4 border-t border-gio-border space-y-3">
                  <div className="flex items-start gap-2.5">
                    <Cloud className="w-4 h-4 text-[#7CA0FF] shrink-0 mt-0.5" />
                    <div className="text-xs">
                      <span className="font-bold text-gio-text-primary block">{p.cloudSyncTitle}</span>
                      <span className="text-gio-text-secondary">{p.cloudSyncDesc}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      disabled={loading}
                      onClick={handleManualSave}
                      className="min-h-[44px] py-2.5 px-3 rounded-xl bg-gio-primary hover:bg-gio-primary-hover text-white font-bold text-xs flex items-center justify-center gap-1.5 transition shadow-[var(--gio-shadow-primary)] active:scale-95 disabled:opacity-50 cursor-pointer"
                    >
                      <Cloud className="w-4 h-4" />
                      <span>{p.saveToCloud}</span>
                    </button>

                    <button
                      type="button"
                      disabled={loading}
                      onClick={handleManualLoad}
                      className="min-h-[44px] py-2.5 px-3 rounded-xl bg-gio-surface-elevated hover:bg-gio-surface-interactive text-gio-text-primary font-bold text-xs flex items-center justify-center gap-1.5 transition border border-gio-border-strong active:scale-95 disabled:opacity-50 cursor-pointer"
                    >
                      <RefreshCw className="w-4 h-4" />
                      <span>{p.reloadFromCloud}</span>
                    </button>
                  </div>

                  {/* Copyable UID reference */}
                  <div className="flex items-center justify-between gap-2 pt-2 text-[11px] text-gio-text-muted">
                    <span className="truncate">
                      {p.accountIdLabel}: <code className="font-mono text-gio-text-secondary">{currentUser.uid}</code>
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyUid}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-white/[0.06] text-[#7CA0FF] font-semibold shrink-0 cursor-pointer"
                    >
                      {copiedUid ? <Check className="w-3.5 h-3.5 text-[#35D07F]" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedUid ? t.common.copied : t.common.copy}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: PREFERENCES & LANGUAGE */}
            {profileTab === 'preferences' && renderPreferencesPanel()}

            {/* TAB 3: SECURITY & SIGN OUT */}
            {profileTab === 'security' && (
              <div className="space-y-4">
                {/* Pre-Logout Warning & Confirmation Banner (P3-AUD2-01) */}
                {showLogoutConfirm && (
                  <div
                    role="alert"
                    aria-live="assertive"
                    className="bg-amber-500/15 border border-amber-500/35 rounded-xl p-4 space-y-3"
                  >
                    <div className="flex items-start gap-2.5">
                      <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      <div className="text-xs text-amber-200 leading-relaxed">
                        <span className="font-bold text-amber-100 block mb-0.5">{p.logoutConfirmTitle}</span>
                        {logoutWarningMsg}
                      </div>
                    </div>

                    <div className="flex flex-col gap-2 pt-1">
                      <button
                        type="button"
                        disabled={loading}
                        onClick={handleRetrySyncAndSignOut}
                        className="w-full min-h-[44px] py-2 px-3 rounded-lg bg-gio-primary hover:bg-gio-primary-hover text-white font-bold text-xs flex items-center justify-center gap-1.5 transition shadow-sm disabled:opacity-50 cursor-pointer"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                        <span>{syncStatus === 'saving' ? p.syncNowAndSignOut : p.retrySyncAndSignOut}</span>
                      </button>

                      <button
                        type="button"
                        disabled={loading}
                        onClick={handleCancelSignOut}
                        className="w-full min-h-[44px] py-2 px-3 rounded-lg bg-gio-surface-elevated hover:bg-gio-surface-interactive text-gio-text-primary font-bold text-xs flex items-center justify-center gap-1.5 transition border border-gio-border-strong disabled:opacity-50 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>{p.cancelSignOut}</span>
                      </button>

                      <button
                        type="button"
                        disabled={loading}
                        onClick={handleForceSignOut}
                        className="w-full min-h-[44px] py-2 px-3 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition disabled:opacity-50 cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>{p.forceSignOut}</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Sensitive Action: Change Password (Step-up Verification) */}
                <div className="space-y-2.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#7CA0FF]">
                    {p.securityPasswordTitle}
                  </h4>

                  {!showChangePassword ? (
                    <button
                      type="button"
                      onClick={() => setShowChangePassword(true)}
                      className="w-full min-h-[44px] py-2.5 px-3 text-xs font-semibold text-gio-text-secondary hover:text-[#93B4FF] bg-gio-bg-deep hover:bg-[#0131CD]/15 border border-gio-border hover:border-[#0131CD]/40 rounded-xl flex items-center justify-center gap-2 transition cursor-pointer"
                    >
                      <KeyRound className="w-4 h-4 text-[#7CA0FF]" />
                      <span>{p.securityPasswordBtn}</span>
                    </button>
                  ) : (
                    <form onSubmit={handleChangePassword} className="bg-gio-bg-deep border border-gio-border p-4 rounded-xl space-y-3">
                      <div className="flex items-center justify-between pb-1">
                        <span className="text-xs font-bold text-gio-text-primary flex items-center gap-1.5">
                          <KeyRound className="w-3.5 h-3.5 text-[#7CA0FF]" />
                          {p.securityPasswordHeading}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setShowChangePassword(false);
                            setCurrentPassword('');
                            setNewPassword('');
                            setConfirmNewPassword('');
                          }}
                          className="text-xs font-semibold text-gio-text-secondary hover:text-gio-text-primary cursor-pointer"
                        >
                          {t.common.cancel}
                        </button>
                      </div>

                      <div>
                        <label htmlFor="current-password-input" className="block text-[11px] font-semibold text-gio-text-secondary mb-1">
                          {p.currentPasswordLabel}
                        </label>
                        <input
                          id="current-password-input"
                          type="password"
                          autoComplete="current-password"
                          required
                          value={currentPassword}
                          onChange={(e) => setCurrentPassword(e.target.value)}
                          placeholder={p.currentPasswordPlaceholder}
                          className="w-full min-h-[44px] px-3 py-2 text-xs bg-gio-surface border border-gio-border-strong rounded-lg text-gio-text-primary placeholder:text-gio-text-muted focus:outline-none focus:ring-2 focus:ring-[#7CA0FF]"
                        />
                      </div>

                      <div>
                        <label htmlFor="new-password-input" className="block text-[11px] font-semibold text-gio-text-secondary mb-1">
                          {p.newPasswordLabel}
                        </label>
                        <div className="relative">
                          <input
                            id="new-password-input"
                            type={showNewPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            required
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            placeholder={p.newPasswordPlaceholder}
                            className="w-full min-h-[44px] px-3 py-2 pr-10 text-xs bg-gio-surface border border-gio-border-strong rounded-lg text-gio-text-primary placeholder:text-gio-text-muted focus:outline-none focus:ring-2 focus:ring-[#7CA0FF]"
                          />
                          <button
                            type="button"
                            onClick={() => setShowNewPassword(!showNewPassword)}
                            aria-label={showNewPassword ? 'Hide' : 'Show'}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-gio-text-secondary hover:text-gio-text-primary p-1.5 cursor-pointer"
                          >
                            {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label htmlFor="confirm-new-password-input" className="block text-[11px] font-semibold text-gio-text-secondary mb-1">
                          {p.confirmPasswordLabel}
                        </label>
                        <input
                          id="confirm-new-password-input"
                          type="password"
                          autoComplete="new-password"
                          required
                          value={confirmNewPassword}
                          onChange={(e) => setConfirmNewPassword(e.target.value)}
                          placeholder={p.confirmPasswordPlaceholder}
                          className="w-full min-h-[44px] px-3 py-2 text-xs bg-gio-surface border border-gio-border-strong rounded-lg text-gio-text-primary placeholder:text-gio-text-muted focus:outline-none focus:ring-2 focus:ring-[#7CA0FF]"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={loading}
                        className="w-full min-h-[44px] py-2 px-3 bg-gio-primary hover:bg-gio-primary-hover text-white font-bold text-xs rounded-lg transition disabled:opacity-50 cursor-pointer"
                      >
                        {p.confirmUpdatePassword}
                      </button>
                    </form>
                  )}
                </div>

                {/* Privacy, Portability & Account Deletion (LGPD) */}
                <div className="pt-4 border-t border-gio-border space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#7CA0FF]">
                      Privacidade e Seus Dados (LGPD)
                    </h4>
                    {onOpenLegalTab && (
                      <button
                        type="button"
                        onClick={() => onOpenLegalTab('privacy')}
                        className="text-xs font-semibold text-[#7CA0FF] hover:text-white underline underline-offset-2 cursor-pointer"
                      >
                        Ler Política de Privacidade
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={isExportingPrivacy || loading}
                      onClick={handleExportPrivacyData}
                      className="min-h-[42px] px-3 py-2 rounded-xl bg-gio-bg-deep hover:bg-gio-surface-elevated border border-gio-border hover:border-[#7CA0FF]/45 text-gio-text-primary font-semibold text-xs flex items-center justify-center gap-2 transition disabled:opacity-50 cursor-pointer"
                    >
                      <Download className="w-4 h-4 text-[#7CA0FF]" aria-hidden="true" />
                      <span>{isExportingPrivacy ? 'Exportando...' : 'Exportar Meus Dados (.json)'}</span>
                    </button>

                    {onOpenCookieSettings && (
                      <button
                        type="button"
                        onClick={onOpenCookieSettings}
                        className="min-h-[42px] px-3 py-2 rounded-xl bg-gio-bg-deep hover:bg-gio-surface-elevated border border-gio-border hover:border-[#7CA0FF]/45 text-gio-text-primary font-semibold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
                      >
                        <Cookie className="w-4 h-4 text-[#7CA0FF]" aria-hidden="true" />
                        <span>Gerenciar Cookies e Armazenamento</span>
                      </button>
                    )}
                  </div>

                  {!showDeleteAccountConfirm ? (
                    <button
                      type="button"
                      onClick={() => {
                        setShowDeleteAccountConfirm(true);
                        setDeleteReauthProvider(isGoogleProvider ? 'google' : null);
                        setErrorMsg(null);
                      }}
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/35 text-rose-300 font-semibold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                      <span>Solicitar Exclusão Definitiva da Conta e Dados</span>
                    </button>
                  ) : (
                    <form
                      onSubmit={handleConfirmDeleteAccount}
                      className="bg-rose-500/10 border border-rose-500/35 rounded-xl p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-xs text-rose-100 leading-relaxed">
                          <span className="font-bold block mb-0.5">Confirmar exclusão permanente da conta</span>
                          <span>
                            Esta ação apaga seu perfil, salas privadas sincronizadas, sorteios públicos e cache local.
                            Registros de auditoria criptográfica de sorteios por comentário já emitidos possuem
                            finalidade probatória e são informados ao final caso existam.
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setShowDeleteAccountConfirm(false);
                            setDeleteConfirmText('');
                            setDeletePasswordInput('');
                            setDeleteReauthProvider(null);
                          }}
                          className="text-xs font-semibold text-rose-200 hover:text-white cursor-pointer shrink-0"
                        >
                          {t.common.cancel}
                        </button>
                      </div>

                      <div>
                        <label htmlFor="delete-account-confirm-input" className="block text-[11px] font-semibold text-rose-200 mb-1">
                          Digite EXCLUIR para confirmar:
                        </label>
                        <input
                          id="delete-account-confirm-input"
                          type="text"
                          required
                          value={deleteConfirmText}
                          onChange={(e) => setDeleteConfirmText(e.target.value)}
                          placeholder="EXCLUIR"
                          className="w-full min-h-[40px] px-3 py-2 text-xs bg-gio-bg-deep border border-rose-500/40 rounded-lg text-white placeholder:text-gio-text-muted focus:outline-none focus:ring-2 focus:ring-rose-400"
                        />
                      </div>

                      {deleteReauthProvider === 'password' && (
                        <div>
                          <label htmlFor="delete-account-reauth-pass" className="block text-[11px] font-semibold text-rose-200 mb-1">
                            Confirme sua senha atual para validar a exclusão:
                          </label>
                          <input
                            id="delete-account-reauth-pass"
                            type="password"
                            autoComplete="current-password"
                            required
                            value={deletePasswordInput}
                            onChange={(e) => setDeletePasswordInput(e.target.value)}
                            placeholder="Sua senha atual"
                            className="w-full min-h-[40px] px-3 py-2 text-xs bg-gio-bg-deep border border-rose-500/40 rounded-lg text-white placeholder:text-gio-text-muted focus:outline-none focus:ring-2 focus:ring-rose-400"
                          />
                        </div>
                      )}

                      {deleteReauthProvider === 'google' && (
                        <p className="text-[11px] text-rose-200">
                          Ao continuar, uma janela segura do Google será aberta para reconfirmar sua identidade.
                        </p>
                      )}

                      <button
                        type="submit"
                        disabled={loading || deleteConfirmText.trim().toUpperCase() !== 'EXCLUIR'}
                        className="w-full min-h-[42px] py-2 px-3 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center justify-center gap-2 transition disabled:opacity-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                        <span>{loading ? 'Excluindo conta...' : 'Excluir Minha Conta Permanentemente'}</span>
                      </button>
                    </form>
                  )}
                </div>

                {/* Sign-out section */}
                <div className="pt-4 border-t border-gio-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-xs">
                    <div className="font-bold text-gio-text-primary">{p.signOutSectionTitle}</div>
                    <p className="text-gio-text-secondary">{p.signOutSectionDesc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    disabled={loading}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 hover:text-rose-200 font-bold text-xs inline-flex items-center justify-center gap-2 transition disabled:opacity-50 cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>{p.signOutBtn}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* =================================================================
           * UNAUTHENTICATED GUEST VIEW (AUTH + PREFERENCES & LANGUAGE)
           * ================================================================= */
          <div className="space-y-4">
            {/* Top-level Guest Switcher: Account Access vs Preferences & Language */}
            <div className="grid grid-cols-2 p-1 bg-gio-bg-deep border border-gio-border rounded-2xl text-xs font-bold gap-1">
              <button
                type="button"
                onClick={() => setGuestTab('auth')}
                className={`min-h-[44px] py-2 px-2 rounded-xl flex items-center justify-center gap-1.5 min-w-0 text-center gio-transition cursor-pointer ${
                  guestTab === 'auth' ? 'gio-btn-nav-active text-white' : 'text-gio-text-secondary hover:text-white'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{p.tabAuth}</span>
              </button>
              <button
                type="button"
                onClick={() => setGuestTab('preferences')}
                className={`min-h-[44px] py-2 px-2 rounded-xl flex items-center justify-center gap-1.5 min-w-0 text-center gio-transition cursor-pointer ${
                  guestTab === 'preferences' ? 'gio-btn-nav-active text-white' : 'text-gio-text-secondary hover:text-white'
                }`}
              >
                <Globe className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{p.tabPreferences}</span>
              </button>
            </div>

            {guestTab === 'preferences' ? (
              <div className="space-y-5">
                {/* Local Session Summary Strip */}
                <div className="rounded-2xl bg-gio-bg-deep border border-gio-border p-3.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-gio-text-primary mb-2.5">
                    <HardDrive className="w-3.5 h-3.5 text-[#7CA0FF]" />
                    <span>{p.localWorkspaceSummary}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div>
                      <div className="text-[10px] text-gio-text-secondary">{p.statParticipants}</div>
                      <div className="font-mono font-bold text-sm text-white tabular-nums">
                        {formatNumber(participants.length)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-gio-text-secondary">{p.statCoins}</div>
                      <div className="font-mono font-bold text-sm text-white tabular-nums">
                        {formatNumber(totalCoins)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-gio-text-secondary">{p.statWinners}</div>
                      <div className="font-mono font-bold text-sm text-white tabular-nums">
                        {formatNumber(winners.length)}
                      </div>
                    </div>
                  </div>
                </div>

                {renderPreferencesPanel()}

                <div className="border-t border-gio-border pt-4 space-y-2.5">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#7CA0FF]">
                    Privacidade e Portabilidade (Modo Local)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={isExportingPrivacy}
                      onClick={handleExportPrivacyData}
                      className="min-h-[42px] px-3 py-2 rounded-xl bg-gio-bg-deep hover:bg-gio-surface-elevated border border-gio-border text-gio-text-primary font-semibold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
                    >
                      <Download className="w-4 h-4 text-[#7CA0FF]" aria-hidden="true" />
                      <span>{isExportingPrivacy ? 'Exportando...' : 'Exportar Dados Locais (.json)'}</span>
                    </button>

                    {onOpenCookieSettings && (
                      <button
                        type="button"
                        onClick={onOpenCookieSettings}
                        className="min-h-[42px] px-3 py-2 rounded-xl bg-gio-bg-deep hover:bg-gio-surface-elevated border border-gio-border text-gio-text-primary font-semibold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
                      >
                        <Cookie className="w-4 h-4 text-[#7CA0FF]" aria-hidden="true" />
                        <span>Cookies e Armazenamento</span>
                      </button>
                    )}
                  </div>
                  {onOpenLegalTab && (
                    <button
                      type="button"
                      onClick={() => onOpenLegalTab('privacy')}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7CA0FF] hover:text-white underline underline-offset-2 cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Consultar Política de Privacidade e Termos de Uso</span>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Login vs Register Sub-Tabs */}
                {viewMode !== 'forgot_password' && (
                  <div className="grid grid-cols-2 p-1 bg-gio-bg-deep border border-gio-border rounded-xl text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => {
                        setViewMode('login');
                        setErrorMsg(null);
                        setSuccessMsg(null);
                      }}
                      className={`min-h-[40px] py-2 rounded-lg transition cursor-pointer ${
                        viewMode === 'login'
                          ? 'bg-gio-primary text-white shadow-sm'
                          : 'text-gio-text-secondary hover:text-gio-text-primary'
                      }`}
                    >
                      {p.loginTab}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setViewMode('register');
                        setErrorMsg(null);
                        setSuccessMsg(null);
                      }}
                      className={`min-h-[40px] py-2 rounded-lg transition cursor-pointer ${
                        viewMode === 'register'
                          ? 'bg-gio-primary text-white shadow-sm'
                          : 'text-gio-text-secondary hover:text-gio-text-primary'
                      }`}
                    >
                      {p.registerTab}
                    </button>
                  </div>
                )}

                {/* 1. LOGIN FORM */}
                {viewMode === 'login' && (
                  <form onSubmit={handleEmailLogin} className="space-y-3.5">
                    <div>
                      <label htmlFor="login-email" className="block text-xs font-semibold text-gio-text-secondary mb-1">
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
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="seu.email@exemplo.com"
                          className="w-full min-h-[44px] pl-9 pr-3 py-2.5 text-sm bg-gio-bg-deep border border-gio-border-strong rounded-xl text-gio-text-primary placeholder:text-gio-text-muted focus:outline-none focus:ring-2 focus:ring-[#7CA0FF] focus:border-transparent transition"
                        />
                        <Mail className="w-4 h-4 text-gio-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label htmlFor="login-password" className="block text-xs font-semibold text-gio-text-secondary">
                          {p.passwordLabel}
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setViewMode('forgot_password');
                            setErrorMsg(null);
                            setSuccessMsg(null);
                          }}
                          className="text-xs font-semibold text-[#7CA0FF] hover:text-[#93B4FF] hover:underline transition cursor-pointer"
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
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full min-h-[44px] pl-9 pr-11 py-2.5 text-sm bg-gio-bg-deep border border-gio-border-strong rounded-xl text-gio-text-primary placeholder:text-gio-text-muted focus:outline-none focus:ring-2 focus:ring-[#7CA0FF] focus:border-transparent transition"
                        />
                        <Lock className="w-4 h-4 text-gio-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          aria-label={showPassword ? 'Hide' : 'Show'}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-gio-text-secondary hover:text-gio-text-primary p-2 rounded transition cursor-pointer"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {throttleRemaining > 0 && (
                      <div className="p-2.5 bg-amber-500/15 border border-amber-500/35 rounded-xl text-xs text-amber-200 flex items-center gap-2">
                        <Clock className="w-4 h-4 text-amber-400 shrink-0" />
                        <span>Aguarde {throttleRemaining}s antes de tentar novamente.</span>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={loading || throttleRemaining > 0}
                      className="w-full min-h-[46px] py-3 px-4 bg-gio-primary hover:bg-gio-primary-hover text-white font-bold text-sm rounded-xl transition shadow-[var(--gio-shadow-primary)] flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50 cursor-pointer"
                    >
                      <Lock className="w-4 h-4" />
                      <span>{loading ? p.loggingIn : p.loginWithEmail}</span>
                    </button>
                  </form>
                )}

                {/* 2. REGISTRATION FORM */}
                {viewMode === 'register' && (
                  <form onSubmit={handleRegister} className="space-y-3.5">
                    <div>
                      <label htmlFor="reg-name" className="block text-xs font-semibold text-gio-text-secondary mb-1">
                        {p.nameOrChannelOptional}
                      </label>
                      <div className="relative">
                        <input
                          ref={initialInputRef}
                          id="reg-name"
                          type="text"
                          autoComplete="name"
                          value={displayName}
                          onChange={(e) => setDisplayName(e.target.value)}
                          placeholder="Ex: Gusta Games"
                          className="w-full min-h-[44px] pl-9 pr-3 py-2.5 text-sm bg-gio-bg-deep border border-gio-border-strong rounded-xl text-gio-text-primary placeholder:text-gio-text-muted focus:outline-none focus:ring-2 focus:ring-[#7CA0FF] focus:border-transparent transition"
                        />
                        <User className="w-4 h-4 text-gio-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="reg-email" className="block text-xs font-semibold text-gio-text-secondary mb-1">
                        {p.emailLabel}
                      </label>
                      <div className="relative">
                        <input
                          id="reg-email"
                          type="email"
                          autoComplete="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="seu.email@exemplo.com"
                          className="w-full min-h-[44px] pl-9 pr-3 py-2.5 text-sm bg-gio-bg-deep border border-gio-border-strong rounded-xl text-gio-text-primary placeholder:text-gio-text-muted focus:outline-none focus:ring-2 focus:ring-[#7CA0FF] focus:border-transparent transition"
                        />
                        <Mail className="w-4 h-4 text-gio-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="reg-password" className="block text-xs font-semibold text-gio-text-secondary mb-1">
                        {p.minCharsHint}
                      </label>
                      <div className="relative">
                        <input
                          id="reg-password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full min-h-[44px] pl-9 pr-11 py-2.5 text-sm bg-gio-bg-deep border border-gio-border-strong rounded-xl text-gio-text-primary placeholder:text-gio-text-muted focus:outline-none focus:ring-2 focus:ring-[#7CA0FF] focus:border-transparent transition"
                        />
                        <Lock className="w-4 h-4 text-gio-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          aria-label={showPassword ? 'Hide' : 'Show'}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-gio-text-secondary hover:text-gio-text-primary p-2 rounded transition cursor-pointer"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>

                      {password.length > 0 && (
                        <div className="mt-2 space-y-1">
                          <div className="h-1.5 w-full bg-gio-surface-elevated rounded-full overflow-hidden flex">
                            <div
                              className={`h-full transition-[width,background-color] duration-200 ease-[var(--gio-ease-out)] ${
                                registrationPassEvaluation.score === 0
                                  ? 'w-1/4 bg-rose-500'
                                  : registrationPassEvaluation.score === 1
                                  ? 'w-2/4 bg-amber-500'
                                  : registrationPassEvaluation.score === 2
                                  ? 'w-3/4 bg-[#7CA0FF]'
                                  : 'w-full bg-[#2CE07A]'
                              }`}
                            />
                          </div>
                          <div className="flex items-center justify-between text-[11px]">
                            <span
                              className={`font-semibold ${
                                registrationPassEvaluation.score === 0
                                  ? 'text-rose-400'
                                  : registrationPassEvaluation.score === 1
                                  ? 'text-amber-300'
                                  : registrationPassEvaluation.score === 2
                                  ? 'text-[#7CA0FF]'
                                  : 'text-[#2CE07A]'
                              }`}
                            >
                              {registrationPassEvaluation.label}
                            </span>
                            <span className="text-gio-text-secondary">{registrationPassEvaluation.feedback}</span>
                          </div>
                        </div>
                      )}
                      <p className="text-[11px] text-gio-text-muted mt-1">{p.passphraseHint}</p>
                    </div>

                    <div className="p-3 rounded-xl bg-gio-bg-deep border border-gio-border">
                      <label className="flex items-start gap-2.5 cursor-pointer text-xs text-gio-text-secondary leading-relaxed">
                        <input
                          id="reg-accept-terms-age"
                          type="checkbox"
                          checked={acceptedTermsAndAge}
                          onChange={(e) => setAcceptedTermsAndAge(e.target.checked)}
                          className="mt-0.5 rounded border-gio-border-strong accent-[#0866F5] cursor-pointer shrink-0"
                        />
                        <span>
                          Declaro ter 18 anos ou mais (ou autorização de responsável legal) e concordo com os{' '}
                          <button
                            type="button"
                            onClick={() => onOpenLegalTab?.('terms')}
                            className="text-[#7CA0FF] hover:text-white underline underline-offset-2 font-semibold cursor-pointer"
                          >
                            Termos de Uso
                          </button>{' '}
                          e a{' '}
                          <button
                            type="button"
                            onClick={() => onOpenLegalTab?.('privacy')}
                            className="text-[#7CA0FF] hover:text-white underline underline-offset-2 font-semibold cursor-pointer"
                          >
                            Política de Privacidade
                          </button>
                          . Não enviamos marketing; seu e-mail é usado apenas para autenticação e segurança.
                        </span>
                      </label>
                    </div>

                    <button
                      type="submit"
                      disabled={
                        loading ||
                        !acceptedTermsAndAge ||
                        (password.length > 0 && !registrationPassEvaluation.isValid)
                      }
                      className="w-full min-h-[46px] py-3 px-4 bg-[#018D3E] hover:bg-[#02A649] text-white font-bold text-sm rounded-xl transition shadow-[var(--gio-shadow-success)] flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50 cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>{loading ? p.registering : p.createSecureAccount}</span>
                    </button>
                  </form>
                )}

                {/* 3. FORGOT PASSWORD VIEW */}
                {viewMode === 'forgot_password' && (
                  <form onSubmit={handleForgotPassword} className="space-y-3.5">
                    <div className="bg-[#0131CD]/15 border border-[#0131CD]/35 p-3 rounded-xl text-xs text-gio-text-secondary leading-relaxed">
                      {p.forgotHint}
                    </div>

                    <div>
                      <label htmlFor="reset-email" className="block text-xs font-semibold text-gio-text-secondary mb-1">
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
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="seu.email@exemplo.com"
                          className="w-full min-h-[44px] pl-9 pr-3 py-2.5 text-sm bg-gio-bg-deep border border-gio-border-strong rounded-xl text-gio-text-primary placeholder:text-gio-text-muted focus:outline-none focus:ring-2 focus:ring-[#7CA0FF] focus:border-transparent transition"
                        />
                        <Mail className="w-4 h-4 text-gio-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full min-h-[46px] py-3 px-4 bg-gio-primary hover:bg-gio-primary-hover text-white font-bold text-sm rounded-xl transition shadow-[var(--gio-shadow-primary)] flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50 cursor-pointer"
                    >
                      <KeyRound className="w-4 h-4" />
                      <span>{loading ? p.sending : p.sendRecoveryLink}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setViewMode('login');
                        setErrorMsg(null);
                        setSuccessMsg(null);
                      }}
                      className="w-full min-h-[40px] py-2 text-xs font-semibold text-gio-text-secondary hover:text-gio-text-primary flex items-center justify-center gap-1.5 transition cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>{p.backToLogin}</span>
                    </button>
                  </form>
                )}

                {viewMode !== 'forgot_password' && (
                  <>
                    <div className="relative my-3">
                      <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-gio-border" />
                      </div>
                      <div className="relative flex justify-center text-xs uppercase">
                        <span className="bg-gio-surface-modal px-2 text-gio-text-muted text-[10px] font-bold tracking-wider">
                          {p.orConnectWith}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={loading}
                      onClick={handleGoogleSignIn}
                      className="w-full min-h-[44px] py-2.5 px-4 bg-gio-surface-elevated hover:bg-gio-surface-interactive text-gio-text-primary border border-gio-border-strong font-semibold text-xs rounded-xl transition flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50 cursor-pointer"
                    >
                      <User className="w-4 h-4 text-[#7CA0FF]" />
                      <span>{p.continueWithGoogle}</span>
                    </button>
                  </>
                )}

                <div className="pt-2 text-[11px] text-gio-text-muted flex items-center justify-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#2CE07A] shrink-0" />
                  <span>{p.firebaseSecurityNote}</span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      </div>
    </OverlayPortal>
  );
};
