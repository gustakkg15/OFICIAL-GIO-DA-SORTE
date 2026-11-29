export type EnvironmentName = 'development' | 'staging' | 'production';

export type EnvironmentGuardErrorCode =
  | 'MISSING_PROJECT_ID'
  | 'MISSING_DATABASE_ID'
  | 'INVALID_ENVIRONMENT'
  | 'PLACEHOLDER_CONFIG_BLOCKED'
  | 'CROSS_ENVIRONMENT_PROJECT_BLOCKED'
  | 'UNAUTHORIZED_PROJECT_ID'
  | 'INVALID_DATABASE_ID'
  | 'POLICY_CONFIGURATION_CONFLICT'
  | 'DESTRUCTIVE_OPERATION_BLOCKED';

export interface EnvironmentPolicy {
  allowedProjectIds: readonly string[];
  allowedDatabaseIds: readonly string[];
}

export type EnvironmentPolicyMap = Record<EnvironmentName, EnvironmentPolicy>;

export interface EnvironmentGuardConfig {
  projectId: string;
  databaseId?: string;
  environment?: EnvironmentName | string;
  allowedProjectIds?: readonly string[];
  allowedDatabaseIds?: readonly string[];
  requireDefaultDatabase?: boolean;
}

export interface DestructiveOperationConfig {
  projectId: string;
  databaseId?: string;
  environment?: EnvironmentName | string;
  authorizedAction: string;
}

export interface GuardResult {
  ok: boolean;
  code?: EnvironmentGuardErrorCode;
  error?: string;
}

export const DEV_EXPECTED_PROJECT_ID = 'gen-lang-client-0940172871';
export const DEV_EXPECTED_DATABASE_ID =
  'ai-studio-giodasorte-de94eb96-5c85-475b-b2ea-b3d84a301a52';
export const STAGING_EXPECTED_PROJECT_ID = 'giodasorte-staging';
export const STAGING_EXPECTED_DATABASE_ID = '(default)';

const VALID_ENVIRONMENTS: readonly EnvironmentName[] = [
  'development',
  'staging',
  'production',
];

const PLACEHOLDER_PROJECT_IDS = new Set([
  'remixed-project-id',
  'your-project-id',
  'placeholder-project-id',
]);

const PLACEHOLDER_DATABASE_IDS = new Set([
  'remixed-firestore-database-id',
  'your-database-id',
  'placeholder-database-id',
]);

export const DEFAULT_ENVIRONMENT_POLICIES: EnvironmentPolicyMap = {
  development: {
    allowedProjectIds: [DEV_EXPECTED_PROJECT_ID],
    allowedDatabaseIds: [DEV_EXPECTED_DATABASE_ID, '(default)'],
  },
  staging: {
    allowedProjectIds: [STAGING_EXPECTED_PROJECT_ID],
    allowedDatabaseIds: [STAGING_EXPECTED_DATABASE_ID],
  },
  production: {
    // Production requires explicit opt-in configuration; never silently falls back to dev or staging.
    allowedProjectIds: [],
    allowedDatabaseIds: ['(default)'],
  },
};

export const DEFAULT_AUTHORIZED_PROJECT_IDS: readonly string[] = [
  DEV_EXPECTED_PROJECT_ID,
  STAGING_EXPECTED_PROJECT_ID,
];

function parseCsvList(value: string | undefined): string[] | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }
  const items = value
    .split(',')
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);
  return items.length > 0 ? Array.from(new Set(items)) : undefined;
}

function isEnvironmentName(value: unknown): value is EnvironmentName {
  return (
    typeof value === 'string' &&
    (VALID_ENVIRONMENTS as readonly string[]).includes(value)
  );
}

function isProductionNamedProject(projectId: string): boolean {
  return /(^|[-_.])prod(uction)?($|[-_.])/i.test(projectId);
}

export class EnvironmentGuardError extends Error {
  readonly code: EnvironmentGuardErrorCode;
  readonly environment?: string;
  readonly projectId?: string;
  readonly databaseId?: string;

  constructor(
    code: EnvironmentGuardErrorCode,
    message: string,
    context?: {
      environment?: string;
      projectId?: string;
      databaseId?: string;
    }
  ) {
    super(message);
    this.name = 'EnvironmentGuardError';
    this.code = code;
    this.environment = context?.environment;
    this.projectId = context?.projectId;
    this.databaseId = context?.databaseId;
  }
}

export class EnvironmentGuard {
  private readonly policies: EnvironmentPolicyMap;

  constructor(
    overrides?: Partial<Record<EnvironmentName, Partial<EnvironmentPolicy>>>
  ) {
    this.policies = {
      development: {
        allowedProjectIds: [
          ...(overrides?.development?.allowedProjectIds ??
            DEFAULT_ENVIRONMENT_POLICIES.development.allowedProjectIds),
        ].map((id) => id.trim()),
        allowedDatabaseIds: [
          ...(overrides?.development?.allowedDatabaseIds ??
            DEFAULT_ENVIRONMENT_POLICIES.development.allowedDatabaseIds),
        ].map((id) => id.trim()),
      },
      staging: {
        allowedProjectIds: [
          ...(overrides?.staging?.allowedProjectIds ??
            DEFAULT_ENVIRONMENT_POLICIES.staging.allowedProjectIds),
        ].map((id) => id.trim()),
        allowedDatabaseIds: [
          ...(overrides?.staging?.allowedDatabaseIds ??
            DEFAULT_ENVIRONMENT_POLICIES.staging.allowedDatabaseIds),
        ].map((id) => id.trim()),
      },
      production: {
        allowedProjectIds: [
          ...(overrides?.production?.allowedProjectIds ??
            DEFAULT_ENVIRONMENT_POLICIES.production.allowedProjectIds),
        ].map((id) => id.trim()),
        allowedDatabaseIds: [
          ...(overrides?.production?.allowedDatabaseIds ??
            DEFAULT_ENVIRONMENT_POLICIES.production.allowedDatabaseIds),
        ].map((id) => id.trim()),
      },
    };

    this.assertDisjointProjectPolicies();
  }

  private assertDisjointProjectPolicies(): void {
    const projectOwner = new Map<string, EnvironmentName>();

    for (const envName of VALID_ENVIRONMENTS) {
      for (const projectId of this.policies[envName].allowedProjectIds) {
        if (!projectId) continue;
        const existingEnv = projectOwner.get(projectId);
        if (existingEnv && existingEnv !== envName) {
          throw new EnvironmentGuardError(
            'POLICY_CONFIGURATION_CONFLICT',
            `ENVIRONMENT_GUARD_ERROR: Project ID '${projectId}' cannot be authorized in both '${existingEnv}' and '${envName}'. Each environment must use an isolated Firebase project.`,
            { projectId, environment: envName }
          );
        }
        projectOwner.set(projectId, envName);
      }
    }
  }

  static fromEnv(
    env: Record<string, string | undefined> = typeof process !== 'undefined'
      ? process.env
      : {}
  ): EnvironmentGuard {
    const devProjects = parseCsvList(env.AUTHORIZED_DEV_PROJECT_IDS);
    const stagingProjects =
      parseCsvList(env.AUTHORIZED_STAGING_PROJECT_IDS) ??
      parseCsvList(env.STAGING_FIREBASE_PROJECT_ID);
    const stagingDatabases = parseCsvList(env.STAGING_FIRESTORE_DATABASE_ID);
    const prodProjects = parseCsvList(env.AUTHORIZED_PRODUCTION_PROJECT_IDS);
    const prodDatabases = parseCsvList(env.PRODUCTION_FIRESTORE_DATABASE_ID);

    return new EnvironmentGuard({
      development: devProjects ? { allowedProjectIds: devProjects } : undefined,
      staging:
        stagingProjects || stagingDatabases
          ? {
              allowedProjectIds: stagingProjects,
              allowedDatabaseIds: stagingDatabases,
            }
          : undefined,
      production:
        prodProjects || prodDatabases
          ? {
              allowedProjectIds: prodProjects,
              allowedDatabaseIds: prodDatabases,
            }
          : undefined,
    });
  }

  getPolicy(environment: EnvironmentName): EnvironmentPolicy {
    return {
      allowedProjectIds: [...this.policies[environment].allowedProjectIds],
      allowedDatabaseIds: [...this.policies[environment].allowedDatabaseIds],
    };
  }

  private findProjectOwnerEnvironment(
    projectId: string,
    excludingEnv: EnvironmentName
  ): EnvironmentName | null {
    for (const envName of VALID_ENVIRONMENTS) {
      if (envName === excludingEnv) continue;
      if (this.policies[envName].allowedProjectIds.includes(projectId)) {
        return envName;
      }
    }
    return null;
  }

  validate(config: EnvironmentGuardConfig): GuardResult {
    const {
      projectId,
      databaseId,
      environment,
      allowedProjectIds,
      allowedDatabaseIds,
      requireDefaultDatabase,
    } = config;

    if (!projectId || typeof projectId !== 'string' || projectId.trim() === '') {
      return {
        ok: false,
        code: 'MISSING_PROJECT_ID',
        error: 'ENVIRONMENT_GUARD_ERROR: Project ID is missing or empty.',
      };
    }

    const cleanProjectId = projectId.trim();

    if (PLACEHOLDER_PROJECT_IDS.has(cleanProjectId)) {
      return {
        ok: false,
        code: 'PLACEHOLDER_CONFIG_BLOCKED',
        error: `ENVIRONMENT_GUARD_ERROR: Placeholder Project ID '${cleanProjectId}' is not allowed.`,
      };
    }

    const resolvedEnv =
      typeof environment === 'string' ? environment.trim() : environment;

    if (!isEnvironmentName(resolvedEnv)) {
      return {
        ok: false,
        code: 'INVALID_ENVIRONMENT',
        error: `ENVIRONMENT_GUARD_ERROR: Invalid or missing environment '${String(environment ?? '')}'. Expected one of: development, staging, production.`,
      };
    }

    // 1. Always reject cross-environment connections (e.g., staging -> dev or staging -> prod)
    const ownerOfProject = this.findProjectOwnerEnvironment(
      cleanProjectId,
      resolvedEnv
    );
    if (ownerOfProject) {
      return {
        ok: false,
        code: 'CROSS_ENVIRONMENT_PROJECT_BLOCKED',
        error: `ENVIRONMENT_GUARD_ERROR: Cross-environment connection blocked. Environment '${resolvedEnv}' cannot connect to Project ID '${cleanProjectId}' owned by '${ownerOfProject}'.`,
      };
    }

    if (resolvedEnv !== 'production' && isProductionNamedProject(cleanProjectId)) {
      return {
        ok: false,
        code: 'CROSS_ENVIRONMENT_PROJECT_BLOCKED',
        error: `ENVIRONMENT_GUARD_ERROR: Environment '${resolvedEnv}' attempted to connect to a production-designated project ID ('${cleanProjectId}').`,
      };
    }

    // 2. Enforce exact-match project whitelist for the target environment
    const policy = this.policies[resolvedEnv];
    const effectiveAllowedProjects = allowedProjectIds
      ? allowedProjectIds.map((id) => id.trim()).filter(Boolean)
      : policy.allowedProjectIds;

    if (!effectiveAllowedProjects.includes(cleanProjectId)) {
      return {
        ok: false,
        code: 'UNAUTHORIZED_PROJECT_ID',
        error: `ENVIRONMENT_GUARD_ERROR: Project ID '${cleanProjectId}' is not in the authorized whitelist for environment '${resolvedEnv}'. Connection rejected to prevent accidental cross-environment access.`,
      };
    }

    // 3. Validate Database ID strictly (no silent fallback to '(default)' when staging/production omits or blanks it)
    const mustValidateDatabase =
      requireDefaultDatabase ?? resolvedEnv !== 'development';

    const hasExplicitDatabaseId = databaseId !== undefined;
    const cleanDbId =
      typeof databaseId === 'string' ? databaseId.trim() : '';

    if (cleanDbId && PLACEHOLDER_DATABASE_IDS.has(cleanDbId)) {
      return {
        ok: false,
        code: 'PLACEHOLDER_CONFIG_BLOCKED',
        error: `ENVIRONMENT_GUARD_ERROR: Placeholder Database ID '${cleanDbId}' is not allowed.`,
      };
    }

    if (mustValidateDatabase) {
      if (!cleanDbId) {
        return {
          ok: false,
          code: 'MISSING_DATABASE_ID',
          error: `ENVIRONMENT_GUARD_ERROR: Database ID is missing or empty for environment '${resolvedEnv}'. Expected '${policy.allowedDatabaseIds.join(', ')}'.`,
        };
      }

      const effectiveAllowedDatabases = allowedDatabaseIds
        ? allowedDatabaseIds.map((id) => id.trim()).filter(Boolean)
        : policy.allowedDatabaseIds;

      if (!effectiveAllowedDatabases.includes(cleanDbId)) {
        return {
          ok: false,
          code: 'INVALID_DATABASE_ID',
          error: `ENVIRONMENT_GUARD_ERROR: Database ID must be strictly '${effectiveAllowedDatabases.join("' or '")}' for environment '${resolvedEnv}', received '${cleanDbId}'.`,
        };
      }
    } else if (hasExplicitDatabaseId) {
      if (!cleanDbId) {
        return {
          ok: false,
          code: 'MISSING_DATABASE_ID',
          error: `ENVIRONMENT_GUARD_ERROR: Database ID cannot be empty for environment '${resolvedEnv}'.`,
        };
      }

      const effectiveAllowedDatabases = allowedDatabaseIds
        ? allowedDatabaseIds.map((id) => id.trim()).filter(Boolean)
        : policy.allowedDatabaseIds;

      if (
        effectiveAllowedDatabases.length > 0 &&
        !effectiveAllowedDatabases.includes(cleanDbId)
      ) {
        return {
          ok: false,
          code: 'INVALID_DATABASE_ID',
          error: `ENVIRONMENT_GUARD_ERROR: Database ID '${cleanDbId}' is not authorized for environment '${resolvedEnv}'.`,
        };
      }
    }

    return { ok: true };
  }

  assertValid(config: EnvironmentGuardConfig): void {
    const result = this.validate(config);
    if (!result.ok) {
      throw new EnvironmentGuardError(
        result.code ?? 'UNAUTHORIZED_PROJECT_ID',
        result.error ?? 'ENVIRONMENT_GUARD_VIOLATION',
        {
          environment:
            typeof config.environment === 'string'
              ? config.environment
              : undefined,
          projectId: config.projectId,
          databaseId: config.databaseId,
        }
      );
    }
  }

  validateDestructiveOperation(config: DestructiveOperationConfig): GuardResult {
    const resolvedEnv =
      typeof config.environment === 'string'
        ? config.environment.trim()
        : config.environment;

    if (resolvedEnv === 'production') {
      return {
        ok: false,
        code: 'DESTRUCTIVE_OPERATION_BLOCKED',
        error: `DESTRUCTIVE_OPERATION_BLOCKED: Action '${config.authorizedAction}' is permanently blocked in production.`,
      };
    }

    const guard = this.validate({
      projectId: config.projectId,
      databaseId: config.databaseId,
      environment: resolvedEnv,
    });

    if (!guard.ok) {
      return {
        ok: false,
        code: 'DESTRUCTIVE_OPERATION_BLOCKED',
        error: `DESTRUCTIVE_OPERATION_BLOCKED: Action '${config.authorizedAction}' rejected due to environment guard failure: ${guard.error}`,
      };
    }

    return { ok: true };
  }

  assertDestructiveOperation(config: DestructiveOperationConfig): void {
    const result = this.validateDestructiveOperation(config);
    if (!result.ok) {
      throw new EnvironmentGuardError(
        result.code ?? 'DESTRUCTIVE_OPERATION_BLOCKED',
        result.error ?? 'DESTRUCTIVE_OPERATION_BLOCKED',
        {
          environment:
            typeof config.environment === 'string'
              ? config.environment
              : undefined,
          projectId: config.projectId,
          databaseId: config.databaseId,
        }
      );
    }
  }
}

const defaultEnvironmentGuard = new EnvironmentGuard();

export function validateEnvironmentGuard(
  config: EnvironmentGuardConfig
): GuardResult {
  return defaultEnvironmentGuard.validate(config);
}

export function assertEnvironmentGuard(config: EnvironmentGuardConfig): void {
  defaultEnvironmentGuard.assertValid(config);
}

export function validateDestructiveOperation(
  config: DestructiveOperationConfig
): GuardResult {
  return defaultEnvironmentGuard.validateDestructiveOperation(config);
}
