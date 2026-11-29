import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  where,
} from 'firebase/firestore';
import {
  db,
  deleteUser,
  EmailAuthProvider,
  googleProvider,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  User as FirebaseUser,
} from '../firebase';
import { STORAGE_KEY } from './raffle';

export const PRIVACY_CONSENT_KEY = 'gio_privacy_consent_v1';
export const CONSENT_EVENT_NAME = 'gio-consent-updated';

export interface ConsentPreferences {
  version: number;
  updatedAt: string;
  essential: true;
  preferences: boolean;
  historyCache: boolean;
}

export interface StorageInventoryItem {
  key: string;
  mechanism: 'localStorage' | 'sessionStorage' | 'IndexedDB' | 'Cache Storage';
  category: 'Estritamente necessário' | 'Opcional — Preferências' | 'Opcional — Histórico local';
  purpose: string;
  retention: string;
}

export const STORAGE_INVENTORY: StorageInventoryItem[] = [
  {
    key: STORAGE_KEY,
    mechanism: 'localStorage',
    category: 'Estritamente necessário',
    purpose: 'Salva as salas de sorteio, participantes e histórico de ganhadores localmente no seu navegador.',
    retention: 'Até exclusão manual ou limpeza dos dados do navegador',
  },
  {
    key: 'firebaseLocalStorageDb',
    mechanism: 'IndexedDB',
    category: 'Estritamente necessário',
    purpose: 'Mantém o token de sessão autenticada do Firebase Auth quando você opta por entrar na conta.',
    retention: 'Durante a sessão autenticada (removido ao sair ou excluir conta)',
  },
  {
    key: 'gio_auth_attempts',
    mechanism: 'sessionStorage',
    category: 'Estritamente necessário',
    purpose: 'Proteção contra força bruta (rate limiting local progressivo em falhas repetidas de login).',
    retention: 'Apenas enquanto a aba do navegador estiver aberta',
  },
  {
    key: 'gio-da-sorte-locale',
    mechanism: 'localStorage',
    category: 'Estritamente necessário',
    purpose: 'Lembra o idioma escolhido na interface (Português, Inglês ou Espanhol).',
    retention: 'Persistente até alteração ou limpeza pelo usuário',
  },
  {
    key: PRIVACY_CONSENT_KEY,
    mechanism: 'localStorage',
    category: 'Estritamente necessário',
    purpose: 'Registra sua escolha de consentimento de armazenamento local e privacidade.',
    retention: 'Persistente até alteração ou revogação',
  },
  {
    key: 'sorteio_sound_enabled / sorteio_winner_sound',
    mechanism: 'localStorage',
    category: 'Opcional — Preferências',
    purpose: 'Memoriza preferência de áudio (mudo/ativo) e timbre da fanfarra de premiação.',
    retention: 'Até revogação ou limpeza do navegador',
  },
  {
    key: 'giodasorte_raffle_history_v1 / giodasorte_my_name_v1',
    mechanism: 'localStorage',
    category: 'Opcional — Histórico local',
    purpose: 'Salva códigos de sorteios públicos consultados recentemente e o atalho "Lembrar Meu Nome" na consulta.',
    retention: 'Somente com consentimento opcional ativo; limpo ao rejeitar',
  },
  {
    key: 'workbox-precache-*',
    mechanism: 'Cache Storage',
    category: 'Estritamente necessário',
    purpose: 'Cache estático de aplicativo Web Progressivo (PWA) para carregamento rápido e resiliência offline.',
    retention: 'Gerenciado pelo Service Worker do navegador',
  },
];

export const DEFAULT_REJECTED_CONSENT: ConsentPreferences = {
  version: 1,
  updatedAt: new Date(0).toISOString(),
  essential: true,
  preferences: false,
  historyCache: false,
};

export function getStoredConsent(): ConsentPreferences | null {
  try {
    const raw = localStorage.getItem(PRIVACY_CONSENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ConsentPreferences>;
    if (!parsed || typeof parsed !== 'object' || typeof parsed.version !== 'number') {
      return null;
    }
    return {
      version: parsed.version,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
      essential: true,
      preferences: Boolean(parsed.preferences),
      historyCache: Boolean(parsed.historyCache),
    };
  } catch {
    return null;
  }
}

export function clearOptionalStorageKeys(options: { clearPreferences?: boolean; clearHistory?: boolean }): void {
  try {
    if (options.clearPreferences) {
      localStorage.removeItem('sorteio_sound_enabled');
      localStorage.removeItem('sorteio_winner_sound');
      localStorage.removeItem('gio_winner_sound');
    }
    if (options.clearHistory) {
      localStorage.removeItem('giodasorte_raffle_history_v1');
      localStorage.removeItem('giodasorte_my_name_v1');
    }
  } catch {
    // Ignore storage access errors
  }
}

export function saveConsent(prefs: { preferences: boolean; historyCache: boolean }): ConsentPreferences {
  const next: ConsentPreferences = {
    version: 1,
    updatedAt: new Date().toISOString(),
    essential: true,
    preferences: Boolean(prefs.preferences),
    historyCache: Boolean(prefs.historyCache),
  };

  try {
    localStorage.setItem(PRIVACY_CONSENT_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }

  clearOptionalStorageKeys({
    clearPreferences: !next.preferences,
    clearHistory: !next.historyCache,
  });

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(CONSENT_EVENT_NAME, { detail: next }));
  }

  return next;
}

export function hasOptionalPreferencesConsent(): boolean {
  const stored = getStoredConsent();
  return stored ? stored.preferences : false;
}

export function hasOptionalHistoryConsent(): boolean {
  const stored = getStoredConsent();
  return stored ? stored.historyCache : false;
}

export interface PrivacyExportBundle {
  exportedAt: string;
  application: 'GIO DA SORTE';
  legalBasisNote: string;
  consentPreferences: ConsentPreferences | null;
  account: {
    uid: string;
    email: string | null;
    displayName: string | null;
    emailVerified: boolean;
    createdAt?: string;
    lastSignInAt?: string;
    providers: string[];
  } | null;
  localData: {
    workspacesRaw: unknown;
    consultedRafflesHistory: unknown;
    savedParticipantName: string | null;
    locale: string | null;
  };
  cloudData: {
    userProfile: unknown | null;
    cloudRaffles: unknown[];
    publishedPublicRaffles: unknown[];
    commentDrawSnapshots: unknown[];
    commentDrawExecutions: unknown[];
    commentDrawAudits: unknown[];
    fetchWarnings: string[];
  };
}

function safeReadLocalJson(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function exportUserPrivacyData(currentUser: FirebaseUser | null): Promise<PrivacyExportBundle> {
  const fetchWarnings: string[] = [];
  let userProfile: unknown | null = null;
  const cloudRaffles: unknown[] = [];
  const publishedPublicRaffles: unknown[] = [];
  const commentDrawSnapshots: unknown[] = [];
  const commentDrawExecutions: unknown[] = [];
  const commentDrawAudits: unknown[] = [];

  if (currentUser) {
    try {
      const profileSnap = await getDoc(doc(db, 'users', currentUser.uid));
      if (profileSnap.exists()) {
        userProfile = { id: profileSnap.id, ...profileSnap.data() };
      }
    } catch {
      fetchWarnings.push('Não foi possível ler o documento de perfil na nuvem.');
    }

    try {
      const rafflesSnap = await getDocs(collection(db, 'users', currentUser.uid, 'raffles'));
      rafflesSnap.forEach((d) => cloudRaffles.push({ id: d.id, ...d.data() }));
    } catch {
      fetchWarnings.push('Não foi possível ler as salas sincronizadas na nuvem.');
    }

    const ownerCollections: { name: string; target: unknown[] }[] = [
      { name: 'public_raffles', target: publishedPublicRaffles },
      { name: 'comment_draw_snapshots', target: commentDrawSnapshots },
      { name: 'comment_draw_executions', target: commentDrawExecutions },
      { name: 'comment_draw_audits', target: commentDrawAudits },
    ];

    for (const col of ownerCollections) {
      try {
        const field = col.name === 'public_raffles' ? 'userId' : 'ownerUid';
        const q = query(collection(db, col.name), where(field, '==', currentUser.uid));
        const snap = await getDocs(q);
        snap.forEach((d) => col.target.push({ id: d.id, ...d.data() }));
      } catch {
        fetchWarnings.push(`Não foi possível consultar a coleção ${col.name}.`);
      }
    }
  }

  return {
    exportedAt: new Date().toISOString(),
    application: 'GIO DA SORTE',
    legalBasisNote:
      'Exportação em formato JSON estruturado conforme direito de portabilidade e acesso do titular (LGPD art. 18 / GDPR art. 15 e 20).',
    consentPreferences: getStoredConsent(),
    account: currentUser
      ? {
          uid: currentUser.uid,
          email: currentUser.email,
          displayName: currentUser.displayName,
          emailVerified: currentUser.emailVerified,
          createdAt: currentUser.metadata?.creationTime,
          lastSignInAt: currentUser.metadata?.lastSignInTime,
          providers: currentUser.providerData.map((pd) => pd.providerId),
        }
      : null,
    localData: {
      workspacesRaw: safeReadLocalJson(STORAGE_KEY),
      consultedRafflesHistory: safeReadLocalJson('giodasorte_raffle_history_v1'),
      savedParticipantName: (() => {
        try {
          return localStorage.getItem('giodasorte_my_name_v1');
        } catch {
          return null;
        }
      })(),
      locale: (() => {
        try {
          return localStorage.getItem('gio-da-sorte-locale');
        } catch {
          return null;
        }
      })(),
    },
    cloudData: {
      userProfile,
      cloudRaffles,
      publishedPublicRaffles,
      commentDrawSnapshots,
      commentDrawExecutions,
      commentDrawAudits,
      fetchWarnings,
    },
  };
}

export function clearAllAppLocalData(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem('giodasorte_raffle_history_v1');
    localStorage.removeItem('giodasorte_my_name_v1');
    localStorage.removeItem('sorteio_sound_enabled');
    localStorage.removeItem('sorteio_winner_sound');
    localStorage.removeItem('gio_winner_sound');
    localStorage.removeItem(PRIVACY_CONSENT_KEY);
    sessionStorage.removeItem('gio_auth_attempts');
  } catch {
    // Ignore storage cleanup errors
  }
}

export interface DeleteAccountResult {
  ok: boolean;
  requiresReauth?: boolean;
  provider?: 'password' | 'google';
  deletedCloudDocs: number;
  retainedAuditNotes: string[];
  error?: string;
}

export async function deleteAuthenticatedAccountAndData(
  currentUser: FirebaseUser,
  options?: { currentPassword?: string; useGoogleReauth?: boolean }
): Promise<DeleteAccountResult> {
  let deletedCloudDocs = 0;
  const retainedAuditNotes: string[] = [];

  try {
    const usesPassword = currentUser.providerData.some((pd) => pd.providerId === 'password');
    const usesGoogle = currentUser.providerData.some((pd) => pd.providerId === 'google.com');

    if (options?.currentPassword && currentUser.email) {
      const cred = EmailAuthProvider.credential(currentUser.email, options.currentPassword);
      await reauthenticateWithCredential(currentUser, cred);
    } else if (options?.useGoogleReauth && usesGoogle) {
      await reauthenticateWithPopup(currentUser, googleProvider);
    }

    // 1. Delete user's private cloud raffles
    const rafflesSnap = await getDocs(collection(db, 'users', currentUser.uid, 'raffles'));
    for (const d of rafflesSnap.docs) {
      await deleteDoc(d.ref);
      deletedCloudDocs += 1;
    }

    // 2. Delete user's public_raffles
    try {
      const pubQ = query(collection(db, 'public_raffles'), where('userId', '==', currentUser.uid));
      const pubSnap = await getDocs(pubQ);
      for (const d of pubSnap.docs) {
        await deleteDoc(d.ref);
        deletedCloudDocs += 1;
      }
    } catch {
      retainedAuditNotes.push('Alguns registros públicos vinculados podem exigir limpeza administrativa.');
    }

    // 3. Delete user profile document
    try {
      await deleteDoc(doc(db, 'users', currentUser.uid));
      deletedCloudDocs += 1;
    } catch {
      // Profile doc might not exist
    }

    // Note on audit logs: comment_draw_executions / audits exist for draw integrity verification.
    // We disclose transparently whether any audit documents exist instead of silently erasing or hiding retention.
    try {
      const execSnap = await getDocs(
        query(collection(db, 'comment_draw_executions'), where('ownerUid', '==', currentUser.uid))
      );
      if (!execSnap.empty) {
        retainedAuditNotes.push(
          `${execSnap.size} registro(s) de certificado/auditoria de sorteios por comentário possuem finalidade probatória e permanecem vinculados ao histórico criptográfico, salvo solicitação específica ao controlador.`
        );
      }
    } catch {
      // Ignore query failures during cleanup
    }

    // 4. Delete Firebase Auth identity
    await deleteUser(currentUser);
    clearAllAppLocalData();

    return {
      ok: true,
      deletedCloudDocs,
      retainedAuditNotes,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('auth/requires-recent-login')) {
      const usesGoogle = currentUser.providerData.some((pd) => pd.providerId === 'google.com');
      return {
        ok: false,
        requiresReauth: true,
        provider: usesGoogle ? 'google' : 'password',
        deletedCloudDocs,
        retainedAuditNotes,
        error: 'Por segurança, confirme sua identidade novamente antes de excluir sua conta.',
      };
    }
    if (msg.includes('auth/wrong-password') || msg.includes('auth/invalid-credential')) {
      return {
        ok: false,
        requiresReauth: true,
        provider: 'password',
        deletedCloudDocs,
        retainedAuditNotes,
        error: 'Senha incorreta. Não foi possível confirmar a exclusão da conta.',
      };
    }
    return {
      ok: false,
      deletedCloudDocs,
      retainedAuditNotes,
      error: 'Não foi possível concluir a exclusão da conta neste momento. Tente novamente após entrar recentemente.',
    };
  }
}
