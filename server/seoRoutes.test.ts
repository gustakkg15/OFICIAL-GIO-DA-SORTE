import { afterEach, describe, expect, it } from 'vitest';
import express from 'express';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import {
  createProductionFrontendRouter,
  createSeoStaticRouter,
  securityHeadersMiddleware,
} from '../server';

async function startSeoTestServer() {
  const tempDist = fs.mkdtempSync(path.join(os.tmpdir(), 'gio-seo-dist-'));
  fs.mkdirSync(path.join(tempDist, 'assets'), { recursive: true });
  fs.writeFileSync(
    path.join(tempDist, 'index.html'),
    '<!doctype html><html><head><title>GIO DA SORTE</title></head><body><div id="root"></div></body></html>',
    'utf8'
  );
  fs.writeFileSync(
    path.join(tempDist, 'assets', 'bundle-abc123.js'),
    'console.log("gio");',
    'utf8'
  );

  const publicDir = path.resolve(process.cwd(), 'public');
  const app = express();
  app.disable('x-powered-by');
  app.use(securityHeadersMiddleware);
  app.use(createSeoStaticRouter(tempDist, publicDir));
  app.use(createProductionFrontendRouter(tempDist));

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('Failed to bind ephemeral port');
  }

  return {
    server,
    tempDist,
    baseUrl: `http://127.0.0.1:${address.port}`,
  };
}

describe('Cloud Run Canonical SEO Routes, Caching & Real 404s', () => {
  const cleanups: Array<() => Promise<void>> = [];

  afterEach(async () => {
    while (cleanups.length > 0) {
      const fn = cleanups.pop()!;
      await fn();
    }
  });

  it('serves robots.txt, sitemap.xml, and llms.txt with exact MIME types and cache headers', async () => {
    const { server, tempDist, baseUrl } = await startSeoTestServer();
    cleanups.push(async () => {
      await new Promise<void>((resolve) => server.close(() => resolve()));
      fs.rmSync(tempDist, { recursive: true, force: true });
    });

    const robotsRes = await fetch(`${baseUrl}/robots.txt`);
    expect(robotsRes.status).toBe(200);
    expect(robotsRes.headers.get('content-type')).toContain('text/plain');
    expect(robotsRes.headers.get('cache-control')).toContain('max-age=3600');
    const robotsBody = await robotsRes.text();
    expect(robotsBody).toContain('Disallow: /api/');
    expect(robotsBody).toContain('Sitemap: https://giodasorte.com.br/sitemap.xml');

    const sitemapRes = await fetch(`${baseUrl}/sitemap.xml`);
    expect(sitemapRes.status).toBe(200);
    expect(sitemapRes.headers.get('content-type')).toContain('application/xml');
    const sitemapBody = await sitemapRes.text();
    expect(sitemapBody).toContain('<loc>https://giodasorte.com.br/</loc>');

    const llmsRes = await fetch(`${baseUrl}/llms.txt`);
    expect(llmsRes.status).toBe(200);
    expect(llmsRes.headers.get('content-type')).toContain('text/plain');
    const llmsBody = await llmsRes.text();
    expect(llmsBody).toContain('# GIO DA SORTE');
  });

  it('serves HTTP 200 on /, adds X-Robots-Tag noindex on ephemeral query strings, returns real HTTP 404 on unknown paths, and caches hashed assets immutably', async () => {
    const { server, tempDist, baseUrl } = await startSeoTestServer();
    cleanups.push(async () => {
      await new Promise<void>((resolve) => server.close(() => resolve()));
      fs.rmSync(tempDist, { recursive: true, force: true });
    });

    const homeRes = await fetch(`${baseUrl}/`);
    expect(homeRes.status).toBe(200);
    expect(homeRes.headers.get('cache-control')).toContain('must-revalidate');
    expect(homeRes.headers.get('x-robots-tag')).toBeNull();

    const queryRes = await fetch(`${baseUrl}/?sorteio=GIO-7492`);
    expect(queryRes.status).toBe(200);
    expect(queryRes.headers.get('x-robots-tag')).toBe('noindex, follow');

    const notFoundRes = await fetch(`${baseUrl}/pagina-inexistente-seo-test`);
    expect(notFoundRes.status).toBe(404);
    expect(notFoundRes.headers.get('x-robots-tag')).toBe('noindex, nofollow');
    expect(notFoundRes.headers.get('cache-control')).toContain('no-store');
    const notFoundHtml = await notFoundRes.text();
    expect(notFoundHtml).toContain('404');

    const assetRes = await fetch(`${baseUrl}/assets/bundle-abc123.js`);
    expect(assetRes.status).toBe(200);
    expect(assetRes.headers.get('cache-control')).toBe('public, max-age=31536000, immutable');
  });
});
