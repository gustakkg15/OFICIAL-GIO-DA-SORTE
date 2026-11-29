import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const GOOGLE_SECURETOKEN_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

interface CachedCerts {
  certs: Record<string, string>;
  expiresAtMs: number;
}

export interface VerifiedFirebaseToken {
  uid: string;
  email?: string;
  emailVerified?: boolean;
  idToken: string;
}

let cachedCerts: CachedCerts | null = null;
let cachedProjectId: string | null = null;
let cachedDatabaseId: string | null = null;

export function loadFirebaseAppletConfig(): { projectId: string; firestoreDatabaseId: string } {
  if (cachedProjectId && cachedDatabaseId) {
    return { projectId: cachedProjectId, firestoreDatabaseId: cachedDatabaseId };
  }
  const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  const raw = fs.readFileSync(configPath, 'utf8');
  const parsed = JSON.parse(raw) as { projectId?: string; firestoreDatabaseId?: string };
  if (!parsed.projectId || !parsed.firestoreDatabaseId) {
    throw new Error('firebase-applet-config.json is missing projectId or firestoreDatabaseId.');
  }
  cachedProjectId = parsed.projectId;
  cachedDatabaseId = parsed.firestoreDatabaseId;
  return { projectId: cachedProjectId, firestoreDatabaseId: cachedDatabaseId };
}

function base64UrlDecodeToBuffer(segment: string): Buffer {
  const padded = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64');
}

async function getGooglePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (cachedCerts && cachedCerts.expiresAtMs > now + 15_000) {
    return cachedCerts.certs;
  }

  const res = await fetch(GOOGLE_SECURETOKEN_CERTS_URL, {
    method: 'GET',
    redirect: 'error',
    signal: AbortSignal.timeout(5000),
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch Firebase public signing certificates (${res.status}).`);
  }

  const cacheControl = res.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSec = maxAgeMatch ? Math.min(86400, Math.max(60, Number(maxAgeMatch[1]))) : 3600;
  const certs = (await res.json()) as Record<string, string>;

  cachedCerts = {
    certs,
    expiresAtMs: now + maxAgeSec * 1000,
  };
  return certs;
}

/**
 * Cryptographically verifies a Firebase Auth ID Token (RS256) against Google's official X.509 certificates.
 * Requires zero IAM permissions and works across all Cloud Run & preview environments.
 */
export async function verifyFirebaseIdToken(
  authorizationHeader: string | undefined
): Promise<{ ok: true; user: VerifiedFirebaseToken } | { ok: false; code: string; message: string }> {
  if (!authorizationHeader || !authorizationHeader.startsWith('Bearer ')) {
    return {
      ok: false,
      code: 'AUTH_REQUIRED',
      message: 'Entre na sua conta GIO DA SORTE para executar o sorteio oficial auditável.',
    };
  }

  const idToken = authorizationHeader.slice('Bearer '.length).trim();
  if (!idToken || idToken.length > 8192) {
    return {
      ok: false,
      code: 'INVALID_TOKEN',
      message: 'Token de autenticação inválido.',
    };
  }

  const parts = idToken.split('.');
  if (parts.length !== 3) {
    return {
      ok: false,
      code: 'INVALID_TOKEN',
      message: 'Token de autenticação malformado.',
    };
  }

  const [headerB64, payloadB64, signatureB64] = parts;

  let header: Record<string, unknown>;
  let payload: Record<string, unknown>;
  try {
    header = JSON.parse(base64UrlDecodeToBuffer(headerB64).toString('utf8')) as Record<string, unknown>;
    payload = JSON.parse(base64UrlDecodeToBuffer(payloadB64).toString('utf8')) as Record<string, unknown>;
  } catch {
    return {
      ok: false,
      code: 'INVALID_TOKEN',
      message: 'Não foi possível decodificar o token de sessão.',
    };
  }

  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) {
    return {
      ok: false,
      code: 'INVALID_TOKEN_ALG',
      message: 'Assinatura de token inválida.',
    };
  }

  const { projectId } = loadFirebaseAppletConfig();
  const nowSec = Math.floor(Date.now() / 1000);

  if (payload.aud !== projectId) {
    return {
      ok: false,
      code: 'INVALID_TOKEN_AUD',
      message: 'Token não pertence a este projeto.',
    };
  }

  if (payload.iss !== `https://securetoken.google.com/${projectId}`) {
    return {
      ok: false,
      code: 'INVALID_TOKEN_ISS',
      message: 'Emissor do token inválido.',
    };
  }

  const exp = typeof payload.exp === 'number' ? payload.exp : 0;
  const iat = typeof payload.iat === 'number' ? payload.iat : 0;
  const sub = typeof payload.sub === 'string' ? payload.sub.trim() : '';

  if (exp + 30 <= nowSec) {
    return {
      ok: false,
      code: 'TOKEN_EXPIRED',
      message: 'Sua sessão expirou. Recarregue ou entre novamente para sortear.',
    };
  }

  if (iat > nowSec + 300 || !sub || sub.length > 128) {
    return {
      ok: false,
      code: 'INVALID_TOKEN_CLAIMS',
      message: 'Credenciais de sessão inválidas.',
    };
  }

  let certs: Record<string, string>;
  try {
    certs = await getGooglePublicCerts();
  } catch {
    return {
      ok: false,
      code: 'AUTH_VERIFIER_UNAVAILABLE',
      message: 'Não foi possível validar sua sessão no momento. Tente novamente.',
    };
  }

  const pem = certs[header.kid];
  if (!pem) {
    return {
      ok: false,
      code: 'UNKNOWN_TOKEN_KID',
      message: 'Chave de assinatura do token não reconhecida. Tente entrar novamente.',
    };
  }

  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${headerB64}.${payloadB64}`);
  verifier.end();

  const signature = base64UrlDecodeToBuffer(signatureB64);
  const validSig = verifier.verify(pem, signature);
  if (!validSig) {
    return {
      ok: false,
      code: 'INVALID_TOKEN_SIGNATURE',
      message: 'Assinatura criptográfica da sessão inválida.',
    };
  }

  return {
    ok: true,
    user: {
      uid: sub,
      email: typeof payload.email === 'string' ? payload.email : undefined,
      emailVerified: typeof payload.email_verified === 'boolean' ? payload.email_verified : undefined,
      idToken,
    },
  };
}
