import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { createCommentRaffleRouter } from './server/commentRaffle/router';
import { createPublicRaffleRouter } from './server/publicRaffle/router';

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

export const CSP_DIRECTIVES = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://apis.google.com https://www.gstatic.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: https: blob:",
  "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://*.cloudfunctions.net https://firestore.googleapis.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://www.tiktok.com https://graph.instagram.com",
  "frame-src 'self' https://*.firebaseapp.com https://accounts.google.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

// Defensive HTTP security headers (never sets X-Frame-Options to preserve preview iframe compatibility)
export function securityHeadersMiddleware(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  res.setHeader('Content-Security-Policy', CSP_DIRECTIVES);
  if (IS_PRODUCTION) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  if (req.path.startsWith('/api')) {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  }
  next();
}

// Standardized terminal error handler (never leaks stack traces or internal env/secrets)
export function standardizedErrorMiddleware(
  err: unknown,
  req: express.Request,
  res: express.Response,
  _next: express.NextFunction
) {
  const status =
    typeof (err as { status?: unknown })?.status === 'number'
      ? (err as { status: number }).status
      : typeof (err as { statusCode?: unknown })?.statusCode === 'number'
        ? (err as { statusCode: number }).statusCode
        : 500;
  const isPayloadTooLarge = status === 413 || (err as { type?: unknown })?.type === 'entity.too.large';
  const isBadJson = err instanceof SyntaxError || status === 400;

  if (isPayloadTooLarge) {
    res.status(413).json({
      error: 'PAYLOAD_TOO_LARGE',
      message: 'Os dados enviados excedem o tamanho máximo permitido.',
    });
    return;
  }

  if (isBadJson) {
    res.status(400).json({
      error: 'INVALID_REQUEST_BODY',
      message: 'Corpo da requisição inválido ou JSON malformado.',
    });
    return;
  }

  console.error(`[GIO DA SORTE] HTTP ${status} on ${req.method} ${req.path}`);
  res.status(status >= 400 && status < 600 ? status : 500).json({
    error: 'INTERNAL_SERVER_ERROR',
    message: 'Erro interno ao processar a solicitação.',
  });
}

export async function createAppServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(securityHeadersMiddleware);

  // Mount isolated Sorteio por Comentário PRO backend routes (with route-scoped JSON parser)
  app.use('/api/comment-raffle', createCommentRaffleRouter());

  // Mount sanitized public raffle summary & anti-enumeration lookup routes
  app.use('/api/public-raffles', createPublicRaffleRouter());

  // Strict JSON body limit to prevent payload flooding on all other routes
  app.use(express.json({ limit: '512kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // Ensure unknown /api/* routes return JSON 404 instead of SPA HTML
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API_ROUTE_NOT_FOUND', message: 'Endpoint não encontrado.' });
  });

  if (!IS_PRODUCTION) {
    // Prevent browsers from serving a stale cached /@vite/client module
    app.use('/@vite/client', (_req, res, next) => {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
      next();
    });

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: null,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.use(standardizedErrorMiddleware);

  return { app, httpServer };
}

// Only start listening when executed directly as entry point
const isMainModule =
  typeof process.argv[1] === 'string' &&
  (process.argv[1].endsWith('server.ts') || process.argv[1].endsWith('server.js'));

if (isMainModule) {
  createAppServer()
    .then(({ httpServer }) => {
      httpServer.listen(PORT, '0.0.0.0', () => {
        console.log(`[GIO DA SORTE] Server running on http://0.0.0.0:${PORT}`);
      });
    })
    .catch((err) => {
      console.error('[GIO DA SORTE] Failed to start server:', err);
      process.exit(1);
    });
}
