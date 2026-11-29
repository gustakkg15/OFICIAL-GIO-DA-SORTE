import { describe, it, expect, afterEach } from 'vitest';
import express from 'express';
import http from 'node:http';
import { securityHeadersMiddleware, standardizedErrorMiddleware } from '../server';
import { createCommentRaffleRouter } from './commentRaffle/router';

async function startTestApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(securityHeadersMiddleware);
  app.use('/api/comment-raffle', createCommentRaffleRouter());
  app.use(express.json({ limit: '512kb' }));
  app.post('/api/echo-test', (req, res) => {
    res.json({ received: req.body });
  });
  app.get('/api/crash-test', () => {
    throw new Error('SENSITIVE_DB_PASSWORD_SECRET_SHOULD_NOT_LEAK');
  });
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API_ROUTE_NOT_FOUND', message: 'Endpoint não encontrado.' });
  });
  app.use(standardizedErrorMiddleware);

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('Failed to bind ephemeral port');
  }
  return {
    server,
    baseUrl: `http://127.0.0.1:${address.port}`,
  };
}

describe('Fase 6 — Express Security Headers, Error Masking & Route Rate Limiting', () => {
  const servers: http.Server[] = [];

  afterEach(async () => {
    while (servers.length > 0) {
      const srv = servers.pop()!;
      await new Promise<void>((resolve) => srv.close(() => resolve()));
    }
  });

  it('sets defensive CSP & security headers without X-Frame-Options, disables X-Powered-By, and marks /api/* no-store', async () => {
    const { server, baseUrl } = await startTestApp();
    servers.push(server);

    const res = await fetch(`${baseUrl}/api/comment-raffle/status`);
    expect(res.status).toBe(200);
    expect(res.headers.get('x-powered-by')).toBeNull();
    expect(res.headers.get('x-frame-options')).toBeNull();
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin');
    expect(res.headers.get('permissions-policy')).toBe('camera=(), microphone=(), geolocation=()');
    expect(res.headers.get('x-permitted-cross-domain-policies')).toBe('none');
    expect(res.headers.get('cache-control')).toContain('no-store');
    expect(res.headers.get('content-security-policy')).toContain("object-src 'none'");
    expect(res.headers.get('content-security-policy')).toContain("default-src 'self'");
  });

  it('returns standardized JSON errors on malformed JSON, unknown /api routes, and internal exceptions without leaking stack traces', async () => {
    const { server, baseUrl } = await startTestApp();
    servers.push(server);

    const badJsonRes = await fetch(`${baseUrl}/api/echo-test`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"broken": ',
    });
    expect(badJsonRes.status).toBe(400);
    const badJsonBody = await badJsonRes.json();
    expect(badJsonBody.error).toBe('INVALID_REQUEST_BODY');
    expect(JSON.stringify(badJsonBody)).not.toContain('SyntaxError');

    const notFoundRes = await fetch(`${baseUrl}/api/non-existent`);
    expect(notFoundRes.status).toBe(404);
    const notFoundBody = await notFoundRes.json();
    expect(notFoundBody.error).toBe('API_ROUTE_NOT_FOUND');

    const crashRes = await fetch(`${baseUrl}/api/crash-test`);
    expect(crashRes.status).toBe(500);
    const crashBody = await crashRes.json();
    expect(crashBody.error).toBe('INTERNAL_SERVER_ERROR');
    expect(JSON.stringify(crashBody)).not.toContain('SENSITIVE_DB_PASSWORD_SECRET_SHOULD_NOT_LEAK');
    expect(JSON.stringify(crashBody)).not.toContain('stack');
  });

  it('enforces rate limiting on /api/comment-raffle/status after 60 requests per minute', async () => {
    const { server, baseUrl } = await startTestApp();
    servers.push(server);

    let lastStatus = 200;
    for (let i = 0; i < 61; i++) {
      const r = await fetch(`${baseUrl}/api/comment-raffle/status`);
      lastStatus = r.status;
    }
    expect(lastStatus).toBe(429);
  });
});
