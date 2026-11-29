import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEV_EXPECTED_DATABASE_ID,
  DEV_EXPECTED_PROJECT_ID,
  EnvironmentGuardError,
  STAGING_EXPECTED_DATABASE_ID,
  STAGING_EXPECTED_PROJECT_ID,
} from '../src/utils/environmentGuard';

const mockGetApps = vi.fn();
const mockGetApp = vi.fn();
const mockInitializeApp = vi.fn();
const mockGetFirestore = vi.fn();
const mockLoadFirebaseAppletConfig = vi.fn();

vi.mock('firebase-admin/app', () => ({
  getApps: (...args: unknown[]) => mockGetApps(...args),
  getApp: (...args: unknown[]) => mockGetApp(...args),
  initializeApp: (...args: unknown[]) => mockInitializeApp(...args),
}));

vi.mock('firebase-admin/firestore', () => ({
  getFirestore: (...args: unknown[]) => mockGetFirestore(...args),
}));

vi.mock('./commentRaffle/firebaseTokenVerifier', () => ({
  loadFirebaseAppletConfig: () => mockLoadFirebaseAppletConfig(),
}));

import {
  assertValidBackendConfig,
  getAdminFirestore,
  getFirebaseAdminApp,
  resetFirebaseAdminCache,
  resolveBackendEnvironment,
} from './firebaseAdmin';

describe('Backend Firebase Admin Initialization Guard (Staging & Cross-Project Protection)', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();
    resetFirebaseAdminCache();
    mockGetApps.mockReturnValue([]);
    mockInitializeApp.mockImplementation((opts: { projectId: string }) => ({
      name: '[DEFAULT]',
      options: opts,
    }));
    mockGetFirestore.mockImplementation((app: unknown, dbId?: string) => ({
      app,
      databaseId: dbId ?? '(default)',
    }));
    delete process.env.APP_ENV;
    delete process.env.GIO_ENV;
    delete process.env.AUTHORIZED_STAGING_PROJECT_IDS;
    delete process.env.AUTHORIZED_PRODUCTION_PROJECT_IDS;
    delete process.env.AUTHORIZED_DEV_PROJECT_IDS;
    delete process.env.STAGING_FIREBASE_PROJECT_ID;
    delete process.env.STAGING_FIRESTORE_DATABASE_ID;
  });

  afterEach(() => {
    resetFirebaseAdminCache();
    process.env = { ...originalEnv };
  });

  it('halts backend initialization in staging when Project ID points to development project (cross-project block)', () => {
    process.env.APP_ENV = 'staging';
    mockLoadFirebaseAppletConfig.mockReturnValue({
      projectId: DEV_EXPECTED_PROJECT_ID,
      firestoreDatabaseId: '(default)',
    });

    expect(() => getFirebaseAdminApp()).toThrowError(EnvironmentGuardError);
    expect(() => getAdminFirestore()).toThrowError(EnvironmentGuardError);

    try {
      getFirebaseAdminApp();
    } catch (err) {
      expect((err as EnvironmentGuardError).code).toBe(
        'CROSS_ENVIRONMENT_PROJECT_BLOCKED'
      );
    }

    expect(mockInitializeApp).not.toHaveBeenCalled();
    expect(mockGetFirestore).not.toHaveBeenCalled();
  });

  it('halts backend initialization in staging when Project ID points to production project', () => {
    process.env.NODE_ENV = 'staging';
    process.env.AUTHORIZED_PRODUCTION_PROJECT_IDS = 'giodasorte-prod-01';
    mockLoadFirebaseAppletConfig.mockReturnValue({
      projectId: 'giodasorte-prod-01',
      firestoreDatabaseId: '(default)',
    });

    try {
      getAdminFirestore();
      expect.unreachable('Expected cross-project production block in staging');
    } catch (err) {
      expect(err).toBeInstanceOf(EnvironmentGuardError);
      expect((err as EnvironmentGuardError).code).toBe(
        'CROSS_ENVIRONMENT_PROJECT_BLOCKED'
      );
    }

    expect(mockInitializeApp).not.toHaveBeenCalled();
    expect(mockGetFirestore).not.toHaveBeenCalled();
  });

  it('halts backend initialization in staging when Project ID diverges from giodasorte-staging', () => {
    process.env.APP_ENV = 'staging';
    mockLoadFirebaseAppletConfig.mockReturnValue({
      projectId: 'wrong-staging-project',
      firestoreDatabaseId: '(default)',
    });

    try {
      getFirebaseAdminApp();
      expect.unreachable('Expected unauthorized project ID error');
    } catch (err) {
      expect(err).toBeInstanceOf(EnvironmentGuardError);
      expect((err as EnvironmentGuardError).code).toBe('UNAUTHORIZED_PROJECT_ID');
    }

    expect(mockInitializeApp).not.toHaveBeenCalled();
    expect(mockGetFirestore).not.toHaveBeenCalled();
  });

  it('halts backend initialization in staging when Database ID diverges from (default)', () => {
    process.env.APP_ENV = 'staging';
    mockLoadFirebaseAppletConfig.mockReturnValue({
      projectId: STAGING_EXPECTED_PROJECT_ID,
      firestoreDatabaseId: 'staging-db',
    });

    try {
      getAdminFirestore();
      expect.unreachable('Expected INVALID_DATABASE_ID error');
    } catch (err) {
      expect(err).toBeInstanceOf(EnvironmentGuardError);
      expect((err as EnvironmentGuardError).code).toBe('INVALID_DATABASE_ID');
    }

    expect(mockInitializeApp).not.toHaveBeenCalled();
    expect(mockGetFirestore).not.toHaveBeenCalled();
  });

  it('halts backend initialization in staging when Database ID is the development named database', () => {
    process.env.APP_ENV = 'staging';
    mockLoadFirebaseAppletConfig.mockReturnValue({
      projectId: STAGING_EXPECTED_PROJECT_ID,
      firestoreDatabaseId: DEV_EXPECTED_DATABASE_ID,
    });

    expect(() => getFirebaseAdminApp()).toThrowError(EnvironmentGuardError);
    expect(() => getAdminFirestore()).toThrowError(EnvironmentGuardError);
    expect(mockInitializeApp).not.toHaveBeenCalled();
    expect(mockGetFirestore).not.toHaveBeenCalled();
  });

  it('halts backend initialization in staging when Database ID is empty or missing', () => {
    process.env.APP_ENV = 'staging';
    mockLoadFirebaseAppletConfig.mockReturnValue({
      projectId: STAGING_EXPECTED_PROJECT_ID,
      firestoreDatabaseId: '',
    });

    try {
      getAdminFirestore();
      expect.unreachable('Expected MISSING_DATABASE_ID error');
    } catch (err) {
      expect(err).toBeInstanceOf(EnvironmentGuardError);
      expect((err as EnvironmentGuardError).code).toBe('MISSING_DATABASE_ID');
    }

    expect(mockInitializeApp).not.toHaveBeenCalled();
    expect(mockGetFirestore).not.toHaveBeenCalled();
  });

  it('halts backend initialization when firebase-applet-config contains remix placeholders', () => {
    process.env.APP_ENV = 'staging';
    mockLoadFirebaseAppletConfig.mockReturnValue({
      projectId: 'remixed-project-id',
      firestoreDatabaseId: 'remixed-firestore-database-id',
    });

    try {
      getFirebaseAdminApp();
      expect.unreachable('Expected PLACEHOLDER_CONFIG_BLOCKED error');
    } catch (err) {
      expect(err).toBeInstanceOf(EnvironmentGuardError);
      expect((err as EnvironmentGuardError).code).toBe('PLACEHOLDER_CONFIG_BLOCKED');
    }

    expect(mockInitializeApp).not.toHaveBeenCalled();
  });

  it('initializes Firebase Admin App and (default) Firestore cleanly when staging config matches exactly', () => {
    process.env.APP_ENV = 'staging';
    mockLoadFirebaseAppletConfig.mockReturnValue({
      projectId: STAGING_EXPECTED_PROJECT_ID,
      firestoreDatabaseId: STAGING_EXPECTED_DATABASE_ID,
    });

    const db = getAdminFirestore() as unknown as {
      app: { options: { projectId: string } };
      databaseId: string;
    };

    expect(mockInitializeApp).toHaveBeenCalledTimes(1);
    expect(mockInitializeApp).toHaveBeenCalledWith({
      projectId: STAGING_EXPECTED_PROJECT_ID,
    });
    // Default database MUST call getFirestore(app) without a second named-DB argument
    expect(mockGetFirestore).toHaveBeenCalledTimes(1);
    expect(mockGetFirestore).toHaveBeenCalledWith(db.app);
    expect(db.databaseId).toBe('(default)');
  });

  it('halts development backend initialization if pointed at the staging project (cross-project block)', () => {
    process.env.APP_ENV = 'development';
    mockLoadFirebaseAppletConfig.mockReturnValue({
      projectId: STAGING_EXPECTED_PROJECT_ID,
      firestoreDatabaseId: '(default)',
    });

    try {
      getFirebaseAdminApp();
      expect.unreachable('Expected dev -> staging cross-project block');
    } catch (err) {
      expect(err).toBeInstanceOf(EnvironmentGuardError);
      expect((err as EnvironmentGuardError).code).toBe(
        'CROSS_ENVIRONMENT_PROJECT_BLOCKED'
      );
    }

    expect(mockInitializeApp).not.toHaveBeenCalled();
    expect(mockGetFirestore).not.toHaveBeenCalled();
  });

  it('preserves development backend initialization with the configured named dev database', () => {
    process.env.APP_ENV = 'development';
    mockLoadFirebaseAppletConfig.mockReturnValue({
      projectId: DEV_EXPECTED_PROJECT_ID,
      firestoreDatabaseId: DEV_EXPECTED_DATABASE_ID,
    });

    const db = getAdminFirestore() as unknown as {
      app: { options: { projectId: string } };
      databaseId: string;
    };

    expect(mockInitializeApp).toHaveBeenCalledWith({
      projectId: DEV_EXPECTED_PROJECT_ID,
    });
    expect(mockGetFirestore).toHaveBeenCalledWith(db.app, DEV_EXPECTED_DATABASE_ID);
  });

  it('fails closed when APP_ENV contains an unknown environment name', () => {
    expect(resolveBackendEnvironment({ APP_ENV: 'staging' })).toBe('staging');
    expect(resolveBackendEnvironment({ APP_ENV: 'unknown-env' })).toBe('unknown-env');

    expect(() =>
      assertValidBackendConfig(STAGING_EXPECTED_PROJECT_ID, '(default)', {
        APP_ENV: 'unknown-env',
      })
    ).toThrowError(EnvironmentGuardError);
  });
});
