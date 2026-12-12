import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createCommentRaffleRouter } from './server/commentRaffle/router';
import { createPublicRaffleRouter } from './server/publicRaffle/router';
import { EPHEMERAL_QUERY_PARAMS, isKnownPublicPath } from './src/seo/routeRegistry';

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

const SEO_STATIC_FILES: ReadonlyArray<{
  route: string;
  filename: string;
  contentType: string;
}> = [
  { route: '/robots.txt', filename: 'robots.txt', contentType: 'text/plain; charset=utf-8' },
  { route: '/sitemap.xml', filename: 'sitemap.xml', contentType: 'application/xml; charset=utf-8' },
  { route: '/llms.txt', filename: 'llms.txt', contentType: 'text/plain; charset=utf-8' },
];

const NOT_FOUND_HTML = `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="robots" content="noindex, nofollow" />
    <title>Página não encontrada | GIO DA SORTE</title>
    <style>
      body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #0A0B0F; color: #F2F3F5; font-family: system-ui, -apple-system, sans-serif; padding: 24px; }
      main { max-width: 440px; text-align: center; background: #12151E; border: 1px solid rgba(255,255,255,0.1); border-radius: 16px; padding: 32px 24px; }
      h1 { margin: 0 0 12px; font-size: 24px; }
      p { margin: 0 0 24px; color: #A0A8B8; line-height: 1.5; font-size: 15px; }
      a { display: inline-block; padding: 12px 20px; border-radius: 10px; background: #10B981; color: #04130D; font-weight: 700; text-decoration: none; }
    </style>
  </head>
  <body>
    <main>
      <h1>404 — Página não encontrada</h1>
      <p>O endereço acessado não existe no GIO DA SORTE. Volte para a mesa principal para realizar ou consultar sorteios.</p>
      <a href="/">Ir para o GIO DA SORTE</a>
    </main>
  </body>
</html>`;

export function createSeoStaticRouter(primaryDir: string, fallbackDir?: string): express.Router {
  const router = express.Router();

  for (const entry of SEO_STATIC_FILES) {
    router.get(entry.route, (_req, res) => {
      const primaryPath = path.join(primaryDir, entry.filename);
      const fallbackPath = fallbackDir ? path.join(fallbackDir, entry.filename) : null;
      const targetPath = fs.existsSync(primaryPath)
        ? primaryPath
        : fallbackPath && fs.existsSync(fallbackPath)
          ? fallbackPath
          : null;

      if (!targetPath) {
        res.status(404).type('text/plain; charset=utf-8').send('Not Found');
        return;
      }

      res.setHeader('Content-Type', entry.contentType);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.sendFile(targetPath);
    });
  }

  return router;
}

function hasEphemeralQueryOnRequest(req: express.Request): boolean {
  const query = req.query || {};
  return EPHEMERAL_QUERY_PARAMS.some((key) => {
    const val = query[key];
    return typeof val === 'string' && val.trim().length > 0;
  });
}

export function createProductionFrontendRouter(distDir: string): express.Router {
  const router = express.Router();
  const assetsPrefix = path.resolve(distDir, 'assets') + path.sep;

  router.use(
    express.static(distDir, {
      index: false,
      setHeaders(res, filePath) {
        const resolved = path.resolve(filePath);
        if (resolved.startsWith(assetsPrefix)) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          return;
        }
        if (
          resolved.endsWith('.html') ||
          resolved.endsWith('sw.js') ||
          resolved.endsWith('registerSW.js') ||
          resolved.endsWith('.webmanifest')
        ) {
          res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
          return;
        }
        res.setHeader('Cache-Control', 'public, max-age=86400');
      },
    })
  );

  router.get('*', (req, res) => {
    if (isKnownPublicPath(req.path)) {
      res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
      if (hasEphemeralQueryOnRequest(req)) {
        res.setHeader('X-Robots-Tag', 'noindex, follow');
      }
      res.sendFile(path.join(distDir, 'index.html'));
      return;
    }

    res.status(404);
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(NOT_FOUND_HTML);
  });

  return router;
}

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

  const publicDir = path.resolve(process.cwd(), 'public');
  const distDir = path.resolve(process.cwd(), 'dist');

  // Serve canonical crawl/discovery files explicitly before Vite/SPA middleware
  app.use(createSeoStaticRouter(IS_PRODUCTION ? distDir : publicDir, publicDir));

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
    app.use(createProductionFrontendRouter(distDir));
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
