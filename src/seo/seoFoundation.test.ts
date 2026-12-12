import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildStructuredDataGraph } from './schemaGenerator';
import {
  OG_IMAGE_URL,
  SITE_NAME,
  SITE_ORIGIN,
  getTabSeoMetadata,
  isKnownPublicPath,
} from './routeRegistry';
import { hasEphemeralRaffleQuery } from './metadataManager';

const projectRoot = process.cwd();

describe('SEO Growth Engine — Fase 1 Foundation', () => {
  it('configures valid canonical, meta description, OpenGraph, Twitter Cards, and JSON-LD in index.html', () => {
    const html = fs.readFileSync(path.join(projectRoot, 'index.html'), 'utf8');

    const titleMatch = html.match(/<title>([^<]+)<\/title>/);
    expect(titleMatch).not.toBeNull();
    const title = titleMatch![1].trim();
    expect(title.length).toBeGreaterThanOrEqual(30);
    expect(title.length).toBeLessThanOrEqual(60);
    expect(title).toContain(SITE_NAME);

    const descMatch = html.match(/<meta\s+name="description"\s+content="([^"]+)"/);
    expect(descMatch).not.toBeNull();
    const description = descMatch![1].trim();
    expect(description.length).toBeGreaterThanOrEqual(120);
    expect(description.length).toBeLessThanOrEqual(160);

    expect(html).toContain(`<link rel="canonical" href="${SITE_ORIGIN}/" />`);
    expect(html).toContain('<meta name="robots" content="index, follow" />');
    expect(html).toContain(`<meta property="og:image" content="${OG_IMAGE_URL}" />`);
    expect(html).toContain('<meta property="og:image:width" content="1200" />');
    expect(html).toContain('<meta property="og:image:height" content="630" />');
    expect(html).toContain('<meta name="twitter:card" content="summary_large_image" />');
    expect(html).toContain(`<meta name="twitter:image" content="${OG_IMAGE_URL}" />`);

    // Decorative card fonts must be deferred so they do not block first paint
    expect(html).toContain('Cinzel');
    expect(html).toContain('media="print" onload="this.media=\'all\'"');

    const jsonLdMatch = html.match(
      /<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/
    );
    expect(jsonLdMatch).not.toBeNull();
    const parsed = JSON.parse(jsonLdMatch![1]);
    expect(parsed['@context']).toBe('https://schema.org');
    expect(Array.isArray(parsed['@graph'])).toBe(true);
    const types = parsed['@graph'].map((node: { '@type': string }) => node['@type']);
    expect(types).toContain('Organization');
    expect(types).toContain('WebSite');
    expect(types).toContain('WebApplication');
  });

  it('ships valid robots.txt, sitemap.xml, llms.txt, and lightweight social/brand images', () => {
    const robots = fs.readFileSync(path.join(projectRoot, 'public', 'robots.txt'), 'utf8');
    expect(robots).toContain('Allow: /');
    expect(robots).toContain('Disallow: /api/');
    expect(robots).toContain(`Sitemap: ${SITE_ORIGIN}/sitemap.xml`);

    const sitemap = fs.readFileSync(path.join(projectRoot, 'public', 'sitemap.xml'), 'utf8');
    expect(sitemap).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    expect(sitemap).toContain(`<loc>${SITE_ORIGIN}/</loc>`);

    const llms = fs.readFileSync(path.join(projectRoot, 'public', 'llms.txt'), 'utf8');
    expect(llms).toContain('# GIO DA SORTE');
    expect(llms).toContain(`${SITE_ORIGIN}/`);

    const ogStat = fs.statSync(path.join(projectRoot, 'public', 'og-image.jpg'));
    expect(ogStat.size).toBeGreaterThan(10_000);
    expect(ogStat.size).toBeLessThan(150_000);

    const logoStat = fs.statSync(
      path.join(
        projectRoot,
        'public',
        'assets',
        'aistudio',
        'Logo__G__neon_com_trevo_verde_a2633fdd.png'
      )
    );
    expect(logoStat.size).toBeLessThan(60_000);
  });

  it('builds a valid Schema.org structured data graph and resolves route/query helpers cleanly', () => {
    const graph = buildStructuredDataGraph();
    expect(graph['@context']).toBe('https://schema.org');
    expect(graph['@graph']).toHaveLength(3);

    expect(isKnownPublicPath('/')).toBe(true);
    expect(isKnownPublicPath('/index.html')).toBe(true);
    expect(isKnownPublicPath('/unknown-seo-route')).toBe(false);

    expect(hasEphemeralRaffleQuery('?sorteio=GIO-7492')).toBe(true);
    expect(hasEphemeralRaffleQuery('?code=GIO-7492')).toBe(true);
    expect(hasEphemeralRaffleQuery('?raffle=GIO-7492')).toBe(true);
    expect(hasEphemeralRaffleQuery('?utm_source=tiktok')).toBe(false);
    expect(hasEphemeralRaffleQuery('')).toBe(false);

    const drawMetaPt = getTabSeoMetadata('draw', 'pt-BR');
    expect(drawMetaPt.canonicalUrl).toBe(`${SITE_ORIGIN}/`);
    expect(drawMetaPt.ogLocale).toBe('pt_BR');
    expect(drawMetaPt.title.length).toBeLessThanOrEqual(60);

    const statsMetaEn = getTabSeoMetadata('stats', 'en-US');
    expect(statsMetaEn.ogLocale).toBe('en_US');
    expect(statsMetaEn.canonicalUrl).toBe(`${SITE_ORIGIN}/`);
  });

  it('prevents duplicate <h1> headings in Topbar.tsx', () => {
    const topbarSource = fs.readFileSync(
      path.join(projectRoot, 'src', 'components', 'navigation', 'Topbar.tsx'),
      'utf8'
    );
    expect(topbarSource).not.toMatch(/<h1\b/i);
  });
});
