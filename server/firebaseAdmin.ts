import { getApp, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { loadFirebaseAppletConfig } from './commentRaffle/firebaseTokenVerifier';
import { EnvironmentGuard } from '../src/utils/environmentGuard';

let cachedAdminApp: App | null = null;
let cachedAdminFirestore: Firestore | null = null;

/**
 * Resolves the target backend deployment environment.
 * Explicit APP_ENV / GIO_ENV takes precedence and fails closed if invalid.
 */
export function resolveBackendEnvironment(
  env: Record<string, string | undefined> = process.env
): string {
  if (env.APP_ENV !== undefined) {
    return env.APP_ENV.trim();
  }
  if (env.GIO_ENV !== undefined) {
    return env.GIO_ENV.trim();
  }
  if (env.NODE_ENV === 'staging') {
    return 'staging';
  }
  if (env.NODE_ENV === 'production') {
    return 'production';
  }
  if (env.NODE_ENV === 'development' || env.NODE_ENV === 'test' || !env.NODE_ENV) {
    return 'development';
  }
  return env.NODE_ENV.trim();
}

/**
 * Validates Firebase Project ID and Firestore Database ID via EnvironmentGuard
 * before any Firebase Admin SDK initialization occurs.
 */
export function assertValidBackendConfig(
  projectId: string,
  firestoreDatabaseId: string,
  env: Record<string, string | undefined> = process.env,
  guard: EnvironmentGuard = EnvironmentGuard.fromEnv(env)
): void {
  const environment = resolveBackendEnvironment(env);
  guard.assertValid({
    projectId,
    databaseId: firestoreDatabaseId,
    environment,
    requireDefaultDatabase: environment !== 'development',
  });
}

/**
 * Clears cached Firebase Admin singletons (intended for isolated unit tests).
 */
export function resetFirebaseAdminCache(): void {
  cachedAdminApp = null;
  cachedAdminFirestore = null;
}

/**
 * Initializes and returns the singleton Firebase Admin App using Application Default Credentials
 * (Cloud Run Service Account in production, or FIRESTORE_EMULATOR_HOST locally in tests).
 */
export function getFirebaseAdminApp(): App {
  if (cachedAdminApp) {
    return cachedAdminApp;
  }

  const { projectId, firestoreDatabaseId } = loadFirebaseAppletConfig();
  assertValidBackendConfig(projectId, firestoreDatabaseId);

  const app = getApps().length > 0 ? getApp() : initializeApp({ projectId });
  cachedAdminApp = app;
  return app;
}

/**
 * Returns the singleton Firebase Admin Firestore client bound strictly to the configured
 * `firestoreDatabaseId` from `firebase-applet-config.json`.
 */
export function getAdminFirestore(): Firestore {
  if (cachedAdminFirestore) {
    return cachedAdminFirestore;
  }

  const { projectId, firestoreDatabaseId } = loadFirebaseAppletConfig();
  assertValidBackendConfig(projectId, firestoreDatabaseId);

  const app = getFirebaseAdminApp();
  const db =
    firestoreDatabaseId && firestoreDatabaseId !== '(default)'
      ? getFirestore(app, firestoreDatabaseId)
      : getFirestore(app);

  cachedAdminFirestore = db;
  return db;
}
