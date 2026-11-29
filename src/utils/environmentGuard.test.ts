import { describe, expect, it } from 'vitest';
import {
  DEV_EXPECTED_DATABASE_ID,
  DEV_EXPECTED_PROJECT_ID,
  EnvironmentGuard,
  EnvironmentGuardError,
  STAGING_EXPECTED_DATABASE_ID,
  STAGING_EXPECTED_PROJECT_ID,
  assertEnvironmentGuard,
  validateDestructiveOperation,
  validateEnvironmentGuard,
} from './environmentGuard';

describe('EnvironmentGuard Class — Cross-Project Isolation & Staging Protection', () => {
  describe('Policy Integrity & Construction', () => {
    it('enforces disjoint project IDs across environments and rejects overlapping policies', () => {
      expect(
        () =>
          new EnvironmentGuard({
            development: { allowedProjectIds: ['shared-project-id'] },
            staging: { allowedProjectIds: ['shared-project-id'] },
          })
      ).toThrowError(EnvironmentGuardError);

      try {
        new EnvironmentGuard({
          staging: { allowedProjectIds: [STAGING_EXPECTED_PROJECT_ID] },
          production: { allowedProjectIds: [STAGING_EXPECTED_PROJECT_ID] },
        });
        expect.unreachable('Expected POLICY_CONFIGURATION_CONFLICT to be thrown');
      } catch (err) {
        expect(err).toBeInstanceOf(EnvironmentGuardError);
        expect((err as EnvironmentGuardError).code).toBe(
          'POLICY_CONFIGURATION_CONFLICT'
        );
      }
    });

    it('exposes defensive copies of policies via getPolicy()', () => {
      const guard = new EnvironmentGuard();
      const stagingPolicy = guard.getPolicy('staging');
      expect(stagingPolicy.allowedProjectIds).toEqual([STAGING_EXPECTED_PROJECT_ID]);
      expect(stagingPolicy.allowedDatabaseIds).toEqual([STAGING_EXPECTED_DATABASE_ID]);

      (stagingPolicy.allowedProjectIds as string[]).push('injected-project');
      expect(guard.getPolicy('staging').allowedProjectIds).toEqual([
        STAGING_EXPECTED_PROJECT_ID,
      ]);
    });

    it('loads isolated overrides safely via EnvironmentGuard.fromEnv()', () => {
      const guard = EnvironmentGuard.fromEnv({
        AUTHORIZED_STAGING_PROJECT_IDS: 'giodasorte-staging-eu',
        STAGING_FIRESTORE_DATABASE_ID: '(default)',
        AUTHORIZED_PRODUCTION_PROJECT_IDS: 'giodasorte-live-prod',
      });

      expect(
        guard.validate({
          projectId: 'giodasorte-staging-eu',
          databaseId: '(default)',
          environment: 'staging',
        })
      ).toEqual({ ok: true });

      const crossAttempt = guard.validate({
        projectId: 'giodasorte-live-prod',
        databaseId: '(default)',
        environment: 'staging',
      });
      expect(crossAttempt.ok).toBe(false);
      expect(crossAttempt.code).toBe('CROSS_ENVIRONMENT_PROJECT_BLOCKED');
    });
  });

  describe('Staging Configuration Validation', () => {
    const guard = new EnvironmentGuard({
      production: { allowedProjectIds: ['giodasorte-prod-live'] },
    });

    it('allows staging ONLY with exact authorized Project ID and (default) Database ID', () => {
      const result = guard.validate({
        projectId: STAGING_EXPECTED_PROJECT_ID,
        databaseId: STAGING_EXPECTED_DATABASE_ID,
        environment: 'staging',
      });
      expect(result).toEqual({ ok: true });
      expect(() =>
        guard.assertValid({
          projectId: STAGING_EXPECTED_PROJECT_ID,
          databaseId: STAGING_EXPECTED_DATABASE_ID,
          environment: 'staging',
        })
      ).not.toThrow();
    });

    it('blocks staging -> development cross-project connection even with (default) DB', () => {
      const result = guard.validate({
        projectId: DEV_EXPECTED_PROJECT_ID,
        databaseId: '(default)',
        environment: 'staging',
      });
      expect(result.ok).toBe(false);
      expect(result.code).toBe('CROSS_ENVIRONMENT_PROJECT_BLOCKED');
      expect(result.error).toContain('Cross-environment connection blocked');
    });

    it('blocks staging -> production cross-project connection (configured prod project)', () => {
      const result = guard.validate({
        projectId: 'giodasorte-prod-live',
        databaseId: '(default)',
        environment: 'staging',
      });
      expect(result.ok).toBe(false);
      expect(result.code).toBe('CROSS_ENVIRONMENT_PROJECT_BLOCKED');
    });

    it('blocks staging -> production-named project even when passed in custom allowlist', () => {
      const result = guard.validate({
        projectId: 'gen-lang-client-0940172871-prod',
        databaseId: '(default)',
        environment: 'staging',
        allowedProjectIds: ['gen-lang-client-0940172871-prod'],
      });
      expect(result.ok).toBe(false);
      expect(result.code).toBe('CROSS_ENVIRONMENT_PROJECT_BLOCKED');
      expect(result.error).toContain('production-designated project ID');
    });

    it('blocks staging with any unknown/unauthorized Project ID', () => {
      const result = guard.validate({
        projectId: 'unauthorized-external-project',
        databaseId: '(default)',
        environment: 'staging',
      });
      expect(result.ok).toBe(false);
      expect(result.code).toBe('UNAUTHORIZED_PROJECT_ID');
    });

    it('blocks staging when Database ID diverges from (default) (e.g., staging-db or dev databaseId)', () => {
      const namedDbResult = guard.validate({
        projectId: STAGING_EXPECTED_PROJECT_ID,
        databaseId: 'staging-db',
        environment: 'staging',
      });
      expect(namedDbResult.ok).toBe(false);
      expect(namedDbResult.code).toBe('INVALID_DATABASE_ID');
      expect(namedDbResult.error).toContain("'(default)'");

      const devDbResult = guard.validate({
        projectId: STAGING_EXPECTED_PROJECT_ID,
        databaseId: DEV_EXPECTED_DATABASE_ID,
        environment: 'staging',
      });
      expect(devDbResult.ok).toBe(false);
      expect(devDbResult.code).toBe('INVALID_DATABASE_ID');
    });

    it('blocks staging when Database ID is missing, undefined, or blank (no silent fallback)', () => {
      const undefinedDb = guard.validate({
        projectId: STAGING_EXPECTED_PROJECT_ID,
        databaseId: undefined,
        environment: 'staging',
      });
      expect(undefinedDb.ok).toBe(false);
      expect(undefinedDb.code).toBe('MISSING_DATABASE_ID');

      const blankDb = guard.validate({
        projectId: STAGING_EXPECTED_PROJECT_ID,
        databaseId: '   ',
        environment: 'staging',
      });
      expect(blankDb.ok).toBe(false);
      expect(blankDb.code).toBe('MISSING_DATABASE_ID');
    });
  });

  describe('Bidirectional Cross-Environment Isolation (Dev <-> Staging <-> Prod)', () => {
    const guard = new EnvironmentGuard({
      production: { allowedProjectIds: ['giodasorte-production'] },
    });

    it('blocks development -> staging cross-project connection', () => {
      const result = guard.validate({
        projectId: STAGING_EXPECTED_PROJECT_ID,
        databaseId: '(default)',
        environment: 'development',
      });
      expect(result.ok).toBe(false);
      expect(result.code).toBe('CROSS_ENVIRONMENT_PROJECT_BLOCKED');
    });

    it('blocks development -> production cross-project connection', () => {
      const result = guard.validate({
        projectId: 'giodasorte-production',
        databaseId: '(default)',
        environment: 'development',
      });
      expect(result.ok).toBe(false);
      expect(result.code).toBe('CROSS_ENVIRONMENT_PROJECT_BLOCKED');
    });

    it('blocks production -> staging and production -> development cross-project connections', () => {
      const prodToStaging = guard.validate({
        projectId: STAGING_EXPECTED_PROJECT_ID,
        databaseId: '(default)',
        environment: 'production',
      });
      expect(prodToStaging.ok).toBe(false);
      expect(prodToStaging.code).toBe('CROSS_ENVIRONMENT_PROJECT_BLOCKED');

      const prodToDev = guard.validate({
        projectId: DEV_EXPECTED_PROJECT_ID,
        databaseId: '(default)',
        environment: 'production',
      });
      expect(prodToDev.ok).toBe(false);
      expect(prodToDev.code).toBe('CROSS_ENVIRONMENT_PROJECT_BLOCKED');
    });

    it('fails closed in production when no production project IDs are configured', () => {
      const defaultGuard = new EnvironmentGuard();
      const result = defaultGuard.validate({
        projectId: 'any-project-id',
        databaseId: '(default)',
        environment: 'production',
      });
      expect(result.ok).toBe(false);
      expect(result.code).toBe('UNAUTHORIZED_PROJECT_ID');
    });
  });

  describe('Input Sanitization, Placeholders, Error Handling & Development Preservation', () => {
    const guard = new EnvironmentGuard();

    it('blocks missing, empty, or whitespace-only Project IDs', () => {
      expect(
        guard.validate({
          projectId: '',
          databaseId: '(default)',
          environment: 'staging',
        }).code
      ).toBe('MISSING_PROJECT_ID');

      expect(
        guard.validate({
          projectId: '   ',
          databaseId: '(default)',
          environment: 'development',
        }).code
      ).toBe('MISSING_PROJECT_ID');
    });

    it('blocks remix/template placeholder Project IDs and Database IDs', () => {
      expect(
        guard.validate({
          projectId: 'remixed-project-id',
          databaseId: '(default)',
          environment: 'staging',
        }).code
      ).toBe('PLACEHOLDER_CONFIG_BLOCKED');

      expect(
        guard.validate({
          projectId: STAGING_EXPECTED_PROJECT_ID,
          databaseId: 'remixed-firestore-database-id',
          environment: 'staging',
        }).code
      ).toBe('PLACEHOLDER_CONFIG_BLOCKED');
    });

    it('blocks missing or invalid environment names without silent fallback', () => {
      expect(
        guard.validate({
          projectId: STAGING_EXPECTED_PROJECT_ID,
          databaseId: '(default)',
          environment: undefined,
        }).code
      ).toBe('INVALID_ENVIRONMENT');

      expect(
        guard.validate({
          projectId: STAGING_EXPECTED_PROJECT_ID,
          databaseId: '(default)',
          environment: 'qa-unknown',
        }).code
      ).toBe('INVALID_ENVIRONMENT');
    });

    it('throws typed EnvironmentGuardError via assertValid()', () => {
      try {
        guard.assertValid({
          projectId: DEV_EXPECTED_PROJECT_ID,
          databaseId: DEV_EXPECTED_DATABASE_ID,
          environment: 'staging',
        });
        expect.unreachable('Expected assertValid to throw');
      } catch (err) {
        expect(err).toBeInstanceOf(EnvironmentGuardError);
        const guardErr = err as EnvironmentGuardError;
        expect(guardErr.code).toBe('CROSS_ENVIRONMENT_PROJECT_BLOCKED');
        expect(guardErr.environment).toBe('staging');
        expect(guardErr.projectId).toBe(DEV_EXPECTED_PROJECT_ID);
      }
    });

    it('preserves explicit development configuration with custom Firestore Database ID', () => {
      const result = guard.validate({
        projectId: DEV_EXPECTED_PROJECT_ID,
        databaseId: DEV_EXPECTED_DATABASE_ID,
        environment: 'development',
      });
      expect(result).toEqual({ ok: true });
    });

    it('blocks destructive operations in production and unauthorized/cross-project targets', () => {
      const prodGuard = new EnvironmentGuard({
        production: { allowedProjectIds: ['giodasorte-prod-live'] },
      });

      const prodDestructive = prodGuard.validateDestructiveOperation({
        projectId: 'giodasorte-prod-live',
        databaseId: '(default)',
        environment: 'production',
        authorizedAction: 'WIPE_TEST_DATA',
      });
      expect(prodDestructive.ok).toBe(false);
      expect(prodDestructive.code).toBe('DESTRUCTIVE_OPERATION_BLOCKED');

      expect(() =>
        prodGuard.assertDestructiveOperation({
          projectId: DEV_EXPECTED_PROJECT_ID,
          databaseId: '(default)',
          environment: 'staging',
          authorizedAction: 'SEED_STAGING',
        })
      ).toThrowError(EnvironmentGuardError);

      const safeStagingDestructive = prodGuard.validateDestructiveOperation({
        projectId: STAGING_EXPECTED_PROJECT_ID,
        databaseId: '(default)',
        environment: 'staging',
        authorizedAction: 'RESET_STAGING_SYNTHETIC_DATA',
      });
      expect(safeStagingDestructive).toEqual({ ok: true });
    });

    it('maintains backward-compatible function exports', () => {
      expect(
        validateEnvironmentGuard({
          projectId: STAGING_EXPECTED_PROJECT_ID,
          databaseId: '(default)',
          environment: 'staging',
        }).ok
      ).toBe(true);

      expect(() =>
        assertEnvironmentGuard({
          projectId: 'bad-project',
          databaseId: '(default)',
          environment: 'staging',
        })
      ).toThrowError(EnvironmentGuardError);

      expect(
        validateDestructiveOperation({
          projectId: DEV_EXPECTED_PROJECT_ID,
          databaseId: DEV_EXPECTED_DATABASE_ID,
          environment: 'development',
          authorizedAction: 'SEED_DEV_FIXTURES',
        }).ok
      ).toBe(true);
    });
  });
});
